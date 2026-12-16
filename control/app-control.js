// control/app-control.js - Complete Zero-Touch Global Control, Role-Targeted Notice, Mobile Push Bar, Pro Expiry, Verified Badge, Force Update, Ticket Alert & Live Presence & Global Branded Allert & Smart Toast Engine

// ==================== GLOBAL BRANDED ALERT & SMART TOAST ENGINE ====================
(function () {
  // 1. Toast Notification (3 సెకన్లలో ఆటోమేటిక్‌గా మాయమవుతుంది)
  window.showAgriToast = function (message, type = "success") {
    let toast = document.getElementById("agri-smart-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "agri-smart-toast";
      toast.style.cssText =
        "position:fixed;bottom:82px;left:50%;transform:translateX(-50%) translateY(20px);color:#fff;padding:11px 18px;border-radius:14px;font-size:13.5px;font-weight:700;z-index:9999998;opacity:0;pointer-events:none;transition:all 0.25s ease;box-shadow:0 8px 22px rgba(0,0,0,0.25);max-width:90%;text-align:center;line-height:1.4;";
      document.body.appendChild(toast);
    }

    toast.style.background = type === "error" ? "#b91c1c" : "#15803d";
    toast.textContent = String(message ?? "");
    toast.style.opacity = "1";
    toast.style.transform = "translateX(-50%) translateY(0)";

    clearTimeout(window._agriToastTimer);
    window._agriToastTimer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50%) translateY(20px)";
    }, 3200);
  };

      // 2. Branded Modal Alert (error = Red, warning = Yellow/Amber, info = Green)
  window.showAgriAlert = function (message, title = "AgriConnect", variant = "info") {
    let modal = document.getElementById("agri-custom-alert-overlay");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "agri-custom-alert-overlay";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,0.65);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(2px);";
      modal.innerHTML = `
        <div id="agri-custom-alert-card" style="background:#ffffff;border-radius:18px;max-width:340px;width:100%;padding:20px;box-shadow:0 14px 34px rgba(0,0,0,0.28);border-top:5px solid #16a34a;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <img src="logo.png" alt="AgriConnect" style="width:26px;height:26px;border-radius:50%;object-fit:cover;" onerror="this.style.display='none'">
            <span id="agri-custom-alert-title" style="font-size:17px;font-weight:800;color:#1b5e20;">AgriConnect</span>
          </div>
          <div id="agri-custom-alert-msg" style="font-size:14.5px;color:#1e293b;line-height:1.55;margin-bottom:18px;white-space:pre-line;"></div>
          <div style="text-align:right;">
            <button type="button" id="agri-custom-alert-ok" style="background:#16a34a;color:#ffffff;border:none;padding:9px 24px;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;">OK</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById("agri-custom-alert-ok").onclick = function () {
        modal.style.display = "none";
      };
      modal.onclick = function (e) {
        if (e.target === modal) modal.style.display = "none";
      };
    }

    // 3 రంగుల సెట్టింగ్ (Error -> Red, Warning -> Yellow/Amber, Info -> Green)
    let accentColor = "#16a34a"; // Green
    let titleColor = "#1b5e20";

    if (variant === "error" || variant === true) {
      accentColor = "#dc2626"; // Red
      titleColor = "#991b1b";
    } else if (variant === "warning") {
      accentColor = "#d97706"; // Deep Yellow / Amber (తెలుపు అక్షరాలు స్పష్టంగా కనిపించడానికి)
      titleColor = "#92400e";
    }

    const card = document.getElementById("agri-custom-alert-card");
    const titleEl = document.getElementById("agri-custom-alert-title");
    const okBtn = document.getElementById("agri-custom-alert-ok");

    if (card) card.style.borderTopColor = accentColor;
    if (titleEl) {
      titleEl.style.color = titleColor;
      titleEl.textContent = title;
    }
    if (okBtn) okBtn.style.background = accentColor;

    document.getElementById("agri-custom-alert-msg").textContent = String(message ?? "");
    modal.style.display = "flex";
  };

  // 3. Smart Auto-Router: సక్సెస్ -> Toast | వార్నింగ్ -> Yellow Alert | ఎర్రర్ -> Red Alert | సాధారణం -> Green Alert
  window.alert = function (msg) {
    const text = String(msg ?? "");
    const isQuickSuccess =
      text.startsWith("✅") ||
      text.startsWith("🔔") ||
      text.includes("విజయవంతంగా") ||
      text.includes("ధన్యవాదాలు");

    if (isQuickSuccess) {
      window.showAgriToast(text, "success");
      return;
    }

    const isWarning =
      text.startsWith("⚠️") ||
      text.startsWith("⏳") ||
      text.includes("సరైన") ||
      text.includes("దయచేసి");

    const isError =
      text.startsWith("❌") ||
      text.startsWith("⛔") ||
      text.includes("సమస్య") ||
      text.includes("తప్పు") ||
      text.includes("విఫలమైంది") ||
      text.includes("క్షమించండి");

    let variant = "info";
    if (isError) variant = "error";
    else if (isWarning) variant = "warning";

    window.showAgriAlert(text, "AgriConnect", variant);
  };

})();

// ==================== Zero-Touch Global Control,Role-Targeted Notice, Mobile Push Bar, Pro Expiry, Verified Badge, Force Update, Ticket Alert & Live Presence Engine ====================
(function initAgriControlEngine() {
  const LOCAL_APP_VERSION_KEY = "agri_client_app_version";

  // 1. UI Styles ఇంజెక్ట్ చేయడం
  const style = document.createElement('style');
  style.textContent = `
    #agri-global-notice-bar {
      background: linear-gradient(90deg, #1b5e20, #2e7d32);
      color: #fff; padding: 8px 14px; font-size: 13px; font-weight: 700;
      display: none; align-items: center; justify-content: space-between;
      gap: 10px; position: sticky; top: 0; z-index: 9990;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    #agri-update-bar {
      background: linear-gradient(90deg, #0284c7, #0369a1);
      color: #fff; padding: 8px 14px; font-size: 13px; font-weight: 700;
      display: none; align-items: center; justify-content: space-between;
      gap: 10px; position: sticky; top: 0; z-index: 9992;
    }
    .agri-update-btn {
      background: #fff; color: #0369a1; border: none; padding: 4px 10px;
      border-radius: 6px; font-weight: 800; font-size: 12px; cursor: pointer;
    }
    #agri-ticket-toast {
      position: fixed; bottom: 76px; left: 50%; transform: translateX(-50%);
      background: #14532d; color: #fff; padding: 11px 16px; border-radius: 12px;
      font-size: 13px; font-weight: 700; z-index: 9995; display: none;
      align-items: center; gap: 10px; box-shadow: 0 8px 20px rgba(0,0,0,0.25);
      max-width: 92%;
    }
    #agri-app-pause-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.96);
      color: #fff; z-index: 999999; display: none; flex-direction: column;
      align-items: center; justify-content: center; text-align: center; padding: 24px;
    }
    .agri-pro-pill {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #fff; font-size: 11px; font-weight: 800;
      padding: 2px 8px; border-radius: 10px; margin-left: 5px;
      display: inline-block; vertical-align: middle;
    }
    .agri-verified-pill {
      background: #0284c7; color: #fff; font-size: 10.5px; font-weight: 800;
      padding: 2px 7px; border-radius: 10px; margin-left: 5px;
      display: inline-block; vertical-align: middle;
    }
    .agri-upgrade-mini-btn {
      background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
      font-size: 10.5px; font-weight: 800; padding: 2px 7px;
      border-radius: 8px; margin-left: 6px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  // 2. DOM Elements జతచేయడం
  function ensureControlElements() {
    if (!document.getElementById('agri-update-bar')) {
      const updateBar = document.createElement('div');
      updateBar.id = 'agri-update-bar';
      updateBar.innerHTML = `
        <span>🆕 కొత్త అప్‌డేట్ సిద్ధంగా ఉంది! తాజా ఫీచర్ల కోసం రీఫ్రెష్ చేయండి.</span>
        <button type="button" class="agri-update-btn" onclick="window.forceAgriAppReload()">🔄 Update</button>
      `;
      document.body.prepend(updateBar);
    }

    if (!document.getElementById('agri-global-notice-bar')) {
      const noticeBar = document.createElement('div');
      noticeBar.id = 'agri-global-notice-bar';
      noticeBar.innerHTML = `
        <span id="agri-global-notice-text"></span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.prepend(noticeBar);
    }

    if (!document.getElementById('agri-ticket-toast')) {
      const toast = document.createElement('div');
      toast.id = 'agri-ticket-toast';
      toast.innerHTML = `
        <span id="agri-ticket-toast-text">✅ మీ సమస్య (Ticket) పరిష్కరించబడింది!</span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.appendChild(toast);
    }

    if (!document.getElementById('agri-app-pause-overlay')) {
      const pauseOverlay = document.createElement('div');
      pauseOverlay.id = 'agri-app-pause-overlay';
      pauseOverlay.innerHTML = `
        <div style="font-size:52px; margin-bottom:12px;">⏸️</div>
        <h2 style="margin:0 0 8px; color:#fbbf24;">AgriConnect తాత్కాలిక విరామం</h2>
        <p id="agri-pause-reason" style="max-width:340px; font-size:15px; line-height:1.5; color:#e2e8f0;">
          యాప్‌లో కొత్త అప్‌డేట్స్ జరుగుతున్నాయి. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.
        </p>
      `;
      document.body.appendChild(pauseOverlay);
    }
  }

  let latestServerVersion = "";
  window.forceAgriAppReload = async function() {
    if (latestServerVersion) {
      localStorage.setItem(LOCAL_APP_VERSION_KEY, latestServerVersion);
    }
    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      } catch (e) {}
    }
    window.location.reload(true);
  };

  // 🔔 మెనూ బార్ లోని గంట బటన్ క్లిక్ చేసినప్పుడు మొబైల్ నోటిఫికేషన్లు ఆన్ చేయడం
  window.toggleAppNotifications = async function() {
    if (!("Notification" in window)) {
      alert("⚠️ మీ బ్రౌజర్ నోటిఫికేషన్లను సపోర్ట్ చేయదు.");
      return;
    }

    if (Notification.permission === "granted") {
      alert("🔔 మీ ఫోన్‌లో AgriConnect నోటిఫికేషన్లు ఇప్పటికే ఆన్ చేసి ఉన్నాయి!");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      localStorage.setItem("agri_notif_enabled", "true");
      alert("✅ నోటిఫికేషన్లు విజయవంతంగా ఆన్ అయ్యాయి! అడ్మిన్ పంపే ముఖ్యమైన సమాచారం నేరుగా మీ ఫోన్‌కు వస్తుంది.");
    } else {
      alert("⚠️ మీరు నోటిఫికేషన్లకు అనుమతి ఇవ్వలేదు. బ్రౌజర్ సెట్టింగ్స్‌లో Allow చేయండి.");
    }
  };

  // మొబైల్ నోటిఫికేషన్ బార్‌లో అలర్ట్ చూపించడం
  async function showMobileSystemNotification(title, bodyText, tagName = "agriconnect-notice") {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body: bodyText,
          icon: "/Agriconnect-web/icon-192.png",
          badge: "/Agriconnect-web/icon-192.png",
          vibrate: [200, 100, 200],
          tag: tagName
        });
      } else {
        new Notification(title, {
          body: bodyText,
          icon: "/Agriconnect-web/icon-192.png"
        });
      }
    } catch (e) {
      console.warn("System notification error:", e);
    }
  }

  function getActiveNormalizedRole() {
    let raw = window.AppState?.currentRole || window.AppState?.userProfile?.roleType || window.AppState?.userProfile?.role;
    if (!raw) {
      try {
        const saved = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
        raw = localStorage.getItem("agri_current_active_role") || saved.roleType || saved.role || "FARMER";
      } catch (e) {
        raw = "FARMER";
      }
    }
    const r = String(raw).toUpperCase();
    if (r.includes("LABOUR")) return "LABOUR";
    if (r.includes("PROVIDER")) return "PROVIDER";
    return "FARMER";
  }

  let latestGlobalConfig = null;
  function applyGlobalNoticeBanner() {
    const cfg = latestGlobalConfig;
    const noticeBar = document.getElementById('agri-global-notice-bar');
    const noticeText = document.getElementById('agri-global-notice-text');
    if (!noticeBar || !noticeText || !cfg) return;

    if (cfg.globalNoticeActive && cfg.globalNoticeText) {
      const targetRole = String(cfg.globalNoticeTarget || 'ALL').toUpperCase();
      const myRole = getActiveNormalizedRole();

      if (targetRole === 'ALL' || targetRole === myRole) {
        noticeText.textContent = `📢 ${cfg.globalNoticeText}`;
        noticeBar.style.display = 'flex';

        // కొత్త నోటీసు వచ్చినప్పుడు మొబైల్ నోటిఫికేషన్ బార్‌లో కూడా చూపించడం
        const lastPushed = localStorage.getItem("agri_last_pushed_notice");
        if (lastPushed !== cfg.globalNoticeText) {
          localStorage.setItem("agri_last_pushed_notice", cfg.globalNoticeText);
          showMobileSystemNotification("🌾 AgriConnect ముఖ్య గమనిక", cfg.globalNoticeText, "agriconnect-global-notice");
        }
      } else {
        noticeBar.style.display = 'none';
      }
    } else {
      noticeBar.style.display = 'none';
    }
  }

  // 3. Firestore నుండి Global Controls వినడం
  function startGlobalControlListener() {
    if (!window.db || !window.db.collection) {
      setTimeout(startGlobalControlListener, 1000);
      return;
    }

    ensureControlElements();

    window.db.collection('app_controls').doc('global').onSnapshot((doc) => {
      if (!doc.exists) return;
      const cfg = doc.data();
      latestGlobalConfig = cfg;

      // App Pause / Lock
      const pauseEl = document.getElementById('agri-app-pause-overlay');
      const reasonEl = document.getElementById('agri-pause-reason');
      if (pauseEl) {
        if (cfg.isAppPaused === true) {
          if (reasonEl && cfg.pauseMessage) reasonEl.textContent = cfg.pauseMessage;
          pauseEl.style.display = 'flex';
        } else {
          pauseEl.style.display = 'none';
        }
      }

      // Role-Targeted Global Notice + Mobile Push
      applyGlobalNoticeBanner();

      // Force App Update Version Check
      if (cfg.appVersion) {
        latestServerVersion = String(cfg.appVersion).trim();
        const savedVersion = localStorage.getItem(LOCAL_APP_VERSION_KEY);
        if (!savedVersion) {
          localStorage.setItem(LOCAL_APP_VERSION_KEY, latestServerVersion);
        } else if (savedVersion !== latestServerVersion) {
          const updateBar = document.getElementById('agri-update-bar');
          if (updateBar) updateBar.style.display = 'flex';
          showMobileSystemNotification(
            `🆕 AgriConnect అప్‌డేట్ (${latestServerVersion})`,
            "కొత్త ఫీచర్లు సిద్ధంగా ఉన్నాయి! యాప్ ఓపెన్ చేసి Update నొక్కండి.",
            "agriconnect-app-update"
          );
        }
      }
    }, (err) => console.warn("Global control listener:", err));

    watchCurrentUserControls();
  }

  let unsubUser = null;
  let unsubTickets = null;
  let heartbeatTimer = null;
  let lastWatchedPhone = "";

  function watchCurrentUserControls() {
    setInterval(() => {
      applyGlobalNoticeBanner();

      let phone = "";
      try {
        const saved = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
        phone = (window.AppState?.userProfile?.phone || saved.phone || "").trim();
      } catch (e) {}

      if (!phone) {
        lastWatchedPhone = "";
        if (unsubUser) { unsubUser(); unsubUser = null; }
        if (unsubTickets) { unsubTickets(); unsubTickets = null; }
        if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
        return;
      }

      injectBadgesIntoBanner();

      if (phone !== lastWatchedPhone && window.db) {
        lastWatchedPhone = phone;
        if (unsubUser) unsubUser();
        if (unsubTickets) unsubTickets();
        if (heartbeatTimer) clearInterval(heartbeatTimer);

        // Live Online Presence
        const updatePresence = (onlineState) => {
          window.db.collection('users').doc(phone).update({
            isOnline: onlineState,
            lastSeen: new Date().toISOString()
          }).catch(() => {});
        };
        updatePresence(true);
        heartbeatTimer = setInterval(() => {
          if (!document.hidden) updatePresence(true);
        }, 60000);
        window.addEventListener('beforeunload', () => updatePresence(false));

        // User Pro Expiry, Verified, PIN & Block Listener
        unsubUser = window.db.collection('users').doc(phone).onSnapshot((doc) => {
          if (!doc.exists) return;
          const userData = doc.data();

          if (userData.isBlocked === true) {
            alert("⛔ మీ ఖాతా తాత్కాలికంగా నిలిపివేయబడింది. దయచేసి AgriConnect సపోర్ట్‌ను సంప్రదించండి.");
            if (typeof window.logoutUser === 'function') window.logoutUser();
            return;
          }

          let isProActive = Boolean(userData.isPro);
          if (isProActive && userData.proExpiryDate) {
            const expiryTime = new Date(userData.proExpiryDate).getTime();
            if (!isNaN(expiryTime) && Date.now() > expiryTime) {
              isProActive = false;
              window.db.collection('users').doc(phone).update({
                isPro: false,
                proExpiredAt: new Date().toISOString()
              }).catch(() => {});
              alert("⏳ మీ AgriConnect Pro సభ్యత్వ గడువు ముగిసింది. కొనసాగించడానికి మళ్ళీ రెన్యూ చేసుకోండి.");
            }
          }

          if (window.AppState && window.AppState.userProfile) {
            window.AppState.userProfile.isPro = isProActive;
            window.AppState.userProfile.isVerified = Boolean(userData.isVerified);
            window.AppState.userProfile.proExpiryDate = userData.proExpiryDate || null;
            if (userData.pin) window.AppState.userProfile.pin = userData.pin;
            try {
              localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
            } catch (e) {}
          }
          injectBadgesIntoBanner();
        });

        // Ticket Solved Notification Listener
        unsubTickets = window.db.collection('support_tickets')
          .where('phone', '==', phone)
          .onSnapshot((snap) => {
            snap.docs.forEach((d) => {
              const t = d.data();
              const ackKey = `agri_tkt_solved_seen_${d.id}`;
              if (t.status === 'SOLVED' && !localStorage.getItem(ackKey)) {
                localStorage.setItem(ackKey, 'true');
                const solvedMsg = `మీ సమస్య (${t.category || 'Ticket'}) అడ్మిన్ ద్వారా పరిష్కరించబడింది!`;
                const toast = document.getElementById('agri-ticket-toast');
                const toastTxt = document.getElementById('agri-ticket-toast-text');
                if (toast && toastTxt) {
                  toastTxt.textContent = `✅ ${solvedMsg}`;
                  toast.style.display = 'flex';
                  setTimeout(() => { toast.style.display = 'none'; }, 8000);
                }
                showMobileSystemNotification("✅ AgriConnect Support", solvedMsg, `tkt-${d.id}`);
              }
            });
          }, () => {});
      }
    }, 1500);
  }

  function injectBadgesIntoBanner() {
    const banner = document.getElementById("user-profile-banner");
    if (!banner) return;
    const nameEl = banner.querySelector(".user-name-text");
    if (!nameEl) return;

    const isPro = Boolean(window.AppState?.userProfile?.isPro);
    const isVerified = Boolean(window.AppState?.userProfile?.isVerified);
    const existingTag = banner.querySelector(".agri-pro-dynamic-tag");
    if (existingTag) existingTag.remove();

    const tag = document.createElement("span");
    tag.className = "agri-pro-dynamic-tag";
    let html = "";
    if (isVerified) {
      html += `<span class="agri-verified-pill">☑️ Verified</span>`;
    }
    if (isPro) {
      html += `<span class="agri-pro-pill">👑 PRO</span>`;
    } else {
      html += `<button type="button" class="agri-upgrade-mini-btn" onclick="if(window.openMenuBottomPopup) openMenuBottomPopup('subscription')">👑 Pro పొందండి</button>`;
    }
    tag.innerHTML = html;
    nameEl.appendChild(tag);
  }

  document.addEventListener("DOMContentLoaded", startGlobalControlListener);
})();
