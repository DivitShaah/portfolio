// The 3D story: a character waves, and each wave spreads a new colour and word over the screen.
// Then a laptop opens a small world for each project.
// The scroll timeline only changes the numbers in S; frame() turns them into positions.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const { gsap } = window;
const story = document.getElementById('story');
const canvas = document.getElementById('gl');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = gsap.utils.clamp(0, 1), mix = (a, b, t) => a + (b - a) * t;
const out = t => 1 - (1 - t) ** 3;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;
const cam = new THREE.PerspectiveCamera(32, 1, .1, 60);
cam.position.set(0, 2.3, 13);
cam.lookAt(0, .1, 0);
const sun = new THREE.DirectionalLight('#fff6e6', 2.6);
sun.position.set(-4, 9, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 26 });
sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(sun);

const stage = new THREE.Group();
scene.add(stage);
const FLOOR = -1.5;
const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => {
  const k = new THREE.Mesh(geo, m);
  k.position.set(x, y, z); k.castShadow = k.receiveShadow = true;
  parent.add(k); return k;
};
const rbox = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2 }), stage, 0, FLOOR, 0);
floor.rotation.x = -Math.PI / 2; floor.castShadow = false;

const INK = '#17160f', BLUE = '#2345ee', CORAL = '#ff5a3c', WHITE = '#fffdf6', MINT = '#19b38a', GREY = '#d9d4c4';

/* 1. The laptop */
const lap = new THREE.Group(), lid = new THREE.Group();
stage.add(lap);
const group = (parent) => { const g = new THREE.Group(); parent.add(g); return g; };
const metal = mat('#d6d9de', { metalness: .88, roughness: .3, envMapIntensity: 2.3 }), dark = mat('#141518', { roughness: .55 });
mesh(rbox(4.6, .085, 3.05, .04), metal, lap, 0, -.043, 0);
const deck = group(lap);
mesh(rbox(4.6, .085, 3.05, .04), metal, deck, 0, .043, 0);
mesh(rbox(4.12, .02, 1.46, .01), dark, deck, 0, .08, -.42);
for (const x of [-2.16, 2.16]) for (let i = 0; i < 9; i++) mesh(new THREE.CylinderGeometry(.016, .016, .01, 8), dark, deck, x, .087, -1 + i * .14);
mesh(rbox(1.5, .02, .92, .01), mat('#c4c8ce', { metalness: .8, roughness: .35, envMapIntensity: 1.3 }), lap, 0, .083, .9);
{
  const n = 70;
  const keys = new THREE.InstancedMesh(rbox(.255, .05, .235, .025), mat('#24262b', { roughness: .7 }), n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) keys.setMatrixAt(i, M.makeTranslation(-1.89 + (i % 14) * .291, .11, -1 + Math.floor(i / 14) * .285));
  keys.castShadow = true; keys.frustumCulled = false; lap.add(keys);
}
lid.position.set(0, .1, -1.5); lap.add(lid);
mesh(rbox(4.6, 2.98, .06, .03), metal, lid, 0, 1.49, -.02);
const panel = group(lid);
mesh(rbox(4.54, 2.92, .03, .015), mat('#050506', { roughness: .22 }), panel, 0, 1.49, .03);
mesh(new THREE.CylinderGeometry(.018, .018, .006, 12), mat('#1c2a4a'), panel, 0, 2.89, .046).rotation.x = Math.PI / 2;
const loader = new THREE.TextureLoader();
const maps = {}, shot = n => {
  if (!maps[n]) { const t = maps[n] = loader.load(`img/${n}.webp`, k => renderer.initTexture(k)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  return maps[n];
};
const screens = ['gigid', 'datadesk', 'gigid', 'truthlens'].map((n, i) => {
  const t = shot(n);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.6875), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, toneMapped: false }));
  s.position.set(0, 1.46, .05 + i * .003); s.renderOrder = i + 1; panel.add(s); return s;
});

