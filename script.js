/* ── Cilësimet ── */
const DASMA = new Date('2027-04-03T18:30:00+02:00');

const $ = s => document.querySelector(s);
const body = document.body, zarfi = $('#zarfi'), ftesa = $('#ftesa');
const qete = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.documentElement.classList.add('js');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ── Muzika: niset me prekjen e vulës ── */
const kenga = $('#kenga'), zeri = $('#zeri');
const shenoZerin = () => zeri.setAttribute('aria-pressed', !kenga.paused);
kenga.addEventListener('play', shenoZerin);
kenga.addEventListener('pause', shenoZerin);
zeri.onclick = () => kenga.paused ? kenga.play().catch(() => {}) : kenga.pause();
function nisMuziken() {
  kenga.volume = .75;
  const p = kenga.play();
  if (p) p.then(() => zeri.hidden = false).catch(() => {
    if (!kenga.error && kenga.networkState !== 3) { zeri.hidden = false; shenoZerin(); }
  });
}
let ndalurVete = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { ndalurVete = !kenga.paused; kenga.pause(); }
  else if (ndalurVete) kenga.play().catch(() => {});
});

/* ── Zarfi: letër 3D që përkulet (WebGL) ── */
const IW = 1227, IH = 2160;               // përmasat e figurës së zarfit
const VULA = [366, 816, 876, 1374];       // ku rri vula mbi të
const SC0 = 1010;                         // pika ku vula është ngjitur te kapaku

// vijë kufizuese (a·x + b·y + c > 0 është brenda, aty ku ndodhet pika px,py)
const vija = (x0, y0, x1, y1, px, py) => {
  let a = y1 - y0, b = x0 - x1; const n = Math.hypot(a, b); a /= n; b /= n;
  const c = -(a * x0 + b * y0);
  return a * px + b * py + c < 0 ? [-a, -b, -c] : [a, b, c];
};
const TL = [0, 576, 620, 1211], TR = [620, 1211, 1227, 588], BL = [0, 1662, 640, 1003], BR = [640, 1003, 1227, 1673];
// çdo kapak: O = fillimi i palosjes, A = boshti, D = drejtimi, L = gjatësia
const KAPAKET = {
  majtas:   { O: [0, 0],  A: [0, IH], D: [1, 0],  L: 640,  v: [vija(...TL, 0, 1100), vija(...BL, 0, 1100)], zgjero: 3 },
  djathtas: { O: [IW, 0], A: [0, IH], D: [-1, 0], L: 640,  v: [vija(...TR, IW, 1100), vija(...BR, IW, 1100)], zgjero: 3 },
  poshte:   { O: [0, IH], A: [IW, 0], D: [0, -1], L: 1160, prerje: 1150, v: [vija(...BL, 600, 2000), vija(...BR, 600, 2000)], zgjero: 1 },
  siper:    { O: [0, 0],  A: [IW, 0], D: [0, 1],  L: 1215, v: [vija(...TL, 600, 100), vija(...TR, 600, 100)], zgjero: 1 },
};

