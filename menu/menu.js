// menu/menu.js

// 1. Drawer open & close handlers
//1.1 open drawer agri menu 
window.openAgriMenu = function() {
  const overlay = document.getElementById('agriMenuOverlay');
  const panel = document.getElementById('agriDrawerPanel');

  // లాగిన్ స్టేటస్ ఆధారంగా Logout ఆప్షన్ చూపించడం / దాచడం
  const logoutItem = document.getElementById('drawerLogoutNavItem');
  const isLoggedIn = Boolean(window.AppState?.isLoggedIn || localStorage.getItem('agri_user_profile'));
  if (logoutItem) {
    logoutItem.classList.toggle('is-hidden', !isLoggedIn);
  }

  // మెనూ ఓపెన్ చేసిన ప్రతిసారీ నోటిఫికేషన్ స్టేటస్ అప్‌డేట్ చేయడం
  if (typeof window.updateDrawerNotificationStatus === 'function') {
    window.updateDrawerNotificationStatus();
  }

  if (overlay && panel) {
    overlay.classList.add('active');
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open-freeze');
  }
};

//1.2 close drawer agri menu 
window.closeAgriMenu = function() {
  const overlay = document.getElementById('agriMenuOverlay');
  const panel = document.getElementById('agriDrawerPanel');
  if (overlay && panel) {
    overlay.classList.remove('active');
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    if (!document.getElementById('agriBottomPopupOverlay')?.classList.contains('active')) {
      document.body.classList.remove('modal-open-freeze');
    }
  }
};

