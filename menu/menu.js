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

// 7. Submit Feedback to Firebase Firestore
window.submitAgriFeedback = async function() {
  const rating = document.getElementById('fbRatingSelect')?.value || '5';
  const name = document.getElementById('fbUserName')?.value.trim() || 'Anonymous Farmer';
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

