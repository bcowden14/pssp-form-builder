/* Loads the data files, libraries and runtime in order, then starts the workspace. */
(function () {
  'use strict';
  var cfg = window.CST_CONFIG || {};
  function load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); }
  function seq(list) { return list.reduce(function (p, s) { return p.then(function () { return load(s); }); }, Promise.resolve()); }
  var DATA = ['cl-data', 'doclib-meta', 'pqa-data', 'perm-data', 'dd-data'];
  var done = Promise.all(DATA.map(function (id) {
    return fetch('data/' + id + '.json').then(function (r) { if (!r.ok) throw new Error('Could not load data/' + id + '.json'); return r.text(); }).then(function (txt) {
      var el = document.createElement('script'); el.type = 'application/json'; el.id = id; el.textContent = txt; document.head.appendChild(el);
    });
  }));
  done.then(function () {
    var libs = ['vendor/jspdf.umd.min.js', 'vendor/jszip.min.js', 'vendor/xlsx.full.min.js', 'js/brand.js', 'js/cs-assets.js', 'js/cs-pdf.js', 'js/fat-data.js'];
    if (!cfg.demo) libs.unshift('vendor/supabase.js');
    return seq(libs.concat(['js/runtime/docs-db.js', 'js/runtime/store-memory.js', 'js/runtime/store-supabase.js', 'js/runtime/runtime.js']));
  }).then(function () { return window.CST.startRuntime(cfg); })
    .then(function () { return load('js/app.js?v=2'); })
    .catch(function (e) {
      var d = document.createElement('div'); d.style.cssText = 'padding:24px;font:16px Arial,sans-serif;color:#b3261e'; d.textContent = 'The workspace could not start: ' + (e && e.message || e); document.body.appendChild(d);
      if (window.console) console.error(e);
    });
})();
