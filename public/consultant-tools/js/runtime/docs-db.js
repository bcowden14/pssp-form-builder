/* Document store with the get / set / update / delete / add / where / orderBy / limit / onSnapshot
   interface the workspace code is written against. It sits on top of a small "store" object
   (memory for demo and tests, Supabase for production), so none of the screens know which one they use. */
(function (g) {
  'use strict';
  var NS = g.CST = g.CST || {};
  function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function parentOf(p) { var i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); }
  function idOf(p) { var i = p.lastIndexOf('/'); return i < 0 ? p : p.slice(i + 1); }
  function autoId() { var c = 'abcdefghijklmnopqrstuvwxyz0123456789', s = '', i; for (i = 0; i < 20; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
  function field(o, path) { var parts = String(path).split('.'), v = o, i; for (i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; } return v; }
  function cmp(a, b) { return a < b ? -1 : (a > b ? 1 : 0); }
  function test(v, op, x) {
    switch (op) {
      case '==': return v === x;
      case '!=': return v !== undefined && v !== x;
      case '>': return v !== undefined && v > x;
      case '>=': return v !== undefined && v >= x;
      case '<': return v !== undefined && v < x;
      case '<=': return v !== undefined && v <= x;
      case 'in': return Array.isArray(x) && x.indexOf(v) >= 0;
      case 'array-contains': return Array.isArray(v) && v.indexOf(x) >= 0;
    }
    return false;
  }

  NS.createDb = function (store) {
    var subs = [];
    store.subscribe(function (ev) { subs.slice().forEach(function (s) { if (s.match(ev)) s.schedule(); }); });

    function listen(match, fetch, cb, err) {
      var dead = false, timer = null;
      function run() { timer = null; if (dead) return; fetch().then(function (snap) { if (!dead) cb(snap); }, function (e) { if (!dead && err) err(e); }); }
      var s = { match: match, schedule: function () { if (!timer) timer = setTimeout(run, 40); } };
      subs.push(s); run();
      return function () { dead = true; var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
    }

    function docSnap(path, row) {
      return { id: idOf(path), ref: docRef(path), exists: !!row, data: function () { return row ? clone(row.data) : undefined; } };
    }
    function docRef(path) {
      var ref = {
        id: idOf(path), path: path,
        get: function () { return store.get(path).then(function (row) { return docSnap(path, row); }); },
        set: function (d) { return store.put(path, parentOf(path), idOf(path), clone(d || {})); },
        update: function (d) {
          return store.get(path).then(function (row) {
            if (!row) { var e = new Error('No document to update: ' + path); e.code = 'not-found'; throw e; }
            return store.put(path, parentOf(path), idOf(path), Object.assign({}, row.data, clone(d || {})));
          });
        },
        delete: function () { return store.remove(path); },
        collection: function (c) { return query(path + '/' + c, [], [], null); },
        onSnapshot: function (cb, err) { return listen(function (ev) { return ev.path === path; }, function () { return ref.get(); }, cb, err); }
      };
      return ref;
    }
    function query(coll, filters, orders, lim) {
      function run() {
        return store.list(coll).then(function (rows) {
          var out = rows.filter(function (r) {
            return filters.every(function (f) { return test(field(r.data, f[0]), f[1], f[2]); }) &&
              orders.every(function (o) { return field(r.data, o[0]) !== undefined; });
          });
          if (orders.length) out.sort(function (a, b) {
            var i, c; for (i = 0; i < orders.length; i++) { c = cmp(field(a.data, orders[i][0]), field(b.data, orders[i][0])); if (c) return orders[i][1] === 'desc' ? -c : c; } return 0;
          });
          if (lim != null) out = out.slice(0, lim);
          var docs = out.map(function (r) { return docSnap(r.path, r); });
          return { docs: docs, size: docs.length, empty: !docs.length, forEach: function (f) { docs.forEach(f); } };
        });
      }
      return {
        doc: function (id) { return docRef(coll + '/' + (id || autoId())); },
        add: function (d) { var r = docRef(coll + '/' + autoId()); return r.set(d).then(function () { return r; }); },
        where: function (f, op, v) { return query(coll, filters.concat([[f, op, v]]), orders, lim); },
        orderBy: function (f, dir) { return query(coll, filters, orders.concat([[f, dir || 'asc']]), lim); },
        limit: function (n) { return query(coll, filters, orders, n); },
        get: run,
        onSnapshot: function (cb, err) { return listen(function (ev) { return parentOf(ev.path) === coll; }, run, cb, err); }
      };
    }
    return { doc: docRef, collection: function (p) { return query(p, [], [], null); } };
  };
})(window);
