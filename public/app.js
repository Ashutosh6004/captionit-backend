const state = {
  mode: "everyday",
  photoBase64: "",
  photoPreviewUrl: "",
  captions: {},
  history: [],
  historyIndex: -1,
  userName: localStorage.getItem("captionit_user_name") || "",
};

const els = {
  studioScreen: document.querySelector("#studioScreen"),
  resultsScreen: document.querySelector("#resultsScreen"),
  personalLine: document.querySelector("#personalLine"),
  photoInput: document.querySelector("#photoInput"),
  preview: document.querySelector("#preview"),
  resultPreview: document.querySelector("#resultPreview"),
  resultNote: document.querySelector("#resultNote"),
  resultsTitle: document.querySelector("#resultsTitle"),
  historyBar: document.querySelector("#historyBar"),
  prevHistory: document.querySelector("#prevHistory"),
  removeHistory: document.querySelector("#removeHistory"),
  historyLabel: document.querySelector("#historyLabel"),
  dropzone: document.querySelector("#dropzone"),
  dropContent: document.querySelector("#dropContent"),
  cameraButton: document.querySelector("#cameraButton"),
  clearButton: document.querySelector("#clearButton"),
  backButton: document.querySelector("#backButton"),
  everydayTab: document.querySelector("#everydayTab"),
  occasionTab: document.querySelector("#occasionTab"),
  everydayForm: document.querySelector("#everydayForm"),
  occasionForm: document.querySelector("#occasionForm"),
  primaryMood: document.querySelector("#primaryMood"),
  modifierMood: document.querySelector("#modifierMood"),
  occasion: document.querySelector("#occasion"),
  relationship: document.querySelector("#relationship"),
  tone: document.querySelector("#tone"),
  generateButton: document.querySelector("#generateButton"),
  captionGrid: document.querySelector("#captionGrid"),
  emptyState: document.querySelector("#emptyState"),
  copyAllButton: document.querySelector("#copyAllButton"),
  nameDialog: document.querySelector("#nameDialog"),
  nameInput: document.querySelector("#nameInput"),
  saveNameButton: document.querySelector("#saveNameButton"),
  toast: document.querySelector("#toast"),
};

const labels = {
  short: "Short",
  medium: "Medium",
  long: "Long",
};

const MAX_IMAGE_EDGE = 1280;
const JPEG_QUALITY = 0.78;
const REQUEST_TIMEOUT_MS = 45_000;
// After deploying to Render, paste your URL here, e.g. "https://captionit-backend.onrender.com"
const PRODUCTION_API_BASE = "";
const DEFAULT_NATIVE_API_BASE = "http://10.0.2.2:3001";
const USB_REVERSE_API_BASE = "http://localhost:3001";
let activeApiBase = null;

function getApiBase() {
  const saved = localStorage.getItem("captionit_api_base");
  if (saved) return saved.replace(/\/$/, "");
  if (activeApiBase !== null) return activeApiBase;
  return window.location.protocol === "file:" ? DEFAULT_NATIVE_API_BASE : "";
}

function apiUrl(path) {
  return `${getApiBase()}${path}`;
}

function getApiCandidates() {
  const saved = localStorage.getItem("captionit_api_base");
  if (saved) return [saved.replace(/\/$/, "")];
  if (window.location.protocol === "file:") {
    const candidates = [USB_REVERSE_API_BASE, DEFAULT_NATIVE_API_BASE];
    if (PRODUCTION_API_BASE) candidates.unshift(PRODUCTION_API_BASE);
    return candidates;
  }
  return [""];
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 2200);
}

function firstName() {
  return state.userName.trim().split(/\s+/)[0] || "";
}

function refreshPersonalText() {
  const name = firstName();
  els.personalLine.textContent = name
    ? `Hey ${name}, pick a photo and I will keep the captions sharp.`
    : "Let us make this one sound like you.";
  els.resultsTitle.textContent = name ? `${name}, your captions are ready` : "Your captions are ready";
}

function getCurrentHistoryItem() {
  return state.history[state.historyIndex] || null;
}

function isViewingLatestHistory() {
  return state.historyIndex === state.history.length - 1;
}

function refreshHistoryControls() {
  if (!els.historyBar) return;
  els.historyBar.style.display = "flex";

  const hasHistory = state.history.length > 0;
  els.prevHistory.disabled = !hasHistory || state.historyIndex <= 0;
  if (els.removeHistory) els.removeHistory.disabled = !hasHistory;

  if (!hasHistory) {
    els.historyLabel.textContent = "No previous captions";
    return;
  }

  els.historyLabel.textContent = state.history.length === 1
    ? "Current captions"
    : isViewingLatestHistory()
    ? "Latest captions"
    : `Older (${state.historyIndex + 1}/${state.history.length})`;
}

