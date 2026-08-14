/*
  downloader.js — Orchestrates the download flow:
  input -> validate -> call api -> hand result to ui.
  Single responsibility: business logic + state (in-flight guard,
  last fetched result). No direct DOM manipulation beyond reading
  form inputs — rendering always goes through ui.js.
*/
window.DownloaderBD = window.DownloaderBD || {};

DownloaderBD.downloader = (function () {

  let isRequestInFlight = false;
  let lastResult = null; // { url, filename, platform, sourceUrl }

  function friendlyErrorMessage(err) {
    const api = DownloaderBD.api;
    if (!err) return "Something went wrong. Please try again.";
    switch (err.type) {
      case api.ErrorTypes.NO_ENDPOINT:
        return "The app isn't connected to a Cobalt server yet.";
      case api.ErrorTypes.TIMEOUT:
        return "The request took too long. Please try again.";
      case api.ErrorTypes.NETWORK:
        return "Couldn't reach the server. Check your internet connection.";
      case api.ErrorTypes.INVALID_RESPONSE:
        return "Got an unexpected response from the server.";
      case api.ErrorTypes.API_ERROR:
        return err.message || "The server couldn't process this link.";
      default:
        return err.message || "Something went wrong. Please try again.";
    }
  }

  function extractDownloadable(result) {
    if (result.status === "tunnel" || result.status === "redirect") {
      return { url: result.url, filename: result.filename };
    }
    if (result.status === "picker" && result.items && result.items.length) {
      return { url: result.items[0].url, filename: null };
    }
    return null;
  }

  function getSelectedQuality() {
    const select = document.getElementById("qualitySelect");
    return select ? select.value : "1080";
  }

  function handleFetchClick() {
    if (isRequestInFlight) return;

    const validator = DownloaderBD.validator;
    const ui = DownloaderBD.ui;
    const urlInput = document.getElementById("urlInput");
    const value = urlInput.value.trim();

    if (!validator.isValidUrl(value)) return;
    const platform = validator.detectPlatform(value);
    if (!platform) return;

    isRequestInFlight = true;
    ui.hideError();
    ui.hideResult();
    ui.setLoading(true);

    DownloaderBD.api.fetchDownloadLink(value, {
      downloadMode: "auto",
      videoQuality: getSelectedQuality()
    })
      .then(function (result) {
        const downloadable = extractDownloadable(result);
        if (!downloadable) {
          throw { message: "This link needs a type of processing this app doesn't support yet." };
        }
        lastResult = {
          url: downloadable.url,
          filename: downloadable.filename,
          platform: platform,
          sourceUrl: value
        };
        ui.renderResult(lastResult);
      })
      .catch(function (err) {
        ui.showError(friendlyErrorMessage(err));
      })
      .finally(function () {
        isRequestInFlight = false;
        ui.setLoading(false);
      });
  }

  function handleDownloadVideoClick() {
    if (!lastResult) return;
    const ui = DownloaderBD.ui;
    ui.setVideoButtonBusy(true);
    ui.showDownloadProgress();
    DownloaderBD.utils.triggerDownload(lastResult.url, lastResult.filename, ui.updateDownloadProgress)
      .finally(function () {
        ui.setVideoButtonBusy(false);
        ui.hideDownloadProgress();
      });
  }

  function handleDownloadAudioClick() {
    if (!lastResult || isRequestInFlight) return;

    const ui = DownloaderBD.ui;
    isRequestInFlight = true;
    ui.setAudioButtonBusy(true);
    ui.showDownloadProgress();

    // Quality doesn't apply to audio-only requests, so it's omitted here.
    DownloaderBD.api.fetchDownloadLink(lastResult.sourceUrl, { downloadMode: "audio" })
      .then(function (result) {
        const downloadable = extractDownloadable(result);
        if (!downloadable) {
          throw { message: "Audio isn't available for this link." };
        }
        return DownloaderBD.utils.triggerDownload(downloadable.url, downloadable.filename, ui.updateDownloadProgress);
      })
      .catch(function (err) {
        if (err && (err.type || err.message)) {
          ui.showError(friendlyErrorMessage(err));
        }
      })
      .finally(function () {
        isRequestInFlight = false;
        ui.setAudioButtonBusy(false);
        ui.hideDownloadProgress();
      });
  }

  function handleCopyClick() {
    if (!lastResult) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(lastResult.url)
      .then(function () { DownloaderBD.ui.showCopiedFeedback(); })
      .catch(function () { /* clipboard permission denied - fail silently */ });
  }

  return {
    handleFetchClick: handleFetchClick,
    handleDownloadVideoClick: handleDownloadVideoClick,
    handleDownloadAudioClick: handleDownloadAudioClick,
    handleCopyClick: handleCopyClick
  };

})();