// 2. Bottom popup content (About Us, Why Choose Us, Help & Support, Subscription, Feedback & Raise Ticket)
const bottomSheetData = {
  about: {
    title: "About Us (మా గురించి)",
    html: `
      <h5>🌱 అగ్రికనెక్ట్ టెక్నాలజీస్ (AgriConnect Technologies)</h5>
      <p>అగ్రికనెక్ట్ టెక్నాలజీస్ (UDYAM-TS-31-0063048) అనేది తెలంగాణలోని హనుమకొండ/వరంగల్ కేంద్రంగా ఏర్పడిన సరికొత్త డిజిటల్ వ్యవసాయ విప్లవం. రైతులు, వ్యవసాయ కూలీలు, ట్రాక్టర్ యజమానులు మరియు వ్యాపారులను అత్యాధునిక సాంకేతికతతో ఒకే తాటిపైకి తీసుకురావడమే మా ప్రధాన ధ్యేయం.</p>

      <h5>🚀 మా ప్రధాన ఆవిష్కరణ (Core Innovation)</h5>
      <p>చదవడం, రాయడం రాని గ్రామీణ రైతులు మరియు వ్యవసాయ కూలీల కోసం <b>100% తెలుగు వాయిస్ గైడెన్స్ (Voice First AI)</b> తో నడిచే ప్రపంచంలోనే మొట్టమొదటి హైపర్‌లోకల్ వేదిక.</p>

      <ul>
        <li><b>📍 5-10 కి.మీ హైపర్‌లోకల్ లేబర్ మ్యాపింగ్:</b> పొలం ఉన్న ప్రాంతం నుండి సమీప పరిధిలోని నైపుణ్యం కలిగిన వ్యవసాయ కూలీలను, గ్రూపులను క్షణాల్లో కనుగొనే శాశ్వత పరిష్కారం.</li>
        <li><b>🤝 రైతు - కూలీ ప్రత్యక్ష సంభాషణ:</b> దళారులు లేకుండా నేరుగా కూలీల ఫోన్ నంబర్లకు కాల్ చేసి రోజువారీ పనులు, కూలీ రేట్లను నేరుగా మాట్లాడుకోవచ్చు.</li>
        <li><b>🌾 కొనుగోలుదారులకు నేరుగా పంట విక్రయం:</b> మధ్యవర్తుల మోసాలు లేకుండా పండించిన పంటను నేరుగా ట్రేడర్స్ మరియు బయర్లకు అత్యుత్తమ మార్కెట్ ధర వద్ద విక్రయించవచ్చు.</li>
        <li><b>🌱 సేంద్రీయ వ్యవసాయం & సలహాలు:</b> భూసారాన్ని రక్షించే ఆర్గానిక్ పంటలకు ప్రత్యేక మార్కెట్ గుర్తింపు, అలాగే వరి, మిర్చి, పత్తి పంటలకు ఆశించే చీడపీడల నివారణ సూచనలు.</li>
        <li><b>📊 డిజిటల్ సాగు ఖర్చులు & కూలీల డైరీ:</b> సాగు పెట్టుబడులు, లేబర్ హాజరు డైరీ, పొలం కొలతలు మరియు సబ్సిడీ పథకాల సమాచారం ఎల్లప్పుడూ భద్రం.</li>
        <li><b>🎯 రైతే రాజు - సాంకేతికతే బలం:</b> ఆర్టిఫిషియల్ ఇంటెలిజన్స్, శాటిలైట్ మానిటరింగ్ మరియు వాయిస్ టెక్నాలజీతో ప్రతి రైతును ఆర్థికంగా బలోపేతం చేయడమే లక్ష్యం.</li>
      </ul>
    `
  },
  why_us: {
    title: "Why Choose Us (మా ప్రత్యేకతలు)",
    html: `
      <h5>⭐ ప్రపంచంలోనే మొట్టమొదటి ఆవిష్కరణ (World's 1st Innovation)</h5>
      <p><b>హైపర్‌లోకల్ లేబర్ మ్యాచింగ్ విత్ వాయిస్ గైడెన్స్:</b> చదువురాని రైతులకు కూడా సులభంగా అర్థమయ్యేలా 5-10 కి.మీ పరిధిలోని కూలీలను తెలుగు వాయిస్ గైడెన్స్ ద్వారా అనుసంధానించే మొట్టమొదటి సాంకేతికత.</p>

      <ul>
        <li><b>🚫 దళారులు లేని పారదర్శకత (Zero Middlemen):</b> కూలీల బుకింగ్, యంత్రాలు/ట్రాక్టర్ల అద్దె లేదా పంట అమ్మకం ఏదైనా నేరుగా ఫోన్ చేసి డీల్ కుదుర్చుకోవచ్చు.</li>
        <li><b>🗣️ పూర్తి వాయిస్ నావిగేషన్ (Voice-First AI):</b> యాప్ వాడటం రాకపోయినా, మైక్ బటన్ నొక్కి తెలుగులో మాట్లాడితే చాలు - అడిగిన ఫీచర్ స్క్రీన్ పై వెంటనే ప్రత్యక్షమవుతుంది.</li>
        <li><b>🛰️ పొలం శాటిలైట్ మానిటరింగ్:</b> మీ పొలం జియో-లొకేషన్ ఆధారంగా ఉపగ్రహ సమాచారంతో పంట ఆరోగ్యాన్ని, తేమ శాతాన్ని ఎప్పటికప్పుడు విశ్లేషించవచ్చు.</li>
        <li><b>📈 లైవ్ మార్కెట్ యార్డ్ రేట్లు:</b> వరంగల్ ఏనుమాములతో పాటు తెలంగాణ, ఆంధ్రప్రదేశ్ మార్కెట్ల రోజువారీ క్వింటాల్ లైవ్ రేట్లను పారదర్శకంగా తెలుసుకోవచ్చు.</li>
        <li><b>⚡ 100% ఉచిత సేవలు & ఆఫ్లైన్ రక్షణ:</b> అన్ని 8 స్మార్ట్ పవర్ టూల్స్ రైతులకు పూర్తిగా ఉచితం; మీ సాగు ఖర్చులు, కూలీల లెక్కలు మీ మొబైల్‌లోనే ఎల్లప్పుడూ భద్రంగా ఉంటాయి.</li>
      </ul>
    `
  },
  support: {
    title: "Help & Support (సహాయ కేంద్రం)",
    html: `
      <h5>🎧 మీకు ఏ సహాయం కావాలి?</h5>
      <p>AgriConnect యాప్ వాడటంలో ఏదైనా సందేహం ఉన్నా, రిజిస్ట్రేషన్ లేదా బుకింగ్ సమస్యలు ఎదురైనా మా కస్టమర్ సపోర్ట్ బృందం ఎల్లప్పుడూ అందుబాటులో ఉంటుంది.</p>

      <ul>
        <li><b>🕒 పని వేళలు:</b> ప్రతిరోజూ ఉదయం 8:00 నుండి రాత్రి 8:00 వరకు.</li>
        <li><b>📧 ఇమెయిల్:</b> agriconnect.office@gmail.com</li>
        <li><b>📍 కార్యాలయం:</b> హనుమకొండ, వరంగల్, తెలంగాణ.</li>
      </ul>

      <div class="support-action-box">
        <a href="https://wa.me/919948932297?text=%E0%B0%A8%E0%B0%AE%E0%B0%B8%E0%B1%8D%E0%B0%A4%E0%B1%87%20AgriConnect%20Support%2C%20%E0%B0%A8%E0%B0%BE%E0%B0%95%E0%B1%81%20%E0%B0%B8%E0%B0%B9%E0%B0%BE%E0%B0%AF%E0%B0%82%20%E0%B0%95%E0%B0%BE%E0%B0%B5%E0%B0%BE%E0%B0%B2%E0%B0%BF." target="_blank" rel="noopener noreferrer" class="support-btn wa">
          💬 WhatsApp ద్వారా సంప్రదించండి
        </a>
        <a href="tel:+919848815564" class="support-btn call">
          📞 నేరుగా కాల్ చేయండి
        </a>
        <a href="mailto:agriconnect.office@gmail.com?subject=AgriConnect%20App%20Support" class="support-btn mail">
          ✉️ Email పంపండి (agriconnect.office@gmail.com)
        </a>
      </div>
    `
  },

  subscription: {
    title: "👑 AgriConnect Pro ప్లాన్స్",
    html: `
      <div id="proActiveStatusBanner"></div>
      <h5>🌾 రైతులకు ప్రత్యేక ప్రీమియం సేవలు</h5>
      <p>మీ సాగు మరియు వ్యాపారాన్ని మరింత వేగంగా విస్తరించడానికి మీకు నచ్చిన ప్లాన్‌ను ఎంచుకోండి:</p>

      <!-- 1. Free Plan -->
      <div style="border:1.5px solid #cbd5e1; border-radius:12px; padding:12px; margin-bottom:12px; background:#f8fafc;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <b style="font-size:15px; color:#1e293b;">🌱 ఉచిత ప్లాన్ (Free)</b>
          <span style="font-weight:800; color:#475569;">₹0 / నెల</span>
        </div>
        <ul style="margin:8px 0 0 18px; font-size:13px; color:#475569;">
          <li>లైవ్ మండి రేట్లు & వాతావరణ సమాచారం</li>
          <li>8 స్మార్ట్ పవర్ టూల్స్ & 14 యుటిలిటీలు</li>
          <li>నెలకు 3 ఉచిత పంట / కూలీ పోస్ట్‌లు</li>
        </ul>
      </div>

      <!-- 2. Monthly Pro Plan -->
      <div style="border:1.5px solid #16a34a; border-radius:12px; padding:13px; margin-bottom:12px; background:#f0fdf4;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <b style="font-size:15.5px; color:#166534;">🌿 నెలవారీ ప్రో ప్లాన్ (Monthly)</b>
          <span style="background:#16a34a; color:#fff; padding:3px 10px; border-radius:12px; font-size:12px; font-weight:700;">₹99 / నెల</span>
        </div>
        <ul style="margin:8px 0 10px 18px; font-size:13px; color:#14532d;">
          <li><b>అపరిమిత (Unlimited)</b> పంట, కూలీ & యంత్రాల పోస్ట్‌లు</li>
          <li>మీ పోస్ట్‌లకు <b>Top Priority</b> (ముందుగా కనిపిస్తాయి)</li>
          <li>ప్రత్యేక మార్కెట్ ధరల అలర్ట్స్ & 24/7 సపోర్ట్</li>
        </ul>
        <button type="button" onclick="window.paySubscriptionWithWallet('monthly', 99)" style="width:100%; background:#16a34a; color:#ffffff; border:none; padding:11px; border-radius:8px; font-weight:800; font-size:14px; cursor:pointer; margin-bottom:8px;">
          👛 Agri Wallet ద్వారా ₹99 చెల్లించండి
        </button>
        <a href="https://wa.me/919848815564?text=%E0%B0%A8%E0%B0%AE%E0%B0%B8%E0%B1%8D%E0%B0%A4%E0%B1%87%20AgriConnect%2C%20%E0%B0%A8%E0%B1%87%E0%B0%A8%E0%B1%81%20%E2%82%B999%20Monthly%20Pro%20Subscription%20%E0%B0%AA%E0%B1%8D%E0%B0%B2%E0%B0%BE%E0%B0%A8%E0%B1%8D%20%E0%B0%A4%E0%B1%80%E0%B0%B8%E0%B1%81%E0%B0%95%E0%B1%8B%E0%B0%B5%E0%B0%BE%E0%B0%B2%E0%B0%A8%E0%B1%81%E0%B0%95%E0%B1%81%E0%B0%82%E0%B0%9F%E0%B1%81%E0%B0%A8%E0%B1%8D%E0%B0%A8%E0%B0%BE%E0%B0%A8%E0%B1%81." target="_blank" rel="noopener noreferrer" style="display:block; text-align:center; color:#166534; font-size:12.5px; font-weight:700; text-decoration:underline;">
          💬 లేదా WhatsApp ద్వారా అడగండి
        </a>
      </div>

      <!-- 3. Yearly Pro Plan (Best Value) -->
      <div style="border:2px solid #f59e0b; border-radius:12px; padding:14px; background:linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); position:relative;">
        <div style="display:inline-block; background:#d97706; color:#fff; font-size:11px; font-weight:800; padding:2px 8px; border-radius:6px; margin-bottom:6px;">
          ⭐ అత్యధిక ఆదా (BEST VALUE - 58% OFF)
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <b style="font-size:16px; color:#92400e;">👑 వార్షిక ప్రో ప్లాన్ (Yearly)</b>
          <div style="text-align:right;">
            <span style="text-decoration:line-through; color:#9ca3af; font-size:12px; margin-right:4px;">₹1188</span>
            <span style="background:#b45309; color:#fff; padding:3px 10px; border-radius:12px; font-size:13px; font-weight:800;">₹499 / సం.</span>
          </div>
        </div>
        <ul style="margin:8px 0 12px 18px; font-size:13px; color:#78350f;">
          <li><b>365 రోజులు</b> పూర్తి అపరిమిత పోస్ట్‌లు & ఫీచర్లు</li>
          <li>హైపర్‌లోకల్ సెర్చ్‌లో <b>Verified Farmer / Provider</b> బ్యాడ్జ్</li>
          <li>అన్ని సీజన్లకు ప్రత్యేక మార్కెట్ రేట్ల అలర్ట్స్ & VIP సపోర్ట్</li>
        </ul>
        <button type="button" onclick="window.paySubscriptionWithWallet('yearly', 499)" style="width:100%; background:#b45309; color:#ffffff; border:none; padding:11px; border-radius:8px; font-weight:800; font-size:14px; cursor:pointer; margin-bottom:8px;">
          👛 Agri Wallet ద్వారా ₹499 చెల్లించండి
        </button>
        <a href="https://wa.me/919848815564?text=%E0%B0%A8%E0%B0%AE%E0%B0%B8%E0%B1%8D%E0%B0%A4%E0%B1%87%20AgriConnect%2C%20%E0%B0%A8%E0%B1%87%E0%B0%A8%E0%B1%81%20%E2%82%B9499%20Yearly%20Pro%20Subscription%20%E0%B0%AA%E0%B1%8D%E0%B0%B2%E0%B0%BE%E0%B0%A8%E0%B1%8D%20%E0%B0%A4%E0%B1%80%E0%B0%B8%E0%B1%81%E0%B0%95%E0%B1%8B%E0%B0%B5%E0%B0%BE%E0%B0%B2%E0%B0%A8%E0%B1%81%E0%B0%95%E0%B1%81%E0%B0%82%E0%B0%9F%E0%B1%81%E0%B0%A8%E0%B1%8D%E0%B0%A8%E0%B0%BE%E0%B0%A8%E0%B1%81." target="_blank" rel="noopener noreferrer" style="display:block; text-align:center; color:#92400e; font-size:12.5px; font-weight:700; text-decoration:underline;">
          💬 లేదా WhatsApp ద్వారా అడగండి
        </a>
      </div>
    `
  },

  feedback: {
    title: "💬 Feedback (మీ అభిప్రాయం)",
    html: `
      <h5>🙏 మీ సూచనలు మాకు ఎంతో విలువైనవి</h5>
      <p>AgriConnect యాప్‌ను మరింత మెరుగుపరచడానికి మీ అభిప్రాయం, రేటింగ్ లేదా ఏదైనా సమస్యను మాకు తెలియజేయండి.</p>

      <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
        <select id="fbRatingSelect" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; background:#fff;">
          <option value="5">⭐⭐⭐⭐⭐ చాలా బాగుంది (5/5)</option>
          <option value="4">⭐⭐⭐⭐ బాగుంది (4/5)</option>
          <option value="3">⭐⭐⭐ పర్వాలేదు (3/5)</option>
          <option value="2">⭐⭐ మార్పులు కావాలి (2/5)</option>
          <option value="1">⭐ సమస్య ఉంది (1/5)</option>
        </select>

        <input type="text" id="fbUserName" placeholder="మీ పేరు & గ్రామం (ఐచ్ఛికం)" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; box-sizing:border-box;">

        <textarea id="fbUserMsg" rows="4" placeholder="మీ అభిప్రాయం లేదా సూచన ఇక్కడ రాయండి..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; box-sizing:border-box;"></textarea>

        <button type="button" id="fbSubmitBtn" onclick="window.submitAgriFeedback()" style="width:100%; background:#1b5e20; color:#ffffff; border:none; padding:12px; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer;">
          📤 అభిప్రాయం పంపండి (Submit)
        </button>
      </div>
    `
  },

  ticket: {
    title: "🎫 Raise Ticket (సమస్య తెలపండి)",
    html: `
      <h5>🛠️ మీ సమస్యను మాకు నివేదించండి</h5>
      <p>మీ ఖాతా, PIN, Pro Subscription లేదా బుకింగ్‌కు సంబంధించి ఏదైనా సమస్య ఉంటే ఇక్కడ పంపండి. అడ్మిన్ బృందం త్వరలో పరిష్కరిస్తుంది.</p>

      <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
        <select id="tktCategorySelect" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; background:#fff;">
          <option value="Login / PIN సమస్య">🔑 Login / PIN సమస్య</option>
          <option value="Pro Subscription / చెల్లింపు">👑 Pro Subscription / చెల్లింపు</option>
          <option value="బుకింగ్ / ఆర్డర్ సమస్య">🚜 బుకింగ్ / ఆర్డర్ సమస్య</option>
          <option value="ఇతర సాంకేతిక సహాయం">🛠️ ఇతర సాంకేతిక సహాయం</option>
        </select>

        <input type="text" id="tktUserName" placeholder="మీ పేరు" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; box-sizing:border-box;">

        <input type="tel" id="tktUserPhone" maxlength="10" inputmode="numeric" placeholder="10 అంకెల మొబైల్ నంబర్" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; box-sizing:border-box;">

        <textarea id="tktUserMsg" rows="4" placeholder="మీకు ఎదురైన సమస్య వివరాలను క్లుప్తంగా రాయండి..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; box-sizing:border-box;"></textarea>

        <button type="button" id="tktSubmitBtn" onclick="window.submitAgriTicket()" style="width:100%; background:#1b5e20; color:#ffffff; border:none; padding:12px; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer;">
          🎫 టికెట్ పంపండి (Submit Ticket)
        </button>
      </div>
    `
  }
};

