// control/app-control.js - Complete Zero-Touch Global Control, Pro Expiry, Force Update, Ticket Alert & Live Presence Engine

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
      padding: 2px 8px; border-radius: 10px; margin-left: 6px;
      display: inline-block; vertical-align: middle;
    }
    .agri-upgrade-mini-btn {
      background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
      font-size: 10.5px; font-weight: 800; padding: 2px 7px;
      border-radius: 8px; margin-left: 6px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  // 2. Global Banners, Update Bar, Ticket Toast & Pause Overlay DOM లో జతచేయడం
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

  // Force Cache Clear & Hard Reload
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

  // 3. Firestore నుండి Global App Controls (Lock, Notice & Force Update Version) వినడం
  function startGlobalControlListener() {
    if (!window.db || !window.db.collection) {
      setTimeout(startGlobalControlListener, 1000);
      return;
    }

    ensureControlElements();

    window.db.collection('app_controls').doc('global').onSnapshot((doc) => {
      if (!doc.exists) return;
      const cfg = doc.data();

      // A. App Lock / Pause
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

      // B. Global Notification Banner
      const noticeBar = document.getElementById('agri-global-notice-bar');
      const noticeText = document.getElementById('agri-global-notice-text');
      if (noticeBar && noticeText) {
        if (cfg.globalNoticeActive && cfg.globalNoticeText) {
          noticeText.textContent = `📢 ${cfg.globalNoticeText}`;
          noticeBar.style.display = 'flex';
        } else {
          noticeBar.style.display = 'none';
        }
      }

      // C. Force App Update Version Check
      if (cfg.appVersion) {
        latestServerVersion = String(cfg.appVersion).trim();
        const savedVersion = localStorage.getItem(LOCAL_APP_VERSION_KEY);
        if (!savedVersion) {
          localStorage.setItem(LOCAL_APP_VERSION_KEY, latestServerVersion);
        } else if (savedVersion !== latestServerVersion) {
          const updateBar = document.getElementById('agri-update-bar');
          if (updateBar) updateBar.style.display = 'flex';
        }
      }
    }, (err) => console.warn("Global control listener:", err));

    watchCurrentUserControls();
  }

  let unsubUser = null;
  let unsubTickets = null;
  let heartbeatTimer = null;
  let lastWatchedPhone = "";

  // 4. Logged-in User Live Pro (with Auto-Expiry), Block, Ticket Solved & Online Presence
  function watchCurrentUserControls() {
    setInterval(() => {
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

      injectProBadgeIntoBanner();

      if (phone !== lastWatchedPhone && window.db) {
        lastWatchedPhone = phone;
        if (unsubUser) unsubUser();
        if (unsubTickets) unsubTickets();
        if (heartbeatTimer) clearInterval(heartbeatTimer);

        // A. Live Presence Heartbeat (lastSeen & isOnline)
        const updatePresence = (onlineState) => {
          window.db.collection('users').doc(phone).update({
            isOnline: onlineState,
            lastSeen: new Date().toISOString()
          }).catch(() => {});
        };
        updatePresence(true);
        heartbeatTimer = setInterval(() => {
          if (!document.hidden) updatePresence(true);
        }, 60000); // ప్రతి 60 సెకన్లకు అప్‌డేట్
        window.addEventListener('beforeunload', () => updatePresence(false));

        // B. User Pro Expiry, PIN & Block Listener
        unsubUser = window.db.collection('users').doc(phone).onSnapshot((doc) => {
          if (!doc.exists) return;
          const userData = doc.data();

          // Block Check
          if (userData.isBlocked === true) {
            alert("⛔ మీ ఖాతా తాత్కాలికంగా నిలిపివేయబడింది. దయచేసి AgriConnect సపోర్ట్‌ను సంప్రదించండి.");
            if (typeof window.logoutUser === 'function') window.logoutUser();
            return;
          }

          // Pro Auto-Expiry Check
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
            window.AppState.userProfile.proExpiryDate = userData.proExpiryDate || null;
            if (userData.pin) window.AppState.userProfile.pin = userData.pin;
            try {
              localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
            } catch (e) {}
          }
          injectProBadgeIntoBanner();
        });

        // C. User Support Ticket Solved Listener
        unsubTickets = window.db.collection('support_tickets')
          .where('phone', '==', phone)
          .onSnapshot((snap) => {
            snap.docs.forEach((d) => {
              const t = d.data();
              const ackKey = `agri_tkt_solved_seen_${d.id}`;
              if (t.status === 'SOLVED' && !localStorage.getItem(ackKey)) {
                localStorage.setItem(ackKey, 'true');
                const toast = document.getElementById('agri-ticket-toast');
                const toastTxt = document.getElementById('agri-ticket-toast-text');
                if (toast && toastTxt) {
                  toastTxt.textContent = `✅ మీ సమస్య (${t.category || 'Ticket'}) అడ్మిన్ ద్వారా పరిష్కరించబడింది!`;
                  toast.style.display = 'flex';
                  setTimeout(() => { toast.style.display = 'none'; }, 8000);
                }
              }
            });
          }, () => {});
      }
    }, 1500);
  }

  function injectProBadgeIntoBanner() {
    const banner = document.getElementById("user-profile-banner");
    if (!banner) return;
    const nameEl = banner.querySelector(".user-name-text");
    if (!nameEl) return;

    const isPro = Boolean(window.AppState?.userProfile?.isPro);
    const existingTag = banner.querySelector(".agri-pro-dynamic-tag");
    if (existingTag) existingTag.remove();

    const tag = document.createElement("span");
    tag.className = "agri-pro-dynamic-tag";
    if (isPro) {
      tag.innerHTML = `<span class="agri-pro-pill">👑 PRO</span>`;
    } else {
      tag.innerHTML = `<button type="button" class="agri-upgrade-mini-btn" onclick="if(window.openMenuBottomPopup) openMenuBottomPopup('subscription')">👑 Pro పొందండి</button>`;
    }
    nameEl.appendChild(tag);
  }

  document.addEventListener("DOMContentLoaded", startGlobalControlListener);
})();