const VS = `
precision highp float;
attribute vec2 q;
uniform vec2 O, A, D, scr, off;
uniform float L, sc, al, ka, hije, vula, persp;
uniform vec4 vr;
varying vec2 uv; varying float z; varying vec2 nrm;
void hap(float s, out float h, out float zz, out float t){
  t = al + ka * s;
  if (abs(ka) < .001) { h = s * cos(al); zz = s * sin(al); }
  else { h = (sin(t) - sin(al)) / ka; zz = (cos(al) - cos(t)) / ka; }
}
void main(){
  float h, zz, t; vec2 base = O + A * q.x;
  if (vula > .5) {
    vec2 p0 = mix(vr.xy, vr.zw, q); float s0 = ${SC0}. / L;
    hap(s0, h, zz, t);
    float e = p0.y / L - s0; h += e * cos(t) - .004 * sin(t); zz += e * sin(t) + .004 * cos(t);
    base = vec2(p0.x, 0.); uv = q;
  } else {
    hap(q.y, h, zz, t); uv = (O + A * q.x + D * L * q.y) / vec2(${IW}., ${IH}.);
  }
  vec2 P = base + D * h * L; float zp = zz * L; z = max(zp, 0.);
  if (hije > .5) { P += vec2(.10, .20) * z; zp = 0.; }
  nrm = vec2(sin(t), cos(t));
  vec2 c = scr * .5, n = (P * sc + off - c) / c;
  float k = zp * sc / persp;
  gl_Position = vec4(n.x, -n.y, -k * .5, max(1. - k, .02));
}`;
const FS = `
precision highp float;
uniform sampler2D T, Tp; uniform float pastro, prerje; uniform vec3 v0, v1; uniform vec2 D;
uniform float hije, vula, hapja, sc, drita, zgj;
varying vec2 uv; varying float z; varying vec2 nrm;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
void main(){
  vec2 p = uv * vec2(${IW}., ${IH}.);
  float d = vula > .5 ? 1e3 : smin(smin(dot(v0.xy, p) + v0.z, dot(v1.xy, p) + v1.z, 24.), p.y - prerje, 24.) + zgj * (1. - hapja);
  if (hije > .5) {                                   // hija e butë mbi letrën poshtë
    float b = 8. + z * .28;
    float a = smoothstep(-b, b, d) * .42 * smoothstep(0., 30., z) * smoothstep(0., .7, nrm.y) / (1. + z * .0035);
    gl_FragColor = vec4(vec3(.16, .06, .06) * a, a); return;
  }
  vec4 c = texture2D(T, uv);
  float a = vula > .5 ? c.a : clamp(d * sc + .5, 0., 1.);
  if (a < .004) discard;
  vec2 u2 = (p - vec2(320., 780.)) / vec2(600., 640.);   // heq gjurmën e vulës sapo ajo ngrihet
  if (vula < .5 && u2.x > 0. && u2.x < 1. && u2.y > 0. && u2.y < 1.) {
    vec2 m = smoothstep(0., .06, u2) * smoothstep(0., .06, 1. - u2);
    c.rgb = mix(c.rgb, texture2D(Tp, u2).rgb, pastro * m.x * m.y);
  }
  vec3 n = vec3(-D * nrm.x, nrm.y), l = normalize(vec3(-.35, -.5, .9)), col;
  if (nrm.y >= 0.) {
    float li = clamp(dot(n, l) / l.z, 0., 1.25);
    col = c.rgb * mix(vec3(.70, .63, .59), vec3(1.), li);
    if (vula > .5) { float g = (uv.x * .8 + uv.y * .6 - drita) * 7.; col += vec3(1., .93, .84) * exp(-g * g) * .2 * c.r; }
    else col = mix(col, vec3(1., .97, .93), (1. - smoothstep(1., 5., d)) * .65 * hapja);
  } else {                                           // ana e pasme e letrës
    if (vula > .5) discard;
    float li = clamp(dot(-n, l) / l.z, 0., 1.);
    col = vec3(.95, .90, .85) * (.90 + .12 * dot(c.rgb, vec3(.333))) * mix(vec3(.80, .74, .70), vec3(1.), li);
  }
  gl_FragColor = vec4(clamp(col, 0., 1.) * a, a);
}`;

