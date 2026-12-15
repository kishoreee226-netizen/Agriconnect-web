// control/app-control.js - Zero-Touch Global Control, Pro, Notifications, App Lock & Raise Ticket Engine

(function initAgriControlEngine() {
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
    /* Raise Ticket Modal */
    #agri-ticket-modal-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
      z-index: 99995; display: none; align-items: flex-end; justify-content: center;
    }
    .agri-ticket-sheet {
      background: #fff; width: 100%; max-width: 480px; border-radius: 20px 20px 0 0;
      padding: 20px; box-shadow: 0 -8px 25px rgba(0,0,0,0.18);
      animation: slideUpTicket 0.22s ease-out;
    }
    @keyframes slideUpTicket { from { transform: translateY(100%); } to { transform: translateY(0); } }
    .agri-tkt-field {
      width: 100%; padding: 10px 12px; border: 1.5px solid #cbd5e1;
      border-radius: 10px; font-size: 14px; margin-top: 4px; margin-bottom: 12px;
      box-sizing: border-box; font-family: inherit;
    }
  `;
  document.head.appendChild(style);

  // 2. Global Notice, App Pause & Raise Ticket Modal DOM లో జతచేయడం
  function ensureControlElements() {
    if (!document.getElementById('agri-global-notice-bar')) {
      const noticeBar = document.createElement('div');
      noticeBar.id = 'agri-global-notice-bar';
      noticeBar.innerHTML = `
        <span id="agri-global-notice-text"></span>
        <button type="button" onclick="this.parentElement.style.display='none'" style="background:none;border:none;color:#fff;font-weight:bold;cursor:pointer;">✕</button>
      `;
      document.body.prepend(noticeBar);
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

    if (!document.getElementById('agri-ticket-modal-overlay')) {
      const tktModal = document.createElement('div');
      tktModal.id = 'agri-ticket-modal-overlay';
      tktModal.innerHTML = `
        <div class="agri-ticket-sheet">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <h3 style="margin:0; color:#1b5e20; font-size:17px;">🎫 సమస్య నివేదించండి (Raise Ticket)</h3>
            <button type="button" onclick="window.closeRaiseTicketModal()" style="background:#f1f5f9; border:none; width:30px; height:30px; border-radius:50%; font-weight:bold; cursor:pointer;">✕</button>
          </div>
          <p style="margin:0 0 12px; font-size:12.5px; color:#64748b;">మీ సమస్యను నమోదు చేయండి. మా అడ్మిన్ బృందం త్వరలో పరిష్కరిస్తుంది.</p>

          <label style="font-size:12.5px; font-weight:700; color:#334155;">సమస్య విభాగం:</label>
          <select id="agriTktCategory" class="agri-tkt-field">
            <option value="Login / PIN సమస్య">🔑 Login / PIN సమస్య</option>
            <option value="Pro Subscription / చెల్లింపు">👑 Pro Subscription / చెల్లింపు</option>
            <option value="బుకింగ్ / ఆర్డర్ సమస్య">🚜 బుకింగ్ / ఆర్డర్ సమస్య</option>
            <option value="ఇతర సాంకేతిక సహాయం">🛠️ ఇతర సాంకేతిక సహాయం</option>
          </select>

          <div id="agriTktGuestRow">
            <label style="font-size:12.5px; font-weight:700; color:#334155;">మీ పేరు & మొబైల్ నంబర్:</label>
            <input type="text" id="agriTktName" class="agri-tkt-field" placeholder="మీ పేరు">
            <input type="tel" id="agriTktPhone" class="agri-tkt-field" maxlength="10" placeholder="10 అంకెల మొబైల్ నంబర్" inputmode="numeric">
          </div>

          <label style="font-size:12.5px; font-weight:700; color:#334155;">సమస్య వివరాలు:</label>
          <textarea id="agriTktDesc" rows="3" class="agri-tkt-field" placeholder="మీకు ఎదురైన సమస్యను క్లుప్తంగా రాయండి..."></textarea>

          <button type="button" onclick="window.submitSupportTicket()" style="width:100%; background:#1b5e20; color:#fff; border:none; padding:12px; border-radius:10px; font-size:15px; font-weight:700; cursor:pointer;">
            🎫 టికెట్ పంపండి (Submit Ticket)
          </button>
        </div>
      `;
      document.body.appendChild(tktModal);
    }
  }

  // మెనూ బార్‌లో "🎫 Raise Ticket" బటన్‌ను ఆటోమేటిక్‌గా జతచేయడం (menu.js మార్చకుండానే)
  function injectRaiseTicketMenuButton() {
    setInterval(() => {
      if (document.getElementById('agri-menu-raise-ticket-btn')) return;
      // మెనూ డ్రాయర్ లోని Feedback బటన్ దగ్గర దీన్ని పెట్టడం
      const menuItems = Array.from(document.querySelectorAll('button, a, div'));
      const feedbackBtn = menuItems.find(el =>
        el.textContent && (el.textContent.includes('Feedback') || el.textContent.includes('అభిప్రాయం')) &&
        el.closest('[id*="menu"], [class*="menu"], [class*="drawer"], [class*="sidebar"]')
      );

      if (feedbackBtn && feedbackBtn.parentElement) {
        const tktBtn = feedbackBtn.cloneNode(true);
        tktBtn.id = 'agri-menu-raise-ticket-btn';
        tktBtn.innerHTML = `🎫 Raise Ticket (సమస్య తెలపండి)`;
        tktBtn.removeAttribute('onclick');
        tktBtn.onclick = function(e) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof window.closeMenu === 'function') window.closeMenu();
          window.openRaiseTicketModal();
        };
        feedbackBtn.parentElement.insertBefore(tktBtn, feedbackBtn.nextSibling);
      }
    }, 1200);
  }

  // Raise Ticket Modal Open / Close / Submit Functions
  window.openRaiseTicketModal = function() {
    ensureControlElements();
    const modal = document.getElementById('agri-ticket-modal-overlay');
    const guestRow = document.getElementById('agriTktGuestRow');
    const user = window.AppState?.userProfile;

    if (user && user.phone) {
      if (guestRow) guestRow.style.display = 'none';
    } else {
      if (guestRow) guestRow.style.display = 'block';
    }
    if (modal) modal.style.display = 'flex';
  };

  window.closeRaiseTicketModal = function() {
    const modal = document.getElementById('agri-ticket-modal-overlay');
    if (modal) modal.style.display = 'none';
  };

  window.submitSupportTicket = async function() {
    const category = document.getElementById('agriTktCategory')?.value || 'General';
    const desc = document.getElementById('agriTktDesc')?.value.trim();
    if (!desc) {
      alert("దయచేసి మీ సమస్య వివరాలను రాయండి.");
      return;
    }

    const user = window.AppState?.userProfile || {};
    const name = (user.name || document.getElementById('agriTktName')?.value || 'వినియోగదారుడు').trim();
    const phone = (user.phone || document.getElementById('agriTktPhone')?.value || '').trim();
    const rawRole = String(user.roleType || user.role || window.AppState?.currentRole || 'FARMER').toUpperCase();
    const role = rawRole.includes('LABOUR') ? 'LABOUR' : (rawRole.includes('PROVIDER') ? 'PROVIDER' : 'FARMER');

    if (!phone || phone.length !== 10) {
      alert("దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.");
      return;
    }

    const ticketData = {
      name,
      phone,
      role,
      category,
      message: desc,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    try {
      if (window.db && window.db.collection) {
        await window.db.collection('support_tickets').add(ticketData);
      }
      document.getElementById('agriTktDesc').value = '';
      window.closeRaiseTicketModal();
      alert("✅ మీ టికెట్ విజయవంతంగా నమోదైంది! అడ్మిన్ త్వరలో పరిష్కరిస్తారు.");
    } catch (err) {
      alert("టికెట్ పంపడంలో సమస్య ఎదురైంది: " + err.message);
    }
  };

  // 3. Firestore నుండి Global App Controls & User Pro/Block వినడం
  function startGlobalControlListener() {
    if (!window.db || !window.db.collection) {
      setTimeout(startGlobalControlListener, 1000);
      return;
    }

    ensureControlElements();
    injectRaiseTicketMenuButton();

    window.db.collection('app_controls').doc('global').onSnapshot((doc) => {
      if (!doc.exists) return;
      const cfg = doc.data();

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
    }, (err) => console.warn("Global control listener:", err));

    watchCurrentUserControls();
  }

  let unsubUser = null;
  let lastWatchedPhone = "";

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
        return;
      }

      injectProBadgeIntoBanner();

      if (phone !== lastWatchedPhone && window.db) {
        lastWatchedPhone = phone;
        if (unsubUser) unsubUser();

        unsubUser = window.db.collection('users').doc(phone).onSnapshot((doc) => {
          if (!doc.exists) return;
          const userData = doc.data();

          if (userData.isBlocked === true) {
            alert("⛔ మీ ఖాతా తాత్కాలికంగా నిలిపివేయబడింది. దయచేసి AgriConnect సపోర్ట్‌ను సంప్రదించండి.");
            if (typeof window.logoutUser === 'function') window.logoutUser();
            return;
          }

          if (window.AppState && window.AppState.userProfile) {
            window.AppState.userProfile.isPro = Boolean(userData.isPro);
            if (userData.pin) window.AppState.userProfile.pin = userData.pin;
            try {
              localStorage.setItem("agri_user_profile", JSON.stringify(window.AppState.userProfile));
            } catch (e) {}
          }
          injectProBadgeIntoBanner();
        });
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
