// auth/auth.js - Complete Auth Engine & Strict Role-Locked UI Controller

// --- 1. Global State & Session Init ---
window.AppState = window.AppState || {};
window.AppState.isLoggedIn = false;
window.AppState.userProfile = null;
window.AppState.currentRole = null;

function normalizeRoleName(raw) {
  const val = String(raw || 'FARMER').toUpperCase().trim();
  if (val === 'LABOUR_ONLY' || val.includes('LABOUR')) return 'LABOUR';
  if (val.includes('PROVIDER') || val === 'EQUIPMENT' || val === 'TRANSPORT' || val === 'SEEDS') return 'PROVIDER';
  return 'FARMER';
}

function getTeluguRoleLabel(role) {
  if (role === 'LABOUR') return 'కూలీ (Labour)';
  if (role === 'PROVIDER') return 'యజమాని (Provider)';
  return 'రైతు (Farmer)';
}

(function initUserSession() {
  try {
    const saved = localStorage.getItem("agri_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.phone) {
        const normalizedPrimary = normalizeRoleName(parsed.roleType || parsed.userType || parsed.role);

        window.AppState.isLoggedIn = true;
        window.AppState.userProfile = parsed;
        window.AppState.userType = normalizedPrimary;
        window.AppState.providerType = parsed.providerType || 'equipment';

        // Direct LABOUR లేదా PROVIDER అయితే ఎప్పుడూ వాళ్ల స్వంత రోల్‌నే ఉంచాలి
        if (normalizedPrimary === 'LABOUR' || normalizedPrimary === 'PROVIDER') {
          window.AppState.currentRole = normalizedPrimary;
          localStorage.setItem("agri_current_active_role", normalizedPrimary);
        } else {
          const savedRole = localStorage.getItem("agri_current_active_role");
          window.AppState.currentRole = savedRole || 'FARMER';
        }
      }
    }
  } catch (e) {
    console.error("Session restore error:", e);
  }
})();

window.getActiveUserPhone = function() {
  if (window.AppState && window.AppState.userProfile && window.AppState.userProfile.phone) {
    return window.AppState.userProfile.phone.trim();
  }
  try {
    const saved = localStorage.getItem("agri_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      return (parsed.phone || "").trim();
    }
  } catch (e) {}
  return "";
};

// --- 2. Registration & Cloud Sync (With Duplicate Role Check) ---
window.registerUniversalUser = async function(profileData) {
  const { name, phone, village, roleType, pin, providerType } = profileData;

  if (!name || !name.trim()) { alert("దయచేసి మీ పేరు నమోదు చేయండి."); return false; }
  if (!phone || phone.trim().length !== 10 || !/^[0-9]{10}$/.test(phone.trim())) {
    alert("దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి."); return false;
  }
  if (!village || !village.trim()) { alert("దయచేసి మీ గ్రామం పేరు నమోదు చేయండి."); return false; }

  const cleanPin = (pin || "").toString().trim();
  if (!cleanPin || !/^[0-9]{4}$/.test(cleanPin)) {
    alert("దయచేసి 4 అంకెల సెక్యూరిటీ పిన్ నమోదు చేయండి."); return false;
  }

  const cleanPhone = phone.trim();
  const assignedRole = normalizeRoleName(roleType);
  const resolvedProviderType = providerType || window.AppState.providerType || 'equipment';

  // Firestore లో ఈ నంబర్ ఇప్పటికే వేరే రోల్‌తో రిజిస్టర్ అయి ఉంటే ఆపడం
  if (window.db && window.db.collection) {
    try {
      const existingSnap = await window.db.collection("users").doc(cleanPhone).get();
      if (existingSnap.exists) {
        const oldData = existingSnap.data();
        const oldRole = normalizeRoleName(oldData.roleType || oldData.userType || oldData.role);
        if (oldRole !== assignedRole) {
          alert(`⚠️ ఈ మొబైల్ నంబర్ ఇప్పటికే "${getTeluguRoleLabel(oldRole)}" గా నమోదు చేయబడింది. దయచేసి ఆ విభాగంలోనే లాగిన్ అవ్వండి.`);
          return false;
        }
      }
    } catch (e) {}
  }

  const profile = {
    name: name.trim(),
    phone: cleanPhone,
    village: village.trim(),
    roleType: assignedRole,
    userType: assignedRole,
    role: assignedRole,
    providerType: resolvedProviderType,
    pin: cleanPin,
    updatedAt: new Date().toISOString()
  };

  window.AppState.isLoggedIn = true;
  window.AppState.userType = assignedRole;
  window.AppState.currentRole = assignedRole;
  window.AppState.providerType = resolvedProviderType;
  window.AppState.userProfile = profile;

  try {
    localStorage.setItem('agri_user_profile', JSON.stringify(profile));
    localStorage.setItem('agri_last_user', JSON.stringify(profile));
    localStorage.setItem('agri_current_active_role', assignedRole);
  } catch (e) {}

  if (window.AgriDB && typeof window.AgriDB.saveUser === 'function') {
    window.AgriDB.saveUser(profile);
  } else if (window.db && window.db.collection) {
    window.db.collection("users").doc(cleanPhone).set(profile, { merge: true }).catch(console.error);
  }

  return true;
};

