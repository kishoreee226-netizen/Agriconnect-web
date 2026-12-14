(function loadMandiModule() {
  // 1. Load mandi.css if not already loaded
  if (!document.querySelector('link[href*="mandi/mandi.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "mandi/mandi.css?v=1.0";
    document.head.appendChild(link);
  }

  // 2. Fetch and inject mandi.html into #mandi-container
  async function initMandiTemplate() {
    const container = document.getElementById("mandi-container");
    if (!container) return;

    try {
      const res = await fetch("mandi/mandi.html?v=1.0");
      if (!res.ok) throw new Error("Mandi template load failed");
      container.innerHTML = await res.text();
      window.mandiTemplateLoaded = true;

      if (typeof window.renderMandiWidget === "function") {
        window.renderMandiWidget();
      }
    } catch (err) {
      console.error("Mandi Loader Error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMandiTemplate);
  } else {
    initMandiTemplate();
  }
})();
