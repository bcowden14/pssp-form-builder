import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve('/home/antigravity/pssp-form-builder');
const CST_REPO = path.resolve('/home/antigravity/bcowden14/cst-consultant');
const OUT = path.join(ROOT, 'workspace-dist');

// 1. Build cst-consultant base static assets
execSync('CST_DEMO=1 node scripts/build.mjs', { cwd: CST_REPO, stdio: 'inherit' });

// 2. Build React Custom Form Builder
execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });

// 3. Assemble workspace-dist/ with cst-consultant as the main app at /
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const item of ['css', 'data', 'docs', 'js', 'vendor', 'index.html']) {
  fs.cpSync(path.join(CST_REPO, 'dist', item), path.join(OUT, item), { recursive: true });
}

// 4. Copy our cropped full-size CentralSquare favicon.svg
fs.copyFileSync(path.join(ROOT, 'public', 'favicon.svg'), path.join(OUT, 'favicon.svg'));

// 5. Copy React Custom Form Builder to /form-builder/
fs.cpSync(path.join(ROOT, 'dist'), path.join(OUT, 'form-builder'), { recursive: true });

// 6. Copy Firebase runtime adapter
fs.copyFileSync(
  path.join(ROOT, 'src', 'workspace', 'store-firebase.mjs'),
  path.join(OUT, 'js', 'runtime', 'store-firebase.mjs')
);

// 7. Write Firebase config.js for the workspace
const firebaseConfigJs = `window.CST_CONFIG = {
  firebase: true,
  demo: false,
  firebaseConfig: {
    apiKey: "AIzaSyC1o4Vdmi8VaAZN1hVmDXZRx6GkjCZOiAQ",
    authDomain: "pssp-form-builder.firebaseapp.com",
    projectId: "pssp-form-builder",
    storageBucket: "pssp-form-builder.firebasestorage.app",
    messagingSenderId: "215843834222",
    appId: "1:215843834222:web:4284cd2ee1a6bbc9c9997f"
  }
};
`;
fs.writeFileSync(path.join(OUT, 'config.js'), firebaseConfigJs, 'utf8');

// 8. Restore original project page layout + center and polish the homepage tiles/bands
const cssPath = path.join(OUT, 'css', 'app.css');
let appCss = fs.readFileSync(cssPath, 'utf8');
const v2Marker = '/* ---------- layout v2: pages use the whole window ---------- */';
const v2Idx = appCss.indexOf(v2Marker);
if (v2Idx !== -1) {
  appCss = appCss.slice(0, v2Idx);
}
appCss += `
/* ---------- Centered, polished homepage & nav ---------- */
.nav-btn.nav-out { white-space:nowrap; }
.wrap.ov-wrap { max-width:1140px; margin:0 auto; padding:0 24px; }
.wtiles { max-width:1140px; margin:24px auto 40px; grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr)); gap:20px; }
.wband { max-width:1140px; margin:0 auto 14px; padding:14px 24px; border-radius:10px; transition:transform .16s ease, box-shadow .16s ease, border-color .16s ease; }
.wtile { min-height:220px; padding:24px 24px 0; gap:12px; border-radius:10px; transition:transform .16s ease, box-shadow .16s ease, border-color .16s ease; }
.wtile .wtile-ico { box-sizing:content-box; width:28px; height:28px; padding:12px; border-radius:12px; background:var(--accent-tint); }
.wtile .pt-name { font-size:28px; letter-spacing:.01em; overflow-wrap:anywhere; }
.wtile .wtile-desc { flex:1 1 auto; line-height:1.5; }
.wtile .pt-foot { display:flex; align-items:center; justify-content:space-between; margin:10px -24px 0; padding:13px 24px; border-top:1px solid var(--line); font-family:var(--font-sub); font-size:15px; color:var(--accent-ink); }
.wtile .pt-foot::after { content:"\\2192"; font-size:20px; line-height:1; transition:transform .15s ease; }
.wtile:hover { transform:translateY(-2px); box-shadow:0 10px 26px rgba(0,0,0,.11); }
.wtile:hover .pt-foot::after { transform:translateX(5px); }
`;
fs.writeFileSync(cssPath, appCss, 'utf8');

// 9. Patch workspace index.html to use our cropped favicon.svg, cache-bust app.css, and load store-firebase.mjs
const indexPath = path.join(OUT, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
indexHtml = indexHtml.replace(
  /<link rel="icon"[^>]*>/,
  '<link rel="icon" type="image/svg+xml" href="./favicon.svg?v=3">'
);
indexHtml = indexHtml.replace(
  '<link rel="stylesheet" href="css/app.css">',
  '<link rel="stylesheet" href="css/app.css?v=6">'
);
indexHtml = indexHtml.replace(
  '<script src="js/boot.js"></script>',
  '<script type="module" src="js/runtime/store-firebase.mjs?v=2"></script>\n<script src="js/boot.js?v=4"></script>'
);
fs.writeFileSync(indexPath, indexHtml, 'utf8');

// 9. Patch boot.js to use window.CST.startFirebaseRuntime(cfg) when cfg.firebase is true
const bootPath = path.join(OUT, 'js', 'boot.js');
let bootJs = fs.readFileSync(bootPath, 'utf8');
bootJs = bootJs.replace(
  "if (!cfg.demo) libs.unshift('vendor/supabase.js');",
  "if (!cfg.demo && !cfg.firebase) libs.unshift('vendor/supabase.js');"
);
bootJs = bootJs.replace(
  'return window.CST.startRuntime(cfg);',
  'return cfg.firebase ? window.CST.startFirebaseRuntime(cfg) : window.CST.startRuntime(cfg);'
);
bootJs = bootJs.replace("load('js/app.js')", "load('js/app.js?v=4')");
fs.writeFileSync(bootPath, bootJs, 'utf8');

// 10. Patch app.js to add Custom Form & Module Builder as a native Consultant Tool
const appPath = path.join(OUT, 'js', 'app.js');
let appJs = fs.readFileSync(appPath, 'utf8');

const toolsTarget =
  "var TOOLS = [{ id: 'proqa', title: 'ProQA Incident Code Generator',";
if (!appJs.includes(toolsTarget)) {
  throw new Error('Could not find TOOLS array in app.js');
}
appJs = appJs.replace(
  toolsTarget,
  `function renderFormBuilder() {
    UI.view = 'fb'; app.classList.remove('ro');
    app.innerHTML = '<div style="width:100%;height:calc(100vh - 54px);background:#F6F6F6">' +
      '<iframe src="./form-builder/index.html?v=4" title="Pro Suite Custom Form Builder" style="width:100%;height:100%;border:none;display:block"></iframe></div>';
    navPush('fb', 'Custom Form & Module Builder', function () { renderFormBuilder(); });
    window.scrollTo(0, 0);
  }
  var TOOLS = [{ id: 'formbuilder', title: 'Custom Form & Module Builder', desc: 'Convert agency PDFs, scans, Word documents, and Excel sheets into import-ready Pro Suite custom forms and modules (Schema v219).', open: function () { renderFormBuilder(); } },
    { id: 'proqa', title: 'ProQA Incident Code Generator',`
);
fs.writeFileSync(appPath, appJs, 'utf8');

console.log('Built unified Firebase-backed Professional Services Workspace in workspace-dist/');