// --- 3. Fast Login with 4-Digit PIN & Strict Role Verification ---
window.loginWithPin = async function(phone, inputPin, expectedRole = 'FARMER') {
  const cleanPhone = (phone || "").toString().trim();
  const cleanPin = (inputPin || "").toString().trim();

  if (!cleanPhone || cleanPhone.length !== 10 || !/^[0-9]{10}$/.test(cleanPhone)) {
    alert("దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి."); return false;
  }
  if (!cleanPin || cleanPin.length !== 4 || !/^[0-9]{4}$/.test(cleanPin)) {
    alert("దయచేసి 4 అంకెల పిన్ నమోదు చేయండి."); return false;
  }

  const normalizedExpected = normalizeRoleName(expectedRole);

  // Helper: యూజర్ రిజిస్టర్ అయిన రోల్ vs లాగిన్ అవుతున్న కార్డు రోల్ సరిపోల్చడం
  const verifyAndApplySession = (userObj) => {
    const registeredRole = normalizeRoleName(userObj.roleType || userObj.userType || userObj.role);

    if (registeredRole !== normalizedExpected) {
      alert(`⚠️ ఈ మొబైల్ నంబర్ "${getTeluguRoleLabel(registeredRole)}" ఖాతాగా మాత్రమే నమోదు చేయబడింది.\n\nదయచేసి "${getTeluguRoleLabel(registeredRole)}" కార్డు ద్వారా లాగిన్ అవ్వండి.`);
      return false;
    }

    const resolvedProviderType = userObj.providerType || window.AppState?.providerType || 'equipment';
    const syncedUser = {
      ...userObj,
      roleType: registeredRole,
      userType: registeredRole,
      role: registeredRole,
      providerType: resolvedProviderType
    };

    window.AppState.isLoggedIn = true;
    window.AppState.userProfile = syncedUser;
    window.AppState.userType = registeredRole;
    window.AppState.currentRole = registeredRole;
    window.AppState.providerType = resolvedProviderType;

    try {
      localStorage.setItem("agri_user_profile", JSON.stringify(syncedUser));
      localStorage.setItem("agri_last_user", JSON.stringify(syncedUser));
      localStorage.setItem("agri_current_active_role", registeredRole);
    } catch (e) {}

    return syncedUser;
  };

  // A. Firebase Firestore Cloud Check (ముందుగా క్లౌడ్ నుండి అసలు రోల్ చెక్ చేయడం)
  if (window.db && window.db.collection) {
    try {
      const snap = await window.db.collection("users").doc(cleanPhone).get();
      if (snap.exists) {
        const cloudUser = snap.data();
        if (cloudUser.pin === cleanPin) {
          return verifyAndApplySession(cloudUser);
        } else {
          alert("తప్పుడు పిన్! దయచేసి సరైన 4 అంకెల పిన్ నమోదు చేయండి.");
          return false;
        }
      }
    } catch (err) {
      console.error("Cloud login check error:", err);
    }
  }

  // B. LocalStorage Fallback Check
  try {
    const saved = localStorage.getItem("agri_user_profile") || localStorage.getItem("agri_last_user");
    if (saved) {
      const user = JSON.parse(saved);
      if (user.phone === cleanPhone) {
        if (user.pin === cleanPin) {
          return verifyAndApplySession(user);
        } else {
          alert("తప్పుడు పిన్! దయచేసి సరైన 4 అంకెల పిన్ నమోదు చేయండి.");
          return false;
        }
      }
    }
  } catch (e) {}

  alert("ఈ మొబైల్ నంబర్ నమోదు కాలేదు. దయచేసి కొత్త ఖాతా నమోదు చేసుకోండి.");
  return false;
};

