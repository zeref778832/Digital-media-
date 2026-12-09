'use strict';
// ====== صفقة — تعديلات الواجهة (تُحمَّل بعد customer/vendor/admin) ======
const wroute = (re, fn) => routes.unshift([new RegExp('^' + re + '$'), fn]);
const needLogin = () => { sessionStorage.setItem('afterLogin', location.hash.slice(1) || '/'); toast('سجّل الدخول أولاً'); go('/login'); };
const starBar = (n) => { const r = Math.round(n || 0); return '★'.repeat(r) + '☆'.repeat(5 - r); };
const vBadge = (s) => (s && s.verified ? `<span class="pri" title="متجر موثّق" style="font-size:15px">${ic('verified')}</span>` : '');
const shareUrl = (kind, id, handle) => `${location.origin}/${kind}/${handle || id}`;
const avatarBox = (name, url, size = 64) => `<div class="avatar" style="width:${size}px;height:${size}px;${url ? 'padding:0;overflow:hidden' : ''}">${url ? `<img src="${esc(url)}" style="width:100%;height:100%;object-fit:cover">` : esc((name || '؟').trim().charAt(0))}</div>`;

// ---------- إزالة مسارات الدفع الداخلي القديمة ----------
H.addcart = (el, e) => { e.stopPropagation(); go('/product/' + el.dataset.id); };

// ---------- بطاقة المنتج (بدون سلة) ----------
productCard = function (p) {
  return `<div class="pc" data-act="openp" data-id="${p.id}">
    <div class="im">${p.images[0] ? `<img src="${esc(p.images[0])}" loading="lazy">` : ic('cube')}
      ${p.store && p.store.pro ? `<span class="tag-pro">👑 برو</span>` : ''}
      ${p.discount_pct > 0 ? `<span class="tag-off">خصم ${arDigits(p.discount_pct)}%</span>` : ''}
      ${p.sold >= 5 ? `<span class="tag-hot">الأكثر طلباً ${ic('flame')}</span>` : ''}
      <button class="hrt ${S.wish.has(p.id) ? 'on' : ''}" data-act="cardfav" data-id="${p.id}" aria-label="مفضلة">${ic('heart')}</button></div>
    <div class="b"><div class="nm">${esc(p.name)}</div>
      <div class="st">${esc(p.store ? p.store.name : '')} ${p.store && p.store.verified ? ic('verified') : ic('store')}</div>
      ${p.rev_count ? `<div class="st"><span class="amber">${ic('star')}</span> <b>${arDigits(p.rating)}</b> (${arDigits(p.rev_count)})</div>` : ''}
      <div class="pr"><span class="add" style="background:#25d366;color:#fff;border-color:#25d366">${ic('chat')}</span>
        <div style="text-align:left">${p.discount_pct > 0 ? `<span class="old">${money(Math.round(p.price * (S.boot.currencies.find((c) => c.code === p.currency) || { rate: 1 }).rate))}</span>` : ''}<span class="price">${money(p.price_yer)}</span></div></div></div></div>`;
};