/* 2. The character: stands still, looks straight ahead and waves */
const me = new THREE.Group(); stage.add(me);
const arm = new THREE.Group(), lids = [];
{
  const skin = mat('#c68a60', { roughness: .62 }), hair = mat('#1f1814', { roughness: .75 }), top = mat('#ffc31f', { roughness: .82 }), fold = mat('#f0a900', { roughness: .85 }), sole = mat('#ff5b33');
  const jean = mat('#8fb0ea', { roughness: .85 }), shoe = mat('#fffdf6', { roughness: .6 }), black = mat('#14110f', { roughness: .25 });
  const ball = (m, p, x, y, z, a, b = a, c = a) => { const k = mesh(new THREE.SphereGeometry(1, 48, 32), m, p, x, y, z); k.scale.set(a, b, c); return k; };
  const tube = (m, p, pts, r) => {
    const v = pts.map(a => new THREE.Vector3(...a)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), 40, r, 24), m, p);
    for (const e of [v[0], v.at(-1)]) ball(m, p, e.x, e.y, e.z, r);
  };
  const lathe = (m, p, pts, z = 1) => { const c = new THREE.SplineCurve(pts.map(a => new THREE.Vector2(...a))).getPoints(48); const k = mesh(new THREE.LatheGeometry(c.map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), 56), m, p); k.scale.z = z; return k; };
  // legs and shoes
  for (const x of [-.34, .34]) {
    tube(jean, me, [[x * .95, 1.35, 0], [x, .8, .02], [x * 1.06, .3, 0]], .29);
    mesh(new THREE.TorusGeometry(.27, .055, 14, 40), jean, me, x * 1.06, .22, 0).rotation.x = Math.PI / 2;
    const s = ball(shoe, me, x * 1.15, .13, .15, .3, .27, .455); s.rotation.y = x * .5;
    const b = mesh(new THREE.CylinderGeometry(1, 1, .1, 48), sole, me, x * 1.15, .05, .15); b.scale.set(.31, 1, .47); b.rotation.y = x * .5;
  }
  // hoodie
  lathe(top, me, [[0, 1.12], [.66, 1.14], [.78, 1.26], [.8, 1.6], [.77, 2.1], [.7, 2.5], [.5, 2.78], [.26, 2.88], [0, 2.9]], .78);
  const hem = mesh(new THREE.TorusGeometry(.72, .09, 16, 64), fold, me, 0, 1.2, 0); hem.rotation.x = Math.PI / 2; hem.scale.y = .78;
  const pocket = ball(fold, me, 0, 1.62, .4, .47, .27, .26); pocket.rotation.x = -.05;
  const hood = mesh(new THREE.TorusGeometry(.42, .16, 20, 56), top, me, 0, 2.8, -.05); hood.rotation.x = Math.PI / 2 + .28; hood.scale.set(1.1, 1, 1);
  ball(top, me, 0, 2.72, -.42, .46, .32, .26);
  for (const x of [-.13, .13]) { tube(shoe, me, [[x, 2.68, .5], [x * 1.15, 2.5, .59], [x * 1.1, 2.3, .62]], .022); ball(shoe, me, x * 1.1, 2.28, .62, .034, .055, .034); }
  mesh(new THREE.CylinderGeometry(.21, .24, .4, 32), skin, me, 0, 2.95, 0);
  // the resting arm, hand in the pocket
  tube(top, me, [[-.6, 2.5, 0], [-.94, 2.12, -.02], [-1, 1.8, .1], [-.72, 1.6, .38], [-.42, 1.58, .5]], .2);
  // the waving arm: the upper part is fixed, the forearm swings from the elbow
  tube(top, me, [[.58, 2.5, 0], [.92, 2.28, .06], [1.26, 2.2, .14]], .205);
  arm.position.set(1.26, 2.2, .14); me.add(arm);
  tube(top, arm, [[0, 0, 0], [.05, .3, .03], [.08, .62, .05]], .195);
  const cuff = mesh(new THREE.TorusGeometry(.165, .06, 14, 40), fold, arm, .085, .72, .055); cuff.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(.12, .125, .26, 24), skin, arm, .09, .82, .055);
  const hand = group(arm); hand.position.set(.1, .92, .06); hand.scale.setScalar(1.12);
  ball(skin, hand, 0, .19, 0, .215, .235, .1);
  [[-.15, .3, .27, .2], [-.052, .345, .33, .06], [.052, .335, .31, -.07], [.148, .28, .24, -.21]].forEach(([x, y, l, r]) => {
    const f = mesh(new THREE.CapsuleGeometry(.053, l, 8, 20), skin, hand, x - Math.sin(r) * l / 2, y + l / 2, 0); f.rotation.z = r;
  });
  const th = mesh(new THREE.CapsuleGeometry(.056, .2, 8, 20), skin, hand, -.25, .2, .03); th.rotation.z = .85;
  // head
  const head = group(me); head.position.y = 3.68;
  ball(skin, head, 0, 0, 0, .7, .74, .66);
  for (const x of [-.7, .7]) { ball(skin, head, x, -.06, -.02, .1, .17, .13); }
  ball(skin, head, 0, -.1, .69, .085, .075, .085);
  for (const x of [-.25, .25]) {
    const e = ball(black, head, x, .05, .625, .072, .105, .04); lids.push(e);
    const g = ball(new THREE.MeshBasicMaterial({ color: '#fff' }), head, x + .025, .09, .663, .02); g.castShadow = false; e.userData.glint = g;
    const b = mesh(new THREE.CapsuleGeometry(.03, .16, 8, 16), hair, head, x * 1.04, .245, .6); b.rotation.set(-.25, x * .5, Math.PI / 2 - x * .35);
    const c = ball(mat('#d97c5a', { transparent: true, opacity: .5 }), head, x * 1.62, -.17, .52, .1, .065, .03); c.rotation.y = x * 2.2; c.castShadow = false;
  }
  // an open smile
  const sm = new THREE.Shape(); sm.moveTo(-.2, 0); sm.quadraticCurveTo(0, -.05, .2, 0); sm.bezierCurveTo(.17, -.2, -.17, -.2, -.2, 0);
  const te = new THREE.Shape(); te.moveTo(-.165, -.012); te.quadraticCurveTo(0, -.055, .165, -.012); te.quadraticCurveTo(.13, -.075, 0, -.08); te.quadraticCurveTo(-.13, -.075, -.165, -.012);
  const bend = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * .62); g.computeVertexNormals(); return g; };
  const mo = mesh(bend(new THREE.ExtrudeGeometry(sm, { depth: .03, bevelSize: .008, bevelThickness: .008, curveSegments: 20 })), mat('#5b1a17'), head, 0, -.24, .595); mo.rotation.x = .16; mo.castShadow = false;
  const tt = mesh(bend(new THREE.ExtrudeGeometry(te, { depth: .012, bevelEnabled: false, curveSegments: 20 })), mat('#fffdf6', { roughness: .3 }), head, 0, -.24, .632); tt.rotation.x = .16; tt.castShadow = false;
  // hair: a cap at the back and sides with a swept top
  const cap = mesh(new THREE.SphereGeometry(1, 56, 36, 0, Math.PI * 2, 0, 1.75), hair, head, 0, .07, -.09); cap.scale.set(.75, .76, .7); cap.rotation.x = -.5;
  [[-.46, .52, .3, .27, .2, .27, .5], [-.2, .65, .38, .32, .23, .28, .25], [.12, .7, .38, .34, .24, .29, 0], [.42, .58, .29, .28, .2, .27, -.45], [0, .72, .02, .52, .22, .5, 0], [.3, .8, .34, .2, .13, .2, -.35]].forEach(([x, y, z, a, b, c, r]) => { ball(hair, head, x, y, z, a, b, c).rotation.z = r; });
  for (const x of [-.665, .665]) ball(hair, head, x, .14, .1, .06, .19, .13);
}

