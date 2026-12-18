// Gravador de vídeos de demonstração (Playwright). Uso: ver README.md
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE = process.env.BASE || 'https://domingues-psi.vercel.app';
const PASS = process.env.DEMO_PASS;
const OUT = process.env.OUT || path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

const OVERLAY = (big) => `(() => {
  const css = \`
  #__cap{position:fixed;left:12px;right:12px;bottom:14px;z-index:2147483647;background:rgba(30,11,74,.96);color:#fff;padding:${big ? '14px 20px' : '12px 16px'};
    border-radius:14px;font:600 ${big ? '20px' : '17px'}/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.35);display:none;pointer-events:none}
  #__cur{position:fixed;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(158,129,192,.55);border:2px solid #fff;z-index:2147483646;pointer-events:none;opacity:0;box-shadow:0 0 0 2px rgba(58,31,122,.6)}
  .__rip{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #9e81c0;z-index:2147483646;pointer-events:none;animation:__r .6s ease-out forwards}
  @keyframes __r{to{transform:scale(3.2);opacity:0}}
  .toast{bottom:${big ? '24px' : '130px'} !important}\`;
  function mount(){
    if (document.getElementById('__cap')) return;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    const c = document.createElement('div'); c.id = '__cap'; document.body.appendChild(c);
    const d = document.createElement('div'); d.id = '__cur'; document.body.appendChild(d);
    window.__render();
  }
  window.__render = () => { const t = sessionStorage.getItem('__cap'); const c = document.getElementById('__cap'); if (c) { c.textContent = t || ''; c.style.display = t ? 'block' : 'none'; } };
  window.__setCap = (t) => { t ? sessionStorage.setItem('__cap', t) : sessionStorage.removeItem('__cap'); window.__render(); };
  document.addEventListener('DOMContentLoaded', mount);
  document.addEventListener('mousemove', (e) => { const d = document.getElementById('__cur'); if (d) { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; d.style.opacity = 1; } }, true);
  document.addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = '__rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
})();`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Faz login numa sessão não gravada e devolve o estado (cookies) para a gravação já começar logada. */
async function loginState(browser, email) {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(BASE + '/entrar');
  await p.fill('input[name=email]', email); await p.fill('input[name=senha]', PASS);
  await p.click('button[type=submit]'); await p.waitForURL((u) => !u.pathname.startsWith('/entrar'), { timeout: 30000 });
  const st = await ctx.storageState(); await ctx.close(); return st;
}

/**
 * Abre uma gravação. opts: { name, mobile, email (já logado) | null (sem login) }
 * Devolve helpers: cap(texto), tap(locator), type(locator, texto), pause(ms), scroll(px), go(path), done().
 */
async function record(browser, { name, mobile, email }) {
  const state = email ? await loginState(browser, email) : undefined;
  // Tamanho = viewport (o Chromium não amplia o quadro gravado). 520 px ainda usa o layout de celular (<= 560 px).
  const viewport = mobile ? { width: 520, height: 1126 } : { width: 1100, height: 720 };
  const size = viewport;
  const dir = path.join(OUT, '_raw', name); fs.rmSync(dir, { recursive: true, force: true });
  const ctx = await browser.newContext({
    viewport, deviceScaleFactor: 1, hasTouch: !!mobile, storageState: state,
    recordVideo: { dir, size }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
  });
  await ctx.addInitScript(OVERLAY(!mobile));
  const page = await ctx.newPage();
  const h = {
    page,
    async go(p) { await page.goto(BASE + p, { waitUntil: 'networkidle' }); await sleep(600); },
    async cap(t, ms = 3200) {
      for (let i = 0; i < 4; i++) {
        try { await page.waitForLoadState('domcontentloaded'); await page.evaluate((x) => window.__setCap && window.__setCap(x), t); break; }
        catch { await sleep(700); }
      }
      await sleep(ms);
    },
    async nocap() { await page.evaluate(() => window.__setCap && window.__setCap('')); },
    async pause(ms = 1200) { await sleep(ms); },
    async tap(loc, { wait = 900 } = {}) {
      const l = typeof loc === 'string' ? page.locator(loc).first() : loc;
      await l.scrollIntoViewIfNeeded(); await sleep(300);
      const b = await l.boundingBox(); if (!b) throw new Error('sem box: ' + loc);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 24 }); await sleep(350);
      await page.mouse.down(); await page.mouse.up(); await sleep(wait);
    },
    async hover(loc) {
      const l = typeof loc === 'string' ? page.locator(loc).first() : loc;
      await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 24 }); await sleep(600);
    },
    async type(loc, text, delay = 70) {
      const l = typeof loc === 'string' ? page.locator(loc).first() : loc;
      await h.tap(l, { wait: 300 }); await l.pressSequentially(text, { delay }); await sleep(500);
    },
    async scroll(px, ms = 900) { await page.mouse.wheel(0, px); await sleep(ms); },
    async top() { await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(900); },
    async done() {
      await sleep(1200); const v = page.video(); await ctx.close(); const raw = await v.path();
      const mp4 = path.join(OUT, name + '.mp4');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'medium', '-movflags', '+faststart', '-an', mp4]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.5', '-i', mp4, '-frames:v', '1', '-vf', 'scale=480:-2', path.join(OUT, name + '.jpg')]);
      const secs = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString());
      console.log(`OK ${name}.mp4 ${secs.toFixed(0)}s ${(fs.statSync(mp4).size / 1e6).toFixed(1)}MB`);
      return secs;
    },
  };
  return h;
}

async function main(scenes) {
  if (!PASS) throw new Error('Defina DEMO_PASS');
  const only = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const [name, fn] of Object.entries(scenes)) {
    if (only.length && !only.includes(name)) continue;
    try { await fn(browser, (o) => record(browser, { name, ...o })); }
    catch (e) { console.log('FALHA', name, e.message.split('\n')[0]); }
  }
  await browser.close();
}

module.exports = { main, sleep };
