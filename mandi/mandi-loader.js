(function loadMandiModule() {
  if (window.__AGRI_MANDI_LOADER_RUNNING__) return;
  window.__AGRI_MANDI_LOADER_RUNNING__ = true;

  // 1. Load mandi.css if not already loaded (no hardcoded ?v= query)
  if (!document.getElementById("mandi-css-link") && !document.querySelector('link[href*="mandi/mandi.css"]')) {
    const link = document.createElement("link");
    link.id = "mandi-css-link";
    link.rel = "stylesheet";
    link.href = "mandi/mandi.css";
    (document.head || document.documentElement).appendChild(link);
  }

  // 2. Fetch and inject mandi.html into #mandi-container
  async function initMandiTemplate() {
    const container = document.getElementById("mandi-container");
    if (!container) {
      window.__AGRI_MANDI_LOADER_RUNNING__ = false;
      return;
    }

    try {
      const res = await fetch("mandi/mandi.html", { cache: "no-cache" });
      if (!res.ok) throw new Error("Mandi template load failed");
      container.innerHTML = await res.text();
      window.mandiTemplateLoaded = true;

      if (typeof window.renderMandiWidget === "function") {
        window.renderMandiWidget(false);
      }
    } catch (err) {
      console.error("Mandi Loader Error:", err);
    } finally {
      window.__AGRI_MANDI_LOADER_RUNNING__ = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMandiTemplate, { once: true });
  } else {
    initMandiTemplate();
  }
})();
