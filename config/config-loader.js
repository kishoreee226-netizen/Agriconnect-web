(function loadConfigModule() {
  // 1. Load config.css if not already loaded
  if (!document.querySelector('link[href*="config/config.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "config/config.css?v=1.0";
    document.head.appendChild(link);
  }

  // 2. Fetch and inject header & footer from config.html
  async function initConfigTemplate() {
    try {
      const res = await fetch("config/config.html?v=1.0");
      if (!res.ok) throw new Error("Config template load failed");
      const html = await res.text();

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;

      const headerEl = tempDiv.querySelector("#appMainHeader");
      const footerEl = tempDiv.querySelector("#appMainFooter");

      // Inject Header at top of body if not present
      if (headerEl && !document.querySelector("header")) {
        document.body.prepend(headerEl);
      }

      // Inject Footer at bottom of body if not present
      if (footerEl && !document.querySelector("footer")) {
        document.body.appendChild(footerEl);
      }

      window.configTemplateLoaded = true;

      if (typeof window.renderCompanyDetails === "function") {
        window.renderCompanyDetails();
      }
    } catch (err) {
      console.error("Config Loader Error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initConfigTemplate);
  } else {
    initConfigTemplate();
  }
})();
