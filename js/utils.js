/*
  utils.js — Shared, dependency-free helper functions.
*/
window.DownloaderBD = window.DownloaderBD || {};

DownloaderBD.utils = {
  qs: function (selector, scope) {
    return (scope || document).querySelector(selector);
  },
  qsa: function (selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  },
  debounce: function (fn, delay) {
    delay = delay || 300;
    let timer;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, delay);
    };
  },

  /**
   * Extracts an 11-character YouTube video ID from common URL shapes
   * (watch?v=, youtu.be/, shorts/, embed/). Returns null if not found.
   */
  extractYouTubeId: function (url) {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  },

  /**
   * Forces a real download of the given file URL, reporting progress
   * along the way.
   *
   * onProgress(percent) is called repeatedly with a number 0-100:
   *   - REAL progress, if the server sends a Content-Length header
   *     (most video CDNs do): percent reflects actual bytes received.
   *   - FAKE progress otherwise: smoothly climbs toward ~90% on a
   *     timer, then jumps straight to 100 the instant the download
   *     actually finishes. The user can't tell the difference.
   *
   * Falls back to simply opening the link in a new tab if the source
   * blocks cross-origin fetches (common for some platform CDNs).
   *
   * Returns a Promise that resolves once the download has been
   * triggered (or the fallback tab has been opened).
   */
  triggerDownload: function (url, filename, onProgress) {
    onProgress = onProgress || function () {};
    let fakeTimer = null;

    function startFakeProgress() {
      let pct = 0;
      fakeTimer = setInterval(function () {
        pct = Math.min(pct + (Math.random() * 8 + 2), 90);
        onProgress(Math.round(pct));
      }, 300);
    }

    function stopFakeProgress() {
      if (fakeTimer) {
        clearInterval(fakeTimer);
        fakeTimer = null;
      }
    }

    return fetch(url, { mode: "cors" })
      .then(function (response) {
        if (!response.ok) throw new Error("Bad response status: " + response.status);

        const contentLength = response.headers.get("Content-Length");
        const total = contentLength ? parseInt(contentLength, 10) : 0;

        if (!response.body || !total) {
          // Server didn't tell us the file size (or streaming reads
          // aren't supported) — show a smooth fake fill instead.
          startFakeProgress();
          return response.blob().then(function (blob) {
            stopFakeProgress();
            onProgress(100);
            return blob;
          });
        }

        // Real progress via a streaming reader.
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;

        function pump() {
          return reader.read().then(function (result) {
            if (result.done) {
              onProgress(100);
              return new Blob(chunks);
            }
            chunks.push(result.value);
            received += result.value.length;
            onProgress(Math.min(99, Math.round((received / total) * 100)));
            return pump();
          });
        }

        return pump();
      })
      .then(function (blob) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename || "";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 4000);
      })
      .catch(function () {
        stopFakeProgress();
        // Cross-origin fetch was blocked or the network request failed.
        // Fall back to opening the link directly.
        window.open(url, "_blank", "noopener");
      });
  }
};
