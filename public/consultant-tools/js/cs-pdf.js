(function (g) {
  var C = { orange: [237, 89, 31], black: [21, 21, 21], gray: [51, 51, 51], cloud: [246, 246, 246], line: [217, 217, 217], tint: [253, 235, 228], mid: [136, 136, 136], white: [255, 255, 255], track: [225, 225, 225] };
  var PW = 612, PH = 792, M = 54, CW = PW - 2 * M, TOP = 62, BOT = PH - 62;
  function J() { return (g.jspdf && g.jspdf.jsPDF) || g.jsPDF; }
  function mkdoc() {
    var doc = new (J())({ unit: 'pt', format: 'letter' }), A = g.CS_ASSETS;
    ['FG27', 'FG36', 'FG43', 'FG62'].forEach(function (n) { doc.addFileToVFS(n + '.ttf', A.fonts[n]); doc.addFont(n + '.ttf', n, 'normal'); });
    return doc;
  }
  function Lay(doc) { this.d = doc; this.y = TOP; this.A = g.CS_ASSETS; }
  Lay.prototype.fill = function (c) { this.d.setFillColor(c[0], c[1], c[2]); };
  Lay.prototype.ink = function (c) { this.d.setTextColor(c[0], c[1], c[2]); };
  Lay.prototype.stroke = function (c) { this.d.setDrawColor(c[0], c[1], c[2]); };
  Lay.prototype.lines = function (t, font, size, w) { this.d.setFont(font); this.d.setFontSize(size); return this.d.splitTextToSize(String(t), w); };
  Lay.prototype.page = function () { this.d.addPage(); this.y = TOP; };
  Lay.prototype.need = function (h) { if (this.y + h > BOT) this.page(); };
  Lay.prototype.text = function (t, o) {
    o = o || {}; var font = o.font || 'FG62', size = o.size || 10, lead = o.lead || size * 1.45, x = o.x == null ? M : o.x, w = o.w || CW;
    var ls = this.lines(t, font, size, w); this.ink(o.color || C.black); this.d.setFont(font); this.d.setFontSize(size);
    for (var i = 0; i < ls.length; i++) { this.need(lead); this.d.text(ls[i], x, this.y + size, { baseline: 'alphabetic' }); this.y += lead; }
    this.y += o.after || 0; return ls.length;
  };
  Lay.prototype.h = function (t, font, size, w, lead) { return this.lines(t, font, size, w).length * lead; };
  // box: array of {t,font,size,color,after}; bar color, bg
  Lay.prototype.box = function (rows, bar, bg) {
    var pad = 9, w = CW - 2 * pad - 4, hh = 8, i, r, ls = [];
    for (i = 0; i < rows.length; i++) { r = rows[i]; r.lead = r.lead || (r.size || 10) * 1.42; r.ls = this.lines(r.t, r.font || 'FG62', r.size || 10, w); hh += r.ls.length * r.lead + (r.after || 0); }
    hh += 6; this.need(hh);
    this.fill(bg); this.d.rect(M, this.y, CW, hh, 'F'); this.fill(bar); this.d.rect(M, this.y, 3.5, hh, 'F');
    var y = this.y + 8;
    for (i = 0; i < rows.length; i++) {
      r = rows[i]; this.ink(r.color || C.black); this.d.setFont(r.font || 'FG62'); this.d.setFontSize(r.size || 10);
      for (var k = 0; k < r.ls.length; k++) { this.d.text(r.ls[k], M + pad + 4, y + (r.size || 10), { baseline: 'alphabetic' }); y += r.lead; }
      y += r.after || 0;
    }
    this.y += hh + 6;
  };
  Lay.prototype.whereBox = function (paths) {
    var rows = [{ t: 'WHERE TO ENTER IT', font: 'FG43', size: 9, color: C.orange, after: 2 }];
    paths.forEach(function (p) { rows.push({ t: p, size: 10, after: 1 }); }); this.box(rows, C.orange, C.cloud);
  };
  Lay.prototype.callout = function (k, t) {
    if (k === 'Important') this.box([{ t: 'IMPORTANT', font: 'FG43', size: 9, color: C.orange, after: 2 }, { t: t }], C.orange, C.tint);
    else this.box([{ t: 'NOTE', font: 'FG43', size: 9, color: C.gray, after: 2 }, { t: t }], C.mid, C.cloud);
  };
  Lay.prototype.done = function (t) { this.box([{ t: 'DONE WHEN', font: 'FG43', size: 9, color: C.orange, after: 2 }, { t: t }], C.black, C.cloud); };
  Lay.prototype.bullet = function (t, o) {
    o = o || {}; var x = M + (o.indent || 8), w = CW - (o.indent || 8) - 4, ls = this.lines(t, 'FG62', o.size || 10, w), lead = (o.size || 10) * 1.45;
    this.need(lead * Math.min(ls.length, 2));
    this.ink(C.orange); this.d.setFont('FG62'); this.d.setFontSize(o.size || 10); this.d.text('•', x - (o.indent ? 0 : 0), this.y + (o.size || 10));
    this.ink(C.black);
    for (var i = 0; i < ls.length; i++) { this.need(lead); this.d.text(ls[i], x + 12, this.y + (o.size || 10)); this.y += lead; }
    this.y += 1.5;
  };
  function ns(s) { if (typeof s === 'string') return s; if (Array.isArray(s)) return [s[0], s[1] || []]; return [s.t, s.s || []]; }
  function nc(c) { return Array.isArray(c) ? c : [c.k, c.t]; }
  function stepHeights(L, steps) {
    steps = steps.map(ns);
    var hs = [];
    steps.forEach(function (s) {
      if (typeof s === 'string' && s.charAt(0) === '§') { hs.push(L.h(s.slice(1), 'FG62', 10, CW, 14.5) + 4); return; }
      var t = typeof s === 'string' ? s : s[0], subs = typeof s === 'string' ? [] : s[1], h = L.h(t, 'FG62', 10, CW - 24, 14.5) + 3;
      subs.forEach(function (b) { h += L.h(b, 'FG62', 9.5, CW - 44, 13.5) + 1.5; }); hs.push(h + 2);
    });
    return hs;
  }
  Lay.prototype.steps = function (steps) {
    var n = 0, self = this; steps = steps.map(ns);
    steps.forEach(function (s) {
      if (typeof s === 'string' && s.charAt(0) === '§') { self.text(s.slice(1), { after: 4 }); return; }
      n++; var t = typeof s === 'string' ? s : s[0], subs = typeof s === 'string' ? [] : s[1];
      var ls = self.lines(t, 'FG62', 10, CW - 24), lead = 14.5;
      self.need(lead * Math.min(ls.length, 2));
      self.ink(C.orange); self.d.setFont('FG43'); self.d.setFontSize(10); self.d.text(n + '.', M + 2, self.y + 10);
      self.ink(C.black); self.d.setFont('FG62'); self.d.setFontSize(10);
      for (var i = 0; i < ls.length; i++) { self.need(lead); self.d.text(ls[i], M + 24, self.y + 10); self.y += lead; }
      self.y += 3;
      subs.forEach(function (b) {
        var bl = self.lines(b, 'FG62', 9.5, CW - 44);
        self.ink(C.orange); self.d.setFont('FG62'); self.d.setFontSize(9.5); self.need(13.5); self.d.text('•', M + 28, self.y + 9.5);
        self.ink(C.black);
        for (var k = 0; k < bl.length; k++) { self.need(13.5); self.d.text(bl[k], M + 40, self.y + 9.5); self.y += 13.5; }
        self.y += 1.5;
      });
      if (subs.length) self.y += 2;
    });
  };
  Lay.prototype.group = function (name, steps) {
    steps = steps.map(ns);
    var hs = stepHeights(this, steps), keep = 22; for (var i = 0; i < Math.min(3, hs.length); i++) keep += hs[i];
    this.need(keep); this.y += 6; this.text(name, { font: 'FG43', size: 12.5, color: C.orange, after: 3 }); this.steps(steps);
  };
  function chrome(doc, A, agency, dateS) {
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      if (i > 1) {
        var w = 104; doc.addImage(A.logo, 'PNG', M, 30, w, w * A.logoAR);
        doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 50, PW - M, 50);
        doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(51, 51, 51);
        doc.text('TASK GUIDANCE PACKET \u2013 ' + agency.toUpperCase(), PW - M, 44, { align: 'right' });
      }
      doc.setDrawColor(217, 217, 217); doc.setLineWidth(0.6); doc.line(M, PH - 46, PW - M, PH - 46);
      doc.setFont('FG62'); doc.setFontSize(8.5); doc.setTextColor(51, 51, 51);
      doc.text(agency + ' | Task Guidance Packet | ' + dateS, M, PH - 32);
      doc.text('Page ' + i + ' of ' + n, PW - M, PH - 32, { align: 'right' });
    }
  }
  function tgp(m) {
    var doc = mkdoc(), L = new Lay(doc), A = g.CS_ASSETS;
    var w = 160; doc.addImage(A.logo, 'PNG', M, 36, w, w * A.logoAR);
    L.y = 36 + w * A.logoAR + 18;
    L.text('TASK GUIDANCE PACKET', { font: 'FG27', size: 38, lead: 40, after: 2 });
    L.text(m.agency.toUpperCase(), { font: 'FG27', size: 26, lead: 29, color: C.orange });
    L.text(m.date, { font: 'FG43', size: 13, color: C.gray, after: 10 });
    var det = [['Deployment', m.deploy], ['Modules', m.modules.join(', ')], ['Go-live', m.golive || 'Not provided'], ['Prepared by', 'CentralSquare\u00ae Professional Services']];
    L.stroke(C.orange); doc.setLineWidth(1.2); doc.line(M, L.y, PW - M, L.y); L.y += 4;
    if (m.tasksText) det.splice(3, 0, ['Outstanding items', m.tasksText]);
    det.forEach(function (r) {
      var ls = L.lines(r[1], 'FG62', 9.5, CW - 96), hh = ls.length * 13 + 5;
      L.ink(C.black); doc.setFont('FG43'); doc.setFontSize(9.5); doc.text(r[0], M + 2, L.y + 14);
      doc.setFont('FG62'); for (var i = 0; i < ls.length; i++) doc.text(ls[i], M + 96, L.y + 14 + i * 13);
      L.y += hh; L.stroke(C.line); doc.setLineWidth(0.5); doc.line(M, L.y, PW - M, L.y);
    });
    L.y += 12; L.text('HOW TO USE THIS PACKET', { font: 'FG43', size: 9.5, color: C.orange, after: 2 });
    L.text('This packet lists the items you still need to complete in Public Safety Suite\u00ae Pro, in the order we recommend. Most items include numbered steps and a Done when line. Some items ask you to enter values yourself, and a few ask you to send information or confirm a decision with CentralSquare\u00ae Professional Services. Items under System Admin require the Admin - System - System permission.', { size: 9.5, lead: 13.5, after: 10 });
    L.text('OUTSTANDING ITEMS AT A GLANCE', { font: 'FG43', size: 9.5, color: C.orange, after: 3 });
    function thead() {
      L.fill(C.orange); doc.rect(M, L.y, CW, 18, 'F'); L.ink(C.white); doc.setFont('FG43'); doc.setFontSize(10);
      doc.text('#', M + 6, L.y + 12.5); doc.text('Item', M + 36, L.y + 12.5); doc.text('Module', M + 400, L.y + 12.5); L.y += 18;
    }
    thead();
    m.items.forEach(function (it, i) {
      if (L.y + 15.5 > BOT) { L.page(); thead(); }
      if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, 15.5, 'F'); }
      L.ink(C.black); doc.setFont('FG62'); doc.setFontSize(9.5);
      doc.text(String(i + 1), M + 6, L.y + 11); doc.text(it.title, M + 36, L.y + 11); doc.text(it.module, M + 400, L.y + 11); L.y += 15.5;
    });
    L.page();
    m.items.forEach(function (it, i) {
      L.need(170);
      L.text((i + 1) + '. ' + it.title.toUpperCase(), { font: 'FG36', size: 21, lead: 23 });
      if (it.sub) L.text(it.sub, { font: 'FG43', size: 12.5, color: C.gray });
      L.text('Module: ' + it.module, { font: 'FG43', size: 10.5, color: C.orange, after: 6 });
      if (it.decision) L.box([{ t: 'GO-LIVE CONFIRMATION', font: 'FG43', size: 9, color: C.orange, after: 2 }, { t: 'Will ' + m.agency + ' use ' + it.title + ' at go-live? If yes, complete the steps below. If no, tell CentralSquare Professional Services.' }], C.orange, C.tint);
      if (it.kind === 'D1') {
        L.text(it.what, { after: 6 });
        L.text('WHAT ' + m.agency.toUpperCase() + ' PROVIDES', { font: 'FG43', size: 9.5, color: C.orange, after: 3 });
        it.provides.forEach(function (b) { L.bullet(b); });
        L.y += 4; L.done(it.done); L.y += 20; return;
      }
      if (it.where && it.where.length) L.whereBox(it.where);
      if (it.what) L.text(it.what, { after: 4 });
      if (it.prereq && it.prereq.length) { L.text('PREREQUISITES', { font: 'FG43', size: 9.5, color: C.orange, after: 1 }); it.prereq.forEach(function (p) { L.bullet(p); }); L.y += 2; }
      (it.groups || []).forEach(function (gr) {
        if (gr.kind === 'send') {
          L.need(60); L.y += 6; L.text(gr.name, { font: 'FG43', size: 12.5, color: C.orange, after: 2 });
          if (gr.what) L.text(gr.what, { after: 4 }); L.text('WHAT ' + m.agency.toUpperCase() + ' PROVIDES', { font: 'FG43', size: 9.5, color: C.orange, after: 3 }); gr.provides.forEach(function (b) { L.bullet(b); }); L.y += 3; return;
        }
        if (gr.kind === 'enter') {
          L.need(110); L.y += 6; L.text(gr.name, { font: 'FG43', size: 12.5, color: C.orange, after: 3 });
          if (gr.where && gr.where.length) L.whereBox(gr.where);
          L.text('WHAT TO ENTER', { font: 'FG43', size: 9.5, color: C.orange, after: 1 }); L.text(gr.what || '', { after: 3 });
          (gr.list || []).forEach(function (b) { L.bullet(b); });
          if (gr.suggested && gr.suggested.length) { L.y += 3; L.text('SUGGESTED VALUES', { font: 'FG43', size: 9.5, color: C.orange, after: 1 }); gr.suggested.forEach(function (b) { L.bullet(b); }); }
          if (gr.done) L.text('Done when: ' + gr.done, { size: 9, color: C.gray, after: 2 });
          return;
        }
        if (gr.what && gr.showWhat) { }
        L.group(gr.name, gr.steps || []);
      });
      if (it.callouts && it.callouts.length) { L.y += 4; it.callouts.forEach(function (c) { c = nc(c); L.callout(c[0], c[1]); }); }
      L.y += 2; if (it.done) L.done(it.done); L.y += 22;
    });
    chrome(doc, A, m.agency, m.date);
    return doc;
  }
  var PM_TONE = { good: [0, 121, 90], warn: [237, 89, 31], bad: [200, 45, 35], info: [21, 21, 21], none: [136, 136, 136] };
  function pm(m) {
    var doc = mkdoc(), L = new Lay(doc), A = g.CS_ASSETS, w = 170;
    doc.addImage(A.logo, 'PNG', M, 36, w, w * A.logoAR);
    doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 36 + w * A.logoAR + 12, PW - M, 36 + w * A.logoAR + 12);
    L.y = 36 + w * A.logoAR + 26;
    L.text('PM PROGRESS REPORT', { font: 'FG27', size: 34, lead: 36, after: 2 });
    L.text(m.agency.toUpperCase(), { font: 'FG27', size: 22, lead: 25, color: C.orange });
    L.text(m.date, { font: 'FG43', size: 12, color: C.gray, after: 8 });
    var det = [['Deployment', m.deploy || '\u2013'], ['Go-live', m.golive || 'Not provided'], ['Consultant', m.consultant || '\u2013']], cw = CW / 3;
    det.forEach(function (r, i) { doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(237, 89, 31); doc.text(r[0].toUpperCase(), M + i * cw, L.y + 9); doc.setFont('FG62'); doc.setFontSize(11); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(r[1], cw - 10)[0], M + i * cw, L.y + 24); });
    L.y += 40;
    function table(cols, rows) {
      var hd = function () {
        L.fill(C.orange); doc.rect(M, L.y, CW, 20, 'F'); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
        cols.forEach(function (c) { if (c.right) doc.text(c.h, M + c.x + c.w, L.y + 13.5, { align: 'right' }); else doc.text(c.h, M + c.x, L.y + 13.5); });
        L.y += 20;
      };
      L.need(70); hd();
      rows.forEach(function (r, i) {
        var wr = r.map(function (cell, ci) { var c = cols[ci], t = cell && cell.t !== undefined ? cell.t : cell; doc.setFont(c.font || 'FG62'); doc.setFontSize(c.size || 9); return doc.splitTextToSize(String(t === undefined || t === null || t === '' ? '\u2013' : t), c.w); });
        var nl = Math.max.apply(null, wr.map(function (a) { return a.length; })), rh = Math.max(24, 11 + nl * 11.5);
        if (L.y + rh > BOT) { L.page(); hd(); }
        if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, rh, 'F'); }
        r.forEach(function (cell, ci) {
          var c = cols[ci], col = (cell && cell.color) || C.black; doc.setFont(c.font || 'FG62'); doc.setFontSize(c.size || 9); doc.setTextColor(col[0], col[1], col[2]);
          wr[ci].forEach(function (ln, k) { if (c.right) doc.text(ln, M + c.x + c.w, L.y + 15 + k * 11.5, { align: 'right' }); else doc.text(ln, M + c.x, L.y + 15 + k * 11.5); });
        });
        L.y += rh;
      });
      L.y += 14;
    }
    function heading(t, sub, big) {
      L.need(big ? 90 : 70);
      L.text(t, { font: 'FG27', size: big ? 28 : 20, lead: big ? 30 : 24, after: 2 });
      if (big) L.text(m.agency.toUpperCase(), { font: 'FG27', size: 18, lead: 22, color: C.orange, after: 4 });
      if (sub) L.text(sub, { size: 10, lead: 14, color: C.gray, after: 8 });
    }
    // status panel
    if (m.verdict) {
      var vt = PM_TONE[m.verdict.tone] || PM_TONE.none, vw = CW - 32, vl = [], nl0 = 0;
      doc.setFont('FG62'); doc.setFontSize(10);
      m.verdict.lines.forEach(function (t) { var a = doc.splitTextToSize(t, vw); vl.push(a); nl0 += a.length; });
      var vh = 34 + nl0 * 13.5 + (vl.length - 1) * 4 + 8;
      L.fill(C.cloud); doc.rect(M, L.y, CW, vh, 'F'); L.fill(vt); doc.rect(M, L.y, 4, vh, 'F');
      doc.setFont('FG27'); doc.setFontSize(16); doc.setTextColor(vt[0], vt[1], vt[2]); doc.text(String(m.verdict.label).toUpperCase(), M + 16, L.y + 21);
      doc.setFont('FG62'); doc.setFontSize(10); doc.setTextColor(21, 21, 21);
      var yy = L.y + 38; vl.forEach(function (arr) { arr.forEach(function (ln) { doc.text(ln, M + 16, yy); yy += 13.5; }); yy += 4; });
      L.y += vh + 12;
    }
    // overall progress
    L.fill(C.cloud); doc.rect(M, L.y, CW, 82, 'F'); L.fill(C.orange); doc.rect(M, L.y, 4, 82, 'F');
    doc.setFont('FG27'); doc.setFontSize(54); doc.setTextColor(237, 89, 31); doc.text(m.overallPct + '%', M + 22, L.y + 52);
    doc.setFont('FG43'); doc.setFontSize(10.5); doc.setTextColor(51, 51, 51); doc.text('OVERALL COMPLETE', M + 22, L.y + 71);
    var bx = M + 190, bw = CW - 190 - 20;
    L.fill(C.track); doc.rect(bx, L.y + 24, bw, 14, 'F'); L.fill(C.orange); doc.rect(bx, L.y + 24, bw * Math.min(1, m.overallPct / 100), 14, 'F');
    doc.setFont('FG62'); doc.setFontSize(10.5); doc.setTextColor(21, 21, 21);
    doc.text(m.complete + ' of ' + m.applicable + ' items complete (including Not Using and N/A)', bx, L.y + 58); doc.text(m.outstanding + ' outstanding', bx, L.y + 73);
    L.y += 82 + 12;
    // key numbers
    var kn = [[m.daysText, 'GO-LIVE'], [m.remainingBefore, 'REMAINING BEFORE GO-LIVE'], [m.agencyOpen, 'AGENCY TASKS OPEN'], [m.internalOpen, 'CENTRALSQUARE INTERNAL OPEN'], [m.decisions, 'AGENCY DECISIONS PENDING'], [(m.issueCounts ? m.issueCounts.open : 0), 'OPEN PROJECT ISSUES'], [m.readyText || '0 of 0', 'MODULES GO-LIVE READY']], kw = CW / kn.length;
    kn.forEach(function (s, i) {
      var x = M + i * kw; L.fill(C.cloud); doc.rect(x + (i ? 2 : 0), L.y, kw - (i ? 2 : 0), 46, 'F'); L.fill(C.orange); doc.rect(x + (i ? 2 : 0), L.y, kw - (i ? 2 : 0), 3, 'F');
      doc.setFont('FG27'); doc.setFontSize(String(s[0]).length > 5 ? 14 : 21); doc.setTextColor(21, 21, 21); doc.text(String(s[0]), x + kw / 2 + (i ? 1 : 0), L.y + 24, { align: 'center' });
      doc.setFont('FG43'); doc.setFontSize(6.5); doc.setTextColor(51, 51, 51); doc.text(doc.splitTextToSize(s[1], kw - 10), x + kw / 2 + (i ? 1 : 0), L.y + 35, { align: 'center', lineHeightFactor: 1.15 });
    });
    L.y += 46 + 14;
    // schedule
    if (m.schedule && m.schedule.rows.length) {
      var sc = m.schedule, rh = 24, bx0 = M + 236, bw0 = PW - M - 8 - bx0, span = Math.max(1, sc.end - sc.start), px = function (t) { return bx0 + (t - sc.start) / span * bw0; };
      L.need(30 + 20 + sc.rows.length * rh + 30);
      L.text('PROJECT SCHEDULE', { font: 'FG43', size: 10, color: C.orange, after: 4 });
      L.fill(C.orange); doc.rect(M, L.y, CW, 20, 'F'); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
      doc.text('Phase', M + 8, L.y + 13.5); doc.text('Dates', M + 112, L.y + 13.5); doc.text('Timeline', bx0, L.y + 13.5);
      L.y += 20; var top0 = L.y;
      sc.rows.forEach(function (r, i) {
        if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, rh, 'F'); }
        var cy = L.y + rh / 2 + 3.5, col = PM_TONE[r.tone] || PM_TONE.none;
        doc.setFont('FG43'); doc.setFontSize(10); doc.setTextColor(21, 21, 21); doc.text(r.name, M + 8, cy);
        doc.setFont('FG62'); doc.setFontSize(9); doc.setTextColor(21, 21, 21); doc.text(doc.getTextWidth(r.range) > 108 ? r.short : r.range, M + 112, cy);
        L.fill(C.track); doc.rect(bx0, L.y + rh / 2 - 4, bw0, 8, 'F');
        var x1 = px(r.a), x2 = px(r.b); L.fill(C.orange); doc.rect(x1, L.y + rh / 2 - 4, Math.max(4, x2 - x1), 8, 'F');
        L.y += rh;
      });
      if (sc.today >= sc.start && sc.today <= sc.end) { doc.setDrawColor(21, 21, 21); doc.setLineWidth(1); doc.line(px(sc.today), top0 - 2, px(sc.today), L.y + 2); doc.setFont('FG43'); doc.setFontSize(7); doc.setTextColor(21, 21, 21); doc.text('TODAY', px(sc.today), L.y + 11, { align: 'center' }); }
      L.y += 14;
      L.text(sc.note || 'Phase dates come from the project schedule. The black line marks today.', { size: 8, lead: 11, color: C.gray });
    }
    // workstreams and module progress
    L.page();
    if (m.workstreams && m.workstreams.length) {
      heading('WORKSTREAMS', 'Where each part of the project stands, from the project tools.');
      var wr = m.workstreams.map(function (r) { var c = PM_TONE[r.tone] || PM_TONE.none; return [{ t: r.name, font: 'FG43', size: 10 }, { t: r.status.toUpperCase(), color: c, font: 'FG43', size: 8.5 }, r.detail]; });
      var wc = [{ h: 'Workstream', x: 8, w: 118 }, { h: 'Status', x: 134, w: 110 }, { h: 'Details', x: 252, w: 244 }];
      L.need(70);
      var hdw = function () { L.fill(C.orange); doc.rect(M, L.y, CW, 20, 'F'); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(255, 255, 255); wc.forEach(function (c) { doc.text(c.h, M + c.x, L.y + 13.5); }); L.y += 20; };
      hdw();
      wr.forEach(function (r, i) {
        doc.setFont('FG62'); doc.setFontSize(9); var dl = doc.splitTextToSize(String(r[2]), wc[2].w), rh2 = Math.max(26, 12 + dl.length * 11.5);
        if (L.y + rh2 > BOT) { L.page(); hdw(); }
        if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, rh2, 'F'); }
        var tc = r[1].color; doc.setFont('FG43'); doc.setFontSize(10); doc.setTextColor(21, 21, 21); doc.text(r[0].t, M + wc[0].x, L.y + 16);
        L.fill(tc); doc.circle(M + wc[1].x + 3, L.y + 13.5, 3.2, 'F'); doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(tc[0], tc[1], tc[2]); doc.text(doc.splitTextToSize(r[1].t, wc[1].w - 12)[0], M + wc[1].x + 11, L.y + 16.5);
        doc.setFont('FG62'); doc.setFontSize(9); doc.setTextColor(21, 21, 21); doc.text(dl, M + wc[2].x, L.y + 16, { lineHeightFactor: 1.2 });
        L.y += rh2;
      });
      L.y += 16;
    }
    var mrh = Math.min(22, Math.max(17, (BOT - L.y - 130) / Math.max(1, m.modules.length + 1)));
    L.need(30 + 30 + mrh * (m.modules.length + 1));
    L.text('PROGRESS BY MODULE', { font: 'FG43', size: 10, color: C.orange, after: 4 });
    L.fill(C.orange); doc.rect(M, L.y, CW, 30, 'F'); doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
    doc.text('Module', M + 8, L.y + 19); doc.text('Progress', M + 112, L.y + 19); doc.text('Done', M + 268, L.y + 19, { align: 'right' });
    doc.text('Remaining', M + 318, L.y + 19, { align: 'right' });
    doc.text('Not', M + 366, L.y + 12, { align: 'right' }); doc.text('started', M + 366, L.y + 23, { align: 'right' });
    doc.text('In progress', M + 416, L.y + 12, { align: 'right' }); doc.text('(agency)', M + 416, L.y + 23, { align: 'right' });
    doc.text('Reviewing', M + 462, L.y + 12, { align: 'right' }); doc.text('(CentralSquare)', M + 470, L.y + 23, { align: 'right' });
    doc.text('Post', PW - M - 8, L.y + 12, { align: 'right' }); doc.text('go-live', PW - M - 8, L.y + 23, { align: 'right' });
    L.y += 30;
    var tot = { done: 0, total: 0, open: 0, ns: 0, ip: 0, rev: 0, pgl: 0 };
    m.modules.forEach(function (r, i) {
      if (L.y + mrh > BOT) { L.page(); }
      if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, mrh, 'F'); }
      tot.done += r.done; tot.total += r.total; tot.open += r.open; tot.ns += r.ns || 0; tot.ip += r.ip || 0; tot.rev += r.rev || 0; tot.pgl += r.pgl || 0;
      var cy = L.y + mrh / 2 + 3.5;
      doc.setFont('FG43'); doc.setFontSize(10); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(r.m, 98)[0], M + 8, cy);
      L.fill(C.track); doc.rect(M + 112, L.y + mrh / 2 - 4, 76, 8, 'F'); L.fill(C.orange); doc.rect(M + 112, L.y + mrh / 2 - 4, 76 * Math.min(1, r.pct / 100), 8, 'F');
      doc.setFont('FG36'); doc.setFontSize(10.5); doc.setTextColor(237, 89, 31); doc.text(Math.min(100, r.pct) + '%', M + 192, cy);
      doc.setFont('FG62'); doc.setFontSize(8.5); doc.setTextColor(51, 51, 51); doc.text(r.done + ' of ' + r.total, M + 268, cy, { align: 'right' });
      if (r.ready) { doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(79, 122, 0); doc.text('READY', M + 318, cy, { align: 'right' }); } else { doc.setFont('FG43'); doc.setFontSize(11); doc.setTextColor(21, 21, 21); doc.text(String(r.open), M + 318, cy, { align: 'right' }); }
      doc.setFont('FG62'); doc.setFontSize(9.5); doc.setTextColor(21, 21, 21);
      doc.text(String(r.ns || 0), M + 366, cy, { align: 'right' }); doc.text(String(r.ip || 0), M + 416, cy, { align: 'right' }); doc.text(String(r.rev || 0), M + 462, cy, { align: 'right' }); doc.text(String(r.pgl || 0), PW - M - 8, cy, { align: 'right' });
      L.y += mrh;
    });
    L.stroke(C.black); doc.setLineWidth(0.8); doc.line(M, L.y, PW - M, L.y);
    var ty = L.y + mrh / 2 + 3.5; doc.setFont('FG43'); doc.setFontSize(10); doc.setTextColor(21, 21, 21); doc.text('TOTAL', M + 8, ty);
    doc.setFont('FG62'); doc.setFontSize(8.5); doc.setTextColor(51, 51, 51); doc.text(tot.done + ' of ' + tot.total, M + 268, ty, { align: 'right' });
    doc.setFont('FG43'); doc.setFontSize(11); doc.setTextColor(21, 21, 21); doc.text(String(tot.open), M + 318, ty, { align: 'right' });
    doc.setFont('FG43'); doc.setFontSize(9.5); doc.text(String(tot.ns), M + 366, ty, { align: 'right' }); doc.text(String(tot.ip), M + 416, ty, { align: 'right' }); doc.text(String(tot.rev), M + 462, ty, { align: 'right' }); doc.text(String(tot.pgl), PW - M - 8, ty, { align: 'right' });
    L.y += mrh + 8;
    L.text('Remaining is every item not yet Complete, Not Using, or N/A. In progress items are follow-ups for the agency. Reviewing items are being worked by CentralSquare. Post go-live items wait until after go-live. Remaining before go-live excludes post go-live items. READY marks a module with nothing remaining that the consultant confirmed as Go-Live Ready.', { size: 8, lead: 11, color: C.gray });
    // needs attention
    var hasIss = m.issueList && m.issueList.length, hasDec = m.decisionList && m.decisionList.length, hasFat = m.fatFailed && m.fatFailed.length, hasCfg = m.cfgFollow && m.cfgFollow.length, hasGli = m.gliHigh && m.gliHigh.length;
    if (hasIss || hasDec || hasFat || hasCfg || hasGli) {
      L.page();
      var parts = []; if (hasIss) parts.push(m.issueCounts.open + ' open project issues'); if (hasDec) parts.push(m.decisionList.length + ' pending agency decisions'); if (hasFat) parts.push(m.fatFailed.length + ' failed testing scenarios'); if (hasCfg) parts.push(m.cfgFollow.length + ' configuration follow-ups'); if (hasGli) parts.push(m.gliHigh.length + ' urgent or high go-live issues');
      heading('NEEDS ATTENTION', parts.join(' | ') + '.', true);
      var trunc = function (arr, n) { return arr.length > n ? { rows: arr.slice(0, n), more: arr.length - n } : { rows: arr, more: 0 }; };
      var moreNote = function (k, what) { if (k) L.text('+ ' + k + ' more ' + what + '. Open the project in the app for the full list.', { size: 8.5, lead: 12, color: C.gray, after: 10 }); };
      if (hasIss) {
        var ic = m.issueCounts;
        heading('OPEN PROJECT ISSUES', ic.open + ' open: ' + ic.critical + ' critical, ' + ic.high + ' high, ' + ic.blocking + ' that delay or block go-live, ' + ic.overdue + ' past their target date.');
        table([{ h: 'Severity', x: 8, w: 54, font: 'FG43' }, { h: 'Issue', x: 66, w: 190 }, { h: 'Status', x: 262, w: 82 }, { h: 'Go-live impact', x: 350, w: 86 }, { h: 'Target', x: 440, w: 58, right: true }],
          m.issueList.map(function (it) {
            var sc2 = it.sev === 'Critical' ? [179, 38, 30] : (it.sev === 'High' ? [212, 78, 26] : C.black), sub = [it.ticket ? 'Ticket ' + it.ticket : '', it.owner ? 'Owner ' + it.owner : ''].filter(Boolean).join('  ');
            return [{ t: String(it.sev).toUpperCase(), color: sc2 }, it.title + (sub ? '\n' + sub : ''), it.status, it.impact, { t: (it.target || '\u2013') + (it.late ? ' (late)' : ''), color: it.late ? [179, 38, 30] : C.black }];
          }));
      }
      if (hasDec) {
        heading('AGENCY DECISIONS PENDING', 'The agency has not yet confirmed whether it will use these features at go-live. Each one stays open until the agency answers.');
        table([{ h: 'Module', x: 8, w: 112, font: 'FG43', size: 10 }, { h: 'Decision topic', x: 130, w: 290, size: 10 }, { h: 'Open items', x: 430, w: 66, right: true, font: 'FG43', size: 10 }],
          m.decisionList.map(function (d) { return [d.module, d.topic, String(d.waiting)]; }));
      }
      if (hasFat) {
        var ft = trunc(m.fatFailed, 15);
        heading('FAILED TESTING SCENARIOS', 'Scenarios marked Failed Acceptance in functional acceptance testing. Each needs a fix and a retest.');
        table([{ h: 'Area', x: 8, w: 138, font: 'FG43' }, { h: 'Where to check', x: 152, w: 190 }, { h: 'Notes', x: 348, w: 150 }], ft.rows.map(function (f) { return [f.section + ' | ' + f.area, f.path, f.note]; }));
        moreNote(ft.more, 'failed scenarios');
      }
      if (hasCfg) {
        var ct = trunc(m.cfgFollow, 15);
        heading('CONFIGURATION REVIEW FOLLOW-UPS', 'Checks marked Needs review, with the action items and the follow-up.');
        table([{ h: 'Module', x: 8, w: 84, font: 'FG43' }, { h: 'Check', x: 98, w: 188 }, { h: 'Action items', x: 292, w: 112 }, { h: 'Follow up', x: 410, w: 88 }], ct.rows.map(function (c) { return [c.module, c.q, c.a, c.f]; }));
        moreNote(ct.more, 'follow-ups');
      }
      if (hasGli) {
        var gt = trunc(m.gliHigh, 12);
        heading('URGENT AND HIGH GO-LIVE ISSUES', 'Open items in the go-live issue tracker with an urgent or high priority.');
        table([{ h: 'Priority', x: 8, w: 56, font: 'FG43' }, { h: 'Issue', x: 70, w: 222 }, { h: 'Assigned', x: 298, w: 90 }, { h: 'Ticket', x: 394, w: 104 }], gt.rows.map(function (q) { return [{ t: String(q.pri).toUpperCase(), color: /^1/.test(q.pri) ? [179, 38, 30] : [212, 78, 26] }, q.title, q.assigned, q.ticket]; }));
        moreNote(gt.more, 'items');
      }
    }
    var pn = doc.getNumberOfPages();
    for (var pi = 1; pi <= pn; pi++) {
      doc.setPage(pi);
      if (pi > 1) { var lw2 = 104; doc.addImage(A.logo, 'PNG', M, 30, lw2, lw2 * A.logoAR); doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 50, PW - M, 50); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(51, 51, 51); doc.text('PM PROGRESS REPORT', PW - M, 44, { align: 'right' }); }
      L.stroke(C.line); doc.setLineWidth(0.6); doc.line(M, PH - 46, PW - M, PH - 46);
      doc.setFont('FG62'); doc.setFontSize(8.5); doc.setTextColor(51, 51, 51);
      doc.text(m.agency + ' | PM Progress Report | ' + m.date, M, PH - 32);
      doc.text('CentralSquare\u00ae Professional Services' + (pn > 1 ? '   |   Page ' + pi + ' of ' + pn : ''), PW - M, PH - 32, { align: 'right' });
    }
    return doc;
  }

  function mgr(m) {
    var doc = mkdoc(), L = new Lay(doc), A = g.CS_ASSETS, w = 170;
    doc.addImage(A.logo, 'PNG', M, 36, w, w * A.logoAR);
    doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 36 + w * A.logoAR + 12, PW - M, 36 + w * A.logoAR + 12);
    L.y = 36 + w * A.logoAR + 26;
    L.text('MANAGER REPORT', { font: 'FG27', size: 34, lead: 36, after: 2 });
    L.text('WORKLOAD AND PROJECT STATUS', { font: 'FG27', size: 20, lead: 24, color: C.orange });
    L.text(m.date, { font: 'FG43', size: 12, color: C.gray, after: 12 });
    var t = [['Checklists', m.t.checklists], ['Creators', m.t.creators], ['Avg complete', m.t.avgPct + '%'], ['Outstanding', m.t.outstanding], ['Open issues', m.t.issues], ['Due in 30 days', m.t.dueSoon], ['Overdue', m.t.overdue], ['Stale', m.t.stale]], tw = CW / t.length;
    t.forEach(function (s, i) {
      var x = M + i * tw; L.fill(i === 2 ? C.orange : C.cloud); doc.rect(x + (i ? 2 : 0), L.y, tw - (i ? 2 : 0), 50, 'F');
      doc.setFont('FG27'); doc.setFontSize(21); if (i === 2) doc.setTextColor(255, 255, 255); else doc.setTextColor(21, 21, 21);
      doc.text(String(s[1]), x + tw / 2 + (i ? 1 : 0), L.y + 27, { align: 'center' });
      doc.setFont('FG43'); doc.setFontSize(7.5); if (i === 2) doc.setTextColor(255, 255, 255); else doc.setTextColor(51, 51, 51);
      doc.text(s[0].toUpperCase(), x + tw / 2 + (i ? 1 : 0), L.y + 42, { align: 'center' });
    });
    L.y += 50 + 16;
    // workload summary
    L.text('WORKLOAD BY CREATOR', { font: 'FG43', size: 10, color: C.orange, after: 4 });
    function sumHead() {
      L.fill(C.orange); doc.rect(M, L.y, CW, 20, 'F'); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
      doc.text('Creator', M + 8, L.y + 13.5); doc.text('Checklists', M + 170, L.y + 13.5, { align: 'right' }); doc.text('Avg complete', M + 238, L.y + 13.5, { align: 'right' });
      doc.text('Outstanding', M + 306, L.y + 13.5, { align: 'right' }); doc.text('Attention', M + 362, L.y + 13.5, { align: 'right' }); doc.text('Open issues', M + 428, L.y + 13.5, { align: 'right' }); doc.text('Next go-live', PW - M - 8, L.y + 13.5, { align: 'right' });
      L.y += 20;
    }
    sumHead();
    m.creators.forEach(function (c, i) {
      if (L.y + 22 > BOT) { L.page(); sumHead(); }
      if (i % 2 === 1) { L.fill(C.cloud); doc.rect(M, L.y, CW, 22, 'F'); }
      doc.setFont('FG43'); doc.setFontSize(10.5); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(c.name, 190)[0], M + 8, L.y + 14.5);
      doc.setFont('FG62'); doc.setFontSize(10);
      doc.text(String(c.count), M + 170, L.y + 14.5, { align: 'right' });
      doc.setFont('FG36'); doc.setTextColor(237, 89, 31); doc.text(c.avgPct + '%', M + 238, L.y + 14.5, { align: 'right' });
      doc.setFont('FG62'); doc.setTextColor(21, 21, 21); doc.text(String(c.outstanding), M + 306, L.y + 14.5, { align: 'right' });
      doc.text(String(c.attention), M + 362, L.y + 14.5, { align: 'right' }); doc.text(c.issues ? (c.issues + (c.issuesHigh ? ' (' + c.issuesHigh + ')' : '')) : '0', M + 428, L.y + 14.5, { align: 'right' }); doc.text(c.nextGoLive || '\u2013', PW - M - 8, L.y + 14.5, { align: 'right' });
      L.y += 22;
    });
    // per creator
    var rh = 30;
    function rowHead() {
      L.fill(C.orange); doc.rect(M, L.y, CW, 18, 'F'); doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
      doc.text('Agency', M + 6, L.y + 12.5); doc.text('Go-live', M + 150, L.y + 12.5); doc.text('Complete', M + 226, L.y + 12.5);
      doc.text('Open', M + 334, L.y + 12.5, { align: 'right' }); doc.text('In progress', M + 384, L.y + 12.5, { align: 'right' }); doc.text('Not started', M + 432, L.y + 12.5, { align: 'right' }); doc.text('Updated', PW - M - 6, L.y + 12.5, { align: 'right' });
      L.y += 18;
    }
    m.creators.forEach(function (c) {
      L.page();
      L.fill(C.tint); doc.rect(M, L.y, CW, 46, 'F'); L.fill(C.orange); doc.rect(M, L.y, 4, 46, 'F');
      doc.setFont('FG36'); doc.setFontSize(15); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(c.name.toUpperCase(), CW - 30)[0], M + 14, L.y + 21);
      doc.setFont('FG62'); doc.setFontSize(10); doc.setTextColor(51, 51, 51);
      doc.text(c.count + (c.count === 1 ? ' checklist' : ' checklists') + '   |   ' + c.avgPct + '% average complete   |   ' + c.outstanding + ' outstanding   |   ' + c.attention + ' need attention   |   ' + (c.issues || 0) + ' open issues', M + 14, L.y + 37);
      L.y += 46 + 10;
      rowHead();
      c.rows.forEach(function (r) {
        var sm = r.summary || { label: '', tone: 'none', text: '' }, tone = sm.tone === 'bad' ? [200, 45, 35] : (sm.tone === 'good' ? [0, 121, 90] : [136, 136, 136]);
        var sw = CW - 26, lh = 11.5, sl = [], sH = 0, il = r.issuesList || [], iH = 0, tl = [], k;
        var paras = (sm.lines && sm.lines.length) ? sm.lines : (sm.text ? [sm.text] : []), pl = [], nl = 0;
        if (paras.length) { doc.setFont('FG62'); doc.setFontSize(9); paras.forEach(function (p) { var w2 = doc.splitTextToSize(p, sw); pl.push(w2); nl += w2.length; }); sH = 26 + (nl - 1) * lh + (paras.length - 1) * 3 + 9; }
        if (il.length) {
          iH = 22;
          il.forEach(function (q) { doc.setFont('FG43'); doc.setFontSize(8.5); var t2 = doc.splitTextToSize(String(q.title || ''), sw - 50).slice(0, 2); tl.push(t2); iH += t2.length * 10.5 + 10 + 5; });
          if (r.issuesMore) iH += 13;
        }
        var need = rh + sH + iH + 12;
        if (L.y + need > BOT) { L.page(); rowHead(); }
        var top0 = L.y;
        L.fill(C.cloud); doc.rect(M, L.y, CW, rh, 'F');
        doc.setFont('FG43'); doc.setFontSize(10); doc.setTextColor(21, 21, 21); doc.text(doc.splitTextToSize(r.agency, 138)[0], M + 6, L.y + 12.5);
        doc.setFont('FG62'); doc.setFontSize(8); doc.setTextColor(51, 51, 51); var dtxt = (r.deploy || '\u2013'), dw = doc.getTextWidth(dtxt); doc.text(dtxt, M + 6, L.y + 24);
        if (r.flags && r.flags.length) { doc.setFont('FG43'); doc.setFontSize(7.5); doc.setTextColor(237, 89, 31); doc.text(r.flags.join(' / ').toUpperCase(), M + 6 + dw + 8, L.y + 24); }
        doc.setFont('FG62'); doc.setFontSize(9.5); doc.setTextColor(21, 21, 21);
        var gt = r.golive || 'Not set'; if (doc.getTextWidth(gt) > 72 && r.goliveShort) { gt = r.goliveShort; doc.setFontSize(9); }
        doc.text(gt, M + 150, L.y + 12.5);
        var od = r.goliveNote && /overdue/.test(r.goliveNote);
        doc.setFontSize(8); doc.setTextColor(od ? 237 : 51, od ? 89 : 51, od ? 31 : 51); doc.text(r.goliveNote || '', M + 150, L.y + 24);
        L.fill(C.track); doc.rect(M + 226, L.y + 8, 46, 8, 'F'); L.fill(C.orange); doc.rect(M + 226, L.y + 8, 46 * Math.min(1, r.pct / 100), 8, 'F');
        doc.setFont('FG36'); doc.setFontSize(10); doc.setTextColor(237, 89, 31); doc.text(Math.min(100, r.pct) + '%', M + 278, L.y + 16);
        doc.setFont('FG62'); doc.setFontSize(7.5); doc.setTextColor(51, 51, 51); doc.text(r.done + ' of ' + r.applicable, M + 226, L.y + 25);
        doc.setFont('FG62'); doc.setFontSize(10); doc.setTextColor(21, 21, 21);
        doc.text(String(r.outstanding), M + 334, L.y + 17, { align: 'right' }); doc.text(String(r.inProgress), M + 384, L.y + 17, { align: 'right' }); doc.text(String(r.notStarted), M + 432, L.y + 17, { align: 'right' });
        doc.setFontSize(8.5); doc.text(r.updated || '\u2013', PW - M - 6, L.y + 17, { align: 'right' });
        L.y += rh;
        if (paras.length) {
          L.fill(tone); doc.rect(M, L.y + 4, 3, sH - 6, 'F');
          doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(tone[0], tone[1], tone[2]); doc.text(String(sm.label).toUpperCase(), M + 12, L.y + 15);
          doc.setFont('FG62'); doc.setFontSize(9); doc.setTextColor(21, 21, 21);
          var yy = L.y + 27; pl.forEach(function (w2) { w2.forEach(function (ln) { doc.text(ln, M + 12, yy); yy += lh; }); yy += 3; });
          L.y += sH;
        }
        if (il.length) {
          doc.setFont('FG43'); doc.setFontSize(8); doc.setTextColor(237, 89, 31); doc.text('PROJECT ISSUES (' + r.issuesTotal + ')', M + 12, L.y + 12);
          L.y += 22;
          il.forEach(function (q, qi) {
            var sev = String(q.sev || ''), sc = sev === 'Critical' ? [200, 45, 35] : (sev === 'High' ? [237, 89, 31] : [102, 102, 102]);
            doc.setFont('FG43'); doc.setFontSize(7.5); doc.setTextColor(sc[0], sc[1], sc[2]); doc.text(sev.toUpperCase(), M + 12, L.y + 8);
            doc.setFont('FG43'); doc.setFontSize(8.5); doc.setTextColor(21, 21, 21);
            tl[qi].forEach(function (ln, li) { doc.text(ln, M + 12 + 50, L.y + 8 + li * 10.5); });
            var dy = L.y + 8 + (tl[qi].length - 1) * 10.5 + 10;
            var det = [q.status, q.impact, q.target ? 'Target ' + q.target + (q.late ? ' (late)' : '') : '', q.owner ? 'Owner ' + q.owner : '', q.ticket].filter(Boolean).join('   |   ');
            doc.setFont('FG62'); doc.setFontSize(7.5); doc.setTextColor(q.late ? 200 : 85, q.late ? 45 : 85, q.late ? 35 : 85); doc.text(doc.splitTextToSize(det, sw - 50)[0] || '', M + 12 + 50, dy);
            L.y += tl[qi].length * 10.5 + 10 + 5;
          });
          if (r.issuesMore) { doc.setFont('FG62'); doc.setFontSize(7.5); doc.setTextColor(85, 85, 85); doc.text('+ ' + r.issuesMore + ' more open ' + (r.issuesMore === 1 ? 'issue' : 'issues') + '. See the project issues page for the full list.', M + 12 + 50, L.y + 8); L.y += 13; }
        }
        L.y += 6; doc.setDrawColor(217, 217, 217); doc.setLineWidth(0.6); doc.line(M, L.y, PW - M, L.y); L.y += 6;
      });
    });
    // notes
    L.need(70); L.y += 10;
    L.text('HOW TO READ THIS REPORT', { font: 'FG43', size: 9, color: C.orange, after: 2 });
    L.text('Complete counts every item marked Complete, Not Using, or N/A, out of all items in the checklist. Open is every item still outstanding, including internal CentralSquare items. Overdue means the go-live date has passed with items still open. Due soon means go-live is within 30 days and the checklist is under 75% complete. Stale means no update in 14 days or more. Open issues counts issues on each creator\u2019s agencies that are not Resolved or Closed, with critical and high issues in parentheses.', { size: 8.5, lead: 12, color: C.gray });
    L.need(70); L.y += 6;
    L.text('Go-live dates come from the project when one is entered, and otherwise from the scheduled go-live window. Schedule status compares how complete each checklist is with how much of the schedule has passed, from the first scheduled phase to the start of go-live. Ahead or behind means a gap of 10 points or more. Without phase dates, the status uses the go-live date and the completion percentage only, and says so. Project issues lists up to six open issues per project, most serious first.', { size: 8.5, lead: 12, color: C.gray });
    // header/footer
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      if (i > 1) { var lw = 104; doc.addImage(A.logo, 'PNG', M, 30, lw, lw * A.logoAR); doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 50, PW - M, 50); doc.setFont('FG43'); doc.setFontSize(9); doc.setTextColor(51, 51, 51); doc.text('MANAGER REPORT', PW - M, 44, { align: 'right' }); }
      doc.setDrawColor(217, 217, 217); doc.setLineWidth(0.6); doc.line(M, PH - 46, PW - M, PH - 46);
      doc.setFont('FG62'); doc.setFontSize(8.5); doc.setTextColor(51, 51, 51);
      doc.text('Manager Report | ' + m.date, M, PH - 32); doc.text('Page ' + i + ' of ' + n, PW - M, PH - 32, { align: 'right' });
    }
    return doc;
  }
    function bpr(m) { var d1 = bprBuild(m, 0); return bprBuild(m, d1.getNumberOfPages()); }
    function bprBuild(m, total) {
    var doc = mkdoc(), A = g.CS_ASSETS, PWd = 612, pageNo = 1;
    var OR = [237, 89, 31], BL = [22, 142, 252], BLD = [10, 101, 230], TE = [0, 168, 168], LI = [141, 207, 0], BK = [21, 21, 21], G1 = [102, 102, 102], LN = [224, 224, 224], CLo = [246, 246, 246], TIP = [214, 240, 240], WH = [255, 255, 255];
    var ML = 48, CWD = 516, BOTY = 690;
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WDN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    function pd(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function longDate(iso) { var d = pd(iso); return WDN[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
    function rangeText(a, b) { var x = pd(a), y = pd(b); if (a === b) return MON[x.getMonth()] + ' ' + x.getDate() + ', ' + x.getFullYear(); if (x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()) return MON[x.getMonth()] + ' ' + x.getDate() + ' \u2013 ' + y.getDate() + ', ' + y.getFullYear(); return MON[x.getMonth()] + ' ' + x.getDate() + (x.getFullYear() === y.getFullYear() ? '' : ', ' + x.getFullYear()) + ' \u2013 ' + MON[y.getMonth()] + ' ' + y.getDate() + ', ' + y.getFullYear(); }
    function t12(t) { var p = String(t).split(':'), h = +p[0]; return { t: (((h + 11) % 12) + 1) + ':' + p[1], ap: h >= 12 ? 'PM' : 'AM' }; }
    function trange(s, e) { var a = t12(s), b = t12(e); return a.ap === b.ap ? { one: a.t + ' \u2013 ' + b.t + ' ' + b.ap, a: a.t + ' ' + a.ap + ' \u2013', b: b.t + ' ' + b.ap } : { one: a.t + ' ' + a.ap + ' \u2013 ' + b.t + ' ' + b.ap, a: a.t + ' ' + a.ap + ' \u2013', b: b.t + ' ' + b.ap }; }
    function dayHours(d) { var rs = d.rows.filter(function (r) { return r.kind !== 'lunch'; }); return rs.length ? trange(rs[0].s, rs[rs.length - 1].e).one : ''; }
    function fill(c) { doc.setFillColor(c[0], c[1], c[2]); }
    function ink(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function strk(c) { doc.setDrawColor(c[0], c[1], c[2]); }
    function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); ink(color); doc.text(String(s), x, y, o || {}); }
    function Wr(s, font, size, w) { doc.setFont(font); doc.setFontSize(size); return doc.splitTextToSize(String(s), w); }
    function sw(s, font, size, cs) { doc.setFont(font); doc.setFontSize(size); return doc.getTextWidth(String(s)) + (cs || 0) * String(s).length; }
    function LAB(s, x, y, color, size, cs, align) {
      var w = sw(s, 'FG43', size, cs), xx = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
      doc.setFont('FG43'); doc.setFontSize(size); ink(color); doc.text(String(s), xx, y, { charSpace: cs });
    }
    var first = m.agencies[0], more = m.agencies.length > 1 ? ' +' + (m.agencies.length - 1) : '', ndays = m.days.length, nses = 0;
    m.days.forEach(function (d) { d.rows.forEach(function (r) { if (r.kind !== 'lunch') nses++; }); });
    var nowD = new Date(), prepared = MON[nowD.getMonth()] + ' ' + nowD.getDate() + ', ' + nowD.getFullYear();
    function chrome() {
      doc.addImage(A.logo, 'PNG', ML, 30, 104, 104 * A.logoAR);
      LAB(('BUSINESS PRACTICE REVIEW \u2013 ' + first + more).toUpperCase(), ML + CWD, 44, G1, 8.5, 1, 'right');
      strk(OR); doc.setLineWidth(1.3); doc.line(ML, 58, ML + CWD, 58);
      strk(LN); doc.setLineWidth(0.6); doc.line(ML, 708, ML + CWD, 708);
      T(first + more + ' | Business Practice Review Agenda | ' + prepared, ML, 723, 'FG62', 8, G1);
      T('Page ' + pageNo + ' of ' + (total || pageNo), ML + CWD, 723, 'FG62', 8, G1, { align: 'right' });
    }
    function newPage() { doc.addPage(); pageNo++; chrome(); }
    function bullets(list, x, y, w, size, lead, col, dot) {
      list.forEach(function (b) {
        var ls = Wr(b, 'FG62', size, w - 16);
        fill(dot || BK); doc.circle(x + 3, y - size * 0.32, 1.7, 'F');
        for (var i = 0; i < ls.length; i++) T(ls[i], x + 14, y + i * lead, 'FG62', size, col || BK);
        y += ls.length * lead + (lead * 0.18);
      });
      return y;
    }
    function tableHead(y, labels) { fill(OR); doc.rect(ML, y, CWD, 24, 'F'); labels.forEach(function (l) { LAB(l[0], ML + l[1], y + 15, WH, 7.8, 1.4); }); return y + 24; }
    var y, i;
    /* ---- cover ---- */
    fill(OR); doc.triangle(432, 0, 612, 0, 612, 171, 'F');
    fill(BL); doc.triangle(0, 631, 0, 739, 116, 739, 'F');
    fill(BK); doc.rect(0, 739, PWd, 53, 'F');
    LAB('CENTRALSQUARE\u00ae PROFESSIONAL SERVICES', PWd / 2, 770, WH, 9, 2.4, 'center');
    var lw = 280; doc.addImage(A.logo, 'PNG', (PWd - lw) / 2, 148, lw, lw * A.logoAR);
    var dx = (PWd - 87) / 2; fill(OR); doc.rect(dx, 232, 30, 4, 'F'); fill(TE); doc.rect(dx + 35, 232, 14, 4, 'F'); fill(LI); doc.rect(dx + 54, 232, 14, 4, 'F'); fill(BL); doc.rect(dx + 73, 232, 14, 4, 'F');
    LAB('IMPLEMENTATION', PWd / 2, 268, OR, 12, 3.2, 'center');
    T('BUSINESS PRACTICE REVIEW', PWd / 2, 318, 'FG27', 40, BK, { align: 'center' });
    T('AGENDA AND VERIFICATION', PWd / 2, 352, 'FG36', 17, BK, { align: 'center' });
    var cy = 408;
    m.agencies.forEach(function (a) { Wr(a.toUpperCase(), 'FG36', 16, 440).forEach(function (l) { T(l, PWd / 2, cy, 'FG36', 16, OR, { align: 'center' }); cy += 21; }); });
    T(rangeText(m.firstIso, m.lastIso), PWd / 2, cy + 4, 'FG43', 12.5, G1, { align: 'center' });
    var det = [['FACILITATOR', m.facilitator || 'CentralSquare Consultant'], ['SCHEDULE', ndays + (ndays === 1 ? ' day' : ' days') + ' | ' + nses + (nses === 1 ? ' session' : ' sessions')], ['PREPARED BY', 'CentralSquare\u00ae Professional Services']], cw = 190, cx0 = (PWd - cw * 3) / 2, dy = cy + 50;
    det.forEach(function (c, k) {
      var cx = cx0 + k * cw + cw / 2; LAB(c[0], cx, dy, OR, 8, 1.8, 'center');
      Wr(c[1], 'FG62', 10, cw - 20).forEach(function (l, n) { T(l, cx, dy + 18 + n * 14, 'FG62', 10, BK, { align: 'center' }); });
      if (k > 0) { strk(LN); doc.setLineWidth(0.8); doc.line(cx0 + k * cw, dy - 12, cx0 + k * cw, dy + 38); }
    });
    /* ---- about the BPR ---- */
    newPage();
    LAB('ABOUT THE BPR', ML, 96, OR, 8, 1.6);
    T('WHAT IS A BUSINESS PRACTICE REVIEW?', ML, 126, 'FG36', 25, BK);
    y = 158;
    Wr('A Business Practice Review (BPR) is a working session where CentralSquare\u00ae staff lead a guided demonstration of Public Safety Suite\u00ae Pro and its modules, as they apply to your agency. It\u2019s collaborative by design \u2013 your team walks through each module while discussing how it maps to your current processes and procedures. Because it happens early in your implementation, the BPR is where the decisions that shape your configured system are made.', 'FG62', 11.2, CWD).forEach(function (l) { T(l, ML, y, 'FG62', 11.2, BK); y += 17.8; });
    y += 8; fill(CLo); doc.rect(ML, y, CWD, 50, 'F'); fill(OR); doc.rect(ML, y, 3, 50, 'F');
    T('It is imperative that agency staff come prepared to discuss current processes and procedures.', ML + 16, y + 21, 'FG62', 10.8, BK); T('Schedule the appropriate people for each session to ensure a successful BPR.', ML + 16, y + 37, 'FG62', 10.8, BK);
    y += 50 + 34; T('WHY IT MATTERS', ML, y, 'FG36', 9.5, BK); y += 12;
    var cards = [['MAP YOUR WORKFLOWS', 'See how each module supports the way your agency actually works.', OR], ['MAKE DECISIONS', 'Confirm the configuration choices your build team will apply.', BL], ['PREPARE YOUR TEAM', 'Build shared understanding ahead of training and go-live.', TE]], cwc = (CWD - 24) / 3;
    cards.forEach(function (c, k) {
      var x = ML + k * (cwc + 12); strk(LN); doc.setLineWidth(0.7); doc.roundedRect(x, y, cwc, 90, 3, 3, 'S'); fill(c[2]); doc.rect(x, y, cwc, 2.6, 'F');
      T(c[0], x + 14, y + 25, 'FG36', 10.5, BK); Wr(c[1], 'FG62', 10.2, cwc - 28).forEach(function (l, n) { T(l, x + 14, y + 44 + n * 15, 'FG62', 10.2, G1); });
    });
    y += 90 + 34; T('WHAT TO EXPECT', ML, y, 'FG36', 9.5, BK); y += 20;
    y = bullets(['A guided demonstration of each module, tailored to your agency', 'Open discussion of your current processes and procedures', 'Initial configuration by your build team following each demo'], ML + 2, y, CWD, 11, 19, BK);
    y += 20; T('WHO DOES WHAT', ML, y, 'FG36', 9.5, BK); y += 12;
    fill(BK); doc.roundedRect(ML, y, 262, 96, 3, 3, 'F'); fill(CLo); doc.roundedRect(ML + 274, y, 242, 96, 3, 3, 'F');
    T('CENTRALSQUARE LEADS', ML + 16, y + 22, 'FG36', 9.5, OR); bullets(['Demonstrates each module in Pro', 'Answers questions and guides decisions', 'Supports your build team\u2019s configuration'], ML + 14, y + 40, 244, 10.2, 15.5, WH, WH);
    T('YOUR TEAM PROVIDES', ML + 290, y + 22, 'FG36', 9.5, OR); bullets(['Current process and procedure knowledge', 'Decision-makers for each module', 'Build-team members to configure Pro'], ML + 288, y + 40, 224, 10.2, 15.5, BK, BK);
    /* ---- schedule at a glance and preparing ---- */
    newPage();
    LAB('YOUR SCHEDULE', ML, 96, OR, 8, 1.6);
    T('SCHEDULE AT A GLANCE', ML, 126, 'FG36', 25, BK);
    y = tableHead(148, [['DAY', 14], ['DATE', 62], ['FOCUS', 196], ['HOURS', 420]]);
    m.days.forEach(function (d, k) {
      var fl = Wr(d.focus || '', 'FG62', 10, 210), rh = Math.max(32, fl.length * 13 + 16);
      if (y + rh > BOTY) { newPage(); y = tableHead(96, [['DAY', 14], ['DATE', 62], ['FOCUS', 196], ['HOURS', 420]]); }
      if (k % 2 === 1) { fill(CLo); doc.rect(ML, y, CWD, rh, 'F'); }
      T('Day ' + (k + 1), ML + 14, y + 20, 'FG43', 10.5, OR);
      T(longDate(d.iso).replace(/, \d{4}$/, ''), ML + 62, y + 20, 'FG62', 10, BK);
      fl.forEach(function (l, n) { T(l, ML + 196, y + 20 + n * 13, 'FG62', 10, BK); });
      T(dayHours(d), ML + 420, y + 20, 'FG62', 10, G1);
      y += rh;
    });
    strk(LN); doc.setLineWidth(0.6); doc.line(ML, y, ML + CWD, y);
    if (y + 44 + 330 > BOTY) { newPage(); y = 70; }
    y += 44; LAB('BEFORE YOU BEGIN', ML, y, OR, 8, 1.6); y += 28; T('PREPARING FOR YOUR BPR', ML, y, 'FG36', 25, BK);
    y += 36; T('WHO SHOULD ATTEND', ML, y, 'FG36', 9.5, BK); y += 20;
    y = bullets(['Your Project Manager or main decision-maker \u2013 in every session', 'Subject-matter experts for each module being reviewed', 'Build-team members who will configure Pro after each demo'], ML + 2, y, CWD, 11, 19, BK);
    y += 18; T('WHAT YOU\u2019LL NEED', ML, y, 'FG36', 9.5, BK); y += 20;
    var need = ['A conference room or training room reserved for the full schedule', 'Projector and screen, or a large monitor visible to the whole room', 'A networked computer with the current version of Pro installed and tested', 'A dedicated internet connection for CentralSquare staff'];
    for (i = 0; i < need.length; i += 2) {
      var l1 = Wr(need[i], 'FG62', 10.6, 224), l2 = Wr(need[i + 1], 'FG62', 10.6, 224), hh = Math.max(l1.length, l2.length);
      fill(OR); doc.roundedRect(ML + 1, y - 7.5, 7, 7, 1.5, 1.5, 'F'); doc.roundedRect(ML + 266, y - 7.5, 7, 7, 1.5, 1.5, 'F');
      l1.forEach(function (l, n) { T(l, ML + 16, y + n * 14.5, 'FG62', 10.6, BK); }); l2.forEach(function (l, n) { T(l, ML + 281, y + n * 14.5, 'FG62', 10.6, BK); });
      y += hh * 14.5 + 8;
    }
    fill(OR); doc.roundedRect(ML + 1, y - 7.5, 7, 7, 1.5, 1.5, 'F'); T('3\u20135 computers with monitors so build teams can configure Pro after each demo', ML + 16, y, 'FG62', 10.6, BK); y += 26;
    fill(TIP); doc.rect(ML, y, CWD, 46, 'F'); fill(TE); doc.rect(ML, y, 3, 46, 'F');
    T('Tip:', ML + 16, y + 20, 'FG43', 10.2, BK); T('Test your computer, network connection, and Pro version a few days in advance \u2013', ML + 16 + sw('Tip: ', 'FG43', 10.2), y + 20, 'FG62', 10.2, BK); T('confirming everything works ahead of time keeps each session on schedule.', ML + 16, y + 35, 'FG62', 10.2, BK);
    /* ---- agenda days ---- */
    m.days.forEach(function (d) {
      var y0, yy, rn = 0;
      function head(cont) {
        newPage(); rn = 0;
        LAB('AGENDA \u00b7 DAY ' + d.n + (cont ? ' (CONTINUED)' : ''), ML, 94, OR, 8.5, 1.6);
        T(longDate(d.iso).toUpperCase(), ML, 126, 'FG36', 25, BK);
        T((d.focus ? d.focus + '  |  ' : '') + dayHours(d), ML, 148, 'FG62', 10.5, G1);
        y0 = 166; return tableHead(y0, [['TIME', 14], ['TOPIC', 116], ['RECOMMENDED ATTENDEES', 390]]);
      }
      yy = head(false);
      d.rows.forEach(function (r) {
        if (r.kind === 'lunch') {
          if (yy + 28 > BOTY) yy = head(true);
          fill(BLD); doc.rect(ML, yy, CWD, 28, 'F');
          var tx = 'LUNCH \u00b7 ' + t12(r.s).t + ' ' + t12(r.s).ap + ' \u2013 ' + t12(r.e).t + ' ' + t12(r.e).ap, w = sw(tx, 'FG43', 9, 1.6), cx = ML + CWD / 2;
          LAB(tx, cx, yy + 17.5, WH, 9, 1.6, 'center'); fill(WH); doc.circle(cx - w / 2 - 12, yy + 14, 2.2, 'F'); doc.circle(cx + w / 2 + 12, yy + 14, 2.2, 'F'); yy += 28; return;
        }
        var tl = Wr(r.title, 'FG36', 12.2, 258), dl = Wr(r.desc || '', 'FG62', 9.8, 250), al = Wr(r.att || '', 'FG62', 9, 118), tr = trange(r.s, r.e);
        var one = sw(tr.one, 'FG43', 10.5) <= 92, tm = one ? [tr.one] : [tr.a, tr.b];
        var bh = tl.length * 15 + dl.length * 13.6 + 6, rh = Math.max(bh, al.length * 12 + 2, tm.length * 14 + 2) + 28;
        if (yy + rh > BOTY) yy = head(true);
        if (rn % 2 === 1) { fill(CLo); doc.rect(ML, yy, CWD, rh, 'F'); }
        tm.forEach(function (l, k) { T(l, ML + 14, yy + 23 + k * 14, 'FG43', 10.5, OR); });
        tl.forEach(function (l, k) { T(l, ML + 116, yy + 23 + k * 15, 'FG36', 12.2, BK); });
        dl.forEach(function (l, k) { T(l, ML + 116, yy + 23 + tl.length * 15 + 3 + k * 13.6, 'FG62', 9.8, G1); });
        al.forEach(function (l, k) { T(l, ML + 390, yy + 22 + k * 12, 'FG62', 9, G1); });
        yy += rh; rn++; strk(LN); doc.setLineWidth(0.5); doc.line(ML, yy, ML + CWD, yy);
      });
    });
    /* ---- sign-off ---- */
    newPage();
    LAB('MILESTONE AND APPROVAL', ML, 96, OR, 8, 1.6);
    T('BPR VERIFICATION AND SIGN-OFF', ML, 126, 'FG36', 25, BK);
    fill(BK); doc.roundedRect(ML, 152, CWD, 70, 3, 3, 'F'); fill(OR); doc.triangle(ML + CWD - 30, 152, ML + CWD, 152, ML + CWD, 182, 'F');
    LAB('BPR MILESTONE', ML + 16, 174, OR, 8.4, 1.6); T('This phase of the project is tied to a billing milestone. Please refer to your contract', ML + 16, 192, 'FG62', 10.6, WH); T('for details.', ML + 16, 208, 'FG62', 10.6, WH);
    y = 262; ['We certify that we agree to the proposed Business Practice Review agenda with', 'CentralSquare Technologies and the topics listed in this document.'].forEach(function (l) { T(l, ML, y, 'FG62', 11, BK); y += 19.5; });
    y += 34; var colsx = [[ML, 200, 'SIGNATURE'], [ML + 222, 144, 'POSITION'], [ML + 388, 128, 'DATE']];
    m.agencies.forEach(function (a) {
      if (y > BOTY - 70) { newPage(); y = 110; }
      fill(OR); doc.rect(ML, y - 9, 3, 12, 'F'); T(a, ML + 10, y, 'FG43', 10.5, BK);
      var ly = y + 24; colsx.forEach(function (c) { strk(BK); doc.setLineWidth(0.9); doc.line(c[0], ly, c[0] + c[1], ly); LAB(c[2], c[0], ly + 13, G1, 7.4, 1.5); });
      y += 88;
    });
    return doc;
    }

    function trn(m) {
    var doc = mkdoc(), A = g.CS_ASSETS, ICON = g.CS_ICON, PWd = 612, PHt = 792;
    var OR = [237, 89, 31], BL = [22, 142, 252], GR = [0, 121, 90], TE = [0, 200, 176], LI = [160, 214, 0], BK = [21, 21, 21], G1 = [85, 85, 85], G2 = [138, 138, 138], LN = [224, 224, 224], CLo = [246, 246, 246], TIP = [224, 246, 240], WH = [255, 255, 255], DG = [51, 51, 51];
    var ML = 48, CWD = 516, BOTY = 690, pageNo = 1;
    function fill(c) { doc.setFillColor(c[0], c[1], c[2]); }
    function ink(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function strk(c) { doc.setDrawColor(c[0], c[1], c[2]); }
    function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); ink(color); doc.text(String(s), x, y, o || {}); }
    function Wr(s, font, size, w) { doc.setFont(font); doc.setFontSize(size); return doc.splitTextToSize(String(s), w); }
    function sw(s, font, size, cs) { doc.setFont(font); doc.setFontSize(size); return doc.getTextWidth(String(s)) + (cs || 0) * String(s).length; }
    function LAB(s, x, y, color, size, cs, align) {
      var w = sw(s, 'FG43', size, cs), xx = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
      doc.setFont('FG43'); doc.setFontSize(size); ink(color); doc.text(String(s), xx, y, { charSpace: cs });
    }
    function chrome() {
      if (ICON) doc.addImage(ICON, 'PNG', ML, 34, 14, 14);
      T('CentralSquare Technologies', ML + 19, 44.5, 'FG43', 9.5, BK);
      T('Training Plan', ML + CWD, 44.5, 'FG62', 8.5, G2, { align: 'right' });
      strk(OR); doc.setLineWidth(1.3); doc.line(ML, 58, ML + CWD, 58);
      strk(LN); doc.setLineWidth(0.6); doc.line(ML, 708, ML + CWD, 708);
      T('CentralSquare Technologies \u00b7 Professional Services', ML, 723, 'FG62', 8, G2);
      T(String(pageNo), ML + CWD, 723, 'FG62', 8.5, G2, { align: 'right' });
    }
    function newPage() { doc.addPage(); pageNo++; chrome(); }
    function bullets(list, x, y, w, size, lead, col, dot) {
      list.forEach(function (b) {
        var ls = Wr(b, 'FG62', size, w - 16);
        fill(dot || BK); doc.circle(x + 3, y - size * 0.32, 1.7, 'F');
        for (var i = 0; i < ls.length; i++) T(ls[i], x + 14, y + i * lead, 'FG62', size, col || BK);
        y += ls.length * lead + (lead * 0.18);
      });
      return y;
    }
    /* ---- cover ---- */
    fill(OR); doc.triangle(432, 0, 612, 0, 612, 171, 'F');
    fill(BL); doc.triangle(0, 631, 0, 739, 116, 739, 'F');
    fill(BK); doc.rect(0, 739, PWd, 53, 'F');
    var lw = 300; doc.addImage(A.logo, 'PNG', (PWd - lw) / 2, 186, lw, lw * A.logoAR);
    var dx = (PWd - 87) / 2; fill(OR); doc.rect(dx, 276, 30, 4, 'F'); fill(TE); doc.rect(dx + 35, 276, 14, 4, 'F'); fill(LI); doc.rect(dx + 54, 276, 14, 4, 'F'); fill(BL); doc.rect(dx + 73, 276, 14, 4, 'F');
    LAB('IMPLEMENTATION', PWd / 2, 314, OR, 13, 3.2, 'center');
    T('TRAINING PLAN', PWd / 2, 366, 'FG27', 40, BK, { align: 'center' });
    T('AGENDA & CLASS GUIDE', PWd / 2, 406, 'FG36', 18, BK, { align: 'center' });
    T('A guide to your training: the weekly schedule, what each class', PWd / 2, 448, 'FG62', 12, G1, { align: 'center' });
    T('covers, and who we recommend attends.', PWd / 2, 466, 'FG62', 12, G1, { align: 'center' });
    var cols = [['AGENCY', m.agencies], ['DATES', [m.dates]], [m.trainers.length > 1 ? 'TRAINERS' : 'TRAINER', m.trainers.length ? m.trainers : ['CentralSquare Trainer']]], cwid = 160, cx0 = (PWd - cwid * 3) / 2, maxl = 1, cl = [];
    cols.forEach(function (c) { var ls = []; c[1].forEach(function (v) { Wr(v, 'FG62', 10.5, cwid - 28).forEach(function (x) { ls.push(x); }); }); cl.push(ls); if (ls.length > maxl) maxl = ls.length; });
    cols.forEach(function (c, i) {
      var cx = cx0 + i * cwid + cwid / 2; LAB(c[0], cx, 530, OR, 8, 1.8, 'center');
      cl[i].forEach(function (ln, k) { T(ln, cx, 548 + k * 14, 'FG62', 10.5, BK, { align: 'center' }); });
      if (i > 0) { strk(LN); doc.setLineWidth(0.8); doc.line(cx0 + i * cwid, 516, cx0 + i * cwid, 538 + maxl * 14); }
    });
    /* ---- about training ---- */
    newPage();
    LAB('ABOUT YOUR TRAINING', ML, 96, OR, 8, 1.6);
    T('WHAT TO EXPECT FROM TRAINING', ML, 126, 'FG36', 25, BK);
    var p1 = Wr('This training plan outlines the expected dates and training deliverables agreed upon by the assigned resource, the project manager, and your agency. Each class focuses on the work your staff does in Public Safety Suite Professional. The weekly agendas show when each class meets, who leads it, and who attends. The class guide defines each class: its topics, prerequisites, and recommended attendees.', 'FG62', 11.2, CWD), y = 158;
    p1.forEach(function (l) { T(l, ML, y, 'FG62', 11.2, BK); y += 17.8; });
    y += 8; fill(CLo); doc.rect(ML, y, CWD, 50, 'F'); fill(OR); doc.rect(ML, y, 3, 50, 'F');
    T('Attendance matters. Please schedule the recommended attendees for each class so every', ML + 16, y + 21, 'FG62', 10.8, BK); T('team member learns the part of the Suite they will use every day.', ML + 16, y + 37, 'FG62', 10.8, BK);
    y += 50 + 34; T('WHY IT MATTERS', ML, y, 'FG36', 9.5, BK); y += 12;
    var cards = [['LEARN THE WORKFLOWS', 'See how each module supports the way your staff actually work.', OR], ['PRACTICE WITH THE TRAINER', 'Work through real tasks while your trainer guides each step.', BL], ['BE READY FOR GO-LIVE', 'Build confidence across every role before the system is live.', GR]], cwc = (CWD - 24) / 3;
    cards.forEach(function (c, i) {
      var x = ML + i * (cwc + 12); strk(LN); doc.setLineWidth(0.7); doc.roundedRect(x, y, cwc, 90, 3, 3, 'S'); fill(c[2]); doc.rect(x, y, cwc, 2.6, 'F');
      T(c[0], x + 14, y + 25, 'FG36', 10.5, BK); Wr(c[1], 'FG62', 10.2, cwc - 28).forEach(function (l, k) { T(l, x + 14, y + 44 + k * 15, 'FG62', 10.2, G1); });
    });
    y += 90 + 34; T('WHAT TO EXPECT', ML, y, 'FG36', 9.5, BK); y += 20;
    y = bullets(['Instructor-led classes, taught by the trainer shown on each day of the agenda', 'Hands-on practice and time for your questions in every class', 'A class guide that lists the topics and recommended attendees for each class'], ML + 2, y, CWD, 11, 19, BK);
    y += 20; T('WHO DOES WHAT', ML, y, 'FG36', 9.5, BK); y += 12;
    fill(BK); doc.roundedRect(ML, y, 262, 96, 3, 3, 'F'); fill(CLo); doc.roundedRect(ML + 274, y, 242, 96, 3, 3, 'F');
    T('CENTRALSQUARE LEADS', ML + 16, y + 22, 'FG36', 9.5, OR); bullets(['Teaches each class and demonstrates each workflow', 'Answers questions and guides practice', 'Adjusts the pace to your team'], ML + 14, y + 40, 244, 10.2, 15.5, WH, WH);
    T('YOUR TEAM PROVIDES', ML + 290, y + 22, 'FG36', 9.5, OR); bullets(['The recommended attendees for each class', 'A training lead to coordinate attendance', 'Time away from regular duties to practice'], ML + 288, y + 40, 224, 10.2, 15.5, BK, BK);
    /* ---- preparing ---- */
    newPage();
    LAB('BEFORE YOU BEGIN', ML, 96, OR, 8, 1.6);
    T('PREPARING FOR TRAINING', ML, 126, 'FG36', 25, BK);
    y = 162; T('WHO SHOULD ATTEND', ML, y, 'FG36', 9.5, BK); y += 20;
    y = bullets(['Your Project Manager or training lead \u2013 in the first class of each week', 'The recommended attendees for each class, listed in the class guide', 'Supervisors who will coach their staff after go-live'], ML + 2, y, CWD, 11, 19, BK);
    y += 18; T('WHAT YOU\u2019LL NEED', ML, y, 'FG36', 9.5, BK); y += 20;
    var need = ['A computer for every attendee, signed in to the Suite before the first class', 'A quiet space where attendees can focus for the full session'];
    if (m.hasRemote) need.push('Remote classes: a reliable internet connection, speakers or a headset, and a microphone', 'Remote classes: the meeting link your trainer sends before each week');
    if (m.hasOnsite) need.push('On-site classes: a training room with a projector or large monitor visible to everyone', 'On-site classes: space for the trainer and a networked computer with the Suite installed for each attendee');
    need.push('Your questions and real examples from your daily work');
    for (var i = 0; i < need.length; i += 2) {
      var l1 = Wr(need[i], 'FG62', 10.6, 224), l2 = need[i + 1] ? Wr(need[i + 1], 'FG62', 10.6, 224) : [], hh = Math.max(l1.length, l2.length);
      fill(OR); doc.roundedRect(ML + 1, y - 7.5, 7, 7, 1.5, 1.5, 'F'); if (need[i + 1]) doc.roundedRect(ML + 266, y - 7.5, 7, 7, 1.5, 1.5, 'F');
      l1.forEach(function (l, k) { T(l, ML + 16, y + k * 14.5, 'FG62', 10.6, BK); }); l2.forEach(function (l, k) { T(l, ML + 281, y + k * 14.5, 'FG62', 10.6, BK); });
      y += hh * 14.5 + 8;
    }
    y += 12; fill(TIP); doc.rect(ML, y, CWD, 46, 'F'); fill(GR); doc.rect(ML, y, 3, 46, 'F');
    T('Tip:', ML + 16, y + 20, 'FG43', 10.2, BK); T('Test every attendee\u2019s sign-in a few days before the first class \u2013 it keeps the', ML + 16 + sw('Tip: ', 'FG43', 10.2), y + 20, 'FG62', 10.2, BK); T('first session on schedule.', ML + 16, y + 35, 'FG62', 10.2, BK);

    /* ---- at a glance ---- */
    newPage();
    LAB('SUMMARY', ML, 96, OR, 8, 1.6);
    T('TRAINING AT A GLANCE', ML, 126, 'FG36', 25, BK);
    var det = [['AGENCY', m.agencies.join(', ')], ['DATES', m.dates]];
    if (m.details.timezone) det.push(['TIME ZONE', m.details.timezone]);
    det.push(['RECORDED SESSIONS', m.details.recorded || 'No']);
    if (m.details.server) det.push(['SERVER', m.details.server]);
    if (m.details.deploy) det.push(['DEPLOYMENT', m.details.deploy]);
    if (m.details.tweeks) det.push(['TRAINING WEEKS', m.details.tweeks]);
    if (m.details.contact) det.push(['AGENCY CONTACT', m.details.contact]);
    if (m.details.pm) det.push(['PROJECT MANAGER', m.details.pm]);
    if (m.details.ba) det.push(['BUSINESS ANALYST', m.details.ba]);
    y = 150; var half2 = Math.ceil(det.length / 2);
    fill(CLo); doc.rect(ML, y, CWD, half2 * 34 + 14, 'F'); fill(OR); doc.rect(ML, y, 3, half2 * 34 + 14, 'F');
    det.forEach(function (d, i) { var col = i < half2 ? 0 : 1, row = i < half2 ? i : i - half2, x = ML + 18 + col * 250, yy = y + 22 + row * 34; LAB(d[0], x, yy, OR, 7.6, 1.4); Wr(d[1], 'FG62', 10.6, 226).slice(0, 2).forEach(function (l, k) { T(l, x, yy + 13 + k * 12, 'FG62', 10.6, BK); }); });
    y += half2 * 34 + 14 + 26;
    function wkHead() { fill(BK); doc.rect(ML, y, CWD, 24, 'F'); LAB('WEEK', ML + 14, y + 15, WH, 7.6, 1.4); LAB('DATES', ML + 124, y + 15, WH, 7.6, 1.4); LAB('DELIVERY', ML + 232, y + 15, WH, 7.6, 1.4); LAB('TRAINER', ML + 292, y + 15, WH, 7.6, 1.4); LAB('CLASSES', ML + 380, y + 15, WH, 7.6, 1.4); y += 24; }
    var gy0 = y; wkHead();
    m.weeks.forEach(function (wk) {
      var cl = Wr(wk.title, 'FG62', 9, 128), tl = Wr(wk.trainers.join(', ') || '\u2013', 'FG62', 9.4, 80), dl = Wr(wk.range, 'FG62', 9.4, 96), ll = Wr(wk.label, 'FG43', 10, 104), rh = Math.max(cl.length, tl.length, dl.length, ll.length, 1) * 12 + 18;
      if (y + rh > BOTY) { strk(LN); doc.setLineWidth(0.8); doc.rect(ML, gy0, CWD, y - gy0, 'S'); newPage(); y = 100; gy0 = y; wkHead(); }
      ll.forEach(function (l, k) { T(l, ML + 14, y + 17 + k * 12, 'FG43', 10, OR); }); dl.forEach(function (l, k) { T(l, ML + 124, y + 17 + k * 12, 'FG62', 9.4, BK); });
      T(wk.mode || '\u2013', ML + 232, y + 17, 'FG62', 9.4, BK); tl.forEach(function (l, k) { T(l, ML + 292, y + 17 + k * 12, 'FG62', 9.4, BK); }); cl.forEach(function (l, k) { T(l, ML + 380, y + 17 + k * 12, 'FG62', 9, G1); });
      y += rh; strk(LN); doc.setLineWidth(0.6); doc.line(ML, y, ML + CWD, y);
    });
    strk(LN); doc.setLineWidth(0.8); doc.rect(ML, gy0, CWD, y - gy0, 'S');
    /* ---- weekly agendas: one calendar page per week ---- */
    var FAM = { a: [22, 142, 252], b: [237, 89, 31], c: [0, 168, 168], d: [141, 207, 0], e: [136, 136, 136] };
    function tint(c, k) { return [Math.round(c[0] + (255 - c[0]) * k), Math.round(c[1] + (255 - c[1]) * k), Math.round(c[2] + (255 - c[2]) * k)]; }
    function hlab(h) { return (h % 12 || 12) + ' ' + (h < 12 ? 'AM' : 'PM'); }
    function fitLines(s, font, size, w, maxL) {
      var ls = Wr(s, font, size, w); if (ls.length <= maxL) return ls;
      ls = ls.slice(0, maxL); var last = ls[maxL - 1];
      while (last.length > 1 && sw(last + '\u2026', font, size) > w) last = last.slice(0, -1);
      ls[maxL - 1] = last.replace(/\s+$/, '') + '\u2026'; return ls;
    }
    var tzAbbr = (/\(([A-Za-z]+)\)/.exec(m.details.timezone || '') || [])[1] || '';
    m.weeks.forEach(function (wk) {
      var yy = 0, started = false;
      function weekHead(cont) {
        newPage(); LAB('WEEKLY AGENDA' + (cont ? ' (CONTINUED)' : ''), ML, 94, OR, 8.5, 1.6);
        var ttl = wk.label.toUpperCase(), tsz = 25; while (sw(ttl, 'FG36', tsz) > CWD && tsz > 14) tsz -= 1; T(ttl, ML, 126, 'FG36', tsz, BK);
        T(wk.range + (wk.mode ? '  \u00b7  ' + wk.mode : ''), ML, 146, 'FG62', 11, G1);
        return 160;
      }
      yy = weekHead(false);
      /* info strip */
      var cells = []; if (wk.mode) cells.push(['DELIVERY', wk.mode]); if (wk.location) cells.push(['LOCATION', wk.location]); if (wk.trainers.length) cells.push([wk.trainers.length > 1 ? 'TRAINERS' : 'TRAINER', wk.trainers.join(', ')]); if (m.details.timezone) cells.push(['TIME ZONE', m.details.timezone]);
      if (cells.length) {
        var cw = CWD / cells.length, sh = 20;
        cells.forEach(function (c, i) { var ls = Wr(c[1], 'FG62', 10, cw - 22).slice(0, 2); sh = Math.max(sh, 14 + ls.length * 12); });
        fill(CLo); doc.rect(ML, yy, CWD, sh + 12, 'F'); fill(OR); doc.rect(ML, yy, 3, sh + 12, 'F');
        cells.forEach(function (c, i) { var x = ML + i * cw + 16; LAB(c[0], x, yy + 15, OR, 7.4, 1.4); Wr(c[1], 'FG62', 10, cw - 22).slice(0, 2).forEach(function (l, k) { T(l, x, yy + 28 + k * 12, 'FG62', 10, BK); }); if (i > 0) { strk(LN); doc.setLineWidth(0.7); doc.line(ML + i * cw, yy + 8, ML + i * cw, yy + sh + 4); } });
        yy += sh + 12 + 12;
      }
      /* grid */
      var days = wk.days, nd = days.length, mins = [], maxs = [];
      days.forEach(function (d) { d.rows.forEach(function (r) { if (r.sm != null) { mins.push(r.sm); maxs.push(r.em); } }); });
      var h0 = mins.length ? Math.floor(Math.min.apply(null, mins) / 60) : 8, h1 = mins.length ? Math.ceil(Math.max.apply(null, maxs) / 60) : 17; if (h1 - h0 < 4) h1 = h0 + 4;
      var H = h1 - h0, axisW = 40, gx = ML + axisW, gw = CWD - axisW, colW = gw / nd, hdrH = 38, gTop = yy;
      var legFull = 0; wk.legend.forEach(function (c) { legFull += 16 + Wr(c.att, 'FG62', 9, CWD - 22).length * 11.5 + 6; }); if (wk.legend.length) legFull += 38;
      var colWd = (CWD - 16) / 2, legComp = 0, pairH = [];
      for (var q = 0; q < wk.legend.length; q += 2) { var hq = 0; [wk.legend[q], wk.legend[q + 1]].forEach(function (c) { if (c) hq = Math.max(hq, 15 + fitLines(c.att, 'FG62', 8.6, colWd - 22, 3).length * 10.2 + 4); }); pairH.push(hq); legComp += hq; }
      if (wk.legend.length) legComp += 38;
      var notesH = wk.notes ? 40 + Wr(wk.notes, 'FG62', 9.6, CWD - 36).length * 12.4 : 0;
      var availBase = BOTY - gTop - hdrH - notesH - 12, useComp = (availBase - legFull) / H < 34, legH = useComp ? legComp : legFull;
      var ppH = Math.max(useComp ? 16 : 26, Math.min(50, (availBase - legH) / H)), bodyTop = gTop + hdrH, bodyH = H * ppH;
      for (var hh = h0; hh <= h1; hh++) { var ly = bodyTop + (hh - h0) * ppH; strk([226, 226, 226]); doc.setLineWidth(0.5); doc.line(gx, ly, gx + gw, ly); T(hlab(hh), ML + axisW - 6, ly + 3, 'FG62', 7.6, G2, { align: 'right' }); }
      if (tzAbbr) LAB(tzAbbr, ML + axisW - 6, gTop + hdrH - 6, G2, 7, 1, 'right');
      days.forEach(function (d, i) {
        var x = gx + i * colW;
        fill(BK); doc.rect(x + 1, gTop, colW - 2, hdrH, 'F');
        T(d.dayName.toUpperCase(), x + 9, gTop + 14, 'FG36', Math.min(11, Math.max(8.5, colW / 9)), WH);
        T(d.date.slice(0, 5), x + 9, gTop + 25, 'FG62', 8.6, [246, 246, 246]);
        if (d.trainer) Wr(d.trainer, 'FG43', 7.6, colW - 16).slice(0, 1).forEach(function (l) { T(l, x + 9, gTop + 34, 'FG43', 7.6, [170, 170, 170]); });
        if (i > 0) { strk([238, 238, 238]); doc.setLineWidth(0.5); doc.line(x, bodyTop, x, bodyTop + bodyH); }
        if (d.travel) {
          var tx = x + 3, ty = bodyTop + 1, tw = colW - 6, th = bodyH - 2;
          fill([248, 248, 248]); doc.rect(tx, ty, tw, th, 'F'); strk([210, 210, 210]); doc.setLineWidth(0.6);
          for (var c0 = tx - (ty + th); c0 <= tx + tw - ty; c0 += 11) { var xs = Math.max(tx, c0 + ty), xe = Math.min(tx + tw, c0 + ty + th); if (xs < xe) doc.line(xs, xs - c0, xe, xe - c0); }
          strk([200, 200, 200]); doc.setLineWidth(0.8); doc.rect(tx, ty, tw, th, 'S');
          doc.setFont('FG43'); doc.setFontSize(10); ink(G1); var tl = 'TRAVEL DAY', twd = doc.getTextWidth(tl) + 2 * tl.length;
          fill(WH); doc.rect(tx + tw / 2 - 9, ty + th / 2 - twd / 2 - 8, 18, twd + 16, 'F'); doc.text(tl, tx + tw / 2 + 3.5, ty + th / 2 + twd / 2, { angle: 90, charSpace: 2 });
          return;
        }
        var rows = d.rows.filter(function (r) { return r.sm != null; }).slice().sort(function (a, b) { return a.sm - b.sm; }), lanes = [];
        rows.forEach(function (r) { var ln = 0; while (lanes[ln] !== undefined && lanes[ln] > r.sm) ln++; r.lane = ln; lanes[ln] = r.em; });
        var L = Math.max(1, lanes.length);
        rows.forEach(function (r) {
          var bx = x + 3 + r.lane * ((colW - 6) / L), bw = (colW - 6) / L - (L > 1 ? 2 : 0), by = bodyTop + (r.sm / 60 - h0) * ppH + 1, bh = (r.em - r.sm) / 60 * ppH - 2;
          if (r.kind === 'lunch') {
            fill([236, 236, 236]); doc.rect(bx, by, bw, bh, 'F');
            if (bh >= 24) { LAB('LUNCH', bx + bw / 2, by + bh / 2 - 1, G1, 7.6, 1.6, 'center'); T(r.time, bx + bw / 2, by + bh / 2 + 8.5, 'FG62', 7.6, G1, { align: 'center' }); } else LAB('LUNCH', bx + bw / 2, by + bh / 2 + 2.6, G1, 7.6, 1.6, 'center');
            return;
          }
          var col = FAM[r.fam] || FAM.e;
          fill(tint(col, 0.84)); doc.rect(bx, by, bw, bh, 'F'); fill(col); doc.rect(bx, by, 3.5, bh, 'F');
          var tx2 = bx + 9, tw2 = bw - 13, maxLines = Math.max(1, Math.floor((bh - 9) / 10.4) - 1 - (r.group ? 1 : 0)), size = tw2 < 70 ? 8.8 : 9.4;
          var tl2 = fitLines(r.title, 'FG36', size, tw2, Math.max(1, maxLines)), ty2 = by + 10.5;
          tl2.forEach(function (l, k) { T(l, tx2, ty2 + k * 10.2, 'FG36', size, BK); }); ty2 += tl2.length * 10.2;
          var lim = by + bh - 3, gcol = r.fam === 'd' ? [85, 120, 0] : (r.fam === 'e' ? G1 : [col[0] * .82, col[1] * .82, col[2] * .82]);
          if (r.group && ty2 + 9.6 <= lim) {
            T(r.time, tx2, ty2, 'FG62', 8.2, G1); ty2 += 9.6;
            fitLines(r.group, 'FG43', 8.2, tw2, 2).forEach(function (l, k) { if (ty2 + k * 9.4 < by + bh - 1) T(l, tx2, ty2 + k * 9.4, 'FG43', 8.2, gcol); });
          } else if (r.group && ty2 <= lim) {
            T(fitLines(r.time + ' \u00b7 ' + r.group, 'FG62', 7.8, tw2, 1)[0], tx2, ty2, 'FG62', 7.8, gcol);
          } else if (ty2 <= lim) { T(r.time, tx2, ty2, 'FG62', 8.2, G1); }
        });
      });
      strk([210, 210, 210]); doc.setLineWidth(0.6); doc.line(gx, bodyTop + bodyH, gx + gw, bodyTop + bodyH);
      yy = bodyTop + bodyH + 18;
      /* legend: what each class is and who attends */
      if (wk.legend.length) {
        if (yy + 30 > BOTY) yy = weekHead(true) + 14;
        LAB('CLASSES AND RECOMMENDED ATTENDEES', ML, yy, OR, 8, 1.6); yy += 14;
        if (useComp) {
          for (var q2 = 0; q2 < wk.legend.length; q2 += 2) {
            var ph = pairH[q2 / 2];
            if (yy + ph > BOTY) { yy = weekHead(true) + 14; LAB('CLASSES AND RECOMMENDED ATTENDEES', ML, yy, OR, 8, 1.6); yy += 14; }
            [wk.legend[q2], wk.legend[q2 + 1]].forEach(function (c, k) {
              if (!c) return; var lx = ML + k * (colWd + 16);
              fill(FAM[c.fam] || FAM.e); doc.rect(lx, yy - 8, 8, 8, 'F');
              Wr(c.title, 'FG36', 9.6, colWd - 22).slice(0, 1).forEach(function (l) { T(l, lx + 14, yy, 'FG36', 9.6, BK); });
              fitLines(c.att, 'FG62', 8.6, colWd - 22, 3).forEach(function (l, n) { T(l, lx + 14, yy + 10.5 + n * 10.2, 'FG62', 8.6, G1); });
            });
            yy += ph;
          }
        } else {
          wk.legend.forEach(function (c) {
            var al = Wr(c.att, 'FG62', 9, CWD - 22), rh = 16 + al.length * 11.5 + 6;
            if (yy + rh > BOTY) { yy = weekHead(true) + 14; LAB('CLASSES AND RECOMMENDED ATTENDEES', ML, yy, OR, 8, 1.6); yy += 14; }
            fill(FAM[c.fam] || FAM.e); doc.rect(ML, yy - 8, 8, 8, 'F');
            T(c.title, ML + 16, yy, 'FG36', 10.4, BK); al.forEach(function (l, k) { T(l, ML + 16, yy + 12 + k * 11.5, 'FG62', 9, G1); }); yy += rh;
          });
        }
      }
      if (wk.notes) {
        var nl = Wr(wk.notes, 'FG62', 9.6, CWD - 36), nh = 30 + nl.length * 12.4;
        if (yy + 10 + nh > BOTY) yy = weekHead(true) + 14; else yy += 10;
        fill(CLo); doc.rect(ML, yy, CWD, nh, 'F'); fill(G2); doc.rect(ML, yy, 3, nh, 'F'); LAB('NOTES', ML + 16, yy + 16, G1, 8, 1.6); nl.forEach(function (l, k) { T(l, ML + 16, yy + 30 + k * 12.4, 'FG62', 9.6, BK); });
      }
    });
    /* ---- class guide ---- */
    var cy = 0, first = true;
    function guideHead(cont) { newPage(); LAB('CLASS GUIDE' + (cont ? ' (CONTINUED)' : ''), ML, 94, OR, 8.5, 1.6); T('WHAT EACH CLASS COVERS', ML, 126, 'FG36', 25, BK); return 150; }
    cy = guideHead(false);
    m.classes.forEach(function (c) {
      var half = Math.ceil(c.covers.length / 2), L = c.covers.slice(0, half), R = c.covers.slice(half);
      function colH(list) { var h = 0; list.forEach(function (b) { h += Wr(b, 'FG62', 9.8, 238).length * 13 + 3; }); return h; }
      var schedLines = Wr(c.sched.join('   |   '), 'FG62', 9, CWD - 28), attLines = Wr(c.attendees, 'FG62', 9.8, CWD - 28), preLines = c.pre ? Wr(c.pre, 'FG62', 9.8, CWD - 28) : [];
      var h = 36 + schedLines.length * 12 + 18 + attLines.length * 13 + (preLines.length ? 18 + preLines.length * 13 : 0) + 24 + Math.max(colH(L), colH(R)) + 14;
      if (c.para) h = 36 + schedLines.length * 12 + 18 + attLines.length * 13 + (preLines.length ? 18 + preLines.length * 13 : 0) + 24 + Wr(c.para, 'FG62', 9.8, CWD - 28).length * 13 + 14;
      if (cy + h > BOTY) cy = guideHead(true);
      strk(LN); doc.setLineWidth(0.7); doc.roundedRect(ML, cy, CWD, h, 3, 3, 'S'); fill(OR); doc.rect(ML, cy, CWD, 2.6, 'F');
      T(c.title, ML + 14, cy + 25, 'FG36', 13.5, BK);
      var yy2 = cy + 40; schedLines.forEach(function (l) { T(l, ML + 14, yy2, 'FG62', 9, G2); yy2 += 12; });
      yy2 += 8; LAB('RECOMMENDED ATTENDEES', ML + 14, yy2, OR, 7.6, 1.4); yy2 += 13; attLines.forEach(function (l) { T(l, ML + 14, yy2, 'FG62', 9.8, BK); yy2 += 13; });
      if (preLines.length) { yy2 += 8; LAB('PREREQUISITE', ML + 14, yy2, OR, 7.6, 1.4); yy2 += 13; preLines.forEach(function (l) { T(l, ML + 14, yy2, 'FG62', 9.8, BK); yy2 += 13; }); }
      yy2 += 12; LAB('WHAT WE WILL COVER', ML + 14, yy2, OR, 7.6, 1.4); yy2 += 14;
      if (c.para) { Wr(c.para, 'FG62', 9.8, CWD - 28).forEach(function (l) { T(l, ML + 14, yy2, 'FG62', 9.8, BK); yy2 += 13; }); }
      else { bullets(L, ML + 12, yy2, 250, 9.8, 13, BK); bullets(R, ML + 272, yy2, 250, 9.8, 13, BK); }
      cy += h + 12;
    });
    /* ---- sign-off ---- */
    newPage();
    LAB('SCHEDULE & APPROVAL', ML, 96, OR, 8, 1.6);
    T('TRAINING VERIFICATION & SIGN-OFF', ML, 126, 'FG36', 25, BK);
    y = 164; ['All parties agree to the proposed training schedule and sessions listed within. If the proposed schedule includes Train the Trainer sessions, all parties agree the customer assumes responsibility for ensuring end users are fully trained in order to facilitate a successful go-live. Additionally, parties agree the sessions listed in this document complete all required training per the terms of the contract relating to this project. Any changes identified at a later date may incur additional charges and/or may delay the project.'].forEach(function (para) { Wr(para, 'FG62', 11, CWD).forEach(function (l) { T(l, ML, y, 'FG62', 11, BK); y += 19.5; }); });
    y += 34; var rowsN = Math.max(3, m.agencies.length), colsx = [[ML, 200, 'SIGNATURE'], [ML + 222, 144, 'POSITION'], [ML + 388, 128, 'DATE']];
    for (var s = 0; s < rowsN; s++) {
      colsx.forEach(function (c) { strk(BK); doc.setLineWidth(0.9); doc.line(c[0], y, c[0] + c[1], y); LAB(c[2], c[0], y + 13, G1, 7.4, 1.5); });
      if (m.agencies[s] && rowsN > 3) T(m.agencies[s], ML, y - 5, 'FG62', 8.6, G2);
      y += 62; if (y > BOTY - 20 && s < rowsN - 1) { newPage(); y = 110; }
    }
    return doc;
  }
    function prov(m) {
    var doc = mkdoc(), A = g.CS_ASSETS, ICON = g.CS_ICON, PWd = 612;
    var OR = [237, 89, 31], BL = [22, 142, 252], TE = [0, 200, 176], LI = [160, 214, 0], BK = [21, 21, 21], G1 = [85, 85, 85], G2 = [138, 138, 138], LN = [224, 224, 224], CLo = [246, 246, 246], WH = [255, 255, 255];
    var ML = 48, CWD = 516, BOT = 696, pageNo = 1;
    var SC = { x: [136, 136, 136], p: [22, 142, 252], r: [0, 168, 168], g: [237, 89, 31], c: [141, 207, 0], u: [102, 102, 102], n: [190, 190, 190] };
    var ST = { x: [90, 90, 90], p: [10, 101, 230], r: [0, 120, 120], g: [184, 62, 14], c: [70, 110, 0], u: [85, 85, 85], n: [130, 130, 130] };
    function fill(c) { doc.setFillColor(c[0], c[1], c[2]); }
    function ink(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function strk(c) { doc.setDrawColor(c[0], c[1], c[2]); }
    function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); ink(color); doc.text(String(s), x, y, o || {}); }
    function Wr(s, font, size, w) { doc.setFont(font); doc.setFontSize(size); return doc.splitTextToSize(String(s), w); }
    function sw(s, font, size, cs) { doc.setFont(font); doc.setFontSize(size); return doc.getTextWidth(String(s)) + (cs || 0) * String(s).length; }
    function LAB(s, x, y, color, size, cs, align) {
      var w = sw(s, 'FG43', size, cs), xx = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
      doc.setFont('FG43'); doc.setFontSize(size); ink(color); doc.text(String(s), xx, y, { charSpace: cs });
    }
    function chrome() {
      var hlw = 120; doc.addImage(A.logo, 'PNG', ML, 27, hlw, hlw * A.logoAR);
      T('Provisioning Guide', ML + CWD, 40, 'FG62', 8.5, G2, { align: 'right' });
      strk(OR); doc.setLineWidth(1.3); doc.line(ML, 58, ML + CWD, 58);
    }
    function newPage() { doc.addPage(); pageNo++; chrome(); return 92; }
    function bar(x, y, w, h, p, col) { fill([228, 228, 228]); doc.rect(x, y, w, h, 'F'); if (p > 0) { fill(col || OR); doc.rect(x, y, Math.max(1.5, w * Math.min(p, 100) / 100), h, 'F'); } }
    var full = m.version === 'full';
    /* ---- cover ---- */
    fill(OR); doc.triangle(432, 0, 612, 0, 612, 171, 'F');
    fill(BL); doc.triangle(0, 631, 0, 739, 116, 739, 'F');
    fill(BK); doc.rect(0, 739, PWd, 53, 'F');
    var lw = 300; doc.addImage(A.logo, 'PNG', (PWd - lw) / 2, 186, lw, lw * A.logoAR);
    var dx = (PWd - 87) / 2; fill(OR); doc.rect(dx, 276, 30, 4, 'F'); fill(TE); doc.rect(dx + 35, 276, 14, 4, 'F'); fill(LI); doc.rect(dx + 54, 276, 14, 4, 'F'); fill(BL); doc.rect(dx + 73, 276, 14, 4, 'F');
    LAB('IMPLEMENTATION', PWd / 2, 314, OR, 13, 3.2, 'center');
    T('PROVISIONING GUIDE', PWd / 2, 366, 'FG27', 40, BK, { align: 'center' });
    T(full ? 'FULL DETAIL' : 'CONDENSED OVERVIEW', PWd / 2, 406, 'FG36', 18, BK, { align: 'center' });
    var d1 = full ? 'Every item in your provisioning guide, with its status, location,' : 'Every module and sub-section in your provisioning guide,', d2 = full ? 'instructions, and notes.' : 'with its progress at a glance.';
    T(d1, PWd / 2, 448, 'FG62', 12, G1, { align: 'center' }); T(d2, PWd / 2, 466, 'FG62', 12, G1, { align: 'center' });
    var cols = [['AGENCY', [m.agency]], ['DEPLOYMENT & GO-LIVE', [m.deploy + (m.golive ? ' | ' + m.golive : '')]], ['CONSULTANT', [m.consultant || 'CentralSquare Consultant']]], cwid = 160, cx0 = (PWd - cwid * 3) / 2, maxl = 1, cl = [];
    cols.forEach(function (c) { var ls = []; c[1].forEach(function (v) { Wr(v, 'FG62', 10.5, cwid - 28).forEach(function (x) { ls.push(x); }); }); cl.push(ls); if (ls.length > maxl) maxl = ls.length; });
    cols.forEach(function (c, i) {
      var cx = cx0 + i * cwid + cwid / 2; LAB(c[0], cx, 530, OR, 8, 1.8, 'center');
      cl[i].forEach(function (ln, k) { T(ln, cx, 548 + k * 14, 'FG62', 10.5, BK, { align: 'center' }); });
      if (i > 0) { strk(LN); doc.setLineWidth(0.8); doc.line(cx0 + i * cwid, 516, cx0 + i * cwid, 538 + maxl * 14); }
    });
    T('Printed ' + m.printed, PWd / 2, 610, 'FG62', 9.5, G2, { align: 'center' });
    /* ---- overview ---- */
    var y = newPage();
    LAB('PROGRESS', ML, 96, OR, 8, 1.6);
    T('WHERE THINGS STAND', ML, 126, 'FG36', 25, BK);
    y = 150; fill(CLo); doc.rect(ML, y, CWD, 92, 'F'); fill(OR); doc.rect(ML, y, 3, 92, 'F');
    T(m.stats.pct + '%', ML + 22, y + 56, 'FG36', 44, OR);
    bar(ML + 130, y + 24, 366, 9, m.stats.pct, OR);
    T(m.stats.comp.toLocaleString() + ' of ' + m.stats.total.toLocaleString() + ' items complete, including Not Using and N/A', ML + 130, y + 52, 'FG62', 10.5, BK);
    T(m.stats.out.toLocaleString() + ' outstanding', ML + 130, y + 69, 'FG43', 12, OR);
    y += 92 + 24; LAB('ITEMS BY STATUS', ML, y, OR, 8, 1.6); y += 10;
    var order = ['x', 'p', 'r', 'g', 'c', 'u', 'n'], tw = (CWD - 6 * 8) / 7;
    order.forEach(function (k, i) {
      var x = ML + i * (tw + 8); strk(LN); doc.setLineWidth(0.7); doc.rect(x, y, tw, 52, 'S'); fill(SC[k]); doc.rect(x, y, tw, 3, 'F');
      T(String(m.stats.by[k] || 0), x + 8, y + 28, 'FG36', 18, BK); Wr(m.labels[k], 'FG43', 7.8, tw - 12).slice(0, 2).forEach(function (l, n) { T(l, x + 8, y + 40 + n * 8.6, 'FG43', 7.8, ST[k]); });
    });
    y += 52 + 26; LAB('MODULES', ML, y, OR, 8, 1.6); y += 10;
    function mHead() { fill(BK); doc.rect(ML, y, CWD, 22, 'F'); LAB('MODULE', ML + 12, y + 14, WH, 7.6, 1.4); LAB('PROGRESS', ML + 262, y + 14, WH, 7.6, 1.4); LAB('OUTSTANDING', ML + CWD - 12, y + 14, WH, 7.6, 1.4, 'right'); y += 22; }
    mHead();
    m.modules.forEach(function (mod, i) {
      var nl = Wr(mod.name, 'FG36', 11.2, 236).slice(0, 2), rh = Math.max(26, nl.length * 13 + 12);
      if (y + rh > BOT) { y = newPage(); mHead(); }
      if (i % 2) { fill(CLo); doc.rect(ML, y, CWD, rh, 'F'); }
      nl.forEach(function (l, k) { T(l, ML + 12, y + 17 + k * 13 - (nl.length > 1 ? 6 : 0), 'FG36', 11.2, BK); });
      bar(ML + 262, y + rh / 2 - 3, 130, 6, mod.pct, mod.pct >= 100 ? SC.c : OR);
      if (mod.ready) LAB('GO-LIVE READY', ML + 402, y + rh / 2 + 3, [70, 110, 0], 6.8, 0.6); else T(mod.pct + '%', ML + 402, y + rh / 2 + 3.5, 'FG62', 9.4, G1);
      T(mod.out ? mod.out.toLocaleString() + ' of ' + mod.total.toLocaleString() : 'Complete', ML + CWD - 12, y + rh / 2 + 3.6, mod.out ? 'FG43' : 'FG43', 10.5, mod.out ? OR : [70, 110, 0], { align: 'right' });
      y += rh;
    });
    strk(LN); doc.setLineWidth(0.6); doc.line(ML, y, ML + CWD, y);
    /* ---- modules ---- */
    function modBand(mod, cont) {
      fill(BK); doc.rect(ML, y, CWD, 28, 'F'); fill(OR); doc.rect(ML, y, 4, 28, 'F');
      var nm = mod.name + (cont ? ' (continued)' : ''); var sz = 13; while (sw(nm, 'FG36', sz) > CWD - 190 && sz > 9) sz -= 0.5; T(nm, ML + 16, y + 18.5, 'FG36', sz, WH);
      T(mod.out ? mod.out.toLocaleString() + ' outstanding of ' + mod.total.toLocaleString() + '  |  ' + mod.pct + '% complete' : 'All ' + mod.total.toLocaleString() + ' complete', ML + CWD - 12, y + 17.5, 'FG62', 9.2, [220, 220, 220], { align: 'right' });
      y += 28;
    }
    var bodyStarted = false;
    m.modules.forEach(function (mod) {
      if (!mod.subs.length) return;
      if (full || !bodyStarted || y + 150 > BOT) y = newPage(); else y += 24;
      bodyStarted = true; modBand(mod, false);
      if (!full) {
        mod.subs.forEach(function (sb, i) {
          var nl = Wr(sb.name, 'FG62', 10.4, 268).slice(0, 2), dtag = sb.dec === 'pending' ? 'AGENCY DECISION PENDING' : (sb.dec === 'not-using' ? 'AGENCY IS NOT USING THIS' : ''), rh = Math.max(26, nl.length * 12.5 + (dtag ? 10 : 0) + 12);
          if (y + rh > BOT) { y = newPage(); modBand(mod, true); }
          if (i % 2) { fill(CLo); doc.rect(ML, y, CWD, rh, 'F'); }
          var ty0 = y + (nl.length > 1 || dtag ? 13 : 17); nl.forEach(function (l, k) { T(l, ML + 14, ty0 + k * 12.5, 'FG62', 10.4, BK); });
          if (dtag) LAB(dtag, ML + 14, ty0 + nl.length * 12.5 - 1, sb.dec === 'pending' ? OR : G1, 6.6, 0.9);
          bar(ML + 300, y + rh / 2 - 3, 96, 6, sb.pct, sb.pct >= 100 ? SC.c : OR); T(sb.pct + '%', ML + 404, y + rh / 2 + 3.4, 'FG62', 9, G1);
          T(sb.out ? sb.out + ' of ' + sb.total : 'Complete', ML + CWD - 12, y + rh / 2 + 3.6, 'FG43', 10, sb.out ? OR : [70, 110, 0], { align: 'right' });
          y += rh;
        });
        strk(LN); doc.setLineWidth(0.6); doc.line(ML, y, ML + CWD, y);
        return;
      }
      mod.subs.forEach(function (sb) {
        var hl = Wr(sb.name, 'FG36', 12, 330).slice(0, 2), hh = hl.length * 14 + 14;
        if (y + hh + 50 > BOT) { y = newPage(); modBand(mod, true); }
        y += 12; fill([238, 238, 238]); doc.rect(ML, y, CWD, hh, 'F'); fill(OR); doc.rect(ML, y, 3, hh, 'F');
        hl.forEach(function (l, k) { T(l, ML + 14, y + 16 + k * 14, 'FG36', 12, BK); });
        var meta = sb.out ? sb.out + ' of ' + sb.total + ' outstanding' : 'Complete (' + sb.total + ')';
        T(meta, ML + CWD - 12, y + 16, 'FG43', 9.4, sb.out ? OR : [70, 110, 0], { align: 'right' });
        if (sb.dec === 'pending') LAB('AGENCY DECISION PENDING', ML + CWD - 12, y + 28, OR, 6.8, 0.9, 'right'); else if (sb.dec === 'not-using') LAB('AGENCY IS NOT USING THIS', ML + CWD - 12, y + 28, G1, 6.8, 0.9, 'right');
        y += hh;
        sb.notes.slice(0, 3).forEach(function (t) { Wr(t, 'FG62', 8.8, CWD - 28).slice(0, 3).forEach(function (l) { if (y + 12 > BOT) { y = newPage(); modBand(mod, true); } T(l, ML + 14, y + 11, 'FG62', 8.8, G2); y += 11.4; }); y += 2; });
        sb.items.forEach(function (it) {
          var nameW = CWD - 130 - 14, nl = Wr(it.name, 'FG62', 10.2, nameW), dl = it.note ? Wr(it.note, 'FG62', 8.8, nameW).slice(0, 6) : [], ul = [], tagTxt = it.tags.join('  |  ');
          (it.un || []).forEach(function (n) { ul.push({ head: n.by + '  |  ' + n.at, lines: Wr(n.text, 'FG62', 8.8, nameW - 16).slice(0, 8) }); });
          var h = 8 + nl.length * 12 + (it.loc || tagTxt ? 11 : 0) + dl.length * 10.6 + (dl.length ? 2 : 0), un = 0; ul.forEach(function (u) { un += 6 + 10 + u.lines.length * 10.4; }); h += un + 8;
          if (y + h > BOT) { y = newPage(); modBand(mod, true); }
          var col = SC[it.k] || SC.x; fill(col); doc.rect(ML + 12, y + 8, 6, 6, 'F'); T(it.status, ML + 24, y + 14.2, 'FG43', 8.4, ST[it.k] || G1);
          var tx = ML + 130, ty = y + 15; nl.forEach(function (l, k) { T(l, tx, ty + k * 12, 'FG62', 10.2, BK); }); ty += (nl.length - 1) * 12;
          if (it.loc || tagTxt) { ty += 11; T((it.loc ? it.loc : '') + (it.loc && tagTxt ? '   ' : '') + (tagTxt ? tagTxt.toUpperCase() : ''), tx, ty, 'FG43', 7.8, G2); }
          dl.forEach(function (l) { ty += 10.6; T(l, tx, ty, 'FG62', 8.8, G1); }); if (dl.length) ty += 2;
          ul.forEach(function (u) { var uh = 6 + 10 + u.lines.length * 10.4; fill(CLo); doc.rect(tx, ty + 2, nameW, uh - 2, 'F'); fill(OR); doc.rect(tx, ty + 2, 2.4, uh - 2, 'F'); LAB('NOTE', tx + 9, ty + 12, OR, 6.6, 1, 'left'); T(u.head, tx + 34, ty + 12, 'FG62', 7.8, G2); u.lines.forEach(function (l, k) { T(l, tx + 9, ty + 22.6 + k * 10.4, 'FG62', 8.8, BK); }); ty += uh + 0; });
          y += h; strk([236, 236, 236]); doc.setLineWidth(0.5); doc.line(ML, y, ML + CWD, y);
        });
      });
    });
    /* ---- footer on every page after the cover ---- */
    var total = doc.getNumberOfPages();
    for (var p = 2; p <= total; p++) {
      doc.setPage(p); strk(LN); doc.setLineWidth(0.6); doc.line(ML, 708, ML + CWD, 708);
      T(m.agency + '  |  Provisioning Guide  |  ' + m.printed, ML, 723, 'FG62', 8, G2); T('Page ' + p + ' of ' + total, ML + CWD, 723, 'FG62', 8.5, G2, { align: 'right' });
    }
    return doc;
  }
      function mkdocL() {
      var doc = new (J())({ unit: 'pt', format: 'letter', orientation: 'landscape' }), A = g.CS_ASSETS;
      ['FG27', 'FG36', 'FG43', 'FG62'].forEach(function (n) { doc.addFileToVFS(n + '.ttf', A.fonts[n]); doc.addFont(n + '.ttf', n, 'normal'); });
      return doc;
    }
    function raci(m) {
      var doc = mkdocL(), PWl = 792, PHl = 612, ML = 30, CWl = PWl - 2 * ML, ICON = g.CS_ICON;
      function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2]); doc.text(String(s), x, y, o || {}); }
      if (ICON) doc.addImage(ICON, 'PNG', ML, 22, 16, 16);
      T('CentralSquare Technologies', ML + 22, 34, 'FG43', 11, C.black);
      T((m.pmo ? m.pmo + '  ' : '') + m.title, ML + CWl, 34, 'FG43', 11, C.black, { align: 'right' });
      doc.setDrawColor(C.orange[0], C.orange[1], C.orange[2]); doc.setLineWidth(1.4); doc.line(ML, 44, ML + CWl, 44);
      var n = m.people.length, actW = 200, chkW = 52, colW = Math.min(110, (CWl - actW - chkW) / Math.max(n, 1)), top = 54, hdrH = 34;
      var nRows = 0; m.groups.forEach(function (gp) { nRows += gp.rows.length + 1; });
      var notesH = 14 + m.notes.length * 8.2, avail = PHl - top - hdrH - 30 - notesH - 16, rowH = Math.min(15, Math.max(9.5, avail / Math.max(nRows, 1))), fs = Math.min(7.4, rowH * 0.55 + 1.4);
      var x0 = ML, y = top;
      doc.setFillColor(C.black[0], C.black[1], C.black[2]); doc.rect(x0, y, actW + n * colW + chkW, hdrH, 'F');
      T('Activity', x0 + 5, y + hdrH / 2 + 3, 'FG43', 8, C.white);
      m.people.forEach(function (pp, i) {
        var cx = x0 + actW + i * colW + colW / 2; doc.setFont('FG43'); doc.setFontSize(6.4); doc.setTextColor(255, 255, 255);
        var nm = doc.splitTextToSize(pp.n, colW - 4).slice(0, 2), rl = doc.splitTextToSize(pp.role || '', colW - 4).slice(0, 2);
        nm.forEach(function (t, k) { T(t, cx, y + 9 + k * 7, 'FG43', 6.4, C.white, { align: 'center' }); }); doc.setTextColor(200, 200, 200);
        rl.forEach(function (t, k) { T(t, cx, y + 9 + nm.length * 7 + k * 6, 'FG62', 5.4, [210, 210, 210], { align: 'center' }); });
      });
      T('Check', x0 + actW + n * colW + 5, y + hdrH / 2 + 3, 'FG43', 8, C.white);
      y += hdrH;
      var pill = function (v, cx, cy) {
        if (!v) return; var col = { R: C.orange, A: C.black, C: [136, 136, 136], I: [225, 225, 225], 'A/R': C.black }[v], tc = v === 'I' ? C.black : (v === 'A/R' ? C.orange : C.white);
        var w = v === 'A/R' ? 20 : 14, h = Math.min(11, rowH - 2.2);
        doc.setFillColor(col[0], col[1], col[2]); doc.roundedRect(cx - w / 2, cy - h / 2, w, h, 2, 2, 'F'); T(v, cx, cy + 2.4, 'FG43', Math.min(7, fs), tc, { align: 'center' });
      };
      var zebra = 0;
      m.groups.forEach(function (gp) {
        doc.setFillColor(C.tint[0], C.tint[1], C.tint[2]); doc.rect(x0, y, actW + n * colW + chkW, rowH, 'F');
        T(gp.phase.toUpperCase(), x0 + 5, y + rowH / 2 + 2.5, 'FG43', Math.min(7.4, fs + 0.4), C.orange); y += rowH; zebra = 0;
        gp.rows.forEach(function (r) {
          if (zebra % 2) { doc.setFillColor(C.cloud[0], C.cloud[1], C.cloud[2]); doc.rect(x0, y, actW + n * colW + chkW, rowH, 'F'); }
          zebra++; var lab = r.a + (r.coa ? ' (co-A)' : ''); doc.setFont('FG62'); doc.setFontSize(fs); var ls = doc.splitTextToSize(lab, actW - 8); T(ls[0], x0 + 5, y + rowH / 2 + 2.4, 'FG62', fs, C.black);
          r.codes.forEach(function (v, i) { pill(v, x0 + actW + i * colW + colW / 2, y + rowH / 2); });
          if (r.flag) T('Check', x0 + actW + n * colW + 5, y + rowH / 2 + 2.4, 'FG43', fs, [190, 40, 40]);
          doc.setDrawColor(C.line[0], C.line[1], C.line[2]); doc.setLineWidth(0.3); doc.line(x0, y + rowH, x0 + actW + n * colW + chkW, y + rowH); y += rowH;
        });
      });
      y += 10; T('NOTES', ML, y, 'FG43', 7.5, C.orange); y += 8.5;
      m.notes.forEach(function (t) { doc.setFont('FG62'); doc.setFontSize(6.6); var ls = doc.splitTextToSize('\u2022 ' + t, CWl); T(ls[0], ML, y, 'FG62', 6.6, C.gray); y += 8.2; });
      doc.setDrawColor(C.line[0], C.line[1], C.line[2]); doc.line(ML, PHl - 24, ML + CWl, PHl - 24);
      T('R Responsible   A Accountable   C Consulted   I Informed   A/R both', ML, PHl - 13, 'FG62', 6.6, C.gray);
      T('Generated ' + m.date + '  |  CentralSquare Technologies  |  Internal - Confidential', ML + CWl, PHl - 13, 'FG62', 6.6, C.gray, { align: 'right' });
      return doc;
    }
    function closure(m) {
      var doc = mkdoc(), ML = 54, CWd = 504, ICON = g.CS_ICON, page = 1, y = 78, BOTM = 716;
      function T(s, x, yy, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2]); doc.text(String(s), x, yy, o || {}); }
      function Wr(s, font, size, w) { doc.setFont(font); doc.setFontSize(size); return doc.splitTextToSize(String(s == null ? '' : s), w); }
      function chrome() {
        if (ICON) doc.addImage(ICON, 'PNG', ML, 30, 15, 15); T('CentralSquare Technologies', ML + 20, 41, 'FG43', 10, C.black); T('Project Closure Report', ML + CWd, 41, 'FG62', 9, C.mid, { align: 'right' });
        doc.setDrawColor(C.orange[0], C.orange[1], C.orange[2]); doc.setLineWidth(1.3); doc.line(ML, 52, ML + CWd, 52);
        doc.setDrawColor(C.line[0], C.line[1], C.line[2]); doc.setLineWidth(0.6); doc.line(ML, 730, ML + CWd, 730);
        T('CentralSquare Technologies | Internal - Confidential', ML, 745, 'FG62', 8, C.mid); T('Page ' + page, ML + CWd, 745, 'FG62', 8.5, C.mid, { align: 'right' });
      }
      function newPage() { doc.addPage(); page++; chrome(); y = 78; }
      function need(h) { if (y + h > BOTM) newPage(); }
      function H(t) { need(40); y += 10; T(t.toUpperCase(), ML, y, 'FG43', 11.5, C.orange); y += 5; doc.setDrawColor(C.line[0], C.line[1], C.line[2]); doc.setLineWidth(0.6); doc.line(ML, y, ML + CWd, y); y += 14; }
      function P(t, size, color, font) { var ls = Wr(t || 'TBD', font || 'FG62', size || 10, CWd); ls.forEach(function (l) { need(size * 1.5 || 15); T(l, ML, y, font || 'FG62', size || 10, color || C.black); y += (size || 10) * 1.5; }); y += 2; }
      function BL(list) { (list && list.length ? list : ['TBD']).forEach(function (t) { var ls = Wr(t, 'FG62', 10, CWd - 14); need(ls.length * 14 + 2); doc.setFillColor(C.black[0], C.black[1], C.black[2]); doc.circle(ML + 3, y - 3.2, 1.6, 'F'); ls.forEach(function (l) { T(l, ML + 14, y, 'FG62', 10, C.black); y += 14; }); }); y += 2; }
      function KV(rows) { var half = CWd / 2; for (var i = 0; i < rows.length; i += 2) { need(30); [rows[i], rows[i + 1]].forEach(function (r, k) { if (!r) return; var x = ML + k * half; T(r[0].toUpperCase(), x, y, 'FG43', 8, C.mid); var ls = Wr(r[1] || 'TBD', 'FG62', 10.5, half - 12); T(ls[0], x, y + 13, 'FG62', 10.5, C.black); }); y += 32; } }
      function TBL(head, rows, widths) {
        var tot = widths.reduce(function (a, b) { return a + b; }, 0), ws = widths.map(function (w) { return CWd * w / tot; });
        var drawHead = function () { need(24); doc.setFillColor(C.black[0], C.black[1], C.black[2]); doc.rect(ML, y - 10, CWd, 18, 'F'); var x = ML; head.forEach(function (h, i) { T(h, x + 4, y + 2, 'FG43', 8.5, C.white); x += ws[i]; }); y += 20; };
        drawHead();
        (rows.length ? rows : [head.map(function (_, i) { return i ? '' : 'None'; })]).forEach(function (r, ri) {
          var cells = r.map(function (c, i) { return Wr(c == null ? '' : c, 'FG62', 9, ws[i] - 8); }), h = Math.max.apply(null, cells.map(function (c) { return c.length; })) * 11.5 + 6;
          if (y + h > BOTM) { newPage(); drawHead(); }
          if (ri % 2) { doc.setFillColor(C.cloud[0], C.cloud[1], C.cloud[2]); doc.rect(ML, y - 9, CWd, h, 'F'); }
          var x = ML; cells.forEach(function (c, i) { c.forEach(function (l, k) { T(l, x + 4, y + k * 11.5 + 2, 'FG62', 9, C.black); }); x += ws[i]; }); y += h;
        });
        y += 6;
      }
      chrome();
      T(m.title, ML, y, 'FG27', 24, C.black); y += 16;
      T(m.signed ? 'APPROVED' : 'UNSIGNED - FOR APPROVAL', ML, y + 4, 'FG43', 10, m.signed ? [0, 121, 90] : C.orange); y += 22;
      KV(m.header);
      H('Scope and deliverables'); TBL(['Planned', 'Delivered', 'Notes'], m.scope, [5, 2, 4]);
      H('Success metrics'); TBL(['Metric', 'Baseline', 'Target', 'Actual'], m.metrics, [4, 2, 3, 3]);
      H('Budget'); KV(m.budget); if (m.budgetNotes) P(m.budgetNotes, 10);
      H('Milestones'); TBL(['Milestone', 'Planned', 'Actual', 'Status'], m.miles, [5, 2, 2, 2]);
      H('Lessons learned'); T('WHAT WENT WELL', ML, y, 'FG43', 8.5, C.mid); y += 12; BL(m.wins); T('WHAT WE WOULD DO DIFFERENTLY', ML, y, 'FG43', 8.5, C.mid); y += 12; BL(m.improve);
      H('Open risks and post-closure considerations'); BL(m.openRisks.concat(m.post));
      newPage(); T('Adoption Handoff', ML, y, 'FG27', 22, C.black); y += 26;
      KV([['Post-closure owner', m.adoption.owner], ['Adoption tracking owner', m.adoption.tracker], ['90-day review date', m.adoption.review], ['Go-live date', m.adoption.golive]]);
      H('Adoption success criteria'); BL(m.adoption.criteria); H('Baseline metrics'); BL(m.adoption.baseline);
      newPage(); T('Approval', ML, y, 'FG27', 22, C.black); y += 26;
      P('By signing below, the Executive Sponsor and the Business Owner approve the closure of ' + m.projectName + ' and accept the adoption handoff described in this report.', 11);
      y += 16;
      m.sign.forEach(function (s) {
        need(110); T(s.role.toUpperCase(), ML, y, 'FG43', 10, C.orange); y += 16; T(s.name || 'Name', ML, y, 'FG62', 11, C.black); y += 26;
        if (s.at) { T('Signed in the Provisioning checklist on ' + s.at + (s.by ? ' (recorded by ' + s.by + ')' : ''), ML, y, 'FG62', 10, [0, 121, 90]); y += 30; }
        else { doc.setDrawColor(C.black[0], C.black[1], C.black[2]); doc.setLineWidth(0.8); doc.line(ML, y, ML + 300, y); T('Signature', ML, y + 12, 'FG62', 8.5, C.mid); doc.line(ML + 340, y, ML + CWd, y); T('Date', ML + 340, y + 12, 'FG62', 8.5, C.mid); y += 44; }
      });
      return doc;
    }
    function gli(m) {
      var doc = mkdoc(), L = new Lay(doc), A = g.CS_ASSETS, PRI = [[176, 0, 32], [ 217, 72, 15], [150, 105, 0], [90, 90, 90]], GREEN = [0, 121, 90];
      function san(s) {
        return String(s == null ? '' : s).replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"').replace(/[\u2013\u2014]/g, '\u2013').replace(/\u2026/g, '...').replace(/[\u00a0\u2002-\u200a\u202f]/g, ' ').replace(/\t/g, ' ')
          .replace(/\r\n?/g, '\n').replace(/[^\n\x20-\x7e\u00a0-\u00ff\u2013]/g, '').replace(/[ ]{2,}/g, ' ').trim();
      }
      function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2]); doc.text(String(s), x, y, o || {}); }
      // cover
      var w = 160; doc.addImage(A.logo, 'PNG', M, 36, w, w * A.logoAR);
      L.y = 36 + w * A.logoAR + 18;
      L.text('GO-LIVE ISSUE REPORT', { font: 'FG27', size: 38, lead: 40, after: 2 });
      L.text(san(m.agency).toUpperCase(), { font: 'FG27', size: 26, lead: 29, color: C.orange });
      L.text(m.date, { font: 'FG43', size: 13, color: C.gray, after: 10 });
      var det = [['Go-live', m.golive || 'Not provided'], ['Issues logged', m.stats.total + ' (' + m.stats.open + ' open, ' + m.stats.done + ' completed)']];
      if (m.members && m.members.length) det.push(['Project members', m.members.join(', ')]);
      det.push(['Prepared by', 'CentralSquare\u00ae Professional Services']);
      L.stroke(C.orange); doc.setLineWidth(1.2); doc.line(M, L.y, PW - M, L.y); L.y += 4;
      det.forEach(function (r) {
        var ls = L.lines(san(r[1]), 'FG62', 9.5, CW - 96), hh = ls.length * 13 + 5;
        L.ink(C.black); doc.setFont('FG43'); doc.setFontSize(9.5); doc.text(r[0], M + 2, L.y + 14);
        doc.setFont('FG62'); for (var i = 0; i < ls.length; i++) doc.text(ls[i], M + 96, L.y + 14 + i * 13);
        L.y += hh; L.stroke(C.line); doc.setLineWidth(0.5); doc.line(M, L.y, PW - M, L.y);
      });
      L.y += 14; L.text('SUMMARY', { font: 'FG43', size: 9.5, color: C.orange, after: 4 });
      var tiles = [[m.stats.open, 'Open issues'], [m.stats.hi, 'Urgent or high'], [m.stats.eng, 'With engineering'], [m.stats.done, 'Completed'], [m.stats.total, 'Total logged']], tw = (CW - 4 * 8) / 5;
      tiles.forEach(function (t, i) {
        var x = M + i * (tw + 8); L.fill(C.cloud); doc.rect(x, L.y, tw, 52, 'F'); L.fill(C.orange); doc.rect(x, L.y, tw, 3, 'F');
        T(String(t[0]), x + 10, L.y + 32, 'FG27', 24, C.black); T(t[1], x + 10, L.y + 45, 'FG62', 8.5, C.gray);
      });
      L.y += 66;
      // by priority and category
      function mini(title, head, rows) {
        if (!rows.length) return;
        L.need(40 + rows.length * 15.5); L.text(title, { font: 'FG43', size: 9.5, color: C.orange, after: 3 });
        var cw = [CW - 3 * 70, 70, 70, 70];
        L.fill(C.orange); doc.rect(M, L.y, CW, 18, 'F'); var x = M;
        head.forEach(function (h, i) { T(h, i ? x + cw[i] - 8 : x + 6, L.y + 12.5, 'FG43', 10, C.white, i ? { align: 'right' } : {}); x += cw[i]; }); L.y += 18;
        rows.forEach(function (r, ri) {
          L.need(15.5); if (ri % 2) { L.fill(C.cloud); doc.rect(M, L.y, CW, 15.5, 'F'); }
          var x2 = M; r.forEach(function (c, i) { T(i ? String(c) : san(c), i ? x2 + cw[i] - 8 : x2 + 6, L.y + 11, 'FG62', 9.5, C.black, i ? { align: 'right' } : {}); x2 += cw[i]; }); L.y += 15.5;
        });
        L.y += 12;
      }
      mini('ISSUES BY PRIORITY', ['Priority', 'Open', 'Completed', 'Total'], m.byPri);
      mini('ISSUES BY CATEGORY', ['Category', 'Open', 'Completed', 'Total'], m.byCat);
      // issue tables
      var cols = [{ h: 'Priority', w: 66 }, { h: 'Issue / Task', w: 150 }, { h: 'Assigned', w: 66 }, { h: 'Action taken', w: 144 }, { h: 'Engineering ticket', w: 78 }], LEAD = 11.5, PAD = 4;
      function thead() { L.fill(C.orange); doc.rect(M, L.y, CW, 18, 'F'); var x = M; cols.forEach(function (c) { T(c.h, x + PAD + 2, L.y + 12.5, 'FG43', 9.5, C.white); x += c.w; }); L.y += 18; }
      function row(it, ri) {
        var x0 = M, pri = it.pri, cells = [
          [{ t: san(m.priLabels[pri - 1]), f: 'FG43', c: PRI[pri - 1] }].concat(it.done ? [{ t: 'Completed', f: 'FG62', c: GREEN }] : []),
          [{ t: san(it.title) || 'Untitled', f: 'FG43', c: it.done ? C.gray : C.black }].concat(it.category ? [{ t: san(it.category), f: 'FG62', c: C.mid, s: 8.5 }] : []),
          [{ t: san(it.assigned), f: 'FG62', c: C.black }], [{ t: san(it.action), f: 'FG62', c: C.black }], [{ t: san(it.ticket) || (it.ticketUrl ? 'Open ticket' : ''), f: 'FG62', c: it.ticketUrl ? [0, 94, 184] : C.black }]
        ];
        var rendered = cells.map(function (parts, ci) {
          var out = []; parts.forEach(function (p) { if (!p.t) return; L.lines(p.t, p.f, p.s || 9, cols[ci].w - 2 * PAD - 2).forEach(function (ln) { out.push({ t: ln, f: p.f, c: p.c, s: p.s || 9 }); }); }); return out;
        });
        var idx = 0, first = true, total = Math.max.apply(null, rendered.map(function (r) { return r.length; })) || 1;
        while (idx < total) {
          var avail = Math.floor((BOT - L.y - 2 * PAD) / LEAD);
          if (avail < Math.min(2, total - idx)) { L.page(); thead(); avail = Math.floor((BOT - L.y - 2 * PAD) / LEAD); }
          var n = Math.min(avail, total - idx), hh = n * LEAD + 2 * PAD - 1;
          if (ri % 2) { L.fill(C.cloud); doc.rect(M, L.y, CW, hh, 'F'); }
          var x = M;
          rendered.forEach(function (lines, ci) {
            for (var k = 0; k < n; k++) { var ln = lines[idx + k]; if (ln) T(ln.t, x + PAD + 2, L.y + PAD + 9 + k * LEAD, ln.f, ln.s, ln.c); }
            x += cols[ci].w;
          });
          if (first && it.ticketUrl && /^https?:\/\//i.test(it.ticketUrl)) { var tx = M + cols[0].w + cols[1].w + cols[2].w + cols[3].w; try { doc.link(tx, L.y, cols[4].w, hh, { url: it.ticketUrl }); } catch (e) {} }
          L.y += hh; L.stroke(C.line); doc.setLineWidth(0.4); doc.line(M, L.y, PW - M, L.y); idx += n; first = false;
          if (idx < total) { L.page(); thead(); }
        }
      }
      function section(title, list) {
        L.page(); L.text(title + ' (' + list.length + ')', { font: 'FG36', size: 18, lead: 22, color: C.black, after: 4 });
        L.stroke(C.orange); doc.setLineWidth(1.2); doc.line(M, L.y, PW - M, L.y); L.y += 10;
        if (!list.length) { L.text('None.', { size: 10 }); return; }
        thead(); list.forEach(function (it, i) { row(it, i); });
      }
      var open = m.items.filter(function (i) { return !i.done; }), done = m.items.filter(function (i) { return i.done; });
      section('OPEN ISSUES', open); section('COMPLETED ISSUES', done);
      // header and footer
      var n = doc.getNumberOfPages();
      for (var p = 1; p <= n; p++) {
        doc.setPage(p);
        if (p > 1) {
          var lw = 104; doc.addImage(A.logo, 'PNG', M, 30, lw, lw * A.logoAR);
          doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 50, PW - M, 50);
          T('GO-LIVE ISSUE REPORT \u2013 ' + san(m.agency).toUpperCase(), PW - M, 44, 'FG43', 9, C.gray, { align: 'right' });
        }
        doc.setDrawColor(217, 217, 217); doc.setLineWidth(0.6); doc.line(M, PH - 46, PW - M, PH - 46);
        T(san(m.agency) + ' | Go-Live Issue Report | ' + m.date, M, PH - 32, 'FG62', 8.5, C.gray); T('Page ' + p + ' of ' + n, PW - M, PH - 32, 'FG62', 8.5, C.gray, { align: 'right' });
      }
      return doc;
    }
    

    
    /* ---------- Go-live readiness verification and go-live verification (TCR) ---------- */
    function gldKit() {
      var doc = mkdoc(), L = new Lay(doc), A = g.CS_ASSETS;
      function san(s) {
        return String(s == null ? '' : s).replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"').replace(/[\u2013\u2014]/g, '\u2013').replace(/\u2026/g, '...').replace(/[\u00a0\u2002-\u200a\u202f]/g, ' ').replace(/\t/g, ' ')
          .replace(/\r\n?/g, '\n').replace(/[^\n\x20-\x7e\u00a0-\u00ff\u2013]/g, '').replace(/[ ]{2,}/g, ' ').trim();
      }
      function money(n) { if (n == null || n === '' || isNaN(n)) return ''; return (n < 0 ? '-' : '') + '$' + Math.abs(+n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
      function T(s, x, y, font, size, color, o) { doc.setFont(font); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2]); doc.text(String(s), x, y, o || {}); }
      function heading(t) { L.need(80); L.y += 10; L.text(t, { font: 'FG36', size: 17, lead: 20, color: C.black, after: 2 }); L.stroke(C.orange); doc.setLineWidth(1.2); doc.line(M, L.y, PW - M, L.y); L.y += 8; }
      function sub(t) { L.need(44); L.y += 4; L.text(san(t), { font: 'FG43', size: 11.5, color: C.orange, after: 2 }); }
      function para(t, o) { o = o || {}; L.text(san(t), { size: o.size || 10, after: o.after == null ? 6 : o.after, font: o.font }); }
      function bullets(items) {
        items.forEach(function (it) {
          var t = typeof it === 'string' ? it : it[0], subs = typeof it === 'string' ? [] : (it[1] || []);
          L.bullet(san(t)); subs.forEach(function (s) { L.bullet(san(s), { indent: 28, size: 9.5 }); });
        });
        L.y += 3;
      }
      function grid(cols, rows, headRow) {
        var LEAD = 11.5, PAD = 4;
        function thead() { L.fill(C.orange); doc.rect(M, L.y, CW, 18, 'F'); var x = M; cols.forEach(function (c, i) { T(headRow[i], c.right ? x + c.w - PAD - 2 : x + PAD + 2, L.y + 12.5, 'FG43', 9.5, C.white, c.right ? { align: 'right' } : {}); x += c.w; }); L.y += 18; }
        L.need(60); thead();
        rows.forEach(function (cells, ri) {
          var rendered = cells.map(function (cell, ci) {
            var parts = Array.isArray(cell) ? cell : [cell], out = [];
            parts.forEach(function (p) {
              if (typeof p === 'string') p = { t: p }; if (!p || !p.t) return;
              var f = p.f || 'FG62', s = p.s || 9, pre = p.b ? '\u2022 ' : '';
              L.lines(pre + san(p.t), f, s, cols[ci].w - 2 * PAD - 2).forEach(function (ln, li) { out.push({ t: p.b && li > 0 ? '   ' + ln : ln, f: f, s: s, c: p.c || C.black }); });
            });
            return out;
          });
          var idx = 0, total = Math.max.apply(null, rendered.map(function (r) { return r.length; })) || 1;
          while (idx < total) {
            var avail = Math.floor((BOT - L.y - 2 * PAD) / LEAD);
            if (avail < Math.min(2, total - idx)) { L.page(); thead(); avail = Math.floor((BOT - L.y - 2 * PAD) / LEAD); }
            var n = Math.min(avail, total - idx), hh = n * LEAD + 2 * PAD - 1;
            if (ri % 2) { L.fill(C.cloud); doc.rect(M, L.y, CW, hh, 'F'); }
            var x = M;
            rendered.forEach(function (lines, ci) {
              for (var k = 0; k < n; k++) { var ln = lines[idx + k]; if (ln) T(ln.t, cols[ci].right ? x + cols[ci].w - PAD - 2 : x + PAD + 2, L.y + PAD + 9 + k * LEAD, ln.f, ln.s, ln.c, cols[ci].right ? { align: 'right' } : {}); }
              x += cols[ci].w;
            });
            L.y += hh; L.stroke(C.line); doc.setLineWidth(0.4); doc.line(M, L.y, PW - M, L.y); idx += n;
            if (idx < total) { L.page(); thead(); }
          }
        });
        L.y += 8;
      }
      function cover(title, name, date, lines, rows) {
        var w = 160; doc.addImage(A.logo, 'PNG', M, 36, w, w * A.logoAR);
        L.y = 36 + w * A.logoAR + 18;
        L.text(title, { font: 'FG27', size: 34, lead: 36, after: 2 });
        L.text(san(name).toUpperCase(), { font: 'FG27', size: 24, lead: 27, color: C.orange });
        (lines || []).forEach(function (t) { if (t) L.text(san(t), { font: 'FG43', size: 12.5, color: C.gray }); });
        L.text(date, { font: 'FG43', size: 13, color: C.gray, after: 10 });
        L.stroke(C.orange); doc.setLineWidth(1.2); doc.line(M, L.y, PW - M, L.y); L.y += 4;
        (rows || []).forEach(function (r) {
          var ls = L.lines(san(r[1]) || '-', 'FG62', 9.5, CW - 130), hh = ls.length * 13 + 5;
          L.ink(C.black); doc.setFont('FG43'); doc.setFontSize(9.5); doc.text(r[0], M + 2, L.y + 14);
          doc.setFont('FG62'); for (var i = 0; i < ls.length; i++) doc.text(ls[i], M + 130, L.y + 14 + i * 13);
          L.y += hh; L.stroke(C.line); doc.setLineWidth(0.5); doc.line(M, L.y, PW - M, L.y);
        });
        L.y += 8;
      }
      // approvals: roles = [{ role, anchor }]. Anchors are invisible text that e-signature tools can find.
      function approvals(roles) {
        heading('APPROVALS');
        roles.forEach(function (r) {
          L.need(84); var y0 = L.y + 6;
          T(san(r.role), M, y0 + 12, 'FG43', 10.5, C.black);
          T('Print name:', M + 190, y0 + 12, 'FG62', 10, C.black); L.stroke(C.mid); doc.setLineWidth(0.6); doc.line(M + 252, y0 + 13, PW - M, y0 + 13);
          T('Signature:', M + 190, y0 + 38, 'FG62', 10, C.black); doc.line(M + 252, y0 + 39, M + 392, y0 + 39);
          T('Date:', M + 404, y0 + 38, 'FG62', 10, C.black); doc.line(M + 432, y0 + 39, PW - M, y0 + 39);
          if (r.anchor) { var a = r.anchor; T('/name' + a + '/', M + 254, y0 + 9, 'FG62', 6, C.white); T('/sig' + a + '/', M + 254, y0 + 35, 'FG62', 6, C.white); T('/date' + a + '/', M + 434, y0 + 35, 'FG62', 6, C.white); }
          L.y = y0 + 58; L.stroke(C.line); doc.setLineWidth(0.4); doc.line(M, L.y, PW - M, L.y); L.y += 4;
        });
      }
      function chrome(label, name, date) {
        var n = doc.getNumberOfPages();
        for (var p = 1; p <= n; p++) {
          doc.setPage(p);
          if (p > 1) {
            var lw = 104; doc.addImage(A.logo, 'PNG', M, 30, lw, lw * A.logoAR);
            doc.setDrawColor(237, 89, 31); doc.setLineWidth(1.4); doc.line(M, 50, PW - M, 50);
            T(label.toUpperCase() + ' \u2013 ' + san(name).toUpperCase(), PW - M, 44, 'FG43', 9, C.gray, { align: 'right' });
          }
          doc.setDrawColor(217, 217, 217); doc.setLineWidth(0.6); doc.line(M, PH - 46, PW - M, PH - 46);
          T(san(name) + ' | ' + label + ' | ' + date, M, PH - 32, 'FG62', 8.5, C.gray); T('Page ' + p + ' of ' + n, PW - M, PH - 32, 'FG62', 8.5, C.gray, { align: 'right' });
        }
      }
      return { doc: doc, L: L, san: san, money: money, T: T, heading: heading, sub: sub, para: para, bullets: bullets, grid: grid, cover: cover, approvals: approvals, chrome: chrome };
    }

    function gld(m) {
      var k = gldKit(), L = k.L, doc = k.doc, san = k.san, PR = m.product || 'Public Safety Suite\u00ae Professional';
      k.cover('GO-LIVE READINESS VERIFICATION', m.agency, m.date, [], [
        ['Project name', m.agency], ['Project manager', m.pm || 'To be assigned'], ['Go-live date', m.goLive], ['Deployment', m.deploy || ''], ['Prepared by', 'CentralSquare\u00ae Professional Services']
      ].filter(function (r) { return r[1]; }));
      if (m.orders && m.orders.length) { k.sub('Executed change orders'); k.bullets(m.orders); }
      k.heading('PRIOR TO GO-LIVE');
      var inst = ['Access to the software installers located in the share drive.', 'The necessary installers have been downloaded and tested on all computers that require the software.'];
      if (m.netConn) inst.unshift('A secure network connection with the server(s).');
      var prior = [['It is the responsibility of the client to ensure the software is installed and functioning on all necessary computers prior to go-live. This includes and is not limited to the below:', inst], 'The client shall contact all 3rd party vendors prior to go-live to ensure their support during the go-live.'];
      (m.prior || []).forEach(function (t) { prior.push(t); });
      k.bullets(prior);
      k.heading('GO-LIVE SUPPORT EXPECTATIONS');
      k.para('CentralSquare staff will serve in a support role during go-live. Questions that arise from end users should be handled by the build team and agency administrators, including policy and procedure related questions. We require at least one build team member in each area of the agency. CentralSquare staff will step in and support the agency\u2019s points of contact with assistance, but ultimately the decision on how to proceed is up to the agency. CentralSquare staff will immediately step in and assist with ' + PR + ' if asked by the agency for instances involving some sort of risk to officer safety or the public.');
      k.heading('GO-LIVE ASSIGNMENTS');
      k.grid([{ w: 74 }, { w: 92 }, { w: 92 }, { w: 246 }], m.modules.map(function (r) {
        return [{ t: r.name, f: 'FG43' }, r.client || 'To be assigned', r.cst || 'To be assigned', r.tasks.map(function (t) { return { t: t, b: 1 }; })];
      }), ['Module', 'Client contact', 'CentralSquare contact', 'Tasks to verify']);
      if (m.interfaces && m.interfaces.length) {
        k.heading('GO-LIVE INTERFACE ASSIGNMENTS');
        k.grid([{ w: 186 }, { w: 110 }, { w: 208 }], m.interfaces.map(function (r) { return [{ t: r.name, f: 'FG43' }, r.cst || 'To be assigned', [{ t: r.task, b: 1 }]]; }), ['Interface', 'CentralSquare contact', 'Task to verify']);
      }
      k.heading('GO-LIVE SCHEDULE');
      m.schedule.forEach(function (ev) {
        L.need(40); L.text(san(ev.title), { font: 'FG43', size: 10.5, after: 1 });
        L.text(san(ev.detail), { size: 10, x: M + 12, w: CW - 12, after: (ev.subs && ev.subs.length) ? 1 : 6 });
        (ev.subs || []).forEach(function (s, i) { L.text(san(s), { size: 10, x: M + 24, w: CW - 24, after: i === ev.subs.length - 1 ? 6 : 0 }); });
      });
      if (m.week) {
        L.need(130); k.sub('Go-live week');
        k.grid([{ w: 54 }, { w: 90 }, { w: 90 }, { w: 90 }, { w: 90 }, { w: 90 }], m.week.rows.map(function (r) {
          return r.map(function (c, i) { return i === 0 ? { t: c, s: 8 } : (c ? { t: c, f: 'FG43', s: 8, c: C.orange } : ''); });
        }), ['Time (' + m.week.tz + ')'].concat(m.week.days));
      }
      k.heading('VERIFICATION ITEMS');
      k.para('Please review to identify that each of the following items of the System have either successfully completed or will be tested as part of the scheduled go-live support period. Any delays in the execution or acceptance of this document may result in a project slowdown or stoppage.');
      if (m.hardware && m.hardware.length) { k.sub('Hardware'); k.bullets(m.hardware); }
      if (m.software && m.software.length) { k.sub('Software'); k.bullets(m.software); }
      if (m.notIncluded && m.notIncluded.length) {
        k.heading('ITEMS NOT INCLUDED IN GO-LIVE');
        k.para('Please review that each of the following are not needed as part of the successful go-live of the System.');
        k.sub('Software'); k.bullets(m.notIncluded);
      }
      k.heading('ACKNOWLEDGEMENT');
      if (m.milestones && m.milestones.length) {
        k.para('Upon completion of go-live, CentralSquare will provide an invoice for the following milestones:');
        k.grid([{ w: 384 }, { w: 120, right: true }], m.milestones.map(function (r) { return [r.desc, { t: k.money(r.amt), f: 'FG43' }]; }), ['Description', 'Amount']);
      }
      k.para('Overall, I (we) fully accept the System to be accepted and to proceed with go-live activities. Other contracted products and services will be delivered after the go-live support period in accordance with a mutually agreed schedule. Additionally, the client acknowledges that the system shall be deemed accepted in accordance with the client\u2019s signed Software License and Service Agreement. If in event that your agency notifies CentralSquare of a material non-conformity in the software as compared with the statement of work, CentralSquare will provide reasonable efforts to correct the reported matter as agreed upon through the support provisions provided through the Support Agreement. Also, by accepting the System the agency endorses the completion of any additional milestones listed under Exhibit C: Combined Payment Schedule except for the identified "Items Not included in Go-Live". Finally, I (we) understand that the items listed above will meet all requirements per the terms of the Software License and Service Agreement relating to this project and any changes identified later may incur additional charges and/or may negatively affect the project. Any delays in the execution or acceptance of this document may result in a project slowdown or stoppage.');
      L.need(150); k.para('Please sign and return this document to CentralSquare.', { font: 'FG43' });
      k.approvals([{ role: 'Client Project Manager', anchor: 1 }]);
      k.chrome('Go-Live Readiness Verification', m.agency, m.date);
      return doc;
    }

    function tcr(m) {
      var k = gldKit(), L = k.L, doc = k.doc, san = k.san;
      k.cover('GO-LIVE VERIFICATION', m.agency, m.date, [m.product, m.quote ? m.quote + ' \u2013 Go-Live Verification' : 'Go-Live Verification'], [
        ['Reference', m.reference], ['Effective date', m.effective], ['Prepared by', 'CentralSquare\u00ae Professional Services']
      ].filter(function (r) { return r[1]; }));
      k.para('The purpose of this delivery verification is to document the mutual acceptance between CentralSquare and the Client of the items listed in this verification' + (m.reference ? ', in reference to ' + m.reference : '') + '.');
      k.heading('COMPLETION OF PROJECT DELIVERABLE');
      k.para('The following Project Deliverables have been completed:');
      k.bullets([['Project go-live', [m.deliverable]]]);
      if (m.milestones && m.milestones.length) {
        k.heading('ACKNOWLEDGEMENT');
        k.para('Upon receipt of this TCR, CentralSquare will provide an invoice for the following billing milestones:');
        var tot = 0; m.milestones.forEach(function (r) { tot += +r.amt || 0; });
        var rows = m.milestones.map(function (r) { return [r.desc, { t: k.money(r.amt), f: 'FG43' }]; });
        rows.push([{ t: 'Total', f: 'FG43' }, { t: k.money(tot), f: 'FG43', c: C.orange }]);
        k.grid([{ w: 384 }, { w: 120, right: true }], rows, ['Description', 'Amount']);
      }
      k.para('The Client is responsible for approving and executing this TCR within five (5) business days of receipt. If Client rejects this TCR, Client must provide written notice detailing the reason(s) why this TCR cannot be approved. If Client does not execute, or provide rejection notice, within five (5) business days, this TCR will be deemed accepted. Acceptance of this TCR will close out the deliverable(s), milestone(s), and/or project, as applicable. Any delays in the execution or acceptance of this TCR may result in a project slowdown or stoppage.');
      L.need(240); k.para('Please sign and return this TCR to CentralSquare.', { font: 'FG43' });
      k.approvals([{ role: 'Client Project Manager', anchor: 1 }, { role: 'CentralSquare Project Manager' }]);
      k.chrome('Go-Live Verification', m.agency, m.date);
      return doc;
    }

    

    g.CSPDF = { tgp: tgp, pm: pm, mgr: mgr, bpr: bpr , trn: trn , prov: prov, raci: raci, closure: closure, gli: gli, gld: gld, tcr: tcr };
})(typeof window !== 'undefined' ? window : globalThis);
