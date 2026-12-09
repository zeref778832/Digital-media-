'use strict';
// ====== واجهة العميل ======
const payMeta = (id) => (S.boot.pay_methods.find((m) => m.id === id) || { ar: id, en: id, color: '#555' });
const payLogo = (m) => m.id === 'tamkeen'
  ? `<span class="ic" style="background:${esc(m.color || '#0f766e')};color:#fff;font-weight:800">ت</span>`
  : `<span class="ic" style="background:#fff"><img src="/wallets/${m.id}.png" alt="" style="width:100%;height:100%;border-radius:10px;object-fit:cover" onerror="this.remove()"></span>`;
window.walletAccountFields = (methods, wallets = {}) => `<div class="wallet-fields">${methods.map((m) => `
  <div class="wallet-method">
    <div class="wallet-method-head">
      <span class="wallet-method-icon" style="--wallet-color:${esc(m.color || '#64748b')}">${m.id === 'tamkeen' ? 'ت' : ic('wallet')}</span>
      <span class="wallet-method-name"><b>${esc(m.ar)}</b><small class="ltr">${esc(m.en)}</small></span>
    </div>
    <label class="wallet-method-input"><span>رقم المحفظة أو الحساب</span>
      <input class="inp ltr" type="tel" inputmode="tel" autocomplete="off" maxlength="40" name="w_${esc(m.id)}" value="${esc(wallets[m.id] || '')}" placeholder="رقم ${esc(m.ar)}">
    </label>
  </div>`).join('')}</div>`;
const catIcon = (c) => ic(c.icon || 'grid');
const cartTotalQty = () => S.cart.reduce((s, i) => s + i.qty, 0);

function productCard(p) {
  const out = p.qty <= 0;
  return `<div class="pc" data-act="openp" data-id="${p.id}">
    <div class="im">${p.images[0] ? `<img src="${esc(p.images[0])}" loading="lazy">` : ic('cube')}
      ${p.store && p.store.pro ? `<span class="tag-pro">Pro ${ic('crown')}</span>` : ''}
      ${p.discount_pct > 0 ? `<span class="tag-off">خصم ${arDigits(p.discount_pct)}%</span>` : ''}
      ${p.sold >= 5 ? `<span class="tag-hot">الأكثر مبيعاً ${ic('flame')}</span>` : ''}
      ${p.free_ship && !out ? `<span class="tag-free">${ic('truck')} توصيل مجاني</span>` : ''}
      ${out ? `<span class="tag-out">نفد المخزون</span>` : ''}<button class="hrt ${S.wish.has(p.id) ? 'on' : ''}" data-act="cardfav" data-id="${p.id}" aria-label="مفضلة">${ic('heart')}</button></div>
    <div class="b"><div class="nm">${esc(p.name)}</div>
      <div class="st">${esc(p.store ? p.store.name : '')} ${ic('store')}</div>
      ${p.rev_count ? `<div class="st"><span class="amber">${ic('star')}</span> <b>${arDigits(p.rating)}</b> (${arDigits(p.rev_count)})</div>` : ''}
      <div class="pr"><button class="add" data-act="addcart" data-id="${p.id}" data-c="${(p.colors || []).length ? 1 : 0}" ${out ? 'disabled' : ''}>${ic('cart')}</button>
        <div style="text-align:left">${p.discount_pct > 0 ? `<span class="old">${money(Math.round(p.price * (S.boot.currencies.find((c) => c.code === p.currency) || { rate: 1 }).rate))}</span>` : ''}<span class="price">${money(p.price_yer)}</span></div></div></div></div>`;
}
H.cardfav = async (el, e) => {
  e.stopPropagation(); if (!S.user) { toast('سجّل الدخول لحفظ المفضلة'); return go('/login'); }
  const id = Number(el.dataset.id);
  if (S.wish.has(id)) { await del('/wishlist/' + id); S.wish.delete(id); } else { await post('/wishlist/' + id); S.wish.add(id); }
  $$(`.hrt[data-id="${id}"]`).forEach((b) => b.classList.toggle('on', S.wish.has(id)));
};
H.openp = (el) => go('/product/' + el.dataset.id);
H.addcart = (el, e) => { e.stopPropagation(); if (el.dataset.c === '1') { toast('اختر اللون أولاً'); return go('/product/' + el.dataset.id); } addToCart(Number(el.dataset.id), 1); };

async function addToCart(id, qty, color) {
  const p = await api('/products/' + id);
  if (p.qty <= 0) return toast('نفد المخزون', true);
  if (p.colors.length && !color) return toast('اختر اللون أولاً', true);
  const it = S.cart.find((i) => i.id === id && (i.color || null) === (color || null));
  if (it) it.qty = Math.min(p.qty, it.qty + qty); else S.cart.push({ id, qty, color: color || null, store_id: p.store_id });
  saveCart(); shell(parseHash().path); const cn = $('#nav a[href="#/cart"]'); if (cn) { cn.classList.add('bump'); setTimeout(() => cn.classList.remove('bump'), 500); } toast('أُضيف إلى السلة');
}

