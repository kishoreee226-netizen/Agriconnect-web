// wallet/wallet.js - AgriConnect Smart Wallet, Escrow & Subscription Engine (User-Isolated)
window.WalletModule = {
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
      return emptyGuestWallet; // లాగౌట్ అయినప్పుడు (Guest View) ఎప్పుడూ ₹0 చూపిస్తుంది
    }

    const defaultUserWallet = {
      farmerBalance: 2000, // కొత్తగా లాగిన్ అయిన యూజర్‌కు ప్రారంభ టెస్టింగ్ నిల్వ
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

  render: function() {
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

  // వాలెట్‌లోకి డబ్బు జమ చేయడం (లాగిన్ అయిన యూజర్‌కు మాత్రమే)
  handleAddMoney: function() {
    if (!this.getWalletStorageKey()) {
      alert("⚠️ వాలెట్‌లో డబ్బు జమ చేయడానికి ముందుగా PIN తో లాగిన్ అవ్వండి!");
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

    const amountStr = prompt(`మీ ${roleLabel} వాలెట్‌లో ఎంత మొత్తం జమ చేయాలనుకుంటున్నారు (₹)?`, "500");
    if (!amountStr) return;
    const amt = Number(amountStr);
    if (isNaN(amt) || amt <= 0) {
      alert("దయచేసి సరైన మొత్తాన్ని నమోదు చేయండి!");
      return;
    }

    const wallet = this.getWalletData();
    wallet[balanceKey] = Number(wallet[balanceKey] || 0) + amt;

    if (!Array.isArray(wallet.history)) wallet.history = [];
    wallet.history.unshift({
      id: "DEP-" + Date.now(),
      type: 'DEPOSIT',
      role: roleLabel,
      amount: amt,
      info: 'Self Deposit (UPI/Bank)',
      date: new Date().toLocaleDateString('te-IN')
    });

    this.saveWalletData(wallet);
    this.render();
    alert(`🎉 ₹${amt} విజయవంతంగా మీ ${roleLabel} వాలెట్‌లో జమ చేయబడింది!`);
  },

  handleAddMoneyFarmer: function() {
    this.handleAddMoney();
  },

    // 👑 Agri Wallet నుండి Pro Subscription చెల్లింపు (Admin Hub & Firestore Synced)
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
        `⚠️ మీ ${roleLabel} వాలెట్‌లో సరిపడా నిల్వ లేదు!\n\nకావలసిన మొత్తం: ₹${amt}\nప్రస్తుత నిల్వ: ₹${currentBalance}\n\nఇప్పుడే వాలెట్‌లో డబ్బు జమ (Add Money) చేయాలనుకుంటున్నారా?`
      );
      if (addNow) {
        this.handleAddMoney();
      }
      return;
    }

    if (!confirm(`మీ ${roleLabel} వాలెట్ (నిల్వ: ₹${currentBalance}) నుండి ₹${amt} కట్ చేసి "${planLabel}" యాక్టివేట్ చేయమంటారా?`)) {
      return;
    }

    // 1. వాలెట్ నుండి డబ్బులు కట్ చేయడం & హిస్టరీ రాయడం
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

    // 2. యూజర్ ప్రొఫైల్‌లో Admin Hub ఫార్మాట్ ప్రకారం Pro స్టేటస్ అప్‌డేట్ చేయడం
    const expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    let profile = window.AppState?.userProfile || {};
    try {
      const savedProf = JSON.parse(localStorage.getItem("agri_user_profile") || "{}");
      profile = { ...savedProf, ...profile };
    } catch (e) {}

    profile.isPro = true;
    profile.proPlan = planType;
    profile.proPlanDays = days;
    profile.proExpiryDate = expiryDate; // AdminHub వాడే ఖచ్చితమైన ఫీల్డ్ పేరు
    profile.proExpiry = expiryDate;     // బ్యాక్‌వర్డ్ కంపాటిబిలిటీ కోసం

    if (window.AppState) {
      window.AppState.userProfile = profile;
    }
    try {
      localStorage.setItem("agri_user_profile", JSON.stringify(profile));
    } catch (e) {}

       // 3. Firebase Firestore లోని 'users' కలెక్షన్‌ను ఖచ్చితంగా అప్‌డేట్ చేయడం
    try {
      const db = (window.db && typeof window.db.collection === "function")
        ? window.db
        : (typeof firebase !== "undefined" && firebase.firestore ? firebase.firestore() : null);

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

        // subscriptions లాగ్‌ను సైలెంట్‌గా సేవ్ చేయడం (Firestore రూల్స్ లేకపోయినా యూజర్‌కు ఎర్రర్ చూపించదు)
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
      alert("⚠️ వాలెట్ బ్యాలెన్స్ కట్ అయింది కానీ సర్వర్ సింక్ లో చిన్న ఆలస్యం జరిగింది: " + err.message);
    }

    // 4. రైతు ప్రొఫైల్ బ్యానర్ & UI పై వెంటనే 👑 PRO బ్యాడ్జ్ అప్‌డేట్ చేయడం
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

  // ట్రాన్సాక్షన్ హిస్టరీ ప్రివ్యూ (History Button)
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

  // UPI విత్‌డ్రాయల్
  handleWithdrawUPI: function(roleType = 'labour') {
    if (!this.getWalletStorageKey()) {
      alert("⚠️ విత్‌డ్రా చేయడానికి ముందుగా PIN తో లాగిన్ అవ్వండి!");
      return;
    }

    const wallet = this.getWalletData();
    let balanceKey = 'labourBalance';
    let roleLabel = 'కూలీ';

    if (roleType === 'farmer') {
      balanceKey = 'farmerBalance';
      roleLabel = 'రైతు';
    } else if (roleType === 'provider') {
      balanceKey = 'providerBalance';
      roleLabel = 'ప్రొవైడర్';
    }

    const currentBalance = Number(wallet[balanceKey] || 0);

    if (currentBalance <= 0) {
      alert(`మీ ${roleLabel} ఖాతాలో విత్‌డ్రా చేయడానికి తగిన బ్యాలెన్స్ లేదు!`);
      return;
    }

    const amountStr = prompt(`మీ ${roleLabel} ఖాతాలో ₹${currentBalance} ఉంది.\nఎంత మొత్తం విత్‌డ్రా చేయాలనుకుంటున్నారు?`, currentBalance);
    if (!amountStr) return;

    const withdrawAmount = Number(amountStr);
    if (isNaN(withdrawAmount) || withdrawAmount <= 0 || withdrawAmount > currentBalance) {
      alert("దయచేసి సరైన మొత్తం నమోదు చేయండి!");
      return;
    }

    const upiId = prompt("మీ UPI ID నమోదు చేయండి (ఉదా: 9876543210@upi):", "");
    if (!upiId || !upiId.trim()) {
      alert("సరైన UPI ID నమోదు చేయండి!");
      return;
    }

    wallet[balanceKey] = currentBalance - withdrawAmount;

    if (!Array.isArray(wallet.history)) wallet.history = [];
    wallet.history.unshift({
      id: "WTH-" + Date.now(),
      type: 'WITHDRAW',
      role: roleLabel,
      amount: withdrawAmount,
      upi: upiId.trim(),
      date: new Date().toLocaleDateString('te-IN')
    });

    this.saveWalletData(wallet);
    this.render();

    alert(`✅ ₹${withdrawAmount} మీ UPI (${upiId.trim()}) కి విజయవంతంగా పంపబడింది!\nమిగిలిన బ్యాలెన్స్: ₹${wallet[balanceKey]}`);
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
