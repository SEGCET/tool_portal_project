// Critical Path Method (CPM) calculation.
// Pure functions only: no page code here, so the maths can be tested on its own.
//
// Input: an array of rows as typed by the student:
//   { id: "A", name: "Define requirements", duration: "5", preds: "B, C" }
// Output: either { errors: [...] } or { tasks, length, paths } with the schedule.
(function () {
  var EPS = 1e-9; // tolerance for comparing decimal numbers

  function isBlankRow(row) {
    return !String(row.id || '').trim() &&
      !String(row.name || '').trim() &&
      !String(row.duration || '').trim() &&
      !String(row.preds || '').trim();
  }

  function splitPreds(text) {
    return String(text || '')
      .split(/[\s,;]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function key(id) {
    return String(id).trim().toUpperCase();
  }

  // Checks the rows and turns them into task objects.
  // Each error says which row and which field it belongs to.
  function parse(rows) {
    var errors = [];
    var tasks = [];
    var byKey = {};

    rows.forEach(function (row, index) {
      if (isBlankRow(row)) return;
      var rowNo = index + 1;
      var id = String(row.id || '').trim();
      var label = id ? 'Task ' + id : 'Row ' + rowNo;

      if (!id) {
        errors.push({ row: index, field: 'id', message: 'Row ' + rowNo + ' needs an ID (for example A, B or C).' });
      } else if (byKey[key(id)]) {
        errors.push({ row: index, field: 'id', message: 'The ID "' + id + '" is used more than once. Each task needs its own ID.' });
      }

      var durText = String(row.duration || '').trim();
      var duration = Number(durText);
      if (!durText) {
        errors.push({ row: index, field: 'duration', message: label + ' needs a duration in days.' });
      } else if (!isFinite(duration)) {
        errors.push({ row: index, field: 'duration', message: label + ' has a duration of "' + durText + '", which is not a number.' });
      } else if (duration < 0) {
        errors.push({ row: index, field: 'duration', message: label + ' has a negative duration. Durations must be 0 or more days.' });
      }

      var preds = [];
      splitPreds(row.preds).forEach(function (p) {
        if (preds.indexOf(key(p)) === -1) preds.push(key(p));
      });

      var task = {
        row: index,
        id: id,
        key: id ? key(id) : null,
        name: String(row.name || '').trim(),
        duration: duration,
        preds: preds,
        predsText: splitPreds(row.preds)
      };
      tasks.push(task);
      if (id && !byKey[key(id)]) byKey[key(id)] = task;
    });

    if (!tasks.length) {
      errors.push({ row: null, field: null, message: 'Add at least one task, or press "Load example" to see how it works.' });
    }

    // Predecessor checks need every ID, so they run after all rows are read.
    tasks.forEach(function (t) {
      var label = t.id ? 'Task ' + t.id : 'Row ' + (t.row + 1);
      t.predsText.forEach(function (p) {
        if (t.key && key(p) === t.key) {
          errors.push({ row: t.row, field: 'preds', message: label + ' lists itself in "Must finish first". A task cannot wait for itself.' });
        } else if (!byKey[key(p)]) {
          errors.push({ row: t.row, field: 'preds', message: label + ' must wait for "' + p + '", but there is no task with that ID.' });
        }
      });
    });

    return { errors: errors, tasks: tasks, byKey: byKey };
  }

  // Puts tasks in an order where every task comes after the tasks it waits for
  // (Kahn's method). Returns { order } or { cycle } if tasks wait on each other in a loop.
  function topoSort(tasks, byKey) {
    var remaining = {};
    var successors = {};
    tasks.forEach(function (t) {
      remaining[t.key] = t.preds.length;
      successors[t.key] = [];
    });
    tasks.forEach(function (t) {
      t.preds.forEach(function (p) { successors[p].push(t.key); });
    });

    var ready = tasks.filter(function (t) { return remaining[t.key] === 0; }).map(function (t) { return t.key; });
    var order = [];
    while (ready.length) {
      var k = ready.shift();
      order.push(k);
      successors[k].forEach(function (s) {
        remaining[s] -= 1;
        if (remaining[s] === 0) ready.push(s);
      });
    }

    if (order.length === tasks.length) return { order: order, successors: successors };

    // Some tasks never became ready, so there is a loop. Walk backwards through
    // the leftover tasks until one repeats, to name the exact loop.
    var leftover = tasks.filter(function (t) { return remaining[t.key] > 0; });
    var seen = [];
    var current = leftover[0].key;
    while (seen.indexOf(current) === -1) {
      seen.push(current);
      var task = byKey[current];
      current = task.preds.filter(function (p) { return remaining[p] > 0; })[0];
    }
    var loop = seen.slice(seen.indexOf(current)).reverse();
    loop.push(loop[0]);
    return { cycle: loop.map(function (k) { return byKey[k].id; }) };
  }

  // Lists every chain of critical tasks from the project start to the project end.
  function criticalPaths(tasks, byKey, successors, length) {
    var MAX_PATHS = 20;
    var paths = [];

    function isCriticalLink(a, b) {
      return a.critical && b.critical && Math.abs(a.ef - b.es) < EPS;
    }

    function walk(task, path) {
      if (paths.length >= MAX_PATHS) return;
      path = path.concat(task.id);
      var next = successors[task.key]
        .map(function (k) { return byKey[k]; })
        .filter(function (s) { return isCriticalLink(task, s); });
      if (!next.length) {
        if (Math.abs(task.ef - length) < EPS) paths.push(path);
        return;
      }
      next.forEach(function (s) { walk(s, path); });
    }

    tasks
      .filter(function (t) { return t.critical && t.preds.length === 0; })
      .forEach(function (t) { walk(t, []); });
    return paths;
  }

  function calculate(rows) {
    var parsed = parse(rows);
    if (parsed.errors.length) return { errors: parsed.errors };

    var tasks = parsed.tasks;
    var byKey = parsed.byKey;
    var sorted = topoSort(tasks, byKey);
    if (sorted.cycle) {
      return {
        errors: [{
          row: null,
          field: null,
          message: 'Tasks ' + sorted.cycle.join(' → ') + ' wait for each other in a loop, so none of them can ever start. Remove one of these links in "Must finish first".'
        }],
        cycle: sorted.cycle
      };
    }

    // Forward pass: earliest start and finish.
    sorted.order.forEach(function (k) {
      var t = byKey[k];
      t.es = t.preds.reduce(function (max, p) { return Math.max(max, byKey[p].ef); }, 0);
      t.ef = t.es + t.duration;
    });
    var length = tasks.reduce(function (max, t) { return Math.max(max, t.ef); }, 0);

    // Backward pass: latest finish and start.
    sorted.order.slice().reverse().forEach(function (k) {
      var t = byKey[k];
      var succ = sorted.successors[k];
      t.lf = succ.length
        ? succ.reduce(function (min, s) { return Math.min(min, byKey[s].ls); }, Infinity)
        : length;
      t.ls = t.lf - t.duration;
      t.slack = t.ls - t.es;
      if (Math.abs(t.slack) < EPS) t.slack = 0;
      t.critical = t.slack === 0;
    });

    return {
      errors: [],
      tasks: tasks,
      length: length,
      paths: criticalPaths(tasks, byKey, sorted.successors, length)
    };
  }

  var api = { calculate: calculate };
  if (typeof window !== 'undefined') window.CPM = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
