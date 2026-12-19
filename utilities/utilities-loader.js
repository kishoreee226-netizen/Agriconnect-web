// utilities/utilities-loader.js
(async function initUtilities() {
  if (window.__AGRI_UTILITIES_LOADER_RUNNING__) return;
  window.__AGRI_UTILITIES_LOADER_RUNNING__ = true;

  const dir = 'utilities/';

  try {
    // 1. CSS Injection without timestamp ?v= query
    if (!document.getElementById('utilities-style') && !document.querySelector('link[href*="utilities/utilities.css"]')) {
      const link = document.createElement('link');
      link.id = 'utilities-style';
      link.rel = 'stylesheet';
      link.href = `${dir}utilities.css`;
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. HTML Injection (Dedicated Slot) with SW-friendly no-cache
    const mount = document.getElementById('utilitiesMountSlot');
    if (mount) {
      const res = await fetch(`${dir}utilities.html`, { cache: 'no-cache' });
      if (res.ok) {
        const htmlText = await res.text();
        mount.innerHTML = htmlText.trim();
      }
    }

    // 3. Parallel Sub-loaders Calling (idempotent)
    const features = [
      'dharani',
      'pmfby',
      'warehouse',
      'chc',
      'kvk',
      'soil',
      'pmkisan',
      'dealers',
      'pashu',
      'kcc',
      'farmerid',
      'mandi',
      'kusum',
      'organic'
    ];

    features.forEach((name) => {
      const scriptId = `utility-loader-${name}`;
      if (document.getElementById(scriptId)) return;

      const s = document.createElement('script');
      s.id = scriptId;
      s.src = `${dir}${name}/${name}-loader.js`;
      s.async = true;
      s.onerror = () => {
        console.error(`Failed to load module: ${name}`);
      };
      (document.body || document.documentElement).appendChild(s);
    });
  } catch (err) {
    console.error('Utilities layout loading failed:', err);
  } finally {
    window.__AGRI_UTILITIES_LOADER_RUNNING__ = false;
  }
})();
