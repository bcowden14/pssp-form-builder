import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const COLLECTION = 'workspace_docs';

function docKey(path) {
  return encodeURIComponent(String(path || ''));
}

function cp(x) {
  return JSON.parse(JSON.stringify(x));
}

function h(tag, attrs, kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === 'text') e.textContent = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach((c) => e.appendChild(c));
  return e;
}

function brandHTML() {
  const B = window.CST_BRAND || {};
  return h('span', { class: 'brand' }, [
    h('img', { class: 'logo-light', src: B.light || '', alt: 'CentralSquare' }),
    h('img', { class: 'logo-dark', src: B.dark || '', alt: '', 'aria-hidden': 'true' }),
    h('span', { class: 'brand-sub', text: 'Professional Services' }),
  ]);
}

function authShell(title, lede, kids) {
  const card = h(
    'div',
    { class: 'auth-card' },
    [
      h('div', { class: 'accent-cut' }),
      h('h1', { class: 'auth-title', text: title }),
      h('p', { class: 'auth-lede', text: lede }),
    ].concat(kids || [])
  );
  const wrap = h('div', { id: 'cst-login', class: 'auth-wrap' }, [
    h('div', { class: 'auth-in' }, [brandHTML(), card]),
  ]);
  return { wrap, card };
}

function field(label, input) {
  return h('div', { class: 'field' }, [h('label', { text: label, for: input.id }), input]);
}

function formatAuthError(err) {
  const code = (err && err.code) || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default:
      return (err && err.message) || 'Unable to sign in.';
  }
}

function waitForFirebaseUser(auth) {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (user) {
        resolve(user);
        return;
      }
      const email = h('input', {
        id: 'cst-email',
        class: 'input',
        type: 'email',
        required: '',
        autocomplete: 'username',
      });
      const pass = h('input', {
        id: 'cst-pass',
        class: 'input',
        type: 'password',
        required: '',
        autocomplete: 'current-password',
      });
      const msg = h('p', { class: 'auth-msg', role: 'status' });
      const go = h('button', { type: 'submit', class: 'btn primary auth-go', text: 'Sign in' });
      const alt = h('div', { class: 'auth-alt' });
      const form = h('form', null, [field('Email', email), field('Password', pass), msg, go, alt]);
      const sh = authShell('Professional Services Workspace', 'Sign in to continue.', [form]);

      function say(t, kind) {
        msg.className = 'auth-msg' + (kind ? ' ' + kind : '');
        msg.textContent = t;
      }

      const resetBtn = h('button', { type: 'button', class: 'btn quiet', text: 'Forgot password' });
      resetBtn.onclick = async () => {
        if (!email.value.trim()) {
          say('Enter your email first.', 'err');
          return;
        }
        try {
          await sendPasswordResetEmail(auth, email.value.trim());
          say('Check your email for a reset link.', 'ok');
        } catch (err) {
          say(formatAuthError(err), 'err');
        }
      };
      alt.appendChild(resetBtn);

      form.onsubmit = async (ev) => {
        ev.preventDefault();
        say('Signing in\u2026');
        go.disabled = true;
        try {
          const cred = await signInWithEmailAndPassword(auth, email.value.trim(), pass.value);
          sh.wrap.remove();
          resolve(cred.user);
        } catch (err) {
          go.disabled = false;
          say(formatAuthError(err), 'err');
        }
      };

      document.body.appendChild(sh.wrap);
      email.focus();
    });
  });
}

function createFirestoreStore(db, auth) {
  const listeners = [];
  let unsubSnap = null;

  function ensureSnapshot() {
    if (unsubSnap) return;
    try {
      unsubSnap = onSnapshot(
        collection(db, COLLECTION),
        (snap) => {
          snap.docChanges().forEach((chg) => {
            const d = chg.doc.data();
            const p = (d && d.path) || decodeURIComponent(chg.doc.id);
            listeners.slice().forEach((f) => {
              try {
                f({ path: p });
              } catch (e) {}
            });
          });
        },
        () => {}
      );
    } catch (e) {}
  }

  return {
    get: async (p) => {
      const snap = await getDoc(doc(db, COLLECTION, docKey(p)));
      if (!snap.exists()) return null;
      const d = snap.data();
      return { data: JSON.parse(d.dataJson) };
    },
    list: async (parent) => {
      const q = query(collection(db, COLLECTION), where('parent', '==', String(parent || '')));
      const snap = await getDocs(q);
      return snap.docs.map((s) => {
        const d = s.data();
        return { path: d.path, id: d.id, data: JSON.parse(d.dataJson) };
      });
    },
    put: async (p, parent, id, data) => {
      const uid = auth.currentUser ? auth.currentUser.uid : '';
      await setDoc(doc(db, COLLECTION, docKey(p)), {
        path: String(p),
        parent: String(parent || ''),
        id: String(id || ''),
        dataJson: JSON.stringify(cp(data)),
        updatedAt: new Date().toISOString(),
        updatedByUid: uid,
      });
    },
    remove: async (p) => {
      await deleteDoc(doc(db, COLLECTION, docKey(p)));
    },
    subscribe: (f) => {
      listeners.push(f);
      ensureSnapshot();
      return () => {
        const i = listeners.indexOf(f);
        if (i >= 0) listeners.splice(i, 1);
      };
    },
  };
}

