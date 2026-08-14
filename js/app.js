/*
  app.js — Entry point. Boots the app once the DOM is ready.
  Phase 0: theme init + toggle.
  Phase 2: live URL feedback + clipboard paste.
  Phase 4: wires the Download / Download video / Download audio /
           Copy link buttons to downloader.js.
*/
(function () {
  const THEME_KEY = "downloaderbd_theme";

  // ---------------- theme ----------------

  function applyStoredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    document.body.setAttribute("data-theme", theme);
    const toggle = document.getElementById("themeToggle");
    if (toggle) toggle.setAttribute("aria-pressed", String(theme === "dark"));
  }

  function setupThemeToggle() {
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      const current = document.body.getAttribute("data-theme");
      const next = current === "light" ? "dark" : "light";
      document.body.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
      toggle.setAttribute("aria-pressed", String(next === "dark"));
    });
  }

  // ---------------- url input: live validation + platform detection ----------------

  function setupUrlInput() {
    const validator = DownloaderBD.validator;
    const urlInput = document.getElementById("urlInput");
    const fetchBtn = document.getElementById("fetchBtn");
    const chip = document.getElementById("platformChip");
    const chipSwatch = document.getElementById("chipSwatch");
    const chipLabel = document.getElementById("chipLabel");
    const errorMsg = document.getElementById("errorMsg");
    const errorText = document.getElementById("errorText");

    if (!urlInput || !fetchBtn || !validator) return;

    function resetFeedback() {
      chip.classList.remove("show");
      errorMsg.classList.remove("show");
      fetchBtn.disabled = true;
    }

    function handleInput() {
      const value = urlInput.value.trim();

      if (!value || !validator.isValidUrl(value)) {
        resetFeedback();
        return;
      }

      const platform = validator.detectPlatform(value);

      if (platform) {
        chip.classList.add("show");
        chipSwatch.style.background = platform.color;
        chipLabel.textContent = platform.label;
        errorMsg.classList.remove("show");
        fetchBtn.disabled = false;
      } else {
        chip.classList.remove("show");
        fetchBtn.disabled = true;
        errorText.textContent = "This link isn't from a supported platform.";
        errorMsg.classList.add("show");
      }
    }

    urlInput.addEventListener("input", handleInput);
  }

  // ---------------- paste button ----------------

  function setupPasteButton() {
    const pasteBtn = document.getElementById("pasteBtn");
    const urlInput = document.getElementById("urlInput");
    if (!pasteBtn || !urlInput) return;

    pasteBtn.addEventListener("click", function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        urlInput.focus();
        return;
      }
      navigator.clipboard.readText().then(function (text) {
        urlInput.value = text;
        urlInput.dispatchEvent(new Event("input"));
      }).catch(function () {
        urlInput.focus();
      });
    });
  }

  // ---------------- download flow buttons ----------------

  function setupDownloadFlow() {
    const downloader = DownloaderBD.downloader;
    if (!downloader) return;

    const fetchBtn = document.getElementById("fetchBtn");
    const downloadVideoBtn = document.getElementById("downloadVideoBtn");
    const downloadAudioBtn = document.getElementById("downloadAudioBtn");
    const copyBtn = document.getElementById("copyBtn");

    if (fetchBtn) fetchBtn.addEventListener("click", downloader.handleFetchClick);
    if (downloadVideoBtn) downloadVideoBtn.addEventListener("click", downloader.handleDownloadVideoClick);
    if (downloadAudioBtn) downloadAudioBtn.addEventListener("click", downloader.handleDownloadAudioClick);
    if (copyBtn) copyBtn.addEventListener("click", downloader.handleCopyClick);
  }

  // ---------------- boot ----------------

  document.addEventListener("DOMContentLoaded", function () {
    applyStoredTheme();
    setupThemeToggle();
    setupUrlInput();
    setupPasteButton();
    setupDownloadFlow();
    console.log("Downloader BD \u2014 Phase 4 download flow active.");
  });
})();
