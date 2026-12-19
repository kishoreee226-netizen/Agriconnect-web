// provider/provider-loader.js - Dynamic Loader for Provider Templates & Styles

(function() {
  // 1. provider.css ఇంజెక్ట్ చేయడం
  if (!document.getElementById("provider-css-link")) {
    const link = document.createElement("link");
    link.id = "provider-css-link";
    link.rel = "stylesheet";
    link.href = "provider/provider.css";
    (document.head || document.documentElement).appendChild(link);
  }

  function applyProviderRoleView() {
    if (window.RoleController && typeof window.RoleController.applyUserRoleView === "function") {
      window.RoleController.applyUserRoleView();
    }
  }

  function mountProviderTemplates() {
    if (document.getElementById("provider-templates-container")) {
      applyProviderRoleView();
      return;
    }

    // 2. provider.html టెంప్లేట్లను DOM లోకి తీసుకురావడం
    fetch("provider/provider.html", { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("provider.html లోడ్ కాలేదు");
        return response.text();
      })
      .then(html => {
        if (document.getElementById("provider-templates-container")) return;

        const div = document.createElement("div");
        div.id = "provider-templates-container";
        div.style.display = "none";
        div.innerHTML = html;
        (document.body || document.documentElement).appendChild(div);

        // వ్యూస్ డిసైడ్ చేసే బాధ్యత role.js చూసుకుంటుంది
        applyProviderRoleView();
      })
      .catch(err => console.error("Provider loader error:", err));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountProviderTemplates);
  } else {
    mountProviderTemplates();
  }
})();
