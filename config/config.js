// ==================== COMPANY IMMUTABLE CONFIGURATION (TAMPER-PROOF) ====================
(function () {
  const companyData = Object.freeze({
    name: "AgriConnect Technologies",
    shortName: "AgriConnect",
    tagline: "The Voice of Smart Farming",
    udyamRegNo: "UDYAM-TS-31-0063048",
    location: "Hanamkonda, Warangal, Telangana, INDIA",
    copyrightYear: new Date().getFullYear(),
    // Static baseline label only; live force-update checks use Firestore app_controls/global.appVersion
    appVersion: "v3.0.0",
    branding: Object.freeze({
      headerLogo: "logo.png",
      icon192: "/Agriconnect-web/icon-192.png",
      icon512: "/Agriconnect-web/icon-512.png"
    })
  });

  if (!window.COMPANY_CONFIG) {
    Object.defineProperty(window, "COMPANY_CONFIG", {
      value: companyData,
      writable: false,
      configurable: false,
      enumerable: true
    });
  }
})();

// HTML లో కంపెనీ వివరాలను నింపే ఫంక్షన్
window.renderCompanyDetails = function () {
  const cfg = window.COMPANY_CONFIG;
  if (!cfg) return;

  // Header Elements
  const logoImg = document.getElementById("header-logo-img");
  const shortNameEl = document.getElementById("header-short-name");
  const taglineEl = document.getElementById("header-tagline");

  if (logoImg) {
    logoImg.src = cfg.branding?.headerLogo || "logo.png";
    logoImg.alt = cfg.shortName;
  }
  if (shortNameEl) shortNameEl.textContent = cfg.shortName;
  if (taglineEl) taglineEl.textContent = cfg.tagline;

  // Footer Elements
  const elName = document.getElementById("cmp-name");
  const elUdyam = document.getElementById("cmp-udyam");
  const elAddress = document.getElementById("cmp-address");
  const elCopyright = document.getElementById("cmp-copyright");

  if (elName) elName.textContent = cfg.name;
  if (elUdyam) elUdyam.textContent = cfg.udyamRegNo;
  if (elAddress) elAddress.textContent = `📍 ${cfg.location}`;
  if (elCopyright) elCopyright.textContent = `© ${cfg.copyrightYear} ${cfg.name}. All rights reserved.`;
};
