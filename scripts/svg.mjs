/**
 * Pure SVG renderers — 100% self-contained SVG + CSS/SMIL animations.
 * Zero external assets or third-party image/stats services.
 */

/* ───────────────────────────── HELPERS ───────────────────────────── */

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const f = (n, d = 2) => String(+Number(n).toFixed(d));
export const num = (n) => Number(n ?? 0).toLocaleString('en-US');

export const fmtDate = (iso) =>
  new Date(`${String(iso).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const fmtMonthYear = (iso) =>
  new Date(`${String(iso).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

const clipText = (s, max) => {
  const arr = [...String(s ?? '').trim()];
  return arr.length > max ? `${arr.slice(0, max - 1).join('')}…` : arr.join('');
};

// Deterministic PRNG so SVG output only changes when underlying GitHub data changes.
const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) =>
  '#' +
  hex2rgb(h)
    .map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0'))
    .join('');

const PALETTE = ['#00d9ff', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#38bdf8', '#f472b6'];
const LEVEL_COLORS = ['#243152', '#0e7490', '#06b6d4', '#a855f7', '#ff4d9d'];
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

/* ───────────────────────────── SHARED CSS + SHELL ───────────────────────────── */

const BASE_CSS = `
text{font-family:"Segoe UI",system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif;fill:#e6edf3}
.mono{font-family:ui-monospace,SFMono-Regular,"SF Mono",Consolas,Menlo,monospace}
.ttl{font-size:16px;font-weight:700}
.lbl{font-size:12px;fill:#8b98b5}
.cap{font-size:11px;font-weight:600;letter-spacing:1.4px;fill:#8b98b5}
.tb{transform-box:fill-box;transform-origin:center}
@keyframes pop{from{opacity:0;transform:scale(.72)}to{opacity:1;transform:none}}
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes drift1{0%,100%{transform:translate(0,0)}50%{transform:translate(46px,20px)}}
@keyframes drift2{0%,100%{transform:translate(0,0)}50%{transform:translate(-40px,-16px)}}
@keyframes twinkle{0%,100%{opacity:.14}50%{opacity:1}}
@keyframes pulse{0%,100%{opacity:.45;transform:scale(.95)}50%{opacity:1;transform:scale(1.08)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes growX{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes blink{50%{opacity:0}}
@keyframes sweep{0%{transform:translateX(-160px)}50%,100%{transform:translateX(980px)}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .6s cubic-bezier(.2,.9,.3,1.3) both}
.rise{animation:rise .7s ease both}
.bob{animation:bob 3.4s ease-in-out infinite}
.d1{animation:drift1 14s ease-in-out infinite}
.d2{animation:drift2 17s ease-in-out infinite}
.live{transform-box:fill-box;transform-origin:center;animation:pulse 1.8s ease-in-out infinite}
.gx{transform-box:fill-box;transform-origin:left center;animation:growX 1s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

function shell(W, H, body, { css = '', id = 's', glow = true, rx = 16, grid = false } = {}) {
  const glowLayer = glow
    ? `<g clip-path="url(#${id}cl)"><circle class="d1" cx="${f(W * 0.14)}" cy="${f(H * 0.18)}" r="${f(H * 0.52)}" fill="#00d9ff" opacity=".16" filter="url(#${id}bl)"/><circle class="d2" cx="${f(W * 0.9)}" cy="${f(H * 0.88)}" r="${f(H * 0.56)}" fill="#ff4d9d" opacity=".14" filter="url(#${id}bl)"/></g>`
    : '';
  const gridLayer = grid
    ? `<pattern id="${id}pt" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#ffffff" stroke-opacity=".035" stroke-width="1"/></pattern><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${rx}" fill="url(#${id}pt)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
<style>${BASE_CSS}${css}</style>
<defs>
<linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#090e1d"/><stop offset="1" stop-color="#141b3c"/></linearGradient>
<linearGradient id="${id}bd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00d9ff"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#ff4d9d"/><animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="8s" repeatCount="indefinite"/></linearGradient>
<clipPath id="${id}cl"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${rx}"/></clipPath>
<filter id="${id}bl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
</defs>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${rx}" fill="url(#${id}bg)"/>
${gridLayer}
${glowLayer}
${body}
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${rx}" fill="none" stroke="url(#${id}bd)" stroke-width="1.6"/>
</svg>
`;
}

const wavePath = (y, amp, H) => {
  let d = `M0 ${y}`;
  for (let i = 0; i < 9; i++) d += ` q62.5 ${-amp} 125 0 t125 0`;
  return `${d} L2250 ${H} L0 ${H} Z`;
};

/* ───────────────────────────── HEADER ───────────────────────────── */

export function renderHeader({ name, title, taglines, avatar, initials, login, location, statusText }) {
  const W = 1000;
  const H = 312;
  const AX = 846;
  const AY = 146;
  const r = rng(42);

  let stars = '';
  for (let i = 0; i < 78; i++) {
    stars += `<circle cx="${f(r() * W, 1)}" cy="${f(r() * H * 0.84, 1)}" r="${f(0.5 + r() * 1.5)}" fill="#fff" style="animation:twinkle ${f(2 + r() * 4)}s ease-in-out ${f(-r() * 6)}s infinite"/>`;
  }

  // Subtle shooting stars
  const meteors = `
<g class="mt1"><line x1="0" y1="0" x2="72" y2="26" stroke="url(#mt)" stroke-width="2" stroke-linecap="round"/></g>
<g class="mt2"><line x1="0" y1="0" x2="64" y2="22" stroke="url(#mt)" stroke-width="1.8" stroke-linecap="round"/></g>`;

  const glyphs = ['</>', '{ }', '01', '#', 'λ', '()', '=>', '[]', '&&', 'fn', 'AI', '::', '++', '0x'];
  let symbols = '';
  glyphs.forEach((g) => {
    const dur = 11 + r() * 9;
    symbols += `<text class="mono" x="${f(40 + r() * (W - 390), 0)}" y="${H + 24}" font-size="${14 + Math.floor(r() * 11)}" style="fill:#7dd3fc;animation:floatUp ${f(dur)}s linear ${f(-r() * dur)}s infinite">${esc(g)}</text>`;
  });

  // Typewriter cycling through taglines
  const CW = 11.4;
  const FS = 19;
  const X0 = 90;
  const TY = 224;
  const SLOT = 7.5;
  const C = SLOT * taglines.length;
  const pct = (v) => `${f(v, 3)}%`;
  let typing = '';
  let typingCss = '';
  taglines.forEach((raw, i) => {
    const t = [...raw].slice(0, 48).join('');
    const L = [...t].length;
    const tw = f(L * CW);
    const p0 = ((i * SLOT) / C) * 100;
    const te = p0 + ((L * 0.072) / C) * 100;
    const he = te + (2.3 / C) * 100;
    const ee = he + ((L * 0.038) / C) * 100;
    const clip = [];
    if (p0 > 0) clip.push('0%{transform:scaleX(0)}');
    clip.push(`${pct(p0)}{transform:scaleX(0);animation-timing-function:steps(${L},end)}`);
    clip.push(`${pct(te)}{transform:scaleX(1)}`);
    clip.push(`${pct(he)}{transform:scaleX(1);animation-timing-function:steps(${L},end)}`);
    clip.push(`${pct(ee)}{transform:scaleX(0)}`, '100%{transform:scaleX(0)}');
    const cur = [];
    if (p0 > 0.02) cur.push('0%{opacity:0;transform:translateX(0)}', `${pct(p0 - 0.01)}{opacity:0;transform:translateX(0)}`);
    cur.push(`${pct(p0)}{opacity:1;transform:translateX(0);animation-timing-function:steps(${L},end)}`);
    cur.push(`${pct(te)}{opacity:1;transform:translateX(${tw}px)}`);
    cur.push(`${pct(he)}{opacity:1;transform:translateX(${tw}px);animation-timing-function:steps(${L},end)}`);
    cur.push(`${pct(ee)}{opacity:1;transform:translateX(0)}`, `${pct(ee + 0.01)}{opacity:0;transform:translateX(0)}`, '100%{opacity:0}');
    typingCss += `@keyframes tk${i}{${clip.join('')}}@keyframes ck${i}{${cur.join('')}}.tr${i}{animation:tk${i} ${C}s linear infinite}.cu${i}{animation:ck${i} ${C}s linear infinite}`;
    typing += `<clipPath id="tc${i}"><rect class="tr tr${i}" x="${X0}" y="${TY - 22}" width="${tw}" height="32"/></clipPath>
<text class="mono tl ${i === 0 ? 'tl0' : 'tlx'}" x="${X0}" y="${TY}" font-size="${FS}" textLength="${tw}" lengthAdjust="spacing" clip-path="url(#tc${i})" style="fill:#9be7ff">${esc(t)}</text>
<g class="cu cu${i} ${i === 0 ? '' : 'tlx'}"><rect class="caret" x="${X0 + 1}" y="${TY - 19}" width="2.5" height="24" rx="1" style="fill:#ff7ad9"/></g>\n`;
  });

  const avatarImg = avatar
    ? `<clipPath id="av"><circle cx="${AX}" cy="${AY}" r="66"/></clipPath>
<image href="${avatar}" x="${AX - 66}" y="${AY - 66}" width="132" height="132" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="${AX}" cy="${AY}" r="66" fill="url(#ag)"/><text x="${AX}" y="${AY + 18}" text-anchor="middle" font-size="50" font-weight="800" style="fill:#fff">${esc(initials)}</text>`;

  const badgeText = `@${login || 'gmkavindu'}${location ? `  ·  ${location}` : ''}`;
  const badgeW = Math.max(210, Math.round(badgeText.length * 7.1 + 42));
  const statusW = statusText ? Math.max(154, Math.round(statusText.length * 6.4 + 34)) : 0;
  const statusChip = statusText
    ? `<g class="rise" style="animation-delay:.25s"><rect x="${AX - statusW / 2}" y="258" width="${statusW}" height="24" rx="12" fill="#0d132b" fill-opacity=".9" stroke="#34d399" stroke-opacity=".45"/><circle class="live" cx="${AX - statusW / 2 + 15}" cy="270" r="3.5" fill="#34d399"/><text x="${AX - statusW / 2 + 25}" y="274" font-size="11" font-weight="600" style="fill:#d1fae5">${esc(statusText)}</text></g>`
    : '';

  const css = `
@keyframes floatUp{0%{transform:translateY(0);opacity:0}10%{opacity:.48}90%{opacity:.32}100%{transform:translateY(-350px);opacity:0}}
@keyframes drift{to{transform:translateX(-250px)}}
@keyframes underline{0%,100%{transform:scaleX(.28)}50%{transform:scaleX(1)}}
@keyframes aur1{0%,100%{transform:translate(0,0) rotate(-8deg)}50%{transform:translate(120px,24px) rotate(6deg)}}
@keyframes aur2{0%,100%{transform:translate(0,0) rotate(10deg)}50%{transform:translate(-140px,20px) rotate(-6deg)}}
@keyframes shoot1{0%{transform:translate(140px,-30px);opacity:0}4%{opacity:.9}14%{transform:translate(470px,100px);opacity:0}100%{transform:translate(470px,100px);opacity:0}}
@keyframes shoot2{0%,45%{transform:translate(560px,-20px);opacity:0}49%{opacity:.85}60%{transform:translate(860px,95px);opacity:0}100%{transform:translate(860px,95px);opacity:0}}
.w1{animation:drift 9s linear infinite}.w2{animation:drift 15s linear infinite}.w3{animation:drift 22s linear infinite}
.a1{animation:aur1 16s ease-in-out infinite}.a2{animation:aur2 20s ease-in-out infinite}
.mt1{animation:shoot1 9s linear infinite}.mt2{animation:shoot2 13s linear infinite}
.ul{transform-box:fill-box;transform-origin:left center;animation:underline 4s ease-in-out infinite}
.av{animation:bob 4.5s ease-in-out infinite}
.caret{animation:blink 1s steps(1) infinite}
.tr{transform-box:fill-box;transform-origin:left center}
.cu{transform-box:view-box}
${typingCss}
@media (prefers-reduced-motion:reduce){.tlx{display:none}.cu{display:none}}
`;

  const body = `
<defs>
<linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070b1a"/><stop offset=".55" stop-color="#14205c"/><stop offset="1" stop-color="#5528a8"/></linearGradient>
<linearGradient id="nm" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="460" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#00d9ff"/><stop offset=".33" stop-color="#a78bfa"/><stop offset=".66" stop-color="#ff4d9d"/><stop offset="1" stop-color="#00d9ff"/><animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="400 0" dur="5s" repeatCount="indefinite"/></linearGradient>
<linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00d9ff"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>
<linearGradient id="ul" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>
<linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#00d9ff" stop-opacity=".95"/></linearGradient>
<linearGradient id="hbd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00d9ff" stop-opacity=".6"/><stop offset=".5" stop-color="#7c3aed" stop-opacity=".5"/><stop offset="1" stop-color="#ff4d9d" stop-opacity=".6"/></linearGradient>
<pattern id="hgr" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#ffffff" stroke-opacity=".035" stroke-width="1"/></pattern>
<clipPath id="hc"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<filter id="hb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="hg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g clip-path="url(#hc)">
  <rect width="${W}" height="${H}" fill="url(#hbg)"/>
  <rect width="${W}" height="${H}" fill="url(#hgr)"/>
  <ellipse class="a1" cx="220" cy="70" rx="280" ry="80" fill="#00d9ff" opacity=".28" filter="url(#hb)"/>
  <ellipse class="a2" cx="640" cy="120" rx="260" ry="90" fill="#a855f7" opacity=".32" filter="url(#hb)"/>
  <ellipse class="a1" cx="900" cy="260" rx="240" ry="70" fill="#ff4d9d" opacity=".25" filter="url(#hb)"/>
  ${stars}
  ${meteors}
  ${symbols}
  <path class="w3" d="${wavePath(246, 40, H)}" fill="#a78bfa" fill-opacity=".10"/>
  <path class="w2" d="${wavePath(264, 32, H)}" fill="#00d9ff" fill-opacity=".10"/>
  <path class="w1" d="${wavePath(282, 24, H)}" fill="#ff4d9d" fill-opacity=".12"/>
</g>

<!-- Top identity chip -->
<g class="rise">
  <rect x="60" y="28" width="${badgeW}" height="28" rx="14" fill="#0d132b" fill-opacity=".85" stroke="#00d9ff" stroke-opacity=".4"/>
  <circle class="live" cx="76" cy="42" r="4" fill="#34d399"/>
  <text class="mono" x="88" y="46" font-size="11.5" font-weight="600" style="fill:#cbd5e1">${esc(badgeText)}</text>
</g>

<text x="60" y="124" font-size="56" font-weight="800" letter-spacing="-1" style="fill:url(#nm)">${esc(name)}</text>
<text x="62" y="164" font-size="22" style="fill:#c9d4ff">${esc(title)}</text>
<rect class="ul" x="62" y="178" width="170" height="3" rx="1.5" fill="url(#ul)"/>
<text class="mono" x="62" y="${TY}" font-size="${FS}" style="fill:#ff7ad9">&gt;</text>
${typing}

<!-- Avatar with triple orbital rings -->
<g class="av">
  <circle cx="${AX}" cy="${AY}" r="94" fill="#7c3aed" opacity=".52" filter="url(#hg)"/>
  <g><circle cx="${AX}" cy="${AY}" r="88" fill="none" stroke="url(#ul)" stroke-width="2.4" stroke-dasharray="6 10" stroke-linecap="round"/>
    <circle cx="${AX + 88}" cy="${AY}" r="5.5" fill="#00d9ff"/>
    <animateTransform attributeName="transform" type="rotate" from="0 ${AX} ${AY}" to="360 ${AX} ${AY}" dur="18s" repeatCount="indefinite"/></g>
  <g><circle cx="${AX}" cy="${AY}" r="105" fill="none" stroke="#a78bfa" stroke-opacity=".48" stroke-width="1.5" stroke-dasharray="2 12" stroke-linecap="round"/>
    <circle cx="${AX - 105}" cy="${AY}" r="4.5" fill="#ff4d9d"/>
    <animateTransform attributeName="transform" type="rotate" from="360 ${AX} ${AY}" to="0 ${AX} ${AY}" dur="26s" repeatCount="indefinite"/></g>
  <circle cx="${AX}" cy="${AY}" r="70" fill="#0a0f1f"/>
  ${avatarImg}
  <circle cx="${AX}" cy="${AY}" r="67" fill="none" stroke="url(#ul)" stroke-width="3"/>
</g>
${statusChip}
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="none" stroke="url(#hbd)" stroke-width="1.5"/>
`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
<style>${BASE_CSS}${css}</style>${body}
</svg>
`;
}

/* ───────────────────────────── FOOTER / DIVIDER / SOCIAL ───────────────────────────── */

export function renderFooter(text) {
  const W = 1000;
  const H = 150;
  const r = rng(9);
  let bubbles = '';
  for (let i = 0; i < 18; i++) {
    const dur = 5.5 + r() * 6;
    const c = i % 3 === 0 ? '#00d9ff' : i % 3 === 1 ? '#a78bfa' : '#ff4d9d';
    bubbles += `<circle cx="${f(r() * W, 0)}" cy="${H}" r="${f(2 + r() * 4)}" fill="${c}" fill-opacity=".45" style="animation:floatUp ${f(dur)}s linear ${f(-r() * dur)}s infinite"/>`;
  }
  const css = `
@keyframes floatUp{0%{transform:translateY(0);opacity:0}15%{opacity:.75}100%{transform:translateY(-120px);opacity:0}}
@keyframes drift{to{transform:translateX(-250px)}}
.w1{animation:drift 8s linear infinite}.w2{animation:drift 13s linear infinite}.w3{animation:drift 20s linear infinite}
@keyframes glowt{0%,100%{opacity:.85}50%{opacity:1}}.ft{animation:glowt 3s ease-in-out infinite}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
<style>${BASE_CSS}${css}</style>
<defs>
<linearGradient id="fg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>
<clipPath id="fc"><rect width="${W}" height="${H}" rx="18"/></clipPath>
</defs>
<g clip-path="url(#fc)">
<rect width="${W}" height="${H}" fill="#0a0f1f"/>
<path class="w3" d="${wavePath(88, 36, H)}" fill="url(#fg)" fill-opacity=".34"/>
<path class="w2" d="${wavePath(102, 28, H)}" fill="url(#fg)" fill-opacity=".48"/>
<path class="w1" d="${wavePath(118, 22, H)}" fill="url(#fg)" fill-opacity=".78"/>
${bubbles}
</g>
<text class="ft" x="${W / 2}" y="52" text-anchor="middle" font-size="20" font-weight="700" style="fill:#e6edf3">${esc(text)}</text>
</svg>
`;
}

export function renderDivider() {
  const W = 820;
  const H = 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
<defs>
<linearGradient id="dl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff" stop-opacity="0"/><stop offset=".25" stop-color="#00d9ff"/><stop offset=".5" stop-color="#a855f7"/><stop offset=".75" stop-color="#ff4d9d"/><stop offset="1" stop-color="#ff4d9d" stop-opacity="0"/></linearGradient>
<filter id="dg" x="-100%" y="-300%" width="300%" height="700%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<rect x="20" y="12" width="780" height="2" rx="1" fill="url(#dl)"/>
<circle r="7" cy="13" fill="#00d9ff" filter="url(#dg)"><animate attributeName="cx" values="30;790;30" dur="7s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1"/></circle>
<circle r="2.5" cy="13" fill="#fff"><animate attributeName="cx" values="30;790;30" dur="7s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1"/></circle>
<circle r="6" cy="13" fill="#ff4d9d" filter="url(#dg)"><animate attributeName="cx" values="790;30;790" dur="7s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1"/></circle>
<circle r="2" cy="13" fill="#fff"><animate attributeName="cx" values="790;30;790" dur="7s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" keyTimes="0;.5;1"/></circle>
<g transform="translate(410 13)"><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#a855f7"><animateTransform attributeName="transform" type="rotate" from="45" to="405" dur="8s" repeatCount="indefinite"/></rect></g>
</svg>
`;
}

const SOCIAL_ICONS = {
  globe: { stroked: true, d: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2a8.5 8.5 0 0 1 0 12M8 2a8.5 8.5 0 0 0 0 12"/>' },
  linkedin: { stroked: false, d: '<rect x="2.5" y="6.5" width="2.4" height="7" rx=".6"/><circle cx="3.7" cy="3.8" r="1.3"/><path d="M7.5 6.5h2.2v1c.5-.8 1.3-1.2 2.2-1.2 1.8 0 2.6 1.1 2.6 3.1v4.1h-2.4V9.8c0-.9-.4-1.4-1.1-1.4-.8 0-1.2.5-1.2 1.4v3.7H7.5z"/>' },
  stackoverflow: { stroked: true, d: '<path d="M4.2 10.5v2.8h7.6v-2.8M5.8 11.4h4.4M6 9l4.3.9M6.7 6.5l4 1.8M8 4.2l3.4 2.8M10 2.2l2.6 3.5"/>' },
  medium: { stroked: false, d: '<circle cx="4.2" cy="8" r="2.7"/><ellipse cx="9.6" cy="8" rx="1.6" ry="2.6"/><ellipse cx="13" cy="8" rx=".8" ry="2.3"/>' },
  x: { stroked: false, d: '<path d="M3 2.5h2.4l3 4 3.4-4H13l-4 4.8L13.4 13.5H11L7.8 9.2l-3.6 4.3H3l4.2-5z"/>' },
  instagram: { stroked: true, d: '<rect x="2.6" y="2.6" width="10.8" height="10.8" rx="3.1"/><circle cx="8" cy="8" r="2.6"/><circle cx="11.4" cy="4.6" r=".8" fill="#fff" stroke="none"/>' },
};

export function renderSocial({ label, color, mark, icon }) {
  const W = Math.max(126, Math.round(label.length * 7.4 + 56));
  const H = 44;
  const css = `
@keyframes swp{0%{transform:translateX(-80px)}55%,100%{transform:translateX(${W + 90}px)}}
.sw{animation:swp 3.8s ease-in-out infinite}`;
  const ic = icon && SOCIAL_ICONS[icon];
  const iconMarkup = ic
    ? ic.stroked
      ? `<g transform="translate(16 14)" fill="none" stroke="#fff" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${ic.d}</g>`
      : `<g transform="translate(16 14)" fill="#fff" stroke="none">${ic.d}</g>`
    : `<text x="24" y="27" text-anchor="middle" font-size="${mark.length > 1 ? 11.5 : 14}" font-weight="800" style="fill:#fff">${esc(mark)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<style>${BASE_CSS}${css}</style>
<defs>
<linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, 0.55)}"/><animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="6s" repeatCount="indefinite"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="sc"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22"/></clipPath>
</defs>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22" fill="#0d1224"/>
<g clip-path="url(#sc)"><rect x="-60" y="0" width="46" height="${H}" fill="url(#sh)" class="sw" transform="skewX(-18)"/></g>
<circle cx="24" cy="22" r="14" fill="${color}"/>
${iconMarkup}
<text x="46" y="27" font-size="13.5" font-weight="600" style="fill:#e6edf3">${esc(label)}</text>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22" fill="none" stroke="url(#sg)" stroke-width="1.6"/>
</svg>
`;
}

/* ───────────────────────────── ABOUT / WORKSTATION CARD ───────────────────────────── */

export function renderAbout(d, config, stats) {
  const W = 820;
  const H = 278;
  const education = config.education || 'Undergraduate · RUSL, Sri Lanka';
  const website = (d.websiteUrl || config.website || 'gmkavindu.tech').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const primaryLang = stats.topLang || 'TypeScript';
  const joined = fmtMonthYear(d.createdAt || '2023-06-22');

  const lines = [
    ['01', 'const', 'developer', '#a78bfa', '#00d9ff'],
    ['02', '  name:', `"${clipText(config.name || d.name || d.login, 38)}",`, '#8b98b5', '#34d399'],
    ['03', '  role:', `"${clipText(config.role || 'Full Stack Developer', 38)}",`, '#8b98b5', '#34d399'],
    ['04', '  education:', `"${clipText(education, 36)}",`, '#8b98b5', '#fbbf24'],
    ['05', '  website:', `"${clipText(website, 36)}",`, '#8b98b5', '#38bdf8'],
    ['06', '  focus:', '["Web", "AI/ML", "Cloud", "Mobile"],', '#8b98b5', '#f472b6'],
    ['07', '  learning:', `"${clipText(config.learning || 'System Design & DevOps', 36)}",`, '#8b98b5', '#34d399'],
    ['08', '  funFact:', `"${clipText(config.funFact || 'console.log() > breakpoints', 36)}",`, '#8b98b5', '#fb7185'],
    ['09', '};', '// shipping scalable code daily', '#cbd5e1', '#64748b'],
  ];

  let codeRows = '';
  lines.forEach(([ln, k, v, c1, c2], idx) => {
    const y = 84 + idx * 18.5;
    if (idx === 0) {
      codeRows += `<g class="rise" style="animation-delay:${f(idx * 0.05)}s"><text class="mono" x="34" y="${y}" font-size="11" style="fill:#475569">${ln}</text><text class="mono" x="58" y="${y}" font-size="11.5"><tspan style="fill:${c1}">${k} </tspan><tspan style="fill:${c2}">${v} </tspan><tspan style="fill:#cbd5e1">= </tspan><tspan style="fill:#fbbf24">{</tspan></text></g>\n`;
    } else if (idx === lines.length - 1) {
      codeRows += `<g class="rise" style="animation-delay:${f(idx * 0.05)}s"><text class="mono" x="34" y="${y}" font-size="11" style="fill:#475569">${ln}</text><text class="mono" x="58" y="${y}" font-size="11.5"><tspan style="fill:#fbbf24">}</tspan><tspan style="fill:${c1}">; </tspan><tspan style="fill:${c2}">${esc(v)}</tspan></text><rect class="caret" x="298" y="${y - 10}" width="6" height="12" rx="1" style="fill:#00d9ff"/></g>\n`;
    } else {
      codeRows += `<g class="rise" style="animation-delay:${f(idx * 0.05)}s"><text class="mono" x="34" y="${y}" font-size="11" style="fill:#475569">${ln}</text><text class="mono" x="58" y="${y}" font-size="11.5"><tspan style="fill:${c1}">${esc(k)} </tspan><tspan style="fill:${c2}">${esc(v)}</tspan></text></g>\n`;
    }
  });

  const telemetry = [
    ['MEMBER SINCE', joined, '#00d9ff'],
    ['ALL-TIME IMPACT', `${num(d.totalContributions)} contribs`, '#a78bfa'],
    ['PUBLIC REPOS', `${num(stats.repoCount)} built`, '#34d399'],
    ['TOP LANGUAGE', primaryLang, '#fbbf24'],
  ];

  let cards = '';
  telemetry.forEach(([label, val, c], i) => {
    const x = 492 + (i % 2) * 156;
    const y = 160 + Math.floor(i / 2) * 50;
    cards += `<g class="pop" style="animation-delay:${f(0.25 + i * 0.09)}s">
<rect x="${x}" y="${y}" width="146" height="42" rx="10" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-opacity=".35"/>
<text class="cap" x="${x + 12}" y="${y + 16}" style="font-size:9.5px;fill:${c}">${label}</text>
<text x="${x + 12}" y="${y + 33}" font-size="13" font-weight="700">${esc(clipText(val, 16))}</text>
</g>\n`;
  });

  const css = `
@keyframes scan{0%{transform:translateY(0);opacity:0}15%{opacity:.35}85%{opacity:.35}100%{transform:translateY(192px);opacity:0}}
@keyframes holo{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes codePulse{0%,100%{opacity:.45}50%{opacity:1}}
.scan{animation:scan 5.5s ease-in-out infinite}
.holo{animation:holo 4.2s ease-in-out infinite}
.cp1{animation:codePulse 2.1s ease-in-out infinite}
.cp2{animation:codePulse 2.7s ease-in-out .4s infinite}
.cp3{animation:codePulse 1.9s ease-in-out .8s infinite}
.caret{animation:blink 1s steps(1) infinite}
`;

  const body = `
<defs>
<linearGradient id="absc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00d9ff" stop-opacity="0"/><stop offset=".5" stop-color="#00d9ff" stop-opacity=".14"/><stop offset="1" stop-color="#00d9ff" stop-opacity="0"/></linearGradient>
<clipPath id="abed"><rect x="22" y="54" width="452" height="202" rx="10"/></clipPath>
</defs>

<!-- Left: Animated IDE Window -->
<rect x="22" y="22" width="452" height="234" rx="12" fill="#070b18" stroke="#334155" stroke-opacity=".6"/>
<path d="M22 34a12 12 0 0 1 12-12h428a12 12 0 0 1 12 12v20H22Z" fill="#0f172a"/>
<circle cx="40" cy="38" r="5" fill="#fb7185"/>
<circle cx="57" cy="38" r="5" fill="#fbbf24"/>
<circle cx="74" cy="38" r="5" fill="#34d399"/>
<text class="mono" x="248" y="42" text-anchor="middle" font-size="11" style="fill:#94a3b8">kavindu.profile.ts</text>
<circle class="live" cx="424" cy="38" r="3.5" fill="#34d399"/>
<text class="mono" x="433" y="41.5" font-size="10" style="fill:#34d399">LIVE</text>
<g clip-path="url(#abed)">
  <rect class="scan" x="22" y="54" width="452" height="22" fill="url(#absc)"/>
</g>
${codeRows}

<!-- Right Top: Holographic Developer Workstation -->
<rect x="492" y="22" width="302" height="128" rx="12" fill="#070b18" fill-opacity=".85" stroke="#7c3aed" stroke-opacity=".35"/>
<g class="holo">
  <!-- Monitor screen -->
  <rect x="524" y="38" width="146" height="84" rx="8" fill="#0d1530" stroke="#00d9ff" stroke-opacity=".6" stroke-width="1.5"/>
  <rect x="530" y="44" width="134" height="68" rx="4" fill="#060a17"/>
  <!-- Animated code lines inside monitor -->
  <rect class="cp1" x="538" y="53" width="48" height="5" rx="2.5" fill="#a78bfa"/>
  <rect class="cp2" x="592" y="53" width="32" height="5" rx="2.5" fill="#00d9ff"/>
  <rect class="cp3" x="546" y="65" width="76" height="5" rx="2.5" fill="#34d399"/>
  <rect class="cp1" x="546" y="77" width="54" height="5" rx="2.5" fill="#ff4d9d"/>
  <rect class="cp2" x="606" y="77" width="38" height="5" rx="2.5" fill="#fbbf24"/>
  <rect class="cp3" x="546" y="89" width="88" height="5" rx="2.5" fill="#38bdf8"/>
  <rect class="cp1" x="538" y="101" width="36" height="5" rx="2.5" fill="#a78bfa"/>
  <!-- Monitor stand -->
  <path d="M585 122h24l4 10h-32z" fill="#1e293b"/>
  <rect x="572" y="132" width="50" height="4" rx="2" fill="#38bdf8" fill-opacity=".6"/>
</g>
<!-- Orbiting AI / Cloud Node -->
<g transform="translate(734 84)">
  <circle r="34" fill="none" stroke="#00d9ff" stroke-opacity=".28" stroke-dasharray="4 6">
    <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite"/>
  </circle>
  <circle r="24" fill="none" stroke="#ff4d9d" stroke-opacity=".4" stroke-dasharray="3 7">
    <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="10s" repeatCount="indefinite"/>
  </circle>
  <circle r="15" fill="#151e3f" stroke="#a78bfa" stroke-width="1.5"/>
  <text class="mono" x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="700" style="fill:#00d9ff">&lt;/&gt;</text>
  <circle cx="34" cy="0" r="3" fill="#00d9ff">
    <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite"/>
  </circle>
  <circle cx="-24" cy="0" r="2.5" fill="#ff4d9d">
    <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="10s" repeatCount="indefinite"/>
  </circle>
</g>

<!-- Right Bottom: Auto-Updating Telemetry Grid -->
${cards}
`;
  return shell(W, H, body, { id: 'ab', css, grid: true });
}

/* ───────────────────────────── TECH STACK ───────────────────────────── */

const TECH_LOGOS = {
  Python: '<path d="M8 1.5c-2.8 0-2.6 1.2-2.6 1.2v1.3h2.7v.6H4.3S2 4.3 2 7.2c0 2.9 1.9 2.8 1.9 2.8h1.2V8.6s-.1-1.9 1.8-1.9h3c1.6 0 1.6-1.5 1.6-1.5V2.9s.3-1.4-3.5-1.4zm-1.4.9a.55.55 0 1 1 0 1.1.55.55 0 0 1 0-1.1z" fill="#3776AB"/><path d="M8 14.5c2.8 0 2.6-1.2 2.6-1.2V12H7.9v-.6h3.8s2.3.3 2.3-2.6c0-2.9-1.9-2.8-1.9-2.8h-1.2v1.4s.1 1.9-1.8 1.9h-3C4.5 9.3 4.5 10.8 4.5 10.8v2.3s-.3 1.4 3.5 1.4zm1.4-.9a.55.55 0 1 1 0-1.1.55.55 0 0 1 0 1.1z" fill="#FFD43B"/>',
  JavaScript: '<rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#F7DF1E"/><text x="8.8" y="12.2" text-anchor="middle" font-size="7.2" font-weight="900" style="fill:#111827">JS</text>',
  TypeScript: '<rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#3178C6"/><text x="8.6" y="12.2" text-anchor="middle" font-size="7.2" font-weight="900" style="fill:#ffffff">TS</text>',
  Java: '<path d="M5 10.8c2.6.8 6 .4 5.5-.8M4.5 12.6c3.2 1 7 .6 6.8-.6M3.8 14c3.6.7 7.8.4 8.5-.4" fill="none" stroke="#5382A1" stroke-width="1.2" stroke-linecap="round"/><path d="M8.4 8.6c-.8-.9.8-1.8.2-3M6.6 8.4c-.7-1 .9-1.9.1-3.3M10.4 7.8c1-.2 1.8.3 1.6 1.1-.2.7-1.1 1-1.7.9" fill="none" stroke="#ED8B00" stroke-width="1.3" stroke-linecap="round"/>',
  'C++': '<polygon points="8,1.3 13.8,4.6 13.8,11.4 8,14.7 2.2,11.4 2.2,4.6" fill="#00599C"/><text x="8" y="10.4" text-anchor="middle" font-size="6.4" font-weight="800" style="fill:#fff">C++</text>',
  C: '<polygon points="8,1.3 13.8,4.6 13.8,11.4 8,14.7 2.2,11.4 2.2,4.6" fill="#00599C"/><text x="8" y="10.8" text-anchor="middle" font-size="8" font-weight="800" style="fill:#fff">C</text>',
  PHP: '<ellipse cx="8" cy="8" rx="6.8" ry="4.5" fill="#777BB4"/><text x="8" y="10" text-anchor="middle" font-size="5.6" font-weight="800" font-style="italic" style="fill:#fff">php</text>',
  React: '<circle cx="8" cy="8" r="1.4" fill="#61DAFB"/><ellipse cx="8" cy="8" rx="6.2" ry="2.4" fill="none" stroke="#61DAFB" stroke-width="1.1"/><ellipse cx="8" cy="8" rx="6.2" ry="2.4" fill="none" stroke="#61DAFB" stroke-width="1.1" transform="rotate(60 8 8)"/><ellipse cx="8" cy="8" rx="6.2" ry="2.4" fill="none" stroke="#61DAFB" stroke-width="1.1" transform="rotate(120 8 8)"/>',
  Angular: '<polygon points="8,1.4 13.8,3.4 12.8,11.2 8,14.6 3.2,11.2 2.2,3.4" fill="#DD0031"/><path d="M8 3.6L4.6 11.4h1.4l.7-1.7h2.6l.7 1.7h1.4zm0 2.5l.9 2.3H7.1z" fill="#fff"/>',
  'Vue.js': '<polygon points="1.8,2.8 4.4,2.8 8,9.2 11.6,2.8 14.2,2.8 8,13.6" fill="#41B883"/><polygon points="4.4,2.8 6.4,2.8 8,5.8 9.6,2.8 11.6,2.8 8,9.2" fill="#35495E"/>',
  'React Native': '<circle cx="8" cy="8" r="1.3" fill="#38BDF8"/><ellipse cx="8" cy="8" rx="6" ry="2.3" fill="none" stroke="#38BDF8" stroke-width="1.1"/><ellipse cx="8" cy="8" rx="6" ry="2.3" fill="none" stroke="#38BDF8" stroke-width="1.1" transform="rotate(60 8 8)"/><ellipse cx="8" cy="8" rx="6" ry="2.3" fill="none" stroke="#a78bfa" stroke-width="1.1" transform="rotate(120 8 8)"/>',
  'Tailwind CSS': '<path d="M4.8 6.2c.5-2 1.8-3 3.7-3 2.5 0 2.8 1.9 4 2.2.8.2 1.5-.1 2.1-.9-.5 2-1.8 3-3.7 3-2.5 0-2.8-1.9-4-2.2-.8-.2-1.5.1-2.1.9zM1.4 10.3c.5-2 1.8-3 3.7-3 2.5 0 2.8 1.9 4 2.2.8.2 1.5-.1 2.1-.9-.5 2-1.8 3-3.7 3-2.5 0-2.8-1.9-4-2.2-.8-.2-1.5.1-2.1.9z" fill="#38BDF8"/>',
  Bootstrap: '<rect x="1.8" y="2.2" width="12.4" height="11.6" rx="2.6" fill="#7952B3"/><text x="8" y="11.6" text-anchor="middle" font-size="9" font-weight="800" style="fill:#fff">B</text>',
  HTML5: '<polygon points="2.5,2 13.5,2 12.5,12.4 8,14 3.5,12.4" fill="#E34F26"/><path d="M10.8 4.4H5.4l.2 2.4h4.8l-.3 3.4-2.1.6-2.1-.6-.1-1.3h1.3l.1.6.8.2.9-.2.1-1.3H4.6L4.2 3.2h6.8z" fill="#fff"/>',
  CSS3: '<polygon points="2.5,2 13.5,2 12.5,12.4 8,14 3.5,12.4" fill="#1572B6"/><path d="M4.8 4.2h6.4l-.2 1.3H8.1l2.8 1.1-.3 3.6-2.6.8-2.6-.8-.2-1.4h1.3l.1.7 1.4.4 1.4-.4.1-1.5H5.2l.1-1.2h3.1l.1-.8H4.6z" fill="#fff"/>',
  'Node.js': '<polygon points="8,1.4 13.6,4.7 13.6,11.3 8,14.6 2.4,11.3 2.4,4.7" fill="#5FA04E"/><path d="M6.4 6.2v3.8c0 .8-.5 1.2-1.2 1.2M9.6 6.2c-.8 0-1.3.4-1.3 1s.5.9 1.3 1.1c.8.2 1.3.5 1.3 1.2s-.5 1.1-1.4 1.1c-.8 0-1.3-.3-1.5-.8" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>',
  Express: '<rect x="1.6" y="2.8" width="12.8" height="10.4" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width=".9"/><text class="mono" x="8" y="10.6" text-anchor="middle" font-size="6.8" font-weight="700" style="fill:#f8fafc">ex</text>',
  Django: '<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="2.5" fill="#092E20" stroke="#44B78B" stroke-width=".9"/><text x="8" y="11" text-anchor="middle" font-size="7.6" font-weight="800" style="fill:#44B78B">dj</text>',
  Spring: '<path d="M13 3c-2.5 0-6.5 1-8.5 3.6C2.5 9.2 3 12 3 12s3.5.5 6.8-1.5C12.8 8.6 13.5 5 13 3z" fill="#6DB33F"/><path d="M3.2 12.2c2.2-1.8 4.8-3.6 7.5-5.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>',
  '.NET': '<rect x="1.4" y="2.6" width="13.2" height="10.8" rx="2.5" fill="#512BD4"/><text x="8" y="10.3" text-anchor="middle" font-size="5.3" font-weight="800" style="fill:#fff">.NET</text>',
  MongoDB: '<path d="M8 1.5c1.8 2.2 3.2 4.3 3.2 6.8 0 2.3-1.4 4-3.2 5-1.8-1-3.2-2.7-3.2-5C4.8 5.8 6.2 3.7 8 1.5z" fill="#47A248"/><line x1="8" y1="5" x2="8" y2="14.5" stroke="#A5D6A7" stroke-width="1.1" stroke-linecap="round"/>',
  PostgreSQL: '<path d="M4.2 5.4c0-2.1 1.7-3.4 3.8-3.4s3.8 1.3 3.8 3.4c0 2-.8 3.6-2 4.5v2.7c0 .8-.7 1.3-1.4 1.3-.5 0-.9-.3-1.1-.8l-.3-1.4c-.6-.1-1.3-.5-1.8-1.1-.7-.9-1-2.5-1-5.2z" fill="#336791" stroke="#93C5FD" stroke-width=".8"/><circle cx="6.8" cy="5.2" r=".7" fill="#fff"/><circle cx="9.2" cy="5.2" r=".7" fill="#fff"/>',
  MySQL: '<path d="M2.6 10.4c1.2-3.2 3.2-5.4 6.2-6 1.8-.3 3.2.5 4.2 1.8-.6.4-1.4.4-2.1.2.8.8 1.5 2 1.7 3.2-1.1-.4-2.1-.6-3.1-.4-1.8.4-3.4 1.8-4.5 3.4-.9-.6-1.7-1.3-2.4-2.2z" fill="#00758F"/><path d="M3 11.4c1.8 1.5 4.6 1.8 8.2.8" fill="none" stroke="#F29111" stroke-width="1.4" stroke-linecap="round"/>',
  MariaDB: '<path d="M2.4 10.6c1.5-2.6 3.5-4.4 6-4.8 1.6-.3 3 .3 4.2 1.4l.8-.6-.4 2.4c-1.1.9-2.8 1.1-4.2 1.2-2.2.2-4.1 1.2-5.4 2.2-.5-.6-.8-1.2-1-1.8z" fill="#C0765A"/><path d="M2.2 12.2c3-1.3 7.5-1.3 11.2.4" fill="none" stroke="#38BDF8" stroke-width="1.3" stroke-linecap="round"/>',
  SQLite: '<ellipse cx="8" cy="4.2" rx="5.2" ry="1.8" fill="#60A5FA"/><path d="M2.8 4.2v7.4c0 1 2.3 1.8 5.2 1.8s5.2-.8 5.2-1.8V4.2" fill="#0F80CC" fill-opacity=".85" stroke="#93C5FD" stroke-width=".8"/><path d="M2.8 7.8c0 1 2.3 1.8 5.2 1.8s5.2-.8 5.2-1.8" fill="none" stroke="#93C5FD" stroke-width=".8"/>',
  Firebase: '<path d="M4.2 12.4L5.6 2.8l2.5 3.4L11.2 2l.6 10.4L8 14.5z" fill="#FFA000"/><path d="M4.2 12.4l5.4-6.2 2.2 6.2L8 14.5z" fill="#FFCA28"/>',
  AWS: '<path d="M3.2 10.6c2.6 1.9 6.8 1.9 9.6 0M11.6 9.8l1.6.4-.4 1.6" fill="none" stroke="#FF9900" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><text x="8" y="8.2" text-anchor="middle" font-size="6.4" font-weight="800" style="fill:#f8fafc">AWS</text>',
  Azure: '<polygon points="7.5,2.2 2.2,13 5.8,13 8.8,6.2" fill="#0089D6"/><polygon points="8.6,4.8 13.8,13 6.6,13 9.2,9.8" fill="#38BDF8"/>',
  GCP: '<path d="M10.8 6.4A3.4 3.4 0 0 0 4.5 5.6 2.7 2.7 0 0 0 2 8.3a2.7 2.7 0 0 0 2.7 2.7h6.6a2.3 2.3 0 0 0 2.3-2.3 2.3 2.3 0 0 0-2.8-2.3z" fill="none" stroke="#4285F4" stroke-width="1.5"/><path d="M4.5 5.6A3.4 3.4 0 0 1 10.5 5" fill="none" stroke="#EA4335" stroke-width="1.5" stroke-linecap="round"/><path d="M2 8.3a2.7 2.7 0 0 0 2.7 2.7" fill="none" stroke="#FBBC05" stroke-width="1.5" stroke-linecap="round"/><path d="M5 11h6" fill="none" stroke="#34A853" stroke-width="1.5" stroke-linecap="round"/>',
  Docker: '<rect x="5" y="4.2" width="1.9" height="1.7" fill="#2496ED"/><rect x="7.3" y="4.2" width="1.9" height="1.7" fill="#2496ED"/><rect x="2.7" y="6.2" width="1.9" height="1.7" fill="#2496ED"/><rect x="5" y="6.2" width="1.9" height="1.7" fill="#2496ED"/><rect x="7.3" y="6.2" width="1.9" height="1.7" fill="#2496ED"/><rect x="9.6" y="6.2" width="1.9" height="1.7" fill="#2496ED"/><path d="M1.8 8.6h10.8c.5-.8 1.2-1.1 2-.9-.1 1-.6 1.7-1.3 2.1-.9 2-2.9 3.1-6 3.1-3.4 0-5.5-1.6-5.5-4.3z" fill="#2496ED"/>',
  Nginx: '<polygon points="8,1.3 13.8,4.6 13.8,11.4 8,14.7 2.2,11.4 2.2,4.6" fill="#009639"/><path d="M5.4 11.2V4.8l5.2 6.4V4.8" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  Heroku: '<rect x="2.4" y="1.6" width="11.2" height="12.8" rx="2" fill="#6762A6"/><path d="M5.4 11.8V4.2M10.6 11.8V8.4c0-1-1-1.5-2.6-1.5s-2.6.5-2.6 1.2" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="10.4" cy="4.6" r="1" fill="#fff"/>',
  TensorFlow: '<polygon points="8,1.8 13.4,4.8 13.4,7.4 9.4,5.2 9.4,7.8 11.8,9.1 11.8,11.2 9.4,10 9.4,14.2 7.4,13.1 7.4,5.2 2.6,7.8 2.6,4.8" fill="#FF6F00"/>',
  PyTorch: '<path d="M10.6 3.5l1.2 1.2a4.6 4.6 0 1 1-6.5 0L8 2" fill="none" stroke="#EE4C2C" stroke-width="1.8" stroke-linecap="round"/><circle cx="10.7" cy="4.4" r="1.2" fill="#EE4C2C"/>',
  'scikit-learn': '<circle cx="6.2" cy="8.4" r="4" fill="#3499CD" fill-opacity=".85"/><circle cx="10.2" cy="7.4" r="3.6" fill="#F7931E" fill-opacity=".85"/><text x="8" y="9.8" text-anchor="middle" font-size="5.6" font-weight="800" style="fill:#fff">sk</text>',
  Pandas: '<rect x="4" y="2.2" width="1.8" height="4.8" rx=".4" fill="#e2e8f0"/><rect x="4" y="8" width="1.8" height="1.5" rx=".3" fill="#FFCA00"/><rect x="4" y="10.4" width="1.8" height="3.6" rx=".4" fill="#e2e8f0"/><rect x="7.2" y="2.2" width="1.8" height="11.8" rx=".4" fill="#e2e8f0"/><rect x="10.4" y="2.2" width="1.8" height="3.6" rx=".4" fill="#e2e8f0"/><rect x="10.4" y="6.8" width="1.8" height="1.5" rx=".3" fill="#E70488"/><rect x="10.4" y="9.2" width="1.8" height="4.8" rx=".4" fill="#e2e8f0"/>',
  NumPy: '<polygon points="8,1.8 13.4,4.8 8,7.8 2.6,4.8" fill="#4DABCF"/><polygon points="2.6,4.8 8,7.8 8,14.2 2.6,11.2" fill="#4D77CF"/><polygon points="13.4,4.8 8,7.8 8,14.2 13.4,11.2" fill="#32559E"/>',
  OpenCV: '<path d="M8 2.2a2.6 2.6 0 1 0 2.2 4" fill="none" stroke="#FF3E3E" stroke-width="2" stroke-linecap="round"/><path d="M4.2 8.2a2.6 2.6 0 1 0 2.2 4" fill="none" stroke="#00E676" stroke-width="2" stroke-linecap="round"/><path d="M11.8 8.2a2.6 2.6 0 1 0 2.2 4" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>',
  Git: '<rect x="3.5" y="3.5" width="9" height="9" rx="1.8" fill="#F05032" transform="rotate(45 8 8)"/><path d="M8 4.4v7.2M8 7l2.5 2.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="6.8" r="1.2" fill="#fff"/><circle cx="8" cy="11.2" r="1.2" fill="#fff"/><circle cx="10.5" cy="9.5" r="1.2" fill="#fff"/>',
  Linux: '<ellipse cx="8" cy="9.2" rx="4.2" ry="5" fill="#1e293b" stroke="#94a3b8" stroke-width=".8"/><ellipse cx="8" cy="10" rx="2.7" ry="3.4" fill="#f8fafc"/><circle cx="6.7" cy="5.6" r=".8" fill="#f8fafc"/><circle cx="9.3" cy="5.6" r=".8" fill="#f8fafc"/><polygon points="6.6,7 9.4,7 8,8.5" fill="#FCC624"/><ellipse cx="5.4" cy="13.6" rx="1.7" ry=".9" fill="#FCC624"/><ellipse cx="10.6" cy="13.6" rx="1.7" ry=".9" fill="#FCC624"/>',
  Bash: '<rect x="1.8" y="2.4" width="12.4" height="11.2" rx="2.2" fill="#1e293b" stroke="#4EAA25" stroke-width="1.1"/><path d="M4.5 6.2L7 8 4.5 9.8M8 10h3.5" fill="none" stroke="#4EAA25" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  Figma: '<path d="M5.8 2h2.2v4H5.8a2 2 0 0 1 0-4z" fill="#F24E1E"/><path d="M8 2h2.2a2 2 0 0 1 0 4H8V2z" fill="#FF7262"/><path d="M5.8 6h2.2v4H5.8a2 2 0 0 1 0-4z" fill="#A259FF"/><circle cx="10" cy="8" r="2" fill="#1ABCFE"/><path d="M5.8 10h2.2v2a2 2 0 1 1-2.2-2z" fill="#0ACF83"/>',
  Postman: '<circle cx="8" cy="8" r="6.4" fill="#FF6C37"/><path d="M5.4 10.6L10.6 5.4M8.2 4.8l2.8.6.6 2.8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  Jest: '<path d="M3.2 4.2l2.6-1.8 2.2 2.4 2.2-2.4 2.6 1.8-1.6 6.2c-.5 2-2 3.2-3.2 3.2s-2.7-1.2-3.2-3.2z" fill="#C21325"/><circle cx="3.2" cy="4.2" r="1.1" fill="#FB7185"/><circle cx="8" cy="4.4" r="1.1" fill="#FB7185"/><circle cx="12.8" cy="4.2" r="1.1" fill="#FB7185"/>',
  Arduino: '<rect x="1.5" y="4.5" width="13" height="7" rx="3.5" fill="none" stroke="#00979D" stroke-width="1.5"/><path d="M4 8h2.4M9.6 8H12M10.8 6.8v2.4" stroke="#00D9FF" stroke-width="1.2" stroke-linecap="round"/>',
  Photoshop: '<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="2.4" fill="#001E36" stroke="#31A8FF" stroke-width="1.2"/><text x="8" y="11" text-anchor="middle" font-size="7.4" font-weight="800" style="fill:#31A8FF">Ps</text>',
};

const pillW = (t) => Math.round(t.length * 7.4 + 42);
const pillSvg = (x, y, w, t, c) => {
  const logo = TECH_LOGOS[t]
    ? `<g transform="translate(${x + 8} ${y + 6})">${TECH_LOGOS[t]}</g>`
    : `<circle cx="${x + 15}" cy="${y + 14}" r="3.5" fill="${c}"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="28" rx="14" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".55"/>${logo}<text x="${x + 29}" y="${y + 18.5}" font-size="12.5" font-weight="500">${esc(t)}</text>`;
};

export function renderMarquee(stack) {
  const W = 820;
  const H = 124;
  const GAP = 12;
  const flat = [];
  Object.values(stack).forEach((items, ci) => items.forEach((t) => flat.push({ t, c: PALETTE[ci % PALETTE.length] })));
  const half = Math.ceil(flat.length / 2);
  const rows = [flat.slice(0, half), flat.slice(half).reverse()];
  let css = '';
  let out = '';
  rows.forEach((row, ri) => {
    if (!row.length) return;
    const seq = row.reduce((s, p) => s + pillW(p.t) + GAP, 0);
    const reps = Math.ceil((W + seq) / seq) + 1;
    let x = 0;
    let g = '';
    for (let k = 0; k < reps; k++)
      for (const p of row) {
        const w = pillW(p.t);
        g += pillSvg(x, 0, w, p.t, p.c);
        x += w + GAP;
      }
    css += `@keyframes mq${ri}{from{transform:translateX(${ri ? -seq : 0}px)}to{transform:translateX(${ri ? 0 : -seq}px)}}.mq${ri}{animation:mq${ri} ${f(seq / 42, 1)}s linear infinite}`;
    out += `<g class="mq${ri}"><g transform="translate(0 ${ri ? 70 : 24})">${g}</g></g>\n`;
  });
  const body = `<defs>
<linearGradient id="mg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="mk"><rect width="${W}" height="${H}" fill="url(#mg)"/></mask></defs>
<g mask="url(#mk)">${out}</g>`;
  return shell(W, H, body, { css, id: 'm' });
}

function layoutCategoryPills(items, innerW, gap = 8) {
  let x = 0;
  let y = 0;
  const placed = [];
  for (const it of items) {
    const w = pillW(it);
    if (x > 0 && x + w > innerW) {
      x = 0;
      y += 36;
    }
    placed.push({ it, x, y, w });
    x += w + gap;
  }
  return { placed, contentH: y + 28 };
}

export function renderStack(stack) {
  const W = 820;
  const PAD = 22;
  const COL_GAP = 14;
  const HALF_W = (W - PAD * 2 - COL_GAP) / 2; // 381
  const FULL_W = W - PAD * 2; // 776
  const entries = Object.entries(stack);

  let curY = 22;
  let out = '';

  for (let i = 0; i < entries.length; i += 2) {
    const isSingle = i + 1 >= entries.length;
    const rowItems = isSingle ? [entries[i]] : [entries[i], entries[i + 1]];
    const cardW = isSingle ? FULL_W : HALF_W;
    const layouts = rowItems.map(([cat, items], offset) => {
      const ci = i + offset;
      const c = PALETTE[ci % PALETTE.length];
      const { placed, contentH } = layoutCategoryPills(items, cardW - 32);
      return { cat, items, ci, c, placed, cardH: 48 + contentH + 14 };
    });
    const rowH = Math.max(...layouts.map((l) => l.cardH));

    layouts.forEach((l, offset) => {
      const cx = PAD + offset * (HALF_W + COL_GAP);
      const cy = curY;
      out += `<g class="rise" style="animation-delay:${f(l.ci * 0.08)}s">
<rect x="${cx}" y="${cy}" width="${cardW}" height="${rowH}" rx="13" fill="${l.c}" fill-opacity=".05" stroke="${l.c}" stroke-opacity=".28"/>
<rect x="${cx + 16}" y="${cy + 15}" width="4" height="14" rx="2" fill="${l.c}"/>
<text class="cap" x="${cx + 28}" y="${cy + 26}" style="fill:${l.c}">${esc(l.cat.toUpperCase())}</text>
<rect x="${cx + cardW - 44}" y="${cy + 13}" width="28" height="18" rx="9" fill="${l.c}" fill-opacity=".16"/>
<text class="mono" x="${cx + cardW - 30}" y="${cy + 25.5}" text-anchor="middle" font-size="10.5" font-weight="700" style="fill:${l.c}">${l.items.length}</text>\n`;
      l.placed.forEach((p, ii) => {
        const px = cx + 16 + p.x;
        const py = cy + 44 + p.y;
        out += `<g class="pop" style="animation-delay:${f(l.ci * 0.08 + ii * 0.03)}s"><g class="bob" style="animation-delay:${f(-((l.ci * 7 + ii * 3) % 11) * 0.32)}s">${pillSvg(px, py, p.w, p.it, l.c)}</g></g>\n`;
      });
      out += `</g>\n`;
    });

    curY += rowH + 14;
  }

  const H = curY + 8;
  return shell(W, H, out, { id: 'k' });
}

/* ───────────────────────────── STATS ───────────────────────────── */

const ICONS = {
  star: '<path d="M8 1.6l2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.8 3.9 14.2l.9-4.6L1.4 6.4l4.6-.6z"/>',
  commit: '<circle cx="8" cy="8" r="3"/><path d="M1 8h4M11 8h4"/>',
  pr: '<circle cx="4" cy="3.5" r="1.8"/><circle cx="4" cy="12.5" r="1.8"/><circle cx="12" cy="12.5" r="1.8"/><path d="M4 5.3v5.4M12 10.7V6.5a2 2 0 0 0-2-2H8.5"/>',
  issue: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/>',
  repo: '<path d="M3 2.5h8.5A1.5 1.5 0 0 1 13 4v9.5H4.5A1.5 1.5 0 0 1 3 12z"/><path d="M3 12h10"/>',
  users: '<circle cx="8" cy="5" r="2.6"/><path d="M2.5 14c.6-3 3-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/>',
};

function computeRank(d, stars) {
  const score = d.commits * 1 + d.prs * 15 + d.issues * 8 + stars * 12 + d.followers * 5 + d.repos.length * 4;
  if (score >= 3000) return { tier: 'S+', pct: 96, color: '#fbbf24' };
  if (score >= 1500) return { tier: 'S', pct: 88, color: '#00d9ff' };
  if (score >= 750) return { tier: 'A+', pct: 78, color: '#a78bfa' };
  if (score >= 300) return { tier: 'A', pct: 66, color: '#34d399' };
  if (score >= 100) return { tier: 'B+', pct: 52, color: '#38bdf8' };
  return { tier: 'B', pct: 40, color: '#f472b6' };
}

export function renderStats(d, stars) {
  const W = 400;
  const H = 224;
  const tiles = [
    ['star', 'Stars earned', stars, '#fbbf24'],
    ['commit', 'Commits', d.commits, '#00d9ff'],
    ['pr', 'Pull requests', d.prs, '#a78bfa'],
    ['issue', 'Issues', d.issues, '#fb7185'],
    ['repo', 'Public repos', d.repos.length, '#34d399'],
    ['users', 'Followers', d.followers, '#f472b6'],
  ];
  const first = (d.name || d.login).split(' ')[0];
  const rank = computeRank(d, stars);
  const RR = 15;
  const RC = 2 * Math.PI * RR;
  const rLen = (rank.pct / 100) * RC;

  let out = `<defs><filter id="ng" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<text class="ttl" x="24" y="36">${esc(first)}’s GitHub Stats</text>
<rect x="24" y="45" width="42" height="3" rx="1.5" fill="#00d9ff"/>
<circle class="live" cx="${W - 104}" cy="31" r="3.5" fill="#34d399"/><text class="cap" x="${W - 95}" y="35" style="font-size:10px;fill:#34d399">LIVE</text>
<g transform="translate(${W - 36} 32)">
  <circle r="${RR}" fill="none" stroke="#ffffff" stroke-opacity=".1" stroke-width="3"/>
  <circle r="${RR}" fill="none" stroke="${rank.color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${f(rLen)} ${f(RC)}" transform="rotate(-90)" style="--len:${f(rLen)};animation:draw 1.3s ease .2s both"/>
  <text y="4" text-anchor="middle" font-size="11.5" font-weight="800" style="fill:${rank.color}">${rank.tier}</text>
</g>\n`;

  tiles.forEach(([icon, label, value, c], i) => {
    const x = 18 + (i % 3) * 122;
    const y = 62 + Math.floor(i / 3) * 74;
    out += `<g class="pop" style="animation-delay:${f(i * 0.08)}s">
<rect x="${x}" y="${y}" width="114" height="64" rx="12" fill="${c}" fill-opacity=".07" stroke="${c}" stroke-opacity=".28"/>
<g transform="translate(${x + 10} ${y + 11})" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:${c}">${ICONS[icon]}</g>
<text class="lbl" x="${x + 30}" y="${y + 23}" style="font-size:11px">${label}</text>
<text x="${x + 12}" y="${y + 49}" font-size="21" font-weight="800" filter="url(#ng)" style="fill:${c}">${num(value)}</text>
<rect class="gx" x="${x + 12}" y="${y + 56}" width="90" height="2.2" rx="1.1" fill="${c}" fill-opacity=".55" style="animation-delay:${f(0.2 + i * 0.08)}s"/>
</g>\n`;
  });
  return shell(W, H, out, { id: 'st' });
}

/* ───────────────────────────── LANGUAGES ───────────────────────────── */

export function renderLanguages(langs) {
  const W = 400;
  const H = 224;
  const CX = 86;
  const CY = 132;
  const R = 48;
  const SW = 15;
  const C = 2 * Math.PI * R;
  let out = `<text class="ttl" x="24" y="36">Top Languages</text><rect x="24" y="45" width="42" height="3" rx="1.5" fill="#a78bfa"/>
<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#ffffff" stroke-opacity=".06" stroke-width="${SW}"/>\n`;
  let acc = 0;
  langs.forEach((l, i) => {
    const len = Math.max((l.pct / 100) * C - 2.2, 0.5);
    const angle = (acc / 100) * 360 - 90;
    acc += l.pct;
    out += `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${esc(l.color)}" stroke-width="${SW}" stroke-linecap="butt" stroke-dasharray="${f(len)} ${f(C)}" transform="rotate(${f(angle)} ${CX} ${CY})" style="--len:${f(len)};animation:draw 1.1s cubic-bezier(.3,.7,.2,1) ${f(0.14 * i + 0.1)}s both"/>\n`;
  });
  out += `<g><circle cx="${CX}" cy="${CY}" r="${R + 15}" fill="none" stroke="#a78bfa" stroke-opacity=".42" stroke-width="1.4" stroke-dasharray="2 8" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" from="0 ${CX} ${CY}" to="360 ${CX} ${CY}" dur="24s" repeatCount="indefinite"/></g>\n`;
  if (langs[0]) {
    out += `<text class="rise" x="${CX}" y="${CY + 2}" text-anchor="middle" font-size="19" font-weight="800" style="fill:#fff">${langs[0].pct.toFixed(0)}%</text><text class="lbl rise" x="${CX}" y="${CY + 17}" text-anchor="middle" style="font-size:10.5px;animation-delay:.2s">${esc(clipText(langs[0].name, 11))}</text>\n`;
  }
  const BAR_X = 166;
  const BAR_W = 210;
  langs.forEach((l, i) => {
    const y = 72 + i * 24;
    const bw = Math.max(4, (l.pct / 100) * BAR_W);
    out += `<g class="rise" style="animation-delay:${f(0.24 + i * 0.07)}s">
<circle cx="${BAR_X + 4}" cy="${y - 4}" r="4.5" fill="${esc(l.color)}"/>
<text x="${BAR_X + 16}" y="${y}" font-size="12" font-weight="500">${esc(clipText(l.name, 17))}</text>
<text class="lbl" x="${W - 22}" y="${y}" text-anchor="end" style="font-size:11.5px">${l.pct.toFixed(1)}%</text>
<rect x="${BAR_X + 16}" y="${y + 4.5}" width="${BAR_W - 16}" height="3" rx="1.5" fill="#ffffff" fill-opacity=".07"/>
<rect class="gx" x="${BAR_X + 16}" y="${y + 4.5}" width="${f(Math.min(bw, BAR_W - 16))}" height="3" rx="1.5" fill="${esc(l.color)}" style="animation-delay:${f(0.35 + i * 0.08)}s"/>
</g>\n`;
  });
  if (!langs.length) out += `<text class="lbl" x="180" y="122">No language data yet.</text>`;
  return shell(W, H, out, { id: 'lg' });
}

/* ───────────────────────────── STREAK ───────────────────────────── */

const FLAME =
  'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z';

export function renderStreak(d, streaks, extra) {
  const W = 820;
  const H = 204;
  const { current, longest } = streaks;
  const R = 44;
  const C = 2 * Math.PI * R;
  const ratio = longest.len ? Math.min(current.len / longest.len, 1) : 0;
  const ringLen = Math.max(C * ratio, 0.01);
  const range = (s) => (s.len ? `${fmtDate(s.start)} – ${fmtDate(s.end)}` : 'No active streak');
  const cx = [136, 410, 684];

  const recent = d.days.slice(-60);
  const mx = Math.max(1, ...recent.map((x) => x.count));
  const pts = recent.map((x, i) => [38 + (i * 196) / Math.max(recent.length - 1, 1), 152 - (x.count / mx) * 32]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x, 1)} ${f(y, 1)}`).join(' ');
  const area = pts.length ? `${line} L${f(pts.at(-1)[0], 1)} 154 L${f(pts[0][0], 1)} 154 Z` : '';
  const peakPt = pts.reduce((b, p) => (p[1] < b[1] ? p : b), pts[0] || [136, 152]);

  const alive = current.len > 0;
  const out = `<defs>
<linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ef4444"/><stop offset=".55" stop-color="#f97316"/><stop offset="1" stop-color="#fde047"/></linearGradient>
<linearGradient id="sp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>
<linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00d9ff" stop-opacity=".28"/><stop offset="1" stop-color="#00d9ff" stop-opacity="0"/></linearGradient>
<linearGradient id="vl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#a78bfa" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="bn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
<filter id="sg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect x="273" y="26" width="1.5" height="${H - 52}" fill="url(#vl)"/><rect x="546" y="26" width="1.5" height="${H - 52}" fill="url(#vl)"/>

<g class="rise" text-anchor="middle">
  <text class="cap" x="${cx[0]}" y="40">TOTAL CONTRIBUTIONS</text>
  <text x="${cx[0]}" y="92" font-size="42" font-weight="800" filter="url(#sg)" style="fill:url(#bn)">${num(d.totalContributions)}</text>
  ${pts.length ? `<path d="${area}" fill="url(#sa)"/><path d="${line}" pathLength="1" fill="none" stroke="url(#sp)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" style="--len:1;animation:draw 2s ease .3s both"/><circle class="live" cx="${f(peakPt[0], 1)}" cy="${f(peakPt[1], 1)}" r="3.5" fill="#ff4d9d"/>` : ''}
  <text class="lbl" x="${cx[0]}" y="182">${fmtDate(d.createdAt)} – Present</text>
</g>

<g class="rise" style="animation-delay:.12s" text-anchor="middle">
  <circle cx="${cx[1]}" cy="94" r="${R}" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="7"/>
  <circle cx="${cx[1]}" cy="94" r="${R}" fill="none" stroke="${alive ? '#fb923c' : '#475569'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${f(ringLen)} ${f(C)}" transform="rotate(-90 ${cx[1]} 94)" style="--len:${f(ringLen)};animation:draw 1.4s ease .3s both" filter="url(#sg)"/>
  <g><circle cx="${cx[1]}" cy="94" r="${R + 11}" fill="none" stroke="#fb923c" stroke-opacity="${alive ? 0.45 : 0.15}" stroke-width="1.3" stroke-dasharray="2 8" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" from="0 ${cx[1]} 94" to="360 ${cx[1]} 94" dur="20s" repeatCount="indefinite"/></g>
  <g transform="translate(${cx[1] - 14} 58) scale(1.17)"><path class="flame" d="${FLAME}" fill="${alive ? 'url(#fl)' : '#475569'}"/></g>
  ${alive ? `<circle class="ember1" cx="${cx[1] - 6}" cy="56" r="1.8" fill="#fde047"/><circle class="ember2" cx="${cx[1] + 5}" cy="56" r="1.5" fill="#fb923c"/>` : ''}
  <text x="${cx[1]}" y="114" font-size="30" font-weight="800" style="fill:#fff">${num(current.len)}</text>
  <text class="cap" x="${cx[1]}" y="166">CURRENT STREAK</text>
  <text class="lbl" x="${cx[1]}" y="184">${range(current)}</text>
</g>

<g class="rise" style="animation-delay:.24s" text-anchor="middle">
  <text class="cap" x="${cx[2]}" y="40">LONGEST STREAK</text>
  <text x="${cx[2]}" y="92" font-size="42" font-weight="800" filter="url(#sg)" style="fill:url(#bn)">${num(longest.len)}<tspan font-size="16" dx="6" style="fill:#8b98b5">days</tspan></text>
  <text x="${cx[2]}" y="128" font-size="13" style="fill:#c9d4ff">Best day: <tspan font-weight="700" style="fill:#ff7ad9">${num(extra.best.count)}</tspan> contributions</text>
  <text class="lbl" x="${cx[2]}" y="148">${extra.best.date ? fmtDate(extra.best.date) : '—'}</text>
  <text class="lbl" x="${cx[2]}" y="182">${range(longest)}</text>
</g>`;
  const css = `@keyframes flick{0%,100%{transform:scale(1) rotate(-1deg)}25%{transform:scale(1.07,.95) rotate(2deg)}50%{transform:scale(.96,1.06) rotate(-1deg)}75%{transform:scale(1.04,.97) rotate(-2deg)}}
@keyframes ember{0%{transform:translateY(0);opacity:0}25%{opacity:.95}100%{transform:translateY(-24px);opacity:0}}
.flame{transform-box:fill-box;transform-origin:50% 100%;animation:flick 1.3s ease-in-out infinite}
.ember1{animation:ember 2s ease-out infinite}
.ember2{animation:ember 2.4s ease-out .9s infinite}`;
  return shell(W, H, out, { id: 'sk', css });
}

/* ───────────────────────────── TROPHIES / ACHIEVEMENTS ───────────────────────────── */

function trophyRank(val, thresholds) {
  const ranks = [
    ['SSS', '#fde047', 5],
    ['SS', '#fbbf24', 4],
    ['S', '#00d9ff', 3],
    ['AA', '#a78bfa', 2],
    ['A', '#34d399', 1],
    ['B', '#38bdf8', 0],
  ];
  for (let i = 0; i < thresholds.length; i++) {
    if (val >= thresholds[i]) {
      const prev = thresholds[i];
      const next = i > 0 ? thresholds[i - 1] : prev * 1.5;
      const pct = i === 0 ? 100 : Math.min(100, Math.max(15, ((val - prev) / Math.max(1, next - prev)) * 100));
      return { rank: ranks[i][0], color: ranks[i][1], stars: ranks[i][2], pct };
    }
  }
  const next = thresholds.at(-1) || 1;
  return { rank: 'C', color: '#94a3b8', stars: 0, pct: Math.max(12, Math.min(95, (val / next) * 100)) };
}

const TROPHY_ICONS = {
  cup: '<path d="M4.5 2.5h7v4a3.5 3.5 0 0 1-7 0zM4.5 3.5H2.5a1 1 0 0 0-1 1v1a2.5 2.5 0 0 0 3 2.4M11.5 3.5h2a1 1 0 0 1 1 1v1a2.5 2.5 0 0 1-3 2.4M8 10v3.5M5 13.5h6"/>',
  bolt: '<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z"/>',
  flame: '<path d="M8.5 14A5.5 5.5 0 0 1 3 8.5c0-2.5 1.8-4.5 3.5-6-.2 1.8.8 3 2 3.5C8.2 4 9.5 2 11 1.5c1 2 2.5 4 2.5 7A5.5 5.5 0 0 1 8.5 14z"/>',
  layers: '<path d="M8 2L2 5l6 3 6-3zM2 8l6 3 6-3M2 11l6 3 6-3"/>',
  code: '<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3L7 13"/>',
  star: '<path d="M8 1.5l2 4.1 4.5.7-3.3 3.2.8 4.5L8 11.8 4 14l.8-4.5L1.5 6.3 6 5.6z"/>',
};

export function renderTrophies(d, stars, streaks, uniqueLangCount) {
  const W = 820;
  const H = 216;
  const items = [
    { title: 'Commits', val: d.commits, label: `${num(d.commits)}`, icon: 'bolt', th: [2000, 1000, 500, 200, 75, 20] },
    { title: 'Contributions', val: d.totalContributions, label: `${num(d.totalContributions)}`, icon: 'cup', th: [3000, 1500, 750, 300, 100, 30] },
    { title: 'Max Streak', val: streaks.longest.len, label: `${num(streaks.longest.len)} days`, icon: 'flame', th: [180, 90, 45, 21, 10, 3] },
    { title: 'Repositories', val: d.repos.length, label: `${num(d.repos.length)} repos`, icon: 'layers', th: [60, 40, 25, 15, 8, 3] },
    { title: 'Polyglot', val: uniqueLangCount, label: `${uniqueLangCount} langs`, icon: 'code', th: [15, 12, 9, 6, 4, 2] },
    { title: 'Community', val: stars + d.followers + d.prs + d.issues, label: `${num(stars + d.followers + d.prs)} pts`, icon: 'star', th: [250, 120, 60, 25, 10, 3] },
  ];

  let out = `<defs><linearGradient id="trsh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<text class="ttl" x="24" y="36">Achievements &amp; Trophies</text>
<rect x="24" y="45" width="42" height="3" rx="1.5" fill="#fbbf24"/>\n`;

  items.forEach((item, i) => {
    const t = trophyRank(item.val, item.th);
    const x = 22 + i * 130;
    const y = 62;
    const cw = 122;
    const ch = 134;
    out += `<g class="pop" style="animation-delay:${f(i * 0.08)}s">
<clipPath id="trc${i}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="12"/></clipPath>
<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="12" fill="${t.color}" fill-opacity=".07" stroke="${t.color}" stroke-opacity=".35"/>
<g clip-path="url(#trc${i})"><rect x="${x - 60}" y="${y}" width="38" height="${ch}" fill="url(#trsh)" style="animation:trSweep ${f(4.5 + i * 0.4)}s ease-in-out ${f(i * 0.35)}s infinite" transform="skewX(-18)"/></g>
<rect x="${x + cw - 42}" y="${y + 8}" width="34" height="18" rx="9" fill="${t.color}" fill-opacity=".2" stroke="${t.color}" stroke-opacity=".5"/>
<text class="mono" x="${x + cw - 25}" y="${y + 20.5}" text-anchor="middle" font-size="10.5" font-weight="800" style="fill:${t.color}">${t.rank}</text>
<circle cx="${x + cw / 2}" cy="${y + 52}" r="22" fill="${t.color}" fill-opacity=".12" stroke="${t.color}" stroke-opacity=".45"/>
<g transform="translate(${x + cw / 2 - 12} ${y + 40}) scale(1.5)" fill="none" stroke="${t.color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${TROPHY_ICONS[item.icon]}</g>
<text x="${x + cw / 2}" y="${y + 92}" text-anchor="middle" font-size="12" font-weight="700">${esc(item.title)}</text>
<text class="lbl" x="${x + cw / 2}" y="${y + 109}" text-anchor="middle" style="font-size:11px;fill:${t.color}">${esc(item.label)}</text>
<rect x="${x + 14}" y="${y + 119}" width="${cw - 28}" height="3.5" rx="1.75" fill="#ffffff" fill-opacity=".08"/>
<rect class="gx" x="${x + 14}" y="${y + 119}" width="${f(((cw - 28) * t.pct) / 100)}" height="3.5" rx="1.75" fill="${t.color}" style="animation-delay:${f(0.25 + i * 0.08)}s"/>
</g>\n`;
  });

  const css = `@keyframes trSweep{0%{transform:translateX(-40px) skewX(-18deg)}45%,100%{transform:translateX(210px) skewX(-18deg)}}`;
  return shell(W, H, out, { id: 'tr', css });
}

/* ───────────────────────────── CONTRIBUTION ACTIVITY PULSE ───────────────────────────── */

export function renderActivity(calendar) {
  const W = 820;
  const H = 232;
  const weeks = calendar.weeks.slice(-26);
  const weeklyTotals = weeks.map((w) => ({
    label: w.contributionDays[0]?.date?.slice(5, 10) ?? '',
    total: w.contributionDays.reduce((s, d) => s + d.contributionCount, 0),
  }));

  const GX = 32;
  const GY = 72;
  const GW = 500;
  const GH = 114;
  const maxW = Math.max(1, ...weeklyTotals.map((w) => w.total));

  const pts = weeklyTotals.map((w, i) => [
    GX + (i * GW) / Math.max(weeklyTotals.length - 1, 1),
    GY + GH - (w.total / maxW) * (GH - 10),
  ]);

  let curve = '';
  if (pts.length > 1) {
    curve = `M${f(pts[0][0], 1)} ${f(pts[0][1], 1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const mx = (x0 + x1) / 2;
      curve += ` C${f(mx, 1)} ${f(y0, 1)}, ${f(mx, 1)} ${f(y1, 1)}, ${f(x1, 1)} ${f(y1, 1)}`;
    }
  } else if (pts.length === 1) {
    curve = `M${f(GX, 1)} ${f(pts[0][1], 1)} L${f(GX + GW, 1)} ${f(pts[0][1], 1)}`;
  } else {
    curve = `M${GX} ${GY + GH} L${GX + GW} ${GY + GH}`;
  }
  const area = `${curve} L${f(GX + GW, 1)} ${GY + GH} L${f(GX, 1)} ${GY + GH} Z`;

  // Weekly rhythm (Sun..Sat) across full year
  const days = calendar.weeks.flatMap((w) => w.contributionDays);
  const wd = Array(7).fill(0);
  days.forEach((d) => (wd[d.weekday] += d.contributionCount));
  const wdMax = Math.max(1, ...wd);
  const wdNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const peakIdx = wd.indexOf(Math.max(...wd));

  let bars = '';
  const BX = 576;
  const BY = 82;
  const BH = 96;
  wd.forEach((v, i) => {
    const bh = Math.max(6, (v / wdMax) * BH);
    const x = BX + i * 31;
    const y = BY + BH - bh;
    const isPeak = i === peakIdx && v > 0;
    const col = isPeak ? '#ff4d9d' : '#00d9ff';
    bars += `<g class="rise" style="animation-delay:${f(0.15 + i * 0.06)}s">
<rect x="${x}" y="${BY}" width="18" height="${BH}" rx="5" fill="#ffffff" fill-opacity=".05"/>
<rect class="barY" x="${x}" y="${f(y, 1)}" width="18" height="${f(bh, 1)}" rx="5" fill="${col}" fill-opacity="${isPeak ? '.88' : '.55'}" style="animation-delay:${f(0.2 + i * 0.06)}s"/>
<text class="mono" x="${x + 9}" y="${BY + BH + 16}" text-anchor="middle" font-size="11" font-weight="${isPeak ? '700' : '500'}" style="fill:${isPeak ? '#ff7ad9' : '#8b98b5'}">${wdNames[i]}</text>
</g>\n`;
  });

  let dots = '';
  pts.forEach(([x, y], i) => {
    const val = weeklyTotals[i].total;
    if (val > 0 && (val === maxW || i % 4 === 0)) {
      dots += `<circle cx="${f(x, 1)}" cy="${f(y, 1)}" r="${val === maxW ? 4 : 2.6}" fill="${val === maxW ? '#ff4d9d' : '#00d9ff'}" stroke="#090e1d" stroke-width="1.2"/>`;
    }
  });

  const gridLines = [0.25, 0.5, 0.75, 1]
    .map((k) => `<line x1="${GX}" y1="${f(GY + GH * (1 - k), 1)}" x2="${GX + GW}" y2="${f(GY + GH * (1 - k), 1)}" stroke="#ffffff" stroke-opacity=".06" stroke-dasharray="3 5"/>`)
    .join('');

  const last6Total = weeklyTotals.reduce((s, w) => s + w.total, 0);

  const css = `@keyframes barUp{from{transform:scaleY(0)}to{transform:none}}.barY{transform-box:fill-box;transform-origin:50% 100%;animation:barUp .9s cubic-bezier(.2,.8,.2,1) both}`;
  const body = `<defs>
<linearGradient id="acg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>
<linearGradient id="aca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00d9ff" stop-opacity=".30"/><stop offset=".7" stop-color="#a78bfa" stop-opacity=".08"/><stop offset="1" stop-color="#00d9ff" stop-opacity="0"/></linearGradient>
<path id="acp" d="${curve}"/>
<filter id="acgl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<text class="ttl" x="24" y="36">Contribution Activity Pulse</text>
<text class="lbl" x="24" y="54">Last 26 weeks · ${num(last6Total)} contributions</text>
<text class="cap" x="${BX}" y="38" style="fill:#a78bfa">WEEKLY RHYTHM</text>
<text class="lbl" x="${BX}" y="54">Contributions by day</text>
<line x1="554" y1="26" x2="554" y2="${H - 24}" stroke="#ffffff" stroke-opacity=".08"/>
${gridLines}
<line x1="${GX}" y1="${GY + GH}" x2="${GX + GW}" y2="${GY + GH}" stroke="#ffffff" stroke-opacity=".14"/>
<path d="${area}" fill="url(#aca)"/>
<path d="${curve}" pathLength="1" fill="none" stroke="url(#acg)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1" style="--len:1;animation:draw 1.8s ease .15s both"/>
${dots}
<circle r="5" fill="#fff" filter="url(#acgl)"><animateMotion dur="7s" repeatCount="indefinite"><mpath href="#acp"/></animateMotion></circle>
${weeklyTotals.length >= 2 ? `<text class="mono" x="${GX}" y="${GY + GH + 18}" font-size="10" style="fill:#64748b">${esc(weeklyTotals[0].label)}</text><text class="mono" x="${GX + GW / 2}" y="${GY + GH + 18}" text-anchor="middle" font-size="10" style="fill:#64748b">${esc(weeklyTotals[Math.floor(weeklyTotals.length / 2)].label)}</text><text class="mono" x="${GX + GW}" y="${GY + GH + 18}" text-anchor="end" font-size="10" style="fill:#64748b">${esc(weeklyTotals.at(-1).label)}</text>` : ''}
${bars}
`;
  return shell(W, H, body, { id: 'ac', css });
}

/* ───────────────────────────── CALENDAR STATS ───────────────────────────── */

export function calendarStats(calendar) {
  const days = calendar.weeks.flatMap((w) => w.contributionDays);
  const total = days.reduce((s, d) => s + d.contributionCount, 0);
  const best = days.reduce((b, d) => (d.contributionCount > b.count ? { count: d.contributionCount, date: d.date } : b), {
    count: 0,
    date: null,
  });
  const active = days.filter((d) => d.contributionCount > 0).length;
  const weekday = Array(7).fill(0);
  days.forEach((d) => (weekday[d.weekday] += d.contributionCount));
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const topDay = weekday.indexOf(Math.max(...weekday));
  return {
    total,
    best,
    avg: days.length ? total / days.length : 0,
    active,
    activePct: days.length ? (active / days.length) * 100 : 0,
    busiestWeekday: total ? names[topDay] : '—',
  };
}

/* ───────────────────────────── 3D CONTRIBUTION CITY ───────────────────────────── */

export function renderCity(calendar, cs) {
  const W = 820;
  const U = [13, 3.8];
  const V = [-5.8, 7.2];
  const MAXH = 64;
  const nW = calendar.weeks.length;
  const ox = 34 + 7 * Math.abs(V[0]);
  const oy = MAXH + 76;
  const H = Math.ceil(oy + nW * U[1] + 7 * V[1] + 40);

  const cells = [];
  calendar.weeks.forEach((w, wi) =>
    w.contributionDays.forEach((d) => cells.push({ wi, di: d.weekday, count: d.contributionCount, lvl: LEVELS[d.contributionLevel] ?? 0, date: d.date })),
  );
  const max = Math.max(1, ...cells.map((c) => c.count));
  cells.sort((a, b) => a.wi + a.di - (b.wi + b.di) || a.wi - b.wi);

  const K = 0.84;
  const O = (1 - K) / 2;
  const pt = (x, y) => `${f(x, 1)} ${f(y, 1)}`;
  const tone = LEVEL_COLORS.map((c) => ({ top: c, left: shade(c, 0.72), right: shade(c, 0.5) }));

  // Subtle isometric floor platform
  const p0 = [ox, oy];
  const p1 = [ox + nW * U[0], oy + nW * U[1]];
  const p2 = [p1[0] + 7 * V[0], p1[1] + 7 * V[1]];
  const p3 = [ox + 7 * V[0], oy + 7 * V[1]];
  let out = `<path d="M${pt(...p0)}L${pt(...p1)}L${pt(...p2)}L${pt(...p3)}Z" fill="#0d152e" fill-opacity=".65" stroke="#38bdf8" stroke-opacity=".2"/>`;

  let beacon = '';
  for (const c of cells) {
    const bx = ox + c.wi * U[0] + c.di * V[0] + O * (U[0] + V[0]);
    const by = oy + c.wi * U[1] + c.di * V[1] + O * (U[1] + V[1]);
    const u = [U[0] * K, U[1] * K];
    const v = [V[0] * K, V[1] * K];
    const h = c.count === 0 ? 1.4 : 5 + (c.count / max) * (MAXH - 5);
    const t = tone[c.lvl];
    const P = [bx, by - h];
    const Pu = [P[0] + u[0], P[1] + u[1]];
    const Pv = [P[0] + v[0], P[1] + v[1]];
    const Puv = [Pu[0] + v[0], Pu[1] + v[1]];
    const top = `M${pt(...P)}L${pt(...Pu)}L${pt(...Puv)}L${pt(...Pv)}Z`;
    if (c.count === 0) {
      out += `<path d="${top}" fill="${t.top}" opacity=".7"/>`;
      continue;
    }
    const left = `M${pt(...Pv)}L${pt(...Puv)}L${pt(Puv[0], Puv[1] + h)}L${pt(Pv[0], Pv[1] + h)}Z`;
    const right = `M${pt(...Pu)}L${pt(...Puv)}L${pt(Puv[0], Puv[1] + h)}L${pt(Pu[0], Pu[1] + h)}Z`;
    const delay = f(c.wi * 0.026 + c.di * 0.02, 3);
    const lift = f(3.2 + c.wi * 0.07 + c.di * 0.04, 2);
    out += `<g class="cb" style="animation-delay:${delay}s"><g class="cl" style="animation-delay:${lift}s"><title>${esc(`${c.count} contribution${c.count === 1 ? '' : 's'} on ${fmtDate(c.date)}`)}</title><path d="${left}" fill="${t.left}"/><path d="${right}" fill="${t.right}"/><path d="${top}" fill="${t.top}"/></g></g>`;
    if (c.date === cs.best.date && c.count > 0) {
      const mx = f((P[0] + Puv[0]) / 2, 1);
      const my = f((P[1] + Puv[1]) / 2, 1);
      beacon = `<circle class="bc" cx="${mx}" cy="${my}" r="4" fill="none" stroke="#ff7ad9" stroke-width="2"/><circle class="bc" style="animation-delay:1.1s" cx="${mx}" cy="${my}" r="4" fill="none" stroke="#00d9ff" stroke-width="1.6"/><circle cx="${mx}" cy="${my}" r="2.8" fill="#fff"/>`;
    }
  }

  // Ambient floating particles over the city
  const r = rng(101);
  let particles = '';
  for (let i = 0; i < 16; i++) {
    const px = 90 + r() * 640;
    const py = 120 + r() * 140;
    const dur = 4 + r() * 4;
    particles += `<circle cx="${f(px, 0)}" cy="${f(py, 0)}" r="${f(1.2 + r() * 1.4)}" fill="${i % 2 ? '#00d9ff' : '#ff4d9d'}" style="animation:skyRise ${f(dur)}s ease-in-out ${f(-r() * dur)}s infinite"/>`;
  }

  const chips = [
    ['Best day', `${num(cs.best.count)} contributions`, '#ff4d9d'],
    ['Daily average', `${cs.avg.toFixed(1)} / day`, '#00d9ff'],
    ['Active days', `${cs.active} (${cs.activePct.toFixed(0)}%)`, '#34d399'],
    ['Busiest weekday', cs.busiestWeekday, '#fbbf24'],
  ];
  let side = `<text class="ttl" x="28" y="40" style="font-size:20px">Contribution City</text>
<text class="lbl" x="28" y="60">${num(calendar.totalContributions)} contributions in the last 12 months</text>\n`;
  chips.forEach(([label, value, c], i) => {
    const x = 500 + (i % 2) * 160;
    const y = 26 + Math.floor(i / 2) * 62;
    side += `<g class="pop" style="animation-delay:${f(0.4 + i * 0.12)}s"><rect x="${x}" y="${y}" width="150" height="52" rx="12" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-opacity=".35"/><text class="cap" x="${x + 14}" y="${y + 21}" style="fill:${c}">${label.toUpperCase()}</text><text x="${x + 14}" y="${y + 41}" font-size="14" font-weight="700">${esc(value)}</text></g>\n`;
  });
  const lx = 28;
  const ly = H - 26;
  let legend = `<text class="lbl" x="${lx}" y="${ly + 9}">Less</text>`;
  tone.forEach((t, i) => (legend += `<rect x="${lx + 32 + i * 16}" y="${ly}" width="12" height="12" rx="3" fill="${t.top}"/>`));
  legend += `<text class="lbl" x="${lx + 32 + 5 * 16 + 4}" y="${ly + 9}">More</text>`;

  const css = `
@keyframes grow{from{transform:scaleY(0);opacity:0}to{transform:none;opacity:1}}
@keyframes lift{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5px)}}
@keyframes ring{0%{transform:scale(1);opacity:.9}100%{transform:scale(4.4);opacity:0}}
@keyframes skyRise{0%{transform:translateY(0);opacity:0}30%{opacity:.75}100%{transform:translateY(-44px);opacity:0}}
.cb{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.2,.8,.2,1) both}
.cl{animation:lift 5s ease-in-out infinite}
.bc{transform-box:fill-box;transform-origin:center;animation:ring 2.2s ease-out infinite}`;
  return shell(W, H, `${side}${particles}${out}${beacon}${legend}`, { id: 'ct', css });
}

/* ───────────────────────────── CONTRIBUTION SNAKE ───────────────────────────── */

export function renderSnake(calendar) {
  const W = 820;
  const CELL = 12;
  const STEP = 14;
  const LEFT = 36;
  const TOP = 70;
  const weeks = calendar.weeks;
  const H = TOP + 7 * STEP + 44;
  const DT = 0.07;

  const order = [];
  const rects = [];
  weeks.forEach((w, wi) => {
    const days = [...w.contributionDays].sort((a, b) => a.weekday - b.weekday);
    (wi % 2 ? [...days].reverse() : days).forEach((d) => order.push({ wi, d }));
  });
  const N = order.length || 1;
  const T = f(Math.max(1, N - 1) * DT, 2);
  const cx = (wi) => LEFT + wi * STEP + CELL / 2;
  const cy = (di) => TOP + di * STEP + CELL / 2;

  order.forEach(({ wi, d }, k) => {
    const lvl = LEVELS[d.contributionLevel] ?? 0;
    rects.push(
      `<rect class="sc" x="${LEFT + wi * STEP}" y="${TOP + d.weekday * STEP}" width="${CELL}" height="${CELL}" rx="3" fill="${LEVEL_COLORS[lvl]}" style="animation-duration:${T}s;animation-delay:${f(k * DT, 2)}s"/>`,
    );
  });
  const pathD = order.map(({ wi, d }, k) => `${k ? 'L' : 'M'}${cx(wi)} ${cy(d.weekday)}`).join('');

  const SEG = 10;
  let snake = '';
  for (let j = SEG - 1; j >= 0; j--) {
    const t = j / (SEG - 1);
    const size = j === 0 ? 13.5 : 11.5 - t * 3.5;
    const color =
      j === 0
        ? '#00f0ff'
        : `rgb(${Math.round(0 + 185 * t)},${Math.round(217 - 160 * t)},${Math.round(255 - 85 * t)})`;
    snake += `<rect x="${f(-size / 2)}" y="${f(-size / 2)}" width="${f(size)}" height="${f(size)}" rx="${j === 0 ? 4.5 : 3}" fill="${color}" opacity="${f(1 - t * 0.52)}"${j === 0 ? ' filter="url(#hg2)"' : ''}><animateMotion dur="${T}s" begin="${f(-j * 1.15 * DT, 3)}s" repeatCount="indefinite"><mpath href="#sp"/></animateMotion></rect>`;
  }
  // Dual glowing eyes on snake head
  snake += `<g><circle cx="-2.4" cy="-1.4" r="1.4" fill="#04101f"/><circle cx="2.4" cy="-1.4" r="1.4" fill="#04101f"/><animateMotion dur="${T}s" begin="0s" repeatCount="indefinite"><mpath href="#sp"/></animateMotion></g>`;

  let months = '';
  let lastM = -1;
  let lastI = -10;
  weeks.forEach((w, wi) => {
    const first = w.contributionDays[0];
    if (!first) return;
    const dt = new Date(`${first.date}T00:00:00Z`);
    const m = dt.getUTCMonth();
    if (m !== lastM && wi - lastI >= 3) {
      months += `<text class="lbl" x="${LEFT + wi * STEP}" y="${TOP - 10}" style="font-size:10px">${dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</text>`;
      lastI = wi;
    }
    lastM = m;
  });

  const body = `<defs><path id="sp" d="${pathD}"/><filter id="hg2" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<text class="ttl" x="26" y="36" style="font-size:18px">Contribution Snake</text>
<circle class="live" cx="${W - 266}" cy="31" r="3.5" fill="#00f0ff"/>
<text class="lbl" x="${W - 26}" y="36" text-anchor="end">eating ${num(calendar.totalContributions)} contributions, one day at a time</text>
${months}
${rects.join('\n')}
${snake}`;
  const css = `
@keyframes eat{0%{opacity:1;transform:scale(1)}1.5%{opacity:.22;transform:scale(.4)}96%{opacity:.22;transform:scale(.4)}100%{opacity:1;transform:scale(1)}}
.sc{transform-box:fill-box;transform-origin:center;animation-name:eat;animation-timing-function:linear;animation-iteration-count:infinite}`;
  return shell(W, H, body, { id: 'sn', css });
}

/* ───────────────────────────── FEATURED PROJECTS BENTO ───────────────────────────── */

export function renderProjects(repos) {
  const W = 820;
  const shown = repos.slice(0, 6);
  const rows = Math.max(1, Math.ceil(shown.length / 2));
  const H = 76 + rows * 94;

  let out = `<text class="ttl" x="24" y="36">Featured &amp; Recent Repositories</text>
<rect x="24" y="45" width="42" height="3" rx="1.5" fill="#34d399"/>\n`;

  if (!shown.length) {
    out += `<text class="lbl" x="24" y="100">No public repositories available yet.</text>`;
    return shell(W, H, out, { id: 'pj' });
  }

  shown.forEach((r, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 24 + col * 392;
    const y = 62 + row * 94;
    const cw = 380;
    const ch = 82;
    const langColor = r.primaryLanguage?.color || PALETTE[i % PALETTE.length];
    const langName = r.primaryLanguage?.name || 'Code';
    const desc = r.description?.trim()
      ? clipText(r.description.replace(/\s+/g, ' '), 54)
      : `Open-source ${langName} repository · pushed ${r.pushedAt.slice(0, 10)}`;

    out += `<g class="rise" style="animation-delay:${f(0.08 + i * 0.1)}s">
<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="12" fill="${langColor}" fill-opacity=".06" stroke="${langColor}" stroke-opacity=".32"/>
<g transform="translate(${x + 14} ${y + 14})" fill="none" stroke="${langColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS.repo}</g>
<text x="${x + 36}" y="${y + 27}" font-size="14" font-weight="700">${esc(clipText(r.name, 26))}</text>
${r.isPinned ? `<rect x="${x + cw - 72}" y="${y + 13}" width="58" height="18" rx="9" fill="#00d9ff" fill-opacity=".16" stroke="#00d9ff" stroke-opacity=".4"/><text class="mono" x="${x + cw - 43}" y="${y + 25.5}" text-anchor="middle" font-size="9.5" font-weight="700" style="fill:#00d9ff">PINNED</text>` : ''}
<text class="lbl" x="${x + 14}" y="${y + 47}" style="font-size:11.5px">${esc(desc)}</text>
<circle cx="${x + 19}" cy="${y + 66}" r="4.2" fill="${esc(langColor)}"/>
<text class="lbl" x="${x + 29}" y="${y + 70}" style="font-size:11px;fill:#cbd5e1">${esc(langName)}</text>
<text class="lbl" x="${x + 160}" y="${y + 70}" style="font-size:11px">★ ${num(r.stargazerCount)}</text>
<text class="lbl" x="${x + 215}" y="${y + 70}" style="font-size:11px">⑂ ${num(r.forkCount)}</text>
<text class="mono" x="${x + cw - 14}" y="${y + 70}" text-anchor="end" font-size="10.5" style="fill:#64748b">${esc(r.pushedAt.slice(0, 10))}</text>
</g>\n`;
  });

  return shell(W, H, out, { id: 'pj' });
}

/* ───────────────────────────── ANIMATED DEV QUOTE TERMINAL ───────────────────────────── */

const QUOTES = [
  ['“Simplicity is prerequisite for reliability.”', 'Edsger W. Dijkstra'],
  ['“First, solve the problem. Then, write the code.”', 'John Johnson'],
  ['“Programs must be written for people to read, and only incidentally for machines.”', 'Harold Abelson'],
  ['“Make it work, make it right, make it fast.”', 'Kent Beck'],
];

export function renderQuote() {
  const W = 820;
  const H = 110;
  const DUR = 24;
  let css = '';
  let items = '';
  QUOTES.forEach(([q, a], i) => {
    const s = (i * 25).toFixed(1);
    const e = ((i + 1) * 25).toFixed(1);
    const sIn = (i * 25 + 3).toFixed(1);
    const eOut = ((i + 1) * 25 - 3).toFixed(1);
    const kf =
      i === 0
        ? `0%,${eOut}%{opacity:1;transform:translateY(0)}${e}%,97%{opacity:0;transform:translateY(-6px)}100%{opacity:1;transform:translateY(0)}`
        : `0%,${s}%{opacity:0;transform:translateY(6px)}${sIn}%,${eOut}%{opacity:1;transform:translateY(0)}${e}%,100%{opacity:0;transform:translateY(-6px)}`;
    css += `@keyframes qf${i}{${kf}}.qt${i}{animation:qf${i} ${DUR}s ease-in-out infinite}`;
    items += `<g class="qt${i}">
<text x="${W / 2}" y="52" text-anchor="middle" font-size="15.5" font-weight="600" style="fill:#e6edf3">${esc(q)}</text>
<text class="mono" x="${W / 2}" y="78" text-anchor="middle" font-size="12" style="fill:#00d9ff">— ${esc(a)}</text>
</g>\n`;
  });

  css += `@keyframes qprog{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}.qp{transform-box:fill-box;transform-origin:left center;animation:qprog ${DUR / QUOTES.length}s linear infinite}`;
  const body = `
<text class="cap" x="26" y="27" style="fill:#a78bfa">ENGINEERING PHILOSOPHY</text>
<circle class="live" cx="${W - 28}" cy="23" r="3.5" fill="#00d9ff"/>
${items}
<rect x="26" y="${H - 12}" width="${W - 52}" height="2.5" rx="1.25" fill="#ffffff" fill-opacity=".08"/>
<rect class="qp" x="26" y="${H - 12}" width="${W - 52}" height="2.5" rx="1.25" fill="url(#qtg)"/>
<defs><linearGradient id="qtg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00d9ff"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient></defs>
`;
  return shell(W, H, body, { id: 'qt', css });
}


/* ───────────────────────────── SECTION TITLE ICONS ───────────────────────────── */

export const TITLE_ICONS = {
  about: {
    c1: '#00d9ff',
    c2: '#a78bfa',
    d: '<circle cx="14" cy="10.5" r="3" fill="none" stroke="#00d9ff" stroke-width="1.7"/><path d="M8.5 19.8c.8-2.8 3-4.3 5.5-4.3s4.7 1.5 5.5 4.3" fill="none" stroke="#a78bfa" stroke-width="1.7" stroke-linecap="round"/><circle cx="20.5" cy="8.5" r="1.5" fill="#34d399"/>',
  },
  stack: {
    c1: '#a78bfa',
    c2: '#00d9ff',
    d: '<path d="M14 6.8l7.2 3.4L14 13.6 6.8 10.2z" fill="none" stroke="#00d9ff" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.8 14.2L14 17.6l7.2-3.4M6.8 18.2L14 21.6l7.2-3.4" fill="none" stroke="#a78bfa" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  stats: {
    c1: '#00d9ff',
    c2: '#34d399',
    d: '<rect x="7.5" y="14.5" width="3" height="6.2" rx="1" fill="#a78bfa"/><rect x="12.5" y="10.5" width="3" height="10.2" rx="1" fill="#00d9ff"/><rect x="17.5" y="7.5" width="3" height="13.2" rx="1" fill="#34d399"/>',
  },
  trophies: {
    c1: '#fbbf24',
    c2: '#ff4d9d',
    d: '<path d="M10 8h8v4.5a4 4 0 0 1-8 0zM10 9.2H7.6a1 1 0 0 0-1 1v1a2.6 2.6 0 0 0 3.4 2.5M18 9.2h2.4a1 1 0 0 1 1 1v1a2.6 2.6 0 0 1-3.4 2.5M14 16.5V20M10.8 20.5h6.4" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  activity: {
    c1: '#ff4d9d',
    c2: '#00d9ff',
    d: '<path d="M6.2 15h3.2l2.1-5.8 3.2 9.4 2.4-6.2 1.6 2.6h3.1" fill="none" stroke="#ff4d9d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  city: {
    c1: '#38bdf8',
    c2: '#a78bfa',
    d: '<rect x="7" y="13" width="4" height="8" rx=".8" fill="#00d9ff" fill-opacity=".85"/><rect x="12" y="7.5" width="4.4" height="13.5" rx=".8" fill="#a78bfa" fill-opacity=".9"/><rect x="17.4" y="10.5" width="3.8" height="10.5" rx=".8" fill="#ff4d9d" fill-opacity=".85"/>',
  },
  snake: {
    c1: '#34d399',
    c2: '#00d9ff',
    d: '<path d="M8.5 18.5c0-3 2.5-3.2 4.8-3.2 2.4 0 3.6-1.4 3.6-3.4 0-1.9-1.3-3.2-3.2-3.2-1.8 0-2.8.9-2.8 2.1" fill="none" stroke="#34d399" stroke-width="2.4" stroke-linecap="round"/><circle cx="18.6" cy="18.4" r="2.6" fill="#00d9ff"/><circle cx="19.3" cy="17.9" r=".8" fill="#090e1d"/>',
  },
  projects: {
    c1: '#34d399',
    c2: '#00d9ff',
    d: '<path d="M14.2 6.8c3.6 0 6 1.5 6.8 3.8-1 2.8-2.8 4.8-5.6 5.8l-2.4-2.4c1-2.8 1.2-4.6 1.2-7.2z" fill="none" stroke="#00d9ff" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 11.8l-3.2.8.8 3.2M13 14l-.8 3.2 3.2-.8M7.5 19.5l2.2-2.2" fill="none" stroke="#34d399" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="10.8" r="1.2" fill="#ff4d9d"/>',
  },
  recent: {
    c1: '#fbbf24',
    c2: '#00d9ff',
    d: '<path d="M15.2 6.5L9.2 15h4.4l-1 6.5 6.2-8.5h-4.4z" fill="none" stroke="#fbbf24" stroke-width="1.7" stroke-linejoin="round"/>',
  },
};

export function renderTitleIcon(kind) {
  const s = TITLE_ICONS[kind] || TITLE_ICONS.about;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" role="img">
<defs>
<linearGradient id="tib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.c1}"/><stop offset="1" stop-color="${s.c2}"/><animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="7s" repeatCount="indefinite"/></linearGradient>
<radialGradient id="tig" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${s.c1}" stop-opacity=".28"/><stop offset="1" stop-color="#090e1d" stop-opacity="0"/></radialGradient>
</defs>
<rect x="1" y="1" width="26" height="26" rx="8" fill="#0b1124"/>
<rect x="1" y="1" width="26" height="26" rx="8" fill="url(#tig)"/>
${s.d}
<rect x="1" y="1" width="26" height="26" rx="8" fill="none" stroke="url(#tib)" stroke-width="1.4"/>
</svg>
`;
}