function updateResultNote() {
  if (state.history.length > 1 && !isViewingLatestHistory()) {
    els.resultNote.textContent = "Looking at older captions. Generate new ones to continue.";
  } else {
    els.resultNote.textContent = firstName()
      ? `Fresh captions for this one, ${firstName()}.`
      : "Fresh captions for this one.";
  }
}

function maybeAskName() {
  if (state.userName || !els.nameDialog?.showModal) return;
  window.setTimeout(() => {
    els.nameDialog.showModal();
    els.nameInput.focus();
  }, 350);
}

function showStudio() {
  els.studioScreen.classList.add("active");
  els.resultsScreen.classList.remove("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showResults() {
  els.resultPreview.src = state.photoPreviewUrl || "";
  els.studioScreen.classList.remove("active");
  els.resultsScreen.classList.add("active");
  updateResultNote();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function checkApi() {
  for (const base of getApiCandidates()) {
    try {
      const response = await fetch(`${base}/health`);
      if (!response.ok) throw new Error("Bad health response");
      activeApiBase = base;
      return;
    } catch {
      activeApiBase = null;
    }
  }
}

function setMode(mode) {
  state.mode = mode;
  const everyday = mode === "everyday";
  els.everydayTab.classList.toggle("active", everyday);
  els.occasionTab.classList.toggle("active", !everyday);
  els.everydayForm.classList.toggle("active", everyday);
  els.occasionForm.classList.toggle("active", !everyday);
}

function resetPhoto() {
  state.photoBase64 = "";
  state.photoPreviewUrl = "";
  state.captions = {};
  state.history = [];
  state.historyIndex = -1;
  els.photoInput.value = "";
  els.preview.removeAttribute("src");
  els.resultPreview.removeAttribute("src");
  els.dropzone.classList.remove("has-photo");
  els.dropContent.innerHTML = "<strong>Drop a photo</strong><small>or tap to choose one</small>";
  els.emptyState.innerHTML =
    "<span>Pick a photo and choose a vibe.</span><strong>Your captions will land here.</strong>";
  renderCaptions();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function resizeImage(dataUrl) {
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is not available on this device.");
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

function readFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    toast("Choose an image file first.");
    return;
  }

  state.photoBase64 = "";
  state.captions = {};
  renderCaptions();
  els.dropzone.classList.remove("has-photo");
  els.dropContent.innerHTML = "<strong>Loading</strong><small>Compressing for upload</small>";

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const result = await resizeImage(String(reader.result));
      state.photoBase64 = result.split(",")[1] || "";
      state.photoPreviewUrl = result;
      els.preview.src = result;
      els.dropzone.classList.add("has-photo");
      els.dropContent.innerHTML = "<strong>Locked in</strong><small>Tap to swap photo</small>";
    } catch {
      resetPhoto();
      toast("This image format is not supported here. Try JPG or PNG.");
    }
  };
  reader.onerror = () => {
    resetPhoto();
    toast("Could not read that image. Try another photo.");
  };
  reader.readAsDataURL(file);
}

function buildPayload() {
  const payload = {
    photo: state.photoBase64,
    mode: state.mode,
  };

  if (state.mode === "everyday") {
    payload.primary_mood = els.primaryMood.value;
    payload.modifier_mood = els.modifierMood.value || null;
    return payload;
  }

  payload.occasion = els.occasion.value.trim();
  payload.relationship = els.relationship.value.trim();
  payload.tone = els.tone.value;
  return payload;
}

function validatePayload(payload) {
  if (!payload.photo) return "Add a photo first.";
  if (payload.mode === "occasion" && (!payload.occasion || !payload.relationship)) {
    return "Occasion mode needs the occasion and relationship.";
  }
  return "";
}

