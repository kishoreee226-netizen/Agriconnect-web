// tools/crop-doctor/crop-doctor.js
window.activeCropLibrary = window.activeCropLibrary || {
  chilli: [
    {
      issue: "ఆకులు పైకి ముడుచుకుపోవడం & నల్లబడటం (Black Thrips)",
      name: "నల్ల తామర పురుగు (Black Thrips)",
      severity: "తీవ్రమైన తెగులు",
      desc: "పూత రాలడం, ఆకులు పైకి లేదా కిందికి ముడుచుకుపోయి నల్లగా మారడం.",
      chem: "స్పైనోటోరమ్ (Spinetoram 11.7% SC) 180 ml/ఎకరానికి లేదా ఫిప్రోనిల్ 2 ml/లీటర్ నీటికి పిచికారీ చేయండి.",
      organic: "నీమాస్త్రం (వేపనూనె 10,000 ppm) 3 ml/లీటరు లేదా పచ్చిమిర్చి-వెల్లుల్లి కషాయం స్ప్రే చేయండి."
    },
    {
      issue: "కాయ కుళ్ళు & కొమ్మ ఎండు తెగులు",
      name: "ఆంత్రక్నోస్ / కాయ కుళ్ళు",
      severity: "మధ్యస్థం",
      desc: "పండిన లేదా పచ్చి కాయలపై నల్లటి మచ్చలు ఏర్పడి కాయలు ఎండిపోవడం.",
      chem: "అజోక్సిస్ట్రోబిన్ + డైఫెనోకోనజోల్ 1 ml/లీటరు లేదా కాపర్ ఆక్సిక్లోరైడ్ 3 గ్రా/లీటరు.",
      organic: "పులిసిన మజ్జిగ 5 లీటర్లు + 100 లీటర్ల నీటిలో కలిపి 10 రోజుల వ్యవధిలో రెండుసార్లు పిచికారీ చేయండి."
    }
  ],
  cotton: [
    {
      issue: "గులాబీ రంగు పురుగు (Pink Bollworm)",
      name: "గులాబీ రంగు కాయ తొలచు పురుగు",
      severity: "చాలా తీవ్రం",
      desc: "పూత రోసెట్ లా మారడం, కాయల లోపల విత్తనాలను పురుగు తినడం.",
      chem: "ప్రొఫెనోఫాస్ 50% EC 2 ml/లీటర్ లేదా క్లోరాంట్రానిలిప్రోల్ 0.3 ml/లీటర్ నీటికి కలపండి.",
      organic: "ఎకరానికి 8 లింగాకర్షక బుట్టలు (Pheromone Traps) అమర్చండి. బ్రహ్మాస్త్రం స్ప్రే చేయండి."
    }
  ],
  paddy: [
    {
      issue: "కాండం తొలుచు పురుగు (తెల్ల కంకులు)",
      name: "వరి కాండం తొలుచు పురుగు",
      severity: "తీవ్రమైన తెగులు",
      desc: "మొలక దశలో చనిపోయిన పిలకలు, ఈనిన దశలో తెల్ల కంకులు రావడం.",
      chem: "కార్టాప్ హైడ్రోక్లోరైడ్ 4G గుళికలు 8 కేజీలు/ఎకరానికి చల్లండి లేదా క్లోరాంట్రానిలిప్రోల్ 0.3 ml/లీటర్.",
      organic: "ట్రైకోగ్రామా ట్రైకోకార్డులు ఎకరానికి 2 చొప్పున పొలంలో అమర్చండి."
    }
  ]
};

window.currentActiveDiagnosis = null;

// Testing defaults: local/static library తో noise లేకుండా నడవడానికి
window.AGRI_DISABLE_DISEASE_SYNC = window.AGRI_DISABLE_DISEASE_SYNC ?? true;
window.AGRI_ENABLE_CROP_SCAN_LOG = window.AGRI_ENABLE_CROP_SCAN_LOG ?? false;