function waitForSecurityNotice(auth, user) {
  const key = 'cst_security_notice_ack_' + (user && user.uid ? user.uid : 'anon');
  try {
    if (sessionStorage.getItem(key) === '1') return Promise.resolve();
  } catch (e) {}

  return new Promise((resolve) => {
    const p1 = h('p', {
      style: 'margin:0 0 12px;font-size:14px;line-height:1.55;color:var(--ink,#1b2430);',
      text: 'This workspace is provided solely as an internal resource for tracking projects and supporting customer implementations.',
    });
    const p2 = h(
      'div',
      {
        style:
          'margin:0 0 14px;padding:12px 14px;border-radius:8px;background:rgba(198,40,40,0.07);border-left:4px solid #c62828;font-size:13.5px;line-height:1.55;color:var(--ink,#1b2430);',
      },
      [
        h('strong', { style: 'display:block;margin-bottom:4px;color:#b71c1c;', text: 'Strict Prohibition — CJI & PII' }),
        document.createTextNode(
          'All users are strictly prohibited from entering, uploading, or storing Criminal Justice Information (CJI) or Personally Identifiable Information (PII) anywhere in this system—including checklists, notes, issue logs, schedules, agendas, or custom forms.'
        ),
      ]
    );
    const p3 = h('p', {
      style: 'margin:0 0 18px;font-size:13px;line-height:1.5;color:var(--muted,#5a6577);',
      text: 'By continuing, you acknowledge these restrictions and agree to use this system strictly for internal project tracking and implementation support.',
    });

    const agreeBtn = h('button', {
      type: 'button',
      class: 'btn primary auth-go',
      text: 'I Understand & Agree',
    });
    const outBtn = h('button', {
      type: 'button',
      class: 'btn quiet',
      style: 'margin-top:8px;width:100%;',
      text: 'Sign out',
    });

    const sh = authShell(
      'Acceptable Use & Data Security Notice',
      'Please review and acknowledge before accessing the workspace.',
      [p1, p2, p3, agreeBtn, outBtn]
    );
    sh.wrap.id = 'cst-security-notice';
    sh.wrap.setAttribute('role', 'dialog');
    sh.wrap.setAttribute('aria-modal', 'true');
    sh.wrap.setAttribute('aria-label', 'Acceptable Use and Data Security Notice');

    agreeBtn.onclick = () => {
      try {
        sessionStorage.setItem(key, '1');
      } catch (e) {}
      sh.wrap.remove();
      resolve();
    };
    outBtn.onclick = () => {
      try {
        sessionStorage.removeItem(key);
      } catch (e) {}
      signOut(auth).then(() => location.reload());
    };

    document.body.appendChild(sh.wrap);
    agreeBtn.focus();
  });
}

const NS = (window.CST = window.CST || {});
NS.startFirebaseRuntime = async function (cfg) {
  const app = initializeApp(cfg.firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const user = await waitForFirebaseUser(auth);
  await waitForSecurityNotice(auth, user);

  function nameFromEmail(em) {
    const local = String(em || '').split('@')[0] || '';
    const parts = local.split(/[._\-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ');
    }
    return local || 'Signed in';
  }

  const me = {
    id: user.uid,
    name: user.displayName || nameFromEmail(user.email),
    email: user.email || '',
    role: 'owner',
    perms: [],
  };

  const store = createFirestoreStore(db, auth);
  const docsDb = NS.createDb(store);
  const userApi = {
    id: () => Promise.resolve(me.id),
    me: () => Promise.resolve({ id: me.id, name: me.name, email: me.email }),
    can: () => Promise.resolve(true),
    perms: () => Promise.resolve({ owner: true, list: [] }),
    isOwner: () => Promise.resolve(true),
    profiles: (ids) => {
      const o = {};
      (ids || []).forEach((i) => {
        o[i] = i === me.id ? { name: me.name, email: me.email } : { name: '' };
      });
      return Promise.resolve(o);
    },
    search: () => Promise.resolve([]),
  };

  const downloads = {
    save: (o) => {
      const blob = o.data instanceof Blob ? o.data : new Blob([o.data]);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = o.filename || 'download';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1500);
      return Promise.resolve();
    },
  };

  const caps = {
    db: docsDb,
    user: userApi,
    downloads,
    permissions: {
      state: () => Promise.resolve('granted'),
      request: () => Promise.resolve('granted'),
    },
  };

  window.cstRuntime = { use: (name) => Promise.resolve(caps[name] || null) };
  NS.role = 'owner';
  NS.perms = [];

  const nu = document.getElementById('nav-user');
  const nb = document.getElementById('nav-out');
  if (nu) {
    nu.textContent = me.email || me.name;
    nu.title = me.email || me.name;
    nu.hidden = false;
  }
  if (nb) {
    nb.hidden = false;
    nb.onclick = () => {
      try {
        sessionStorage.removeItem('cst_security_notice_ack_' + (user && user.uid ? user.uid : 'anon'));
      } catch (e) {}
      signOut(auth).then(() => location.reload());
    };
  }
};