async function postJson(path, payload) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Something went sideways.");
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The request timed out. Try again with a clearer/smaller photo.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the server. Check that it is still running.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function renderCaptions() {
  const current = getCurrentHistoryItem();
  const captions = current?.captions || state.captions;
  const entries = Object.entries(captions).filter(([, value]) => value);
  els.emptyState.style.display = entries.length ? "none" : "grid";
  const latest = isViewingLatestHistory();
  els.captionGrid.innerHTML = entries
    .map(
      ([length, text]) => `
        <article class="caption-card">
          <header>
            <h2>${labels[length]}</h2>
          </header>
          <p>${escapeHtml(text)}</p>
          <div class="card-actions">
            <button class="mini-button" type="button" data-copy="${length}">Copy</button>
            ${latest ? `<button class="mini-button regen-btn" type="button" data-regenerate="${length}">Regenerate</button>` : ""}
          </div>
        </article>
      `
    )
    .join("");
  refreshHistoryControls();
  updateResultNote();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function copyText(text) {
  await navigator.clipboard.writeText(text);
  toast("Copied.");
}

async function generateCaptions() {
  const payload = buildPayload();
  const problem = validatePayload(payload);
  if (problem) {
    toast(problem);
    return;
  }

  if (activeApiBase === null) await checkApi();
  if (activeApiBase === null) {
    toast("Can't reach the server. Make sure it is running on your Mac.");
    return;
  }

  els.generateButton.disabled = true;
  els.generateButton.querySelector("span").textContent = "Cooking captions";
  renderCaptions();
  els.emptyState.innerHTML = "<span>Reading the photo.</span><strong>Cooking captions now.</strong>";
  showResults();

  try {
    const captions = await postJson("/generate-captions", payload);
    const nextHistory = state.history.slice(-1);
    nextHistory.push({ captions });
    state.history = nextHistory;
    state.historyIndex = state.history.length - 1;
    state.captions = captions;
    renderCaptions();
    refreshHistoryControls();
    updateResultNote();
    toast("Caption deck ready.");
  } catch (error) {
    toast(error.message);
  } finally {
    els.generateButton.disabled = false;
    els.generateButton.querySelector("span").textContent = "Generate captions";
    if (!getCurrentHistoryItem()?.captions || Object.keys(getCurrentHistoryItem()?.captions || {}).length === 0) {
      els.emptyState.innerHTML =
        "<span>Something got in the way.</span><strong>Go back and try again.</strong>";
    }
  }
}

async function regenerate(length) {
  if (!isViewingLatestHistory()) {
    toast("Switch to the latest captions to regenerate.");
    return;
  }

  const current = getCurrentHistoryItem();
  const avoid = current?.captions[length];
  if (!avoid) return;

  try {
    const data = await postJson("/regenerate-caption", {
      ...buildPayload(),
      length,
      avoid,
    });
    if (current) {
      current.captions[length] = data.caption;
      state.captions = current.captions;
    }
    renderCaptions();
    toast(`${labels[length]} caption refreshed.`);
  } catch (error) {
    toast(error.message);
  }
}

els.everydayTab.addEventListener("click", () => setMode("everyday"));
els.occasionTab.addEventListener("click", () => setMode("occasion"));
els.photoInput.addEventListener("change", (event) => {
  readFile(event.target.files[0]);
  els.photoInput.removeAttribute("capture");
});
els.clearButton.addEventListener("click", resetPhoto);
els.backButton.addEventListener("click", showStudio);
els.cameraButton.addEventListener("click", () => {
  els.photoInput.setAttribute("capture", "environment");
  els.photoInput.click();
});
els.generateButton.addEventListener("click", generateCaptions);
els.prevHistory.addEventListener("click", () => {
  if (state.historyIndex > 0) {
    state.historyIndex -= 1;
    renderCaptions();
    updateResultNote();
    refreshHistoryControls();
  }
});
els.removeHistory?.addEventListener("click", () => {
  if (state.history.length === 0) return;
  state.history.splice(state.historyIndex, 1);
  if (state.historyIndex >= state.history.length) {
    state.historyIndex = state.history.length - 1;
  }
  if (state.history.length > 0) {
    state.captions = state.history[state.historyIndex].captions;
  } else {
    state.captions = {};
    state.historyIndex = -1;
  }
  renderCaptions();
  updateResultNote();
  refreshHistoryControls();
  toast("Caption removed.");
});
els.dropzone.addEventListener("pointerdown", () => {
  els.photoInput.removeAttribute("capture");
});

els.dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  els.dropzone.classList.add("dragging");
});

els.dropzone.addEventListener("dragleave", () => {
  els.dropzone.classList.remove("dragging");
});

els.dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  els.dropzone.classList.remove("dragging");
  readFile(event.dataTransfer.files[0]);
});

els.captionGrid.addEventListener("click", (event) => {
  const current = getCurrentHistoryItem();
  const copyLength = event.target.dataset.copy;
  const regenerateLength = event.target.dataset.regenerate;
  if (copyLength && current) copyText(current.captions[copyLength]);
  if (regenerateLength) regenerate(regenerateLength);
});

els.copyAllButton.addEventListener("click", () => {
  const current = getCurrentHistoryItem();
  const text = Object.entries(current?.captions || {})
    .map(([length, caption]) => `${labels[length]}: ${caption}`)
    .join("\n");
  if (!text) {
    toast("Generate captions first.");
    return;
  }
  copyText(text);
});

els.nameDialog.addEventListener("close", () => {
  const name = els.nameInput.value.trim();
  if (!name) return;
  state.userName = name.slice(0, 32);
  localStorage.setItem("captionit_user_name", state.userName);
  refreshPersonalText();
  toast(`Nice to meet you, ${firstName()}.`);
});

refreshPersonalText();
maybeAskName();
checkApi();
refreshHistoryControls();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    if (window.location.protocol === "file:") return;
    navigator.serviceWorker.register("sw.js").catch(() => {
      // The app still works without a service worker, especially on local HTTP phone tests.
    });
  });
}
