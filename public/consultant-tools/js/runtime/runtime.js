/* Starts the data layer and sign-in, then exposes window.cstRuntime.use(name) to the workspace code.
   Capabilities: 'db', 'user', 'downloads', 'permissions'. There are no connector or model capabilities in this build. */
(function (g) {
  'use strict';
  var NS = g.CST = g.CST || {};

  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    for (k in (attrs || {})) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }

  function brandHTML() {
    var B = g.CST_BRAND || {};
    return h('span', { class: 'brand' }, [h('img', { class: 'logo-light', src: B.light || '', alt: 'CentralSquare' }), h('img', { class: 'logo-dark', src: B.dark || '', alt: '', 'aria-hidden': 'true' }), h('span', { class: 'brand-sub', text: 'Professional Services' })]);
  }
  function authShell(title, lede, kids) {
    var card = h('div', { class: 'auth-card' }, [h('div', { class: 'accent-cut' }), h('h1', { class: 'auth-title', text: title }), h('p', { class: 'auth-lede', text: lede })].concat(kids || []));
    var wrap = h('div', { id: 'cst-login', class: 'auth-wrap' }, [h('div', { class: 'auth-in' }, [brandHTML(), card])]);
    return { wrap: wrap, card: card };
  }
  function field(label, input) { return h('div', { class: 'field' }, [h('label', { text: label, for: input.id }), input]); }

  function loginScreen(sb, cfg) {
    return new Promise(function (resolve) {
      var email = h('input', { id: 'cst-email', class: 'input', type: 'email', required: '', autocomplete: 'username' });
      var pass = h('input', { id: 'cst-pass', class: 'input', type: 'password', required: '', autocomplete: 'current-password' });
      var msg = h('p', { class: 'auth-msg', role: 'status' });
      var go = h('button', { type: 'submit', class: 'btn primary auth-go', text: 'Sign in' });
      var alt = h('div', { class: 'auth-alt' });
      var form = h('form', null, [field('Email', email), field('Password', pass), msg, go, alt]);
      var sh = authShell('Professional Services Workspace', 'Sign in to continue.', [form]);
      function say(t, kind) { msg.className = 'auth-msg' + (kind ? ' ' + kind : ''); msg.textContent = t; }
      function link(text, fn) { var b = h('button', { type: 'button', class: 'btn quiet', text: text }); b.onclick = fn; alt.appendChild(b); return b; }
      if (cfg.microsoftLogin) link('Sign in with Microsoft', function () { sb.auth.signInWithOAuth({ provider: 'azure', options: { scopes: 'email', redirectTo: location.origin } }); });
      link('Forgot password', function () {
        if (!email.value) { say('Enter your email first.', 'err'); return; }
        sb.auth.resetPasswordForEmail(email.value, { redirectTo: location.origin }).then(function (r) { r.error ? say(r.error.message, 'err') : say('Check your email for a reset link.', 'ok'); });
      });
      if (cfg.allowSignUp) link('Create an account', function () {
        sb.auth.signUp({ email: email.value, password: pass.value }).then(function (r) { r.error ? say(r.error.message, 'err') : say('Account created. Check your email to confirm it, then sign in.', 'ok'); });
      });
      form.onsubmit = function (ev) {
        ev.preventDefault(); say('Signing in\u2026');
        sb.auth.signInWithPassword({ email: email.value, password: pass.value }).then(function (r) {
          if (r.error) { say(r.error.message, 'err'); return; }
          sh.wrap.remove(); resolve(r.data.session);
        });
      };
      document.body.appendChild(sh.wrap); email.focus();
      sb.auth.onAuthStateChange(function (ev, session) { if (session && document.getElementById('cst-login')) { sh.wrap.remove(); resolve(session); } });
    });
  }

  function badge(text, onOut, showAdmin, demo) {
    var nu = document.getElementById('nav-user'), nb = document.getElementById('nav-out');
    if (demo || !nb) {
      var b = h('div', { class: 'auth-badge', text: text }); document.body.appendChild(b); return;
    }
    if (nu) { nu.textContent = text; nu.title = text; nu.hidden = false; }
    if (onOut) { nb.hidden = false; nb.onclick = onOut; }
  }

  function permHas(me, k) {
    if (me.role === 'owner') return true;
    var l = me.perms || [];
    if (l.indexOf(k) < 0) return false;
    var i = k.indexOf('.');
    return i < 0 || l.indexOf(k.slice(0, i)) >= 0;
  }

  function userApi(me, sb, flags) {
    var owner = me.role === 'owner'; flags = flags || {};
    var api = {
      id: function () { return Promise.resolve(me.id); },
      me: function () { return Promise.resolve({ id: me.id, name: me.name || me.email || '', email: me.email || '' }); },
      /* can('data.write') is false only while the site is in read-only mode; any other name is a feature permission such as 'projects.issues'. */
      can: function (cap) { return Promise.resolve(cap === 'data.write' ? !(flags.readOnly && !owner) : permHas(me, cap)); },
      perms: function () { return Promise.resolve({ owner: owner, list: (me.perms || []).slice() }); },
      isOwner: function () { return Promise.resolve(owner); },
      profiles: function (ids) {
        if (!sb) { var o = {}; (ids || []).forEach(function (i) { o[i] = i === me.id ? { name: me.name || me.email } : { name: '' }; }); return Promise.resolve(o); }
        return sb.from('profiles').select('id,name,email').in('id', ids || []).then(function (r) { var o = {}; (r.data || []).forEach(function (p) { o[p.id] = { name: p.name || p.email || '', email: p.email || '' }; }); return o; });
      },
      search: function (q) {
        if (!sb) return Promise.resolve([]);
        var t = String(q || '').replace(/[%,()]/g, ' ').trim(); if (!t) return Promise.resolve([]);
        return sb.from('profiles').select('id,name,email').or('name.ilike.%' + t + '%,email.ilike.%' + t + '%').limit(20).then(function (r) { return (r.data || []).map(function (p) { return { id: p.id, name: p.name || p.email || '', email: p.email || '' }; }); });
      }
    };
    return api;
  }

  function banner(b) {
    if (!b || !b.on || !b.text) return;
    document.body.insertBefore(h('div', { role: 'status', class: 'site-banner ' + (b.level === 'warn' || b.level === 'alert' ? b.level : ''), text: b.text }), document.body.firstChild);
  }

  function blockScreen(title, text, onOut) {
    var kids = []; if (onOut) { var bt = h('button', { type: 'button', class: 'btn', text: 'Sign out' }); bt.onclick = onOut; kids.push(bt); }
    document.body.appendChild(authShell(title, text, kids).wrap);
  }

  /* If an administrator changes this person's permissions, reload so the screen matches. */
  function watchPerms(sb, p) {
    var sig = JSON.stringify([p.role, p.disabled, (p.perms || []).slice().sort()]);
    function check() {
      sb.rpc('my_profile').then(function (r) {
        var q = r.data && r.data[0]; if (!q) return;
        if (JSON.stringify([q.role, q.disabled, (q.perms || []).slice().sort()]) !== sig) location.reload();
      }, function () { });
    }
    setInterval(check, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  }

  function downloads() {
    return {
      save: function (o) {
        var blob = o.data instanceof Blob ? o.data : new Blob([o.data]), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = o.filename || 'download'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        return Promise.resolve();
      }
    };
  }

  NS.startRuntime = function (cfg) {
    var storeP, userP, outFn = null, isAdminRole = false, label = '';
    if (cfg.demo) {
      storeP = Promise.resolve(NS.createMemoryStore({ persist: true }));
      userP = Promise.resolve(userApi({ id: 'demo-user', name: 'Demo user', email: 'demo@example.com', role: 'owner' }, null));
      label = 'Demo mode: data stays in this browser';
    } else {
      if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !g.supabase) throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY and rebuild.');
      var sb = g.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } });
      var settings = {};
      var settingsP = sb.from('app_settings').select('key,value').then(function (r) { (r.data || []).forEach(function (x) { settings[x.key] = x.value || {}; }); }, function () { });
      userP = settingsP.then(function () {
        cfg.allowSignUp = !!(settings.signup_open && settings.signup_open.on);
        return sb.auth.getSession();
      }).then(function (r) { return r.data.session || loginScreen(sb, cfg); }).then(function (session) {
        return sb.rpc('my_profile').then(function (r) {
          var p = (r.data && r.data[0]) || { id: session.user.id, email: session.user.email, role: 'member', perms: [] };
          p.perms = p.perms || [];
          var out = function () { sb.auth.signOut().then(function () { location.reload(); }); };
          if (p.disabled) { blockScreen('Account suspended', 'Your account has been suspended. Contact an administrator.', out); return new Promise(function () { }); }
          var staff = permHas(p, 'admin');
          var mt = settings.maintenance;
          if (mt && mt.on && !staff) { blockScreen('Down for maintenance', mt.message || 'The workspace is down for maintenance. Please check back soon.', out); return new Promise(function () { }); }
          banner(settings.banner);
          if (mt && mt.on) banner({ on: true, level: 'warn', text: 'Maintenance mode is on. Only people with admin console access can use the workspace right now.' });
          var ro = !!(settings.read_only && settings.read_only.on && p.role !== 'owner');
          if (ro) banner({ on: true, level: 'warn', text: 'The workspace is read-only right now. Changes cannot be saved.' });
          NS.role = p.role; NS.perms = p.perms.slice();
          isAdminRole = staff;
          label = (p.name || p.email || 'Signed in') + (p.role === 'owner' ? ' (owner)' : '');
          outFn = out;
          watchPerms(sb, p);
          return userApi(p, sb, { readOnly: ro });
        });
      });
      storeP = Promise.resolve(NS.createSupabaseStore(sb));
    }
    return Promise.all([storeP, userP]).then(function (r) {
      var db = NS.createDb(r[0]), user = r[1];
      var caps = {
        db: db, user: user, downloads: downloads(),
        permissions: { state: function () { return Promise.resolve('granted'); }, request: function () { return Promise.resolve('granted'); } }
      };
      g.cstRuntime = { use: function (name) { return Promise.resolve(caps[name] || null); } };
      badge(label, outFn, isAdminRole, !!cfg.demo);
    });
  };
})(window);