function krijoZarfin() {
  const cv = $('#letra'), gl = cv.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x));
    gl.attachShader(pr, x);
  }
  gl.bindAttribLocation(pr, 0, 'q'); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {};
  for (const n of 'O A D scr off L sc al ka hije vula persp vr v0 v1 hapja drita zgj T Tp pastro prerje'.split(' ')) U[n] = gl.getUniformLocation(pr, n);

  const NX = 6, NY = 48, v = [], id = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) v.push(i / NX, j / NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; id.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(id), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  const tex = img => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  let T1, T2;
  function masa() {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2.5);
    cv.width = W * d; cv.height = H * d; gl.viewport(0, 0, cv.width, cv.height);
    const sc = Math.max(W / IW, H / IH);
    gl.uniform2f(U.scr, W, H); gl.uniform1f(U.sc, sc); gl.uniform2f(U.off, (W - IW * sc) / 2, (H - IH * sc) / 2);
    gl.uniform1f(U.persp, H * 1.9); gl.uniform1i(U.T, 0); gl.uniform1i(U.Tp, 1); gl.uniform4f(U.vr, ...VULA);
  }
  function kapak(k, p, hije, vula) {
    // rrotullimi te boshti + lakimi: maja ngrihet e para, pastaj letra drejtohet
    const al = 2.45 * p * p * (3 - 2 * p), ka = 1.25 * Math.sin(Math.PI * Math.pow(p, .75)) * (1 - .35 * p);
    gl.uniform2f(U.O, ...k.O); gl.uniform2f(U.A, ...k.A); gl.uniform2f(U.D, ...k.D);
    gl.uniform3f(U.v0, ...k.v[0]); gl.uniform3f(U.v1, ...k.v[1]);
    gl.uniform1f(U.L, k.L); gl.uniform1f(U.prerje, k.prerje || -1e4); gl.uniform1f(U.zgj, k.zgjero); gl.uniform1f(U.al, al); gl.uniform1f(U.ka, ka);
    gl.uniform1f(U.hije, hije); gl.uniform1f(U.vula, vula); gl.uniform1f(U.hapja, Math.min(1, p * 8));
    gl.bindTexture(gl.TEXTURE_2D, vula ? T2 : T1);
    if (!hije && !vula) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); } else gl.disable(gl.DEPTH_TEST);
    gl.drawElements(gl.TRIANGLES, id.length, gl.UNSIGNED_SHORT, 0);
  }
  function vizato(g, drita) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.drita, drita); gl.uniform1f(U.pastro, Math.min(1, g.siper * 14));
    for (const n of ['majtas', 'djathtas', 'poshte', 'siper']) {
      const p = g[n]; if (p >= 1) continue;
      if (p > 0) kapak(KAPAKET[n], p, 1, 0);
      kapak(KAPAKET[n], p, 0, 0);
      if (n === 'siper') kapak(KAPAKET[n], p, 0, 1);
    }
  }
  const ngarko = src => new Promise((ok, jo) => { const i = new Image(); i.onload = () => ok(i); i.onerror = jo; i.src = src; });
  return Promise.all([ngarko(ZARFI.letra), ngarko(ZARFI.vula), ngarko(ZARFI.nen)]).then(([a, b, c]) => {
    T1 = tex(a); T2 = tex(b); gl.activeTexture(gl.TEXTURE1); tex(c); gl.activeTexture(gl.TEXTURE0); masa(); return { vizato, masa }; });
}

/* ── Hapja ── */
let skena = null, nisur = 0, mbaroi = false;
const MBYLLUR = { siper: 0, poshte: 0, majtas: 0, djathtas: 0 };
const ec = (t, a, d) => { const x = Math.min(1, Math.max(0, (t - a) / d)); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const ngaKoha = t => ({ siper: ec(t, .1, 2.1), poshte: ec(t, 1.15, 1.7), majtas: ec(t, 1.45, 1.6), djathtas: ec(t, 1.55, 1.6) });

function kuadri(ms) {
  if (mbaroi) return;
  if (!nisur) skena.vizato(MBYLLUR, (ms / 1000 % 5) * 1.1 - .6);   // dritë që rrëshqet mbi vulë
  else {
    const t = (ms - nisur) / 1150;
    skena.vizato(ngaKoha(Math.max(0, t)), -5);
    if (t > 2.2) body.classList.add('hapur');
    if (t > 3.3) return perfundo();
  }
  requestAnimationFrame(kuadri);
}
function perfundo() {
  mbaroi = true; zarfi.remove(); ftesa.inert = false;
  body.classList.remove('mbyllur'); body.classList.add('hapur'); scrollTo(0, 0);
}
function hape() {
  if (zarfi.classList.contains('hapet')) return;
  zarfi.classList.add('hapet'); nisMuziken();
  if (!skena || qete) { zarfi.style.transition = 'opacity .8s'; zarfi.style.opacity = 0; setTimeout(perfundo, 800); return; }
  perlat(); nisur = performance.now();
}
zarfi.addEventListener('click', hape);
zarfi.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hape(); } });

// nëse pajisja s'ka WebGL: zarfi si figurë e thjeshtë
function pa3D() {
  const f = (src, css) => { const i = new Image(); i.src = src; i.style.cssText = 'position:absolute;' + css; return i; };
  zarfi.prepend(f(ZARFI.letra, 'inset:0;width:100%;height:100%;object-fit:cover'), f(ZARFI.vula, 'left:50%;top:50%;width:41%;transform:translate(-50%,-50%)'));
  zarfi.classList.add('gati');
}
try {
  const z = krijoZarfin();
  if (z) z.then(s => { skena = s; zarfi.classList.add('gati'); requestAnimationFrame(kuadri); }).catch(pa3D); else pa3D();
} catch (e) { console.error(e); pa3D(); }
addEventListener('resize', () => { if (skena && !mbaroi) skena.masa(); });

