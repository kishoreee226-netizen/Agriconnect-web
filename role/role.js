// role/role.js - Pure Role Switcher & View Orchestrator

window.RoleController = {
  _landingRetryCount: 0,

  getFarmerContainer: function() {
    return document.getElementById("farmer-post-container");
  },

  getLabourContainer: function() {
    return document.getElementById("labour-jobs-container");
  },

  getProviderContainer: function() {
    return document.getElementById("provider-hub-container") || document.getElementById("provider-container");
  },

  getPrimaryRegisteredRole: function() {
    const state = window.AppState || {};
    let savedProfile = {};
    try {
      savedProfile = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
    } catch (e) {}

    const profile = state.userProfile || state.user || savedProfile || {};
    return String(
      profile.accountType ||
      profile.role ||
      profile.roleType ||
      profile.userType ||
      profile.type ||
      state.userType ||
      ""
    ).toUpperCase().trim();
  },

  isDedicatedNonFarmer: function() {
    const rawRole = this.getPrimaryRegisteredRole();
    return (
      rawRole === "LABOUR" ||
      rawRole === "LABOURONLY" ||
      rawRole === "LABOUR_ONLY" ||
      rawRole.includes("LABOUR") ||
      rawRole === "PROVIDER" ||
      rawRole === "EQUIPMENT" ||
      rawRole === "TRANSPORT" ||
      rawRole === "SEEDS" ||
      rawRole.includes("PROVIDER")
    );
  },

  applyUserRoleView: function() {
    const state = window.AppState;
    const farmerBox = this.getFarmerContainer();
    const labourBox = this.getLabourContainer();
    const providerBox = this.getProviderContainer();
    const walletBox = document.getElementById("wallet-container") || document.querySelector(".wallet-card");
    const mandiBox = document.getElementById("mandi-container") || document.querySelector(".mandi-card");
    const weatherBox = document.getElementById("weather-container") || document.querySelector(".weather-card");
    const toolsBox = document.getElementById("agri-tools-box");
    const utilsBox = document.getElementById("utilitiesMountSlot");

    // 1. లాగిన్ కానప్పుడు (Public Landing View)
    if (!state || !state.isLoggedIn) {
      this.removeProfileHeader();
      this.removeRoleSwitchBar();

      const pSwitch = document.getElementById("persistent-role-switch-bar");
      if (pSwitch) pSwitch.style.display = "none";

      if (farmerBox) {
        farmerBox.classList.remove("is-hidden");
        farmerBox.style.display = "block";

        this._landingRetryCount = 0;
        const tryRenderFarmer = () => {
          if (window.AppState && window.AppState.isLoggedIn) return;
          if (typeof window.renderFarmerLandingCard === "function") {
            window.renderFarmerLandingCard();
          } else if (this._landingRetryCount < 30) {
            this._landingRetryCount += 1;
            setTimeout(tryRenderFarmer, 120);
          }
        };
        tryRenderFarmer();
      }

      if (labourBox) {
        labourBox.classList.remove("is-hidden");
        labourBox.style.display = "block";
        if (typeof window.renderLabourLandingCard === "function") {
          window.renderLabourLandingCard();
        }
      }

      if (providerBox) {
        providerBox.classList.remove("is-hidden");
        providerBox.style.display = "block";
        if (typeof window.renderProviderLandingCard === "function") {
          window.renderProviderLandingCard();
        }
      }

      if (walletBox) walletBox.style.display = "none";
      if (mandiBox) mandiBox.style.display = "block";
      if (weatherBox) weatherBox.style.display = "block";
      if (toolsBox) toolsBox.style.display = "block";
      if (utilsBox) utilsBox.style.display = "block";
      return;
    }

    // 2. Direct Labour లేదా Provider లాగిన్ అయితే వారి రోల్‌నే లాక్ చేయడం
    const isNonFarmer = this.isDedicatedNonFarmer();
    if (isNonFarmer) {
      const rawRole = this.getPrimaryRegisteredRole();
      const lockedRole = rawRole.includes("LABOUR") ? "LABOUR" : "PROVIDER";
      state.currentRole = lockedRole;
      try {
        localStorage.setItem("agri_current_active_role", lockedRole);
      } catch (e) {}
    }

    this.renderUserProfileBanner();

    const badgeEl = document.querySelector(".profile-banner-badge") || document.querySelector(".badge-role") || document.getElementById("profile-badge");
    const current = String(state.currentRole || "FARMER").toUpperCase();

    if (badgeEl) {
      if (current === "LABOUR") {
        badgeEl.textContent = "కూలీ (Labour)";
        badgeEl.style.background = "#ea580c";
      } else if (current === "PROVIDER") {
        badgeEl.textContent = "యజమాని (Provider)";
        badgeEl.style.background = "#0284c7";
      } else {
        badgeEl.textContent = "రైతు (Farmer)";
        badgeEl.style.background = "#16a34a";
      }
    }

    // 3. 3-Modes Role Switcher Bar నియంత్రణ (కేవలం Farmer లాగిన్‌కు మాత్రమే)
    const pSwitch = document.getElementById("persistent-role-switch-bar");
    if (isNonFarmer) {
      this.removeRoleSwitchBar();
      if (pSwitch) {
        pSwitch.style.display = "none";
        pSwitch.remove();
      }
    } else {
      if (typeof window.mountFarmerPersistentSwitchBar === "function") {
        window.mountFarmerPersistentSwitchBar();
      }
      const updatedPSwitch = document.getElementById("persistent-role-switch-bar");
      if (updatedPSwitch) updatedPSwitch.style.display = "flex";
    }

    if (state.currentRole === "LABOUR") {
      if (farmerBox) farmerBox.style.display = "none";
      if (providerBox) providerBox.style.display = "none";
      if (labourBox) {
        labourBox.classList.remove("is-hidden");
        labourBox.style.display = "block";
        if (typeof window.renderLabourWidget === "function") window.renderLabourWidget();
      }

      if (walletBox) walletBox.style.display = "block";
      if (mandiBox) mandiBox.style.display = "none";
      if (weatherBox) weatherBox.style.display = "none";
      if (toolsBox) toolsBox.style.display = "none";
      if (utilsBox) utilsBox.style.display = "none";
    } else if (state.currentRole === "PROVIDER") {
      if (farmerBox) farmerBox.style.display = "none";
      if (labourBox) labourBox.style.display = "none";
      if (providerBox) {
        providerBox.classList.remove("is-hidden");
        providerBox.style.display = "block";
        if (typeof window.renderProviderDashboardView === "function") {
          window.renderProviderDashboardView(providerBox, state.providerType || "equipment");
        }
      }

      if (walletBox) walletBox.style.display = "block";
      if (mandiBox) mandiBox.style.display = "none";
      if (weatherBox) weatherBox.style.display = "none";
      if (toolsBox) toolsBox.style.display = "none";
      if (utilsBox) utilsBox.style.display = "none";
    } else {
      if (labourBox) labourBox.style.display = "none";
      if (providerBox) providerBox.style.display = "none";
      if (farmerBox) {
        farmerBox.classList.remove("is-hidden");
        farmerBox.style.display = "block";
        if (typeof window.renderFarmerWidget === "function") window.renderFarmerWidget();
      }

      if (walletBox) walletBox.style.display = "block";
      if (weatherBox) weatherBox.style.display = "block";
      if (mandiBox) mandiBox.style.display = "block";
      if (toolsBox) toolsBox.style.display = "block";
      if (utilsBox) utilsBox.style.display = "block";
    }

    if (window.WalletModule && typeof window.WalletModule.render === "function") {
      window.WalletModule.render();
    }

    const isRealFarmer = !isNonFarmer;
    const lBack = document.getElementById("labour-back-to-farmer-bar");
    const pBack = document.getElementById("provider-back-to-farmer-bar");

    if (lBack) lBack.style.display = isRealFarmer ? "block" : "none";
    if (pBack) pBack.style.display = isRealFarmer ? "block" : "none";
  },

  renderUserProfileBanner: function() {
    let banner = document.getElementById("user-profile-banner");
    const state = window.AppState;
    const user = state ? (state.userProfile || state.user) : null;
    if (!user) return;

    const tpl = document.getElementById("role-profile-banner-template");
    if (!tpl) return;

    if (!banner) {
      const fragment = tpl.content.cloneNode(true);
      banner = fragment.querySelector(".user-profile-banner");
      banner.id = "user-profile-banner";

      const mount = document.querySelector(".container") || document.body;
      mount.prepend(banner);
    }

    let roleText = "రైతు (Farmer)";
    let badgeColor = "#16a34a";

    const activeRole = String(state.currentRole || "FARMER").toUpperCase();
    if (activeRole === "LABOUR") {
      roleText = "కూలీ (Labour)";
      badgeColor = "#ea580c";
    } else if (activeRole === "PROVIDER") {
      const pType = state.providerType || "equipment";
      roleText = pType === "transport" ? "🚚 రవాణా యజమాని" : (pType === "seeds" ? "🌱 విత్తనాల డీలర్" : "🚜 పరికరాల యజమాని");
      badgeColor = pType === "transport" ? "#7b1fa2" : (pType === "seeds" ? "#2e7d32" : "#f57c00");
    }

    banner.style.setProperty("--badge-color", badgeColor);

    const nameEl = banner.querySelector(".user-name-text");
    const badgeEl = banner.querySelector(".profile-banner-badge");
    const phoneEl = banner.querySelector(".user-phone-text");
    const villageEl = banner.querySelector(".user-village-text");

    if (nameEl) {
      const existingTag = nameEl.querySelector(".agri-pro-dynamic-tag");
      nameEl.firstChild
        ? (nameEl.firstChild.nodeType === 3 ? (nameEl.firstChild.textContent = user.name || "వినియోగదారుడు") : (nameEl.textContent = user.name || "వినియోగదారుడు"))
        : (nameEl.textContent = user.name || "వినియోగదారుడు");
      if (existingTag && !nameEl.contains(existingTag)) {
        nameEl.appendChild(existingTag);
      }
    }
    if (badgeEl) badgeEl.textContent = roleText;
    if (phoneEl) phoneEl.textContent = user.phone || "";
    if (villageEl) villageEl.textContent = user.village || "";
  },

  removeProfileHeader: function() {
    const banner = document.getElementById("user-profile-banner");
    if (banner) banner.remove();
  },

  renderRoleSwitchBar: function() {
    const state = window.AppState;
    if (!state || !state.isLoggedIn || this.isDedicatedNonFarmer()) {
      this.removeRoleSwitchBar();
      return;
    }

    let switchContainer = document.getElementById("role-switch-container");
    const tpl = document.getElementById("role-dual-switch-template");
    if (!tpl) return;

    if (!switchContainer) {
      const fragment = tpl.content.content ? tpl.content.cloneNode(true) : tpl.content.cloneNode(true);
      switchContainer = fragment.querySelector(".role-switch-container");
      switchContainer.id = "role-switch-container";

      const userBanner = document.getElementById("user-profile-banner");
      if (userBanner && userBanner.parentNode) {
        userBanner.parentNode.insertBefore(switchContainer, userBanner.nextSibling);
      } else {
        const mount = document.querySelector(".container") || document.body;
        mount.prepend(switchContainer);
      }
    }

    const current = String(state.currentRole || "FARMER").toUpperCase();
    const farmerBtn = switchContainer.querySelector("#role-btn-farmer");
    const labourBtn = switchContainer.querySelector("#role-btn-labour");
    const providerBtn = switchContainer.querySelector("#role-btn-provider");

    if (farmerBtn) {
      farmerBtn.className = `role-switch-btn role-switch-farmer ${current === "FARMER" ? "active" : ""}`;
      farmerBtn.onclick = () => window.switchRoleMode("FARMER");
    }
    if (labourBtn) {
      labourBtn.className = `role-switch-btn role-switch-labour ${current === "LABOUR" ? "active" : ""}`;
      labourBtn.onclick = () => window.switchRoleMode("LABOUR");
    }
    if (providerBtn) {
      providerBtn.className = `role-switch-btn role-switch-provider ${current === "PROVIDER" ? "active" : ""}`;
      providerBtn.onclick = () => window.switchRoleMode("PROVIDER");
    }
  },

  removeRoleSwitchBar: function() {
    const switchContainer = document.getElementById("role-switch-container");
    if (switchContainer) switchContainer.remove();
  },

  switchRoleMode: function(targetRole) {
    if (this.isDedicatedNonFarmer()) return;

    if (!window.AppState) window.AppState = {};
    window.AppState.currentRole = targetRole;

    try {
      localStorage.setItem("agri_current_active_role", targetRole);
    } catch (e) {}
    this.applyUserRoleView();

    if (typeof window.updateFarmerSwitchBarActiveState === "function") {
      window.updateFarmerSwitchBarActiveState();
    }
  },

  logoutUser: function() {
    if (!window.AppState) window.AppState = {};
    window.AppState.isLoggedIn = false;
    window.AppState.userProfile = null;
    window.AppState.currentRole = "GUEST";
    try {
      localStorage.removeItem("agri_user_profile");
      localStorage.removeItem("agri_current_active_role");
      localStorage.removeItem("agri_user_role");
    } catch (e) {}
    this.applyUserRoleView();
  }
};

window.applyUserRoleView = () => window.RoleController.applyUserRoleView();
window.switchRoleMode = (r) => window.RoleController.switchRoleMode(r);
window.logoutUser = () => window.RoleController.logoutUser();

document.addEventListener("DOMContentLoaded", function() {
  window.RoleController.applyUserRoleView();
});