// ---------- الرئيسية ----------
route('/', async () => {
  const d = await api('/home');
  const cat = Number(sessionStorage.getItem('cat') || 0); const term = sessionStorage.getItem('q') || '';
  let prods = d.products; if (cat) prods = prods.filter((p) => p.category_id === cat);
  if (term) prods = prods.filter((p) => (p.name + (p.brand || '') + (p.store ? p.store.name : '')).includes(term));
  const SORT = sessionStorage.getItem('sort') || 'new', FF = sessionStorage.getItem('ffree') === '1', FO = sessionStorage.getItem('foff') === '1';
  let FL = {}; try { FL = JSON.parse(sessionStorage.getItem('flt') || '{}'); } catch {}
  if (FL.min) prods = prods.filter((p) => p.price_yer >= FL.min); if (FL.max) prods = prods.filter((p) => p.price_yer <= FL.max);
  if (FL.rate) prods = prods.filter((p) => p.rating >= FL.rate); 
  const flN = ['min', 'max', 'rate', 'stock'].filter((k) => FL[k]).length;
  if (FF) prods = prods.filter((p) => p.free_ship); if (FO) prods = prods.filter((p) => p.discount_pct > 0);
  const SORTS = { new: ['الأحدث', null], cheap: ['الأقل سعراً', (a, b) => a.price_yer - b.price_yer], exp: ['الأعلى سعراً', (a, b) => b.price_yer - a.price_yer], hot: ['الأكثر مبيعاً', (a, b) => b.sold - a.sold], rate: ['الأعلى تقييماً', (a, b) => b.rating - a.rating || b.rev_count - a.rev_count] };
  if (SORTS[SORT] && SORTS[SORT][1]) prods = [...prods].sort(SORTS[SORT][1]);
  let viewed = []; try { viewed = JSON.parse(localStorage.getItem('viewed') || '[]').map((id) => d.products.find((x) => x.id === id)).filter(Boolean).slice(0, 8); } catch {}
  const ads = d.featured; const me = S.user && S.user.store;
  const canAd = S.user && S.user.role === 'vendor' && me && me.status === 'approved' && !me.featured;
  setMain(`
  <div class="row sbar" style="gap:8px;align-items:flex-start"><div class="search grow">${ic('search')}<input class="inp" id="q" placeholder="ابحث عن منتج أو متجر..." value="${esc(term)}" autocomplete="off" enterkeyhint="search">${term ? `<button class="clr" data-act="clrq" aria-label="مسح">${ic('x')}</button>` : ''}<div id="sugg" class="sugg hide"></div></div>
    <button class="btn ib fbtn ${flN ? 'on' : ''}" data-act="openflt" aria-label="تصفية">${ic('filter')}${flN ? `<i class="bdg">${arDigits(flN)}</i>` : ''}</button></div>
  <div class="hero"><span class="tag">${ic('sparkles')} صفقة</span>
    <h2>بطاقات، شحن ألعاب، تصميم وخدمات رقمية —<br>من تجّار موثوقين في مكان واحد</h2>
    <p>اختر المنتج، اضغط «اطلب عبر واتساب»، وأكمل الطلب مباشرة مع التاجر.</p>
    <div class="chips"><span>${ic('chat')} طلب مباشر عبر واتساب</span><span>${ic('crown')} تجّار برو</span><span>${ic('star')} تقييمات حقيقية</span></div>
    <button class="btn a" data-act="scrollDeals">تصفح عروض اليوم ${ic('flame')}</button></div>
  ${false ? `<div class="card" style="display:flex;gap:12px;align-items:center;background:var(--okbg);border-color:var(--okbd);padding:12px"><span class="logo" style="background:var(--green);color:#fff">${ic('truck')}</span><div class="grow"><b style="color:var(--okfg)">🚚 توصيل مجاني!</b><div class="sub" style="color:var(--okfg)">${d.free_ship_stores.map((x) => esc(x.name)).join('، ')}</div></div></div>` : ''}
  ${ads.length ? `<div class="adcar"><span class="lbl">إعلان • متجر مميز ${ic('mega')}</span><div class="adtrack" id="adtrack">${ads.map((f) => `<div class="adslide" ${f.cover ? `style="background-image:linear-gradient(160deg,var(--hs1),var(--hs2)),url('${esc(f.cover)}')"` : ''}>
      <div class="row between"><div class="row"><div class="logo" style="width:54px;height:54px">${f.logo ? `<img src="${esc(f.logo)}">` : ic('bag')}</div>
      <div><b style="font-size:18px">${esc(f.name)}</b><div class="sub" style="color:var(--hero-tx)">${f.pro ? 'متجر Pro · ' : ''}${arDigits(f.products_count)} منتج</div></div></div></div>
      <div class="sub" style="margin:8px 0 12px;color:var(--hero-tx);min-height:20px">${esc(f.description || '')}</div>
      <a class="btn p" href="#/store/${f.id}">زيارة المتجر ${ic('left')}</a></div>`).join('')}</div>
    ${ads.length > 1 ? `<div class="addots">${ads.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>` : ''}
  ${canAd ? `<div class="adbox"><div class="row between"><div class="row"><span class="ic" style="width:50px;height:50px;border-radius:14px;background:var(--ambbg);color:var(--amber);display:grid;place-items:center">${ic('mega')}</span>
    <div><b style="font-size:16.5px">اعلن عن متجرك لجميع المستخدمين هنا</b><div class="sub">ميّز متجرك بغلافه وشعاره في هذه المساحة أعلى الواجهة الرئيسية</div></div></div></div>
    <button class="btn a block" style="margin-top:12px" data-act="adpage">ابدأ الآن ${ic('mega')}</button></div>` : ''}
  <div class="cats"><div class="cat ${!cat ? 'on' : ''}" data-act="setcat" data-id="0"><span class="c">${ic('grid')}</span>الكل</div>
    ${S.boot.categories.map((c) => `<div class="cat ${cat === c.id ? 'on' : ''}" data-act="setcat" data-id="${c.id}"><span class="c">${catIcon(c)}</span>${esc(c.name)}</div>`).join('')}</div>
  ${d.deals.length && !cat && !term ? `<div class="h2" id="deals"><span>عروض اليوم <small class="cd" id="cd"></small></span><span class="amber">${ic('flame')}</span></div>
    <div class="cats" style="gap:12px">${d.deals.map((p) => `<div style="min-width:170px;width:170px">${productCard(p)}</div>`).join('')}</div>` : ''}
  ${viewed.length && !cat && !term ? `<div class="h2"><span>شوهدت مؤخراً</span>${ic('clock')}</div><div class="cats" style="gap:12px">${viewed.map((p) => `<div style="min-width:170px;width:170px">${productCard(p)}</div>`).join('')}</div>` : ''}
  <div class="h2"><span>كل المنتجات <small class="sub">(${arDigits(prods.length)})</small></span>${ic('cube')}</div>
  <div class="cats" style="gap:8px;margin-bottom:10px">${Object.entries(SORTS).map(([k, v]) => `<span class="tab ${SORT === k ? 'on' : ''}" data-act="setsort" data-k="${k}">${v[0]}</span>`).join('')}<span class="tab ${FO ? 'on' : ''}" data-act="togf" data-k="foff">${ic('flame')} تخفيضات</span></div>
  ${prods.length ? `<div class="grid2" id="pgrid">${prods.slice(0, 12).map(productCard).join('')}</div><div id="pmore" style="height:1px"></div>` : `<div class="empty">${ic('search')}<br>لا توجد منتجات مطابقة</div>`}
    ${d.stores.length > 1 ? `<div class="sp2"></div><div class="h2"><span>المتاجر</span>${ic('store')}</div>${d.stores.map((s) => `<a class="scard" href="#/store/${s.id}"><div class="logo">${s.logo ? `<img src="${esc(s.logo)}">` : ic('bag')}</div><div class="grow"><b>${esc(s.name)}</b> ${s.pro ? pill('Pro', 'pro') : ''}<div class="sub">${arDigits(s.products_count)} منتج · ${arDigits(s.followers_count)} متابع</div></div>${ic('left')}</a>`).join('')}` : ''}`);
  window._prods = prods; window._lim = 12;
  const mo = $('#pmore');
  if (mo && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      if (!ents[0].isIntersecting) return; const g = $('#pgrid'); if (!g || window._lim >= window._prods.length) return io.disconnect();
      g.insertAdjacentHTML('beforeend', window._prods.slice(window._lim, window._lim + 12).map(productCard).join('')); window._lim += 12;
    }, { rootMargin: '400px' }); io.observe(mo);
  }
  clearInterval(window._cdT);
  const cd = $('#cd');
  if (cd) { const tick = () => { const e = new Date(); e.setHours(24, 0, 0, 0); const sec = Math.max(0, Math.floor((e - Date.now()) / 1000)); const f = (n) => arDigits(String(n).padStart(2, '0')); cd.textContent = `⏱ ينتهي خلال ${f(Math.floor(sec / 3600))}:${f(Math.floor(sec / 60) % 60)}:${f(sec % 60)}`; if (!document.body.contains(cd)) clearInterval(window._cdT); }; tick(); window._cdT = setInterval(tick, 1000); }
  clearInterval(window._adT);
  const tr = $('#adtrack');
  if (tr && ads.length > 1) {
    const dots = $$('.addots i'); let i = 0;
    const slideW = () => tr.clientWidth;
    const upd = () => { const k = Math.round(Math.abs(tr.scrollLeft) / slideW()); dots.forEach((x, n) => x.classList.toggle('on', n === k)); i = k; };
    tr.addEventListener('scroll', upd, { passive: true });
    window._adT = setInterval(() => { if (!document.body.contains(tr)) return clearInterval(window._adT); i = (i + 1) % ads.length; tr.scrollTo({ left: -i * slideW() * (getComputedStyle(tr).direction === 'rtl' ? 1 : -1), behavior: 'smooth' }); }, 4000);
  }
  const qi = $('#q'); const sg = $('#sugg');
  const recents = () => { try { return JSON.parse(localStorage.getItem('rs') || '[]'); } catch { return []; } };
  const showSug = () => {
    if (qi.value.trim()) return sg.classList.add('hide'); const r = recents();
    const names = S.boot.categories.slice(0, 6);
    sg.innerHTML = `${r.length ? `<div class="sh"><b>عمليات بحث سابقة</b><a data-act="clrrs">مسح</a></div>${r.map((x) => `<div class="si" data-act="usesearch" data-t="${esc(x)}">${ic('clock')}<span>${esc(x)}</span></div>`).join('')}` : ''}<div class="sh"><b>تصفح سريع</b></div><div class="sc">${names.map((c) => `<span data-act="setcat" data-id="${c.id}">${esc(c.name)}</span>`).join('')}</div>`;
    sg.classList.remove('hide');
  };
  qi.addEventListener('focus', showSug); qi.addEventListener('input', () => sg.classList.add('hide'));
  qi.addEventListener('change', () => { const v = qi.value.trim(); if (v.length > 1) localStorage.setItem('rs', JSON.stringify([v, ...recents().filter((x) => x !== v)].slice(0, 6))); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) sg && sg.classList.add('hide'); }, { once: true });
  let t; qi.oninput = () => { clearTimeout(t); t = setTimeout(() => { sessionStorage.setItem('q', qi.value.trim()); render().then(() => { const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 350); };
});
H.clrq = () => { sessionStorage.setItem('q', ''); render(); };
H.usesearch = (el) => { sessionStorage.setItem('q', el.dataset.t); render(); };
H.clrrs = () => { localStorage.removeItem('rs'); const sg = $('#sugg'); sg && sg.classList.add('hide'); };
H.openflt = () => {
  let F = {}; try { F = JSON.parse(sessionStorage.getItem('flt') || '{}'); } catch {}
  const m = modal(`<div class="h2"><span>تصفية النتائج</span>${ic('filter')}</div>
    <div class="fld"><label>السعر (ر.ي)</label><div class="row"><input class="inp ltr" id="fmin" inputmode="numeric" placeholder="من" value="${F.min || ''}"><input class="inp ltr" id="fmax" inputmode="numeric" placeholder="إلى" value="${F.max || ''}"></div></div>
    <div class="fld"><label>التقييم</label><div class="cats" style="gap:8px">${[0, 3, 4, 5].map((r) => `<span class="tab fr ${(F.rate || 0) === r ? 'on' : ''}" data-r="${r}">${r ? arDigits(r) + '★ فأكثر' : 'الكل'}</span>`).join('')}</div></div>
    <div class="row"><button class="btn p grow" id="fok">عرض النتائج</button><button class="btn grow" id="fclr">مسح</button></div>`);
  let rate = F.rate || 0; $$('.fr', m).forEach((b) => b.onclick = () => { rate = Number(b.dataset.r); $$('.fr', m).forEach((x) => x.classList.toggle('on', x === b)); });
  $('#fok', m).onclick = () => { const n = (id) => Math.max(0, Number(arDigitsToEn($('#' + id, m).value)) || 0); sessionStorage.setItem('flt', JSON.stringify({ min: n('fmin'), max: n('fmax'), rate, stock: $('#fstk', m).checked })); m.remove(); render(); };
  $('#fclr', m).onclick = () => { sessionStorage.removeItem('flt'); m.remove(); render(); };
};
const arDigitsToEn = (v) => String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
H.scrollDeals = () => { const e = $('#deals'); e ? e.scrollIntoView({ behavior: 'smooth' }) : $('.cats').scrollIntoView({ behavior: 'smooth' }); };
H.setsort = (el) => { sessionStorage.setItem('sort', el.dataset.k); render(); };
H.togf = (el) => { const k = el.dataset.k; sessionStorage.setItem(k, sessionStorage.getItem(k) === '1' ? '0' : '1'); render(); };
H.setcat = (el) => { sessionStorage.setItem('cat', el.dataset.id); render(); };

// ---------- المتجر ----------
route('/store/(\\d+)', async ({ params }) => {
  const d = await api('/stores/' + params[0]); const s = d.store;
  setMain(`<div class="card"><div class="row"><div class="logo" style="width:64px;height:64px">${s.logo ? `<img src="${esc(s.logo)}">` : ic('bag')}</div>
    <div class="grow"><div class="h1" style="margin:0">${esc(s.name)} ${s.pro ? pill('Pro 👑', 'pro') : ''}</div><div class="sub">${esc(s.description || '')}</div></div></div>
    ${s.socials ? `<div class="sub" style="margin-top:10px;white-space:pre-wrap">${esc(s.socials)}</div>` : ''}
    <div class="row between" style="margin-top:12px">
      ${s.is_own_store ? '<span class="sub">متجرك</span>' : `<button class="btn sm ${s.is_following ? 'p' : ''}" data-act="followstore" data-id="${s.id}" data-following="${s.is_following ? '1' : '0'}">${s.is_following ? 'إلغاء المتابعة' : 'متابعة التاجر'}</button>`}
      <span class="sub" data-follow-count="${s.id}">${arDigits(s.followers_count)} متابع</span>
      ${s.phone ? `<a class="btn sm" href="tel:${esc(s.phone)}">${ic('phone')} اتصال</a>` : ''}<button class="btn sm" data-act="chatp" data-uid="${s.user_id}">${ic('chat')} مراسلة</button>
    </div></div>
  <div class="h2"><span>المنتجات (${arDigits(d.products.length)})</span>${ic('cube')}</div>
  ${d.products.length ? `<div class="grid2">${d.products.map((p) => productCard({ ...p, store: { name: s.name, pro: s.pro } })).join('')}</div>` : '<div class="empty">لا توجد منتجات</div>'}`);
});
H.chatstore = async (el) => {
  if (!S.user) return go('/login');
  const d = await api('/stores/' + el.dataset.sid);
  const p = d.products[0]; const pr = p ? await api('/products/' + p.id) : null;
  if (pr && pr.store) go('/chat/' + pr.store.user_id); else toast('تعذّر فتح المحادثة', true);
};
H.followstore = async (el) => {
  if (!S.user) { sessionStorage.setItem('afterLogin', location.hash.slice(1)); return go('/login'); }
  const storeId = Number(el.dataset.id);
  const wasFollowing = el.dataset.following === '1';
  const result = wasFollowing ? await del(`/stores/${storeId}/follow`) : await post(`/stores/${storeId}/follow`);
  document.querySelectorAll(`[data-act="followstore"][data-id="${storeId}"]`).forEach((button) => {
    button.dataset.following = result.is_following ? '1' : '0';
    button.classList.toggle('p', result.is_following);
    button.textContent = result.is_following ? 'إلغاء المتابعة' : 'متابعة التاجر';
  });
  document.querySelectorAll(`[data-follow-count="${storeId}"]`).forEach((count) => { count.textContent = `${arDigits(result.followers_count)} متابع`; });
  toast(result.is_following ? 'أصبحت تتابع هذا التاجر' : 'تم إلغاء المتابعة');
};

// ---------- المنتج ----------
route('/product/(\\d+)', async ({ params }) => {
  const p = await api('/products/' + params[0]); const s = p.store || {};
  const cur = S.boot.currencies; const sar = cur.find((c) => c.code === 'SAR'), usd = cur.find((c) => c.code === 'USD');
  const old = p.discount_pct > 0 ? p.price : 0;
  const fav = S.wish.has(p.id);
  window._pd = { qty: 1, max: p.qty, img: 0, p, color: p.colors.length === 1 ? p.colors[0].name : null };
  setMain(`
  <div class="pd-img" id="pdimg">${p.images.length ? `<div class="gtrack" id="gtrack">${p.images.map((u, i) => `<img src="${esc(u)}" data-act="zoom" data-i="${i}" ${i ? 'loading="lazy"' : ''}>`).join('')}</div>${p.images.length > 1 ? `<span class="gcount" id="gcount">١ / ${arDigits(p.images.length)}</span><div class="gdots" id="gdots">${p.images.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}` : ic('cube')}
    <button class="hrt big ${fav ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="مفضلة">${ic('heart')}</button><button class="hrt big sh" data-act="shareP" data-id="${p.id}" aria-label="مشاركة">${ic('share')}</button></div>
  ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((u, i) => `<img src="${esc(u)}" class="${i === 0 ? 'on' : ''}" data-act="thumb" data-i="${i}">`).join('')}</div>` : ''}
  <div class="h1">${esc(p.name)}</div>
  <div class="row wrap" style="margin-bottom:8px">${p.brand ? pill(p.brand) : ''}</div>
  <div class="row sub" style="margin-bottom:10px"><span class="amber">${ic('star')}</span> <b style="color:var(--tx)">${p.rev_count ? arDigits(p.rating) + ' (' + arDigits(p.rev_count) + ' تقييم)' : 'لا توجد تقييمات'}</b> · ${arDigits(p.sold)} عملية بيع</div>
  <div class="row wrap" style="margin-bottom:6px">
    <span class="pd-price">${esc(p.currency)} ${nf(p.final_price)}</span>
    ${old ? `<span class="pd-old">${esc(p.currency)} ${nf(old)}</span><span class="pill no" style="background:var(--red);color:#fff;border:0">خصم ${arDigits(p.discount_pct)}%</span>` : ''}</div>
  ${p.currency === 'YER' && sar && usd ? `<div class="sub ltr" style="text-align:right">تقريباً: SAR ${nf(p.final_price / sar.rate)} · USD ${nf(p.final_price / usd.rate)}</div>` : ''}
  <div class="green" style="font-weight:800;margin:8px 0">${p.qty > 0 ? `متوفر: ${arDigits(p.qty)}` : 'متوفر'}</div>
  ${p.colors.length ? `<div class="card" style="padding:12px"><div class="row between"><b id="cname">${p.colors.length === 1 ? esc(p.colors[0].name) : 'اختر اللون'}</b><b>${ic('palette')} الألوان المتاحة</b></div><div class="sp"></div><div class="swatches">${p.colors.map((c) => `<div class="sw-c ${p.colors.length === 1 ? 'on' : ''}" data-act="pickcolor" data-n="${esc(c.name)}" title="${esc(c.name)}" style="background:${esc(c.hex)}">${ic('check')}</div>`).join('')}</div></div>` : ''}
  <div class="row between" style="margin:10px 0"><div class="qty"><button data-act="qty" data-d="1">${ic('plus')}</button><b id="pq">١</b><button data-act="qty" data-d="-1">${ic('minus')}</button></div><b>الكمية</b></div>
  <div class="sticky-act"><button class="btn grow" style="background:#25d366;color:#fff;border:0;font-size:16px" data-act="wa">${ic('chat')} اطلب عبر واتساب</button>
    <button class="btn ib" style="width:50px;padding:0" data-act="fav" data-id="${p.id}">${ic('heart')}</button></div>
  ${p.description ? `<div class="card"><div class="h2">الوصف</div><div style="white-space:pre-wrap;color:var(--tx2)">${esc(p.description)}</div></div>` : ''}
  ${p.specs.length ? `<div class="card"><div class="h2">المواصفات</div>${p.specs.map((x) => `<div class="line"><b>${esc(x.v)}</b><span>${esc(x.k)}</span></div>`).join('')}</div>` : ''}
  <div id="pdextra"></div>
  <div class="sub">الدفع والتسليم مباشرة مع التاجر عبر واتساب.</div>
  <div class="sp"></div>
   <div class="card"><div class="row between"><a class="row grow" href="#/store/${s.id}"><div class="logo">${s.logo ? `<img src="${esc(s.logo)}">` : ic('bag')}</div><div><b>${esc(s.name)}</b> ${vBadge(s)} ${s.pro ? pill('Pro', 'pro') : ''}<div class="sub"><span class="amber">★</span> ${s.rating ? arDigits(s.rating) : '—'}</div></div></a>
     <div style="text-align:center"><button class="btn sm ${s.is_following ? 'p' : ''}" data-act="followstore" data-id="${s.id}" data-following="${s.is_following ? '1' : '0'}">${s.is_own_store ? 'متجرك' : s.is_following ? 'إلغاء المتابعة' : 'متابعة التاجر'}</button><div class="sub" data-follow-count="${s.id}">${arDigits(s.followers_count)} متابع</div></div></div>
    <div class="sp"></div><div class="row"><a class="btn grow" data-act="chatp" data-uid="${s.user_id}">${ic('chat')} مراسلة التاجر</a>${s.phone ? `<a class="btn ib" href="tel:${esc(s.phone)}">${ic('phone')}</a>` : ''}${s.whatsapp || s.phone ? `<a class="btn ib" href="https://wa.me/${esc((s.whatsapp || s.phone).replace(/\D/g, ''))}" target="_blank">${ic('chat')}</a>` : ''}</div></div>`);
  const gt = $('#gtrack');
  if (gt && p.images.length > 1) gt.addEventListener('scroll', () => { const k = Math.round(Math.abs(gt.scrollLeft) / gt.clientWidth); $$('#gdots i').forEach((x, n) => x.classList.toggle('on', n === k)); $('#gcount').textContent = arDigits(k + 1) + ' / ' + arDigits(p.images.length); $$('.thumbs img').forEach((x, n) => x.classList.toggle('on', n === k)); }, { passive: true });
  rememberViewed(p.id);
  const [rv, rel] = await Promise.all([api('/products/' + p.id + '/reviews'), api('/products/' + p.id + '/related')]);
  const ex = $('#pdextra'); if (!ex) return;
  ex.innerHTML = `<div class="card"><div class="h2"><span>التقييمات (${arDigits(rv.length)})</span><span class="amber">${ic('star')}</span></div>
    ${rv.length ? rv.map((r) => `<div style="padding:8px 0;border-top:1px solid var(--bd)"><div class="row between"><span class="amber">${stars(r.rating)}</span><b>${esc(r.name)}</b></div>${r.text ? `<div class="sub" style="color:var(--tx2)">${esc(r.text)}</div>` : ''}<div class="sub">${dateAr(r.created_at)}</div></div>`).join('') : '<div class="sub">كن أول من يقيّم هذا المنتج بعد استلامه.</div>'}
    ${S.user ? `<button class="btn block sm" style="margin-top:8px" data-act="rate" data-id="${p.id}">${ic('star')} قيّم المنتج</button>` : ''}</div>
    <button class="btn block" data-act="shareP" data-id="${p.id}" style="margin-bottom:8px">${ic('share')} مشاركة المنتج</button><button class="btn block sm" data-act="reportit" data-t="product" data-id="${p.id}" style="margin-bottom:12px">${ic('alert')} إبلاغ عن المنتج</button>
    ${rel.length ? `<div class="h2"><span>منتجات مشابهة</span>${ic('cube')}</div><div class="cats" style="gap:12px">${rel.map((x) => `<div style="min-width:170px;width:170px">${productCard(x)}</div>`).join('')}</div>` : ''}`;
});
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
function rememberViewed(id) { try { const l = JSON.parse(localStorage.getItem('viewed') || '[]').filter((x) => x !== id); l.unshift(id); localStorage.setItem('viewed', JSON.stringify(l.slice(0, 12))); } catch {} }
H.shareP = async (el) => {
  const url = location.origin + '/#/product/' + el.dataset.id; const t = window._pd ? window._pd.p.name : 'منتج';
  if (navigator.share) { try { await navigator.share({ title: t, text: t + ' على صفقة', url }); return; } catch { return; } }
  copy(url); toast('تم نسخ رابط المنتج');
};
H.rate = (el) => {
  let r = 5; const m = modal(`<div class="h2"><span>قيّم المنتج</span></div><div id="stp" style="font-size:38px;text-align:center;color:var(--amber);letter-spacing:6px;cursor:pointer;direction:ltr"></div><textarea class="inp" id="rtx" rows="3" placeholder="اكتب رأيك (اختياري)" style="margin:10px 0"></textarea><button class="btn p block" id="rok">إرسال التقييم</button>`);
  const draw = () => { $('#stp', m).innerHTML = [1, 2, 3, 4, 5].map((i) => `<span data-i="${i}">${i <= r ? '★' : '☆'}</span>`).join(''); };
  draw(); $('#stp', m).onclick = (e) => { const i = e.target.dataset && e.target.dataset.i; if (i) { r = Number(i); draw(); } };
  $('#rok', m).onclick = async () => { const ok = await guard(() => post(`/products/${el.dataset.id}/review`, { rating: r, text: $('#rtx', m).value })); if (ok) { m.remove(); toast('شكراً لتقييمك'); render(); } };
};
H.thumb = (el) => { const gt = $('#gtrack'); if (gt) gt.scrollTo({ left: (getComputedStyle(gt).direction === 'rtl' ? -1 : 1) * Number(el.dataset.i) * gt.clientWidth, behavior: 'smooth' }); };
H.zoom = (el) => {
  const imgs = window._pd.p.images; let i = Number(el.dataset.i);
  const bg = document.createElement('div'); bg.className = 'lightbox';
  const draw = () => { bg.innerHTML = `<button class="lx" data-x>${ic('x')}</button><img src="${esc(imgs[i])}">${imgs.length > 1 ? `<button class="ln r" data-n="1">${ic('left')}</button><button class="ln l" data-n="-1">${ic('arrow')}</button><span class="lc">${arDigits(i + 1)} / ${arDigits(imgs.length)}</span>` : ''}`; };
  draw(); bg.onclick = (e) => { const n = e.target.closest('[data-n]'); if (n) { e.stopPropagation(); i = (i + Number(n.dataset.n) + imgs.length) % imgs.length; draw(); } else bg.remove(); };
  document.body.appendChild(bg);
};
H.qty = (el) => { const d = window._pd; d.qty = Math.max(1, Math.min(d.max, d.qty + Number(el.dataset.d))); $('#pq').textContent = arDigits(d.qty); };
H.pickcolor = (el) => { window._pd.color = el.dataset.n; $$('.sw-c').forEach((x) => x.classList.toggle('on', x === el)); $('#cname').textContent = el.dataset.n; };
H.addpd = async () => addToCart(window._pd.p.id, window._pd.qty, window._pd.color);
H.buynow = async () => { const d = window._pd; if (d.p.colors.length && !d.color) return toast('اختر اللون أولاً', true); await addToCart(d.p.id, d.qty, d.color); go('/cart'); };
H.fav = async (el) => {
  if (!S.user) return go('/login');
  const id = Number(el.dataset.id);
  if (S.wish.has(id)) { await del('/wishlist/' + id); S.wish.delete(id); el.style.color = ''; } else { await post('/wishlist/' + id); S.wish.add(id); el.style.color = 'var(--red)'; }
};
H.chatp = (el) => { if (!S.user) return go('/login'); go('/chat/' + el.dataset.uid); };
route('/wishlist', async () => {
  if (!S.user) return go('/login');
  const l = await api('/wishlist');
  setMain(`<div class="h2"><span>المفضلة</span>${ic('heart')}</div>${l.length ? `<div class="grid2">${l.map(productCard).join('')}</div>` : `<div class="empty">${ic('heart')}<br>لا توجد منتجات مفضلة</div>`}`);
});

// ---------- السلة ----------
async function cartDetails() {
  const out = []; const keep = [];
  for (const it of S.cart) {
    try {
      const p = await api('/products/' + it.id); if (p.status !== 'active') throw 0;
      if (p.colors.length && !p.colors.find((c) => c.name === it.color)) throw 0;
      keep.push(it); out.push({ ...it, p, i: keep.length - 1 });
    } catch { /* منتج لم يعد متاحاً */ }
  }
  S.cart = keep; saveCart(); return out;
}
const colorTag = (name, p) => { if (!name) return ''; const c = (p.colors || []).find((x) => x.name === name); return `<span class="dotc" style="background:${esc(c ? c.hex : '#999')}"></span> ${esc(name)}`; };
H.cq = async (el) => { const it = S.cart[Number(el.dataset.i)]; const p = await api('/products/' + it.id); it.qty = Math.max(1, Math.min(p.qty, it.qty + Number(el.dataset.d))); saveCart(); render(); };
H.cartsave = async (el) => { if (!S.user) { toast('سجّل الدخول لحفظ المفضلة'); return go('/login'); } const it = S.cart[Number(el.dataset.i)]; if (!S.wish.has(it.id)) { await post('/wishlist/' + it.id); S.wish.add(it.id); } S.cart.splice(Number(el.dataset.i), 1); saveCart(); toast('نُقل إلى المفضلة'); render(); };
H.crm = (el) => { S.cart.splice(Number(el.dataset.i), 1); saveCart(); render(); };
H.tocheckout = (el) => { if (!S.user) { toast('سجّل الدخول لإتمام الطلب'); return go('/login'); } go('/checkout/' + el.dataset.sid); };

// ---------- الدفع (3 خطوات) ----------
const CK = { step: 1, addr: {}, addressId: null, addresses: [], method: null, coupon: null, discount: 0, ref: '' };
function ckTotals() {
  const sub = CK.items.reduce((s, i) => s + i.p.price_yer * i.qty, 0);
  const ship = CK.items.reduce((s, i) => s + i.p.shipping_yer, 0) + (S.boot.settings.delivery_fee || 0);
  const total = sub + ship - CK.discount;
  const reward = CK.useReward ? Math.min(S.user.reward_balance || 0, total) : 0;
  return { sub, ship, total, reward, toPay: total - reward };
}
function ckSteps() {
  const S_ = (n, l) => `<span class="step ${CK.step === n ? 'on' : CK.step > n ? 'done' : ''}" ${CK.step > n ? `data-act="ckgo" data-n="${n}" style="cursor:pointer"` : ''}>${CK.step > n ? ic('check') : ''} ${l} – ${arDigits(n)}</span>`;
  return `<div class="h1">إتمام الطلب</div><div class="sub">متجر: ${esc(CK.store.name)}</div><div class="sp"></div><div class="steps">${S_(1, 'الموقع')}${S_(2, 'الدفع')}${S_(3, 'إتمام الطلب')}</div>`;
}
H.ckgo = (el) => { CK.step = Number(el.dataset.n); drawCheckout(); };
function ckSummary() {
  const t = ckTotals();
  return `<div class="card"><div class="h2"><span>ملخص الطلب</span>${ic('file')}</div>
  ${CK.items.map((i) => `<div class="line"><b>${money(i.p.price_yer * i.qty)}</b><span>${esc(i.p.name)} × ${arDigits(i.qty)} ${i.color ? '· ' + colorTag(i.color, i.p) : ''}</span></div>`).join('')}
  <div class="row" style="margin:8px 0"><button class="btn sm" data-act="applycp">تطبيق</button><input class="inp" id="cp" placeholder="كود الكوبون (اختياري)" value="${esc(CK.coupon || '')}"></div>
  <div class="line"><b>${money(t.sub)}</b><span>المجموع الفرعي</span></div>
  <div class="line"><b>${t.ship ? money(t.ship) : '<span class="green">مجاني 🚚</span>'}</b><span>رسوم التوصيل</span></div>
  ${CK.discount ? `<div class="line"><b class="green">- ${money(CK.discount)}</b><span>الخصم</span></div>` : ''}
  ${t.reward ? `<div class="line"><b class="green">- ${money(t.reward)}</b><span>من رصيد مكافآتك</span></div>` : ''}
  <div class="line t"><b class="pri" style="font-size:24px">${money(t.toPay)}</b><span>${t.reward ? 'المتبقي للدفع' : 'الإجمالي المطلوب تحويله'}</span></div>
  <div class="note g" style="margin:10px 0 0;font-size:12px">${ic('shield')} صفقة آمنة: لا تصل القيمة للتاجر إلا بعد تأكيد استلامك. وتُخصم عمولة المنصة تلقائياً.</div></div>`;
}
H.applycp = async () => {
  const code = val('cp'); if (!code) { CK.coupon = null; CK.discount = 0; return drawCheckout(); }
  const r = await post('/coupon/check', { code, store_id: CK.sid, subtotal: ckTotals().sub });
  CK.coupon = r.code; CK.discount = r.discount; toast('تم تطبيق الكوبون'); drawCheckout();
};
function addrCard() { return `<div class="card"><div class="h2"><span>عنوان التوصيل</span><button class="btn sm" data-act="ckgo" data-n="1">${ic('pencil')} تغيير</button></div><b>${esc(CK.addr.name)}</b> <span class="sub ltr">${esc(CK.addr.phone)}</span><div class="sub">${esc(CK.addr.city)} – ${esc(CK.addr.details)}</div></div>`; }
function drawCheckout() {
  let html = ckSteps();
  if (CK.step === 1) {
    html += `<div class="card"><div class="h2"><span>اختر عنوان التوصيل</span>${ic('pin')}</div>
      ${CK.addresses.length ? CK.addresses.map((a) => `<div class="card" data-act="ckpickaddr" data-id="${a.id}" style="cursor:pointer;margin:8px 0;border-color:${a.id === Number(CK.addressId) ? 'var(--pri)' : 'var(--line)'}">
        <div class="row between"><b>${esc(a.name)}</b><span>${a.id === Number(CK.addressId) ? pill('محدد', 'ok') : ''} ${a.is_default ? pill('افتراضي') : ''}</span></div>
        <div class="sub ltr" style="text-align:right;margin-top:5px">${esc(a.phone)}</div>
        <div class="sub" style="margin-top:4px">${esc(a.city)} · ${esc(a.details)}</div>
      </div>`).join('') : '<div class="empty">لا توجد عناوين محفوظة. أضف عنواناً قبل متابعة الطلب.</div>'}
      <button class="btn block" data-act="addaddressfromcheckout">${ic('plus')} إضافة عنوان جديد</button></div>
      <button class="btn p block" data-act="ck1" ${CK.addressId ? '' : 'disabled'}>استخدام العنوان المحدد والمتابعة ${ic('pin')}</button>`;
    setMain(html);
  } else if (CK.step === 2) {
    const t = ckTotals(); const ms = CK.store.wallet_methods.map(payMeta); const bal = S.user.reward_balance || 0;
    html += addrCard() + ckSummary();
    if (bal > 0) html += `<div class="card row between"><div class="sw ${CK.useReward ? 'on' : ''}" data-act="togreward"></div><div class="grow" style="text-align:right"><b>${ic('gift')} استخدام رصيد المكافآت</b><div class="sub">رصيدك ${money(bal)} — يُخصم من إجمالي الطلب</div></div></div>`;
    if (t.toPay > 0) {
      html += `<div class="card"><div class="h2"><span>من سيدفع؟</span>${ic('users')}</div><div class="row">
        <button class="btn grow ${!CK.payForMe ? 'p' : ''}" data-act="whopay" data-v="0">${ic('user')} أدفع بنفسي</button>
        <button class="btn grow ${CK.payForMe ? 'p' : ''}" data-act="whopay" data-v="1">${ic('gift')} ادفع عني</button></div>
        ${CK.payForMe ? `<div class="note g" style="margin:12px 0 0">سنُنشئ لك رابطاً ترسله لصديقك (واتساب أو غيره)، فيفتحه ويدفع عنك بدون الحاجة لحساب. يبقى طلبك معلّقاً حتى يتم الدفع.</div>` : ''}</div>`;
      if (!CK.payForMe) html += `<div class="card"><div class="h2"><span>طريقة الدفع</span>${ic('wallet')}</div>
        <div class="pay-grid">${ms.map((m) => `<div class="pm ${CK.method === m.id ? 'on' : ''}" data-act="pickpm" data-id="${m.id}">${payLogo(m)}<span class="grow">${esc(m.ar)}</span></div>`).join('')}</div>
        <div class="sub" style="margin-top:10px">تظهر هنا فقط وسائل الدفع التي سجّلها المتجر للاستلام</div></div>`;
    } else html += `<div class="note g">${ic('check')} سيُدفع الطلب بالكامل من رصيد مكافآتك.</div>`;
    html += `<button class="btn p block" data-act="ck2">المتابعة إلى إتمام الدفع ${ic('left')}</button>`;
    setMain(html);
  } else {
    const t = ckTotals(); const m = CK.method ? payMeta(CK.method) : null; const acct = CK.method ? S.boot.central_wallets[CK.method] : null;
    html += addrCard();
    if (t.toPay > 0 && !CK.payForMe) html += `<div class="card"><div class="h2"><span>تفاصيل الحوالة</span>${ic('wallet')}</div>
      <div class="sub" style="margin-bottom:8px">طريقة الدفع: <b style="color:var(--tx)">${esc(m.en)} – ${esc(m.ar)}</b></div>
      ${acct ? `<div class="row between" style="background:var(--bg2);border:1px solid var(--line2);border-radius:14px;padding:12px"><div><div class="sub">رقم خزنة المنصة للتحويل عبر ${esc(m.ar)} – رقم ثابت لا يتغير مع أي طلب</div><b class="ltr" style="font-size:22px">${esc(acct)}</b></div><button class="btn p sm" data-act="cp" data-v="${esc(acct)}">${ic('copy')} نسخ الرقم</button></div>` : `<div class="note">لم تُسجَّل خزنة لهذه الوسيلة بعد. تواصل مع الدعم لمعرفة رقم التحويل.</div>`}
      <div class="sp"></div><div class="note">بعد التحويل أدخل رقم مرجع العملية وأرفق صورة الإيصال. لن يُعتمد الدفع بدونهما. تتحقق إدارة المنصة من وصول المبلغ قبل تجهيز الطلب.</div>
      <div class="fld"><label>رقم مرجع عملية التحويل *</label><input class="inp ltr" id="ref" placeholder="مثال: 0093847-20260214" value="${esc(CK.ref)}"></div>
      <div class="fld"><label>إيصال / صورة التحويل (إلزامي) *</label>${uploader('rcpt', 'اختيار صورة الإيصال', CK.receipt)}</div></div>`;
    else if (CK.payForMe && t.toPay > 0) html += `<div class="card" style="text-align:center"><div class="logo" style="margin:0 auto 10px;width:60px;height:60px">${ic('gift')}</div><b style="font-size:17px">ادفع عني</b><div class="sub">سيصلك رابط تُرسله لصديقك ليدفع ${money(t.toPay)} عنك.</div></div>`;
    html += ckSummary();
    html += `<button class="btn block" data-act="ckgo" data-n="2" style="margin-bottom:10px">${ic('arrowr')} رجوع لاختيار طريقة الدفع</button>
    <button class="btn p block" data-act="ck3">${t.toPay <= 0 ? 'تأكيد الطلب' : CK.payForMe ? 'إنشاء رابط «ادفع عني»' : 'إرسال الطلب'} ${ic('send')}</button>`;
    setMain(html);
  }
  window.scrollTo(0, 0);
}
H.togreward = () => { CK.useReward = !CK.useReward; drawCheckout(); };
H.whopay = (el) => { CK.payForMe = el.dataset.v === '1'; drawCheckout(); };
H.cp = (el) => copy(el.dataset.v);
H.pickpm = (el) => { CK.method = el.dataset.id; $$('.pm').forEach((p) => p.classList.toggle('on', p === el)); };
H.ckpickaddr = (el) => {
  CK.addressId = Number(el.dataset.id);
  CK.addr = CK.addresses.find((a) => a.id === CK.addressId) || {};
  drawCheckout();
};
H.addaddressfromcheckout = () => go('/addresses?return=' + encodeURIComponent('/checkout/' + CK.sid));
H.ck1 = () => {
  if (!CK.addressId || !CK.addresses.some((a) => a.id === Number(CK.addressId))) return toast('اختر عنوان توصيل محفوظاً', true);
  CK.step = 2; drawCheckout();
};
H.ck2 = () => { if (ckTotals().toPay > 0 && !CK.payForMe && !CK.method) return toast('اختر طريقة الدفع', true); CK.step = 3; drawCheckout(); };
H.ck3 = async () => {
  const t = ckTotals(); const needTransfer = t.toPay > 0 && !CK.payForMe;
  if (needTransfer) { CK.ref = val('ref'); CK.receipt = val('rcpt'); if (!CK.ref) return toast('أدخل رقم مرجع العملية', true); if (!CK.receipt) return toast('أرفق صورة الإيصال', true); }
  const o = await post('/orders', { items: CK.items.map((i) => ({ id: i.id, qty: i.qty, color: i.color })), address_id: CK.addressId, pay_method: CK.method, pay_ref: CK.ref, receipt: CK.receipt, coupon: CK.coupon, use_reward: !!CK.useReward, pay_for_me: !!CK.payForMe && t.toPay > 0 });
  S.cart = S.cart.filter((c) => !CK.items.find((x) => x.id === c.id && (x.color || null) === (c.color || null))); saveCart(); CK.sid = null; CK.payForMe = false; CK.useReward = false;
  await refreshMe();
  go('/order/' + o.id);
  if (o.pay_token) { toast('تم إنشاء الطلب — شارك الرابط مع صديقك'); setTimeout(() => sharePayLink(o), 400); } else toast('تم إرسال الطلب بنجاح ✓');
};
const payLink = (tok) => `${location.origin}/#/payfor/${tok}`;
function sharePayLink(o) {
  const link = payLink(o.pay_token); const msg = `مرحباً! أحتاج مساعدتك بدفع طلبي من «صفقة» (${money(o.total - o.reward_used)}). ادفع عني من هذا الرابط:\n${link}`;
  const m = modal(`<div style="text-align:center"><div class="logo" style="margin:0 auto 10px;width:60px;height:60px">${ic('gift')}</div><div class="h1">رابط «ادفع عني»</div><div class="sub">أرسله لصديقك ليدفع عنك. يبقى الطلب معلّقاً حتى يدفع.</div></div><div class="sp"></div>
  <div class="card ltr" style="word-break:break-all;font-size:13px;background:var(--bg2)">${esc(link)}</div>
  <a class="btn g block" style="margin-bottom:8px" target="_blank" href="https://wa.me/?text=${encodeURIComponent(msg)}">${ic('chat')} إرسال عبر واتساب</a>
  <button class="btn block" id="nsh" style="margin-bottom:8px">${ic('share')} مشاركة…</button><button class="btn p block" data-act="cp" data-v="${esc(link)}">${ic('copy')} نسخ الرابط</button>`);
  $('#nsh', m).onclick = () => { if (navigator.share) navigator.share({ title: 'ادفع عني — صفقة', text: msg, url: link }).catch(() => {}); else copy(link); };
}
H.sharepay = async (el) => { const o = await api('/orders/' + el.dataset.id); sharePayLink(o); };
// صفحة الصديق (عامة)
H.pfpm = (el) => {
  const id = el.dataset.id; window._pf.method = id; $$('.pm').forEach((p) => p.classList.toggle('on', p === el));
  const acct = window._pf.d.central[id]; const m = payMeta(id);
  $('#pfacct').innerHTML = acct ? `<div class="row between" style="margin-top:12px;background:var(--bg2);border:1px solid var(--line2);border-radius:14px;padding:12px"><div><div class="sub">حوّل المبلغ إلى رقم خزنة المنصة (${esc(m.ar)})</div><b class="ltr" style="font-size:22px">${esc(acct)}</b></div><button class="btn p sm" data-act="cp" data-v="${esc(acct)}">${ic('copy')}</button></div>` : '<div class="note" style="margin-top:12px">لا يوجد رقم خزنة لهذه الوسيلة، اختر وسيلة أخرى.</div>';
};
H.pfsend = async () => {
  const f = window._pf; if (!f.method) return toast('اختر وسيلة الدفع', true);
  await post('/payfor/' + f.tok, { method: f.method, ref: val('pfr'), receipt: val('pfrc'), name: val('pfn') });
  toast('شكراً! تم إرسال الدفع'); render();
};

let leafletPromise;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((res) => {
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(window.L || null); s.onerror = () => res(null); document.head.appendChild(s);
  });
  return leafletPromise;
}
let _map, _mk, _mapStatus;
async function initMap() {
  const L = await loadLeaflet(); const el = $('#map'); if (!L || !el) { el && (el.innerHTML = '<div class="empty">تعذّر تحميل الخريطة. يمكنك إدخال العنوان يدوياً.</div>'); return; }
  if (_map) { _map.remove(); _map = null; _mk = null; }
  const c = [CK.addr.lat || 14.5427, CK.addr.lng || 44.1910];
  const map = L.map('map').setView(c, CK.addr.lat ? 15 : 11); _map = map;
  let tileLoads = 0;
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19 });
  tiles.on('tileload', () => { tileLoads++; });
  tiles.addTo(map);
  setTimeout(() => {
    if (!el.isConnected || _map !== map || tileLoads) return;
    tiles.remove();
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles © Esri', maxZoom: 19,
    }).addTo(map);
  }, 4500);
  _mk = null;
  const put = (la, ln) => {
    CK.addr.lat = la; CK.addr.lng = ln;
    if (_mk) _mk.setLatLng([la, ln]); else _mk = L.marker([la, ln]).addTo(map);
    if (_mapStatus) _mapStatus.textContent = 'تم تحديد موقع التوصيل على الخريطة';
  };
  if (CK.addr.lat) put(CK.addr.lat, CK.addr.lng);
  _mapStatus = document.createElement('div');
  _mapStatus.className = 'map-status';
  _mapStatus.textContent = CK.addr.lat ? 'موقع التوصيل المحدد' : (CK.addr.city ? `المدينة: ${CK.addr.city}` : 'استخدم زر الموقع أو اضغط على الخريطة');
  el.appendChild(_mapStatus);
  map.on('click', (e) => put(e.latlng.lat, e.latlng.lng)); window._putMk = put;
  requestAnimationFrame(() => map.invalidateSize());
}
H.locme = () => new Promise((res) => {
  if (!navigator.geolocation) { toast('الموقع غير مدعوم في هذا المتصفح', true); return res(); }
  toast('اسمح للمتصفح بالوصول إلى الموقع عند ظهور الطلب');
  navigator.geolocation.getCurrentPosition((p) => {
    const { latitude, longitude } = p.coords;
    window._putMk && window._putMk(latitude, longitude);
    if (_map) _map.setView([latitude, longitude], 16);
    if (_mapStatus) _mapStatus.textContent = 'موقعك الحالي محدد على الخريطة';
    toast('تم تحديد موقعك الحالي');
    res();
  }, (error) => {
    const message = error.code === 1 ? 'اسمح للموقع بالوصول إلى موقعك من إعدادات المتصفح' : error.code === 3 ? 'انتهت مهلة تحديد الموقع. حاول مرة أخرى' : 'تعذّر تحديد الموقع. تأكد من تفعيل GPS';
    toast(message, true); res();
  }, { enableHighAccuracy: true, timeout: 18000, maximumAge: 60000 });
});