// ---------- الطلب عبر واتساب ----------
H.wa = async () => {
  if (!S.user) return needLogin();
  const d = window._pd; if (!d) return;
  if (d.p.colors.length && !d.color) return toast('اختر الخيار المطلوب أولاً', true);
  if (S.user.store && d.p.store_id === S.user.store.id) return toast('هذا منتج متجرك', true);
  const m = modal(`<div class="h2"><span>تأكيد الطلب</span>${ic('chat')}</div>
    <div class="card" style="padding:12px"><b>${esc(d.p.name)}</b>${d.color ? ` <span class="sub">(${esc(d.color)})</span>` : ''}<div class="sub">الكمية: ${arDigits(d.qty)} × ${money(d.p.price_yer)}</div>
    <div class="line t"><b class="pri">${money(d.p.price_yer * d.qty)}</b><span>الإجمالي التقريبي</span></div></div>
    <div class="fld"><label>اسمك</label><input class="inp" id="wa-name" value="${esc(S.user.name)}"></div>
    <div class="fld"><label>رقم التواصل</label><input class="inp ltr" id="wa-phone" inputmode="tel" value="${esc(S.user.phone || '')}"></div>
    <div class="fld"><label>كود خصم (اختياري)</label><input class="inp ltr" id="wa-cp"></div>
    <div class="fld"><label>ملاحظات للتاجر (اختياري)</label><textarea class="inp" id="wa-note" rows="2" maxlength="300" placeholder="مثال: معرّف اللاعب أو تفاصيل الطلب"></textarea></div>
    <button class="btn block" id="wa-go" style="background:#25d366;color:#fff;border:0">${ic('chat')} أرسل الطلب عبر واتساب</button>
    <div class="note" style="margin-top:8px">🛡️ نصيحة أمان: لا تدفع مقدماً لمن لا تعرف، وتأكد من تقييم المتجر وعلامة التوثيق قبل التحويل.</div><div class="sub" style="margin-top:8px;text-align:center">سيُسجَّل طلبك برقم، ثم يفتح واتساب برسالة جاهزة للتاجر. الدفع والتسليم يتمّان مباشرة معه.</div>`);
  $('#wa-go', m).onclick = () => guard(async () => {
    const btn = $('#wa-go', m); btn.disabled = true;
    try {
      const r = await post('/orders/whatsapp', { items: [{ id: d.p.id, qty: d.qty, color: d.color }], name: $('#wa-name', m).value, phone: $('#wa-phone', m).value, note: $('#wa-note', m).value, coupon: $('#wa-cp', m).value, base: location.origin });
      m.remove(); toast('تم تسجيل الطلب ' + r.order.code);
      window.location.href = r.wa_url;
    } finally { btn.disabled = false; }
  });
};
const askTxt = (title, hint, initial = '', ok = 'إرسال') => new Promise((res) => {
  let done = false;
  const m = modal(`<div class="h2"><span>${esc(title)}</span></div>${hint ? `<div class="sub" style="margin-bottom:8px">${esc(hint)}</div>` : ''}<textarea class="inp" id="atx" rows="3" maxlength="300" style="margin-bottom:10px">${esc(initial)}</textarea><div class="row"><button class="btn p grow" id="aty">${ok}</button><button class="btn grow" id="atn">إلغاء</button></div>`, () => { if (!done) { done = true; res(null); } });
  $('#aty', m).onclick = () => { const v = $('#atx', m).value.trim(); done = true; m.remove(); res(v); };
  $('#atn', m).onclick = () => m.remove();
});
H.reportit = async (el) => {
  if (!S.user) return needLogin();
  const why = await askTxt('الإبلاغ عن ' + (el.dataset.t === 'product' ? 'المنتج' : 'المتجر'), 'اكتب سبب البلاغ (احتيال، محتوى مخالف…)', '', 'إرسال البلاغ');
  if (why) { await post('/report', { target: el.dataset.t, id: Number(el.dataset.id), reason: why }); toast('وصلنا بلاغك وسنراجعه'); }
};
H.sharestore = async (el) => {
  const url = shareUrl('s', el.dataset.id, el.dataset.h);
  if (navigator.share) { try { await navigator.share({ title: el.dataset.n, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copy(url); toast('تم نسخ رابط المتجر — الصقه في انستجرام أو أي مكان');
};
H.cplink = (el) => { copy(shareUrl('s', el.dataset.id, el.dataset.h)); toast('تم نسخ رابط متجرك'); };

// ---------- صفحة المتجر ----------
wroute('/store/(\\d+)', async ({ params }) => {
  const id = params[0];
  const [d, rv] = await Promise.all([api('/stores/' + id), api(`/stores/${id}/reviews`)]);
  const s = d.store; const own = s.is_own_store;
  const waNum = String(s.whatsapp || '').replace(/\D/g, '');
  setMain(`<div class="card" style="padding:0;overflow:hidden">
    <div style="height:110px;position:relative;background:${s.cover ? `url('${esc(s.cover)}') center/cover` : 'linear-gradient(135deg,var(--h1),var(--h3))'}">
</div>
    <div style="padding:0 16px 16px"><div class="logo" style="position:relative;z-index:2;width:68px;height:68px;margin-top:-34px;border:3px solid var(--card);border-radius:18px;background:var(--card)">${s.logo ? `<img src="${esc(s.logo)}">` : ic('store')}</div>
      <div class="row" style="align-items:center;gap:10px;margin-top:8px"><div class="grow"><div class="h1" style="margin:0 0 4px;font-size:20px">${esc(s.name)} ${vBadge(s)}</div>
      ${s.handle ? `<div class="sub ltr" style="text-align:right;color:var(--pri);font-weight:700">@${esc(s.handle)}</div>` : ''}<div class="pill-row">${s.pro ? pill('Pro', 'pro') : ''}${s.city ? pill('📍 ' + s.city) : ''}</div></div>
      ${own ? '' : `<button class="wfollow2 ${s.is_following ? 'on' : ''}" style="margin-top:0" data-act="followstore" data-id="${s.id}" data-following="${s.is_following ? '1' : '0'}">${s.is_following ? '✓ متابَع' : '+ متابعة'}</button>`}</div>
      ${s.description ? `<div class="sub" style="margin-top:10px;white-space:pre-wrap;color:var(--tx2)">${esc(s.description)}</div>` : ''}
      ${s.socials ? `<div class="sub" style="margin-top:8px;white-space:pre-wrap">${esc(s.socials)}</div>` : ''}
      <div class="row between" style="margin:12px 0;text-align:center">
        <div class="grow"><b>${rv.count ? arDigits(rv.avg) : '—'}</b><div class="sub amber">${rv.count ? starBar(rv.avg) : 'لا تقييمات'}</div></div>
        <div class="grow"><b data-follow-count="${s.id}">${arDigits(s.followers_count)}</b><div class="sub">متابع</div></div>
        <div class="grow"><b>${arDigits(s.products_count)}</b><div class="sub">منتج</div></div>
        <div class="grow"><b>${arDigits(s.completed)}</b><div class="sub">طلب مكتمل</div></div></div>
      <div class="wacts">
        ${own ? `<button class="wact" data-act="cplink" data-id="${s.id}" data-h="${esc(s.handle || '')}">${ic('copy')}<span>نسخ الرابط</span></button><a class="wact" href="#/vendor">${ic('grid')}<span>لوحتي</span></a>`
    : `<button class="wact" data-act="chatp" data-uid="${s.user_id}">${ic('chat')}<span>دردشة</span></button>`}
        <button class="wact" data-act="sharestore" data-id="${s.id}" data-h="${esc(s.handle || '')}" data-n="${esc(s.name)}">${ic('share')}<span>مشاركة</span></button>
        ${!own && waNum ? `<a class="wact wa" href="https://wa.me/${waNum}" target="_blank" rel="noopener" onclick="post('/stores/${s.id}/click').catch(()=>{})">${ic('chat')}<span>واتساب</span></a>` : ''}</div></div></div>
  <div class="h2"><span>المنتجات (${arDigits(d.products.length)})</span>${ic('cube')}</div>
  ${d.products.length ? `<div class="grid2">${d.products.map((p) => productCard({ ...p, store: { name: s.name, pro: s.pro, verified: s.verified } })).join('')}</div>` : '<div class="empty">لا توجد منتجات بعد</div>'}
  <div class="sp2"></div><div class="h2"><span>تقييمات المتجر (${arDigits(rv.count)})</span><span class="amber">${ic('star')}</span></div>
  <div class="card">${rv.reviews.length ? rv.reviews.map((r) => `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row between"><span class="amber">${starBar(r.rating)}</span><b>${esc(r.name)}</b></div>${r.text ? `<div class="sub" style="color:var(--tx2)">${esc(r.text)}</div>` : ''}<div class="sub">${dateAr(r.created_at)}</div>
      ${r.reply ? `<div class="note" style="margin-top:6px"><b>ردّ المتجر:</b> ${esc(r.reply)}</div>` : ''}${own ? `<button class="btn sm" style="margin-top:6px" data-act="rvreply" data-id="${r.id}" data-t="${esc(r.reply || '')}">${r.reply ? 'تعديل الرد' : 'رد على التقييم'}</button>` : ''}</div>`).join('') : '<div class="sub">لا توجد تقييمات بعد</div>'}
    ${!own ? (S.user ? (rv.can_review ? `<button class="btn p block sm" style="margin-top:10px" data-act="ratestore" data-id="${s.id}" data-r="${rv.mine ? rv.mine.rating : 0}" data-t="${esc(rv.mine ? rv.mine.text || '' : '')}">${ic('star')} ${rv.mine ? 'عدّل تقييمك' : 'قيّم المتجر'}</button>` : `<div class="sub" style="margin-top:10px">يمكنك تقييم المتجر بعد أن تطلب منه.</div>`) : `<button class="btn block sm" style="margin-top:10px" data-act="needlogin">سجّل الدخول لتقييم المتجر</button>`) : ''}</div>
  ${!own ? `<button class="btn block sm" data-act="reportit" data-t="store" data-id="${s.id}" style="margin-top:6px">${ic('alert')} إبلاغ عن المتجر</button>` : ''}`);
});
H.needlogin = () => needLogin();
H.ratestore = (el) => {
  let rate = Number(el.dataset.r) || 0; const sid = el.dataset.id;
  const m = modal(`<div class="h2"><span>قيّم المتجر</span><span class="amber">${ic('star')}</span></div>
    <div id="rs-stars" class="row" style="justify-content:center;font-size:34px;gap:6px;margin:8px 0"></div>
    <div class="fld"><label>تعليقك (اختياري)</label><textarea class="inp" id="rs-text" rows="3" maxlength="400">${esc(el.dataset.t || '')}</textarea></div>
    <button class="btn p block" id="rs-ok">إرسال التقييم</button>`);
  const draw = () => { $('#rs-stars', m).innerHTML = [1, 2, 3, 4, 5].map((i) => `<span data-i="${i}" style="cursor:pointer;color:${i <= rate ? 'var(--amber)' : 'var(--mut2)'}">${i <= rate ? '★' : '☆'}</span>`).join(''); $$('#rs-stars span', m).forEach((x) => x.onclick = () => { rate = Number(x.dataset.i); draw(); }); };
  draw();
  $('#rs-ok', m).onclick = () => guard(async () => { if (!rate) return toast('اختر عدد النجوم', true); await post(`/stores/${sid}/review`, { rating: rate, text: $('#rs-text', m).value }); m.remove(); toast('شكراً لتقييمك'); render(); });
};

// ---------- التسجيل بالجوال + التحقق ----------
authView = function (mode) {
  const reg = mode === 'register';
  setMain(`${reg ? `<div class="h1 pri" style="font-size:28px">إنشاء حساب جديد</div><div class="sub">سنرسل رمز تحقق إلى رقم جوالك</div><div class="sp"></div>`
    : `<div class="card" style="text-align:center"><img class="lgl" src="/logo-light.png" alt="صفقة" style="width:150px;max-width:60%"><img class="lgd" src="/logo-dark.png" alt="صفقة" style="width:150px;max-width:60%"><div class="sub">سجّل الدخول للمتابعة</div></div>`}
  <form data-submit="${reg ? 'doreg' : 'dologin'}" class="card">
    ${reg ? `<div class="fld"><label>الاسم الكامل</label><input class="inp" name="name" required placeholder="مثال: أحمد محمد"></div>` : ''}
    <div class="fld"><label>${reg ? 'رقم الجوال' : 'رقم الجوال أو البريد'}</label><input class="inp ltr" name="${reg ? 'phone' : 'identifier'}" required autocomplete="${reg ? 'tel' : 'username'}" inputmode="${reg ? 'tel' : 'text'}" placeholder="7xxxxxxxx"></div>
    <div class="fld"><label>كلمة المرور</label><div class="password-field"><input class="inp ltr" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="6"><button class="password-toggle" type="button" data-act="togglepass" aria-label="إظهار كلمة المرور">${ic('eye')}</button></div></div>
    ${!reg ? '<div style="text-align:left;margin:-6px 0 14px"><a class="pri" href="#forgot-password" data-act="forgotpass">نسيت كلمة المرور؟</a></div>' : ''}
    ${reg ? `<div class="fld"><label>كود الدعوة (اختياري)</label><input class="inp ltr" name="ref" value="${esc(new URLSearchParams((location.hash.split('?')[1] || '')).get('ref') || '')}" placeholder="SFQ-XXXXXX"></div>` : ''}
    ${reg ? `<label class="row" style="margin-bottom:14px;font-size:13px"><input type="checkbox" name="terms" required> أوافق على <a class="pri" href="#/terms" style="text-decoration:underline">الشروط والأحكام</a></label>` : ''}
    <button class="btn p block">${reg ? 'إرسال رمز التحقق' : 'تسجيل الدخول'}</button></form>
  <div class="empty" style="padding:6px">${reg ? 'لديك حساب؟ <a class="pri" href="#/login">سجّل الدخول</a>' : 'ليس لديك حساب؟ <a class="pri" href="#/register">أنشئ حساباً</a>'}</div>`);
};
registrationCodeView = function (phone, devCode) {
  setMain(`<div class="card" style="text-align:center"><div class="logo" style="margin:0 auto 12px;width:56px;height:56px;background:var(--soft);color:var(--pri)">${ic('phone')}</div>
    <div class="h1">أدخل رمز التحقق</div><div class="sub">أرسلنا رمزاً من 6 أرقام إلى</div><b class="ltr">${esc(phone)}</b>
    ${devCode ? `<div class="note" style="margin-top:10px">وضع التجربة (لا يوجد مزوّد SMS): الرمز <b class="ltr">${esc(devCode)}</b></div>` : ''}</div>
    <form data-submit="verifyregister" class="card">
      <div class="fld"><label>رمز التحقق</label><input class="inp ltr" name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="123456" value="${esc(devCode || '')}" style="text-align:center;letter-spacing:6px;font-size:22px"></div>
      <button class="btn p block">تأكيد وإنشاء الحساب</button></form>
    <button class="btn block" data-act="resendregister">إعادة إرسال الرمز</button>
    <button class="btn block" data-act="backregister">تعديل البيانات</button>`);
};
H.doreg = async (f) => {
  const b = fv(f); pendingRegistration = b;
  const r = await post('/auth/register', b); registrationCodeView(r.phone, r.dev_code);
};
H.verifyregister = async (f) => {
  if (!pendingRegistration) return go('/register');
  const result = await post('/auth/verify-phone', { ...pendingRegistration, code: fv(f).code });
  pendingRegistration = null; await setSession(result); toast('تم إنشاء حسابك وتوثيق رقمك ✅'); afterAuthentication();
};
H.resendregister = async () => {
  if (!pendingRegistration) return go('/register');
  const r = await post('/auth/register', pendingRegistration); toast('تم إرسال رمز جديد' + (r.dev_code ? ' — الرمز: ' + r.dev_code : ''));
};
H.forgotpass = () => {
  const m = modal(`<div class="h2"><span>استعادة كلمة المرور</span>${ic('phone')}</div>
    <div class="fld"><label>رقم الجوال المسجّل</label><input class="inp ltr" id="fp-phone" inputmode="tel" placeholder="7xxxxxxxx"></div>
    <button class="btn p block" type="button" id="fp-send">إرسال الرمز</button><div class="sub" id="fp-info" style="margin-top:10px"></div>
    <div id="fp-reset" style="display:none;margin-top:12px">
      <div class="fld"><label>رمز التحقق</label><input class="inp ltr" id="fp-code" inputmode="numeric" maxlength="6" placeholder="123456"></div>
      <div class="fld"><label>كلمة المرور الجديدة</label><input class="inp ltr" id="fp-pass" type="password" minlength="6" placeholder="6 أحرف على الأقل"></div>
      <button class="btn p block" type="button" id="fp-ok">تغيير كلمة المرور</button></div>`);
  $('#fp-send', m).onclick = () => guard(async () => {
    const r = await post('/auth/forgot-password', { phone: $('#fp-phone', m).value });
    $('#fp-info', m).textContent = 'إن كان الرقم مسجلاً فقد أرسلنا إليه رمزاً.' + (r.dev_code ? ' (وضع التجربة: ' + r.dev_code + ')' : '');
    $('#fp-reset', m).style.display = 'block';
  });
  $('#fp-ok', m).onclick = () => guard(async () => {
    await post('/auth/reset-password', { phone: $('#fp-phone', m).value, code: $('#fp-code', m).value, password: $('#fp-pass', m).value });
    m.remove(); toast('تم تغيير كلمة المرور، سجّل الدخول'); go('/login');
  });
};

// ---------- الحساب والملف الشخصي ----------
wroute('/account', async () => {
  const u = S.user;
  if (!u) {
    return setMain(`<div class="card" style="text-align:center"><img class="lgl" src="/logo-light.png" alt="" style="width:150px;max-width:60%"><img class="lgd" src="/logo-dark.png" alt="" style="width:150px;max-width:60%"><div class="h1">أهلاً بك في صفقة</div>
    <div class="sub" style="margin-bottom:16px">سجّل الدخول لتطلب من المتاجر، وتتابع طلباتك، وتراسل التجّار.</div>
    <a class="btn p block" href="#/login">تسجيل الدخول / إنشاء حساب ${ic('arrow')}</a></div>
    <a class="card row between" href="#/terms"><div class="row"><span class="logo" style="width:42px;height:42px">${ic('shield')}</span><b>الشروط والأحكام</b></div>${ic('left')}</a>`);
  }
  const stats = await api('/me/stats').catch(() => ({ orders: 0, following: 0, wishlist: 0 }));
  const role = { admin: 'مدير المنصة', vendor: 'تاجر', staff: 'موظف متجر', customer: 'مشتري' }[u.role];
  const st = u.store; const dark = document.documentElement.dataset.theme === 'dark';
  const MI = (href, icn, t, sub_, act, extra = '') => `<${act ? 'div data-act="' + act + '"' : 'a href="' + href + '"'} class="mi"><span class="ic" ${extra}>${ic(icn)}</span><div class="tx"><b>${t}</b>${sub_ ? `<small>${sub_}</small>` : ''}</div>${ic('left')}</${act ? 'div' : 'a'}>`;
  setMain(`<div class="profile"><div class="row">${avatarBox(u.name, u.avatar, 68)}<div class="grow"><b style="font-size:20px">${esc(u.name)}</b>
      <div class="sub ltr" style="text-align:right">${esc(u.phone || '')} ${u.phone_verified ? `<span class="green" title="موثّق">${ic('verified')}</span>` : ''}</div>
      ${u.bio ? `<div class="sub" style="color:var(--tx2)">${esc(u.bio)}</div>` : ''}
      <div class="pill-row" style="margin-top:6px">${pill(role)} ${u.phone_verified ? pill('رقم موثّق', 'ok') : ''} ${st && st.pro ? pill('Pro', 'pro') : ''}</div></div></div>
    <div class="row between" style="margin-top:14px;text-align:center"><div class="grow"><b>${arDigits(stats.orders)}</b><div class="sub">طلب</div></div><div class="grow"><b>${arDigits(stats.following)}</b><div class="sub">أتابع</div></div><div class="grow"><b>${arDigits(stats.wishlist)}</b><div class="sub">مفضلة</div></div></div></div>
  ${u.role === 'customer' ? `<a class="card row between" href="#/become-merchant" style="border-color:var(--softbd);background:var(--soft)"><div class="row"><span class="logo" style="background:var(--pri);color:#fff">${ic('store')}</span><div><b>افتح متجرك وابدأ البيع</b><div class="sub">حوّل حسابك إلى تاجر في أقل من دقيقة</div></div></div>${ic('left')}</a>` : ''}
  <div class="sec-t">حسابي</div><div class="card" style="padding:4px 14px">
    ${MI('#/account/edit', 'user', 'الملف الشخصي', 'الصورة، الاسم، النبذة، المدينة')}
    ${MI('#/orders', 'file', 'طلباتي', 'تتبع طلباتك عبر واتساب')}
    ${u.role !== 'admin' ? MI('#/wishlist', 'heart', 'المفضلة') : ''}
    ${MI('#/messages', 'chat', 'الرسائل', S.unreadMsgs ? arDigits(S.unreadMsgs) + ' غير مقروءة' : 'محادثات مشفّرة')}
    ${MI('#/notifications', 'bell', 'الإشعارات', S.unread ? arDigits(S.unread) + ' جديدة' : '')}</div>
  ${u.role === 'vendor' || u.role === 'staff' ? `<div class="sec-t">متجري</div><div class="card" style="padding:4px 14px">
    ${MI('#/vendor', 'grid', 'لوحة التاجر', st ? esc(st.name) : '')}
    ${st ? MI('#/store/' + st.id, 'store', 'صفحة متجري', 'كما يراها العملاء') : ''}
    ${st && u.role === 'vendor' ? MI('', 'share', 'نسخ رابط متجري', 'انشره في انستجرام وحساباتك', 'cplink', '') : ''}
    ${u.role === 'vendor' ? MI('#/vendor/settings', 'sliders', 'بيانات المتجر وواتساب') : ''}</div>` : ''}
  ${u.role === 'admin' ? `<div class="sec-t">الإدارة</div><div class="card" style="padding:4px 14px">${MI('#/admin', 'shield', 'لوحة الإدارة')}</div>` : ''}
  <div class="sec-t">ادعُ وكسب</div><div class="card" style="padding:4px 14px">
    ${MI('', 'users', 'ادعُ تاجراً', 'عند انضمامه كتاجر تحصلان على 7 أيام برو', 'cpinvite')}
    ${MI('#/support', 'chat', 'الدعم والمساعدة')}${MI('#/privacy', 'lock', 'سياسة الخصوصية')}</div>
  <div class="sec-t">التفضيلات</div><div class="card" style="padding:4px 14px">
    <div class="mi" data-act="theme"><span class="ic">${ic(dark ? 'moon' : 'sun')}</span><div class="tx"><b>المظهر</b><small>${dark ? 'داكن' : 'فاتح'}</small></div><div class="sw ${dark ? 'on' : ''}" id="themeSw"></div></div>
    ${MI('', 'bell', 'إشعارات الجهاز', 'تنبيهات الطلبات والرسائل', 'enablePush')}
    ${MI('#/terms', 'shield', 'الشروط والأحكام')}</div>
  <div class="sec-t">الأمان</div><div class="card" style="padding:4px 14px">
    ${MI('', 'lock', 'تغيير كلمة المرور', '', 'chpw')}${MI('', 'logout', 'تسجيل الخروج', '', 'logout')}
    ${u.role !== 'admin' ? MI('', 'trash', 'حذف الحساب', 'إجراء لا يمكن التراجع عنه', 'delacc', 'style="background:var(--redbg);color:var(--red)"') : ''}</div>`);
});
wroute('/account/edit', async () => {
  if (!S.user) return go('/login'); const u = S.user;
  setMain(`<div class="h2"><span>الملف الشخصي</span>${ic('user')}</div><form data-submit="saveme" class="card">
    <div class="fld"><label>الصورة الشخصية</label>${uploader('avatar', 'اختر صورة', u.avatar)}</div>
    <div class="fld"><label>الاسم</label><input class="inp" name="name" value="${esc(u.name)}" required></div>
    <div class="fld"><label>رقم الجوال (موثّق)</label><input class="inp ltr" value="${esc(u.phone || '')}" disabled></div>
    <div class="fld"><label>المدينة</label><input class="inp" name="city" value="${esc(u.city || '')}" placeholder="مثال: صنعاء"></div>
    <div class="fld"><label>نبذة عنك</label><textarea class="inp" name="bio" rows="3" maxlength="200" placeholder="اكتب سطراً عنك">${esc(u.bio || '')}</textarea></div>
    <button class="btn p block">حفظ</button></form><a class="btn block" href="#/account">${ic('arrowr')} رجوع</a>`);
});
H.saveme = async (f) => { const b = fv(f); b.avatar = ($('#avatar') && $('#avatar').value) || ''; if (b.avatar.startsWith('data:')) b.avatar = (await post('/upload', { data: b.avatar })).url; await put('/me', { name: b.name, city: b.city, bio: b.bio, avatar: b.avatar }); await refreshMe(); toast('تم الحفظ'); go('/account'); };

// ---------- تحويل الحساب إلى تاجر ----------
wroute('/become-merchant', async () => {
  if (!S.user) return needLogin();
  if (S.user.store) return go('/vendor');
  if (S.user.role !== 'customer') return go('/account');
  setMain(`<div class="h1 pri">افتح متجرك</div><div class="sub">سيصل الطلب إلى واتساب متجرك مباشرة، وتظهر منتجاتك للجميع.</div><div class="sp"></div>
  <form data-submit="domerchant" class="card">
    <div class="fld"><label>اسم المتجر</label><input class="inp" name="name" required minlength="3" maxlength="80" placeholder="مثال: متجر النجوم للبطاقات"></div>
    <div class="fld"><label>رقم واتساب لاستقبال الطلبات</label><input class="inp ltr" name="whatsapp" required inputmode="tel" value="${esc(S.user.phone || '')}" placeholder="7xxxxxxxx أو +9677xxxxxxx"></div>
    <div class="fld"><label>المدينة</label><input class="inp" name="city" placeholder="مثال: عدن"></div>
    <div class="fld"><label>وصف المتجر</label><textarea class="inp" name="description" rows="3" maxlength="400" placeholder="ماذا تبيع؟"></textarea></div>
    <div class="note">الخطة المجانية: حتى ${arDigits(S.boot.settings.free_product_limit)} منتجات. رقِّ إلى <b>تاجر برو 👑</b> لمنتجات غير محدودة، وأولوية في الظهور، وإعلانات مجانية.</div>
    <button class="btn p block" style="margin-top:12px">إنشاء المتجر</button></form>`);
});
H.domerchant = async (f) => {
  const r = await post('/me/become-merchant', fv(f)); await refreshMe();
  toast(r.status === 'pending' ? 'تم إرسال متجرك للمراجعة' : 'تم فتح متجرك 🎉'); go('/vendor');
};

// ---------- الطلبات ----------
const WSTATUS = { pending: ['بانتظار التاجر', 'wait'], accepted: ['قبله التاجر', 'info'], delivered: ['تم التسليم', 'ok'], canceled: ['ملغي', 'no'] };
wroute('/orders', async () => {
  if (!S.user) return needLogin();
  const os = await api('/orders');
  setMain(`<div class="h2"><span>طلباتي</span>${ic('file')}</div>${os.length ? os.map((o) => {
    const [t, c] = WSTATUS[o.status] || ['—', ''];
    return `<a class="card ocard" href="#/order/${o.id}"><div class="grow"><b class="ltr" style="display:block">${o.code}</b><div class="sub">${esc(o.store_name)} · ${dateAr(o.created_at)}</div>
      <div class="sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${o.items.map((i) => esc(i.name) + ' ×' + arDigits(i.qty)).join('، ')}</div><div class="pill-row" style="margin-top:6px">${pill(t, c)}</div></div></a>`;
  }).join('') : `<div class="empty">${ic('file')}<br>لا توجد طلبات بعد</div>`}`);
});
wroute('/order/(\\d+)', async ({ params }) => {
  if (!S.user) return needLogin();
  const o = await api('/orders/' + params[0]); const [t, c] = WSTATUS[o.status] || ['—', '']; const mine = o.customer_id === S.user.id;
  const si = o.store_info || {}; const wa = String(si.whatsapp || '').replace(/\D/g, '');
  const steps = [['pending', 'تم تسجيل الطلب'], ['accepted', 'قبله التاجر'], ['delivered', 'تم التسليم']]; const idx = steps.findIndex((x) => x[0] === o.status);
  setMain(`<div class="card"><div class="row between"><div><div class="h1 ltr" style="margin:0;font-size:18px">${o.code}</div><div class="sub">${dateAr(o.created_at)} ${timeAr(o.created_at)}</div></div>${pill(t, c)}</div><div class="sp"></div>
    ${o.status === 'canceled' ? `<div class="note" style="background:var(--redbg);color:var(--red)">${ic('x')} تم إلغاء الطلب${o.cancel_reason ? `<br><b>السبب:</b> ${esc(o.cancel_reason)}` : ''}</div>`
    : `<div class="tl">${steps.map((s, i) => `<div class="s ${i < idx || o.status === 'delivered' ? 'done' : i === idx ? 'cur' : ''}"><i>${i < idx || o.status === 'delivered' ? ic('check') : i === idx ? ic('clock') : arDigits(i + 1)}</i>${s[1]}</div>`).join('')}</div>`}</div>
  <div class="card"><div class="h2"><span>${esc(o.store_name || '')}</span>${ic('store')}</div>
    ${o.items.map((i) => `<div class="row" style="padding:8px 0"><div class="logo" style="width:46px;height:46px">${i.image ? `<img src="${esc(i.image)}">` : ic('cube')}</div><div class="grow"><b>${esc(i.name)}</b>${i.color ? ` <span class="sub">(${esc(i.color)})</span>` : ''}<div class="sub">الكمية: ${arDigits(i.qty)} × ${esc(i.currency || 'YER')} ${nf(i.unit)}</div></div></div>`).join('')}
    <div class="line t"><b class="pri">${money(o.total)}</b><span>الإجمالي التقريبي</span></div>
    ${o.address && o.address.phone ? `<div class="line"><b class="ltr">${esc(o.address.phone)}</b><span>رقم التواصل</span></div>` : ''}
    ${o.note ? `<div class="line"><b>${esc(o.note)}</b><span>ملاحظاتك</span></div>` : ''}</div>
  ${mine ? `<div class="card"><div class="h2"><span>التواصل مع التاجر</span>${ic('chat')}</div><div class="row wrap">
    ${wa ? `<a class="btn grow" style="background:#25d366;color:#fff;border:0" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent('بخصوص طلبي رقم ' + o.code)}">${ic('chat')} واتساب</a>` : ''}
    ${si.user_id ? `<button class="btn grow" data-act="chatp" data-uid="${si.user_id}">${ic('chat')} دردشة داخل التطبيق</button>` : ''}
    ${o.status === 'pending' ? `<button class="btn d grow" data-act="cancelo" data-id="${o.id}">إلغاء الطلب</button>` : ''}
    ${o.status === 'delivered' && o.store_id ? `<a class="btn p grow" href="#/store/${o.store_id}">${ic('star')} قيّم المتجر</a>` : ''}</div></div>` : ''}`);
});

// ---------- الدردشة: تشفير من طرف لطرف (ECDH P-256 + AES-GCM) ----------
const b64 = (u8) => btoa(String.fromCharCode(...u8)); const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const E2E = {
  async keys() {
    if (this._k && this._u === S.user.id) return this._k;
    let st = null; try { st = JSON.parse(localStorage.getItem('e2e_' + S.user.id) || 'null'); } catch {}
    if (!st) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
      st = { priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: await crypto.subtle.exportKey('jwk', kp.publicKey) };
      localStorage.setItem('e2e_' + S.user.id, JSON.stringify(st));
    }
    const mine = (await api('/users/' + S.user.id + '/pubkey')).key;
    if (!mine || JSON.parse(mine).x !== st.pub.x) await put('/me/pubkey', { key: JSON.stringify(st.pub) });
    this._u = S.user.id;
    return (this._k = { priv: await crypto.subtle.importKey('jwk', st.priv, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']) });
  },
  async shared(uid) {
    if (!(window.crypto && crypto.subtle)) return null;
    const k = await this.keys(); const r = (await api('/users/' + uid + '/pubkey')).key; if (!r) return null;
    const theirs = await crypto.subtle.importKey('jwk', JSON.parse(r), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, k.priv, 256);
    const base = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: new TextEncoder().encode('waseet-e2e') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async enc(key, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)); return 'x1:' + b64(iv) + ':' + b64(new Uint8Array(ct)); },
  async dec(key, t) {
    if (!String(t).startsWith('x1:')) return t; if (!key) return '🔒 رسالة مشفّرة';
    try { const [, iv, ct] = t.split(':'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))); } catch { return '🔒 رسالة مشفّرة (لا يمكن فتحها على هذا الجهاز)'; }
  },
};
H.sendmsg = async (f) => {
  const to = Number(f.dataset.to); let text = fv(f).text.trim(); if (!text) return;
  if (text.length > 600) return toast('الرسالة طويلة (الحد 600 حرف)', true);
  try { const key = await E2E.shared(to); if (key) text = await E2E.enc(key, text); } catch (e) { console.warn('e2e', e); }
  await post('/messages', { to, text }); render();
};
wroute('/chat/(\\d+)', async ({ params }) => {
  if (!S.user) return needLogin();
  const uid = params[0]; let key = null; try { key = await E2E.shared(uid); } catch {}
  const draw = async (d) => (await Promise.all(d.messages.map(async (m) => `<div class="bubble ${m.from_id === S.user.id ? 'me' : 'th'}">${esc(await E2E.dec(key, m.text))}</div>`))).join('') || '<div class="empty">ابدأ المحادثة</div>';
  const d = await api('/messages/' + uid); await refreshMe(); shell('/messages');
  setMain(`<div class="h2"><span>${esc(d.with.name)}</span>${ic('chat')}</div>
  <div class="note" style="margin-bottom:8px;text-align:center">${key ? '🔒 مشفّرة من طرف لطرف — لا يستطيع أحد قراءتها حتى الإدارة' : '🔒 مشفّرة على الخادم — تصبح من طرف لطرف عندما يفتح الطرف الآخر المحادثة'}</div>
  <div class="chat" id="chat">${await draw(d)}</div>
  <form data-submit="sendmsg" data-to="${d.with.id}" class="row" style="position:sticky;bottom:80px;background:var(--bg);padding:8px 0"><input class="inp" name="text" placeholder="اكتب رسالتك..." required autocomplete="off" maxlength="600"><button class="btn p ib" style="width:50px;padding:0">${ic('send')}</button></form>`);
  window.scrollTo(0, document.body.scrollHeight);
  clearInterval(window._chT); let last = d.messages.length;
  window._chT = setInterval(async () => {
    if (!document.getElementById('chat')) return clearInterval(window._chT); if (document.hidden) return;
    try { const n = await api('/messages/' + uid); if (n.messages.length !== last) { last = n.messages.length; $('#chat').innerHTML = await draw(n); window.scrollTo(0, document.body.scrollHeight); } } catch {}
  }, 5000);
});

