/*
  ui.js — All DOM rendering & UI state changes.
  Single responsibility: given data, update the DOM. No fetch logic,
  no validation logic — downloader.js hands this module what to show.
*/
window.DownloaderBD = window.DownloaderBD || {};

DownloaderBD.ui = (function () {

  const PLAY_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  const BUSY_HTML = '<span class="btn-spinner" aria-hidden="true"></span> Downloading...';

  function els() {
    return {
      fetchCard: document.getElementById("fetchCard"),
      fetchBtn: document.getElementById("fetchBtn"),
      urlInput: document.getElementById("urlInput"),
      qualitySelect: document.getElementById("qualitySelect"),
      errorMsg: document.getElementById("errorMsg"),
      errorText: document.getElementById("errorText"),
      resultCard: document.getElementById("resultCard"),
      resultThumb: document.getElementById("resultThumb"),
      resPlatform: document.getElementById("resPlatform"),
      resTitle: document.getElementById("resTitle"),
      downloadVideoBtn: document.getElementById("downloadVideoBtn"),
      downloadAudioBtn: document.getElementById("downloadAudioBtn"),
      copyBtn: document.getElementById("copyBtn"),
      downloadProgress: document.getElementById("downloadProgress"),
      downloadProgressFill: document.getElementById("downloadProgressFill")
    };
  }

  function refreshFetchButtonState() {
    const validator = DownloaderBD.validator;
    const e = els();
    if (!validator) return;
    const value = e.urlInput.value.trim();
    const isSupported = Boolean(value) && validator.isValidUrl(value) && validator.detectPlatform(value);
    e.fetchBtn.disabled = !isSupported;
  }

  function setLoading(isLoading) {
    const e = els();
    if (isLoading) {
      e.fetchCard.classList.add("is-loading");
      e.fetchBtn.classList.add("loading");
      e.fetchBtn.disabled = true;
      e.urlInput.disabled = true;
      if (e.qualitySelect) e.qualitySelect.disabled = true;
    } else {
      e.fetchCard.classList.remove("is-loading");
      e.fetchBtn.classList.remove("loading");
      e.urlInput.disabled = false;
      if (e.qualitySelect) e.qualitySelect.disabled = false;
      // Re-check validity so a failed request can be retried immediately
      // (the input's 'change' listener won't re-fire on its own here).
      refreshFetchButtonState();
    }
  }

  function showError(message) {
    const e = els();
    e.errorText.textContent = message;
    e.errorMsg.classList.add("show");
  }

  function hideError() {
    els().errorMsg.classList.remove("show");
  }

  function hideResult() {
    els().resultCard.classList.remove("show");
  }

  function renderResult(data) {
    const e = els();

    e.resPlatform.textContent = data.platform.label;
    e.resPlatform.style.color = (data.platform.color === "#000000")
      ? "var(--text-primary)"
      : data.platform.color;

    e.resTitle.textContent = data.filename || "Ready to download";

    e.resultThumb.innerHTML = PLAY_ICON_SVG;
    if (data.platform.key === "youtube") {
      const videoId = DownloaderBD.utils.extractYouTubeId(data.sourceUrl);
      if (videoId) {
        const img = document.createElement("img");
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        img.src = "https://img.youtube.com/vi/" + videoId + "/hqdefault.jpg";
        img.onerror = function () { e.resultThumb.innerHTML = PLAY_ICON_SVG; };
        e.resultThumb.innerHTML = "";
        e.resultThumb.appendChild(img);
      }
    }

    e.downloadAudioBtn.disabled = false;
    e.downloadVideoBtn.disabled = false;
    e.resultCard.classList.add("show");
    e.resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    e.resultCard.focus({ preventScroll: true });
  }

  // Swaps a button's content to a spinner + "Downloading..." while busy,
  // and restores its original content afterwards.
  function setButtonBusy(btn, isBusy) {
    if (!btn) return;
    if (isBusy) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.innerHTML = BUSY_HTML;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
    } else {
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
      }
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
    }
  }

  function setAudioButtonBusy(isBusy) {
    setButtonBusy(els().downloadAudioBtn, isBusy);
  }

  function setVideoButtonBusy(isBusy) {
    setButtonBusy(els().downloadVideoBtn, isBusy);
  }

  function showDownloadProgress() {
    const e = els();
    if (!e.downloadProgress || !e.downloadProgressFill) return;
    e.downloadProgressFill.style.width = "0%";
    e.downloadProgress.classList.add("show");
  }

  function updateDownloadProgress(percent) {
    const e = els();
    if (!e.downloadProgressFill) return;
    const clamped = Math.max(0, Math.min(100, percent));
    e.downloadProgressFill.style.width = clamped + "%";
    if (e.downloadProgress) {
      e.downloadProgress.setAttribute("aria-valuenow", String(Math.round(clamped)));
    }
  }

  function hideDownloadProgress() {
    const e = els();
    if (!e.downloadProgress || !e.downloadProgressFill) return;
    // Brief delay so a 100% fill is visible for a moment before hiding.
    setTimeout(function () {
      e.downloadProgress.classList.remove("show");
      e.downloadProgressFill.style.width = "0%";
    }, 350);
  }

  function showCopiedFeedback() {
    const btn = els().copyBtn;
    const original = btn.innerHTML;
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg> Copied';
    setTimeout(function () { btn.innerHTML = original; }, 1400);
  }

  return {
    setLoading: setLoading,
    showError: showError,
    hideError: hideError,
    hideResult: hideResult,
    renderResult: renderResult,
    setAudioButtonBusy: setAudioButtonBusy,
    setVideoButtonBusy: setVideoButtonBusy,
    showDownloadProgress: showDownloadProgress,
    updateDownloadProgress: updateDownloadProgress,
    hideDownloadProgress: hideDownloadProgress,
    showCopiedFeedback: showCopiedFeedback
  };

})();