// ---------- الطلبات ----------
route('/orders', async () => {
  if (!S.user) return go('/login');
  const os = await api('/orders');
  setMain(`<div class="h2"><span>طلباتي</span>${ic('file')}</div>${os.length ? os.map((o) => {
    const [t, c] = STATUS[o.status]; const [pt, pc] = PAYST[o.pay_status];
    return `<a class="card ocard" href="#/order/${o.id}"><div class="grow"><b class="ltr" style="display:block">${o.code}</b><div class="sub">${esc(o.store_name)} · ${dateAr(o.created_at)}</div>
      <div class="pill-row" style="margin-top:6px">${pill(t, c)}${pill(pt, pc)}</div></div><b class="pri" style="font-size:17px">${money(o.total)}</b></a>`;
  }).join('') : `<div class="empty">${ic('file')}<br>لا توجد طلبات بعد</div>`}`);
});
function timeline(o) {
  const steps = [['pending', 'تم إنشاء الطلب'], ['accepted', 'تم قبول الطلب'], ['preparing', 'قيد التجهيز'], ['shipped', 'تم الشحن'], ['delivered', 'تم التسليم']];
  const idx = steps.findIndex((s) => s[0] === o.status);
  if (o.status === 'canceled') return `<div class="note" style="background:var(--redbg);color:var(--red)">${ic('x')} تم إلغاء هذا الطلب${o.cancel_reason ? `<br><b>السبب:</b> ${esc(o.cancel_reason)}` : ''}</div>`;
  return `<div class="tl">${steps.map((s, i) => `<div class="s ${i < idx || o.status === 'delivered' ? 'done' : i === idx ? 'cur' : ''}"><i>${i < idx || o.status === 'delivered' ? ic('check') : i === idx ? ic('clock') : arDigits(i + 1)}</i>${s[1]}</div>`).join('')}</div>`;
}
route('/order/(\\d+)', async ({ params }) => {
  if (!S.user) return go('/login');
  const o = await api('/orders/' + params[0]); const [t, c] = STATUS[o.status]; const [pt, pc] = PAYST[o.pay_status]; const m = payMeta(o.pay_method);
  const mine = o.customer_id === S.user.id;
  setMain(`<div class="card"><div class="row between"><div><div class="h1 ltr" style="margin:0;font-size:18px;white-space:nowrap">${o.code}</div><div class="sub">${dateAr(o.created_at)} ${timeAr(o.created_at)}</div></div><div class="pill-row">${pill(t, c)}${pill(pt, pc)}</div></div>
  <div class="sp"></div>${timeline(o)}</div>
  <div class="card"><div class="h2"><span>التوصيل إلى</span>${ic('pin')}</div><b>${esc(o.address.name)}</b> <span class="sub ltr">${esc(o.address.phone)}</span>
    <div class="sub">${esc(o.address.city)} – ${esc(o.address.details)}</div></div>
  <div class="card"><div class="h2"><span>الدفع</span>${ic('wallet')}</div>
    ${o.pay_method ? `<div class="line"><b>${o.pay_method === 'reward' ? 'رصيد المكافآت' : esc(m.en) + ' – ' + esc(m.ar)}</b><span>الطريقة</span></div>` : ''}
    ${o.pay_ref && o.pay_ref !== 'REWARD' ? `<div class="line"><b class="ltr">${esc(o.pay_ref)}</b><span>المرجع</span></div>` : ''}
    ${o.reward_used ? `<div class="line"><b class="green">${money(o.reward_used)}</b><span>مدفوع من رصيد المكافآت</span></div>` : ''}
    ${o.payer_name ? `<div class="line"><b>${esc(o.payer_name)}</b><span>دفع عنك</span></div>` : ''}
    ${o.pay_status === 'awaiting' && mine ? `<div class="note g">${ic('gift')} بانتظار أن يدفع صديقك عنك.</div><button class="btn p block" data-act="sharepay" data-id="${o.id}">${ic('share')} مشاركة رابط «ادفع عني»</button>` : ''}
    ${o.receipt ? `<a class="btn block sm" href="${esc(o.receipt)}" target="_blank">${ic('image')} عرض إيصال التحويل</a>` : ''}</div>
  <div class="card"><div class="h2"><span>${esc(o.store_name)}</span>${ic('truck')}</div>
    ${o.items.map((i) => `<div class="row" style="padding:8px 0"><div class="logo" style="width:46px;height:46px">${i.image ? `<img src="${esc(i.image)}">` : ic('cube')}</div><div class="grow"><b>${esc(i.name)}</b><div class="sub">الكمية: ${arDigits(i.qty)} × ${money(i.unit)} ${i.color ? '· <span class="dotc" style="background:' + esc(i.color_hex || '#999') + '"></span> ' + esc(i.color) : ''}</div></div></div>`).join('')}
    <div class="line"><b>${money(o.subtotal)}</b><span>المجموع الفرعي</span></div><div class="line"><b>${money(o.shipping)}</b><span>رسوم التوصيل</span></div>
    ${o.discount ? `<div class="line"><b class="green">- ${money(o.discount)}</b><span>خصم ${esc(o.coupon || '')}</span></div>` : ''}
    <div class="line t"><b class="pri">${money(o.total)}</b><span>الإجمالي</span></div>
    <a class="btn block" href="#/invoice/${o.id}" style="margin-top:10px">${ic('printer')} الفاتورة / تنزيل PDF</a></div>
  ${o.refund ? `<div class="note">طلب استرجاع: ${o.refund.status === 'pending' ? 'قيد المراجعة' : o.refund.status === 'approved' ? 'تمت الموافقة' : 'مرفوض'}</div>` : ''}
  ${mine && o.status === 'delivered' ? `<div class="card"><div class="h2"><span>قيّم مشترياتك</span><span class="amber">${ic('star')}</span></div>${o.items.map((i) => `<div class="row between" style="padding:6px 0"><button class="btn sm" data-act="rate" data-id="${i.id}">${ic('star')} قيّم</button><span>${esc(i.name)}</span></div>`).join('')}</div>` : ''}
  ${mine ? `<div class="card"><div class="h2"><span>إجراءات</span>${ic('sliders')}</div><div class="row wrap">
    ${o.status === 'shipped' ? `<button class="btn p grow" data-act="recv" data-id="${o.id}">${ic('check')} تأكيد الاستلام</button>` : ''}
    ${['delivered', 'canceled'].includes(o.status) ? `<button class="btn p grow" data-act="reorder" data-id="${o.id}">${ic('cart')} اطلب مرة أخرى</button>` : ''}
    ${['pending', 'accepted'].includes(o.status) ? `<button class="btn d grow" data-act="cancelo" data-id="${o.id}">إلغاء الطلب</button>` : ''}
    ${['shipped', 'delivered'].includes(o.status) && !o.refund ? `<button class="btn grow" data-act="refund" data-id="${o.id}">${ic('undo')} طلب استرجاع</button>` : ''}
    <button class="btn grow" data-act="dispute" data-id="${o.id}">${ic('alert')} فتح نزاع</button></div></div>` : ''}`);
});
H.recv = async (el) => { if (await confirmBox('هل استلمت الطلب فعلاً؟ سيُحوَّل المبلغ للتاجر.')) { await post(`/orders/${el.dataset.id}/receive`); toast('تم تأكيد الاستلام'); render(); } };
H.cancelo = async (el) => { const why = await askReason('إلغاء الطلب؟', false, 'يمكنك كتابة سبب الإلغاء ليصل للتاجر (اختياري).'); if (why !== null) { await post(`/orders/${el.dataset.id}/cancel`, { reason: why }); toast('تم الإلغاء'); render(); } };
function askText(title, ph) {
  return new Promise((res) => {
    const m = modal(`<div class="h2"><span>${title}</span></div><textarea class="inp" id="tx" placeholder="${ph}"></textarea><div class="sp"></div><div class="row"><button class="btn p grow" id="ok">إرسال</button><button class="btn grow" id="no">إلغاء</button></div>`, () => res(null));
    $('#ok', m).onclick = () => { const v = $('#tx', m).value.trim(); m.remove(); res(v); }; $('#no', m).onclick = () => { m.remove(); res(null); };
  });
}
H.refund = async (el) => { const r = await askText('طلب استرجاع', 'سبب الاسترجاع'); if (r) { await post(`/orders/${el.dataset.id}/refund`, { reason: r }); toast('أُرسل الطلب للإدارة'); render(); } };
H.dispute = async (el) => { const r = await askText('فتح نزاع', 'اشرح المشكلة'); if (r) { await post(`/orders/${el.dataset.id}/dispute`, { text: r }); toast('تم فتح النزاع'); } };

