// wallet/wallet.js - AgriConnect Smart Wallet, Escrow, Subscription & 0% Fee UPI Engine
window.WalletModule = {
  // మీ వ్యాపార UPI వివరాలు (ఇక్కడ మీ అసలు UPI ID రాయండి)
  BUSINESS_UPI_ID: "9848815564@ybl",
  BUSINESS_NAME: "AgriConnect Technologies",
MIN_WALLET_RESERVE: 500, // సబ్‌స్క్రిప్షన్ కోసం కనీస వాలెట్ నిల్వ (₹)
  _depositListenerPhone: null,

  getDB: function() {
    if (window.db && typeof window.db.collection === "function") return window.db;
    if (typeof firebase !== "undefined" && firebase.firestore) {
      window.db = firebase.firestore();
      return window.db;
    }
    return null;
  },

  getWalletStorageKey: function() {
    let user = window.AppState?.userProfile;
    if (!user) {
      try {
        user = JSON.parse(localStorage.getItem("agri_user_profile") || "null");
      } catch (e) {}
    }
    const isLoggedIn = Boolean((window.AppState?.isLoggedIn || user) && user?.phone);
    return isLoggedIn ? `agri_wallet_${String(user.phone).trim()}` : null;
  },

  getWalletData: function() {
    const emptyGuestWallet = {
      farmerBalance: 0,
      labourBalance: 0,
      providerBalance: 0,
      lockedEscrow: [],
      history: []
    };

    const storageKey = this.getWalletStorageKey();
    if (!storageKey) {
      return emptyGuestWallet;
    }

    const defaultUserWallet = {
      farmerBalance: 0, // నిజమైన నగదు కోసం ప్రారంభ నిల్వ ₹0
      labourBalance: 0,
      providerBalance: 0,
      lockedEscrow: [],
      history: []
    };

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed.lockedEscrow)) parsed.lockedEscrow = [];
        if (!Array.isArray(parsed.history)) parsed.history = [];
        if (typeof parsed.providerBalance === "undefined") parsed.providerBalance = 0;
        return parsed;
      }
    } catch (e) {
      console.warn("Wallet read error:", e);
    }

    localStorage.setItem(storageKey, JSON.stringify(defaultUserWallet));
    return defaultUserWallet;
  },

  saveWalletData: function(data) {
    const storageKey = this.getWalletStorageKey();
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      if (window.AgriState) {
        window.AgriState.wallet = data;
      }
    } catch (e) {
      console.warn("Wallet save error:", e);
    }
  },

    // అడ్మిన్ Approve చేసిన డిపాజిట్లు & Reject అయిన విత్‌డ్రాయల్స్ లైవ్ సింక్
  syncApprovedDeposits: function() {
    const storageKey = this.getWalletStorageKey();
    if (!storageKey) return;
    const phone = storageKey.replace("agri_wallet_", "");
    if (this._depositListenerPhone === phone) return;

    const db = this.getDB();
    if (!db) return;

    this._depositListenerPhone = phone;

    db.collection("wallet_requests")
      .where("phone", "==", phone)
      .onSnapshot((snap) => {
        if (snap.empty) return;
        const wallet = this.getWalletData();
        let updated = false;
        let toastMsg = "";

        snap.docs.forEach((doc) => {
          const req = doc.data();
          const bKey = req.role === "LABOUR" ? "labourBalance" : (req.role === "PROVIDER" ? "providerBalance" : "farmerBalance");
          const rLabel = req.role === "LABOUR" ? "కూలీ" : (req.role === "PROVIDER" ? "ప్రొవైడర్" : "రైతు");

          // 1. డిపాజిట్ APPROVED అయితే డబ్బు జమ చేయడం
          if (req.type === "DEPOSIT" && req.status === "APPROVED") {
            const alreadyCredited = (wallet.history || []).some(h => h.reqId === doc.id);
            if (!alreadyCredited) {
              wallet[bKey] = Number(wallet[bKey] || 0) + Number(req.amount || 0);
              wallet.history.unshift({
                id: "DEP-" + Date.now(),
                reqId: doc.id,
                type: "DEPOSIT",
                role: rLabel,
                amount: Number(req.amount || 0),
                info: `UPI Verified (UTR: ${req.utr})`,
                date: new Date().toLocaleDateString("te-IN")
              });
              updated = true;
              toastMsg = `🎉 మీ ₹${req.amount} డిపాజిట్ ఆమోదించబడింది! వాలెట్‌లో జమ అయింది.`;
            }
          }

          // 2. విత్‌డ్రాయల్ REJECTED అయితే మాత్రమే డబ్బు వెనక్కి (Refund) ఇవ్వడం
          if (req.type === "WITHDRAW" && req.status === "REJECTED") {
            const alreadyRefunded = (wallet.history || []).some(h => h.reqId === doc.id + "_REFUND");
            if (!alreadyRefunded) {
              wallet[bKey] = Number(wallet[bKey] || 0) + Number(req.amount || 0);
              wallet.history.unshift({
                id: "REF-" + Date.now(),
                reqId: doc.id + "_REFUND",
                type: "DEPOSIT",
                role: rLabel,
                amount: Number(req.amount || 0),
                info: `Withdraw Rejected Refund (${req.upiId})`,
                date: new Date().toLocaleDateString("te-IN")
              });
              updated = true;
              toastMsg = `⚠️ మీ ₹${req.amount} విత్‌డ్రా రిక్వెస్ట్ రద్దు చేయబడింది. డబ్బు మళ్ళీ మీ వాలెట్‌కు జమ అయింది.`;
            }
          }
        });

        if (updated) {
          this.saveWalletData(wallet);
          this.render();
          if (toastMsg) alert(toastMsg);
        }
      }, (err) => console.warn("Wallet sync listener error:", err));
  },

  render: function() {
    this.syncApprovedDeposits();

    const mount = document.getElementById("wallet-container");
    if (!mount) return;

    const tpl = document.getElementById("wallet-card-template");
    if (!tpl) return;

    const walletData = this.getWalletData();
    const currentRole = window.AppState?.currentRole || "FARMER";

    const lockedTotal = (walletData.lockedEscrow || [])
      .filter(item => item.status === "Locked")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    mount.replaceChildren();
    const card = tpl.content.cloneNode(true);

    // బ్యాలెన్స్ అప్‌డేట్
    card.querySelector(".balance-val-farmer").textContent = `₹${walletData.farmerBalance || 0}`;
    card.querySelector(".balance-val-locked").textContent = `₹${lockedTotal}`;
    card.querySelector(".balance-val-labour").textContent = `₹${walletData.labourBalance || 0}`;
    card.querySelector(".balance-val-provider").textContent = `₹${walletData.providerBalance || 0}`;

    // యాక్టివ్ రోల్ ఆధారంగా కార్డుల ప్రదర్శన
    const farmerCard = card.querySelector("#wallet-card-farmer-box");
    const labourCard = card.querySelector("#wallet-card-labour-box");
    const providerCard = card.querySelector("#wallet-card-provider-box");
    const actionsCard = card.querySelector("#wallet-card-actions-box");

    if (currentRole === "LABOUR") {
      if (farmerCard) farmerCard.style.display = "none";
      if (providerCard) providerCard.style.display = "none";
      if (labourCard) labourCard.style.display = "flex";
      if (actionsCard) actionsCard.style.display = "flex";
    } else if (currentRole === "PROVIDER") {
      if (farmerCard) farmerCard.style.display = "none";
      if (labourCard) labourCard.style.display = "none";
      if (providerCard) providerCard.style.display = "flex";
      if (actionsCard) actionsCard.style.display = "flex";
    } else {
      if (farmerCard) farmerCard.style.display = "flex";
      if (labourCard) labourCard.style.display = "flex";
      if (providerCard) providerCard.style.display = "flex";
      if (actionsCard) actionsCard.style.display = "flex";
    }

    // ఎస్క్రో లిస్ట్ రెండరింగ్
    const listContainer = card.querySelector("#escrow-items-list");
    const itemTpl = document.getElementById("escrow-item-template");

    if (walletData.lockedEscrow.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "escrow-empty-msg";
      emptyDiv.textContent = "ప్రస్తుతం ఏ లావాదేవీ hold అయి లేదు.";
      listContainer.appendChild(emptyDiv);
    } else {
      walletData.lockedEscrow.forEach(esc => {
        const itemNode = itemTpl.content.cloneNode(true);
        const itemCard = itemNode.querySelector(".escrow-item-card");
        const isLocked = esc.status === "Locked";

        itemCard.classList.add(isLocked ? "is-locked" : "is-released");
        itemCard.querySelector(".escrow-item-title").innerHTML = `<b>${esc.jobTitle}</b> (${esc.labourName || 'సర్వీస్'})`;

        const amtEl = itemCard.querySelector(".escrow-amount");
        amtEl.textContent = `₹${esc.amount}`;
        amtEl.classList.add(isLocked ? "is-locked" : "is-released");

        const statusLabel = itemCard.querySelector(".escrow-status-label");
        statusLabel.textContent = isLocked ? "🔒 Hold అయింది (రైతు ఖాతాలో భద్రం)" : "✅ Release అయింది (ఖాతాకు చేరింది)";

        const actionCenter = itemCard.querySelector(".escrow-action-center");
        if (isLocked && currentRole === "FARMER") {
          const btn = actionCenter.querySelector(".btn-release-payment");
          btn.onclick = () => window.WalletModule.handleReleasePayment(esc.id);
        } else {
          actionCenter.remove();
        }

        listContainer.appendChild(itemNode);
      });
    }

    mount.appendChild(card);
  },

    // 0% ఛార్జ్ UPI Direct Pay + UTR సబ్మిషన్ (AgriConnect Branded Prompt & Confirm తో)
  handleAddMoney: async function() {
    const storageKey = this.getWalletStorageKey();
    if (!storageKey) {
      alert("⚠️ వాలెట్‌లో డబ్బు జమ చేయడానికి ముందుగా PIN తో లాగిన్ అవ్వండి!");
      return;
    }

    const phone = storageKey.replace("agri_wallet_", "");
    let user = window.AppState?.userProfile || {};
    try {
      user = { ...JSON.parse(localStorage.getItem("agri_user_profile") || "{}"), ...user };
    } catch (e) {}

    const currentRole = String(window.AppState?.currentRole || "FARMER").toUpperCase();
    const roleLabel = currentRole === "LABOUR" ? "కూలీ" : (currentRole === "PROVIDER" ? "ప్రొవైడర్" : "రైతు");

    const promptFn = typeof window.showAgriPrompt === "function"
      ? window.showAgriPrompt
      : (msg, def) => Promise.resolve(window.prompt(msg, def));

    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));

    const amountStr = await promptFn(
      `మీ ${roleLabel} వాలెట్‌లో ఎంత మొత్తం జమ చేయాలనుకుంటున్నారు (₹)?\n(కనీసం ₹10)`,
      "500",
      "number",
      "మొత్తం (₹)"
    );
    if (!amountStr) return;

    const amt = Number(amountStr);
    if (isNaN(amt) || amt < 10) {
      alert("దయచేసి కనీసం ₹10 లేదా అంతకంటే ఎక్కువ మొత్తాన్ని నమోదు చేయండి!");
      return;
    }

    const proceedPay = await confirmFn(
      `📲 మీ UPI యాప్ (PhonePe / GPay / Paytm) ద్వారా ₹${amt} చెల్లించడానికి సిద్ధమా?\n\nUPI ID: ${this.BUSINESS_UPI_ID}`
    );
    if (!proceedPay) return;

    // 1. PhonePe / GPay / UPI యాప్ ఓపెన్ చేయడం
    const upiUrl = `upi://pay?pa=${encodeURIComponent(this.BUSINESS_UPI_ID)}&pn=${encodeURIComponent(this.BUSINESS_NAME)}&am=${amt}&cu=INR&tn=${encodeURIComponent("AgriWallet-" + phone)}`;
    window.location.href = upiUrl;

    // 2. చెల్లింపు పూర్తయ్యాక 12-అంకెల UTR నంబర్ తీసుకోవడం
    setTimeout(async () => {
      const utr = await promptFn(
        `📲 మీ UPI యాప్ ద్వారా ₹${amt} చెల్లించిన తర్వాత,\nపేమెంట్ రసీదులో ఉన్న 12-అంకెల UTR / Transaction ID నమోదు చేయండి:\n\n(UPI ID: ${this.BUSINESS_UPI_ID})`,
        "",
        "text",
        "12-అంకెల UTR నంబర్"
      );
      if (!utr || utr.trim().length < 6) {
        alert("⚠️ సరైన UTR / Transaction నంబర్ నమోదు చేయకపోవడం వల్ల రిక్వెస్ట్ పంపబడలేదు.");
        return;
      }

      try {
        const db = this.getDB();
        if (!db) throw new Error("Database connection not ready");

        const reqId = `DEP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        await db.collection("wallet_requests").doc(reqId).set({
          type: "DEPOSIT",
          name: user.name || "వినియోగదారుడు",
          phone: phone,
          role: currentRole,
          amount: amt,
          utr: utr.trim(),
          upiId: "",
          status: "PENDING",
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        alert(`✅ మీ ₹${amt} డిపాజిట్ రిక్వెస్ట్ (UTR: ${utr.trim()}) నమోదైంది!\n\nనిర్ధారణ అయిన వెంటనే మీ వాలెట్‌లో డబ్బులు జమ అవుతాయి.`);
      } catch (err) {
        console.error("Wallet deposit request error:", err);
        alert("రిక్వెస్ట్ పంపడంలో సమస్య వచ్చింది: " + err.message);
      }
    }, 1200);
  },

  handleAddMoneyFarmer: function() {
    this.handleAddMoney();
  },

  // 👑 Agri Wallet నుండి Pro Subscription చెల్లింపు
  paySubscription: async function(planType, amount) {
    if (!this.getWalletStorageKey()) {
      alert("⚠️ సబ్‌స్క్రిప్షన్ పొందడానికి ముందుగా మీ ఖాతాలోకి PIN తో లాగిన్ అవ్వండి!");
      if (typeof window.closeMenuBottomPopup === "function") window.closeMenuBottomPopup();
      if (window.AuthModule && typeof window.AuthModule.open === "function") {
        window.AuthModule.open({ role: "FARMER" });
      }
      return;
    }

    const currentRole = String(window.AppState?.currentRole || "FARMER").toUpperCase();
    let balanceKey = "farmerBalance";
    let roleLabel = "రైతు";

    if (currentRole === "LABOUR") {
      balanceKey = "labourBalance";
      roleLabel = "కూలీ";
    } else if (currentRole === "PROVIDER") {
      balanceKey = "providerBalance";
      roleLabel = "ప్రొవైడర్";
    }

    const wallet = this.getWalletData();
    const currentBalance = Number(wallet[balanceKey] || 0);
    const amt = Number(amount || 0);
    const days = planType === "yearly" ? 365 : 30;
    const planLabel = planType === "yearly" ? "వార్షిక ప్రో ప్లాన్ (365 రోజులు)" : "నెలవారీ ప్రో ప్లాన్ (30 రోజులు)";

    if (currentBalance < amt) {
      const addNow = confirm(
        `⚠️ మీ ${roleLabel} వాలెట్‌లో సరిపడా నిల్వ లేదు!\n\nకావలసిన మొత్తం: ₹${amt}\nప్రస్తుత నిల్వ: ₹${currentBalance}\n\nఇప్పుడే UPI ద్వారా వాలెట్‌లో డబ్బు జమ (Add Money) చేయాలనుకుంటున్నారా?`
      );
      if (addNow) {
        this.handleAddMoney();
      }
      return;
    }

    if (!confirm(`మీ ${roleLabel} వాలెట్ (నిల్వ: ₹${currentBalance}) నుండి ₹${amt} కట్ చేసి "${planLabel}" యాక్టివేట్ చేయమంటారా?`)) {
      return;
    }

    wallet[balanceKey] = currentBalance - amt;
    if (!Array.isArray(wallet.history)) wallet.history = [];
    wallet.history.unshift({
      id: "SUB-" + Date.now(),
      type: "SUBSCRIPTION",
      role: roleLabel,
      amount: amt,
      info: `AgriConnect Pro (${planType === 'yearly' ? 'Yearly' : 'Monthly'})`,
      date: new Date().toLocaleDateString('te-IN')
    });

    this.saveWalletData(wallet);
    this.render();

    const expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    let profile = window.AppState?.userProfile || {};
    try {
      const savedProf = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
      profile = { ...savedProf, ...profile };
    } catch (e) {}

    profile.isPro = true;
    profile.proPlan = planType;
    profile.proPlanDays = days;
    profile.proExpiryDate = expiryDate;
    profile.proExpiry = expiryDate;

    if (window.AppState) {
      window.AppState.userProfile = profile;
    }
    try {
      localStorage.setItem("agri_user_profile", JSON.stringify(profile));
    } catch (e) {}

    try {
      const db = this.getDB();
      if (db) {
        const userPhone = String(profile.phone || "").trim();
        const docId = String(profile.id || profile.uid || userPhone).trim();

        const proPayload = {
          isPro: true,
          proPlan: planType,
          proPlanDays: days,
          proExpiryDate: expiryDate
        };

        if (docId) {
          await db.collection("users").doc(docId).set(proPayload, { merge: true });
        }
        if (userPhone && userPhone !== docId) {
          const snap = await db.collection("users").where("phone", "==", userPhone).get();
          for (const d of snap.docs) {
            await d.ref.update(proPayload);
          }
        }

        db.collection("subscriptions").add({
          name: profile.name || "వినియోగదారుడు",
          phone: userPhone,
          role: currentRole,
          planType: planType,
          proPlanDays: days,
          amount: amt,
          paymentMethod: "AGRI_WALLET",
          status: "ACTIVE",
          proExpiryDate: expiryDate,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(() => {});
      }
    } catch (err) {
      console.error("Firestore user sync error:", err);
    }

    if (window.RoleController && typeof window.RoleController.renderUserProfileBanner === "function") {
      window.RoleController.renderUserProfileBanner();
    }
    if (typeof window.applyUserRoleView === "function") {
      window.applyUserRoleView();
    }

    if (typeof window.closeMenuBottomPopup === "function") {
      window.closeMenuBottomPopup();
    }

    alert(`🎉 అభినందనలు! ₹${amt} మీ ${roleLabel} వాలెట్ నుండి చెల్లించబడింది.\n\n👑 మీ "${planLabel}" విజయవంతంగా యాక్టివేట్ అయింది!\nమిగిలిన వాలెట్ నిల్వ: ₹${wallet[balanceKey]}`);
  },

  // ట్రాన్సాక్షన్ హిస్టరీ ప్రివ్యూ
  showTransactionHistory: function() {
    const wallet = this.getWalletData();
    const history = wallet.history || [];

    if (history.length === 0) {
      alert("📜 ఇప్పటివరకు ఎలాంటి లావాదేవీలు లేవు.");
      return;
    }

    let msg = "📜 ఇటీవలి వాలెట్ లావాదేవీలు:\n-----------------------------\n";
    history.slice(0, 6).forEach((h, i) => {
      if (h.type === 'DEPOSIT') {
        msg += `${i + 1}. [${h.date}] 🟢 జమ: ₹${h.amount} (${h.role})\n`;
      } else if (h.type === 'SUBSCRIPTION') {
        msg += `${i + 1}. [${h.date}] 👑 ప్రో ప్లాన్: -₹${h.amount} (${h.role})\n`;
      } else {
        msg += `${i + 1}. [${h.date}] 🔴 విత్‌డ్రా: ₹${h.amount} -> ${h.upi || 'UPI'} (${h.role})\n`;
      }
    });
    alert(msg);
  },

  // కూలీ పనిని ఎస్క్రోలో లాక్ చేయడం
  lockJobToEscrow: function(job, labourName) {
    if (!job) return;
    const wallet = this.getWalletData();
    const amount = Number(job.wage || 0);

    const exists = wallet.lockedEscrow.find(e => e.jobId === job.id);
    if (exists) return;

    if (wallet.farmerBalance < amount) {
      alert(`⚠️ రైతు వాలెట్‌లో సరిపడా నిల్వ లేదు! కూలీ వేతనం: ₹${amount}, ఉన్నది: ₹${wallet.farmerBalance}`);
      return false;
    }

    wallet.farmerBalance -= amount;

    wallet.lockedEscrow.unshift({
      id: "ESC-" + Date.now(),
      jobId: job.id,
      jobTitle: `${job.crop || 'పంట'} (${job.workType || 'పని'})`,
      labourName: labourName || "కూలీ",
      recipientType: 'LABOUR',
      amount: amount,
      status: "Locked",
      createdAt: Date.now()
    });

    this.saveWalletData(wallet);
    this.render();
    return true;
  },

  // పరికరాలు / వాహనాల బుకింగ్ కోసం ఎస్క్రో లాక్
  lockBookingEscrow: function(bookingId, amount, itemName) {
    const wallet = this.getWalletData();
    const currentBalance = Number(wallet.farmerBalance || 0);
    const amt = Number(amount || 0);

    if (currentBalance < amt) {
      alert(`⚠️ రైతు వాలెట్‌లో సరిపడా బ్యాలెన్స్ లేదు! కావలసినది: ₹${amt}, ఉన్నది: ₹${currentBalance}`);
      return false;
    }

    wallet.farmerBalance = currentBalance - amt;

    wallet.lockedEscrow.unshift({
      id: "ESC-BK-" + Date.now(),
      jobId: bookingId,
      jobTitle: itemName || "సేవ బుకింగ్",
      labourName: "సర్వీస్ ప్రొవైడర్",
      recipientType: 'PROVIDER',
      amount: amt,
      status: "Locked",
      createdAt: Date.now()
    });

    this.saveWalletData(wallet);
    this.render();

    try {
      let bookings = JSON.parse(localStorage.getItem("farmer_bookings") || "[]");
      bookings = bookings.map(b => {
        if (b.id === bookingId) {
          b.status = `🔒 ₹${amt} Escrow లో భద్రపరచబడింది`;
        }
        return b;
      });
      localStorage.setItem("farmer_bookings", JSON.stringify(bookings));
    } catch (err) {}

    if (typeof window.renderBookingRecords === "function") {
      window.renderBookingRecords();
    }

    alert(`🔒 ₹${amt} అడ్వాన్స్ మొత్తం Smart Wallet (Escrow) లో లాక్ చేయబడింది!`);
    return true;
  },

  // ఎస్క్రో నిధులను కూలీకి లేదా ప్రొవైడర్‌కు విడుదల చేయడం
  handleReleasePayment: function(escrowId) {
    if (!confirm("పని/సేవ పూర్తిగా పూర్తయిందా? డబ్బును ఎదుటివారి వాలెట్‌కు విడుదల చేయమంటారా?")) {
      return;
    }

    const wallet = this.getWalletData();
    const item = wallet.lockedEscrow.find(e => e.id === escrowId);

    if (item && item.status === "Locked") {
      const amt = Number(item.amount || 0);
      item.status = "Released";
      item.releasedAt = Date.now();

      if (item.recipientType === 'PROVIDER') {
        wallet.providerBalance = Number(wallet.providerBalance || 0) + amt;
      } else {
        wallet.labourBalance = Number(wallet.labourBalance || 0) + amt;
      }

      this.saveWalletData(wallet);
      this.render();

      alert(`🎉 ₹${amt} నిధులు విజయవంతంగా బదిలీ చేయబడ్డాయి!`);
    }
  },

      // UPI విత్‌డ్రాయల్ రిక్వెస్ట్ (AgriConnect 3-Colour Branded Prompt & Confirm తో)
  handleWithdrawUPI: async function(roleType = 'labour') {
    const storageKey = this.getWalletStorageKey();
    if (!storageKey) {
      alert("⚠️ విత్‌డ్రా చేయడానికి ముందుగా PIN తో లాగిన్ అవ్వండి!");
      return;
    }

    const phone = storageKey.replace("agri_wallet_", "");
    let user = window.AppState?.userProfile || {};
    try {
      user = { ...JSON.parse(localStorage.getItem("agri_user_profile") || "{}"), ...user };
    } catch (e) {}

    const wallet = this.getWalletData();
    let balanceKey = 'labourBalance';
    let roleLabel = 'కూలీ';
    let roleCode = 'LABOUR';

    if (roleType === 'farmer') {
      balanceKey = 'farmerBalance';
      roleLabel = 'రైతు';
      roleCode = 'FARMER';
    } else if (roleType === 'provider') {
      balanceKey = 'providerBalance';
      roleLabel = 'ప్రొవైడర్';
      roleCode = 'PROVIDER';
    }

    const currentBalance = Number(wallet[balanceKey] || 0);
    const minWalletReserve = Number(window.AppConfig?.minWalletBalance ?? this.MIN_WALLET_RESERVE ?? 500);

    if (currentBalance <= 0) {
      alert(`మీ ${roleLabel} ఖాతాలో విత్‌డ్రా చేయడానికి తగిన బ్యాలెన్స్ లేదు!`);
      return;
    }

    if (currentBalance <= minWalletReserve) {
      alert(
        `⚠️ సబ్‌స్క్రిప్షన్ కోసం మీ ${roleLabel} వాలెట్‌లో కనీసం ₹${minWalletReserve} బ్యాలెన్స్ తప్పనిసరిగా ఉండాలి!\n\nప్రస్తుత నిల్వ: ₹${currentBalance}`
      );
      return;
    }

    const maxWithdrawable = Math.max(0, currentBalance - minWalletReserve);

    const promptFn = typeof window.showAgriPrompt === "function"
      ? window.showAgriPrompt
      : (msg, def) => Promise.resolve(window.prompt(msg, def));

    const confirmFn = typeof window.showAgriConfirm === "function"
      ? window.showAgriConfirm
      : (msg) => Promise.resolve(window.confirm(msg));

    const amountStr = await promptFn(
      `మీ ${roleLabel} ఖాతాలో ₹${currentBalance} ఉంది.\n(సబ్‌స్క్రిప్షన్ రిజర్వ్ ₹${minWalletReserve} పోగా గరిష్టంగా ₹${maxWithdrawable} విత్‌డ్రా చేయవచ్చు)`,
      maxWithdrawable,
      "number",
      "విత్‌డ్రా మొత్తం (₹)"
    );
    if (!amountStr) return;

    const withdrawAmount = Number(amountStr);
    if (isNaN(withdrawAmount) || withdrawAmount <= 0 || withdrawAmount > maxWithdrawable) {
      alert(
        `⚠️ విత్‌డ్రా తర్వాత వాలెట్‌లో కనీసం ₹${minWalletReserve} మిగలాలి.\nమీరు గరిష్టంగా ₹${maxWithdrawable} మాత్రమే విత్‌డ్రా చేయగలరు!`
      );
      return;
    }

    const upiId = await promptFn(
      "💸 విత్‌డ్రా డబ్బులు పంపాల్సిన మీ UPI ID నమోదు చేయండి (ఉదా: 9876543210@ybl):",

      "",
      "text",
      "ఉదా: 9876543210@ybl"
    );
    if (!upiId || !upiId.trim() || !upiId.includes("@")) {
      alert("దయచేసి సరైన UPI ID నమోదు చేయండి!");
      return;
    }

    const isConfirmed = await confirmFn(
      `💸 ₹${withdrawAmount} మొత్తాన్ని మీ UPI ID (${upiId.trim()}) కు విత్‌డ్రా చేయమంటారా?\n(విత్‌డ్రా తర్వాత మిగిలే బ్యాలెన్స్: ₹${currentBalance - withdrawAmount})`
    );
    if (!isConfirmed) return;

    try {
      const db = this.getDB();
      if (!db) throw new Error("Database connection not ready");

      // 1. ప్రత్యేకమైన ID తో Firestore లో రిక్వెస్ట్ సేవ్ చేయడం
      const reqId = `WTH-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      await db.collection("wallet_requests").doc(reqId).set({
        type: "WITHDRAW",
        name: user.name || "వినియోగదారుడు",
        phone: phone,
        role: roleCode,
        amount: withdrawAmount,
        utr: "",
        upiId: upiId.trim(),
        status: "PENDING",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      // 2. సర్వర్‌లో సేవ్ అయిన తర్వాతే వాలెట్ బ్యాలెన్స్ కట్ చేయడం
      wallet[balanceKey] = currentBalance - withdrawAmount;
      if (!Array.isArray(wallet.history)) wallet.history = [];
      wallet.history.unshift({
        id: reqId,
        type: 'WITHDRAW',
        role: roleLabel,
        amount: withdrawAmount,
        upi: upiId.trim(),
        date: new Date().toLocaleDateString('te-IN')
      });

      this.saveWalletData(wallet);
      this.render();
      alert(`✅ ₹${withdrawAmount} విత్‌డ్రా రిక్వెస్ట్ అడ్మిన్‌కు పంపబడింది!\nత్వరలోనే మీ UPI (${upiId.trim()}) ఖాతాకు జమ చేయబడుతుంది.\nమిగిలిన బ్యాలెన్స్: ₹${wallet[balanceKey]}`);
    } catch (err) {
      console.error("Withdraw request sync error:", err);
      alert("⚠️ విత్‌డ్రా రిక్వెస్ట్ పంపడంలో సమస్య వచ్చింది (బ్యాలెన్స్ కట్ కాలేదు): " + err.message);
    }
  }
};

// Global Bridges
window.renderWalletWidget = () => window.WalletModule.render();
window.lockJobToEscrow = (job, name) => window.WalletModule.lockJobToEscrow(job, name);
window.lockBookingEscrow = (id, amt, name) => window.WalletModule.lockBookingEscrow(id, amt, name);
window.handleReleasePayment = (id) => window.WalletModule.handleReleasePayment(id);
window.handleWithdrawUPI = (role) => window.WalletModule.handleWithdrawUPI(role);
window.handleAddMoney = () => window.WalletModule.handleAddMoney();
window.handleAddMoneyFarmer = () => window.WalletModule.handleAddMoneyFarmer();
window.showTransactionHistory = () => window.WalletModule.showTransactionHistory();
window.paySubscriptionWithWallet = (plan, amt) => window.WalletModule.paySubscription(plan, amt);
