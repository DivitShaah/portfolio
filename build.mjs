import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('dist/lib', { recursive: true });
for (const f of ['index.html', 'scene.js', 'img']) cpSync(f, 'dist/' + f, { recursive: true });
const m = 'node_modules/';
cpSync(m + 'three/build/three.module.min.js', 'dist/lib/three.module.min.js');
cpSync(m + 'three/examples/jsm/geometries/RoundedBoxGeometry.js', 'dist/lib/RoundedBoxGeometry.js');
cpSync(m + 'three/examples/jsm/environments/RoomEnvironment.js', 'dist/lib/RoomEnvironment.js');
cpSync(m + 'three/LICENSE', 'dist/lib/three-LICENSE.txt');
cpSync(m + 'gsap/dist/gsap.min.js', 'dist/lib/gsap.min.js');
