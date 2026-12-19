// menu/menu-loader.js - CSS & HTML Mount Only (menu.js is loaded in index.html)
(function initAgriMenuBridge() {
  const currentScript = document.currentScript;
  let basePath = 'menu/';
  if (currentScript && currentScript.src) {
    const url = new URL(currentScript.src);
    basePath = url.pathname.substring(0, url.pathname.lastIndexOf('/') + 1);
  }

  const versionTag = window.__AGRI_ASSET_VERSION__ || '1.2';

  // 1. Inject menu.css
  if (!document.getElementById('agri-menu-base-css')) {
    const link = document.createElement('link');
    link.id = 'agri-menu-base-css';
    link.rel = 'stylesheet';
    link.href = `${basePath}menu.css?v=${versionTag}`;
    document.head.appendChild(link);
  }

  // 2. Fetch & Mount menu.html + Hamburger Button
  async function mountMenu() {
    try {
      const res = await fetch(`${basePath}menu.html?v=${versionTag}`);
      if (!res.ok) throw new Error("menu.html fetch failed at " + basePath);

      const html = await res.text();
      if (!document.getElementById('agri-menu-mount-slot')) {
        const container = document.createElement('div');
        container.id = 'agri-menu-mount-slot';
        container.innerHTML = html;
        document.body.appendChild(container);
      }

      const targetHeader = document.querySelector('#appMainHeader') ||
                           document.querySelector('header') ||
                           document.querySelector('.header') ||
                           document.querySelector('.container');

      if (targetHeader && !document.getElementById('agriMenuTriggerBtn')) {
        const btn = document.createElement('button');
        btn.id = 'agriMenuTriggerBtn';
        btn.type = 'button';
        btn.className = 'header-menu-btn';
        btn.setAttribute('onclick', 'openAgriMenu()');
        btn.setAttribute('aria-label', 'Open Menu');
        btn.textContent = '☰';
        targetHeader.appendChild(btn);
      }

      window.dispatchEvent(new CustomEvent('agri:menu-mounted'));
    } catch (err) {
      console.error("Menu loading error:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountMenu);
  } else {
    mountMenu();
  }
})();
