// Page code for the Project schedule (CPM) tool.
// Reads the task table, runs window.CPM.calculate (cpm.js) and shows the results.
(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var STARTING_ROWS = 3;

  var EXAMPLE = [
    { id: 'A', name: 'Define requirements', duration: '5', preds: '' },
    { id: 'B', name: 'Select vendor', duration: '7', preds: 'A' },
    { id: 'C', name: 'Prepare infrastructure', duration: '4', preds: 'A' },
    { id: 'D', name: 'Configure system', duration: '10', preds: 'B' },
    { id: 'E', name: 'Migrate data', duration: '6', preds: 'B, C' },
    { id: 'F', name: 'Test system', duration: '5', preds: 'D, E' },
    { id: 'G', name: 'Train staff', duration: '4', preds: 'D' },
    { id: 'H', name: 'Go live', duration: '1', preds: 'F, G' }
  ];

  var FIELDS = [
    { key: 'id', label: 'ID', cls: 'col-id' },
    { key: 'name', label: 'Task name', cls: 'col-name' },
    { key: 'duration', label: 'Duration (days)', cls: 'col-duration', inputmode: 'decimal' },
    { key: 'preds', label: 'Must finish first', cls: 'col-preds' }
  ];

  var rowCounter = 0;
  var els = {};

  // Rounds to 2 decimal places and drops trailing zeros, e.g. 0.30000000000000004 -> "0.3".
  function fmt(n) {
    return String(Math.round(n * 100) / 100);
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function svg(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  // ---- Task input table ----

  function addRow(values) {
    values = values || {};
    rowCounter += 1;
    var tr = el('tr');
    FIELDS.forEach(function (f) {
      var inputId = 'task-' + rowCounter + '-' + f.key;
      var td = el('td', { class: f.cls });
      td.appendChild(el('label', { class: 'cell-label', for: inputId }, f.label));
      var input = el('input', { type: 'text', id: inputId, 'data-field': f.key, autocomplete: 'off' });
      if (f.inputmode) input.setAttribute('inputmode', f.inputmode);
      input.value = values[f.key] || '';
      td.appendChild(input);
      tr.appendChild(td);
    });
    var removeTd = el('td', { class: 'col-remove' });
    var removeBtn = el('button', { type: 'button', class: 'btn' }, 'Remove');
    removeBtn.addEventListener('click', function () { removeRow(tr); });
    removeTd.appendChild(removeBtn);
    tr.appendChild(removeTd);
    els.rows.appendChild(tr);
    return tr;
  }

  function removeRow(tr) {
    if (els.rows.children.length > 1) {
      var next = tr.nextElementSibling || tr.previousElementSibling;
      tr.remove();
      next.querySelector('input').focus();
    } else {
      // Always keep one row; clear it instead of removing it.
      tr.querySelectorAll('input').forEach(function (i) { i.value = ''; });
      tr.querySelector('input').focus();
    }
  }

  function setRows(list) {
    els.rows.textContent = '';
    list.forEach(function (values) { addRow(values); });
  }

  function readRows() {
    return Array.prototype.map.call(els.rows.children, function (tr) {
      var row = {};
      tr.querySelectorAll('input').forEach(function (i) { row[i.getAttribute('data-field')] = i.value; });
      return row;
    });
  }

  function hasData() {
    return readRows().some(function (r) {
      return Object.keys(r).some(function (k) { return r[k].trim(); });
    });
  }

  // ---- Messages ----

  function clearErrors() {
    els.messages.textContent = '';
    els.rows.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
  }

  // Marks the "Must finish first" box of every task that is part of a loop.
  function markLoop(ids) {
    var keys = ids.map(function (id) { return id.toUpperCase(); });
    Array.prototype.forEach.call(els.rows.children, function (tr) {
      var id = tr.querySelector('[data-field="id"]').value.trim().toUpperCase();
      if (keys.indexOf(id) !== -1) tr.querySelector('[data-field="preds"]').setAttribute('aria-invalid', 'true');
    });
  }

  function showErrors(errors) {
    var trs = els.rows.children;
    errors.forEach(function (e) {
      if (e.row == null || !e.field || !trs[e.row]) return;
      var input = trs[e.row].querySelector('[data-field="' + e.field + '"]');
      if (input) input.setAttribute('aria-invalid', 'true');
    });

    var box = el('div', { class: 'error-box' });
    var heading = el('h2', { tabindex: '-1' }, errors.length === 1 ? 'Please fix this first:' : 'Please fix these first:');
    var ul = el('ul');
    errors.forEach(function (e) { ul.appendChild(el('li', null, e.message)); });
    box.appendChild(heading);
    box.appendChild(ul);
    els.messages.appendChild(box);
    heading.focus();
  }

  // ---- Results ----

  function showSummary(result) {
    els.summary.textContent = '';
    var p = el('p', { class: 'summary' });
    p.appendChild(document.createTextNode('Project length: '));
    p.appendChild(el('strong', null, fmt(result.length) + (result.length === 1 ? ' day' : ' days')));
    els.summary.appendChild(p);

    if (result.paths.length === 1) {
      var one = el('p', { class: 'summary' });
      one.appendChild(document.createTextNode('Critical path: '));
      one.appendChild(el('strong', null, result.paths[0].join(' → ')));
      els.summary.appendChild(one);
    } else if (result.paths.length > 1) {
      els.summary.appendChild(el('p', { class: 'summary' },
        'There are ' + result.paths.length + (result.paths.length >= 20 ? ' or more' : '') +
        ' critical paths. A delay on any of them delays the project:'));
      var ul = el('ul');
      result.paths.forEach(function (path) { ul.appendChild(el('li', null, path.join(' → '))); });
      els.summary.appendChild(ul);
    }
  }

  function showTable(tasks) {
    els.resultRows.textContent = '';
    tasks.forEach(function (t) {
      var tr = el('tr', t.critical ? { class: 'is-critical' } : null);
      tr.appendChild(el('td', null, t.id));
      tr.appendChild(el('td', null, t.name || '–'));
      [t.duration, t.es, t.ef, t.ls, t.lf, t.slack].forEach(function (n) {
        tr.appendChild(el('td', { class: 'num' }, fmt(n)));
      });
      var crit = el('td');
      if (t.critical) crit.appendChild(el('span', { class: 'tag-critical' }, 'Critical'));
      else crit.textContent = 'No';
      tr.appendChild(crit);
      els.resultRows.appendChild(tr);
    });
  }

  // Picks a tick spacing (1, 2, 5, 10, 20, 50 … days) so labels don't crowd.
  function tickStep(pxPerDay) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * pxPerDay >= 36) return steps[i];
    }
    return steps[steps.length - 1];
  }

  function shorten(text, max) {
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }

  function showGantt(result) {
    var tasks = result.tasks;
    var span = result.length || 1;
    // Narrow screens get a slimmer label column so more of the chart is visible.
    var narrow = els.gantt.clientWidth < 500;
    var labelW = narrow ? 120 : 190;
    var labelChars = narrow ? 14 : 24;
    var axisH = 28;
    var rowH = 32;
    var barH = 16;
    var pad = 16;
    var pxPerDay = Math.max(12, Math.min(48, (narrow ? 400 : 600) / span));
    var chartW = span * pxPerDay;
    var width = labelW + chartW + pad;
    var height = axisH + tasks.length * rowH + 8;

    function x(day) { return labelW + day * pxPerDay; }

    var critical = tasks.filter(function (t) { return t.critical; }).map(function (t) { return t.id; });
    var root = svg('svg', {
      class: 'gantt',
      width: width,
      height: height,
      viewBox: '0 0 ' + width + ' ' + height,
      role: 'img',
      'aria-labelledby': 'gantt-title gantt-desc'
    });
    root.appendChild(svg('title', { id: 'gantt-title' }, 'Gantt chart of the project schedule'));
    root.appendChild(svg('desc', { id: 'gantt-desc' },
      'Bars show when each task runs, from day 0 to day ' + fmt(result.length) +
      '. Critical tasks: ' + critical.join(', ') + '.'));

    // Day scale and vertical grid lines.
    var step = tickStep(pxPerDay);
    for (var d = 0; d <= span + 1e-9; d += step) {
      root.appendChild(svg('line', { class: 'grid', x1: x(d), x2: x(d), y1: axisH - 6, y2: height }));
      root.appendChild(svg('text', { class: 'axis-label', x: x(d), y: axisH - 10, 'text-anchor': 'middle' }, String(d)));
    }
    root.appendChild(svg('text', { class: 'axis-label', x: 0, y: axisH - 10 }, 'Day'));

    tasks.forEach(function (t, i) {
      var top = axisH + i * rowH;
      var mid = top + rowH / 2;
      var label = t.id + (t.name ? '  ' + t.name : '');
      var g = svg('g');
      g.appendChild(svg('title', null,
        label + ': day ' + fmt(t.es) + ' to day ' + fmt(t.ef) +
        ', slack ' + fmt(t.slack) + (t.critical ? ' (critical)' : '')));

      g.appendChild(svg('text', {
        class: t.critical ? 'label-critical' : '',
        x: 0,
        y: mid + 4
      }, shorten(label, labelChars)));

      if (t.slack > 0) {
        g.appendChild(svg('rect', {
          class: 'slack',
          x: x(t.ef),
          y: mid - barH / 2,
          width: t.slack * pxPerDay,
          height: barH,
          rx: 2
        }));
      }

      if (t.duration > 0) {
        g.appendChild(svg('rect', {
          class: 'bar' + (t.critical ? ' critical' : ''),
          x: x(t.es),
          y: mid - barH / 2,
          width: Math.max(2, t.duration * pxPerDay),
          height: barH,
          rx: 2
        }));
      } else {
        // A zero-length task (a milestone) is drawn as a diamond.
        var cx = x(t.es);
        var r = barH / 2;
        g.appendChild(svg('polygon', {
          class: 'bar' + (t.critical ? ' critical' : ''),
          points: [cx, mid - r, cx + r, mid, cx, mid + r, cx - r, mid].join(' ')
        }));
      }
      root.appendChild(g);
    });

    els.gantt.textContent = '';
    els.gantt.appendChild(root);
  }

  // ---- Actions ----

  function calculate() {
    clearErrors();
    var result = window.CPM.calculate(readRows());
    if (result.errors.length) {
      els.results.hidden = true;
      if (result.cycle) markLoop(result.cycle);
      showErrors(result.errors);
      return;
    }
    showSummary(result);
    showTable(result.tasks);
    showGantt(result);
    els.results.hidden = false;
    els.resultsHeading.focus();
  }

  function reset() {
    clearErrors();
    els.results.hidden = true;
    setRows(new Array(STARTING_ROWS).fill(null).map(function () { return {}; }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    els.form = document.getElementById('task-form');
    els.rows = document.getElementById('task-rows');
    els.messages = document.getElementById('messages');
    els.results = document.getElementById('results');
    els.resultsHeading = document.getElementById('results-heading');
    els.summary = document.getElementById('summary');
    els.resultRows = document.getElementById('result-rows');
    els.gantt = document.getElementById('gantt');

    reset();

    document.getElementById('add-row').addEventListener('click', function () {
      addRow().querySelector('input').focus();
    });

    document.getElementById('load-example').addEventListener('click', function () {
      if (hasData() && !window.confirm('Replace your tasks with the example project?')) return;
      setRows(EXAMPLE);
      calculate();
    });

    document.getElementById('clear').addEventListener('click', function () {
      if (hasData() && !window.confirm('Remove all tasks and results?')) return;
      reset();
      els.rows.querySelector('input').focus();
    });

    els.form.addEventListener('submit', function (event) {
      event.preventDefault();
      calculate();
    });
  });
})();