/* 3. DataDesk: a landscape of moving bars */
const NX = innerWidth < 700 ? 20 : 30, NZ = 20, STEP = .4;
const field = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, 1, .3).translate(0, .5, 0), mat('#fff', { roughness: .45 }), NX * NZ);
field.receiveShadow = true; field.frustumCulled = false; stage.add(field);
const cells = [];
for (let i = 0; i < NX * NZ; i++) {
  const x = (i % NX - (NX - 1) / 2) * STEP + (innerWidth < 820 ? 0 : 2.6), z = (Math.floor(i / NX) - NZ / 2) * STEP - .9, r = Math.hypot(x, z);
  const near = Math.abs(x) < 2.6 && z > -1.9 && z < 2.3;
  cells.push([x, z, near ? 0 : clamp(1.35 - r / 8) * clamp((x + 3.4) * (innerWidth < 820 ? 9 : 1.2))]);
  field.setColorAt(i, new THREE.Color((i * 37) % 23 === 0 ? '#ffd21a' : (i * 13) % 5 ? '#5d626c' : '#e8eaee'));
}

/* 4. GigID: a worker's card on a lanyard */
const drawTex = (w, h, fn) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const font = s => `800 ${s}px Archivo, Arial, sans-serif`;
const card = new THREE.Group(); stage.add(card);
const flip = new THREE.Group(); flip.position.y = -1.6; card.add(flip);
const slab = mesh(rbox(1.7, 2.45, .09, .04), mat('#fffdf6'), flip);
const face = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 2.37), mat('#fff', { roughness: .4 }));
face.position.z = .047; flip.add(face);
const back = face.clone(); back.material = face.material.clone(); back.position.z = -.047; back.rotation.y = Math.PI; flip.add(back);
const paintCard = () => {
  back.material.map = drawTex(648, 948, (g, w, h) => {
    g.fillStyle = CORAL; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fffdf6'; g.font = font(82); ['Your work,', 'your proof.'].forEach((l, i) => g.fillText(l, 48, 150 + i * 88));
    g.fillStyle = '#ffd21a'; g.beginPath(); g.arc(w / 2, 610, 190, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 44; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(234, 616); g.lineTo(300, 684); g.lineTo(420, 540); g.stroke();
  });
  back.material.needsUpdate = true;
  face.material.map = drawTex(648, 948, (g, w, h) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd21a'; g.fillRect(0, 0, w, 350);
    g.fillStyle = INK; g.font = font(54); g.fillText('Work ID', 44, 92);
    g.fillStyle = BLUE; g.beginPath(); g.arc(w / 2, 372, 128, 0, 7); g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffc9a3'; g.beginPath(); g.arc(w / 2, 345, 54, 0, 7); g.fill();
    g.fillStyle = CORAL; g.beginPath(); g.ellipse(w / 2, 500, 104, 92, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(w / 2, 332, 57, Math.PI, 0); g.fill(); g.restore();
    g.fillStyle = INK; g.font = font(50); g.fillText('Sample worker', 44, 590);
    g.font = '600 33px Archivo, Arial, sans-serif'; g.fillStyle = '#55524a'; g.fillText('Delivery partner', 44, 642);
    const q = 15, s = 15, ox = w - 44 - q * s, oy = 684;
    g.fillStyle = INK;
    for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) if ((x * 7 + y * 11 + x * y * 3) % 5 < 2) g.fillRect(ox + x * s, oy + y * s, s, s);
    for (const [a, b] of [[0, 0], [q - 5, 0], [0, q - 5]]) {
      g.fillStyle = INK; g.fillRect(ox + a * s, oy + b * s, 5 * s, 5 * s);
      g.fillStyle = '#fffdf6'; g.fillRect(ox + a * s + s, oy + b * s + s, 3 * s, 3 * s);
      g.fillStyle = INK; g.fillRect(ox + a * s + 1.6 * s, oy + b * s + 1.6 * s, 1.8 * s, 1.8 * s);
    }
    [['Skills', .9], ['Experience', .7], ['Earnings', .55]].forEach(([n, v], i) => {
      g.fillStyle = '#55524a'; g.font = '600 27px Archivo, Arial, sans-serif'; g.fillText(n, 44, 712 + i * 76);
      g.fillStyle = GREY; g.fillRect(44, 724 + i * 76, 270, 16); g.fillStyle = MINT; g.fillRect(44, 724 + i * 76, 270 * v, 16);
    });
  });
  face.material.needsUpdate = true;
};
paintCard(); document.fonts?.load('800 50px Archivo').then(paintCard);
mesh(rbox(.36, .16, .12, .04), metal, card, 0, -.32, 0);
for (const s of [-1, 1]) { const b = mesh(rbox(.17, 5, .025, .01), mat('#ffd21a'), card, s * .3, 2.12, 0); b.rotation.z = -s * .125; }

