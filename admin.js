'use strict';
// ====== لوحة الإدارة ======
const ATABS = [['overview', 'نظرة عامة', 'grid'], ['stores', 'المتاجر', 'store'], ['users', 'المستخدمون', 'users'], ['products', 'المنتجات', 'cube'], ['cats', 'الفئات', 'tag'], ['orders', 'الطلبات', 'file'], ['ads', 'الإعلانات', 'mega'], ['pro', 'اشتراكات Pro', 'crown'], ['coupons', 'الكوبونات', 'ticket'], ['currencies', 'العملات', 'cash'], ['settings', 'الإعدادات', 'gear'], ['notify', 'الإشعارات', 'bell']];
route('/admin', async ({ q }) => {
  if (!S.user || S.user.role !== 'admin') return go('/');
  const tab = q.tab || 'overview';
  const fn = A[tab] || A.overview;
  setMain(`<div class="tabs">${ATABS.map(([k, l, i]) => `<a class="tab ${tab === k ? 'on' : ''}" href="#/admin?tab=${k}">${l} ${ic(i)}</a>`).join('')}</div>${await fn()}`);
  const on = $('.tab.on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
});
const sub = (t, i) => `<div class="h1" style="font-size:22px">${t}</div>`;
const rowAct = (act, id, extra = '') => `data-act="${act}" data-id="${id}" ${extra}`;
const A = {};

A.overview = async () => {
  const o = await api('/admin/overview');
  const T = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  return `${sub('نظرة عامة على المنصة')}<div class="grid2">${T(arDigits(o.users), 'المستخدمون')}${T(arDigits(o.stores), 'متاجر معتمدة')}${T(arDigits(o.products), 'المنتجات')}${T(arDigits(o.orders), 'إجمالي الطلبات')}${T(money(o.sales), 'قيمة الطلبات المكتملة')}</div>
  <div class="sp2"></div>${o.pending_stores ? `<a class="qa" href="#/admin?tab=stores"><span class="ic" style="background:var(--ambbg);color:var(--amber)">${ic('store')}</span><div class="grow"><b>${arDigits(o.pending_stores)} متجر بانتظار الموافقة</b></div>${ic('arrow')}</a>` : ''}`;
};
const STS = { approved: ['معتمد', 'ok'], pending: ['قيد المراجعة', 'wait'], rejected: ['مرفوض', 'no'], suspended: ['موقوف', 'no'] };
A.stores = async () => {
  const l = await api('/admin/stores');
  return `${sub('الموافقة على المتاجر')}${l.map((s) => `<div class="card"><div class="row between"><b style="font-size:17px">${esc(s.name)}</b><div class="pill-row">${s.pro ? pill('Pro', 'pro') : ''}${pill(...STS[s.status])}</div></div>
    <div class="sub">${esc(s.owner)} · ${esc(s.owner_phone || '')}</div><div class="sub ltr" style="text-align:right">${esc(s.email)}</div><div class="sub">${dateAr(s.created_at)} · المتاح ${money(s.available)} · المعلق ${money(s.pending)}</div>
    <div class="sub">المحافظ: ${Object.entries(s.wallets).map(([k, v]) => `${payMeta(k).ar}: <span class="ltr">${esc(v)}</span>`).join(' · ')}</div>
    <div class="row wrap" style="margin-top:10px">${s.status !== 'approved' ? `<button class="btn g sm" ${rowAct('stst', s.id, 'data-s="approved"')}>${ic('check')} اعتماد</button>` : ''}${s.status !== 'rejected' && s.status !== 'approved' ? `<button class="btn d sm" ${rowAct('stst', s.id, 'data-s="rejected"')}>${ic('x')} رفض</button>` : ''}${s.status === 'approved' ? `<button class="btn d sm" ${rowAct('stst', s.id, 'data-s="suspended"')}>إيقاف</button>` : ''}</div></div>`).join('') || '<div class="empty">لا توجد متاجر</div>'}`;
};
H.stst = async (el) => { await post(`/admin/stores/${el.dataset.id}/status`, { status: el.dataset.s }); render(); };
A.users = async () => {
  const l = await api('/admin/users');
  return `${sub('إدارة المستخدمين')}${l.map((u) => `<div class="card row between"><div><b>${esc(u.name)}</b> ${pill({ admin: 'مدير', vendor: 'تاجر', staff: 'موظف', customer: 'عميل' }[u.role], u.role === 'vendor' ? 'pro' : '')}<div class="sub ltr" style="text-align:right">${esc(u.email)} · ${esc(u.phone || '')}</div></div>${u.role !== 'admin' ? `<button class="btn sm ${u.status === 'active' ? 'd' : 'g'}" ${rowAct('ust', u.id, `data-s="${u.status === 'active' ? 'suspended' : 'active'}"`)}>${u.status === 'active' ? 'إيقاف' : 'تفعيل'}</button>` : ''}</div>`).join('')}`;
};
H.ust = async (el) => { await post(`/admin/users/${el.dataset.id}/status`, { status: el.dataset.s }); render(); };
A.products = async () => {
  const l = await api('/admin/products');
  return `${sub('إدارة المنتجات')}${l.map((p) => `<div class="card row between"><div class="row"><div class="logo">${p.images[0] ? `<img src="${esc(p.images[0])}">` : ic('cube')}</div><div><b>${esc(p.name)}</b><div class="sub">${esc(p.store_name)} · ${esc(p.currency)} ${nf(p.final_price)} · ${arDigits(p.qty)}</div>${p.status !== 'active' ? pill('مخفي') : ''}</div></div><div class="row"><button class="btn sm" ${rowAct('aptog', p.id)}>${ic(p.status === 'active' ? 'eyeoff' : 'eye')}</button><button class="btn d sm" ${rowAct('apdel', p.id)}>${ic('trash')}</button></div></div>`).join('') || '<div class="empty">لا توجد منتجات</div>'}`;
};
H.aptog = async (el) => { await post(`/admin/products/${el.dataset.id}/toggle`); render(); };
H.apdel = async (el) => { if (await confirmBox('حذف المنتج؟')) { await del('/admin/products/' + el.dataset.id); render(); } };
A.cats = async () => {
  const l = await api('/admin/categories');
  return `${sub('إدارة الفئات')}<div class="card"><input class="inp" id="cn" placeholder="اسم الفئة الجديدة"><div class="sp"></div><button class="btn p block" data-act="catadd">إضافة</button></div>
  ${l.map((c) => `<div class="card row between"><div class="grow"><input class="inp" id="cn_${c.id}" value="${esc(c.name)}"></div><button class="btn sm" ${rowAct('catsave', c.id)}>${ic('check')}</button><button class="btn d sm" ${rowAct('catdel', c.id)}>${ic('trash')}</button></div>`).join('')}`;
};
H.catadd = async () => { await post('/admin/categories', { name: val('cn') }); S.boot = await api('/bootstrap'); render(); };
H.catsave = async (el) => { const i = el.dataset.id; await put('/admin/categories/' + i, { name: val('cn_' + i) }); S.boot = await api('/bootstrap'); toast('تم الحفظ'); };
H.catdel = async (el) => { if (await confirmBox('حذف الفئة؟')) { await del('/admin/categories/' + el.dataset.id); S.boot = await api('/bootstrap'); render(); } };
A.orders = async () => {
  const l = await api('/admin/orders');
  return `${sub('إدارة الطلبات')}${l.map((o) => { const [t, c] = STATUS[o.status]; const [pt, pc] = PAYST[o.pay_status];
    return `<div class="card"><div class="row between"><b class="ltr">${o.code}</b><b class="pri">${money(o.total)}</b></div><div class="sub">${esc(o.store_name)} ← ${esc(o.customer ? o.customer.name : '')} · ${dateAr(o.created_at)}</div><div class="pill-row" style="margin:6px 0">${pill(t, c)}${pill(pt, pc)}</div>
    <div class="row"><select class="inp" id="os_${o.id}" style="padding:8px">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><button class="btn p sm" ${rowAct('aost', o.id)}>تحديث</button><a class="btn sm" href="#/order/${o.id}">${ic('eye')}</a></div></div>`; }).join('') || '<div class="empty">لا توجد طلبات</div>'}`;
};
H.aost = async (el) => { await post(`/admin/orders/${el.dataset.id}/status`, { status: val('os_' + el.dataset.id) }); toast('تم'); render(); };
const planAr = { trial: 'تجربة', monthly: 'شهري', yearly: 'سنوي', weekly: 'أسبوعي' };
A.ads = async () => {
  const l = await api('/admin/ads'); const pr = S.boot.settings.ad_prices;
  return `<div class="h1" style="font-size:22px">الإعلانات المدفوعة — المربع الإعلاني</div><div class="note">التاجر يحوّل مبلغ الإعلان إلى محفظة المنصة ويرسل مرجع العملية — تحقق ثم اضغط «تفعيل». ووضع المتجر بغلافه وشعاره في المربع الإعلاني أعلى الواجهة الرئيسية طوال المدة.</div>
  <div class="card"><div class="h2"><span>أسعار الإعلان (بعملة المنصة)</span></div><div class="grid2"><div class="fld"><label>أسبوع</label><input class="inp" id="adw" type="number" value="${pr.weekly}"></div><div class="fld"><label>شهر</label><input class="inp" id="adm" type="number" value="${pr.monthly}"></div></div><button class="btn p sm" data-act="adprices">حفظ الأسعار</button></div>
  <div class="h2"><span>الطلبات</span></div>${l.map((a) => `<div class="card"><div class="row between"><b>${esc(a.store_name)}</b>${pill(a.status === 'approved' ? 'نشط' : a.status === 'pending' ? 'قيد المراجعة' : 'مرفوض', a.status === 'approved' ? 'ok' : a.status === 'pending' ? 'wait' : 'no')}</div><div class="sub">${a.free ? 'إعلان مجاني (Pro)' : planAr[a.plan] + ' · ' + money(a.amount)} · ${dateAr(a.created_at)}</div>${a.ref ? `<div class="sub">المرجع: <span class="ltr">${esc(a.ref)}</span></div>` : ''}
  ${a.status === 'pending' ? `<div class="row" style="margin-top:8px"><button class="btn g sm grow" ${rowAct('adok', a.id)}>${ic('check')} تفعيل</button>${a.receipt ? `<a class="btn sm" href="${esc(a.receipt)}" target="_blank">${ic('image')}</a>` : ''}<button class="btn d sm" ${rowAct('adno', a.id)}>${ic('x')}</button></div>` : ''}</div>`).join('') || '<div class="empty">لا توجد إعلانات</div>'}`;
};
H.adprices = async () => { await put('/admin/settings', { ad_prices: { weekly: Number(val('adw')), monthly: Number(val('adm')) } }); S.boot = await api('/bootstrap'); toast('تم الحفظ'); };
H.adok = async (el) => { await post(`/admin/ads/${el.dataset.id}`, { action: 'approve' }); render(); };
H.adno = async (el) => { await post(`/admin/ads/${el.dataset.id}`, { action: 'reject' }); render(); };
A.pro = async () => {
  const l = await api('/admin/pro'); const wait = l.filter((s) => s.status === 'pending');
  return `<div class="h1" style="font-size:22px">اشتراكات «تاجر Pro»</div><div class="note">التجار يطلبون الاشتراك ويحوّلون المبلغ إلى محفظة المنصة ويرسلون مرجع العملية أو الإيصال — تحقق من التحويل في حسابك ثم اضغط «تفعيل الاشتراك» ليصبح التاجر Pro (عمولة ${arDigits(S.boot.settings.pro_commission_pct)}% بدل ${arDigits(S.boot.settings.commission_pct)}% + شارة ذهبية + أولوية الظهور).</div>
  <div class="h2"><span>طلبات بانتظار التحقق (${arDigits(wait.length)})</span></div>${wait.map((s) => `<div class="card"><div class="row between"><b>${esc(s.store_name)}</b><b class="pri">${money(s.amount)}</b></div><div class="sub">${planAr[s.plan]} · ${esc(payMeta(s.method).ar)} · <span class="ltr">${esc(s.ref)}</span></div><div class="row" style="margin-top:8px"><button class="btn g sm grow" ${rowAct('prok', s.id)}>${ic('check')} تفعيل الاشتراك</button>${s.receipt ? `<a class="btn sm" href="${esc(s.receipt)}" target="_blank">${ic('image')}</a>` : ''}<button class="btn d sm" ${rowAct('prno', s.id)}>${ic('x')}</button></div></div>`).join('') || '<div class="empty">لا توجد طلبات اشتراك معلقة</div>'}
  <div class="h2"><span>الاشتراكات المعالجة (${arDigits(l.length - wait.length)})</span></div>${l.filter((s) => s.status !== 'pending').map((s) => `<div class="card row between"><div><b>${esc(s.store_name)}</b><div class="sub">${planAr[s.plan]} · ${dateAr(s.created_at)} · ${money(s.amount)}</div></div>${pill(s.status === 'approved' ? 'مفعّل' : 'مرفوض', s.status === 'approved' ? 'ok' : 'no')}</div>`).join('')}`;
};
H.prok = async (el) => { await post(`/admin/pro/${el.dataset.id}`, { action: 'approve' }); render(); };
H.prno = async (el) => { await post(`/admin/pro/${el.dataset.id}`, { action: 'reject' }); render(); };
A.coupons = async () => {
  const l = await api('/admin/coupons'); const stores = (await api('/admin/stores')).filter((s) => s.status === 'approved');
  return `<div class="h1" style="font-size:22px">الكوبونات — خصومات تنشئها الإدارة لأي متجر</div><div class="note">أنشئ كود خصم (نسبة % أو مبلغ ثابت) لكل متاجر المنصة أو لمتجر واحد فقط، مع حد استخدام وتاريخ انتهاء. العميل يدخل الكود عند إتمام الطلب، ويُخصم المبلغ من الإجمالي تلقائياً، وتُحتسب عمولة المنصة بعد الخصم.</div>
  <div class="card"><div class="h2"><span>كوبون جديد</span>${ic('ticket')}</div><div class="fld"><label>المتجر</label><select class="inp" id="cst"><option value="">كل متاجر المنصة</option>${stores.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>${couponForm('acpsave')}</div>
  ${l.map((c) => `<div class="card row between"><div><b class="ltr">${esc(c.code)}</b> ${c.active ? '' : pill('موقوف')}<div class="sub">${c.type === 'percent' ? arDigits(c.value) + '%' : money(c.value)} · ${esc(c.store_name || 'كل المتاجر')} · استُخدم ${arDigits(c.used)}${c.max_uses ? '/' + arDigits(c.max_uses) : ''}${c.expires ? ' · حتى ' + c.expires : ''}</div></div><div class="row"><button class="btn sm" data-act="cptog" data-id="${c.id}">${c.active ? 'إيقاف' : 'تفعيل'}</button><button class="btn d sm" data-act="cpdel" data-id="${c.id}">${ic('trash')}</button></div></div>`).join('')}`;
};
H.acpsave = async (el) => { await post('/admin/coupons', { code: val('ccode'), type: val('ctype'), value: Number(val('cval')), max_uses: Number(val('cmax')), expires: val('cexp'), store_id: Number(val('cst')) || null }); toast('تم الإنشاء'); render(); };
A.currencies = async () => {
  const l = await api('/admin/currencies');
  return `<div class="h1" style="font-size:22px">إدارة العملات وأسعار الصرف</div><div class="note">العملة الأساسية للمنصة هي الريال اليمني (YER) بسعر 1. سعر الصرف = كم ريالاً يمنياً يساوي وحدة واحدة من العملة.</div>
  <div class="card"><div class="fld"><input class="inp ltr" id="ccd" placeholder="الرمز (SAR)"></div><div class="fld"><input class="inp" id="cnm" placeholder="اسم العملة"></div><div class="fld"><input class="inp" id="crt" type="number" placeholder="سعر الصرف مقابل الريال اليمني"></div><button class="btn p block" data-act="curadd">إضافة / تحديث</button></div>
  ${l.map((c) => `<div class="card row between"><div><b>${esc(c.name)}</b> <span class="sub ltr">${c.code}</span></div><div class="row"><b>${nf(c.rate)}</b>${c.code !== 'YER' ? `<button class="btn sm" data-act="curedit" data-c="${c.code}" data-n="${esc(c.name)}" data-r="${c.rate}">${ic('pencil')}</button><button class="btn d sm" data-act="curdel" data-c="${c.code}">${ic('trash')}</button>` : ''}</div></div>`).join('')}`;
};
H.curadd = async () => { await post('/admin/currencies', { code: val('ccd'), name: val('cnm'), rate: Number(val('crt')) }); S.boot = await api('/bootstrap'); render(); };
H.curedit = (el) => { $('#ccd').value = el.dataset.c; $('#cnm').value = el.dataset.n; $('#crt').value = el.dataset.r; $('#ccd').scrollIntoView({ block: 'center' }); };
H.curdel = async (el) => { await del('/admin/currencies/' + el.dataset.c); S.boot = await api('/bootstrap'); render(); };
A.settings = async () => {
  const s = await api('/admin/settings');
  return `<div class="h1" style="font-size:22px">إعدادات المنصة</div>
  <div class="card">
  <div class="fld"><label>حد المنتجات للتاجر العادي</label><input class="inp" id="s_l" type="number" value="${s.free_product_limit}"></div>
  <div class="grid2"><div class="fld"><label>صور المنتج (عادي)</label><input class="inp" id="s_if" type="number" value="${s.images_free}"></div><div class="fld"><label>صور المنتج (Pro)</label><input class="inp" id="s_ip" type="number" value="${s.images_pro}"></div></div>
  <div class="fld"><label>أقصى عدد موظفين (Pro)</label><input class="inp" id="s_sl" type="number" value="${s.staff_limit}"></div>
  <div class="card"><div class="h2"><span>خطط Pro</span>${ic('crown')}</div><div class="grid2"><div class="fld"><label>التجربة (أيام)</label><input class="inp" id="s_pt" type="number" value="${s.pro_plans.trial.days}"></div><div class="fld"><label>شهري (ر.ي)</label><input class="inp" id="s_pm" type="number" value="${s.pro_plans.monthly.price}"></div></div><div class="fld"><label>سنوي (ر.ي)</label><input class="inp" id="s_py" type="number" value="${s.pro_plans.yearly.price}"></div>
  <div class="fld"><label>وسيلة دفع الاشتراكات والإعلانات</label><select class="inp" id="s_pw">${S.boot.pay_methods.map((m) => `<option value="${m.id}" ${s.pro_wallet_method === m.id ? 'selected' : ''}>${esc(m.ar)}</option>`).join('')}</select></div></div>
  <div class="card"><div class="h2"><span>حساب الخزنة المركزي للمنصة</span>${ic('bank')}</div><div class="hint sub" style="margin-bottom:10px">أرقام محافظ المنصة التي يحوّل إليها العملاء. تظهر فقط الوسائل التي سجّلها المتجر للاستلام.</div>${S.boot.pay_methods.map((m) => `<div class="fld"><label class="ltr" style="text-align:right">${esc(m.en)} – ${esc(m.ar)}</label><input class="inp ltr" id="cw_${m.id}" value="${esc(s.central_wallets[m.id] || '')}" placeholder="رقم المحفظة"></div>`).join('')}</div>
  <div class="card"><div class="fld"><label>الشروط والأحكام وسياسة الخصوصية</label><textarea class="inp" id="s_t" style="min-height:140px">${esc(s.terms)}</textarea></div></div>
  <button class="btn p block" data-act="ssave">حفظ الإعدادات</button>`;
};
H.ssave = async () => {
  const cw = {}; for (const m of S.boot.pay_methods) cw[m.id] = val('cw_' + m.id);
  await put('/admin/settings', { free_product_limit: Number(val('s_l')), images_free: Number(val('s_if')), images_pro: Number(val('s_ip')), staff_limit: Number(val('s_sl')), pro_plans: { trial: { days: Number(val('s_pt')) }, monthly: { price: Number(val('s_pm')) }, yearly: { price: Number(val('s_py')) } }, pro_wallet_method: val('s_pw'), central_wallets: cw, terms: val('s_t') });
  S.boot = await api('/bootstrap'); toast('تم حفظ الإعدادات');
};
A.notify = async () => `<div class="h1" style="font-size:22px">إرسال الإشعارات</div><div class="card"><div class="fld"><label>عنوان الإشعار</label><input class="inp" id="nt" placeholder="مثال: عرض خاص هذا الأسبوع"></div><div class="fld"><label>نص الإشعار</label><textarea class="inp" id="nb"></textarea></div><button class="btn p block" data-act="nsend">${ic('send')} إرسال لجميع المستخدمين</button><div class="hint sub" style="margin-top:8px">يصل الإشعار داخل التطبيق لكل المستخدمين النشطين.</div></div>`;
H.nsend = async () => { const r = await post('/admin/notify', { title: val('nt'), body: val('nb') }); toast(`أُرسل إلى ${r.sent} مستخدم`); };
