// farmer/farmer-loader.js - Dynamic Loader for Farmer Templates & Styles

(function() {
  // 1. farmer.css ఇంజెక్ట్ చేయడం
  if (!document.getElementById("farmer-css-link")) {
    const link = document.createElement("link");
    link.id = "farmer-css-link";
    link.rel = "stylesheet";
    link.href = "farmer/farmer.css";
    (document.head || document.documentElement).appendChild(link);
  }

  function renderFarmerByState() {
    if (!window.AppState || !window.AppState.isLoggedIn) {
      if (typeof window.renderFarmerLandingCard === "function") {
        window.renderFarmerLandingCard();
      }
    } else if (window.AppState.currentRole === "FARMER") {
      if (typeof window.renderFarmerWidget === "function") {
        window.renderFarmerWidget();
      }
    }
  }

  function mountFarmerTemplates() {
    if (document.getElementById("farmer-templates-container")) {
      renderFarmerByState();
      return;
    }

    // 2. farmer.html టెంప్లేట్లను DOM లోకి తీసుకురావడం
    fetch("farmer/farmer.html", { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("farmer.html లోడ్ కాలేదు");
        return response.text();
      })
      .then(html => {
        if (document.getElementById("farmer-templates-container")) return;

        const div = document.createElement("div");
        div.id = "farmer-templates-container";
        div.style.display = "none";
        div.innerHTML = html;
        (document.body || document.documentElement).appendChild(div);

        renderFarmerByState();
      })
      .catch(err => console.error("Farmer loader error:", err));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountFarmerTemplates);
  } else {
    mountFarmerTemplates();
  }
})();
