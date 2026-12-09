'use strict';
// ====== لوحة التاجر ======
const VTABS = [['stats', 'الإحصائيات', 'chart'], ['products', 'المنتجات', 'cube'], ['orders', 'الطلبات', 'file'], ['staff', 'الفريق', 'users'], ['pro', 'Pro', 'crown']];
const vtabs = (cur) => `<div class="seg">${VTABS.filter(([k]) => S.user.role !== 'staff' || ['stats', 'products', 'orders'].includes(k)).map(([k, l]) => `<a href="#/vendor?tab=${k}" class="${cur === k ? 'on' : ''} ${k === 'pro' ? 'pro' : ''}">${l}${k === 'pro' ? ' 👑' : ''}</a>`).join('')}</div>`;
const myStore = () => S.user.store;

route('/vendor', async ({ q }) => {
  if (!S.user) return go('/login');
  if (S.user.role !== 'vendor' && S.user.role !== 'staff') return go('/account');
  const st = myStore(); const tab = q.tab || 'stats';
  const head = `<div class="card"><div class="row between"><div class="row"><div class="logo" style="width:56px;height:56px">${st.logo ? `<img src="${esc(st.logo)}">` : ic('bag')}</div><div><b style="font-size:19px">${esc(st.name)}</b><div class="sub">${arDigits(st.products_count)} منتج</div></div></div>
    ${pill(st.status === 'approved' ? 'معتمد' : st.status === 'pending' ? 'قيد المراجعة' : st.status === 'rejected' ? 'مرفوض' : 'موقوف', st.status === 'approved' ? 'ok' : st.status === 'pending' ? 'wait' : 'no')}</div></div>`;
  if (st.status !== 'approved') return setMain(`${head}<div class="note">${st.status === 'pending' ? 'طلب فتح متجرك قيد المراجعة لدى الإدارة. ستصلك إشعارات عند الموافقة، وبعدها يمكنك إضافة منتجاتك.' : 'متجرك غير فعّال حالياً. تواصل مع الدعم.'}</div><a class="btn block" href="#/vendor/settings">${ic('gear')} بيانات المتجر</a>`);
  const OWN = S.user.role === 'vendor';
  const fn = { stats: vStats, products: vProducts, orders: vOrders, staff: OWN && vStaff, pro: OWN && vPro }[tab] || vStats;
  setMain(head + vtabs(tab) + await fn());
});

async function vStats() {
  const s = await api('/vendor/stats');
  const st = { pending: 'قيد الانتظار', accepted: 'مقبول', preparing: 'قيد التجهيز', shipped: 'تم الشحن', delivered: 'مكتمل', canceled: 'ملغي' };
  const top = s.top[0];
  const isStaff = S.user.role === 'staff', T = s.todo || {};
  const tile = (n, l, f, cls) => `<a class="tile ${n ? cls : ''}" href="#/vendor?tab=orders" data-act="vfgo" data-k="${f}"><b>${arDigits(n)}</b><span>${l}</span></a>`;
  const welcome = isStaff ? `<div class="card" style="display:flex;gap:12px;align-items:center"><span class="logo" style="background:var(--soft);color:var(--pri)">${ic('users')}</span><div><b>مرحباً ${esc(S.user.name.split(' ')[0])} 👋</b><div class="sub">حساب موظف في «${esc(S.user.store.name)}» — يمكنك إدارة الطلبات والمنتجات. الأمور المالية خاصة بصاحب المتجر.</div></div></div>` : '';
  const todo = `<div class="h2"><span>مهام اليوم</span><span class="sub">${arDigits(s.today || 0)} طلب جديد اليوم</span></div>
  <div class="tiles">${tile(T.new || 0, 'بانتظار القبول', 'pending', 'hot')}${tile(T.prepare || 0, 'جاهزة للتجهيز', 'accepted', 'hot')}${tile(T.ship || 0, 'في الشحن', 'shipped', '')}${tile(T.pay || 0, 'بانتظار تحقق الدفع', 'all', '')}</div>`;
  const recent = (s.recent || []).length ? `<div class="card"><div class="h2"><span>آخر الطلبات</span></div>${s.recent.map((o) => `<a class="row between" href="#/order/${o.id}" style="padding:8px 0;border-top:1px solid var(--line);color:inherit"><span class="sub">${esc(o.customer)} · ${dateAr(o.created_at)}</span><span><b class="ltr">${o.code}</b> ${pill(STATUS[o.status][0], STATUS[o.status][1])}</span></a>`).join('')}</div>` : '';
  return `${welcome}${todo}<div class="card"><div class="sub">إجمالي المبيعات (طلبات مستلمة)</div><div class="bigmoney" style="text-align:right;color:var(--tx)">${money(s.sales)}</div></div>
  <div class="card"><div class="h2"><span>الطلبات حسب الحالة</span></div><div class="pill-row">${Object.entries(s.by_status).map(([k, v]) => `<span class="pill">${arDigits(v)} :${st[k]}</span>`).join('') || '<span class="sub">لا توجد طلبات</span>'}</div></div>
  <div class="card"><div class="h2"><span>الأكثر مبيعاً</span></div>${top && top.sold ? s.top.filter((t) => t.sold).map((t) => `<div class="row between" style="margin:6px 0"><span class="sub">${arDigits(t.sold)}</span><b>${esc(t.name)}</b></div><div class="bar"><i style="width:${Math.round((t.sold / top.sold) * 100)}%"></i></div>`).join('') : '<div class="sub">لا مبيعات بعد</div>'}</div>
  ${recent}<div class="card"><div class="h2"><span>مخزون منخفض</span><span class="${s.low.length ? 'amber' : 'green'}">${ic(s.low.length ? 'alert' : 'check')}</span></div>${s.low.length ? s.low.map((l) => `<div class="line"><b>${arDigits(l.qty)}</b><span>${esc(l.name)}</span></div>`).join('') : '<div class="sub">لا توجد منتجات منخفضة المخزون حالياً – كل الكميات كافية</div>'}</div>
  ${S.user.role === 'vendor' ? `<a class="qa" data-act="adpage" style="border-color:var(--ambbd)"><span class="ic" style="background:var(--ambbg);color:var(--amber)">${ic('mega')}</span><div class="grow"><b>اعلن عن متجرك لجميع المستخدمين</b><div class="sub">متجرك بغلافه وشعاره في المربع الإعلاني أعلى الواجهة الرئيسية</div></div>${ic('arrow')}</a>
  <a class="qa" href="#/vendor/settings"><span class="ic" style="background:var(--soft);color:var(--pri)">${ic('gear')}</span><div class="grow"><b>بيانات المتجر وحسابات الأرباح</b></div>${ic('arrow')}</a>` : ''}
  ${S.user.role === 'vendor' && S.user.store.pro ? `<a class="qa" data-act="vcoupons"><span class="ic" style="background:var(--vbg);color:var(--vfg)">${ic('ticket')}</span><div class="grow"><b>أكواد الخصم لعملائي</b></div>${ic('arrow')}</a>` : ''}`;
}