// ====== لوحة التاجر (واتساب بدل الدفع الداخلي) ======
vStats = async function () {
  const s = await api('/vendor/stats'); const st = S.user.store || {};
  const by = s.by_status || {};
  const tile = (n, l, f, cls) => `<a class="tile ${n ? cls : ''}" href="#/vendor?tab=orders" data-act="vfgo" data-k="${f}"><b>${arDigits(n)}</b><span>${l}</span></a>`;
  return `<div class="h2"><span>مهام اليوم</span><span class="sub">${arDigits(s.today || 0)} طلب جديد اليوم</span></div>
  <div class="tiles">${tile(by.pending || 0, 'بانتظار ردّك', 'pending', 'hot')}${tile(by.accepted || 0, 'مقبولة', 'accepted', '')}${tile(by.delivered || 0, 'مكتملة', 'delivered', '')}</div>
  <div class="tiles"><div class="tile"><b>${arDigits(s.views)}</b><span>زيارات المتجر</span></div><div class="tile"><b>${arDigits(s.wa_clicks)}</b><span>نقرات واتساب والطلبات</span></div></div>
  <div class="card"><div class="sub">إجمالي الطلبات المكتملة</div><div class="bigmoney" style="text-align:right;color:var(--tx)">${money(s.sales)}</div></div>
  ${S.user.role === 'vendor' && st.id ? `<div class="card"><div class="h2"><span>رابط متجري</span>${ic('share')}</div><div class="sub ltr" style="text-align:left;word-break:break-all">${esc(shareUrl('s', st.id, st.handle))}</div>
    <div class="row" style="margin-top:8px"><button class="btn p grow sm" data-act="cplink" data-id="${st.id}" data-h="${esc(st.handle || '')}">${ic('copy')} نسخ الرابط</button><button class="btn grow sm" data-act="sharestore" data-id="${st.id}" data-h="${esc(st.handle || '')}" data-n="${esc(st.name)}">${ic('share')} مشاركة</button></div>
    <div class="sub" style="margin-top:6px">ضع الرابط في بايو انستجرام أو أرسله لعملائك ليصلوا مباشرة لصفحة متجرك.</div></div>` : ''}
  ${!s.pro && s.limit ? `<div class="card"><div class="row between"><b>${arDigits(s.products)} / ${arDigits(s.limit)}</b><span>منتجات الخطة المجانية</span></div><button class="btn a block sm" style="margin-top:8px" onclick="go('/vendor?tab=pro')">👑 ترقية إلى تاجر برو</button></div>` : ''}
  <div class="card"><div class="h2"><span>الأكثر طلباً</span></div>${s.top.filter((t) => t.sold).map((t) => `<div class="row between" style="margin:6px 0"><span class="sub">${arDigits(t.sold)}</span><b>${esc(t.name)}</b></div>`).join('') || '<div class="sub">لا توجد بيانات بعد</div>'}</div>
  ${(s.recent || []).length ? `<div class="card"><div class="h2"><span>آخر الطلبات</span></div>${s.recent.map((o) => `<a class="row between" href="#/vendor?tab=orders" style="padding:8px 0;border-top:1px solid var(--line);color:inherit"><span class="sub">${esc(o.customer)}</span><b class="ltr">${o.code}</b></a>`).join('')}</div>` : ''}
  ${S.user.role === 'vendor' ? `<a class="qa" data-act="adpage" style="border-color:var(--ambbd)"><span class="ic" style="background:var(--ambbg);color:var(--amber)">${ic('mega')}</span><div class="grow"><b>أعلن عن متجرك</b><div class="sub">يظهر متجرك في أعلى الصفحة الرئيسية</div></div>${ic('arrow')}</a>
  <a class="qa" href="#/vendor/settings"><span class="ic" style="background:var(--soft);color:var(--pri)">${ic('gear')}</span><div class="grow"><b>بيانات المتجر ورقم واتساب</b></div>${ic('arrow')}</a>` : ''}`;
};
vOrders = async function () {
  const os = await api('/vendor/orders');
  const flt0 = VF === 'all' ? os : os.filter((o) => o.status === VF);
  const flt = VQ ? flt0.filter((o) => (o.code + ' ' + (o.customer ? o.customer.name : '') + ' ' + ((o.address || {}).phone || '')).toLowerCase().includes(VQ.toLowerCase())) : flt0;
  return `<div class="h2"><span>طلبات المتجر</span>${ic('file')}</div>
  <div class="search" style="margin-bottom:10px">${ic('search')}<input class="inp" placeholder="ابحث برقم الطلب أو اسم العميل أو جواله" value="${esc(VQ)}" onchange="H.vq(this.value)"></div>
  <div class="tabs">${[['all', 'الكل'], ['pending', 'بانتظار ردّك'], ['accepted', 'مقبول'], ['delivered', 'مكتمل'], ['canceled', 'ملغي']].map(([k, l]) => `<span class="tab ${VF === k ? 'on' : ''}" data-act="vf" data-k="${k}">${l}</span>`).join('')}</div>
  ${flt.length ? flt.map((o) => {
    const [t, c] = WSTATUS[o.status] || ['—', '']; const ph = String((o.address || {}).phone || '').replace(/\D/g, '');
    const nxt = { pending: ['accepted', 'قبول الطلب'], accepted: ['delivered', 'تم التسليم'] }[o.status];
    const wmsg = encodeURIComponent(`مرحباً ${(o.address || {}).name || ''}، بخصوص طلبك رقم ${o.code} من ${(S.user.store || {}).name || 'متجرنا'}`);
    return `<div class="card"><div class="row between"><b class="ltr">${o.code}</b><span class="sub">${dateAr(o.created_at)}</span></div>
    <div class="sub">${esc(o.customer ? o.customer.name : '')} · <span class="ltr">${esc((o.address || {}).phone || '')}</span></div>
    <div class="pill-row" style="margin:8px 0">${pill(t, c)}</div>
    ${o.items.map((i) => `<div class="sub">• ${esc(i.name)}${i.color ? ' (' + esc(i.color) + ')' : ''} × ${arDigits(i.qty)} — ${esc(i.currency || 'YER')} ${nf(i.unit)}</div>`).join('')}
    ${o.note ? `<div class="note" style="margin-top:6px">📝 ${esc(o.note)}</div>` : ''}
    ${o.status === 'canceled' && o.cancel_reason ? `<div class="note" style="background:var(--redbg);color:var(--red)">سبب الإلغاء: ${esc(o.cancel_reason)}</div>` : ''}
    <div class="row" style="margin:8px 0"><a class="btn sm grow" style="background:#25d366;color:#fff;border:0" href="https://wa.me/${waNumberClient(ph)}?text=${wmsg}" target="_blank" rel="noopener">${ic('chat')} واتساب العميل</a><button class="btn sm grow" data-act="chatp" data-uid="${o.customer_id}">${ic('chat')} دردشة</button><a class="btn sm" href="tel:${esc((o.address || {}).phone || '')}">${ic('phone')}</a></div>
    <div class="row">${nxt ? `<button class="btn p grow sm" data-act="vst" data-id="${o.id}" data-s="${nxt[0]}">${nxt[1]}</button>` : ''}${['pending', 'accepted'].includes(o.status) ? `<button class="btn d sm" data-act="vst" data-id="${o.id}" data-s="canceled">رفض/إلغاء</button>` : ''}</div></div>`;
  }).join('') : `<div class="empty">${ic('file')}<br>لا توجد طلبات</div>`}`;
};
const waNumberClient = (d) => { d = String(d || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length <= 9 ? '967' + d : d; };
VF = 'pending';

wroute('/vendor/settings', async () => {
  if (!S.user || S.user.role !== 'vendor') return go('/');
  const s = (await api('/vendor/store')).store;
  setMain(`<div class="h2"><span>بيانات المتجر</span>${ic('store')}</div>
  <form data-submit="savestore"><div class="card"><div class="fld"><label>اسم المتجر</label><input class="inp" name="name" value="${esc(s.name)}" required></div>
  <div class="fld"><label>وصف المتجر</label><textarea class="inp" name="description">${esc(s.description || '')}</textarea></div>
  <div class="fld"><label>غلاف المتجر</label>${uploader('cover', 'رفع صورة', s.cover)}</div><div class="fld"><label>شعار المتجر</label>${uploader('logo', 'رفع صورة', s.logo)}</div>
  <div class="fld"><label>رقم واتساب لاستقبال الطلبات</label><input class="inp ltr" name="whatsapp" required value="${esc(s.whatsapp || '')}" placeholder="9677xxxxxxxx"></div>
  <div class="fld"><label>جوال المتجر (اتصال)</label><input class="inp ltr" name="phone" value="${esc(s.phone || '')}"></div>
  <div class="fld"><label>المدينة</label><input class="inp" name="city" value="${esc(s.city || '')}"></div>
  <div class="fld"><label>حسابات التواصل (انستجرام، تيليجرام…)</label><textarea class="inp ltr" name="socials">${esc(s.socials || '')}</textarea></div></div>
  <button class="btn p block">حفظ البيانات ${ic('shield')}</button></form><div class="sp"></div>
  <div class="card"><div class="h2"><span>الاسم المميز لمتجرك</span>${ic('crown')}</div>
  ${s.pro ? `<div class="sub" style="margin-bottom:8px">اسم فريد لك وحدك يظهر في رابط متجرك، ولا يستطيع غيرك استخدامه.</div>
    <div class="row"><input class="inp ltr" id="hd-in" dir="ltr" placeholder="mystore" value="${esc(s.handle || '')}" maxlength="20"><button class="btn p" data-act="savehandle">حفظ</button></div>
    <div class="sub ltr" style="margin-top:6px;text-align:left">${esc(location.origin)}/s/<b id="hd-pv">${esc(s.handle || 'mystore')}</b></div>
    <div class="sub" style="margin-top:6px">🛡️ اسم متجرك «${esc(s.name)}» محمي: لا يمكن لتاجر آخر تسجيل متجر بنفس الاسم.</div>`
    : `<div class="note">ميزة لتجّار برو 👑: اسم مميز لرابط متجرك، وحماية اسم متجرك من أن يسجّله غيرك.</div><button class="btn a block sm" style="margin-top:8px" onclick="go('/vendor?tab=pro')">👑 الترقية إلى تاجر برو</button>`}</div>
  <div class="sp"></div>
  <button class="btn block" data-act="cplink" data-id="${s.id}" data-h="${esc(s.handle || '')}">${ic('share')} نسخ رابط متجري</button><div class="sp"></div>
  <a class="btn block" href="#/store/${s.id}">عرض صفحة متجري ${ic('left')}</a>`);
});
H.savestore = async (f) => {
  const b = fv(f); const up = async (id) => { const x = val(id); return x && x.startsWith('data:') ? (await post('/upload', { data: x })).url : x; };
  await put('/vendor/store', { ...b, cover: await up('cover'), logo: await up('logo') }); await refreshMe(); toast('تم حفظ بيانات المتجر');
};

// ====== لوحة الإدارة (إضافات) ======
ATABS.splice(2, 0, ['reports', 'البلاغات', 'alert']);
PAYST.external = ['عبر واتساب', 'info']; PAYST['n/a'] = ['عبر واتساب', 'info'];
A.stores = async () => {
  const l = await api('/admin/stores');
  return `${sub('المتاجر والتوثيق')}${l.map((s) => `<div class="card"><div class="row between"><b style="font-size:17px">${esc(s.name)} ${vBadge(s)}</b><div class="pill-row">${s.pro ? pill('Pro', 'pro') : ''}${pill(...STS[s.status])}</div></div>
    <div class="sub">${esc(s.owner)} · <span class="ltr">${esc(s.owner_phone || '')}</span> · واتساب: <span class="ltr">${esc(s.whatsapp || '—')}</span></div>
    <div class="sub">${dateAr(s.created_at)} · ${arDigits(s.products_count)} منتج · ${arDigits(s.followers_count)} متابع · تقييم ${arDigits(s.rating)} (${arDigits(s.rating_count)})</div>
    <div class="row wrap" style="margin-top:10px">${s.status !== 'approved' ? `<button class="btn g sm" ${rowAct('stst', s.id, 'data-s="approved"')}>${ic('check')} اعتماد</button>` : ''}
        ${s.status === 'approved' ? `<button class="btn sm" ${rowAct('stver', s.id, `data-v="${s.verified ? 0 : 1}"`)}>${ic('verified')} ${s.verified ? 'إلغاء التوثيق' : 'توثيق المتجر'}</button><button class="btn d sm" ${rowAct('stst', s.id, 'data-s="suspended"')}>إيقاف</button>` : ''}
    ${s.status === 'pending' ? `<button class="btn d sm" ${rowAct('stst', s.id, 'data-s="rejected"')}>رفض</button>` : ''}
    <a class="btn sm" href="#/store/${s.id}">عرض</a></div></div>`).join('') || '<div class="empty">لا توجد متاجر</div>'}`;
};
H.stver = async (el) => { await post(`/admin/stores/${el.dataset.id}/verify`, { verified: el.dataset.v === '1' }); toast('تم'); render(); };
A.reports = async () => {
  const l = await api('/admin/reports');
  return `${sub('البلاغات')}${l.map((r) => `<div class="card"><div class="row between"><b>${r.target === 'support' ? 'رسالة دعم' : (r.target === 'store' ? 'متجر' : 'منتج') + ' #' + arDigits(r.target_id)}</b>${pill(r.status === 'open' ? 'مفتوح' : 'مغلق', r.status === 'open' ? 'wait' : 'ok')}</div>
    <div class="sub">من: ${esc(r.user_name || '—')} · ${dateAr(r.created_at)}</div><div style="margin:6px 0">${esc(r.reason)}</div>
    <div class="row">${r.target === 'support' ? '' : `<a class="btn sm grow" href="#/${r.target === 'store' ? 'store' : 'product'}/${r.target_id}">فتح</a>`}${r.status === 'open' ? `<button class="btn p sm grow" data-act="rpclose" data-id="${r.id}">إغلاق البلاغ</button>` : ''}</div></div>`).join('') || '<div class="empty">لا توجد بلاغات</div>'}`;
};
H.rpclose = async (el) => { await post(`/admin/reports/${el.dataset.id}/close`); render(); };

H.savehandle = async () => { const r = await put('/vendor/handle', { handle: $('#hd-in').value }); await refreshMe(); toast('تم حفظ الاسم المميز: @' + r.handle); render(); };
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'hd-in') { const p = $('#hd-pv'); if (p) p.textContent = e.target.value.toLowerCase() || 'mystore'; } });