function notifyCropToast(message, type = "info") {
  if (typeof window.showAgriToast === "function") {
    window.showAgriToast(message, type);
  } else if (typeof window.showToast === "function") {
    window.showToast(message, type);
  }
}

function notifyCropAlert(title, message, type = "info") {
  if (typeof window.showAgriAlert === "function") {
    window.showAgriAlert(title, message, type);
  } else if (typeof window.showAgriToast === "function") {
    window.showAgriToast(`${title}: ${message}`, type);
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}

function getCropDoctorModalRoot() {
  return document.getElementById("view-crop-doctor") || document.getElementById("view-crop_doctor");
}

window.listenToAgriDBDiseases = function() {
  if (window.AGRI_DISABLE_DISEASE_SYNC) return;
  if (window.__AGRI_CROP_DB_BOUND__) return;
  if (window.db && typeof window.db.collection === "function") {
    window.__AGRI_CROP_DB_BOUND__ = true;
    window.db.collection("crop_diseases").onSnapshot(snapshot => {
      if (!snapshot.empty) {
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data && data.crop && data.issue) {
            if (!window.activeCropLibrary[data.crop]) window.activeCropLibrary[data.crop] = [];
            const idx = window.activeCropLibrary[data.crop].findIndex(i => i.issue === data.issue);
            if (idx >= 0) window.activeCropLibrary[data.crop][idx] = data;
            else window.activeCropLibrary[data.crop].unshift(data);
          }
        });
        window.onCropSelectChange();
      }
    }, err => {
      console.warn("AgriDB crop diseases sync fallback to local library.", err);
    });
  }
};

window.switchCropDocTab = function(tab) {
  const root = getCropDoctorModalRoot();
  const camPane = document.getElementById("subtab-crop-camera");
  const manPane = document.getElementById("subtab-crop-manual");
  const tabs = root ? root.querySelectorAll(".hub-tabs .hub-tab") : document.querySelectorAll(".hub-tabs .hub-tab");

  if (tab === "camera") {
    if (camPane) camPane.style.display = "block";
    if (manPane) manPane.style.display = "none";
    tabs[0]?.classList.add("active");
    tabs[1]?.classList.remove("active");
  } else {
    if (camPane) camPane.style.display = "none";
    if (manPane) manPane.style.display = "block";
    tabs[0]?.classList.remove("active");
    tabs[1]?.classList.add("active");
    window.onCropSelectChange();
  }
};

window.handleCropPhotoSelect = function(event) {
  const file = event.target.files ? event.target.files[0] : null;
  if (!file) return;

  if (window.AGRI_ENABLE_CROP_SCAN_LOG && window.db && typeof window.db.collection === "function" && navigator.onLine) {
    window.db.collection("crop_scans").add({
      fileName: file.name,
      fileSize: file.size,
      scannedAt: new Date().toISOString()
    }).catch(e => console.warn("Firestore scan record error:", e));
  }

  const preview = document.getElementById("cropPhotoPreview");
  const scanBtn = document.getElementById("btnScanPhoto");
  const reader = new FileReader();

  reader.onload = function(e) {
    if (preview) {
      preview.src = e.target.result;
      preview.style.display = "block";
    }
    if (scanBtn) scanBtn.style.display = "block";
    notifyCropToast("📷 ఫోటో లోడ్ అయింది. ఇది Demo Preview — ఖచ్చితమైన నిర్ధారణ కోసం Manual ఎంచుకోండి.", "info");
  };
  reader.readAsDataURL(file);
};