// 3. Open smooth bottom sheet popup
window.openMenuBottomPopup = function(key) {
  const overlay = document.getElementById('agriBottomPopupOverlay');
  const titleEl = document.getElementById('bottomPopupTitle');
  const bodyEl = document.getElementById('bottomPopupBody');

  const data = bottomSheetData[key];
  if (!data || !overlay) return;

  titleEl.innerText = data.title;
  bodyEl.innerHTML = data.html;

  // Subscription ఓపెన్ చేసినప్పుడు లాగిన్ అయితేనే వాలెట్ నిల్వ & Pro స్టేటస్ చూపించడం
  if (key === 'subscription') {
    const statusBanner = document.getElementById('proActiveStatusBanner');
    let user = window.AppState?.userProfile;
    if (!user) {
      try {
        user = JSON.parse(localStorage.getItem('agri_user_profile') || 'null');
      } catch (e) {}
    }

    const isLoggedIn = Boolean(window.AppState?.isLoggedIn && user);

    if (statusBanner) {
      if (!isLoggedIn) {
        statusBanner.innerHTML = `<div style="background:#fef3c7; border:1px solid #fcd34d; color:#92400e; padding:9px 12px; border-radius:8px; font-size:13px; font-weight:700; margin-bottom:10px;">🔒 వాలెట్ ద్వారా చెల్లించడానికి ముందుగా మీ ఖాతాలోకి PIN తో లాగిన్ అవ్వండి.</div>`;
      } else {
        const currentRole = String(window.AppState?.currentRole || 'FARMER').toUpperCase();
        let bal = 0;
        if (window.WalletModule && typeof window.WalletModule.getWalletData === 'function') {
          const w = window.WalletModule.getWalletData();
          bal = currentRole === 'LABOUR' ? (w.labourBalance || 0) : (currentRole === 'PROVIDER' ? (w.providerBalance || 0) : (w.farmerBalance || 0));
        }

        let html = `<div style="background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; padding:8px 12px; border-radius:8px; font-size:13px; font-weight:700; margin-bottom:10px;">👛 మీ ప్రస్తుత Agri Wallet నిల్వ: ₹${bal}</div>`;
        if (user.isPro) {
          const expDate = user.proExpiry ? new Date(user.proExpiry).toLocaleDateString('te-IN') : '';
          html += `<div style="background:#dcfce7; border:1px solid #86efac; color:#166534; padding:9px 12px; border-radius:8px; font-size:13px; font-weight:700; margin-bottom:10px;">✅ మీ Pro ప్లాన్ యాక్టివ్‌గా ఉంది! ${expDate ? `(గడువు: ${expDate} వరకు)` : ''}</div>`;
        }
        statusBanner.innerHTML = html;
      }
    }
  }

  // Raise Ticket ఓపెన్ చేసినప్పుడు లాగిన్ అయిన యూజర్ వివరాలు ఆటోమేటిక్‌గా నింపడం
  if (key === 'ticket') {
    let user = window.AppState?.userProfile;
    if (!user) {
      try {
        user = JSON.parse(localStorage.getItem('agri_user_profile') || 'null');
      } catch (e) {}
    }
    if (user) {
      const nameInput = document.getElementById('tktUserName');
      const phoneInput = document.getElementById('tktUserPhone');
      if (nameInput && user.name) nameInput.value = user.name;
      if (phoneInput && user.phone) phoneInput.value = user.phone;
    }
  }

  window.closeAgriMenu();
  overlay.classList.add('active');
  document.body.classList.add('modal-open-freeze');
};

