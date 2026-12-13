import * as THREE from 'three';
import { createStudioEnvironment } from './three/studio';
import { buildModel, MODEL_META, type ModelId } from './three/models';

const params = new URLSearchParams(location.search);
const id = (params.get('model') ?? 'staph') as ModelId;
const view = params.get('view') ?? 'front';
const pass = params.get('pass') ?? 'beauty';
const size = Number(params.get('size') ?? 1024);

if (pass === 'silhouette') document.body.classList.add('silhouette');

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: pass !== 'silhouette', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(size, size, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
if (pass === 'silhouette') renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
if (pass === 'silhouette') scene.background = new THREE.Color(0x000000);

const model = buildModel(id);
scene.add(model);


const debug = params.get('debug');
if (debug === 'normal' || debug === 'wire') {
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.material = debug === 'normal'
        ? new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })
        : new THREE.MeshBasicMaterial({ color: 0x88ffaa, wireframe: true });
    }
  });
}

// 统一尺寸与居中
const box = new THREE.Box3().setFromObject(model);
const center = box.getCenter(new THREE.Vector3());
model.position.sub(center);
const sizeV = box.getSize(new THREE.Vector3());
const maxDim = Math.max(sizeV.x, sizeV.y, sizeV.z);

const camDist = maxDim * 4;
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, camDist * 6);
const frustum = maxDim * 0.62;
const aspect = window.innerWidth / Math.max(1, window.innerHeight);
camera.left = -frustum * aspect;
camera.right = frustum * aspect;
camera.top = frustum;
camera.bottom = -frustum;
if (window.innerWidth > 900) model.position.x -= maxDim * 0.1;
if (view === 'front') {
  camera.position.set(0, 0, camDist);
  camera.up.set(0, 1, 0);
} else if (view === 'side') {
  camera.position.set(camDist, 0, 0);
  camera.up.set(0, 1, 0);
} else if (view === 'top') {
  camera.position.set(0, camDist, 0);
  camera.up.set(0, 0, -1);
} else {
  camera.position.set(camDist * 0.68, camDist * 0.5, camDist * 0.68);
  camera.up.set(0, 1, 0);
}
camera.lookAt(0, 0, 0);
camera.updateProjectionMatrix();

if (pass === 'beauty') {
  const env = createStudioEnvironment(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.95;

  const key = new THREE.DirectionalLight(0xfff7e8, 3.4);
  key.position.set(4, 6, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe8ff, 2.6);
  rim.position.set(-6, 3, -5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe7cf, 0.8);
  fill.position.set(0, -4, 5);
  scene.add(fill);

  const hemi = new THREE.HemisphereLight(0xdfeee4, 0x1a201c, 0.7);
  scene.add(hemi);
} else {
  // 剪影：统一纯白，关闭光影
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    }
  });
}

renderer.render(scene, camera);

// 允许页面内切换参数时重绘
(window as any).__render = () => renderer.render(scene, camera);
(window as any).__meta = { id, view, ...MODEL_META[id], bbox: sizeV.toArray() };
(window as any).__ready = true;
document.title = `${MODEL_META[id].zh} · ${view} · ${pass}`;