window.analyzeCropPhoto = function() {
  const loader = document.getElementById("scanLoadingIndicator");
  const scanBtn = document.getElementById("btnScanPhoto");
  if (loader) loader.style.display = "block";
  if (scanBtn) scanBtn.style.display = "none";

  setTimeout(() => {
    if (loader) loader.style.display = "none";
    if (scanBtn) scanBtn.style.display = "block";

    window.renderDiagnosisCard({
      name: "Demo Preview (Live AI Scan ఇంకా ప్రారంభం కాలేదు)",
      severity: "సూచన మాత్రమే",
      desc: "ప్రస్తుతం ఫోటో ఆటో-నిర్ధారణ అందుబాటులో లేదు. ఖచ్చితమైన పంట తెగులు & మందుల కోసం Manual ట్యాబ్‌లో పంట, లక్షణాలు ఎంచుకోండి.",
      chem: "Manual ఎంపిక చేసిన తర్వాత ఆ తెగులుకు తగిన రసాయన మోతాదు ఇక్కడ కనిపిస్తుంది.",
      organic: "Manual ఎంపిక చేసిన తర్వాత ఆ తెగులుకు తగిన సేంద్రియ నివారణ ఇక్కడ కనిపిస్తుంది."
    });

    notifyCropToast("ℹ️ Demo Preview మాత్రమే. ఖచ్చితమైన నిర్ధారణ కోసం Manual లో పంట ఎంచుకోండి.", "info");
    const manualSelect = document.getElementById("docCropSelect");
    if (manualSelect) {
      window.switchCropDocTab("manual");
      manualSelect.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, 600);
};

window.onCropSelectChange = function() {
  const crop = document.getElementById("docCropSelect")?.value || "chilli";
  const issueSelect = document.getElementById("docIssueSelect");
  if (!issueSelect) return;
  issueSelect.innerHTML = "";

  const issues = window.activeCropLibrary[crop] || [];
  issues.forEach((item, idx) => {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.innerText = item.issue;
    issueSelect.appendChild(opt);
  });
  window.diagnoseCropIssue();
};

window.diagnoseCropIssue = function() {
  const crop = document.getElementById("docCropSelect")?.value || "chilli";
  const idx = parseInt(document.getElementById("docIssueSelect")?.value, 10) || 0;
  const list = window.activeCropLibrary[crop] || [];
  const issue = list[idx] || list[0];
  if (issue) window.renderDiagnosisCard(issue);
};

window.renderDiagnosisCard = function(data) {
  window.currentActiveDiagnosis = data;
  const resultCard = document.getElementById("cropDoctorResult");
  if (!resultCard) return;

  const nameEl = document.getElementById("docDiagName");
  const sevEl = document.getElementById("docDiagSeverity");
  const descEl = document.getElementById("docDiagDesc");
  const chemEl = document.getElementById("docChemDose");
  const orgEl = document.getElementById("docOrganicDose");

  if (nameEl) nameEl.innerText = data.name;
  if (sevEl) sevEl.innerText = data.severity;
  if (descEl) descEl.innerText = data.desc;
  if (chemEl) chemEl.innerText = data.chem;
  if (orgEl) orgEl.innerText = data.organic;

  const voiceBtn = document.getElementById("btnPlayCropVoice");
  if (voiceBtn) {
    voiceBtn.onclick = window.playCropDoctorVoice;
  }

  resultCard.style.display = "block";
};

window.playCropDoctorVoice = function() {
  if (!("speechSynthesis" in window)) {
    notifyCropAlert("వాయిస్ సపోర్ట్ లేదు", "మీ బ్రౌజర్ లో వాయిస్ సపోర్ట్ అందుబాటులో లేదు.", "warning");
    return;
  }

  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    notifyCropToast("🔇 ఆడియో నిలిపివేయబడింది.", "info");
    return;
  }

  if (!window.currentActiveDiagnosis) return;

  const speechScript = `పంట పరిశీలన పూర్తయింది. తెగులు: ${window.currentActiveDiagnosis.name}. తీవ్రత: ${window.currentActiveDiagnosis.severity}. రసాయన నివారణ: ${window.currentActiveDiagnosis.chem}. సేంద్రియ నివారణ: ${window.currentActiveDiagnosis.organic}`;
  const utterance = new SpeechSynthesisUtterance(speechScript);
  utter.lang = "te-IN";
  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
  notifyCropToast("🔊 పంట సలహా చదువుతోంది...", "info");
};

window.initCropDoctorTool = function() {
  window.switchCropDocTab("camera");
  window.listenToAgriDBDiseases();
};
