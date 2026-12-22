// Offline support and the Install button.
{
  const el = id => document.getElementById(id);
  if (!window.THREE) el('fail').hidden = false;

  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const btn = el('installB'); let offer = null;

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; btn.hidden = false; });
  addEventListener('appinstalled', () => { offer = null; btn.hidden = true; });
  if (ios && !installed) btn.hidden = false;        // iOS has no install prompt, so show the steps

  btn.onclick = async () => {
    if (offer) { offer.prompt(); await offer.userChoice; offer = null; btn.hidden = true; }
    else el('iosHow').hidden = false;
  };
  el('iosOk').onclick = () => { el('iosHow').hidden = true; };
}
