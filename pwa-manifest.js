'use strict';

let deferredInstallEvent = null;

(function initUniversalPWA() {
  const appIconSvg = encodeURIComponent(`
    <svg xmlns="http://w3.org" viewBox="0 0 512 512">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#090e17"/>
          <stop offset="100%" stop-color="#172133"/>
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="115" fill="url(#bgGrad)"/>
      <polygon points="256,85 405,170 405,342 256,427 107,342 107,170" fill="none" stroke="#38bdf8" stroke-width="22"/>
      <polygon points="256,150 345,202 345,310 256,362 167,310 167,202" fill="#dc143c"/>
      <text x="256" y="275" font-family="Arial, sans-serif" font-weight="900" font-size="68" fill="#ffffff" text-anchor="middle">YN</text>
    </svg>
  `);
  const iconDataUrl = `data:image/svg+xml;utf8,${appIconSvg}`;

  if (!document.querySelector('link[rel="apple-touch-icon"]')) {
    const appleIcon = document.createElement('link');
    appleIcon.rel = 'apple-touch-icon';
    appleIcon.href = iconDataUrl;
    document.head.appendChild(appleIcon);
  }

  const manifestObj = {
    name: 'YOUnini — المنظومة العالمية',
    short_name: 'YOUnini',
    description: 'المنظومة الاجتماعية والتجارية والقيادية المتكاملة',
    start_url: './index.html',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#05080f',
    theme_color: '#05080f',
    icons: [
      { src: iconDataUrl, sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' },
      { src: iconDataUrl, sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' }
    ]
  };

  try {
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    const linkTag = document.createElement('link');
    linkTag.rel = 'manifest';
    linkTag.href = URL.createObjectURL(manifestBlob);
    document.head.appendChild(linkTag);
  } catch (e) {}

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallEvent = e;
    const banner = document.getElementById('universalInstallBanner');
    if (banner && !localStorage.getItem('younini_install_dismissed')) {
      banner.classList.remove('hidden');
    }
  });

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  if (isIOS && !isStandalone && !localStorage.getItem('younini_install_dismissed')) {
    const banner = document.getElementById('universalInstallBanner');
    const txt = document.getElementById('installBannerText');
    if (banner && txt) {
      txt.textContent = 'للآيفون: اضغط زر المشاركة بالأسفل ثم اختر "إضافة إلى الصفحة الرئيسية"';
      banner.classList.remove('hidden');
    }
  }
})();

window.triggerUniversalInstall = async function () {
  if (deferredInstallEvent) {
    deferredInstallEvent.prompt();
    const choice = await deferredInstallEvent.userChoice;
    deferredInstallEvent = null;
    document.getElementById('universalInstallBanner')?.classList.add('hidden');
    if (choice.outcome === 'accepted' && typeof showToast === 'function') {
      showToast('🎉 جاري تثبيت تطبيق YOUnini على جهازك...');
    }
  } else {
    alert(
      '📲 خطوات تثبيت تطبيق YOUnini كتطبيق مستقل:\n\n' +
      '• على الآيفون (Safari): اضغط على أيقونة المشاركة (المربع ذو السهم للأعلى) أسفل الشاشة، ثم اختر "إضافة إلى الصفحة الرئيسية".\n\n' +
      '• على الأندرويد (Chrome): اضغط على القائمة (⋮) أعلى المتصفح، ثم اختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية".'
    );
  }
};

window.dismissInstallBanner = function () {
  localStorage.setItem('younini_install_dismissed', '1');
  document.getElementById('universalInstallBanner')?.classList.add('hidden');
};