/* 5. TruthLens: papers under a magnifying glass */
const proof = new THREE.Group(); stage.add(proof);
const paperTex = k => drawTex(400, 520, (g, w, h) => {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h);
  g.fillStyle = INK; g.fillRect(36, 42, 270, 30); g.fillRect(36, 86, 190, 30);
  g.fillStyle = GREY; for (let i = 0; i < 8; i++) g.fillRect(36, 150 + i * 32, i % 3 === 2 ? 220 : 326, 13);
  const ok = k === 0; g.fillStyle = k === 2 ? '#b9b4a4' : ok ? MINT : CORAL; g.beginPath(); g.arc(320, 446, 46, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath();
  if (ok) { g.moveTo(299, 447); g.lineTo(314, 463); g.lineTo(342, 430); } else { g.moveTo(303, 429); g.lineTo(337, 463); g.moveTo(337, 429); g.lineTo(303, 463); }
  if (k < 2) g.stroke(); else { g.fillStyle = '#fff'; g.font = font(64); g.textAlign = 'center'; g.fillText('?', 320, 469); }
});
const texes = [paperTex(0), paperTex(1), paperTex(2)];
const papers = [[-2.75, 1.1, -.9, 0], [2.5, 1.95, -1.1, 1], [2.35, -.25, .9, 0], [-2.6, -.7, 1.2, 1]].map(([x, y, z, bad], i) => {
  const p = mesh(rbox(1.2, 1.56, .04, .015), [0, 1, 2, 3, 4, 5].map(k => k === 4 ? mat('#fff', { map: texes[2], roughness: .7 }) : mat('#fffdf6')), proof, x, y, z);
  p.userData = { x, y, z, ry: -x * .13, i, bad, done: 0, pop: 0 };
  const uv = p.geometry.attributes.uv, pos = p.geometry.attributes.position;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / 1.2 + .5, pos.getY(k) / 1.56 + .5);
  return p;
});
const lens = new THREE.Group(); proof.add(lens);
mesh(new THREE.TorusGeometry(.72, .1, 20, 64), mat(INK, { roughness: .25, metalness: .4 }), lens);
const glass = new THREE.Mesh(new THREE.CircleGeometry(.68, 48), new THREE.MeshStandardMaterial({ color: '#aef4ff', transparent: true, opacity: .32, roughness: .05, metalness: .2 }));
lens.add(glass);
mesh(new THREE.CylinderGeometry(.11, .14, 1.35, 24), mat(CORAL), lens, .98, -.98, 0).rotation.z = Math.PI / 4;