window.closeMenuBottomPopup = function(e) {
  const overlay = document.getElementById('agriBottomPopupOverlay');
  if (overlay) {
    overlay.classList.remove('active');
    document.body.classList.remove('modal-open-freeze');
  }
};

// 4. Share App Handler (Native Share / WhatsApp Fallback)
window.shareAgriConnectApp = async function() {
  window.closeAgriMenu();
  const shareUrl = window.location.origin + window.location.pathname;
  const shareTitle = "AgriConnect - Smart Farming & Hyperlocal Labour";
  const shareText = "🌾 రైతులు, కూలీలు మరియు ట్రాక్టర్ యజమానులను నేరుగా కలిపే తెలుగు వాయిస్ స్మార్ట్ ఫార్మింగ్ యాప్ (AgriConnect): ";

  if (navigator.share) {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl
      });
      return;
    } catch (err) {
      return;
    }
  }

  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText + shareUrl)}`;
  window.open(waShareUrl, '_blank', 'noopener,noreferrer');
};

// 5. Logout Handler from Side Menu
window.handleDrawerLogout = function() {
  window.closeAgriMenu();

  if (window.AuthModule && typeof window.AuthModule.logout === 'function') {
    window.AuthModule.logout();
    return;
  }

  if (!confirm("ఖచ్చితంగా లాగౌట్ అవ్వాలనుకుంటున్నారా?")) return;

  try {
    localStorage.removeItem("agri_user_profile");
    localStorage.removeItem("agri_current_active_role");
  } catch (e) {}

  if (window.AppState) {
    window.AppState.isLoggedIn = false;
    window.AppState.userProfile = null;
    window.AppState.userType = null;
    window.AppState.currentRole = null;
  }

  if (window.RoleController && typeof window.RoleController.applyUserRoleView === 'function') {
    window.RoleController.applyUserRoleView();
  } else {
    window.location.reload();
  }
};

// 6. Generic Fullscreen App View (Fixed for Farmer, Labour & Provider Dashboards)
window.openDirectAppView = function(containerId, title, icon, requiresAuth = false, roleType = 'FARMER') {
  if (requiresAuth && window.AuthModule && !window.AuthModule.isLoggedIn()) {
    window.closeAgriMenu();
    window.AuthModule.open({
      role: roleType,
      target: { containerId, title, icon }
    });
    return;
  }

  window.closeAgriMenu();

  if (requiresAuth) {
    if (!window.AppState) window.AppState = {};
    window.AppState.currentRole = roleType;
    window.AppState.userType = roleType;
    try {
      localStorage.setItem("agri_current_active_role", roleType);
    } catch (e) {}

    if (roleType === 'FARMER' && typeof window.renderFarmerWidget === 'function') {
      window.renderFarmerWidget();
    } else if (roleType === 'LABOUR' && typeof window.renderLabourWidget === 'function') {
      window.renderLabourWidget();
    } else if (roleType === 'PROVIDER' && typeof window.renderProviderDashboardView === 'function') {
      const pBox = document.getElementById('provider-hub-container') || document.getElementById('provider-container');
      if (pBox) containerId = pBox.id;
      window.renderProviderDashboardView(pBox);
    }
  }

  const box = document.getElementById(containerId);
  if (!box) return;

  box.classList.remove('is-hidden');
  box.style.display = 'block';
  box.classList.add('tools-view-fullscreen');
  document.body.classList.add('modal-open-freeze');

  let existingHeader = document.getElementById('dynamicAppHeaderBar');
  if (existingHeader) existingHeader.remove();

  const headerBar = document.createElement('div');
  headerBar.id = 'dynamicAppHeaderBar';
  headerBar.className = 'tools-view-header';
  headerBar.innerHTML = `
    <div class="tools-header-left">
      <span class="tools-header-icon">${icon || '🛠️'}</span>
      <span class="tools-header-title">${title || 'Smart App'}</span>
    </div>
    <button type="button" class="tools-view-close-btn" onclick="window.closeDirectAppView('${containerId}')" aria-label="Close">✕</button>
  `;
  box.prepend(headerBar);
};

window.closeDirectAppView = function(containerId) {
  const box = document.getElementById(containerId);
  if (box) {
    box.classList.remove('tools-view-fullscreen');
    document.body.classList.remove('modal-open-freeze');
  }
  const headerBar = document.getElementById('dynamicAppHeaderBar');
  if (headerBar) {
    headerBar.remove();
  }

  if (window.RoleController && typeof window.RoleController.applyUserRoleView === 'function') {
    window.RoleController.applyUserRoleView();
  }
};

// 7. Submit Feedback to Firebase Firestore (With User Phone & Role)
window.submitAgriFeedback = async function() {
  const rating = document.getElementById('fbRatingSelect')?.value || '5';
  const activeUser = (window.AppState && window.AppState.userProfile) ? window.AppState.userProfile : null;
  const userPhone = (activeUser && activeUser.phone)
    ? String(activeUser.phone).trim()
    : (typeof window.getActiveUserPhone === 'function' ? window.getActiveUserPhone() : '');
  const userRole = (activeUser && (activeUser.roleType || activeUser.role))
    ? String(activeUser.roleType || activeUser.role).toUpperCase().trim()
    : 'GUEST';

  const inputName = document.getElementById('fbUserName')?.value.trim();
  const name = inputName || (activeUser && activeUser.name) || 'Anonymous Farmer';
  const message = document.getElementById('fbUserMsg')?.value.trim();
  const btn = document.getElementById('fbSubmitBtn');

  if (!message) {
    alert("దయచేసి మీ అభిప్రాయం లేదా సూచనను రాయండి.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerText = "పంపుతోంది...";
  }

  try {
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      await firebase.firestore().collection('feedbacks').add({
        name: name,
        phone: userPhone,
        role: userRole,
        rating: Number(rating),
        message: message,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    alert("ధన్యవాదాలు! మీ అభిప్రాయం విజయవంతంగా నమోదైంది.");
    window.closeMenuBottomPopup();
  } catch (err) {
    console.error("Feedback submit error:", err);
    alert("క్షమించండి, పంపడంలో సమస్య వచ్చింది. మళ్ళీ ప్రయత్నించండి.");
    if (btn) {
      btn.disabled = false;
      btn.innerText = "📤 అభిప్రాయం పంపండి (Submit)";
    }
  }
};

// 8. Submit Support Ticket to Firebase Firestore (support_tickets)
window.submitAgriTicket = async function() {
  const category = document.getElementById('tktCategorySelect')?.value || 'General';
  const nameInput = document.getElementById('tktUserName')?.value.trim();
  const phoneInput = document.getElementById('tktUserPhone')?.value.trim();
  const message = document.getElementById('tktUserMsg')?.value.trim();
  const btn = document.getElementById('tktSubmitBtn');

  let user = window.AppState?.userProfile;
  if (!user) {
    try {
      user = JSON.parse(localStorage.getItem('agri_user_profile') || 'null');
    } catch (e) {}
  }

  const finalName = nameInput || user?.name || 'వినియోగదారుడు';
  const finalPhone = (phoneInput || user?.phone || '').trim();
  const rawRole = String(user?.roleType || user?.role || window.AppState?.currentRole || 'FARMER').toUpperCase();
  const finalRole = rawRole.includes('LABOUR') ? 'LABOUR' : (rawRole.includes('PROVIDER') ? 'PROVIDER' : 'FARMER');

  if (!finalPhone || finalPhone.length !== 10 || !/^[0-9]{10}$/.test(finalPhone)) {
    alert("దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.");
    return;
  }
  if (!message) {
    alert("దయచేసి మీ సమస్య వివరాలను రాయండి.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerText = "టికెట్ పంపుతోంది...";
  }

  try {
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      await firebase.firestore().collection('support_tickets').add({
        name: finalName,
        phone: finalPhone,
        role: finalRole,
        category: category,
        message: message,
        status: 'PENDING',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    alert("✅ మీ టికెట్ విజయవంతంగా నమోదైంది! అడ్మిన్ త్వరలో పరిష్కరిస్తారు.");
    window.closeMenuBottomPopup();
  } catch (err) {
    console.error("Ticket submit error:", err);
    alert("క్షమించండి, టికెట్ పంపడంలో సమస్య వచ్చింది. మళ్ళీ ప్రయత్నించండి.");
    if (btn) {
      btn.disabled = false;
      btn.innerText = "🎫 టికెట్ పంపండి (Submit Ticket)";
    }
  }
};

// 9. notifications baton function 
window.updateDrawerNotificationStatus = function () {
  const iconEl = document.getElementById("drawer-notif-icon");
  const subEl = document.getElementById("drawer-notif-sub");
  if (!subEl) return;

  if ("Notification" in window && Notification.permission === "granted") {
    if (iconEl) iconEl.textContent = "🔔";
    subEl.textContent = "✅ నోటిఫికేషన్లు ఆన్‌లో ఉన్నాయి";
    subEl.style.color = "#15803d";
    subEl.style.fontWeight = "700";
  } else {
    if (iconEl) iconEl.textContent = "🔕";
    subEl.textContent = "అడ్మిన్ సమాచారం నేరుగా ఫోన్‌కు పొందండి";
    subEl.style.color = "";
    subEl.style.fontWeight = "";
  }
};

window.handleDrawerNotificationClick = async function () {
  if (typeof window.toggleAppNotifications === "function") {
    await window.toggleAppNotifications();
  }
  window.updateDrawerNotificationStatus();
};

setTimeout(window.updateDrawerNotificationStatus, 1000);

// 10. ==================== ACCOUNT SETTINGS (Synced with auth.js & AppState) ====================
(function () {
  "use strict";

  const AgriSettings = {
    pendingPhotoBase64: null,

    // 1. auth.js లోని AppState & agri_user_profile నుండి అసలు యూజర్ తీసుకోవడం
    getCurrentUser() {
      if (window.AppState && window.AppState.isLoggedIn && window.AppState.userProfile) {
        return window.AppState.userProfile;
      }
      try {
        const saved = localStorage.getItem("agri_user_profile");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.phone) return parsed;
        }
      } catch (e) {}
      return null;
    },

    // లాగిన్ అయితేనే మెనూలో Settings చూపించడం
    syncMenuVisibility() {
      const settingsItem = document.getElementById("drawerSettingsNavItem");
      if (!settingsItem) return;
      const loggedIn = Boolean(window.AppState && window.AppState.isLoggedIn && this.getCurrentUser());
      settingsItem.style.setProperty("display", loggedIn ? "flex" : "none", "important");
    },

    // 2. సెట్టింగ్స్ బాటమ్ పాప్-అప్ తెరవడం
    async open() {
      if (typeof window.closeAgriMenu === "function") window.closeAgriMenu();

      const localUser = this.getCurrentUser();
      if (!localUser || !localUser.phone) {
        alert("🔒 సెట్టింగ్స్ తెరవడానికి ముందుగా మీ ఖాతాలోకి లాగిన్ అవ్వండి.");
        return;
      }

      const overlay = document.getElementById("agriBottomPopupOverlay");
      const titleEl = document.getElementById("bottomPopupTitle");
      const bodyEl = document.getElementById("bottomPopupBody");
      if (!overlay || !titleEl || !bodyEl) return;

      titleEl.innerHTML = "⚙️ ఖాతా సెట్టింగ్స్ (Settings)";
      bodyEl.innerHTML = `<div style="text-align:center;padding:24px;color:#64748b;font-weight:700;">⏳ మీ వివరాలు లోడ్ అవుతున్నాయి...</div>`;
      overlay.classList.add("active");
      overlay.style.display = "flex";

      const cleanPhone = String(localUser.phone).trim();
      let user = { ...localUser };

      try {
        if (window.db && window.db.collection) {
          const snap = await window.db.collection("users").doc(cleanPhone).get();
          if (snap.exists) user = { ...user, ...snap.data() };
        }
      } catch (err) {
        console.warn("Settings Firestore load fallback:", err);
      }

      this.pendingPhotoBase64 = user.photo || user.photoUrl || "";
      const safeName = (user.name || "").replace(/"/g, "&quot;");
      const safeVillage = (user.village || "").replace(/"/g, "&quot;");
      const role = String(user.roleType || user.role || "FARMER").toUpperCase();
      const roleLabel =
        role === "LABOUR" ? "👷 కూలీ (Labour)" :
        role === "PROVIDER" ? "🚜 యజమాని (Provider)" : "🌾 రైతు (Farmer)";

      const avatarPreview = this.pendingPhotoBase64
        ? `<img id="setPhotoPreviewImg" src="${this.pendingPhotoBase64}" style="width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid #16a34a;">`
        : `<div id="setPhotoPlaceholder" style="width:76px;height:76px;border-radius:50%;background:#dcfce7;color:#166534;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:800;border:3px solid #16a34a;">👤</div>`;

      bodyEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;padding-bottom:10px;">
          <!-- 1. PROFILE SETTINGS -->
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
            <div style="font-size:14px;font-weight:800;color:#1b5e20;margin-bottom:10px;">👤 ప్రొఫైల్ వివరాలు (${roleLabel})</div>

            <div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;">
              <div id="setAvatarWrap">${avatarPreview}</div>
              <div style="flex:1;">
                <label for="setPhotoInput" style="display:inline-block;background:#16a34a;color:#fff;padding:8px 12px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;">
                  📷 ఫోటో మార్చండి
                </label>
                <input type="file" id="setPhotoInput" accept="image/*" style="display:none;" onchange="AgriSettings.handlePhotoSelect(event)">
                <div style="font-size:11px;color:#64748b;margin-top:4px;">మొబైల్: <b>${cleanPhone}</b> (మార్చలేరు)</div>
              </div>
            </div>

            <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">పూర్తి పేరు (Name)</label>
            <input type="text" id="setNameInput" value="${safeName}" placeholder="మీ పేరు నమోదు చేయండి"
              style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:10px;box-sizing:border-box;">

            <label style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;">గ్రామం / ఊరు (Village)</label>
            <input type="text" id="setVillageInput" value="${safeVillage}" placeholder="మీ గ్రామం పేరు"
              style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px;box-sizing:border-box;">

            <button type="button" id="btnSaveProfileSet" onclick="AgriSettings.saveProfile('${cleanPhone}')"
              style="width:100%;background:#1b5e20;color:#fff;border:none;padding:11px;border-radius:10px;font-size:14px;font-weight:800;cursor:pointer;">
              ✅ ప్రొఫైల్ సేవ్ చేయండి
            </button>
          </div>

          <!-- 2. PIN CHANGE -->
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px;">
            <div style="font-size:14px;font-weight:800;color:#0369a1;margin-bottom:10px;">🔐 4-డిజిట్ లాగిన్ PIN మార్పు</div>

            <input type="password" id="setOldPinInput" maxlength="4" inputmode="numeric" placeholder="పాత 4-డిజిట్ PIN"
              style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:8px;box-sizing:border-box;">
            <input type="password" id="setNewPinInput" maxlength="4" inputmode="numeric" placeholder="కొత్త 4-డిజిట్ PIN"
              style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:8px;box-sizing:border-box;">
            <input type="password" id="setConfirmPinInput" maxlength="4" inputmode="numeric" placeholder="కొత్త PIN మళ్ళీ నమోదు చేయండి"
              style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:10px;box-sizing:border-box;">

            <button type="button" id="btnSavePinSet" onclick="AgriSettings.changePin('${cleanPhone}')"
              style="width:100%;background:#0284c7;color:#fff;border:none;padding:11px;border-radius:10px;font-size:14px;font-weight:800;cursor:pointer;">
              🔑 కొత్త PIN మార్చండి
            </button>
          </div>
        </div>
      `;
    },

    // 3. ఫోటో కంప్రెస్ చేయడం
    handlePhotoSelect(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxDim = 200;
          let w = img.width;
          let h = img.height;
          if (w > h) {
            if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
          } else {
            if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);

          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
          this.pendingPhotoBase64 = compressedDataUrl;

          const wrap = document.getElementById("setAvatarWrap");
          if (wrap) {
            wrap.innerHTML = `<img id="setPhotoPreviewImg" src="${compressedDataUrl}" style="width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid #16a34a;">`;
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },

    // 4. డ్యాష్‌బోర్డ్ ప్రొఫైల్ కార్డ్‌లోని నీలిరంగు 👤 సర్కిల్‌లో ఫోటో వేయడం
    applyAvatarPhoto(photo) {
      if (!photo) return;

      // తెలిసిన IDs / Classes
      document.querySelectorAll("#profileAvatar, #userAvatar, #userAvatarImg, #loggedUserPhoto, #profileAvatarPlaceholder, .profile-avatar, .user-avatar")
        .forEach((el) => {
          if (el.tagName === "IMG") {
            el.src = photo;
            el.style.display = "block";
          } else {
            el.style.padding = "0";
            el.style.overflow = "hidden";
            el.innerHTML = `<img src="${photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
          }
        });

      // "లాగౌట్" బటన్ ఉన్న ప్రొఫైల్ కార్డ్ లోని నీలిరంగు సర్కిల్ అవతార్‌ను పట్టుకుని ఫోటో వేయడం
      const logoutBtn = Array.from(document.querySelectorAll("button")).find((b) => /లాగౌట్|logout/i.test(b.textContent));
      if (logoutBtn) {
        let card = logoutBtn.parentElement;
        while (card && card !== document.body) {
          const circles = Array.from(card.querySelectorAll("div, span, img")).filter((el) => {
            if (el === logoutBtn || el.contains(logoutBtn)) return false;
            const r = el.getBoundingClientRect();
            const br = window.getComputedStyle(el).borderRadius;
            return r.width >= 38 && r.width <= 95 && Math.abs(r.width - r.height) <= 10 && (br.includes("50%") || parseFloat(br) >= 20);
          });
          if (circles.length > 0) {
            const target = circles[0];
            if (target.tagName === "IMG") {
              target.src = photo;
            } else {
              target.style.padding = "0";
              target.style.overflow = "hidden";
              target.innerHTML = `<img src="${photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
            }
            break;
          }
          card = card.parentElement;
        }
      }
    },

    // 5. ప్రొఫైల్ సేవ్ చేయడం (AppState + localStorage + Firestore + Live UI)
    async saveProfile(phone) {
      const name = (document.getElementById("setNameInput")?.value || "").trim();
      const village = (document.getElementById("setVillageInput")?.value || "").trim();
      const btn = document.getElementById("btnSaveProfileSet");

      if (!name) {
        alert("⚠️ దయచేసి మీ పేరు నమోదు చేయండి.");
        return;
      }
      if (!village) {
        alert("⚠️ దయచేసి మీ గ్రామం పేరు నమోదు చేయండి.");
        return;
      }

      try {
        if (btn) { btn.disabled = true; btn.textContent = "⏳ సేవ్ అవుతోంది..."; }

        const currentProfile = this.getCurrentUser() || { phone };
        const updatedProfile = {
          ...currentProfile,
          name,
          village,
          updatedAt: new Date().toISOString(),
        };
        if (this.pendingPhotoBase64) {
          updatedProfile.photo = this.pendingPhotoBase64;
          updatedProfile.photoUrl = this.pendingPhotoBase64;
        }

        // A. Firestore 'users/{phone}' లో సేవ్ చేయడం
        if (window.AgriDB && typeof window.AgriDB.saveRecord === "function") {
          await window.AgriDB.saveRecord("users", updatedProfile, String(phone));
        } else if (window.db && window.db.collection) {
          await window.db.collection("users").doc(String(phone)).set(updatedProfile, { merge: true });
        }

        // B. auth.js లోని AppState & localStorage అప్‌డేట్ చేయడం
        if (window.AppState) {
          window.AppState.userProfile = updatedProfile;
        }
        localStorage.setItem("agri_user_profile", JSON.stringify(updatedProfile));
        localStorage.setItem("agri_last_user", JSON.stringify(updatedProfile));

        // C. డ్యాష్‌బోర్డ్ కార్డ్ & ఫారమ్ రీఫ్రెష్ చేయడం + ఫోటో అప్లై చేయడం
        if (typeof window.applyUserRoleView === "function") {
          window.applyUserRoleView();
        }
        setTimeout(() => this.applyAvatarPhoto(updatedProfile.photo), 120);

        if (typeof window.closeMenuBottomPopup === "function") window.closeMenuBottomPopup(null);
        if (window.showAgriToast) window.showAgriToast("✅ ప్రొఫైల్ వివరాలు & ఫోటో విజయవంతంగా అప్‌డేట్ అయ్యాయి!");
        else alert("✅ ప్రొఫైల్ వివరాలు విజయవంతంగా అప్‌డేట్ అయ్యాయి!");
      } catch (err) {
        console.error("Save profile error:", err);
        alert("❌ సేవ్ చేయడంలో లోపం జరిగింది: " + err.message);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "✅ ప్రొఫైల్ సేవ్ చేయండి"; }
      }
    },

    // 6. 4-డిజిట్ PIN మార్చడం
    async changePin(phone) {
      const oldPin = (document.getElementById("setOldPinInput")?.value || "").trim();
      const newPin = (document.getElementById("setNewPinInput")?.value || "").trim();
      const confirmPin = (document.getElementById("setConfirmPinInput")?.value || "").trim();
      const btn = document.getElementById("btnSavePinSet");

      if (!/^\d{4}$/.test(oldPin) || !/^\d{4}$/.test(newPin)) {
        alert("⚠️ పాత మరియు కొత్త PIN రెండూ 4 అంకెలు (0-9) ఉండాలి.");
        return;
      }
      if (newPin !== confirmPin) {
        alert("⚠️ కొత్త PIN మరియు నిర్ధారణ PIN ఒకేలా లేవు!");
        return;
      }
      if (oldPin === newPin) {
        alert("⚠️ పాత PIN మరియు కొత్త PIN వేర్వేరుగా ఉండాలి.");
        return;
      }

      try {
        if (btn) { btn.disabled = true; btn.textContent = "⏳ తనిఖీ చేస్తోంది..."; }

        const docRef = window.db.collection("users").doc(String(phone));
        const snap = await docRef.get();
        if (!snap.exists) {
          alert("❌ యూజర్ ఖాతా కనుగొనబడలేదు.");
          return;
        }

        if (String(snap.data().pin || "") !== oldPin) {
          alert("❌ మీరు నమోదు చేసిన పాత PIN తప్పు!");
          return;
        }

        await docRef.update({
          pin: newPin,
          updatedAt: new Date().toISOString(),
        });

        // AppState & localStorage లో కూడా కొత్త PIN అప్‌డేట్ చేయడం
        const cur = this.getCurrentUser();
        if (cur) {
          cur.pin = newPin;
          if (window.AppState) window.AppState.userProfile = cur;
          localStorage.setItem("agri_user_profile", JSON.stringify(cur));
          localStorage.setItem("agri_last_user", JSON.stringify(cur));
        }

        document.getElementById("setOldPinInput").value = "";
        document.getElementById("setNewPinInput").value = "";
        document.getElementById("setConfirmPinInput").value = "";

        if (typeof window.closeMenuBottomPopup === "function") window.closeMenuBottomPopup(null);
        if (window.showAgriToast) window.showAgriToast("🔑 కొత్త 4-డిజిట్ PIN విజయవంతంగా మార్చబడింది!");
        else alert("🔑 కొత్త 4-డిజిట్ PIN విజయవంతంగా మార్చబడింది!");
      } catch (err) {
        console.error("Change PIN error:", err);
        alert("❌ PIN మార్చడంలో లోపం జరిగింది: " + err.message);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "🔑 కొత్త PIN మార్చండి"; }
      }
    },
  };

  window.AgriSettings = AgriSettings;

  // పేజీ లోడ్/రీఫ్రెష్ అయిన ప్రతిసారీ సేవ్ అయిన ఫోటోను డ్యాష్‌బోర్డ్ కార్డ్ పై ఉంచడం
  function initSettingsHooks() {
    AgriSettings.syncMenuVisibility();

    const u = AgriSettings.getCurrentUser();
    if (u && (u.photo || u.photoUrl)) {
      AgriSettings.applyAvatarPhoto(u.photo || u.photoUrl);
    }

    // applyUserRoleView రన్ అయిన ప్రతిసారీ ఫోటో రీ-అప్లై చేయడం
    if (typeof window.applyUserRoleView === "function" && !window.applyUserRoleView._photoWrapped) {
      const origFn = window.applyUserRoleView;
      window.applyUserRoleView = function (...args) {
        const res = origFn.apply(this, args);
        const cur = AgriSettings.getCurrentUser();
        if (cur && (cur.photo || cur.photoUrl)) {
          setTimeout(() => AgriSettings.applyAvatarPhoto(cur.photo || cur.photoUrl), 60);
        }
        AgriSettings.syncMenuVisibility();
        return res;
      };
      window.applyUserRoleView._photoWrapped = true;
    }

    setInterval(() => AgriSettings.syncMenuVisibility(), 800);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(initSettingsHooks, 300));
  } else {
    setTimeout(initSettingsHooks, 300);
  }
})();