// ---- المنتجات ----
async function vProducts() {
  const [ps, s] = await Promise.all([api('/vendor/products'), api('/vendor/stats')]);
  return `<div class="row between" style="margin-bottom:12px"><button class="btn p sm" data-act="padd">${ic('plus')} إضافة منتج</button><div class="h2" style="margin:0"><span>منتجاتي (${arDigits(ps.length)}${s.limit ? ' / ' + arDigits(s.limit) : ''})</span>${ic('cube')}</div></div>
  ${ps.length ? ps.map((p) => `<div class="card"><div class="row"><div class="logo" style="width:62px;height:62px">${p.images[0] ? `<img src="${esc(p.images[0])}">` : ic('cube')}</div><div class="grow"><b>${esc(p.name)}</b><div class="sub">المخزون: ${arDigits(p.qty)} · ${COND[p.cond]}</div><b class="pri">${esc(p.currency)} ${nf(p.final_price)}</b> ${p.discount_pct ? pill('خصم ' + arDigits(p.discount_pct) + '%', 'no') : ''} ${p.status !== 'active' ? pill('مخفي') : ''}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn sm grow" data-act="pedit" data-id="${p.id}">${ic('pencil')} تعديل</button><button class="btn sm" data-act="ptog" data-id="${p.id}">${ic(p.status === 'active' ? 'eyeoff' : 'eye')}</button><button class="btn d sm" data-act="pdel" data-id="${p.id}">${ic('trash')}</button></div></div>`).join('') : `<div class="empty">${ic('cube')}<br>لم تضف منتجات بعد</div>`}`;
}
function productForm(p = {}) {
  PCOL = (p.colors || []).map((c) => ({ ...c })); const IMGMAX = S.user.store.pro ? S.boot.settings.images_pro : S.boot.settings.images_free;
  const imgs = p.images || []; const specs = p.specs && p.specs.length ? p.specs : [];
  return `<div class="h2"><span>${p.id ? 'تعديل منتج' : 'إضافة منتج'}</span><button class="btn ib sm" onclick="this.closest('.modal-bg').close()">${ic('x')}</button></div>
  <div class="fld"><label>صور (حتى ${arDigits(IMGMAX)})${S.user.store.pro ? ' 👑' : ''}</label>${!S.user.store.pro ? `<div class="hint sub" style="margin:-4px 0 8px">تاجر Pro يرفع حتى ${arDigits(S.boot.settings.images_pro)} صور لكل منتج</div>` : ''}<div class="imgs" id="pimgs">${imgs.map((u) => `<div class="x"><img src="${esc(u)}" data-u="${esc(u)}"><button data-act="rmimg">×</button></div>`).join('')}<div class="upl" data-act="addimg" style="width:70px;height:70px;padding:0;display:grid;place-items:center">${ic('plus')}</div></div></div>
  <div class="fld"><label>اسم المنتج</label><input class="inp" id="pn" value="${esc(p.name || '')}" placeholder="مثال: شحن 660 شدة ببجي"></div>
  <div class="fld"><label>الوصف (اختياري)</label><textarea class="inp" id="pd" placeholder="وصف مختصر للمنتج">${esc(p.description || '')}</textarea></div>
  <div class="grid2"><div class="fld"><label>الفئة</label><select class="inp" id="pc"><option value="">اختر</option>${S.boot.categories.map((c) => `<option value="${c.id}" ${p.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
  <div class="fld"><label>اللعبة / الجهة</label><input class="inp" id="pb" value="${esc(p.brand || '')}" placeholder="PUBG Mobile"></div></div>
  <div class="grid2"><div class="fld"><label>العملة</label><select class="inp" id="pcur">${S.boot.currencies.map((c) => `<option value="${c.code}" ${p.currency === c.code ? 'selected' : ''}>${esc(c.name)} (${c.code})</option>`).join('')}</select></div>
  <div class="fld"><label>الكمية المتوفرة (اتركها 0 إن كانت غير محدودة)</label><input class="inp" id="pq" type="number" min="0" value="${p.qty ?? ''}" placeholder="0"></div></div>
  <div class="row between fld"><div class="sw ${p.discount_pct ? 'on' : ''}" id="psw" data-act="psw"></div><b>مع خصم</b></div>
  <div class="fld"><label>السعر</label><input class="inp" id="pp" type="number" min="0" value="${p.price ?? ''}"></div>
  <div class="fld ${p.discount_pct ? '' : 'hide'}" id="pdw"><label>نسبة الخصم %</label><input class="inp" id="pdp" type="number" min="0" max="90" value="${p.discount_pct || ''}"><div class="hint" id="pfinal"></div></div>
  <div class="fld"><label>المواصفات</label><div id="specs">${specs.map(specRow).join('')}</div><button type="button" class="btn sm" data-act="addspec">${ic('plus')} إضافة مواصفة</button></div>
  <button class="btn p block" data-act="psave" data-id="${p.id || ''}">حفظ</button>`;
}
let PCOL = [];
const COLORS = [['أسود', '#111111'], ['أبيض', '#ffffff'], ['أحمر', '#e11d2e'], ['أزرق', '#2563eb'], ['أخضر', '#16a34a'], ['أصفر', '#facc15'], ['برتقالي', '#f97316'], ['وردي', '#ec4899'], ['بنفسجي', '#7c3aed'], ['رمادي', '#6b7280'], ['بني', '#92400e'], ['ذهبي', '#d4a017'], ['فضي', '#c0c0c0'], ['سماوي', '#06b6d4']];
function drawCols() {
  $$('#presets .sw-c').forEach((e) => e.classList.toggle('on', PCOL.some((c) => c.name === e.dataset.n)));
  const el = $('#pcols'); if (el) el.innerHTML = PCOL.map((c, i) => `<span class="pill"><span class="dotc" style="background:${esc(c.hex)}"></span> ${esc(c.name)} <b data-act="rmcol" data-i="${i}" style="cursor:pointer">×</b></span>`).join('') || '<span class="sub">بدون ألوان — المنتج بلون واحد</span>';
}
H.prcol = (el) => { const i = PCOL.findIndex((c) => c.name === el.dataset.n); if (i >= 0) PCOL.splice(i, 1); else PCOL.push({ name: el.dataset.n, hex: el.dataset.h }); drawCols(); };
H.rmcol = (el) => { PCOL.splice(Number(el.dataset.i), 1); drawCols(); };
H.addcol = () => { const n = val('cnamec'); if (!n) return toast('اكتب اسم اللون', true); if (PCOL.length >= 12) return toast('الحد 12 لوناً', true); PCOL.push({ name: n, hex: val('ccolor') }); $('#cnamec').value = ''; drawCols(); };
const specRow = (s = {}) => `<div class="row spec" style="margin-bottom:8px"><button type="button" class="btn ib" data-act="rmspec">${ic('x')}</button><input class="inp sk" placeholder="اسم المواصفة" value="${esc(s.k || '')}"><input class="inp sv" placeholder="قيمة المواصفة" value="${esc(s.v || '')}"></div>`;
H.padd = async () => { const s = await api('/vendor/stats'); if (s.limit && s.products >= s.limit) return toast(`وصلت للحد (${s.limit} منتج). رقِّ إلى Pro`, true); window._pm = modal(productForm()); wirePF(); };
H.pedit = async (el) => { const ps = await api('/vendor/products'); window._pm = modal(productForm(ps.find((p) => p.id === Number(el.dataset.id)))); wirePF(); };
function wirePF() { drawCols(); const f = () => { const p = Number(val('pp')), d = Number($('#psw').classList.contains('on') ? val('pdp') : 0); const e = $('#pfinal'); if (e) e.textContent = p ? `السعر النهائي: ${nf(p * (1 - d / 100))}` : ''; }; ['pp', 'pdp'].forEach((i) => { const e = $('#' + i); e && e.addEventListener('input', f); }); f(); }
H.psw = (el) => { el.classList.toggle('on'); $('#pdw').classList.toggle('hide', !el.classList.contains('on')); wirePF(); };
H.pcond = (el) => { $$('#pcond .btn').forEach((b) => { b.style.cssText = ''; b.classList.remove('o'); }); el.classList.add('o'); el.style.cssText = 'border-color:var(--pri);color:var(--pri)'; };
H.addspec = () => $('#specs').insertAdjacentHTML('beforeend', specRow());
H.rmspec = (el) => el.closest('.spec').remove();
H.rmimg = (el) => el.closest('.x').remove();
H.addimg = async (el) => { const mx = S.user.store.pro ? S.boot.settings.images_pro : S.boot.settings.images_free; if ($$('#pimgs .x').length >= mx) return toast(S.user.store.pro ? `الحد ${mx} صور` : `الحد ${mx} صور — رقِّ إلى Pro لرفع ${S.boot.settings.images_pro} صور`, true); const u = await pickImage(); if (u) el.insertAdjacentHTML('beforebegin', `<div class="x"><img src="${esc(u)}" data-u="${esc(u)}"><button data-act="rmimg">×</button></div>`); };
H.psave = async (el) => {
  const cond = ($('#pcond .btn.o') || {}).dataset; const on = $('#psw').classList.contains('on');
  const body = { name: val('pn'), description: val('pd'), category_id: Number(val('pc')) || null, brand: val('pb'), cond: cond ? cond.v : 'new', currency: val('pcur'), qty: Number(val('pq')), has_discount: on, discount_pct: Number(val('pdp')), price: Number(val('pp')), shipping_fee: Number(val('psh')),
    specs: $$('.spec').map((r) => ({ k: $('.sk', r).value, v: $('.sv', r).value })), images: $$('#pimgs img').map((i) => i.dataset.u), colors: PCOL };
  if (el.dataset.id) await put('/vendor/products/' + el.dataset.id, body); else await post('/vendor/products', body);
  window._pm.close(); await refreshMe(); toast('تم الحفظ'); render();
};
H.ptog = async (el) => { await post(`/vendor/products/${el.dataset.id}/toggle`); render(); };
H.pdel = async (el) => { if (await confirmBox('حذف المنتج نهائياً؟')) { await del('/vendor/products/' + el.dataset.id); await refreshMe(); render(); } };

// ---- الطلبات ----
let VF = 'pending';
async function vOrders() {
  const os = await api('/vendor/orders'); const flt0 = VF === 'all' ? os : os.filter((o) => (VF === 'pending' ? o.status === 'pending' : o.status === VF));
  const flt = VQ ? flt0.filter((o) => (o.code + ' ' + (o.customer ? o.customer.name : '') + ' ' + (o.address.phone || '')).toLowerCase().includes(VQ.toLowerCase())) : flt0;
  return `<div class="h2"><span>طلبات المتجر</span>${ic('file')}</div>
  <div class="search" style="margin-bottom:10px">${ic('search')}<input class="inp" placeholder="ابحث برقم الطلب أو اسم العميل أو جواله" value="${esc(VQ)}" onchange="H.vq(this.value)"></div>
  <div class="tabs">${[['all', 'الكل'], ['pending', 'بانتظار القبول'], ['accepted', 'مقبول'], ['preparing', 'قيد التجهيز'], ['shipped', 'تم الشحن'], ['delivered', 'مكتمل'], ['canceled', 'ملغي']].map(([k, l]) => `<span class="tab ${VF === k ? 'on' : ''}" data-act="vf" data-k="${k}">${l}</span>`).join('')}</div>
  ${flt.length ? flt.map((o) => { const [t, c] = STATUS[o.status]; const [pt, pc] = PAYST[o.pay_status]; const nxt = { pending: ['accepted', 'قبول الطلب'], accepted: ['preparing', 'بدء التجهيز'], preparing: ['shipped', 'تم الشحن'] }[o.status];
    return `<div class="card"><div class="row between"><b class="ltr">${o.code}</b><b class="pri">${money(o.total)}</b></div>
    <div class="sub">${esc(o.customer ? o.customer.name : '')} · ${dateAr(o.created_at)}</div>
    <div class="pill-row" style="margin:8px 0">${pill(t, c)}${pill(pt, pc)}</div>
    ${o.items.map((i) => `<div class="sub">• ${esc(i.name)} × ${arDigits(i.qty)}</div>`).join('')}
    <div class="sub">${ic('pin')} ${esc(o.address.city)} – ${esc(o.address.details)} · <span class="ltr">${esc(o.address.phone)}</span></div>
    <div class="row" style="margin:6px 0"><a class="btn sm" href="tel:${esc(o.address.phone)}">${ic('phone')} اتصال بالعميل</a><a class="btn sm" href="https://wa.me/${esc(String(o.address.phone || '').replace(/\D/g, ''))}" target="_blank" rel="noopener">واتساب</a></div>
    ${o.status === 'canceled' && o.cancel_reason ? `<div class="note" style="background:var(--redbg);color:var(--red)">سبب الإلغاء: ${esc(o.cancel_reason)}</div>` : ''}${S.user.role === 'staff' ? '' : `<div class="line"><b class="green">${money(o.vendor_net)}</b><span>صافي مستحقاتك (بعد العمولة ${money(o.commission)})</span></div>`}
    <div class="row">${nxt ? `<button class="btn p grow sm" data-act="vst" data-id="${o.id}" data-s="${nxt[0]}" ${nxt[0] !== 'accepted' && o.pay_status !== 'verified' ? 'disabled' : ''}>${nxt[1]}</button>` : ''}${['pending', 'accepted'].includes(o.status) ? `<button class="btn d sm" data-act="vst" data-id="${o.id}" data-s="canceled">رفض/إلغاء</button>` : ''}<a class="btn sm" href="#/order/${o.id}">${ic('eye')}</a></div>
    ${nxt && nxt[0] !== 'accepted' && o.pay_status !== 'verified' ? '<div class="sub" style="margin-top:6px">بانتظار اعتماد الإدارة للدفع قبل التجهيز</div>' : ''}</div>`; }).join('') : `<div class="empty">${ic('file')}<br>لا توجد طلبات</div>`}`;
}
let VQ = '';
H.vq = (v) => { VQ = String(v || '').trim(); render(); };
H.vfgo = (el) => { VF = el.dataset.k; VQ = ''; };
H.vf = (el) => { VF = el.dataset.k; render(); };
H.vst = async (el) => { let reason; if (el.dataset.s === 'canceled') { reason = await askReason('سبب رفض/إلغاء الطلب', true, 'سيصل السبب للعميل في إشعار على جهازه.'); if (!reason) return; } await post(`/vendor/orders/${el.dataset.id}/status`, { status: el.dataset.s, reason }); toast('تم التحديث'); render(); };

// ---- المحفظة ----

// ---- الموظفون (Pro) ----
async function vStaff() {
  const d = await api('/vendor/staff');
  if (!d.pro) return `<div class="walletbox" style="text-align:center"><div class="logo" style="margin:0 auto 10px;width:60px;height:60px;background:#fff;color:var(--amber)">${ic('users')}</div><div class="h1">إضافة موظفين</div><div class="sub">ميزة حصرية لتجّار Pro: أنشئ حسابات لموظفيك لإدارة المنتجات والطلبات.</div></div><a class="btn a block" href="#/vendor?tab=pro">${ic('crown')} الترقية إلى Pro</a>`;
  return `<div class="h2"><span>فريق العمل (${arDigits(d.staff.length)} / ${arDigits(d.limit)})</span>${ic('users')}</div>
  <div class="note">الموظف يدخل بحسابه الخاص ويستطيع إدارة المنتجات والطلبات فقط — ولا يرى المحفظة ولا السحب ولا الإعدادات. يتوقف حسابه تلقائياً إذا انتهى اشتراك Pro.</div>
  <form data-submit="staffadd" class="card"><div class="h2"><span>إضافة موظف</span>${ic('user2')}</div>
    <div class="fld"><input class="inp" name="name" placeholder="اسم الموظف" required></div><div class="fld"><input class="inp ltr" name="email" type="email" placeholder="البريد الإلكتروني" required></div>
    <div class="fld"><input class="inp ltr" name="phone" placeholder="رقم الجوال"></div><div class="fld"><input class="inp ltr" name="password" type="text" placeholder="كلمة مرور (6 أحرف على الأقل)" required minlength="6"></div>
    <button class="btn p block" ${d.staff.length >= d.limit ? 'disabled' : ''}>إضافة الموظف</button></form>
  ${d.staff.map((u) => `<div class="card row between"><div><b>${esc(u.name)}</b><div class="sub ltr" style="text-align:right">${esc(u.email)} ${esc(u.phone || '')}</div></div><button class="btn d sm" data-act="staffdel" data-id="${u.id}">${ic('trash')}</button></div>`).join('') || '<div class="empty">لا يوجد موظفون بعد</div>'}`;
}
H.staffadd = async (f) => { await post('/vendor/staff', fv(f)); toast('تمت إضافة الموظف'); render(); };
H.staffdel = async (el) => { if (await confirmBox('حذف حساب الموظف؟')) { await del('/vendor/staff/' + el.dataset.id); render(); } };

// ---- Pro ----
async function vPro() {
  const p = await api('/vendor/pro'); const pl = S.boot.settings.pro_plans; const b = S.boot.settings;
  const F = (icn, t, y, n) => `<div class="feat"><div class="ic">${ic(icn)}</div><div><b>${t}</b><div class="l y">${ic('check')} ${y}</div><div class="l n">${ic('x')} ${n}</div></div></div>`;
  return `<div class="walletbox" style="background:linear-gradient(160deg,var(--h1),var(--h2))"><div class="row"><div class="logo" style="width:62px;height:62px;background:linear-gradient(180deg,#ffc83d,#f0a91d);color:#2a1a00">${ic('crown')}</div><div><div class="h1" style="margin:0">🏆 Pro تاجر</div><div class="sub" style="color:var(--hero-tx)">ارفع متجرك لمستوى أعلى — منتجات غير محدودة، شارة ذهبية، وأولوية الظهور أمام العملاء.</div></div></div></div>
  ${p.pro ? `<div class="note g">${ic('crown')} متجرك Pro حتى ${dateAr(p.pro_until)}</div>` : ''}
  <div class="h2"><span>ماذا تكسب مع تاجر Pro؟</span><span class="amber">${ic('sparkles')}</span></div>
  ${F('shield', 'حماية اسم متجرك', 'لا يستطيع أي تاجر آخر تسجيل متجر بنفس اسم متجرك', 'اسم متجرك غير محمي، وقد يسجّله غيرك')}
  ${F('star', 'اسم مميز لرابط متجرك', 'احصل على اسم خاص بك مثل @mystore يظهر في رابط متجرك ويسهل تذكره', 'رابط عادي برقم المتجر فقط')}
  ${F('cube', 'منتجات غير محدودة', 'أضف عدداً غير محدود من المنتجات لمتجرك', `حد أقصى ${arDigits(b.free_product_limit)} منتجاً فقط`)}
  ${F('crown', 'شارة ذهبية «تاجر Pro»', 'تظهر للمشترين في صفحة متجرك وبطاقات منتجاتك', 'لا شارة مميزة – يظهر كمتجر عادي')}
  ${F('rocket', 'أولوية الظهور', 'منتجاتك ومتجرك يظهران أولاً في القوائم ونتائج البحث', 'يظهر بالترتيب الزمني الطبيعي')}
  ${F('mega', 'إعلان مجاني أسبوعي', 'تحصل على إعلان مجاني أسبوعياً في المربع الإعلاني بالواجهة الرئيسية', 'الإعلان بمقابل مدفوع فقط')}
  ${F('image', `رفع ${arDigits(b.images_pro)} صور لكل منتج`, `أضف حتى ${arDigits(b.images_pro)} صور لمنتجك لعرض أفضل وزيادة المبيعات`, `${arDigits(b.images_free)} صور فقط لكل منتج`)}
  ${F('users', 'إضافة موظفين لمتجرك', `أنشئ حسابات لموظفيك (حتى ${arDigits(b.staff_limit)}) لإدارة المنتجات والطلبات دون مشاركة حسابك`, 'لا يمكنك إضافة موظفين')}
  ${F('ticket', 'نظام أكواد الخصم لعملائك', 'أنشئ أكواد خصم خاصة بمتجرك (نسبة % أو مبلغ ثابت) تُطبق على طلبات عملائك', 'لا يمكنك إنشاء أكواد خصم لمتجرك')}
  <div class="h2"><span>اختر خطتك</span></div>
  <div class="plan ${p.trial_used ? '' : 'on'}" data-act="plan" data-p="trial"><span class="badge">مجاني</span><b>تجربة مجانية</b><div class="sub">${arDigits(pl.trial.days)} أيام</div><div class="pr">مجاناً</div></div>
  <div class="plan on" data-act="plan" data-p="monthly" style="${p.trial_used ? '' : ''}"><span class="badge">الأكثر طلباً</span><b>شهري</b><div class="sub">30 يوماً</div><div class="pr ltr" style="text-align:right">${nf(pl.monthly.price)} <small>YER</small></div></div>
  <div class="plan" data-act="plan" data-p="yearly"><span class="badge">وفّر أكثر</span><b>سنوي</b><div class="sub">365 يوماً</div><div class="pr ltr" style="text-align:right">${nf(pl.yearly.price)} <small>YER</small></div></div>
  <button class="btn a block" data-act="subpro">${ic('crown')} متابعة الاشتراك</button>
  ${p.subs.length ? `<div class="sp2"></div><div class="h2"><span>اشتراكاتي</span></div>${p.subs.map((s) => `<div class="card row between"><div><b>${{ trial: 'تجربة مجانية', monthly: 'شهري', yearly: 'سنوي' }[s.plan]}</b><div class="sub">${dateAr(s.created_at)} · ${money(s.amount)}</div></div>${pill(s.status === 'approved' ? 'مفعّل' : s.status === 'pending' ? 'قيد التحقق' : 'مرفوض', s.status === 'approved' ? 'ok' : s.status === 'pending' ? 'wait' : 'no')}</div>`).join('')}` : ''}`;
}
let PLAN = 'monthly';
H.plan = (el) => { PLAN = el.dataset.p; $$('.plan').forEach((p) => p.classList.toggle('on', p === el)); };
H.subpro = async () => {
  const pl = S.boot.settings.pro_plans[PLAN];
  if (PLAN === 'trial') { await post('/vendor/pro', { plan: 'trial' }); await refreshMe(); toast('تم تفعيل التجربة المجانية 👑'); return render(); }
  const acct = S.boot.central_wallets[S.boot.settings.pro_wallet_method]; const mm = payMeta(S.boot.settings.pro_wallet_method);
  const m = modal(`<div class="h2"><span>الاشتراك في Pro</span></div><div class="note">حوّل مبلغ الاشتراك (${nf(pl.price)} ر.ي) إلى حساب المنصة، ثم أدخل مرجع العملية وأرفق الإيصال. تتحقق الإدارة ثم تُفعّل اشتراكك.</div>
  <div class="card" style="background:var(--bg2)"><div class="sub">طريقة الدفع لإدارة المنصة</div><b>${esc(mm.en)} – ${esc(mm.ar)}</b><div class="row between" style="margin-top:6px"><b class="ltr" style="font-size:20px">${esc(acct || '—')}</b>${acct ? `<button class="btn sm" data-act="cp" data-v="${esc(acct)}">${ic('copy')}</button>` : ''}</div></div>
  <div class="fld"><label>رقم مرجع عملية التحويل *</label><input class="inp ltr" id="pref"></div><div class="fld"><label>إيصال التحويل *</label>${uploader('prc', 'اختيار صورة الإيصال')}</div>
  <button class="btn a block" id="ok">إرسال طلب الاشتراك (${nf(pl.price)} ر.ي) ${ic('crown')}</button>`);
  $('#ok', m).onclick = () => guard(async () => { await post('/vendor/pro', { plan: PLAN, method: S.boot.settings.pro_wallet_method, ref: val('pref'), receipt: val('prc') }); m.remove(); toast('أُرسل الطلب للتحقق'); render(); });
};

// ---- الإعلانات ----
H.adpage = async () => {
  const d = await api('/vendor/ads'); const pro = S.user.store.pro;
  const m = modal(`<div class="h2"><span>الإعلان في المربع الإعلاني</span><button class="btn ib sm" onclick="this.closest('.modal-bg').close()">${ic('x')}</button></div>
  <div class="note">التاجر يحوّل مبلغ الإعلان إلى محفظة المنصة ويرسل مرجع العملية أو الإيصال — تتحقق الإدارة ثم تفعّل الإعلان. يظهر متجرك بغلافه وشعاره أعلى الواجهة الرئيسية طوال المدة.</div>
  ${pro ? `<button class="btn a block" id="free" style="margin-bottom:12px">${ic('gift')} إعلان مجاني هذا الأسبوع (Pro)</button>` : ''}
  <div class="card"><div class="h2"><span>أسعار الإعلان (بعملة المنصة)</span></div>
  <div class="row"><div class="plan grow ${'on'}" data-act="adplan" data-p="weekly" style="margin:0"><b>أسبوع</b><div class="pr ltr" style="font-size:20px">${nf(d.prices.weekly)}</div></div><div class="plan grow" data-act="adplan" data-p="monthly" style="margin:0"><b>شهر</b><div class="pr ltr" style="font-size:20px">${nf(d.prices.monthly)}</div></div></div>
  <div class="sp"></div><div class="fld"><label>رقم مرجع التحويل</label><input class="inp ltr" id="aref"></div><div class="fld"><label>الإيصال</label>${uploader('arc', 'اختيار صورة الإيصال')}</div><button class="btn p block" id="ok">إرسال طلب الإعلان</button></div>
  ${d.ads.length ? d.ads.map((a) => `<div class="card row between"><div><b>${a.free ? 'مجاني' : { weekly: 'أسبوعي', monthly: 'شهري' }[a.plan]}</b><div class="sub">${dateAr(a.created_at)}${a.ends ? ' · حتى ' + dateAr(a.ends) : ''}</div></div>${pill(a.status === 'approved' ? 'نشط' : a.status === 'pending' ? 'قيد المراجعة' : 'مرفوض', a.status === 'approved' ? 'ok' : a.status === 'pending' ? 'wait' : 'no')}</div>`).join('') : ''}`);
  window._adp = 'weekly';
  if ($('#free', m)) $('#free', m).onclick = () => guard(async () => { await post('/vendor/ads', { free: true }); m.remove(); toast('أُرسل طلب الإعلان المجاني'); });
  $('#ok', m).onclick = () => guard(async () => { await post('/vendor/ads', { plan: window._adp, method: S.boot.settings.pro_wallet_method, ref: val('aref'), receipt: val('arc') }); m.remove(); toast('أُرسل طلب الإعلان'); });
};
H.adplan = (el) => { window._adp = el.dataset.p; $$('[data-act=adplan]').forEach((p) => p.classList.toggle('on', p === el)); };

// ---- كوبونات التاجر ----
H.vcoupons = async () => {
  const l = await api('/vendor/coupons');
  const m = modal(`<div class="h2"><span>أكواد الخصم لعملائي</span><button class="btn ib sm" onclick="this.closest('.modal-bg').close()">${ic('x')}</button></div>${couponForm('vcpsave')}
  ${l.map((c) => `<div class="card row between"><div><b class="ltr">${esc(c.code)}</b><div class="sub">${c.type === 'percent' ? arDigits(c.value) + '%' : money(c.value)} · استُخدم ${arDigits(c.used)}${c.max_uses ? '/' + arDigits(c.max_uses) : ''}</div></div><div class="row"><button class="btn sm" data-act="cptog" data-id="${c.id}" data-r="v">${c.active ? 'إيقاف' : 'تفعيل'}</button><button class="btn d sm" data-act="cpdel" data-id="${c.id}" data-r="v">${ic('trash')}</button></div></div>`).join('')}`);
  window._cm = m;
};
function couponForm(act) {
  return `<div class="card"><div class="fld"><label>الكود</label><input class="inp ltr" id="ccode" placeholder="EID10"></div>
  <div class="grid2"><div class="fld"><label>النوع</label><select class="inp" id="ctype"><option value="percent">نسبة مئوية %</option><option value="fixed">مبلغ ثابت</option></select></div><div class="fld"><label>القيمة</label><input class="inp" id="cval" type="number"></div></div>
  <div class="grid2"><div class="fld"><label>أقصى عدد استخدام (0 = بلا حد)</label><input class="inp" id="cmax" type="number" value="0"></div><div class="fld"><label>تاريخ الانتهاء</label><input class="inp" id="cexp" type="date"></div></div>
  <button class="btn p block" data-act="${act}">إنشاء الكوبون ${ic('ticket')}</button></div>`;
}
H.vcpsave = async () => { await post('/vendor/coupons', { code: val('ccode'), type: val('ctype'), value: Number(val('cval')), max_uses: Number(val('cmax')), expires: val('cexp') }); _cm.close(); toast('تم الإنشاء'); H.vcoupons(); };

// ---- بيانات المتجر ----
route('/vendor/settings', async () => {
  if (!S.user || S.user.role !== 'vendor') return go('/');
  const s = (await api('/vendor/store')).store;
  setMain(`<div class="h2"><span>بيانات المتجر</span>${ic('store')}</div>
  <form data-submit="savestore"><div class="card"><div class="fld"><label>اسم المتجر</label><input class="inp" name="name" value="${esc(s.name)}" required></div>
  <div class="fld"><label>وصف المتجر</label><textarea class="inp" name="description">${esc(s.description || '')}</textarea></div>
  <div class="fld"><label>غلاف المتجر</label>${uploader('cover', 'رفع صورة', s.cover)}</div><div class="fld"><label>شعار المتجر</label>${uploader('logo', 'رفع صورة', s.logo)}</div>
  <div class="fld"><label>جوال المتجر</label><input class="inp ltr" name="phone" value="${esc(s.phone || '')}"></div><div class="fld"><label>واتساب</label><input class="inp ltr" name="whatsapp" value="${esc(s.whatsapp || '')}"></div>
  <div class="fld"><label>صفحات التواصل الاجتماعي (اختياري)</label><textarea class="inp ltr" name="socials">${esc(s.socials || '')}</textarea></div></div>
  <div class="card"><div class="h2"><span>حسابات استلام الأرباح</span>${ic('wallet')}</div><div class="sub" style="margin-bottom:12px">أضف رقمًا واحدًا على الأقل لتلقي أرباحك، ويمكنك حفظ عدة وسائل.</div>${window.walletAccountFields(S.boot.pay_methods, s.wallets)}</div>
  <button class="btn p block">حفظ البيانات ${ic('shield')}</button></form><div class="sp"></div><a class="btn block" href="#/store/${s.id}">عرض الصفحة العامة لمتجرك ${ic('left')}</a>`);
});
H.savestore = async (f) => {
  const b = fv(f); const wallets = {}; for (const m of S.boot.pay_methods) if (b['w_' + m.id]) wallets[m.id] = b['w_' + m.id];
  await put('/vendor/store', { ...b, wallets, cover: val('cover'), logo: val('logo') }); await refreshMe(); toast('تم حفظ بيانات المتجر');
};
// ---- مشتركات الكوبونات (تاجر/إدارة) ----
H.cptog = async (el) => { await post(`/coupons/${el.dataset.id}/toggle`); if (el.dataset.r === 'v') { _cm.close(); H.vcoupons(); } else render(); };
H.cpdel = async (el) => { if (!(await confirmBox('حذف الكوبون؟'))) return; await del('/coupons/' + el.dataset.id); if (el.dataset.r === 'v') { _cm.close(); H.vcoupons(); } else render(); };
