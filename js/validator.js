/*
  validator.js — URL validation & platform detection.
  Single responsibility: given a raw string, decide (a) is it a
  well-formed http(s) URL, and (b) which supported platform, if any,
  it belongs to. Contains no DOM code — app.js wires this to the UI.
*/
window.DownloaderBD = window.DownloaderBD || {};

DownloaderBD.validator = (function () {

  // Single source of truth for supported platforms.
  // Add a new platform here later and the rest of the app follows.
  const SUPPORTED_PLATFORMS = [
    { key: "youtube", label: "YouTube", color: "#FF0000", pattern: /youtu\.?be/i },
    { key: "facebook", label: "Facebook", color: "#1877F2", pattern: /facebook\.com|fb\.watch/i }
  ];

  function isValidUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function detectPlatform(value) {
    for (let i = 0; i < SUPPORTED_PLATFORMS.length; i++) {
      if (SUPPORTED_PLATFORMS[i].pattern.test(value)) {
        return SUPPORTED_PLATFORMS[i];
      }
    }
    return null;
  }

  return {
    SUPPORTED_PLATFORMS: SUPPORTED_PLATFORMS,
    isValidUrl: isValidUrl,
    detectPlatform: detectPlatform
  };

})();
