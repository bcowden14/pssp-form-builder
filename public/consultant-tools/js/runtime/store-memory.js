/* In-browser store for demo mode and tests. Nothing leaves the browser. */
(function (g) {
  'use strict';
  var NS = g.CST = g.CST || {};
  NS.createMemoryStore = function (opts) {
    var KEY = 'cst.demo.docs.v1', persist = !!(opts && opts.persist), m = {}, listeners = [];
    if (persist) { try { m = JSON.parse(g.localStorage.getItem(KEY) || '{}'); } catch (e) { m = {}; } }
    function save() { if (persist) { try { g.localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } } }
    function emit(path) { setTimeout(function () { listeners.slice().forEach(function (f) { f({ path: path }); }); }, 0); }
    function cp(x) { return JSON.parse(JSON.stringify(x)); }
    return {
      get: function (p) { return Promise.resolve(m[p] ? { data: cp(m[p].data) } : null); },
      list: function (parent) { var out = [], p; for (p in m) if (m[p].parent === parent) out.push({ path: p, id: m[p].id, data: cp(m[p].data) }); return Promise.resolve(out); },
      put: function (p, parent, id, data) { m[p] = { parent: parent, id: id, data: cp(data) }; save(); emit(p); return Promise.resolve(); },
      remove: function (p) { delete m[p]; save(); emit(p); return Promise.resolve(); },
      subscribe: function (f) { listeners.push(f); return function () { var i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; }
    };
  };
})(window);
