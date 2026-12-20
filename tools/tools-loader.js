// tools/tools-loader.js
(function initAgriToolsBridge() {
  if (window.__AGRI_TOOLS_LOADER_RUNNING__) return;
  window.__AGRI_TOOLS_LOADER_RUNNING__ = true;

  // పాత్ లొకేషన్ డైనమిక్ గా డిటెక్ట్ చేయడం
  const currentScript = document.currentScript;
  let basePath = "tools/";
  if (currentScript && currentScript.src) {
    try {
      const url = new URL(currentScript.src);
      basePath = url.pathname.substring(0, url.pathname.lastIndexOf("/") + 1);
    } catch (_) {
      basePath = "tools/";
    }
  }
  window.__AGRI_TOOLS_BASE_PATH__ = basePath;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // 1. tools.css ని ఇంజెక్ట్ చేయడం (hardcoded/timestamp ?v= లేకుండా)
  if (!document.getElementById("agri-tools-base-css") && !document.querySelector('link[href*="tools/tools.css"]')) {
    const cssLink = document.createElement("link");
    cssLink.id = "agri-tools-base-css";
    cssLink.rel = "stylesheet";
    cssLink.href = `${basePath}tools.css`;
    (document.head || document.documentElement).appendChild(cssLink);
  }

  async function fetchWithTimeout(url, timeoutMs = 10000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { cache: "no-cache", signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  function injectSubModuleLoaders(toolSubModules) {
    toolSubModules.forEach((mod) => {
      const loaderId = `agri-tool-loader-${mod}`;
      const expectedSrc = `${basePath}${mod}/${mod}-loader.js`;
      if (
        document.getElementById(loaderId) ||
        document.querySelector(`script[src*="${mod}/${mod}-loader.js"]`)
      ) {
        return;
      }

      const scriptTag = document.createElement("script");
      scriptTag.id = loaderId;
      scriptTag.src = expectedSrc;
      scriptTag.onerror = () => console.error(`❌ సబ్-లోడర్ మిస్ అయింది: ${expectedSrc}`);
      (document.body || document.documentElement).appendChild(scriptTag);
    });
  }

  async function mountTools() {
    let containerBox = document.getElementById("agri-tools-box");
    if (!containerBox) {
      console.warn("⚠️ #agri-tools-box నాట్ ఫౌండ్! బాడీ చివర ఆటో-మౌంట్ చేస్తున్నాం...");
      containerBox = document.createElement("div");
      containerBox.id = "agri-tools-box";
      (document.body || document.documentElement).appendChild(containerBox);
    }

    const toolSubModules = [
      "market", "measure", "calendar", "fertilizer",
      "pest", "diary", "crop-doctor", "schemes"
    ];

    // ఇప్పటికే mount అయి ఉంటే మళ్ళీ fetch చేయకుండా sub-loaders మాత్రమే నిర్ధారిస్తాం
    if (window.__AGRI_TOOLS_MOUNTED__ && window.toolsTemplateLoaded) {
      injectSubModuleLoaders(toolSubModules);
      window.__AGRI_TOOLS_LOADER_RUNNING__ = false;
      return;
    }

    try {
      // 2. tools.html ఫెచ్ చేయడం (SW-friendly no-cache + timeout)
      console.log(`[Tools Loader] Fetching: ${basePath}tools.html`);
      const res = await fetchWithTimeout(`${basePath}tools.html`, 10000);
      if (!res.ok) {
        throw new Error(`tools.html లోడ్ కాలేదు (Status: ${res.status}). పాత్ సరిచూడండి: ${basePath}tools.html`);
      }

      const html = await res.text();
      containerBox.innerHTML = html;
      window.toolsTemplateLoaded = true;
      window.__AGRI_TOOLS_MOUNTED__ = true;
      console.log("✅ [Tools Loader] tools.html సక్సెస్‌ఫుల్ గా మౌంట్ అయింది.");

      // 3. 8 సబ్-టూల్స్ లోడర్లను ఒక్కసారి మాత్రమే రన్ చేయడం
      injectSubModuleLoaders(toolSubModules);
    } catch (err) {
      console.error("❌ Tools Loading Failure:", err);
      containerBox.innerHTML = `
        <div style="padding:15px; background:#fff3cd; color:#856404; border-radius:8px; margin:10px 0; font-size:13px;">
          ⚠️ <b>Smart Agri Tools Load Error:</b> ${escapeHtml(err.message)}<br/>
          దయచేసి <code>tools/</code> ఫోల్డర్ లో <code>tools.html</code> ఉందో లేదో సరిచూడండి.
        </div>
      `;
    } finally {
      window.__AGRI_TOOLS_LOADER_RUNNING__ = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountTools, { once: true });
  } else {
    mountTools();
  }
})();

// మోడల్ టైటిల్స్ మ్యాపింగ్ (re-declaration safe)
window.__AGRI_PANEL_TITLES__ = window.__AGRI_PANEL_TITLES__ || {
  market: "🌾 లైవ్ మార్కెట్ యార్డ్ ధరలు",
  measure: "📐 పొలం కొలత & హద్దులు (Field Measure)",
  calendar: "🗓️ రైతు క్యాలెండర్ & పంచాంగం",
  fertilizer: "🧪 ఎరువులు & విత్తనాల డోస్ కాలిక్యులేటర్",
  pest: "🔬 పంట తెగుళ్లు & నివారణ చికిత్స",
  diary: "📝 రైతు ఖర్చులు - ఆదాయం డైరీ",
  "crop-doctor": "🩺 క్రాప్ డాక్టర్ (పంట తెగుళ్లు)",
  schemes: "🏛️ ప్రభుత్వ పథకాలు & సబ్సిడీ"
};

function normalizeToolKey(type) {
  if (type === "crop_doctor" || type === "crop-doctor") return "crop-doctor";
  return type;
}

// మోడల్ హ్యాండ్లర్స్
window.showToolModal = function(type) {
  const key = normalizeToolKey(type);
  const modal = document.getElementById("agriToolModal");
  const titleEl = document.getElementById("agriModalHeaderTitle");
  if (!modal) return;

  document.querySelectorAll(".tool-view-panel").forEach((panel) => {
    panel.classList.remove("active-panel");
    panel.style.display = "none";
  });

  const panelTitles = window.__AGRI_PANEL_TITLES__ || {};
  if (titleEl) titleEl.innerText = panelTitles[key] || "టూల్ వివరాలు";

  const activePanel = document.getElementById(`view-${key}`) || document.getElementById(`view-${type}`);
  if (activePanel) {
    activePanel.classList.add("active-panel");
    activePanel.style.display = "block";
  }

  if (key === "market" && window.updateLiveMandiRates) window.updateLiveMandiRates();
  if (key === "calendar" && window.updateCalendarDate) window.updateCalendarDate();
  if (key === "fertilizer" && window.runFertilizerCalc) window.runFertilizerCalc();
  if (key === "pest" && window.filterPestDetails) window.filterPestDetails(document.getElementById("pestCropSelect")?.value || "chilli");
  if (key === "diary" && window.refreshDiaryUI) window.refreshDiaryUI();
  if (key === "crop-doctor" && window.initCropDoctorTool) window.initCropDoctorTool();
  if (key === "schemes" && window.initSchemesTool) window.initSchemesTool();

  modal.style.display = "flex";
  document.body.classList.add("modal-open-freeze");
};

window.hideToolModal = function(e) {
  if (e && e.target && e.currentTarget && e.target !== e.currentTarget) return;

  const modal = document.getElementById("agriToolModal");
  if (modal) {
    modal.style.display = "none";
    document.body.classList.remove("modal-open-freeze");
  }
  if (window.gpsWatchId) {
    navigator.geolocation.clearWatch(window.gpsWatchId);
    window.gpsWatchId = null;
  }
};
