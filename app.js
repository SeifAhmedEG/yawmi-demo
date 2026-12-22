(function () {
  'use strict';
  var C = window.YawmiCore, KEY = 'yawmi.v1';
  var $ = function (id) { return document.getElementById(id); };
  var T = window.YawmiI18n.t, LANG = window.YawmiI18n.lang();
  var DAYS = [T('الأحد'), T('الاثنين'), T('الثلاثاء'), T('الأربعاء'), T('الخميس'), T('الجمعة'), T('السبت')];
  var PRI = { high: T('عالية'), medium: T('متوسطة'), low: T('منخفضة') };
  var state = { tasks: [], view: C.dateKey(new Date()), editing: null, today: C.dateKey(new Date()) };
  var today = function () { return C.dateKey(new Date()); };

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { var r = C.deserialize(raw); if (r.ok) state.tasks = r.tasks; }
    var ro = C.rollOver(state.tasks, today());
    state.tasks = ro.tasks;
    if (ro.moved) { save(); notice(T('تم نقل ') + ro.moved + T(' مهمة غير منتهية من الأيام السابقة لليوم')); }
  }
  function save() { try { localStorage.setItem(KEY, C.serialize(state, settings)); } catch (e) { notice(T('تعذر الحفظ على الجهاز')); } }
  function notice(msg) { var n = $('notice'); n.textContent = T(msg); n.hidden = !msg; }

  function render() {
    var key = state.view, d = new Date(key + 'T00:00:00');
    $('dayLabel').textContent = key === today() ? T('النهارده') : DAYS[d.getDay()];
    $('dateLabel').textContent = d.toLocaleDateString(LANG === 'en' ? 'en-US' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    var list = C.tasksFor(state.tasks, key), pr = C.progress(list);
    $('ring').style.setProperty('--p', pr.percent);
    $('pct').textContent = pr.percent + '%';
    $('sumLine').textContent = pr.total ? T('خلصت ') + pr.done + T(' من ') + pr.total : T('مفيش مهام');
    var now = new Date(), nx = key === today() ? C.nextTask(list, now.getHours() * 60 + now.getMinutes()) : null;
    $('nextLine').textContent = nx ? T('الجاية: ') + nx.title + T(' الساعة ') + fmtT(nx.start) : '';
    showRem();
    var st = C.streak(state.tasks, today());
    $('streakLine').textContent = st ? T('سلسلة ') + st + T(' يوم متتالي') : '';
    var conf = {}; C.findConflicts(list).forEach(function (p) { conf[p[0]] = conf[p[1]] = 1; });
    var ul = $('list'); ul.innerHTML = '';
    list.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'task p-' + t.priority + (t.done ? ' done' : '') + (conf[t.id] ? ' conflict' : '');
      li.dataset.id = t.id;
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = t.done;
      cb.setAttribute('aria-label', T('تم: ') + t.title); cb.className = 'tick';
      var body = document.createElement('div'); body.className = 'tbody';
      var ttl = document.createElement('div'); ttl.className = 'ttl'; ttl.textContent = t.title;
      var meta = document.createElement('div'); meta.className = 'meta';
      
      if (t.start) {
        var tr = document.createElement('bdi'); tr.className = 'range'; tr.dir = 'ltr';
        tr.textContent = fmtT(t.start) + (t.end ? ' \u2192 ' + fmtT(t.end) : ''); meta.appendChild(tr);
      }
      if (t.remind !== '' || t.repeat) {
        var rb = document.createElement('span'); rb.className = 'rem';
        rb.textContent = (t.remind !== '' ? T('تنبيه ') + (t.remind === '0' ? T('وقت المهمة') : T('قبلها ') + t.remind + T(' د')) : '') + (t.repeat ? (t.remind !== '' ? ' · ' : '') + T('كل يوم') : '');
        meta.appendChild(rb);
      }
      var rest = document.createElement('span'); rest.textContent = [T(t.category), T('أولوية ') + PRI[t.priority]].join(' · '); meta.appendChild(rest);
      if (conf[t.id]) { var w = document.createElement('span'); w.className = 'warn'; w.textContent = T('تعارض في الوقت'); meta.appendChild(w); }
      body.appendChild(ttl); body.appendChild(meta);
      if (t.note) { var nt = document.createElement('div'); nt.className = 'meta'; nt.textContent = t.note; body.appendChild(nt); }
      var btns = document.createElement('div'); btns.className = 'tbtns';
      var ed = document.createElement('button'); ed.textContent = '✎'; ed.className = 'edit'; ed.setAttribute('aria-label', T('تعديل'));
      var del = document.createElement('button'); del.textContent = '🗑'; del.className = 'del'; del.setAttribute('aria-label', T('حذف'));
      btns.appendChild(ed); btns.appendChild(del);
      li.appendChild(cb); li.appendChild(body); li.appendChild(btns); ul.appendChild(li);
    });
    $('empty').hidden = list.length > 0;
  }

  function openForm(t) {
    state.editing = t ? t.id : null;
    $('dlgTitle').textContent = t ? T('تعديل المهمة') : T('مهمة جديدة');
    $('fTitle').value = t ? t.title : ''; $('fDate').value = t ? t.date : state.view;
    $('fStart').value = t ? t.start : ''; $('fEnd').value = t ? t.end : '';
    $('fPriority').value = t ? t.priority : 'medium'; $('fCategory').value = t ? t.category : 'شخصي';
    $('fRemind').value = t ? t.remind : ''; $('fRepeat').value = t ? t.repeat : '';
    $('stopRepeatBtn').hidden = !(t && t.repeat === 'daily' && !t.until);
    $('fNote').value = t ? t.note : ''; $('formError').hidden = true;
    refreshTPs();
    $('dlg').showModal(); $('fTitle').focus();
  }

  function submit(e) {
    e.preventDefault();
    var old = state.editing ? state.tasks.filter(function (t) { return t.id === state.editing; })[0] : null;
    var r = C.makeTask({
      id: old && old.id, createdAt: old && old.createdAt, done: old && old.done,
      title: $('fTitle').value, date: $('fDate').value, start: $('fStart').value, end: $('fEnd').value,
      priority: $('fPriority').value, category: $('fCategory').value, note: $('fNote').value,
      remind: $('fRemind').value, repeat: $('fRepeat').value, until: old && old.until, doneDates: old && old.doneDates
    });
    if (!r.ok) { var er = $('formError'); er.textContent = T(r.error); er.hidden = false; return; }
    if (old) state.tasks = state.tasks.map(function (t) { return t.id === old.id ? r.task : t; });
    else state.tasks.push(r.task);
    save(); state.view = r.task.date; $('dlg').close(); render();
    if (r.task.remind !== '') ensureReminders(true); else syncReminders();
  }

  function checkNewDay() {
    var t = today();
    if (t === state.today) return;
    var wasToday = state.view === state.today;
    state.today = t;
    var ro = C.rollOver(state.tasks, t);
    state.tasks = ro.tasks;
    if (ro.moved) { save(); notice(T('يوم جديد: تم نقل ') + ro.moved + T(' مهمة غير منتهية لليوم')); }
    if (wasToday) state.view = t;
    render(); renderModules(); syncReminders();
  }
  function beep() {
    if (window.__yawmiHooks) window.__yawmiHooks.beeps++;
    try {
      var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.2; o.connect(g); g.connect(ctx.destination); o.start();
      setTimeout(function () { o.stop(); ctx.close(); }, 700);
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
  }
  // ---- Optional modules: prayer times, adhkar alerts, qibla/compass. All off by default, all computed on the device. ----
  var SKEY = 'yawmi.settings.v1', P = window.YawmiPrayer;
  var PN = { fajr: T('الفجر'), sunrise: T('الشروق'), dhuhr: T('الظهر'), asr: T('العصر'), maghrib: T('المغرب'), isha: T('العشاء') };
  var ADH = { morning: T('أذكار الصباح'), evening: T('أذكار المساء'), sleep: T('أذكار النوم') };
  function defaults() {
    return { timeFmt: defaultTimeFmt(), prayer: { on: false, city: '', lat: null, lon: null, tz: '', method: 'egypt', methodTouched: false, asr: 'standard', alerts: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false } },
      adhkar: { on: false, items: { morning: { on: false, time: '06:00' }, evening: { on: false, time: '17:30' }, sleep: { on: false, time: '22:30' } } }, qibla: { on: false } };
  }
  function defaultTimeFmt() { try { return Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ? '12' : '24'; } catch (e) { return '24'; } }
  var settings = defaults();
  /** Display only. Stored times stay 'HH:MM' (24h) so alarms never shift when the format changes. */
  function fmtT(hhmm) {
    if (!hhmm) return '';
    if (settings.timeFmt !== '12') return hhmm;
    var h = parseInt(hhmm.slice(0, 2), 10), ap = h >= 12 ? 'م' : 'ص'; h = h % 12 || 12;
    return h + ':' + hhmm.slice(3) + ' ' + T(ap);
  }
  function fmtMin(min) { return fmtT(P.fmt(min)); }
  /** Time picker that follows the 12/24h setting. The real <input type=time> stays as the hidden value holder (always HH:MM). */
  var tps = [];
  function buildTP(input, optional) {
    var box = document.createElement('div'); box.className = 'tp'; box.dir = 'ltr';
    var hs = document.createElement('select'), ms = document.createElement('select'), as = document.createElement('select');
    hs.setAttribute('aria-label', T('الساعة')); ms.setAttribute('aria-label', T('الدقيقة')); as.setAttribute('aria-label', T('ص/م'));
    [['ص', 'ص'], ['م', 'م']].forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = T(x[1]); as.appendChild(o); });
    for (var m = 0; m < 60; m++) { var om = document.createElement('option'); om.value = ('0' + m).slice(-2); om.textContent = om.value; ms.appendChild(om); }
    box.appendChild(hs); box.appendChild(ms); box.appendChild(as);
    input.hidden = true; input.parentNode.insertBefore(box, input.nextSibling);
    var tp = { input: input, hs: hs, ms: ms, as: as, optional: optional, box: box };
    function fill() {
      var is12 = settings.timeFmt === '12'; hs.innerHTML = '';
      if (optional) { var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '--'; hs.appendChild(o0); }
      for (var h = is12 ? 1 : 0; h <= (is12 ? 12 : 23); h++) { var o = document.createElement('option'); o.value = String(h); o.textContent = is12 ? String(h) : ('0' + h).slice(-2); hs.appendChild(o); }
      as.hidden = !is12;
    }
    function read() {
      var is12 = settings.timeFmt === '12';
      if (hs.value === '') { input.value = ''; return; }
      var h = parseInt(hs.value, 10); if (is12) h = (h % 12) + (as.value === 'م' ? 12 : 0);
      input.value = ('0' + h).slice(-2) + ':' + ms.value;
    }
    function write() {
      var v = input.value; fill();
      if (!v) { if (optional) hs.value = ''; else { hs.selectedIndex = 0; } ms.value = '00'; as.value = 'ص'; return; }
      var h = parseInt(v.slice(0, 2), 10); ms.value = v.slice(3);
      if (settings.timeFmt === '12') { as.value = h >= 12 ? 'م' : 'ص'; hs.value = String(h % 12 || 12); } else hs.value = String(h);
    }
    [hs, ms, as].forEach(function (el) { el.onchange = function () { read(); input.dispatchEvent(new Event('change', { bubbles: true })); }; });
    tp.write = write; tps.push(tp); write(); return tp;
  }
  function refreshTPs() { tps = tps.filter(function (t) { return document.body.contains(t.input); }); tps.forEach(function (t) { t.write(); }); }
  function loadSettings() {
    try { var r = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (r) applySettings(r); } catch (e) {}
  }
  /** Merge a raw settings object (from localStorage or an imported v2 backup) onto defaults, with validation. */
  function applySettings(r) {
    if (!r || typeof r !== 'object') return;
    var d = defaults();
    if (r.prayer && typeof r.prayer === 'object') {
      Object.assign(d.prayer, r.prayer);
      d.prayer.alerts = Object.assign(defaults().prayer.alerts, (r.prayer.alerts && typeof r.prayer.alerts === 'object') ? r.prayer.alerts : {});
      d.prayer.on = !!r.prayer.on; d.prayer.methodTouched = !!r.prayer.methodTouched;
      if (typeof r.prayer.city !== 'string') d.prayer.city = '';
      if (!P.METHODS[d.prayer.method]) d.prayer.method = 'egypt';
      if (d.prayer.asr !== 'standard' && d.prayer.asr !== 'hanafi') d.prayer.asr = 'standard';
      if (typeof r.prayer.lat !== 'number' || isNaN(r.prayer.lat)) d.prayer.lat = null;
      if (typeof r.prayer.lon !== 'number' || isNaN(r.prayer.lon)) d.prayer.lon = null;
      // Manual-location time zone: keep only a resolvable IANA zone, otherwise fall back to the device zone.
      d.prayer.tz = (typeof r.prayer.tz === 'string' && r.prayer.tz && !isNaN(P.tzOffsetHours(r.prayer.tz, C.dateKey(new Date())))) ? r.prayer.tz : '';
    }
    Object.assign(d.adhkar, { on: !!(r.adhkar || {}).on }); ['morning', 'evening', 'sleep'].forEach(function (k) { var x = ((r.adhkar || {}).items || {})[k]; if (x) d.adhkar.items[k] = { on: !!x.on, time: C.isTime(x.time) ? x.time : d.adhkar.items[k].time }; });
    d.qibla.on = !!(r.qibla || {}).on; if (r.timeFmt === '12' || r.timeFmt === '24') d.timeFmt = r.timeFmt; settings = d;
  }
  function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) { notice(T('تعذر حفظ الإعدادات')); } }
  function deviceTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }
  function getLoc() {
    var q = settings.prayer;
    if (q.city === 'manual') { if (q.lat === null || q.lon === null || isNaN(q.lat) || isNaN(q.lon) || Math.abs(q.lat) > 90 || Math.abs(q.lon) > 180) return null; return { name: T('موقع يدوي'), lat: q.lat, lon: q.lon, tz: q.tz || deviceTz() }; }
    var c = (window.YAWMI_CITIES || []).filter(function (x) { return x.n === q.city; })[0];
    return c ? { name: T(c.n), lat: c.lat, lon: c.lon, tz: c.tz } : null;
  }
  function moduleAlertsOn() {
    var a = settings.adhkar.on && ['morning', 'evening', 'sleep'].some(function (k) { return settings.adhkar.items[k].on; });
    var p = settings.prayer.on && ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].some(function (k) { return settings.prayer.alerts[k]; });
    return !!(a || p);
  }
  /** Notifications for prayer alerts (next 7 days) and adhkar alerts (next 30 days). Enabled ones only. */
  function extraPlan(now) {
    var out = [], todayKey = C.dateKey(new Date(now)), i, k;
    var loc = settings.prayer.on ? getLoc() : null;
    if (loc) for (i = 0; i < 7; i++) {
      var key = C.addDays(todayKey, i), tt = P.timesFor(key, loc, { method: settings.prayer.method, asr: settings.prayer.asr });
      if (!tt) continue;
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (n) {
        if (!settings.prayer.alerts[n] || tt[n] === null || tt[n] === undefined) return;
        var at = P.instant(key, tt[n], loc.tz); if (at <= now) return;
        out.push({ id: C.notifId('prayer-' + n, key), at: at, title: T('صلاة ') + PN[n], body: T('دخل وقت ') + PN[n] + ' (' + fmtMin(tt[n]) + T(' بتوقيت ') + loc.name + T('، بالحساب)'), extra: { kind: 'prayer', name: n, date: key } });
      });
    }
    if (settings.adhkar.on) for (i = 0; i < 30; i++) {
      var dk = C.addDays(todayKey, i);
      ['morning', 'evening', 'sleep'].forEach(function (n) {
        var it = settings.adhkar.items[n]; if (!it.on) return;
        var at = new Date(dk + 'T' + it.time + ':00').getTime(); if (at <= now) return;
        out.push({ id: C.notifId('adhkar-' + n, dk), at: at, title: ADH[n], body: T('الوقت اللي حددته: ') + fmtT(it.time), extra: { kind: 'adhkar', name: n, date: dk } });
      });
    }
    return out;
  }
  function suggestMethod(tz) {
    if (/^Africa\/Cairo/.test(tz)) return 'egypt'; if (tz === 'Asia/Riyadh') return 'makkah';
    if (/^America\//.test(tz)) return 'isna'; if (tz === 'Asia/Karachi' || tz === 'Asia/Dhaka') return 'karachi'; return 'mwl';
  }
  function renderModules() {
    var q = settings.prayer, loc = getLoc();
    $('chkPrayer').checked = q.on; $('chkAdhkar').checked = settings.adhkar.on; $('chkQibla').checked = settings.qibla.on;
    var needLoc = q.on || settings.qibla.on;
    $('locBox').hidden = !needLoc; $('prayerBox').hidden = !q.on; $('adhkarBox').hidden = !settings.adhkar.on; $('qiblaBox').hidden = !settings.qibla.on;
    $('oCity').value = q.city; $('manualLoc').hidden = q.city !== 'manual';
    $('oTz').value = q.tz || deviceTz();
    $('locNote').textContent = loc ? T('الموقع: ') + loc.name + ' (' + loc.lat.toFixed(2) + ', ' + loc.lon.toFixed(2) + T(')، من غير GPS.') : T('اختار مدينتك الأول.');
    $('oMethod').value = q.method; $('oAsr').value = q.asr;
    var tbl = $('timesTbl'); tbl.innerHTML = '';
    if (q.on) {
      // "Now" in the CITY's time zone (not the device's): the table shows the city's local day and times.
      var cn = loc ? P.cityNow(loc.tz, Date.now()) : null;
      var tt = (loc && cn) ? P.timesFor(cn.dateKey, loc, { method: q.method, asr: q.asr }) : null, nowMin = cn ? cn.min : 0, nextSet = false;
      var partial = tt && (tt.fajr === null || tt.sunrise === null || tt.isha === null);
      if (!loc) $('prayerNote').textContent = T('اختار المدينة عشان تظهر المواقيت.');
      else if (!tt) $('prayerNote').textContent = T('المواقيت مش متاحة لخط العرض ده بالطريقة المختارة.');
      else if (partial) $('prayerNote').textContent = T('محسوبة على الجهاز بطريقة: ') + T(P.METHODS[q.method].name) + T('. بعض المواقيت غير متاحة لخط العرض ده (الشمس مش بتوصل للزاوية المطلوبة).');
      else $('prayerNote').textContent = T('محسوبة على الجهاز بطريقة: ') + T(P.METHODS[q.method].name) + T('. ممكن تختلف دقيقة أو اتنين عن جدول مسجدك، راجعها.');
      ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (n) {
        var tr = document.createElement('tr'), td0 = document.createElement('td'), td1 = document.createElement('td'), td2 = document.createElement('td');
        td0.className = 'n'; td1.textContent = PN[n]; td2.className = 't'; td2.textContent = !tt ? '--:--' : (tt[n] === null ? T('غير متاح') : fmtMin(tt[n]));
        if (n !== 'sunrise') {
          var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!q.alerts[n]; cb.setAttribute('aria-label', T('تنبيه ') + PN[n]); cb.dataset.n = n; cb.className = 'palert'; td0.appendChild(cb);
        }
        if (tt && !nextSet && n !== 'sunrise' && tt[n] !== null && tt[n] >= nowMin) { tr.className = 'next'; nextSet = true; }
        tr.appendChild(td0); tr.appendChild(td1); tr.appendChild(td2); tbl.appendChild(tr);
      });
    }
    var rows = $('adhkarRows'); rows.innerHTML = '';
    if (settings.adhkar.on) ['morning', 'evening', 'sleep'].forEach(function (n) {
      var it = settings.adhkar.items[n], d = document.createElement('div'); d.className = 'arow';
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = it.on; cb.dataset.n = n; cb.className = 'achk'; cb.setAttribute('aria-label', ADH[n]);
      var sp = document.createElement('span'); sp.textContent = ADH[n];
      var tm = document.createElement('input'); tm.type = 'time'; tm.value = it.time; tm.dataset.n = n; tm.className = 'atime';
      d.appendChild(cb); d.appendChild(sp); d.appendChild(tm); rows.appendChild(d); buildTP(tm, false);
    });
    if (settings.qibla.on) {
      if (!loc) { $('qiblaLine').textContent = T('اختار مدينتك عشان تظهر القبلة.'); $('qiblaSub').textContent = ''; }
      else { var qb = P.qibla(loc.lat, loc.lon);
        $('qiblaLine').textContent = T('القبلة: ') + Math.round(qb) + T('° من الشمال (') + T(P.cardinal(qb)) + ')';
        $('qiblaSub').textContent = T('تبعد حوالي ') + P.qiblaKm(loc.lat, loc.lon) + T(' كم عن الكعبة. محسوبة بالدايرة العظمى، بالشمال الجغرافي. تنبيه: بوصلة الموبايل بتقرا الشمال المغناطيسي، والفرق عن الجغرافي بيختلف حسب المكان ومش بيتحسب هنا، فاعتبرها تقريبية.'); }
    } else stopCompass();
  }
  var comp = { on: false, handler: null, timer: null, evName: '' };
  function stopCompass() {
    if (comp.handler) { window.removeEventListener(comp.evName, comp.handler, true); comp.handler = null; }
    clearTimeout(comp.timer); comp.on = false; $('compass').hidden = true; $('compassBtn').textContent = T('شغّل البوصلة'); $('compassLine').textContent = '';
  }
  function startCompass() {
    var loc = getLoc(); if (!loc) { $('compassLine').textContent = T('اختار مدينتك الأول.'); return; }
    var target = P.qibla(loc.lat, loc.lon), got = false;
    comp.on = true; $('compassBtn').textContent = T('إيقاف البوصلة'); $('compassLine').textContent = T('بحاول أقرا حساس البوصلة...');
    function listen() {
      comp.evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      comp.handler = function (e) {
        var h = P.headingFrom(e.alpha, e.beta, e.gamma, e.webkitCompassHeading);
        if (h === null || (comp.evName === 'deviceorientation' && e.absolute !== true && typeof e.webkitCompassHeading !== 'number')) return;
        got = true; var turn = P.turnTo(h, target);
        $('compass').hidden = false; $('needle').style.transform = 'rotate(' + turn + 'deg)';
        $('compassLine').textContent = T('اتجاهك ') + Math.round(h) + '° (' + T(P.cardinal(h)) + ') · ' + (Math.abs(turn) < 5 ? T('إنت ناحية القبلة') : T('لف ') + (turn > 0 ? T('يمين ') : T('شمال ')) + Math.round(Math.abs(turn)) + '°') + T(' · القراءة بالشمال المغناطيسي، وممكن يبقى فرق بضع درجات. عاير الموبايل بحركة 8 وابعد عن المعادن.');
        window.__yawmiHooks && (window.__yawmiHooks.lastHeading = h);
      };
      window.addEventListener(comp.evName, comp.handler, true);
      comp.timer = setTimeout(function () { if (!got) { stopCompass(); $('compassLine').textContent = T('جهازك مش بيدّي قراءة بوصلة (مفيش حساس أو الإذن مقفول). اتجاه القبلة بالدرجات فوق يفضل صح.'); } }, 2500);
    }
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') DOE.requestPermission().then(function (r) { if (r === 'granted') listen(); else { stopCompass(); $('compassLine').textContent = T('إذن الحساس مرفوض.'); } }).catch(function () { stopCompass(); });
    else if (DOE) listen(); else { stopCompass(); $('compassLine').textContent = T('جهازك مش بيدّي قراءة بوصلة.'); }
  }
  function initModules() {
    loadSettings();
    var sel = $('oCity'), o0 = document.createElement('option'); o0.value = ''; o0.textContent = T('اختار المدينة...'); sel.appendChild(o0);
    (window.YAWMI_CITIES || []).forEach(function (c) { var o = document.createElement('option'); o.value = c.n; o.textContent = T(c.n); sel.appendChild(o); });
    var om = document.createElement('option'); om.value = 'manual'; om.textContent = T('مكان تاني (إحداثيات)'); sel.appendChild(om);
    Object.keys(P.METHODS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = T(P.METHODS[k].name); $('oMethod').appendChild(o); });
    // Manual-location time zone: distinct IANA zones from the city list, default = device zone.
    var tzSel = $('oTz'), seenTz = {};
    (window.YAWMI_CITIES || []).forEach(function (c) { if (!seenTz[c.tz]) { seenTz[c.tz] = 1; var o = document.createElement('option'); o.value = c.tz; o.textContent = c.tz; tzSel.appendChild(o); } });
    var dz = deviceTz();
    if (!seenTz[dz]) { var od = document.createElement('option'); od.value = dz; od.textContent = dz; tzSel.appendChild(od); }
    if (settings.prayer.tz && !seenTz[settings.prayer.tz] && settings.prayer.tz !== dz) { var os = document.createElement('option'); os.value = settings.prayer.tz; os.textContent = settings.prayer.tz; tzSel.appendChild(os); }
    tzSel.value = settings.prayer.tz || dz;
    function commit(askPerm) { saveSettings(); renderModules(); if (askPerm && moduleAlertsOn()) ensureReminders(true); else syncReminders(); }
    $('chkPrayer').onchange = function (e) { settings.prayer.on = e.target.checked; commit(false); };
    $('chkAdhkar').onchange = function (e) { settings.adhkar.on = e.target.checked; commit(false); };
    $('chkQibla').onchange = function (e) { settings.qibla.on = e.target.checked; commit(false); };
    $('oCity').onchange = function (e) {
      settings.prayer.city = e.target.value;
      var loc = getLoc(); if (loc && !settings.prayer.methodTouched) settings.prayer.method = suggestMethod(loc.tz);
      commit(false);
    };
    function manual() { var la = parseFloat($('oLat').value), lo = parseFloat($('oLon').value); settings.prayer.lat = isNaN(la) ? null : la; settings.prayer.lon = isNaN(lo) ? null : lo; commit(false); }
    $('oLat').onchange = manual; $('oLon').onchange = manual;
    $('oTz').onchange = function (e) { settings.prayer.tz = e.target.value; commit(false); };
    $('oMethod').onchange = function (e) { settings.prayer.method = e.target.value; settings.prayer.methodTouched = true; commit(false); };
    $('oAsr').onchange = function (e) { settings.prayer.asr = e.target.value; commit(false); };
    $('prayerBox').addEventListener('change', function (e) { if (e.target.classList.contains('palert')) { settings.prayer.alerts[e.target.dataset.n] = e.target.checked; commit(e.target.checked); } });
    $('adhkarBox').addEventListener('change', function (e) {
      var n = e.target.dataset.n; if (!n) return;
      if (e.target.classList.contains('achk')) settings.adhkar.items[n].on = e.target.checked;
      else if (e.target.classList.contains('atime') && C.isTime(e.target.value)) settings.adhkar.items[n].time = e.target.value;
      commit(e.target.classList.contains('achk') && e.target.checked);
    });
    $('compassBtn').onclick = function () { comp.on ? stopCompass() : startCompass(); };
    $('oLat').value = settings.prayer.lat === null ? '' : settings.prayer.lat; $('oLon').value = settings.prayer.lon === null ? '' : settings.prayer.lon;
    buildTP($('fStart'), true); buildTP($('fEnd'), true);
    $('timeFmt').value = settings.timeFmt;
    $('timeFmt').onchange = function (e) { settings.timeFmt = e.target.value; saveSettings(); refreshTPs(); render(); renderModules(); syncReminders(); };
    renderModules();
  }
  // Native reminders (Android local notifications via Capacitor). No-op in a plain browser.
  var remQueue = Promise.resolve(), remStats = { armed: 0, until: '', native: false, perm: '', inexact: false, error: '' };
  function nativeLN() {
    var cap = window.Capacitor;
    try { if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.LocalNotifications) return cap.Plugins.LocalNotifications; } catch (e) {}
    return null;
  }
  function showRem() {
    var any = state.tasks.some(function (t) { return t.remind !== ''; }) || moduleAlertsOn(), el = $('remLine');
    if (!any) { el.textContent = ''; return; }
    if (!remStats.native) el.textContent = T('التذكيرات بتشتغل في تطبيق الأندرويد بس');
    else if (remStats.error) el.textContent = T('تعذر ضبط التذكيرات');
    else if (remStats.perm === 'denied') el.textContent = T('الإشعارات مقفولة من إعدادات الموبايل');
    else el.textContent = T('تذكيرات جاهزة: ') + remStats.armed + (remStats.until ? T(' لحد ') + remStats.until + T('، افتح التطبيق قبلها عشان تتجدد') : '') + (remStats.inexact ? T(' (ممكن تتأخر دقايق)') : '');
  }
  function ensureReminders(ask) {
    var LN = nativeLN();
    if (!LN) { remStats.native = false; showRem(); return Promise.resolve(); }
    remQueue = remQueue.then(function () {
      return LN.checkPermissions().then(function (p) {
        if (p.display !== 'granted' && ask) return LN.requestPermissions();
        return p;
      }).then(function (p) { remStats.perm = p.display; });
    }).then(function () { return syncNow(LN); }).catch(function (e) { remStats.error = String(e && e.message || e); showRem(); });
    return remQueue;
  }
  function syncReminders() { return ensureReminders(false); }
  function syncNow(LN) {
    remStats.native = true; remStats.error = '';
    var now = Date.now(), plan = C.reminderPlan(state.tasks, now).map(function (p) {
      return { id: p.id, at: p.at, title: p.title, body: p.remind === 0 ? T('دلوقتي: ') + fmtT(p.start) : T('الساعة ') + fmtT(p.start) + T(' (بعد ') + p.remind + T(' دقيقة)'), extra: { taskId: p.taskId, date: p.date } };
    }).concat(extraPlan(now));
    plan.sort(function (a, b) { return a.at - b.at; }); plan = plan.slice(0, 250);
    var prevPending = []; // captured before the cancel, so a failed schedule can restore them (best-effort, once)
    return LN.getPending().then(function (pend) {
      prevPending = (pend.notifications || []).slice();
      var ids = prevPending.map(function (n) { return { id: n.id }; });
      return ids.length ? LN.cancel({ notifications: ids }) : null;
    }).then(function () {
      if (remStats.perm === 'denied' || !plan.length) { remStats.armed = 0; showRem(); return null; }
      return LN.schedule({ notifications: plan.map(function (p) {
        return { id: p.id, title: p.title, body: p.body, schedule: { at: new Date(p.at), allowWhileIdle: true }, extra: p.extra };
      }) }).then(function (res) { remStats.armed = plan.length; remStats.until = plan.length ? C.dateKey(new Date(plan[plan.length - 1].at)) : ''; remStats.inexact = !!(res && res.warning); showRem(); })
      .catch(function (e) {
        // Schedule failed midway: the old notifications are already cancelled. Restore them best-effort (once),
        // then surface the original error (remStats.error is set by the caller). No retry loop.
        var restore = prevPending.length ? LN.schedule({ notifications: prevPending }).catch(function () {}) : Promise.resolve();
        return restore.then(function () { throw e; });
      });
    });
  }
  // timer
  var tm = { remaining: 25 * 60, handle: null, last: 0 };
  function tmShow() { $('timerText').textContent = C.fmtTimer(tm.remaining); }
  function tmStop() { clearInterval(tm.handle); tm.handle = null; $('timerStart').textContent = T('ابدأ'); }
  function tmToggle() {
    if (tm.handle) return tmStop();
    if (tm.remaining === 0) tm.remaining = 25 * 60;
    tm.last = Date.now(); $('timerStart').textContent = T('إيقاف مؤقت');
    tm.handle = setInterval(function () {
      var now = Date.now(), el = Math.floor((now - tm.last) / 1000);
      if (el >= 1) { tm.remaining = C.timerTick(tm, el).remaining; tm.last += el * 1000; }
      tmShow();
      if (tm.remaining === 0) { tmStop(); beep(); notice(T('خلصت جلسة التركيز، خد استراحة 5 دقائق')); }
    }, 250);
  }

  function init() {
    var sel = $('fCategory');
    C.CATEGORIES.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = T(c); sel.appendChild(o); });
    load(); initModules(); render(); syncReminders();
    window.YawmiI18n.applyStatic();
    $('langBtn').textContent = LANG === 'en' ? 'عربي' : 'English';
    $('langBtn').onclick = function () { window.YawmiI18n.setLang(LANG === 'en' ? 'ar' : 'en'); };
    $('fab').onclick = function () { openForm(null); };
    $('cancelBtn').onclick = function () { $('dlg').close(); };
    $('form').addEventListener('submit', submit);
    $('prev').onclick = function () { state.view = C.addDays(state.view, 1 * -1); render(); };
    $('next').onclick = function () { state.view = C.addDays(state.view, 1); render(); };
    $('todayBtn').onclick = function () { state.view = today(); render(); };
    $('list').addEventListener('click', function (e) {
      var li = e.target.closest('li.task'); if (!li) return;
      var id = li.dataset.id, t = state.tasks.filter(function (x) { return x.id === id; })[0];
      if (e.target.classList.contains('tick')) { state.tasks = C.setDone(state.tasks, id, state.view, e.target.checked); save(); render(); syncReminders(); }
      else if (e.target.classList.contains('edit')) openForm(t);
      else if (e.target.classList.contains('del')) {
        if (confirm(t.repeat ? T('حذف "') + t.title + T('" وكل تكراراتها؟') : T('حذف "') + t.title + T('"؟'))) { state.tasks = state.tasks.filter(function (x) { return x.id !== id; }); save(); render(); syncReminders(); }
      }
    });
    $('stopRepeatBtn').onclick = function () {
      if (!state.editing) return;
      state.tasks = C.stopRepeat(state.tasks, state.editing, state.view); save(); $('dlg').close(); render(); syncReminders();
      notice(T('اتوقف التكرار. المهمة تفضل ظاهرة النهارده بس.'));
    };
    $('timerStart').onclick = tmToggle;
    $('timerReset').onclick = function () { tmStop(); tm.remaining = 25 * 60; tmShow(); };
    $('exportBtn').onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([C.serialize(state, settings)], { type: 'application/json' }));
      a.download = 'yawmi-backup-' + today() + '.json'; a.click();
    };
    $('importFile').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        var r = C.deserialize(String(fr.result));
        if (!r.ok) return notice(T(r.error));
        if (state.tasks.length && !confirm(T('الاستيراد هيستبدل المهام الحالية (') + state.tasks.length + T(') بـ ') + r.tasks.length + T(' مهمة. تكمل؟'))) return notice(T('اتلغى الاستيراد، مهامك زي ما هي'));
        state.tasks = r.tasks;
        if (r.settings) { applySettings(r.settings); saveSettings(); }
        save(); render(); renderModules(); syncReminders();
        notice(T('تم استيراد ') + r.tasks.length + T(' مهمة') + (r.dropped ? T(' (تجاهلت ') + r.dropped + T(' غير صالحة)') : '') + (r.settings ? T(' + الإعدادات') : ''));
      };
      fr.readAsText(f); e.target.value = '';
    };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkNewDay(); });
    window.addEventListener('focus', checkNewDay);
    setInterval(checkNewDay, 60000);
    window.__yawmi = state;
    window.__yawmiHooks = { remStats: remStats, syncReminders: syncReminders, setTimer: function (sec) { tm.remaining = sec; tmShow(); }, checkNewDay: checkNewDay, beeps: 0 };
  }
  init();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function(){});
})();
