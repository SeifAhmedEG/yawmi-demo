/* يومي - core logic (no DOM). Works in browser (window.YawmiCore) and Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YawmiCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PRIORITIES = { high: 0, medium: 1, low: 2 };
  var REMIND = ['0', '5', '10', '30', '60'];
  var HORIZON_DAYS = 30, MAX_ALARMS = 200;
  var CATEGORIES = ['عمل', 'دراسة', 'صحة', 'بيت', 'شخصي'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isDateKey(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; var d = new Date(s + 'T00:00:00'); return !isNaN(d) && dateKey(d) === s; }
  function isTime(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
  function toMinutes(t) { return parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3), 10); }
  function addDays(key, n) { var d = new Date(key + 'T00:00:00'); d.setDate(d.getDate() + n); return dateKey(d); }

  var counter = 0;
  function newId() { counter++; return 't' + Date.now().toString(36) + counter.toString(36) + Math.random().toString(36).slice(2, 5); }

  /** Validate + build a task. Returns {ok, task?, error?} */
  function makeTask(input) {
    var title = String(input.title || '').trim();
    if (!title) return { ok: false, error: 'اكتب عنوان المهمة' };
    if (title.length > 120) return { ok: false, error: 'العنوان طويل (أقصى 120 حرف)' };
    var date = input.date;
    if (!isDateKey(date)) return { ok: false, error: 'التاريخ غير صحيح' };
    var start = input.start || '', end = input.end || '';
    if (start && !isTime(start)) return { ok: false, error: 'وقت البداية غير صحيح' };
    if (end && !isTime(end)) return { ok: false, error: 'وقت النهاية غير صحيح' };
    if (end && !start) return { ok: false, error: 'حدد وقت البداية قبل النهاية' };
    if (start && end && toMinutes(end) <= toMinutes(start)) return { ok: false, error: 'النهاية لازم تكون بعد البداية' };
    var remind = input.remind === undefined || input.remind === null ? '' : String(input.remind);
    if (remind !== '' && REMIND.indexOf(remind) < 0) return { ok: false, error: 'وقت التذكير غير صحيح' };
    if (remind !== '' && !start) return { ok: false, error: 'حدد وقت البداية عشان التذكير يشتغل' };
    var repeat = input.repeat === 'daily' ? 'daily' : '';
    var until = isDateKey(input.until || '') ? input.until : '';
    if (until && until < date) until = date;
    var doneDates = Array.isArray(input.doneDates) ? input.doneDates.filter(isDateKey).filter(function (k, i, a) { return a.indexOf(k) === i; }).sort() : [];
    var priority = PRIORITIES.hasOwnProperty(input.priority) ? input.priority : 'medium';
    var category = CATEGORIES.indexOf(input.category) >= 0 ? input.category : 'شخصي';
    return {
      ok: true,
      task: {
        id: input.id || newId(), title: title, date: date, start: start, end: end,
        priority: priority, category: category, note: String(input.note || '').slice(0, 500),
        done: repeat ? false : !!input.done, createdAt: input.createdAt || Date.now(),
        remind: remind, repeat: repeat, until: repeat ? until : '', doneDates: repeat ? doneDates : []
      }
    };
  }

  /** Sort: timed tasks by start, then untimed by priority, done last. */
  function sortTasks(list) {
    return list.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      var at = a.start ? toMinutes(a.start) : 9999, bt = b.start ? toMinutes(b.start) : 9999;
      if (at !== bt) return at - bt;
      if (PRIORITIES[a.priority] !== PRIORITIES[b.priority]) return PRIORITIES[a.priority] - PRIORITIES[b.priority];
      return a.createdAt - b.createdAt;
    });
  }

  function occursOn(t, key) {
    if (t.repeat === 'daily') return key >= t.date && (!t.until || key <= t.until);
    return t.date === key;
  }
  function isDoneOn(t, key) { return t.repeat === 'daily' ? (t.doneDates || []).indexOf(key) >= 0 : !!t.done; }
  /** Tasks shown on a day. Daily tasks appear as per-day views with their own done flag. */
  function tasksFor(tasks, key) {
    return sortTasks(tasks.filter(function (t) { return occursOn(t, key); })
      .map(function (t) { return t.repeat === 'daily' ? Object.assign({}, t, { done: isDoneOn(t, key) }) : t; }));
  }
  /** Mark a task done/undone for one day. A daily task's other days are untouched. */
  function setDone(tasks, id, key, value) {
    return tasks.map(function (t) {
      if (t.id !== id) return t;
      if (t.repeat !== 'daily') return Object.assign({}, t, { done: !!value });
      var dd = (t.doneDates || []).filter(function (k) { return k !== key; });
      if (value) dd.push(key);
      return Object.assign({}, t, { doneDates: dd.sort() });
    });
  }
  /** Stop a daily task after `key` (that day still shows). */
  function stopRepeat(tasks, id, key) {
    return tasks.map(function (t) { return t.id === id && t.repeat === 'daily' ? Object.assign({}, t, { until: key < t.date ? t.date : key }) : t; });
  }

  function notifId(taskId, key) {
    var h = 7, str = taskId + '|' + key;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647;
    return h || 1;
  }
  function atOf(key, start, remindMin) {
    var d = new Date(key + 'T' + start + ':00');
    return d.getTime() - remindMin * 60000;
  }
  /** All reminders that should be armed now: next HORIZON_DAYS days, undone only, future only. */
  function reminderPlan(tasks, now) {
    var today = dateKey(new Date(now)), out = [];
    tasks.forEach(function (t) {
      if (t.remind === '' || t.remind === undefined || !t.start) return;
      for (var i = 0; i < HORIZON_DAYS; i++) {
        var key = addDays(today, i);
        if (!occursOn(t, key) || isDoneOn(t, key)) continue;
        var at = atOf(key, t.start, parseInt(t.remind, 10));
        if (at <= now) continue;
        out.push({ id: notifId(t.id, key), at: at, taskId: t.id, date: key, title: t.title, remind: parseInt(t.remind, 10), start: t.start });
      }
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.slice(0, MAX_ALARMS);
  }

  /** Find overlapping timed tasks (not done). Returns array of [idA, idB]. */
  function findConflicts(list) {
    var timed = list.filter(function (t) { return !t.done && t.start; }).map(function (t) {
      var s = toMinutes(t.start);
      return { id: t.id, s: s, e: t.end ? toMinutes(t.end) : s + 30 };
    }).sort(function (a, b) { return a.s - b.s; });
    var out = [];
    for (var i = 0; i < timed.length; i++)
      for (var j = i + 1; j < timed.length; j++) {
        if (timed[j].s < timed[i].e) out.push([timed[i].id, timed[j].id]); else break;
      }
    return out;
  }

  function progress(list) {
    var total = list.length, done = list.filter(function (t) { return t.done; }).length;
    return { total: total, done: done, percent: total ? Math.round(done * 100 / total) : 0 };
  }

  /** Next upcoming undone timed task today relative to `nowMin` (minutes since midnight). */
  function nextTask(list, nowMin) {
    var c = list.filter(function (t) { return !t.done && t.start && toMinutes(t.start) >= nowMin; });
    c.sort(function (a, b) { return toMinutes(a.start) - toMinutes(b.start); });
    return c[0] || null;
  }

  /** Move undone tasks from past days to `todayKey`. Returns {tasks, moved}. */
  function rollOver(tasks, todayKey) {
    var moved = 0;
    var out = tasks.map(function (t) {
      if (!t.done && t.repeat !== 'daily' && t.date < todayKey) { moved++; return Object.assign({}, t, { date: todayKey }); }
      return t;
    });
    return { tasks: out, moved: moved };
  }

  /** Streak: consecutive days ending today (or yesterday) with >=1 completed task. */
  function streak(tasks, todayKey) {
    var days = {};
    tasks.forEach(function (t) {
      if (t.repeat === 'daily') (t.doneDates || []).forEach(function (k) { days[k] = true; });
      else if (t.done) days[t.date] = true;
    });
    var k = todayKey, n = 0;
    if (!days[k]) k = addDays(k, -1);
    while (days[k]) { n++; k = addDays(k, -1); }
    return n;
  }

  /** Backup format v2: {v:2, tasks, settings}. settings may be null (tasks-only export). */
  function serialize(state, settings) { return JSON.stringify({ v: 2, tasks: state.tasks, settings: settings || null }); }
  /** Safe parse of stored/imported data. Drops invalid tasks. Accepts v1 (tasks-only) and v2 (tasks + settings).
      Returns {ok, tasks, dropped, settings} where settings is the raw v2 settings object or null. */
  function deserialize(str) {
    var data;
    try { data = JSON.parse(str); } catch (e) { return { ok: false, error: 'الملف غير صالح', tasks: [], settings: null }; }
    if (!data || !Array.isArray(data.tasks)) return { ok: false, error: 'الملف غير صالح', tasks: [], settings: null };
    var tasks = [], dropped = 0, seen = {};
    data.tasks.forEach(function (x) {
      var r = makeTask(x || {});
      if (r.ok && !seen[r.task.id]) { seen[r.task.id] = 1; tasks.push(r.task); } else dropped++;
    });
    var settings = null;
    if (data.v === 2 && data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)) settings = data.settings;
    return { ok: true, tasks: tasks, dropped: dropped, settings: settings };
  }

  /** Pomodoro-style timer state machine (pure; caller supplies elapsed seconds). */
  function timerTick(t, seconds) {
    var remaining = Math.max(0, t.remaining - seconds), finished = remaining === 0;
    return { remaining: remaining, finished: finished };
  }
  function fmtTimer(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  return {
    CATEGORIES: CATEGORIES, dateKey: dateKey, addDays: addDays, makeTask: makeTask, sortTasks: sortTasks,
    tasksFor: tasksFor, findConflicts: findConflicts, progress: progress, nextTask: nextTask,
    rollOver: rollOver, streak: streak, serialize: serialize, deserialize: deserialize,
    occursOn: occursOn, isDoneOn: isDoneOn, setDone: setDone, stopRepeat: stopRepeat, reminderPlan: reminderPlan, notifId: notifId,
    timerTick: timerTick, fmtTimer: fmtTimer, toMinutes: toMinutes, isTime: isTime
  };
});