// ---------- الفاتورة ----------

// ---------- تسجيل الدخول / إنشاء حساب ----------
let pendingRegistration = null;
function safeAuthTarget(path) {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/';
}
function afterAuthentication() {
  const next = safeAuthTarget(sessionStorage.getItem('afterLogin'));
  sessionStorage.removeItem('afterLogin');
  if (S.user?.role === 'admin') return go('/admin');
  go(next);
}
route('/login', async () => {
  if (S.user) return go('/account');
  authView('login');
});
route('/register', async () => {
  if (S.user) return go('/account');
  pendingRegistration = null;
  authView('register');
});
function authView(mode) {
  const reg = mode === 'register';
  setMain(`${reg ? '<div class="h1 pri" style="font-size:28px">إنشاء حساب عميل</div><div class="sub">تحقق من بريدك الإلكتروني قبل تفعيل الحساب</div><div class="sp"></div>' : `<div class="card" style="text-align:center"><div class="logo" style="margin:0 auto 12px;width:64px;height:64px;background:var(--soft);color:var(--pri)">${ic('user')}</div><div class="h1">تسجيل الدخول</div><div class="sub">ادخل بحسابك لمتابعة طلباتك</div></div>`}
  <form data-submit="${reg ? 'doreg' : 'dologin'}" class="card">
  ${reg ? `<div class="fld"><label>الاسم الكامل</label><input class="inp" name="name" required placeholder="مثال: أحمد محمد"></div>` : ''}
   <div class="fld"><label>${reg ? 'البريد الإلكتروني' : 'البريد الإلكتروني أو رقم الجوال'}</label><input class="inp ltr" name="${reg ? 'email' : 'identifier'}" autocomplete="${reg ? 'email' : 'username'}" required ${reg ? 'type="email"' : ''} placeholder="example@email.com"></div>
   ${reg ? `<div class="fld"><label>رقم الجوال</label><input class="inp ltr" name="phone" required autocomplete="tel" inputmode="tel" placeholder="05xxxxxxxx"></div>
  <div class="fld"><label>كود الإحالة (اختياري)</label><input class="inp ltr" name="ref" placeholder="TIC-XXXXXX" value="${esc(sessionStorage.getItem('ref') || '')}"></div>` : ''}
   <div class="fld"><label>كلمة المرور</label><div class="password-field"><input class="inp ltr" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="6"><button class="password-toggle" type="button" data-act="togglepass" aria-label="إظهار كلمة المرور" aria-pressed="false">${ic('eye')}</button></div></div>
   ${!reg ? '<div style="text-align:left;margin:-6px 0 14px"><a class="pri" href="#forgot-password" data-act="forgotpass">نسيت كلمة المرور؟</a></div>' : ''}
  ${reg ? `<label class="row" style="margin-bottom:14px;font-size:13px"><input type="checkbox" name="terms" required> أوافق على <a class="pri" href="#/terms" style="text-decoration:underline">الشروط والأحكام وسياسة الخصوصية</a></label>` : ''}
   <button class="btn p block">${reg ? 'إرسال رمز التحقق' : 'تسجيل الدخول'}</button></form>
  <div class="empty" style="padding:6px">${reg ? 'لديك حساب؟ <a class="pri" href="#/login">سجّل الدخول</a>' : 'ليس لديك حساب؟ <a class="pri" href="#/register">أنشئ حساباً</a>'}</div>`);
}
H.doreg = async (f) => {
  const b = fv(f);
  b.email = String(b.email || '').trim().toLowerCase();
  pendingRegistration = b;
  await post('/auth/register', b);
  registrationCodeView(b.email);
  toast('أرسلنا رمز التحقق إلى بريدك');
};
function registrationCodeView(email) {
  setMain(`<div class="card" style="text-align:center"><div class="logo" style="margin:0 auto 12px;width:56px;height:56px;background:var(--soft);color:var(--pri)">${ic('mail')}</div>
    <div class="h1">تحقق من بريدك الإلكتروني</div><div class="sub">أدخل رمز التحقق المكوّن من 6 أرقام الذي أرسلناه إلى</div><b class="ltr">${esc(email)}</b></div>
    <form data-submit="verifyregister" class="card">
      <div class="fld"><label>رمز التحقق</label><input class="inp ltr" name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456" style="text-align:center;letter-spacing:6px;font-size:22px"></div>
      <button class="btn p block">تأكيد البريد وإنشاء الحساب</button>
    </form>
    <button class="btn block" data-act="resendregister">إعادة إرسال الرمز</button>
    <button class="btn block" data-act="backregister">العودة إلى بيانات التسجيل</button>`);
}
H.verifyregister = async (f) => {
  if (!pendingRegistration) return go('/register');
  const result = await post('/auth/verify-email', { ...pendingRegistration, code: fv(f).code });
  pendingRegistration = null;
  await setSession(result);
  sessionStorage.removeItem('ref');
  toast('تم إنشاء حسابك وتأكيد بريدك الإلكتروني');
  afterAuthentication();
};
H.resendregister = async () => {
  if (!pendingRegistration) return go('/register');
  await post('/auth/register', pendingRegistration);
  toast('تم إرسال رمز تحقق جديد');
};
H.backregister = () => { pendingRegistration = null; go('/register'); };
H.dologin = async (f) => {
  const r = await post('/auth/login', fv(f)); await setSession(r); toast('أهلاً بعودتك');
  afterAuthentication();
};
H.togglepass = (el) => {
  const input = el.parentElement.querySelector('input[type="password"], input[type="text"]');
  if (!input) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  el.innerHTML = ic(show ? 'eyeoff' : 'eye');
  el.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  el.setAttribute('aria-pressed', String(show));
};
H.forgotpass = async () => {
  const current = document.querySelector('form[data-submit="dologin"] [name="identifier"]')?.value.trim() || '';
  const prefill = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(current) ? current : '';
  const m = modal(`<div class="h2"><span>استعادة كلمة المرور</span>${ic('mail')}</div>
    <div class="fld"><label for="fp-email">البريد الإلكتروني المسجل</label><input class="inp ltr" id="fp-email" type="email" autocomplete="email" required value="${esc(prefill)}" placeholder="example@email.com"></div>
    <button class="btn p block" type="button" id="fp-send">إرسال رمز من 6 أرقام</button>
    <div class="sub" id="fp-info" style="margin-top:10px" aria-live="polite"></div>
    <div id="fp-reset-fields" style="display:none;margin-top:12px">
      <div class="fld"><label for="fp-code">رمز التحقق</label><input class="inp ltr" id="fp-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456"></div>
      <div class="fld"><label for="fp-password">كلمة المرور الجديدة</label><div class="password-field"><input class="inp ltr" id="fp-password" type="password" autocomplete="new-password" minlength="6" maxlength="100" placeholder="6 أحرف على الأقل"><button class="password-toggle" type="button" data-act="togglepass" aria-label="إظهار كلمة المرور" aria-pressed="false">${ic('eye')}</button></div></div>
      <button class="btn p block" type="button" id="fp-reset">تغيير كلمة المرور</button>
    </div>`);
  $('#fp-send', m).onclick = () => guard(async () => {
    const email = $('#fp-email', m).value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('أدخل بريداً إلكترونياً صحيحاً', true);
    await post('/auth/forgot-password', { email });
    $('#fp-info', m).textContent = 'إذا كان البريد مسجلاً، فسيصلك الرمز خلال دقائق. تحقق أيضاً من مجلد الرسائل غير المرغوب فيها.';
    $('#fp-reset-fields', m).style.display = 'block';
    $('#fp-code', m).focus();
  });
  $('#fp-reset', m).onclick = () => guard(async () => {
    const email = $('#fp-email', m).value.trim().toLowerCase();
    const code = $('#fp-code', m).value.trim();
    const password = $('#fp-password', m).value;
    await post('/auth/reset-password', { email, code, password });
    m.remove();
    toast('تم تغيير كلمة المرور. سجّل الدخول بكلمتك الجديدة.');
  });
};
route('/terms', async () => setMain(`<div class="h2"><span>الشروط والأحكام وسياسة الخصوصية</span>${ic('shield')}</div><div class="card" style="white-space:pre-wrap;line-height:1.9">${esc(S.boot.settings.terms)}</div>`));