H.rvreply = async (el) => { const t = await askTxt('الرد على التقييم', 'ردّك يظهر للجميع تحت التقييم', el.dataset.t || '', 'نشر الرد'); if (t !== null && t !== undefined) { await post('/review-reply/' + el.dataset.id, { reply: t }); toast('تم الرد'); render(); } };

H.cpinvite = () => { const l = `${location.origin}/#/register?ref=${S.user.referral_code}`; copy(l); toast('تم نسخ رابط الدعوة'); };
wroute('/support', async () => {
  const info = await api('/support-info').catch(() => ({}));
  setMain(`<div class="h2"><span>الدعم والمساعدة</span>${ic('chat')}</div>
  ${info.whatsapp ? `<a class="btn block" style="background:#25d366;color:#fff;border:0;margin-bottom:10px" href="https://wa.me/${info.whatsapp}" target="_blank" rel="noopener">${ic('chat')} تواصل معنا عبر واتساب</a>` : ''}
  ${S.user ? `<form data-submit="sendsupport" class="card"><div class="fld"><label>اكتب مشكلتك أو اقتراحك</label><textarea class="inp" name="message" rows="4" maxlength="500" required></textarea></div><button class="btn p block">إرسال للإدارة</button></form>` : `<a class="btn p block" href="#/login">سجّل الدخول لإرسال رسالة</a>`}
  <div class="card"><b>نصائح أمان</b><div class="sub" style="margin-top:6px">• لا تدفع مقدماً لمتجر غير موثّق أو بلا تقييمات.<br>• لا تشارك رموز التحقق مع أي شخص.<br>• بلّغ عن أي متجر مشبوه من صفحته.</div></div>`);
});
H.sendsupport = async (f) => { await post('/support', { message: fv(f).message }); toast('وصلت رسالتك وسنرد عليك'); go('/account'); };
wroute('/privacy', async () => setMain(`<div class="h2"><span>سياسة الخصوصية</span>${ic('lock')}</div><div class="card" style="line-height:1.9">
  <b>ما نجمعه</b><div class="sub">الاسم ورقم الجوال (للتحقق وإتمام الطلبات)، وبيانات متجرك إن كنت تاجراً، والطلبات والتقييمات التي تنشئها.</div><div class="sp"></div>
  <b>كيف نستخدمه</b><div class="sub">يصل اسمك ورقمك للتاجر عند طلبك منه فقط، لإتمام الطلب. لا نبيع بياناتك لأي جهة.</div><div class="sp"></div>
  <b>المحادثات</b><div class="sub">المحادثات مشفّرة. عند تفعيل التشفير من طرف لطرف لا يمكن للمنصة قراءة محتواها. المفتاح الخاص يبقى على جهازك، وتغيير الجهاز قد يمنع فتح الرسائل القديمة.</div><div class="sp"></div>
  <b>حقوقك</b><div class="sub">يمكنك حذف حسابك من الإعدادات في أي وقت، أو التواصل مع الدعم لأي استفسار.</div></div>`));