/* ── Perlat që rrokullisen kur hapet zarfi ── */
function perlat() {
  const k = $('#perlat'), h = k.clientHeight, w = k.clientWidth;
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('i'), r = 7 + Math.random() * 7, x = w * (.2 + .6 * Math.random()), y = h * (.22 + .5 * Math.random()), dx = (Math.random() - .5) * w * .35;
    p.style.cssText = `width:${r}px;height:${r}px;left:${x}px;top:${y}px`; k.append(p);
    p.animate([{ transform: 'none' }, { transform: `translate(${dx * .25}px,${h * .04}px)`, offset: .25, easing: 'ease-in' }, { transform: `translate(${dx}px,${h - y + 30}px)` }],
      { duration: 1900 + Math.random() * 1300, delay: 1300 + Math.random() * 600, easing: 'ease-in', fill: 'forwards' }).onfinish = () => p.remove();
  }
}

/* ── Numërimi ── */
function numero() {
  const t = Math.max(0, Math.floor((DASMA - Date.now()) / 1000)), z = n => String(n).padStart(2, '0');
  if (!t) $('#nt').textContent = 'Erdhi dita!';
  $('#d').textContent = Math.floor(t / 86400); $('#o').textContent = z(Math.floor(t / 3600) % 24);
  $('#m').textContent = z(Math.floor(t / 60) % 60); $('#s').textContent = z(t % 60);
}
numero(); setInterval(numero, 1000);

/* ── Vargu i perlave ── */
{
  let s = ''; const n = 4, w = 520 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j <= 22; j++) { const t = j / 22; s += `<circle cx="${(i + t) * w}" cy="${10 + 136 * t * (1 - t)}" r="2.6" fill="#efe1d5" stroke="#b99a8c" stroke-width=".7"/>`; }
  for (let i = 0; i <= n; i++) s += `<g transform="translate(${i * w} 10) scale(.42)" fill="#fbf6ee" stroke="#a07a70" stroke-width="2.4" stroke-linejoin="round"><use href="#hark"/><use href="#hark" transform="scale(-1 1)"/><ellipse rx="5" ry="6"/></g>`;
  $('#varg').innerHTML = s;
}

/* ── Shfaqja gjatë lëvizjes ── */
const vezhgo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('po'); vezhgo.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.shfaq').forEach(e => vezhgo.observe(e));

/* ── Shpërndarja: hap menynë e telefonit me të gjitha aplikacionet ── */
$('#shpernda').onclick = async () => {
  const url = location.origin === 'null' || location.protocol === 'file:' ? location.href : location.origin + location.pathname;
  const teksti = $('#shpernda span'), fillimi = 'Shpërndaje ftesën';
  if (navigator.share) {
    try { await navigator.share({ title: 'Arëbresha & Gjelar', text: 'Ftesë për dasmën e Arëbreshës dhe Gjelarit · 03.04.2027', url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  // pa meny shpërndarjeje (p.sh. disa kompjuterë): kopjohet linku
  try { await navigator.clipboard.writeText(url); teksti.textContent = 'Linku u kopjua'; setTimeout(() => teksti.textContent = fillimi, 2500); }
  catch { prompt('Kopjoje linkun:', url); }
};

/* ── Shigjetat: kalo te pjesa tjetër ── */
const pjeset = [...document.querySelectorAll('#ftesa > *')], ndjek = $('#ndjek');
document.querySelectorAll('.shigjeta').forEach(b => b.onclick = () => {
  const tjetra = b === ndjek ? pjeset.find(p => p.getBoundingClientRect().top > 40) : b.closest('header,section').nextElementSibling;
  if (tjetra) tjetra.scrollIntoView({ behavior: qete ? 'auto' : 'smooth' });
});
// shigjeta anash e ndjek mysafirin deri te fundi i ftesës
const shikoNdjek = () => {
  const fundi = pjeset[pjeset.length - 1].getBoundingClientRect().top;
  ndjek.classList.toggle('duket', scrollY > innerHeight * .35 && fundi > innerHeight * .6);
};
addEventListener('scroll', shikoNdjek, { passive: true }); addEventListener('resize', shikoNdjek);