// ---------- الحساب ----------
route('/account', async () => {
  const u = S.user;
  if (!u) {
    return setMain(`<div class="card" style="text-align:center"><div class="logo" style="margin:0 auto 12px;width:64px;height:64px;background:var(--soft);color:var(--pri)">${ic('user')}</div>
    <div class="h1">أهلاً بك في صفقة</div><div class="sub" style="margin-bottom:16px">أنت تتصفح بدون حساب. سجّل الدخول لتحفظ سلتك ومشترياتك وطلباتك وتستلم إشعارات حالة طلبك.</div>
    <a class="btn p block" href="#/login">تسجيل الدخول / إنشاء حساب ${ic('arrow')}</a><div class="sub" style="margin-top:8px">الدخول بالبريد الإلكتروني أو رقم الجوال</div></div>
    <a class="card row between" href="#/terms"><div class="row"><span class="logo" style="width:42px;height:42px">${ic('shield')}</span><div><b>الشروط والأحكام وسياسة الخصوصية</b><div class="sub">الوثيقة الكاملة متاحة للجميع</div></div></div>${ic('left')}</a>`);
  }
  const role = { admin: 'مدير المنصة', vendor: 'تاجر', staff: 'موظف متجر', customer: 'عميل' }[u.role];
  const st = u.store; const dark = document.documentElement.dataset.theme === 'dark';
  const MI = (href, icn, t, sub_, act, extra = '') => `<${act ? 'div data-act="' + act + '"' : 'a href="' + href + '"'} class="mi"><span class="ic" ${extra}>${ic(icn)}</span><div class="tx"><b>${t}</b>${sub_ ? `<small>${sub_}</small>` : ''}</div>${ic('left')}</${act ? 'div' : 'a'}>`;
  setMain(`<div class="profile"><div class="row"><div class="avatar">${esc((u.name || '؟').trim().charAt(0))}</div><div class="grow"><b style="font-size:20px">${esc(u.name)}</b><div class="sub ltr" style="text-align:right">${esc(u.email)}</div>
      <div class="pill-row" style="margin-top:6px">${pill(role)} ${st ? pill(st.status === 'approved' ? 'متجر معتمد' : st.status === 'pending' ? 'قيد المراجعة' : 'غير فعّال') : ''} ${st && st.pro ? pill('Pro 👑') : ''}</div></div></div>
    <div class="code"><span>${esc(u.referral_code)}</span><button class="btn sm" data-act="cp" data-v="${esc(u.referral_code)}">${ic('copy')} نسخ كود الإحالة</button></div></div>
  ${u.reward_balance > 0 ? `<a class="card row between" href="#/referral" style="border-color:var(--softbd);background:var(--soft)"><div class="row"><span class="logo" style="background:var(--pri);color:#fff">${ic('gift')}</span><div><b>رصيد مكافآتك</b><div class="sub">اسحبه أو استخدمه في الشراء</div></div></div><b class="pri" style="font-size:18px">${money(u.reward_balance)}</b></a>` : ''}
  <div class="sec-t">حسابي</div><div class="card" style="padding:4px 14px">
    ${MI('#/account/edit', 'user', 'معلوماتي الشخصية', 'الاسم ورقم الجوال')}
    ${MI('#/addresses', 'pin', 'عناوين التوصيل', 'أضف عناوينك واختر منها عند الطلب')}
    ${MI('#/orders', 'file', 'طلباتي', 'تتبع الطلبات والفواتير')}
    ${u.role !== 'admin' ? MI('#/wishlist', 'heart', 'المفضلة') : ''}
    ${MI('#/messages', 'chat', 'الرسائل', S.unreadMsgs ? arDigits(S.unreadMsgs) + ' غير مقروءة' : '')}
    ${MI('#/notifications', 'bell', 'الإشعارات', S.unread ? arDigits(S.unread) + ' جديدة' : '')}</div>
  ${u.role !== 'customer' ? `<div class="sec-t">التجارة</div><div class="card" style="padding:4px 14px">
    ${u.role === 'vendor' || u.role === 'staff' ? MI('#/vendor', 'grid', 'لوحة التاجر', st ? esc(st.name) + ' · عمولة ' + arDigits(st.pro ? S.boot.settings.pro_commission_pct : S.boot.settings.commission_pct) + '%' : '') : ''}
    ${u.role === 'vendor' ? MI('#/vendor/settings', 'store', 'بيانات المتجر وحسابات الأرباح') + MI('#/vendor?tab=staff', 'user2', 'فريق العمل', 'Pro · إضافة موظفين') : ''}
    ${u.role === 'admin' ? MI('#/admin', 'shield', 'لوحة الإدارة') : ''}
  </div>` : ''}
  <div class="sec-t">برنامج الإحالة</div><div class="card" style="padding:4px 14px">
    ${MI('#/referral', 'gift', 'برنامج الإحالة والمكافآت', 'اربح عند كل ' + arDigits(S.boot.settings.referral_target) + ' مشترين', '', 'style="background:var(--vbg);color:var(--vfg)"')}</div>
  <div class="sec-t">التفضيلات</div><div class="card" style="padding:4px 14px">
    <div class="mi" data-act="theme"><span class="ic">${ic(dark ? 'moon' : 'sun')}</span><div class="tx"><b>المظهر</b><small>${dark ? 'داكن' : 'فاتح'} — اضغط للتبديل بين الأبيض والأسود</small></div><div class="sw ${dark ? 'on' : ''}" id="themeSw"></div></div>
    ${MI('', 'bell', 'إشعارات الجهاز', 'تفعيل تنبيهات الطلبات مع شعار التطبيق', 'enablePush')}
    ${MI('#/terms', 'shield', 'الشروط والأحكام وسياسة الخصوصية')}</div>
  <div class="sec-t">الأمان</div><div class="card" style="padding:4px 14px">
    ${MI('', 'lock', 'تغيير كلمة المرور', '', 'chpw')}${MI('', 'logout', 'تسجيل الخروج', '', 'logout')}
    ${u.role !== 'admin' ? MI('', 'trash', 'حذف الحساب', 'إجراء لا يمكن التراجع عنه', 'delacc', 'style="background:var(--redbg);color:var(--red)"') : ''}</div>`);
});
route('/account/edit', async () => {
  if (!S.user) return go('/login'); const u = S.user;
  setMain(`<div class="h2"><span>معلوماتي الشخصية</span>${ic('user')}</div><form data-submit="saveme" class="card">
    <div class="fld"><label>الاسم الكامل</label><input class="inp" name="name" value="${esc(u.name)}"></div>
    <div class="fld"><label>رقم الجوال</label><input class="inp ltr" name="phone" value="${esc(u.phone || '')}"></div>
    <button class="btn p block">حفظ البيانات ${ic('shield')}</button></form><a class="btn block" href="#/account">${ic('arrowr')} رجوع</a>`);
});
H.saveme = async (f) => { await put('/me', fv(f)); await refreshMe(); toast('تم الحفظ'); go('/account'); };
H.logout = () => logout();
let addressBook = [];
let addressReturnPath = '';
function drawAddressBook() {
  setMain(`<div class="row between"><div><div class="h1">عناوين التوصيل</div><div class="sub">احفظ عناوينك واختر العنوان المناسب عند الطلب</div></div><button class="btn p sm" data-act="addaddress">${ic('plus')} إضافة عنوان</button></div>
    ${addressBook.length ? addressBook.map((a) => `<div class="card">
      <div class="row between"><b>${esc(a.name)}</b>${a.is_default ? pill('العنوان الافتراضي', 'ok') : ''}</div>
      <div class="sub ltr" style="text-align:right;margin-top:5px">${esc(a.phone)}</div>
      <div class="sub" style="margin-top:4px">${esc(a.city)} · ${esc(a.details)}</div>
      <div class="row" style="margin-top:12px">
        <button class="btn sm" data-act="editaddress" data-id="${a.id}">${ic('pencil')} تعديل</button>
        ${!a.is_default ? `<button class="btn sm" data-act="defaultaddress" data-id="${a.id}">جعله افتراضياً</button>` : ''}
        <button class="btn sm d" data-act="deleteaddress" data-id="${a.id}">${ic('trash')} حذف</button>
      </div></div>`).join('') : `<div class="card empty">${ic('pin')}<br>لا توجد عناوين محفوظة بعد. أضف عنواناً للمتابعة عند إتمام الطلب.</div>`}
    <a class="btn block" href="#/account">${ic('arrowr')} رجوع إلى حسابي</a>`);
}
function openAddressEditor(address = null) {
  const a = address || {};
  const isDefault = address ? !!address.is_default : !addressBook.some((entry) => entry.is_default);
  CK.addr = { ...a, lat: a.lat ?? null, lng: a.lng ?? null };
  const m = modal(`<div class="h2"><span>${address ? 'تعديل عنوان' : 'إضافة عنوان'}</span>${ic('pin')}</div>
    <form data-submit="saveaddress" data-address-id="${address ? a.id : ''}">
      <div class="fld"><label>الاسم الكامل</label><input class="inp" name="name" required maxlength="80" autocomplete="name" value="${esc(a.name || S.user.name || '')}"></div>
      <div class="fld"><label>رقم الجوال</label><input class="inp ltr" name="phone" required maxlength="20" inputmode="tel" autocomplete="tel" value="${esc(a.phone || S.user.phone || '')}"></div>
      <div class="fld"><label>المدينة / المحافظة</label><input class="inp" name="city" required maxlength="60" value="${esc(a.city || '')}" placeholder="مثال: صنعاء"></div>
      <div class="fld"><label>العنوان التفصيلي</label><input class="inp" name="details" required maxlength="250" value="${esc(a.details || '')}" placeholder="الحي - الشارع - أقرب معلم"></div>
      <div id="map"></div><button type="button" class="btn block" data-act="locme">${ic('pin')} تحديد موقعي الحالي</button>
      <label class="row" style="margin:10px 0 14px"><input type="checkbox" name="make_default" value="1" ${isDefault ? 'checked' : ''}> جعله عنواني الافتراضي</label>
      <button class="btn p block">حفظ العنوان</button>
      <button type="button" class="btn block" id="address-cancel">إلغاء</button>
    </form>`);
  $('#address-cancel', m).onclick = () => m.close();
  initMap();
}
H.addaddress = () => openAddressEditor();
H.editaddress = (el) => openAddressEditor(addressBook.find((a) => a.id === Number(el.dataset.id)));
H.saveaddress = async (f) => {
  const b = fv(f);
  b.make_default = !!b.make_default;
  b.lat = CK.addr.lat ?? null;
  b.lng = CK.addr.lng ?? null;
  const id = Number(f.dataset.addressId);
  if (id) await put('/addresses/' + id, b);
  else await post('/addresses', b);
  f.closest('.modal-bg')?.remove();
  toast('تم حفظ العنوان');
  if (addressReturnPath) {
    const next = addressReturnPath;
    addressReturnPath = '';
    return go(next);
  }
  addressBook = await api('/addresses');
  drawAddressBook();
};
H.defaultaddress = async (el) => {
  await put('/addresses/' + Number(el.dataset.id), { make_default: true });
  addressBook = await api('/addresses');
  drawAddressBook();
  toast('تم تحديث العنوان الافتراضي');
};
H.deleteaddress = async (el) => {
  if (!await confirmBox('هل تريد حذف هذا العنوان؟')) return;
  await del('/addresses/' + Number(el.dataset.id));
  addressBook = await api('/addresses');
  drawAddressBook();
  toast('تم حذف العنوان');
};
H.chpw = () => {
  const m = modal(`<div class="h2"><span>تغيير كلمة المرور</span></div><div class="fld"><input class="inp ltr" id="op" type="password" placeholder="كلمة المرور الحالية"></div><div class="fld"><input class="inp ltr" id="np" type="password" placeholder="الجديدة (6 أحرف على الأقل)"></div><button class="btn p block" id="ok">حفظ</button>`);
  $('#ok', m).onclick = () => guard(async () => { await post('/me/password', { old: val('op'), new: val('np') }); m.remove(); toast('تم التغيير'); });
};
H.delacc = () => {
  const m = modal(`<div class="h2"><span class="red">حذف الحساب</span></div><div class="note">سيتم إيقاف حسابك نهائياً. أدخل كلمة المرور للتأكيد.</div><div class="fld"><input class="inp ltr" id="dp" type="password" placeholder="كلمة المرور"></div><button class="btn d block" id="ok">حذف حسابي</button>`);
  $('#ok', m).onclick = () => guard(async () => { await post('/me/delete', { password: val('dp') }); m.remove(); logout(); });
};

