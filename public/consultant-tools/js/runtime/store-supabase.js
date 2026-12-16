/* Supabase store: one table, public.docs (path, parent, id, data jsonb). See supabase/migrations. */
(function (g) {
  'use strict';
  var NS = g.CST = g.CST || {};
  NS.createSupabaseStore = function (sb) {
    var listeners = [], chan = null;
    function fire(path) { listeners.slice().forEach(function (f) { f({ path: path }); }); }
    function ensure() {
      if (chan) return;
      chan = sb.channel('docs-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, function (p) {
        var path = (p.new && p.new.path) || (p.old && p.old.path); if (path) fire(path);
      }).subscribe();
    }
    function ok(r) { if (r.error) throw r.error; return r; }
    return {
      get: function (path) {
        return sb.from('docs').select('data').eq('path', path).maybeSingle().then(function (r) { ok(r); return r.data ? { data: r.data.data } : null; });
      },
      list: function (parent) {
        var out = [], from = 0, size = 1000;
        function page() {
          return sb.from('docs').select('path,id,data').eq('parent', parent).order('path').range(from, from + size - 1).then(function (r) {
            ok(r); out = out.concat(r.data);
            if (r.data.length === size) { from += size; return page(); }
            return out;
          });
        }
        return page();
      },
      put: function (path, parent, id, data) {
        return sb.from('docs').upsert({ path: path, parent: parent, id: id, data: data, updated_at: new Date().toISOString() }).then(ok).then(function () { fire(path); });
      },
      remove: function (path) {
        return sb.from('docs').delete().eq('path', path).then(ok).then(function () { fire(path); });
      },
      subscribe: function (f) { listeners.push(f); ensure(); return function () { var i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; }
    };
  };
})(window);
