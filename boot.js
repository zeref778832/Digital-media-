'use strict';
(async function () {
  const ref = new URLSearchParams(location.search).get('ref');
  if (ref) sessionStorage.setItem('ref', ref);
  try {
    S.boot = await api('/bootstrap');
    await refreshMe();
  } catch (e) {
    document.getElementById('main').innerHTML = `<div class="empty">تعذّر الاتصال بالخادم<br><button class="btn p" onclick="location.reload()">إعادة المحاولة</button></div>`;
    return;
  }
  applyTheme(document.documentElement.dataset.theme || 'light');
  pollNotifs(true); syncPush();
  const tt = document.createElement('button'); tt.className = 'totop'; tt.innerHTML = ic('up'); tt.setAttribute('aria-label', 'للأعلى'); tt.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' }); document.body.appendChild(tt);
  window.addEventListener('scroll', () => tt.classList.toggle('show', window.scrollY > 600), { passive: true });
  window.addEventListener('hashchange', render);
  await render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