// ---------- الإحالة ----------
function walletPicker(id = 'wm') { return `<select class="inp" id="${id}">${S.boot.pay_methods.map((m) => `<option value="${m.id}">${esc(m.en)} – ${esc(m.ar)}</option>`).join('')}</select>`; }
H.rwd = async () => {
  const r = await api('/referral');
  const m = modal(`<div class="h2"><span>سحب المكافآت</span></div><div class="fld"><label>المبلغ (متاح ${money(r.balance)})</label><input class="inp" id="am" type="number" value="${r.balance}"></div><div class="fld"><label>المحفظة</label>${walletPicker()}</div><div class="fld"><label>رقم الحساب</label><input class="inp ltr" id="ac"></div><button class="btn p block" id="ok">إرسال الطلب</button>`);
  $('#ok', m).onclick = () => guard(async () => { await post('/referral/withdraw', { amount: Number(val('am')), method: val('wm'), account: val('ac') }); m.remove(); toast('أُرسل طلب السحب'); render(); });
};

// ---------- الرسائل والإشعارات ----------
route('/messages', async () => {
  if (!S.user) return go('/login');
  const l = await api('/messages');
  setMain(`<div class="h2"><span>الرسائل</span>${ic('chat')}</div>${l.length ? l.map((c) => `<a class="card row between" href="#/chat/${c.user_id}"><div class="grow"><b>${esc(c.name)}</b><div class="sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.last)}</div></div>${c.unread ? pill(arDigits(c.unread), 'wait') : ''}</a>`).join('') : `<div class="empty">${ic('chat')}<br>لا توجد محادثات. يمكنك مراسلة التاجر من صفحة المنتج.</div>`}`);
});
route('/chat/(\\d+)', async ({ params }) => {
  if (!S.user) return go('/login');
  const d = await api('/messages/' + params[0]); await refreshMe(); shell('/messages');
  setMain(`<div class="h2"><span>${esc(d.with.name)}</span>${ic('chat')}</div><div class="chat" id="chat">${d.messages.map((m) => `<div class="bubble ${m.from_id === S.user.id ? 'me' : 'th'}">${esc(m.text)}</div>`).join('') || '<div class="empty">ابدأ المحادثة</div>'}</div>
  <form data-submit="sendmsg" data-to="${d.with.id}" class="row" style="position:sticky;bottom:80px;background:var(--bg);padding:8px 0"><input class="inp" name="text" placeholder="اكتب رسالتك..." required autocomplete="off"><button class="btn p ib" style="width:50px;padding:0">${ic('send')}</button></form>`);
  window.scrollTo(0, document.body.scrollHeight);
});
H.sendmsg = async (f) => { const t = fv(f).text; await post('/messages', { to: Number(f.dataset.to), text: t }); render(); };
route('/notifications', async () => {
  if (!S.user) return go('/login');
  const l = await api('/notifications'); await post('/notifications/read'); S.unread = 0; shell('/notifications');
  const tg = (n) => (n.url ? `a href="#${n.url}"` : 'div'), tc = (n) => (n.url ? 'a' : 'div');
  setMain(`<div class="h2"><span>الإشعارات</span>${ic('bell')}</div>${l.length ? l.map((n) => `<${tg(n)} class="card row" style="align-items:flex-start;color:inherit;${n.read ? '' : 'border-color:var(--pri)'}"><img class="nlogo" src="/icon-192.png" alt=""><div class="grow"><b>${esc(n.title)}</b><div class="sub" style="color:var(--tx2);white-space:pre-line">${esc(n.body)}</div><div class="sub" style="margin-top:4px">${dateAr(n.created_at)} ${timeAr(n.created_at)}</div></div></${tc(n)}>`).join('') : `<div class="empty">${ic('bell')}<br>لا توجد إشعارات</div>`}`);
});

// ---------- المساعد «صفقة» ----------
let assistantHistory = [];
H.assistant = () => {
  const m = modal(`<div class="h2"><span>صفقة — مساعدك الذكي</span><span class="pri">${ic('sparkles')}</span></div><div id="ac" style="max-height:48vh;overflow:auto;margin-bottom:10px"><div class="bubble th">مرحباً! أستطيع الإجابة عن أسئلتك العامة ومساعدتك في التسوق واستخدام المنصة.</div>${assistantHistory.map((x) => `<div class="bubble ${x.role === 'user' ? 'me' : 'th'}">${esc(x.content)}</div>`).join('')}</div>
   <div class="sub" style="margin:0 0 8px">يعمل مساعد صفقة بواسطة Gemini. لا ترسل كلمات مرور أو بيانات دفع.</div>
  <form class="row" id="af"><input class="inp" id="aq" placeholder="اسألني أي سؤال..." autocomplete="off"><button class="btn p ib" style="width:50px;padding:0" aria-label="إرسال">${ic('send')}</button></form>`);
  const box = $('#ac', m); box.scrollTop = box.scrollHeight;
  $('#af', m).onsubmit = async (e) => {
    e.preventDefault(); const input = $('#aq', m); const t = input.value.trim(); if (!t || input.disabled) return; input.value = '';
    box.insertAdjacentHTML('beforeend', `<div class="bubble me">${esc(t)}</div><div class="bubble th" data-thinking>يفكر…</div>`);
    const thinking = $('[data-thinking]', box); const button = $('#af button', m); input.disabled = true; button.disabled = true;
    try {
      const r = await post('/assistant', { q: t, history: assistantHistory });
      const answer = r.answer || 'لم أتمكن من إعداد إجابة الآن.';
      assistantHistory = [...assistantHistory, { role: 'user', content: t }, { role: 'assistant', content: answer }].slice(-8);
      thinking.textContent = answer;
    } catch (error) {
      thinking.textContent = error.message || 'تعذر الحصول على إجابة الآن. حاول مرة أخرى.';
    } finally {
      delete thinking.dataset.thinking; input.disabled = false; button.disabled = false; input.focus(); box.scrollTop = box.scrollHeight;
    }
  };
};


// ---------- فاتورة PDF (تُرسم على Canvas ثم تُحزَّم في ملف PDF بدون أي مكتبة) ----------
function invoiceCanvas(o, m) {
  const W = 1240, Hh = 1754, M = 80;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d'); g.direction = 'rtl'; g.textBaseline = 'alphabetic';
  const F = (px, w = 400) => { g.font = `${w} ${px}px "IBM Plex Sans Arabic", Tahoma, Arial, sans-serif`; };
  const T = (t, x, y, { size = 26, w = 400, color = '#111', align = 'right' } = {}) => { F(size, w); g.fillStyle = color; g.textAlign = align; g.fillText(String(t), x, y); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#0f2428'; g.fillRect(0, 0, W, 190);
  T('صفقة', W - M, 100, { size: 64, w: 800, color: '#25d6bf' });
  T('فاتورة ضريبية مبسّطة', W - M, 150, { size: 28, color: '#9db6bb' });
  T(o.code, M, 100, { size: 40, w: 700, color: '#fff', align: 'left' });
  T(dateAr(o.created_at) + ' ' + timeAr(o.created_at), M, 150, { size: 26, color: '#9db6bb', align: 'left' });
  let y = 270;
  const box = (x, title, lines) => { T(title, x, y, { size: 30, w: 700 }); lines.filter(Boolean).forEach((l, i) => T(l, x, y + 44 + i * 40, { size: 26, color: '#444' })); };
  box(W - M, 'العميل', [o.address.name, o.address.phone, `${o.address.city || ''} – ${o.address.details || ''}`]);
  box(W / 2 - 20, 'البائع', [o.store_name, o.store_phone]);
  y = 470;
  g.fillStyle = '#eef2f3'; g.fillRect(M, y, W - 2 * M, 60);
  const cols = { n: W - M - 20, name: W - M - 90, qty: 560, price: 410, tot: M + 160 };
  [['#', cols.n], ['المنتج', cols.name], ['الكمية', cols.qty, 'center'], ['السعر', cols.price, 'center'], ['الإجمالي', cols.tot, 'center']].forEach(([t, x, al]) => T(t, x, y + 41, { size: 26, w: 700, align: al || 'right' }));
  y += 60;
  o.items.forEach((i, n) => {
    const nm = (i.name + (i.color ? ' – ' + i.color : '')).slice(0, 38);
    T(arDigits(n + 1), cols.n, y + 48, { size: 26 }); T(nm, cols.name, y + 48, { size: 26 });
    T(arDigits(i.qty), cols.qty, y + 48, { size: 26, align: 'center' }); T(money(i.unit), cols.price, y + 48, { size: 24, align: 'center' }); T(money(i.unit * i.qty), cols.tot, y + 48, { size: 24, w: 700, align: 'center' });
    g.fillStyle = '#e3e8ea'; g.fillRect(M, y + 70, W - 2 * M, 2); y += 72;
  });
  y += 30;
  const line = (l, v, bold) => { T(l, W - M, y, { size: bold ? 34 : 27, w: bold ? 800 : 400 }); T(v, M, y, { size: bold ? 34 : 27, w: bold ? 800 : 600, align: 'left' }); y += bold ? 60 : 46; };
  line('المجموع الفرعي', money(o.subtotal)); line('التوصيل', money(o.shipping));
  if (o.discount) line('خصم ' + (o.coupon || ''), '- ' + money(o.discount));
  if (o.reward_used) line('رصيد المكافآت', '- ' + money(o.reward_used));
  g.fillStyle = '#111'; g.fillRect(M, y - 20, W - 2 * M, 3); y += 25; line('الإجمالي', money(o.total), true);
  y += 25;
  T(`طريقة الدفع: ${m.ar || ''}${o.pay_ref && o.pay_ref !== 'REWARD' ? ' · مرجع: ' + o.pay_ref : ''}`, W - M, y, { size: 25, color: '#555' }); y += 42;
  T(`حالة الدفع: ${PAYST[o.pay_status][0]} · حالة الطلب: ${STATUS[o.status][0]}`, W - M, y, { size: 25, color: '#555' });
  T('شكراً لتسوقكم عبر صفقة', W / 2, Hh - 70, { size: 28, color: '#888', align: 'center' });
  return c;
}
function makePdf(canvas) {
  const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), (ch) => ch.charCodeAt(0));
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = (b) => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n${body}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  offs[4] = len; push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push('\nendstream\nendobj\n');
  const cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
  obj(5, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  const xr = len; let x = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
H.invpdf = async (el) => {
  const o = await api('/orders/' + el.dataset.id); const m = o.pay_method === 'reward' ? { ar: 'رصيد المكافآت' } : payMeta(o.pay_method);
  try { await Promise.race([document.fonts.load('700 26px "IBM Plex Sans Arabic"'), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  const blob = makePdf(invoiceCanvas(o, m)), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `فاتورة-${o.code}.pdf`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('تم تنزيل الفاتورة PDF');
};

H.reorder = async (el) => { const o = await api('/orders/' + el.dataset.id); for (const i of o.items) { try { await addToCart(i.id, i.qty, i.color || null); } catch {} } go('/cart'); };


// ---------- صفحة الفئات ----------
route('/categories', async () => {
  const d = await api('/home'); const cnt = {}; d.products.forEach((p) => { if (p.category_id) cnt[p.category_id] = (cnt[p.category_id] || 0) + 1; });
  setMain(`<div class="h2"><span>الفئات</span>${ic('grid')}</div>
  <div class="catgrid">${S.boot.categories.map((c) => `<a class="ctile" data-act="opencat" data-id="${c.id}"><span class="c">${catIcon(c)}</span><b>${esc(c.name)}</b><small>${arDigits(cnt[c.id] || 0)} منتج</small></a>`).join('')}</div>
  <div class="sp2"></div><div class="h2"><span>المتاجر</span>${ic('store')}</div>${d.stores.map((s) => `<a class="scard" href="#/store/${s.id}"><div class="logo">${s.logo ? `<img src="${esc(s.logo)}">` : ic('bag')}</div><div class="grow"><b>${esc(s.name)}</b></div>${ic('left')}</a>`).join('')}`);
});
H.opencat = (el) => { sessionStorage.setItem('cat', el.dataset.id); sessionStorage.setItem('q', ''); go('/'); };
