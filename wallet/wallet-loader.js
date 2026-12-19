// wallet/wallet-loader.js - Dynamic Module Loader for Smart Wallet
(async function initAgriWalletModule() {
  try {
    // 1. Scoped CSS (No Date.now() query so Service Worker cache stays consistent)
    if (!document.getElementById('agri-wallet-css')) {
      const link = document.createElement('link');
      link.id = 'agri-wallet-css';
      link.rel = 'stylesheet';
      link.href = 'wallet/wallet.css';
      (document.head || document.documentElement).appendChild(link);
    }

    // 2. Fetch & Mount Templates (Single-mount guard)
    if (!document.getElementById('agri-wallet-templates-mount')) {
      const response = await fetch('wallet/wallet.html', { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`wallet.html fetch failed: ${response.status}`);
      }
      const htmlText = await response.text();
      if (!document.getElementById('agri-wallet-templates-mount')) {
        const mount = document.createElement('div');
        mount.id = 'agri-wallet-templates-mount';
        mount.style.display = 'none';
        mount.innerHTML = htmlText;
        (document.body || document.documentElement).appendChild(mount);
      }
    }

    // 3. Engine Script (Load only if WalletModule is not already present)
    if (!window.WalletModule) {
      if (!document.getElementById('agri-wallet-js')) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.id = 'agri-wallet-js';
          script.src = 'wallet/wallet.js';
          script.onload = resolve;
          script.onerror = () => reject(new Error('wallet.js failed to load'));
          (document.body || document.documentElement).appendChild(script);
        });
      }
    }

    if (window.WalletModule && typeof window.WalletModule.render === 'function') {
      window.WalletModule.render();
    }
    console.log('✅ AgriConnect Smart Wallet Module Initialized');
  } catch (err) {
    console.error('❌ Failed to load Smart Wallet Module:', err);
  }
})();