const E = { t: calm ? 1 : 0 };
let ending = false;

/* 6. The ground: colours and big words that spread over the screen from one point */
const raw = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
const hex = ['', '#0c0c0e', '#2345ee', '#8be4e6'], grounds = hex.map(h => raw(h || '#000'));
const words = [['Websites', '#d93a1b'], ['Web apps', '#2345ee'], ['AI tools', '#6a35e8'], ['Redesigns', '#08785a'], ['Fixes', '#c41f5e']].map(([text, h]) => ({ text, hex: h, col: raw(h), tex: null }));
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
let word = 0;
const wash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { a: { value: words[0].col }, b: { value: grounds[1] }, ta: { value: none }, tb: { value: none }, r: { value: 0 }, o: { value: new THREE.Vector2(.6, .5) }, w: { value: 1 }, t: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 u; uniform vec3 a, b; uniform sampler2D ta, tb; uniform vec2 o; uniform float r, w, t;
    void main(){ vec2 d = (u - o) * vec2(w, 1.); float n = atan(d.y, d.x), e = .007 * sin(n * 5. + t * 2.) + .004 * sin(n * 9. - t * 3.);
      float R = r * (length(vec2(w, 1.)) + .1), l = length(d) + e * min(1., R * 4.), f = fwidth(l) * 1.2;
      float m = r <= 0. ? 0. : 1. - smoothstep(R - f, R + f, l), g = r <= 0. ? 0. : 1. - smoothstep(R * 1.035 - f, R * 1.035 + f, l);
      vec3 A = mix(a, vec3(1.), texture2D(ta, u).a), B = mix(b, vec3(1.), texture2D(tb, u).a);
      gl_FragColor = vec4(mix(mix(A, mix(A, b, .35), g), B, m), 1.); }`
}));
wash.frustumCulled = false; wash.renderOrder = -10; scene.add(wash);
let lettered = '';
const letter = (force) => { // draw each word to fit this screen: once across a computer, stacked on a phone
  const w = canvas.clientWidth, h = canvas.clientHeight, key = w + 'x' + h;
  if (!w || !h || (key === lettered && !force)) return; lettered = key;
  const d = Math.min(devicePixelRatio, 1.5), slim = w < 820;
  words.forEach(o => {
    o.tex?.dispose();
    const c = document.createElement('canvas'); c.width = w * d; c.height = h * d;
    const g = c.getContext('2d'); g.scale(d, d); g.fillStyle = '#fff'; g.textAlign = 'center';
    const set = z => { g.font = `900 ${z}px Archivo, "Arial Black", Arial, sans-serif`; if ('fontStretch' in g) g.fontStretch = 'expanded'; if ('letterSpacing' in g) g.letterSpacing = -z * .035 + 'px'; };
    set(100); const z = Math.min(w * (slim ? .93 : .95) / g.measureText(o.text).width * 100, h * (slim ? .16 : .5)); set(z);
    if (slim) for (let i = 0, y = 70 + z * .74; i < 6 && y < h * .47; i++, y += z * .9) { g.globalAlpha = i ? .2 : 1; g.fillText(o.text, w / 2, y); }
    else g.fillText(o.text, w / 2, h * .125 + z * .72);
    o.tex = new THREE.CanvasTexture(c); o.tex.generateMipmaps = false; o.tex.minFilter = THREE.LinearFilter; renderer.initTexture(o.tex);
  });
};

/* Scroll timeline. Each section is two screens tall: hold for one, travel for one. */
const S = { side: 1, near: 1, me: 1, lap: 0, lid: 1, ry: -1.6, s0: 0, s1: 0, s2: 0, field: 0, card: 0, proof: 0, w0: 0, w1: 0, w2: 0 };
const tone = { fg: '#ffffff' };
let last = '';
const paint = () => {
  const n = Math.round(S.w0 + S.w1 + S.w2), bg = n ? hex[n] : words[word].hex, k = tone.fg + bg;
  if (k !== last) { last = k; story.style.setProperty('--bg', bg); story.style.setProperty('--fg', tone.fg); }
};
const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onUpdate: paint, paused: true });
const to = (at, dur, v) => tl.to(S, { duration: dur, ...v }, at);
// the colour spreads while the laptop turns right round and comes back with the next project
const bloom = (i, fg) => {
  const at = i * 2 + .9;
  to(at, .72, { ['w' + i]: 1, ease: 'power2.in' }); tl.to(tone, { fg, duration: .12, ease: 'none' }, at + .5);
};
// DataDesk
bloom(0, '#ffffff'); to(.85, .4, { me: 0, ease: 'power2.in' }); to(1.1, .85, { ry: Math.PI * 2 - .42, lap: 1, ease: 'power2.out' }); to(1.42, .06, { s0: 1, ease: 'none' }); to(1.4, .6, { field: 1 });
// GigID
bloom(1, '#ffffff'); to(2.98, .45, { field: 0 }); to(3, .95, { side: -1, near: 1.06 }); to(3, .95, { ry: .42 }); to(3.42, .06, { s1: 1, ease: 'none' }); to(3.35, .6, { card: 1, ease: 'back.out(1.15)' });
// TruthLens
bloom(2, '#14130f'); to(4.98, .45, { card: 0 }); to(5, .95, { side: 1, near: 1 }); to(5, .95, { ry: Math.PI * 2 - .3 }); to(5.42, .06, { s2: 1, ease: 'none' }); to(5.35, .6, { proof: 1 });
tl.set({}, {}, 7);
// words fade with the ground they were written for
document.querySelectorAll('.panel').forEach((p, i, all) => {
  if (i) tl.fromTo(p, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out' }, i * 2 - .45);
  if (i < all.length - 1) tl.fromTo(p, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -40, duration: .3, ease: 'power2.in', immediateRender: false }, i * 2 + .8);
});

/* Drag to turn, move to play, press to poke */
let spin = 0, drag = null, moved = 0, tiltX = 0, tiltY = 0, seen = -9;
const mouse = new THREE.Vector2(), ray = new THREE.Raycaster(), hit = new THREE.Vector3(), plane = new THREE.Plane();
const aim = e => {
  const b = canvas.getBoundingClientRect();
  mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
};
const poke = { flip: 0, turn: 0 };
story.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) { drag = e.clientX; moved = 0; aim(e); } });
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' || drag !== null) { aim(e); seen = performance.now() / 1000; }
  if (e.pointerType === 'mouse') { tiltX = e.clientX / innerWidth - .5; tiltY = e.clientY / innerHeight - .5; }
  if (drag !== null) { const d = e.clientX - drag; moved += Math.abs(d); spin += d * .009; drag = e.clientX; }
}, { passive: true });
addEventListener('pointercancel', () => { drag = null; });
addEventListener('pointerup', () => {
  if (drag !== null && moved < 8) {
    ray.setFromCamera(mouse, cam);
    if (S.card > .8 && ray.intersectObject(slab).length) gsap.to(poke, { turn: (poke.flip += Math.PI), duration: calm ? 0 : 1, ease: 'back.out(1.5)' });
  }
  drag = null;
});

let W = 1, view = 10, tall = false, short = false, detail = Math.min(devicePixelRatio, 1.75);
const size = () => {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setPixelRatio(detail); renderer.setSize(w, h, false);
  cam.aspect = W = w / h; cam.updateProjectionMatrix();
  view = 2 * 13 * Math.tan(16 * Math.PI / 180) * W; tall = w < 820; short = h < 690; letter();
};
new ResizeObserver(size).observe(canvas); size();

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3();
const local = (group, z) => { // where the mouse meets a flat sheet in front of the group
  ray.setFromCamera(mouse, cam);
  plane.setFromNormalAndCoplanarPoint(V.set(0, 0, 1), P.set(0, 0, z));
  return ray.ray.intersectPlane(plane, hit) && group.worldToLocal(hit);
};
let rx = 0, ry = 0, prev = 0, slow = 0, count = 0, active = 0, bumpX = 0, bumpZ = 0, bump = 0;
const goal = new THREE.Vector3(), glassAt = new THREE.Vector3(2.4, 2, 1.75);
// one wave: the hand swings, and at the first swing the next word leaves it
let clock = 0, spread = 0;
const WAVE = 4.4, wave = dt => {
  if (calm) { arm.rotation.z = -.1; return; }
  const before = clock; clock += dt;
  if (clock > WAVE) clock -= WAVE;
  const w = clock, e = clamp(w / .25) * clamp((2.3 - w) / .5);
  arm.rotation.z = -.1 + Math.sin(w * 8.6) * .36 * e;
  const b = (clock + 1.4) % WAVE; lids.forEach(l => { const shut = b > WAVE - .14; l.scale.y = shut ? .013 : .105; l.userData.glint.visible = !shut; });
  return before < .3 && clock >= .3;
};
function finale(dt) {
  const a = out(E.t), k = tall ? Math.min(.7, view / 6.3) : Math.min(1, view / 11.5);
  wave(dt);
  [lap, field, card, proof].forEach(g => { g.visible = false; }); me.visible = true;
  stage.scale.setScalar(k); stage.rotation.set(0, 0, 0);
  stage.position.set(tall ? 0 : view * .25, (tall ? (short ? .85 : .45) : -2.6) - (1 - a) * 4, 0);
  me.scale.setScalar(tall ? .82 : 1.35); me.position.set(-.1, FLOOR, 0); me.rotation.y = -.16;
}
function frame(ms) {
  const t = calm ? 0 : ms / 1000, dt = Math.min(.05, (ms - prev) / 1000 || .016);
  // if frames run long for a while, draw fewer pixels rather than stutter
  if (ms - prev < 200 && prev) { slow += ms - prev; if (++count === 45) { if (slow / 45 > 21 && detail > .8) { detail = Math.max(.8, detail * .82); size(); } slow = count = 0; } }
  prev = ms;
  const ease = l => 1 - Math.exp(-l * dt);
  if (drag === null) spin *= Math.exp(-3.2 * dt);
  rx += (tiltX - rx) * ease(4); ry += (tiltY - ry) * ease(4);
  wash.visible = !ending; floor.visible = true;
  if (ending) { finale(dt); renderer.render(scene, cam); return; }
  const live = !calm && ms / 1000 - seen < 2.6;
  active += ((live ? 1 : 0) - active) * ease(4);
  const k = tall ? Math.min(.74, view / 6.3) : Math.min(1, view / 11.5);
  stage.scale.setScalar(k * S.near);
  stage.position.set(tall ? 0 : S.side * view * .215 * (1 - S.me), (tall ? 1.45 : 0) - S.me * (tall ? (short ? -.12 : .2) : 3.25), 0);
  const play = 1 - Math.min(1, S.me * 4); // the character ignores the mouse
  stage.rotation.set((calm ? 0 : ry * .12) * play, (spin + (calm ? 0 : rx * .3)) * play, 0);

  me.visible = S.me > .01; lap.visible = S.lap > .001;
  if (me.visible) {
    me.scale.setScalar(S.me * (tall ? (short ? .76 : .84) : 1.5)); me.position.set(-.1, FLOOR, 0); me.rotation.y = -.16;
    if (wave(dt) && at < .5 && !spread) { me.updateWorldMatrix(true, true); arm.localToWorld(P.set(.1, 1.1, 0)).project(cam); wash.material.uniforms.o.value.set(P.x / 2 + .5, P.y / 2 + .5); spread = .001; }
    if (spread) { spread += dt / 1.15; if (spread >= 1 || S.w0 > 0) { spread = 0; word = (word + 1) % words.length; paint(); } }
  }
  lap.scale.setScalar(Math.max(.001, S.lap)); lap.position.y = FLOOR + .12;
  lap.rotation.y = S.ry;
  stage.updateMatrixWorld();
  lid.rotation.x = mix(Math.PI / 2, -.2, S.lid);
  screens.forEach((s, i) => { s.material.opacity = (i ? S['s' + (i - 1)] : 1) * clamp(S.lid * 2); });

  field.visible = S.field > .005;
  if (field.visible) {
    field.rotation.y = -.42; field.updateMatrixWorld();
    if (live && S.field > .9) {
      ray.setFromCamera(mouse, cam); plane.setFromNormalAndCoplanarPoint(V.set(0, 1, 0), P.set(0, FLOOR * k, 0));
      if (ray.ray.intersectPlane(plane, hit)) { field.worldToLocal(hit); bumpX += (hit.x - bumpX) * ease(9); bumpZ += (hit.z - bumpZ) * ease(9); }
    }
    bump += ((live && S.field > .9 ? 1 : 0) - bump) * ease(4);
    cells.forEach(([x, z, a], i) => {
      const h = (.75 + Math.sin(x * .9 + t * .9) * .42 + Math.cos(z * 1.1 - t * .7 + x * .4) * .42) * a + (a ? 1.7 * bump * Math.exp(-((x - bumpX) ** 2 + (z - bumpZ) ** 2) * .85) : 0);
      P.set(x, FLOOR, z); const g = out(clamp(S.field * 1.8 - Math.abs(x) * .12)), q = Math.min(1, g * 3) * (a || Math.abs(x) < 2.6 ? 1 : 0); V.set(Math.max(.001, q), Math.max(.001, h * g * 1.25), Math.max(.001, q));
      field.setMatrixAt(i, M.compose(P, Q, V));
    });
    field.instanceMatrix.needsUpdate = true;
  }
  card.visible = S.card > .01;
  if (card.visible) {
    card.position.set(tall ? .95 : 2.05, mix(8, tall ? 2.75 : 2.7, S.card), 1.6);
    card.rotation.set(Math.sin(t * .8) * .03, Math.sin(t * .7) * .28 - .22, Math.sin(t * 1.1) * .045 + (1 - S.card) * .5);
    flip.rotation.y = poke.turn;
  }
  proof.visible = S.proof > .01; proof.position.y = tall ? -.35 : 0;
  if (proof.visible) {
    const f = tall ? .72 : 1, on = S.proof > .9;
    papers.forEach(p => {
      const { x, y, z, ry: r, i, bad } = p.userData, a = out(clamp(S.proof * 1.6 - i * .15)), u = p.userData;
      p.position.set(x * f * a, mix(.3, y + .2, a) + Math.sin(t + i * 1.7) * .08, z * a);
      const near = on && Math.hypot(p.position.x - glassAt.x, p.position.y - glassAt.y) < .75;
      if (near && !u.done) { u.done = 1; u.pop = 1; p.material[4].map = texes[bad]; }
      if (S.proof < .3 && u.done) { u.done = 0; p.material[4].map = texes[2]; }
      u.pop *= Math.exp(-4 * dt);
      p.scale.setScalar(Math.max(.001, a * (1 + Math.sin(u.pop * Math.PI) * .16)));
      p.rotation.set(Math.sin(t * .7 + i) * .06, r + (1 - a) * 3, Math.sin(i * 4) * .1);
    });
    // left alone, the glass visits each article; otherwise it follows the mouse
    const at = papers[calm ? 1 : [0, 1, 2, 3][Math.floor(t / 2.1) % 4]].position;
    goal.set(at.x, at.y, 1.95);
    if (live && on) { const h = local(stage, 1.95 * k); if (h) goal.lerp(P.set(THREE.MathUtils.clamp(h.x, -3.2, 3), THREE.MathUtils.clamp(h.y, -1.3, 2.7), 1.95), active); }
    if (calm) { papers.forEach(p => { if (on && !p.userData.done) { p.userData.done = 1; p.material[4].map = texes[p.userData.bad]; } }); }
    glassAt.lerp(goal, ease(live ? 9 : 3.2));
    lens.position.copy(glassAt); lens.rotation.set(0, -.2, (goal.x - glassAt.x) * -.12); lens.scale.setScalar(Math.max(.001, S.proof));
  }
  const sum = S.w0 + S.w1 + S.w2, n = Math.min(2, Math.floor(sum + 1e-6)), u = wash.material.uniforms, hero = sum < 1, next = words[(word + 1) % words.length];
  u.a.value = hero ? words[word].col : grounds[n]; u.ta.value = hero && words[word].tex || none;
  if (spread) { u.b.value = next.col; u.tb.value = next.tex || none; u.r.value = spread * spread * (3 - 2 * spread); }
  else {
    u.b.value = grounds[n + 1]; u.tb.value = none; u.r.value = sum - n;
    if (sum - n < .015) { (hero ? me.localToWorld(P.set(0, 1.9, 0)) : panel.localToWorld(P.set(0, 1.5, 0))).project(cam); u.o.value.set(P.x / 2 + .5, P.y / 2 + .5); }
  }
  u.w.value = W; u.t.value = t;
  renderer.render(scene, cam);
}
// draw everything once, unseen, so nothing has to be prepared mid-scroll
{
  const all = [me, lap, field, card, proof], was = all.map(g => g.visible);
  all.forEach(g => { g.visible = true; }); renderer.compile(scene, cam); texes.forEach(x => renderer.initTexture(x));
  renderer.render(scene, cam); all.forEach((g, i) => { g.visible = was[i]; });
}
paint();
document.fonts?.load('900 100px Archivo').then(() => letter(true));
// one canvas, two places: the story and the contact section
const endView = document.getElementById('endview'), home = canvas.parentNode, contact = document.getElementById('contact');

/* Scroll position is read from the page itself on every frame, so late loading or resizing can't leave it out of step */
const links = [...document.querySelectorAll('.jump a')];
let at = -1, was = 0, here = -1;
const drive = () => {
  const now = performance.now(), gap = now - was; was = now;
  const goal = gsap.utils.clamp(0, 7, -story.getBoundingClientRect().top / (story.offsetHeight / 8));
  at = calm || at < 0 || gap > 400 ? goal : at + (goal - at) * (1 - Math.exp(-gap * .007));
  if (Math.abs(goal - at) < .0005) at = goal;
  tl.time(at);
  const n = Math.floor((at + .55) / 2) - 1;
  if (n !== here) { here = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  const b = contact.getBoundingClientRect(), top = story.getBoundingClientRect().bottom > 0, end = !top && b.top < innerHeight;
  if (end !== ending && (end || top)) { ending = end; (end ? endView : home).append(canvas); size(); }
  if (!calm) { const p = clamp((innerHeight * .75 - b.top) / (b.height - innerHeight * .25)); E.t += (p - E.t) * (1 - Math.exp(-gap * .006)); }
};
gsap.ticker.add(drive);
canvas.addEventListener('webglcontextlost', () => { gsap.ticker.remove(drive); tl.revert(); story.removeAttribute('style'); document.documentElement.classList.remove('gl'); });
document.getElementById('cp').addEventListener('click', () => { clock = 0; }); // he waves back
new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null)).observe(canvas);
drive(); document.documentElement.classList.add('on');
