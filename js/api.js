/*
  api.js — Cobalt API communication layer.
  Single responsibility: talk to the Cobalt API and return clean,
  predictable results (or typed errors). No DOM code lives here —
  downloader.js calls into this and hands results to ui.js.

  ------------------------------------------------------------------
  IMPORTANT — configure your Cobalt endpoint below.

  Cobalt's official hosted API (api.cobalt.tools) has bot protection
  and is NOT intended for third-party apps without explicit permission.
  You have two options:

    1. Use a community instance (good for testing):
       https://cobalt.directory or https://instances.cobalt.best
       Pick one that's online, supports youtube + facebook, and has
       CORS enabled (and ideally no Turnstile, since this simple
       client doesn't solve CAPTCHA challenges). Paste its URL below.

    2. Self-host your own instance (most reliable long-term, since
       community instances can go offline or rate-limit at any time,
       and YouTube in particular requires a properly configured
       session-generator/cookies setup to stay working reliably —
       see https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md):
       https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md

  Either way, this is the ONLY place you need to change the endpoint.
  ------------------------------------------------------------------
*/
window.DownloaderBD = window.DownloaderBD || {};

DownloaderBD.api = (function () {

  const COBALT_ENDPOINT = "https://dog.kittycat.boo"; // e.g. "https://your-instance.example.com"
  const REQUEST_TIMEOUT_MS = 15000;

  const ErrorTypes = {
    NO_ENDPOINT: "no_endpoint",
    NETWORK: "network",
    TIMEOUT: "timeout",
    INVALID_RESPONSE: "invalid_response",
    API_ERROR: "api_error"
  };

  const KNOWN_ERROR_MESSAGES = {
    "error.api.link.invalid": "This link doesn't look like a valid, supported video URL.",
    "error.api.service.unsupported": "This platform isn't supported by the API instance.",
    "error.api.content.too_long": "This video is too long to download.",
    "error.api.rate_exceeded": "Too many requests right now. Please wait a moment and try again."
  };

  function buildError(type, message, detail) {
    return { type: type, message: message, detail: detail || null };
  }

  function describeApiError(code) {
    if (code && KNOWN_ERROR_MESSAGES[code]) {
      return KNOWN_ERROR_MESSAGES[code];
    }
    if (code) {
      // Unknown/unmapped code — show it alongside the generic message
      // so problems (e.g. YouTube-side bot-detection errors) can be
      // identified without opening DevTools.
      return "The API couldn't process this link. (" + code + ")";
    }
    return "The API couldn't process this link. Please try again.";
  }

  function normalizeResponse(data) {
    if (!data || typeof data.status !== "string") {
      throw buildError(ErrorTypes.INVALID_RESPONSE, "Unexpected response shape from the Cobalt API.");
    }

    switch (data.status) {
      case "tunnel":
      case "redirect":
        return {
          status: data.status,
          url: data.url,
          filename: data.filename || null
        };

      case "local-processing":
        return {
          status: "local-processing",
          service: data.service || null,
          tunnels: Array.isArray(data.tunnel) ? data.tunnel : [],
          output: data.output || null
        };

      case "picker":
        return {
          status: "picker",
          items: Array.isArray(data.picker) ? data.picker : [],
          audio: data.audio || null
        };

      case "error":
        throw buildError(
          ErrorTypes.API_ERROR,
          describeApiError(data.error && data.error.code),
          data.error || null
        );

      default:
        throw buildError(ErrorTypes.INVALID_RESPONSE, "Unknown response status: " + data.status);
    }
  }

  /**
   * Requests a download link for the given source URL.
   * options.downloadMode:  "auto" (video, default) | "audio" | "mute"
   * options.videoQuality:  "max" | "2160" | "1440" | "1080" | "720" |
   *                        "480" | "360" | "240" | "144" (video only;
   *                        ignored by Cobalt for audio-only requests)
   * Returns a Promise that resolves to a normalized result object,
   * or rejects with a typed error: { type, message, detail }.
   */
  function fetchDownloadLink(sourceUrl, options) {
    options = options || {};
    const downloadMode = options.downloadMode || "auto";

    if (!COBALT_ENDPOINT) {
      return Promise.reject(buildError(
        ErrorTypes.NO_ENDPOINT,
        "No Cobalt API endpoint is configured yet. Set COBALT_ENDPOINT in js/api.js."
      ));
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS);

    const endpoint = COBALT_ENDPOINT.replace(/\/$/, "") + "/";

    const requestBody = {
      url: sourceUrl,
      downloadMode: downloadMode,
      filenameStyle: "pretty" // nicer, more readable filenames for the UI
    };
    if (options.videoQuality) {
      requestBody.videoQuality = options.videoQuality;
    }

    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    })
      .then(function (response) {
        return response.json()
          .catch(function () {
            throw buildError(ErrorTypes.INVALID_RESPONSE, "The server didn't return valid JSON.");
          })
          .then(function (data) {
            return normalizeResponse(data);
          });
      })
      .catch(function (err) {
        if (err && err.type) throw err;
        if (err && err.name === "AbortError") {
          throw buildError(ErrorTypes.TIMEOUT, "The request took too long and timed out.");
        }
        throw buildError(ErrorTypes.NETWORK, "Could not reach the Cobalt API. Check your connection.", err);
      })
      .finally(function () {
        clearTimeout(timeoutId);
      });
  }

  return {
    ErrorTypes: ErrorTypes,
    fetchDownloadLink: fetchDownloadLink
  };

})();
