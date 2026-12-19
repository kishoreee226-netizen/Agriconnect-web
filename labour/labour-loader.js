// labour/labour-loader.js - Dynamic Loader for Labour Templates & Styles

(function() {
  // 1. labour.css ఇంజెక్ట్ చేయడం
  if (!document.getElementById("labour-css-link")) {
    const link = document.createElement("link");
    link.id = "labour-css-link";
    link.rel = "stylesheet";
    link.href = "labour/labour.css";
    (document.head || document.documentElement).appendChild(link);
  }

  function renderLabourByState() {
    if (!window.AppState || !window.AppState.isLoggedIn) {
      if (typeof window.renderLabourLandingCard === "function") {
        window.renderLabourLandingCard();
      }
    } else if (
      window.AppState.currentRole === "LABOUR" ||
      window.AppState.userType === "LABOURONLY" ||
      window.AppState.userType === "LABOUR_ONLY"
    ) {
      if (typeof window.renderLabourWidget === "function") {
        window.renderLabourWidget();
      }
    }
  }

  function mountLabourTemplates() {
    if (document.getElementById("labour-templates-container")) {
      renderLabourByState();
      return;
    }

    // 2. labour.html టెంప్లేట్లను DOM లోకి తీసుకురావడం
    fetch("labour/labour.html", { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("labour.html లోడ్ కాలేదు");
        return response.text();
      })
      .then(html => {
        if (document.getElementById("labour-templates-container")) return;

        const div = document.createElement("div");
        div.id = "labour-templates-container";
        div.style.display = "none";
        div.innerHTML = html;
        (document.body || document.documentElement).appendChild(div);

        renderLabourByState();
      })
      .catch(err => console.error("Labour loader error:", err));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountLabourTemplates);
  } else {
    mountLabourTemplates();
  }
})();