// --- 4. Logout ---
window.logoutUser = function() {
  if (window.AppState) {
    window.AppState.isLoggedIn = false;
    window.AppState.userProfile = null;
    window.AppState.userType = null;
    window.AppState.providerType = null;
    window.AppState.currentRole = "GUEST";
  }
  try {
    localStorage.removeItem("agri_user_profile");
    localStorage.removeItem("agri_last_user");
    localStorage.removeItem("agri_current_active_role");
    localStorage.removeItem("agri_user_role");
  } catch (e) {}

  if (typeof window.applyUserRoleView === 'function') {
    window.applyUserRoleView();
  } else {
    location.reload();
  }
};

// --- 5. UI Modal Controller (AuthModule) ---
window.AuthModule = {
  currentRole: 'FARMER',
  targetContainer: null,

  roleConfigs: {
    FARMER: { theme: 'role-theme-farmer', icon: '🌾', label: 'రైతు లాగిన్' },
    LABOUR: { theme: 'role-theme-labour', icon: '👷', label: 'కూలీల లాగిన్' },
    LABOUR_ONLY: { theme: 'role-theme-labour', icon: '👷', label: 'కూలీల లాగిన్' },
    PROVIDER: { theme: 'role-theme-provider', icon: '🤝', label: 'యజమానుల కేంద్రం' }
  },

  isLoggedIn: function() {
    return !!(window.AppState && window.AppState.isLoggedIn);
  },

  open: function(options = {}) {
    const rawRole = (typeof options === 'string') ? options : (options.role || 'FARMER');
    this.currentRole = normalizeRoleName(rawRole);
    this.targetContainer = options.target || null;

    const modal = document.getElementById('agriAuthModal');
    if (!modal) return;

    const cfg = this.roleConfigs[this.currentRole] || this.roleConfigs.FARMER;
    modal.className = `agri-auth-overlay ${cfg.theme}`;

    const iconEl = document.getElementById('authBadgeIcon');
    const badgeEl = document.getElementById('authBadgeText');
    if (iconEl) iconEl.innerText = cfg.icon;
    if (badgeEl) badgeEl.innerText = cfg.label;

    // Provider కేటగిరీ డ్రాప్‌డౌన్ (పరికరాలు / రవాణా / విత్తనాలు)
    const provCatBox = document.getElementById('regProviderCategoryBox');
    const provSelect = document.getElementById('regProviderTypeSelect');
    if (provCatBox) {
      provCatBox.style.display = (this.currentRole === 'PROVIDER') ? 'block' : 'none';
    }
    if (provSelect && window.AppState?.providerType) {
      provSelect.value = window.AppState.providerType;
    }

    const savedUser = window.AppState && window.AppState.userProfile;
    const phoneRow = document.getElementById('authPhoneRow');
    const phoneInput = document.getElementById('authMobileInput');
    const pinInput = document.getElementById('authPinInput');
    const subText = document.getElementById('authCardSub');
    if (pinInput) pinInput.value = '';

    // కేవలం అదే రోల్ కు సంబంధించిన యూజర్ డేటా ఉంటేనే ఆటోమేటిక్ గా పిన్ స్క్రీన్ వస్తుంది
    if (savedUser && savedUser.phone && normalizeRoleName(savedUser.roleType || savedUser.userType) === this.currentRole) {
      if (phoneRow) phoneRow.style.display = 'none';
      if (phoneInput) phoneInput.value = savedUser.phone;
      if (subText) subText.innerText = `${savedUser.name || 'వినియోగదారుడు'} (${savedUser.phone})`;
      this.toggleView('PIN');
    } else {
      if (phoneRow) phoneRow.style.display = 'flex';
      if (phoneInput) phoneInput.value = '';
      if (subText) subText.innerText = 'కొనసాగడానికి వివరాలు నమోదు చేయండి';
      this.toggleView('PIN');
    }

    modal.style.display = 'flex';
    document.body.classList.add('modal-open-freeze');
    setTimeout(() => {
      if (phoneRow && phoneRow.style.display !== 'none' && phoneInput) {
        phoneInput.focus();
      } else if (pinInput) {
        pinInput.focus();
      }
    }, 200);
  },

  close: function() {
    const modal = document.getElementById('agriAuthModal');
    if (modal) modal.style.display = 'none';
    document.body.classList.remove('modal-open-freeze');
    this.targetContainer = null;
  },

  toggleView: function(view) {
    const pinBox = document.getElementById('authPinFlow');
    const regBox = document.getElementById('authRegisterFlow');
    if (pinBox) pinBox.style.display = (view === 'PIN') ? 'block' : 'none';
    if (regBox) regBox.style.display = (view === 'REGISTER') ? 'block' : 'none';
  },

  submitLogin: async function() {
    const phoneInput = document.getElementById('authMobileInput');
    const phone = (phoneInput?.value || window.getActiveUserPhone()).trim();
    const pin = document.getElementById('authPinInput')?.value.trim();

    if (!phone || phone.length !== 10) {
      alert('దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'); return;
    }
    if (!pin || pin.length !== 4) {
      alert('దయచేసి 4 అంకెల సెక్యూరిటీ పిన్ నమోదు చేయండి.'); return;
    }

    const user = await window.loginWithPin(phone, pin, this.currentRole);
    if (user) {
      this.handleSuccessRedirect();
    }
  },

  submitRegister: async function() {
    const name = document.getElementById('regNameInput')?.value;
    const phone = document.getElementById('regPhoneInput')?.value;
    const village = document.getElementById('regVillageInput')?.value;
    const pin = document.getElementById('regPinInput')?.value;
    const providerType = document.getElementById('regProviderTypeSelect')?.value || window.AppState?.providerType || 'equipment';

    const ok = await window.registerUniversalUser({
      name, phone, village, pin, roleType: this.currentRole, providerType
    });

    if (ok) {
      alert('నమోదు విజయవంతమైంది!');
      this.handleSuccessRedirect();
    }
  },

  handleSuccessRedirect: function() {
    this.close();

    // కేంద్ర ట్రాఫిక్ కంట్రోలర్ వ్యూ అప్‌డేట్ ట్రిగ్గర్
    if (typeof window.applyUserRoleView === 'function') {
      window.applyUserRoleView();
    } else if (window.RoleController && typeof window.RoleController.applyUserRoleView === 'function') {
      window.RoleController.applyUserRoleView();
    }
  }
};

// --- 6. Global Forwarding Bridge (రైతు & కూలీ కార్డుల కోసం) ---
window.openLoginModal = function(role) {
  window.AuthModule.open({ role: role || 'FARMER' });
};

window.closeLoginModal = function() {
  window.AuthModule.close();
};

// --- 7. Live Pro Status Sync from Firestore ---
window.syncUserProStatus = function() {
  const phone = window.getActiveUserPhone();
  if (!phone || !window.db || !window.db.collection) return;

  window.db.collection("users").doc(phone).onSnapshot((doc) => {
    if (!doc.exists) return;
    const data = doc.data();
    const isProNow = Boolean(data.isPro);

    if (window.AppState && window.AppState.userProfile) {
      window.AppState.userProfile.isPro = isProNow;
      try {
        localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
      } catch (e) {}
    }

    if (window.RoleController && typeof window.RoleController.renderUserProfileBanner === "function") {
      window.RoleController.renderUserProfileBanner();
    }
  });
};

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (window.AppState?.isLoggedIn) window.syncUserProStatus();
  }, 1000);
});
