(function loadConfigModule() {
  if (!document.querySelector('link[href*="config/config.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "config/config.css?v=1.1";
    document.head.appendChild(link);
  }

  async function initConfigTemplate() {
    try {
      const res = await fetch("config/config.html?v=1.2");
      if (!res.ok) throw new Error("Config template load failed");
      const html = await res.text();

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;

      const loadedHeader = tempDiv.querySelector("#appMainHeader");
      const loadedFooter = tempDiv.querySelector("#appMainFooter");

      // 1. Header లోపల బ్రాండ్ లోగోను ముందు వైపు (left) ఉంచడం (కుడివైపు Menu బటన్‌కు ఇబ్బంది లేకుండా)
      let targetHeader = document.querySelector("header");
      if (!targetHeader) {
        targetHeader = document.createElement("header");
        targetHeader.id = "appMainHeader";
        targetHeader.className = "app-header-container";
        document.body.prepend(targetHeader);
      }
      if (loadedHeader && !targetHeader.querySelector(".header-brand")) {
        const brandDiv = loadedHeader.querySelector(".header-brand");
        if (brandDiv) targetHeader.prepend(brandDiv);
      }

      // 2. Footer లోపల కంపెనీ వివరాలు నింపడం
      let targetFooter = document.querySelector("footer");
      if (!targetFooter) {
        targetFooter = document.createElement("footer");
        targetFooter.id = "appMainFooter";
        targetFooter.className = "app-footer";
        document.body.appendChild(targetFooter);
      }
      if (loadedFooter) {
        targetFooter.innerHTML = loadedFooter.innerHTML;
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
