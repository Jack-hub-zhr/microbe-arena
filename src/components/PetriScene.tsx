/**
 * PetriScene —— 培养皿三维场景（形态由性状驱动）
 * ---------------------------------------------------------------
 * 与旧版的差别：
 *  · 细胞不再统一是「带颜色的球」，而是按性状生成长宽比、螺旋、伪足等形态；
 *  · 每种形态都有真实参照（球菌 / 杆菌 / 螺旋菌 / 变形虫 / 捕食性鞭毛虫）；
 *  · 多细胞体按路线长成空心球（团藻）、扁平盘（动物 / 扁盘）、漏斗（海绵）；
 *  · 保留昼夜光照、干预落位环、拾取与轨道控制；WebGL 失败由上层切 2D。
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FinishShader, createAgarBump, createBenchTexture, createStudioEnvironment } from '../three/studio';
import { CELL_ROLES } from '../engine/Simulation';
import { ROUTES } from '../engine/lineages';
import { STRATEGY_COLOR } from './ui/Kit';
import type { Simulation } from '../engine/Simulation';
import type { Agent, SimEffect } from '../engine/types';
import { bodyRadius, flagellaCount, formOf } from '../content/morphology';

export type ToolId = 'inspect' | 'feed' | 'mutate' | 'stress';

interface Props {
  engine: Simulation;
  toolRef: React.MutableRefObject<ToolId>;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onError?: () => void;
}

const DISH_R = 9.6;
/** 视觉放大倍率：真实比例下细胞只有针尖大 */
const CELL_VIS = 5.2;
const MAX_CELLS = 700;
const MAX_FOOD = 420;
const MAX_DETRITUS = 420;
const MAX_RINGS = 24;

const ROUTE_COLORS: Record<string, string> = {
  myxomycete: ROUTES.myxomycete.hue,
  volvocine: ROUTES.volvocine.hue,
  animal: ROUTES.animal.hue,
};

/* ───────── 程序化几何 ───────── */

function makeBlob(detail: number, amp: number, flatten = 0.78): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.1 + v.y * 2.3) * Math.cos(v.z * 2.7) * 0.6 +
      Math.sin(v.y * 5.3 + v.z * 1.7) * 0.4;
    const k = 1 + n * amp;
    pos.setXYZ(i, v.x * k, v.y * k * flatten, v.z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeCapsule(): THREE.BufferGeometry {
  const geo = new THREE.CapsuleGeometry(0.52, 1.7, 6, 14);
  geo.rotateZ(Math.PI / 2); // 长轴对齐 X
  return geo;
}

function makeHelix(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const turns = 3.2;
  const len = 3.4;
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const a = t * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(-len / 2 + t * len, Math.cos(a) * 0.34, Math.sin(a) * 0.34));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 96, 0.23, 8, false);
}

function makeAmoeba(): THREE.BufferGeometry {
  return makeBlob(3, 0.26, 0.42);
}

/* ───────── 纹理 ───────── */

function createAgarTexture(size: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const R = size / 2;
  const grad = ctx.createRadialGradient(R, R * 0.9, R * 0.04, R, R, R);
  grad.addColorStop(0, '#3a6a4c');
  grad.addColorStop(0.38, '#274c39');
  grad.addColorStop(0.74, '#173427');
  grad.addColorStop(1, '#0a1a13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 22;
    d[i] = Math.max(0, Math.min(255, d[i] + n * 0.6));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.7));
  }
  ctx.putImageData(img, 0, 0);

  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const r = (i / 22) * R * 0.96 + Math.random() * 6;
    ctx.beginPath();
    ctx.arc(R, R, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(150, 210, 170, ${0.01 + Math.random() * 0.014})`;
    ctx.lineWidth = 1 + Math.random() * 2.2;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSheenTexture(size: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size * 0.34, size * 0.3, 0, size * 0.34, size * 0.3, size * 0.46);
  g.addColorStop(0, 'rgba(220, 245, 235, 0.5)');
  g.addColorStop(0.4, 'rgba(160, 220, 200, 0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const EFFECT_STYLE: Record<SimEffect['type'], { color: number; scale: number; life: number }> = {
  feed: { color: 0xb4e05a, scale: 2.2, life: 1.0 },
  smite: { color: 0xc4603f, scale: 4.6, life: 1.2 },
  mutate: { color: 0x9f7bd8, scale: 1.9, life: 1.0 },
  cannibal: { color: 0xc4603f, scale: 2.4, life: 1.0 },
  plague: { color: 0xc4603f, scale: 11, life: 1.6 },
  alien: { color: 0x4fd6c0, scale: 9, life: 1.6 },
  spore: { color: 0xcbae7e, scale: 3.0, life: 1.3 },
  earth: { color: 0xd8c68a, scale: 15, life: 2.2 },
};

export default function PetriScene({ engine, toolRef, selectedId, onSelect, onError }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const onErrorRef = useRef(onError);
  selectedRef.current = selectedId;
  onSelectRef.current = onSelect;
  onErrorRef.current = onError;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    try {

    const S = DISH_R / engine.config.radius;

    /* ── 渲染器 / 场景 / 相机 ── */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setSize(mount.clientWidth || 1, mount.clientHeight || 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 软件渲染（SwiftShader / llvmpipe）直接降档，避免把 GPU 进程拖死
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '') : '';
    const softwareGL = /swiftshader|llvmpipe|software|basic render/i.test(gpuName);
    if (softwareGL) {
      renderer.shadowMap.enabled = false;
      renderer.setPixelRatio(1);
    }

    mount.appendChild(renderer.domElement);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('[PetriScene] WebGL 上下文丢失，切换到 2D');
      onErrorRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const bgDay = new THREE.Color(0x0d1b18);
    const bgNight = new THREE.Color(0x05090b);
    const bgCurrent = bgDay.clone();
    scene.background = bgCurrent;
    const fog = new THREE.Fog(0x0d1b18, 36, 82);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(40, (mount.clientWidth || 1) / (mount.clientHeight || 1), 0.1, 220);
    const camParam = parseFloat(new URLSearchParams(window.location.search).get('cam') ?? '');
    const camScale = Number.isFinite(camParam) ? Math.max(0.14, Math.min(1.6, camParam)) : 1;
    camera.position.set(0, 17 * camScale, 25 * camScale);

    const fitCamera = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      const aspect = w / h;
      const portrait = aspect < 0.95;
      const k = portrait ? Math.min(1.66, 0.82 / Math.max(0.46, aspect)) : 1;
      camera.position.set(0, 17.5 * k * camScale, 25 * k * camScale);
      camera.updateProjectionMatrix();
    };
    fitCamera();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.minDistance = 4;
    controls.maxDistance = 120;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0, 0);
    controls.update();

    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;

    /* ── 胶片：Bloom 只在最亮处溢一点，收尾加暗角与颗粒 ── */
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.55, 0.86);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const finishPass = new ShaderPass(FinishShader);
    composer.addPass(finishPass);

    /* ── 灯光：一主一辅一轮廓，模拟微距影棚 ── */
    const hemi = new THREE.HemisphereLight(0xbfe8e2, 0x050a06, 0.55);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dd, 2.0);
    key.position.set(-11, 24, 13);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 90;
    key.shadow.camera.left = -26;
    key.shadow.camera.right = 26;
    key.shadow.camera.top = 26;
    key.shadow.camera.bottom = -26;
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.018;
    key.shadow.radius = 4;
    scene.add(key);

    const spot = new THREE.SpotLight(0xe9fff6, 320, 80, Math.PI * 0.3, 0.95, 2);
    spot.position.set(2, 30, 4);
    spot.target.position.set(0, 0, 0);
    spot.castShadow = false;
    scene.add(spot);
    scene.add(spot.target);

    const rim = new THREE.DirectionalLight(0x9fd4ff, 1.5);
    rim.position.set(-16, 7, -14);
    scene.add(rim);

    const fill = new THREE.PointLight(0x9fd8a8, 18, 40, 2);
    fill.position.set(6, 4, 8);
    scene.add(fill);

    /* ── 台面：深色石材，接住接触阴影 ── */
    const benchTexture = createBenchTexture(1024);
    benchTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const benchMat = new THREE.MeshPhysicalMaterial({
      map: benchTexture,
      color: 0xffffff,
      roughness: 0.46,
      metalness: 0.18,
      clearcoat: 0.5,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.9,
    });
    const bench = new THREE.Mesh(new THREE.CircleGeometry(38, 96), benchMat);
    bench.rotation.x = -Math.PI / 2;
    bench.position.y = -0.9;
    bench.receiveShadow = true;
    scene.add(bench);

    // 假接触阴影：在真实阴影外再压一圈，皿底不会「浮」在桌面上
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 256;
    contactCanvas.height = 256;
    const cctx = contactCanvas.getContext('2d')!;
    const cg = cctx.createRadialGradient(128, 128, 60, 128, 128, 128);
    cg.addColorStop(0, 'rgba(0,0,0,.72)');
    cg.addColorStop(0.72, 'rgba(0,0,0,.34)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = cg;
    cctx.fillRect(0, 0, 256, 256);
    const contactTex = new THREE.CanvasTexture(contactCanvas);
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.9 }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -0.895;
    scene.add(contact);

    /* ── 培养皿：琼脂、玻璃壁、皿沿 ── */
    const agarBump = createAgarBump(512);
    agarBump.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const agarTexture = createAgarTexture(1024);
    agarTexture.colorSpace = THREE.SRGBColorSpace;
    agarTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const agarMat = new THREE.MeshPhysicalMaterial({
      map: agarTexture,
      bumpMap: agarBump,
      bumpScale: 0.55,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.26,
      sheen: 0.4,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#cfe8b8'),
      envMapIntensity: 1.15,
    });
    const agar = new THREE.Mesh(new THREE.CircleGeometry(DISH_R, 192), agarMat);
    agar.rotation.x = -Math.PI / 2;
    agar.position.y = 0.001;
    agar.receiveShadow = true;
    scene.add(agar);

    // 琼脂边缘的弯月面：真实皿里最亮的一圈水线
    const meniscusMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9f2df,
      roughness: 0.05,
      metalness: 0,
      transparent: true,
      opacity: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const meniscus = new THREE.Mesh(new THREE.RingGeometry(DISH_R - 0.42, DISH_R - 0.02, 160), meniscusMat);
    meniscus.rotation.x = -Math.PI / 2;
    meniscus.position.y = 0.02;
    meniscus.renderOrder = 2;
    scene.add(meniscus);

    const sheenTexture = createSheenTexture(512);
    const sheen = new THREE.Mesh(
      new THREE.CircleGeometry(DISH_R * 0.995, 96),
      new THREE.MeshBasicMaterial({
        map: sheenTexture,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sheen.rotation.x = -Math.PI / 2;
    sheen.position.set(-1.8, 0.012, -2.4);
    scene.add(sheen);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(DISH_R + 0.55, DISH_R + 0.82, 0.66, 128),
      new THREE.MeshPhysicalMaterial({
        color: 0x070b09,
        roughness: 0.42,
        metalness: 0.55,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.3,
      }),
    );
    base.position.y = -0.43;
    base.receiveShadow = true;
    base.castShadow = true;
    scene.add(base);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f7ef,
      roughness: 0.035,
      metalness: 0,
      transmission: 0.96,
      thickness: 0.85,
      ior: 1.48,
      attenuationColor: new THREE.Color('#d7f0e2'),
      attenuationDistance: 5,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 2.6,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(DISH_R + 0.26, DISH_R + 0.26, 1.7, 160, 1, true), glassMat);
    wall.position.y = 0.8;
    wall.renderOrder = 3;
    scene.add(wall);

    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2fff8,
      roughness: 0.02,
      transmission: 0.45,
      thickness: 0.5,
      ior: 1.5,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 3,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    });
    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(DISH_R + 0.26, 0.075, 18, 160), rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 1.63;
    rimMesh.renderOrder = 4;
    scene.add(rimMesh);

    const bottomGlass = new THREE.Mesh(new THREE.CylinderGeometry(DISH_R + 0.26, DISH_R + 0.26, 0.07, 160), glassMat);
    bottomGlass.position.y = -0.02;
    bottomGlass.renderOrder = 2;
    scene.add(bottomGlass);

    // 皿壁上的冷凝水珠：点的光会把它们点亮，玻璃立刻有了「用过的」质感
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      transmission: 0.8,
      thickness: 0.2,
      ior: 1.33,
      transparent: true,
      opacity: 0.9,
      envMapIntensity: 2.4,
      clearcoat: 1,
    });
    const DROPS = 110;
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), dropMat, DROPS);
    const dropDummy = new THREE.Object3D();
    for (let i = 0; i < DROPS; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rr = DISH_R + 0.265;
      const yy = 0.16 + Math.random() * 1.32;
      const sc = 0.022 + Math.pow(Math.random(), 2.4) * 0.07;
      dropDummy.position.set(Math.cos(ang) * rr, yy, Math.sin(ang) * rr);
      dropDummy.scale.set(sc * (1 + Math.random() * 0.8), sc, sc);
      dropDummy.rotation.set(0, -ang, 0);
      dropDummy.updateMatrix();
      drops.setMatrixAt(i, dropDummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    drops.renderOrder = 5;
    scene.add(drops);

    /* ── 空气里的微尘：给画面一点景深和体积感 ── */
    const dustCanvas = document.createElement('canvas');
    dustCanvas.width = 64;
    dustCanvas.height = 64;
    const dctx = dustCanvas.getContext('2d')!;
    const dg = dctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    dg.addColorStop(0, 'rgba(235,255,244,.9)');
    dg.addColorStop(0.35, 'rgba(210,240,225,.35)');
    dg.addColorStop(1, 'rgba(210,240,225,0)');
    dctx.fillStyle = dg;
    dctx.fillRect(0, 0, 64, 64);
    const dustTex = new THREE.CanvasTexture(dustCanvas);
    const dustCount = 260;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = Math.sqrt(Math.random()) * 16;
      const a = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = 0.4 + Math.pow(Math.random(), 1.7) * 7.5;
      dustPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.085,
      map: dustTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      color: 0xdff6e8,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    /* ── 四种基础形态：球菌 / 杆菌 / 螺旋菌 / 变形虫 ── */
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0,
      transmission: 0.22,
      thickness: 1.1,
      ior: 1.36,
      attenuationColor: new THREE.Color('#bfe6c4'),
      attenuationDistance: 3.2,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      iridescence: 0.28,
      iridescenceIOR: 1.32,
      iridescenceThicknessRange: [120, 380],
      envMapIntensity: 1.35,
      sheen: 0.7,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color('#d9f3cf'),
    });

    const makeCellMesh = (geo: THREE.BufferGeometry, cap: number) => {
      const mesh = new THREE.InstancedMesh(geo, bodyMat, cap);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      scene.add(mesh);
      return mesh;
    };

    const coccusMesh = makeCellMesh(makeBlob(2, 0.09, 0.86), MAX_CELLS);
    const rodMesh = makeCellMesh(makeCapsule(), MAX_CELLS);
    const helixMesh = makeCellMesh(makeHelix(), 160);
    const amoebaMesh = makeCellMesh(makeAmoeba(), 220);
    const pickTargets: THREE.InstancedMesh[] = [coccusMesh, rodMesh, helixMesh, amoebaMesh];

    /* ── 附属结构 ── */
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0xdcf3ef,
      roughness: 0.45,
      transparent: true,
      opacity: 0.58,
    });
    const flagMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.9, 5), flagMat, 2600);
    flagMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flagMesh.frustumCulled = false;
    scene.add(flagMesh);

    const ciliaMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.026, 0.34, 4),
      new THREE.MeshStandardMaterial({ color: 0xd9f5ee, roughness: 0.5, transparent: true, opacity: 0.5 }),
      1600,
    );
    ciliaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ciliaMesh.frustumCulled = false;
    scene.add(ciliaMesh);

    const tentacleMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.07, 1.2, 5),
      new THREE.MeshStandardMaterial({
        color: 0xe8a486,
        emissive: 0xc4603f,
        emissiveIntensity: 0.24,
        roughness: 0.4,
        transparent: true,
        opacity: 0.9,
      }),
      900,
    );
    tentacleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tentacleMesh.frustumCulled = false;
    scene.add(tentacleMesh);

    const shellMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1.35, 1),
      new THREE.MeshStandardMaterial({
        color: 0xdff1ea,
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 2,
      }),
      300,
    );
    shellMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    shellMesh.frustumCulled = false;
    shellMesh.renderOrder = 1;
    scene.add(shellMesh);

    const symbiontMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0x8fd0a8, roughness: 0.3, clearcoat: 0.6, emissive: 0x1d4a2a, emissiveIntensity: 0.4 }),
      260,
    );
    symbiontMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    symbiontMesh.frustumCulled = false;
    scene.add(symbiontMesh);

    const eyeMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x2a2016, roughness: 0.3, emissive: 0x6a3a1e, emissiveIntensity: 0.6 }),
      220,
    );
    eyeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    eyeMesh.frustumCulled = false;
    scene.add(eyeMesh);

    /* ── 食物 / 碎屑 ── */
    const foodMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xc9e88a, emissive: 0x4b6f22, emissiveIntensity: 0.55, roughness: 0.5 }),
      MAX_FOOD,
    );
    foodMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    foodMesh.frustumCulled = false;
    scene.add(foodMesh);

    const detritusMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x6b5540, roughness: 0.95 }),
      MAX_DETRITUS,
    );
    detritusMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    detritusMesh.frustumCulled = false;
    scene.add(detritusMesh);

    /* ── 多细胞体 ── */
    const MAX_LINKS = 2400;
    const linkPos = new Float32Array(MAX_LINKS * 6);
    const linkCol = new Float32Array(MAX_LINKS * 6);
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPos, 3));
    linkGeo.setAttribute('color', new THREE.BufferAttribute(linkCol, 3));
    const links = new THREE.LineSegments(
      linkGeo,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    links.frustumCulled = false;
    scene.add(links);

    const colonyShell = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 26, 18),
      new THREE.MeshPhysicalMaterial({
        color: 0x9ad7a4,
        roughness: 0.12,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        clearcoat: 1,
        side: THREE.DoubleSide,
      }),
      40,
    );
    colonyShell.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    colonyShell.frustumCulled = false;
    colonyShell.renderOrder = 2;
    scene.add(colonyShell);

    const colonyDisc = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1, 1, 0.16, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xd9a08c,
        roughness: 0.3,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        clearcoat: 0.6,
      }),
      40,
    );
    colonyDisc.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    colonyDisc.frustumCulled = false;
    colonyDisc.renderOrder = 2;
    scene.add(colonyDisc);

    const colonyFunnel = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.55, 1, 1, 26, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xd3c3a0,
        roughness: 0.35,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      24,
    );
    colonyFunnel.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    colonyFunnel.frustumCulled = false;
    colonyFunnel.renderOrder = 2;
    scene.add(colonyFunnel);

    const fruitingMesh = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.22, 0.4, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xd8b06a, emissive: 0x6a4416, emissiveIntensity: 0.35, roughness: 0.55 }),
      24,
    );
    fruitingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fruitingMesh.frustumCulled = false;
    scene.add(fruitingMesh);

    /* ── 选中环与特效环 ── */
    const selectRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.05, 10, 56),
      new THREE.MeshBasicMaterial({ color: 0xb4e05a, transparent: true, opacity: 0.95 }),
    );
    selectRing.rotation.x = Math.PI / 2;
    selectRing.visible = false;
    scene.add(selectRing);

    const ringGeo = new THREE.RingGeometry(0.88, 1, 64);
    const ringPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; t0: number; life: number; scale: number }[] = [];
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      ringPool.push({ mesh, mat, t0: 0, life: 1, scale: 1 });
    }
    let ringCursor = 0;
    const spawnRing = (x: number, y: number, color: number, scale: number, life: number) => {
      const r = ringPool[ringCursor];
      ringCursor = (ringCursor + 1) % MAX_RINGS;
      r.mesh.position.set(x, 0.09, y);
      r.mesh.visible = true;
      r.mat.color.setHex(color);
      r.t0 = performance.now();
      r.life = life;
      r.scale = scale;
    };

    /* ── 交互 ── */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const agarPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    const instanceMap = new Map<THREE.InstancedMesh, (number | null)[]>();

    const setPointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const tool = toolRef.current;

      if (tool === 'inspect') {
        const hits = raycaster.intersectObjects(pickTargets, false);
        for (const hit of hits) {
          if (hit.instanceId === undefined) continue;
          const mesh = hit.object as THREE.InstancedMesh;
          const id = instanceMap.get(mesh)?.[hit.instanceId];
          if (id !== undefined && id !== null) {
            onSelectRef.current(id);
            return;
          }
        }
        onSelectRef.current(null);
        return;
      }

      if (!raycaster.ray.intersectPlane(agarPlane, hitPoint)) return;
      if (Math.hypot(hitPoint.x, hitPoint.z) > DISH_R) return;
      const wx = hitPoint.x / S;
      const wy = hitPoint.z / S;
      if (tool === 'feed') engine.godFeed(wx, wy);
      else if (tool === 'mutate') engine.godMutate(wx, wy);
      else if (tool === 'stress') engine.godSmite(wx, wy);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    /* ── 自适应画质 ── */
    const qParam = new URLSearchParams(window.location.search).get('q');
    const pinned = qParam === 'high' ? 2 : qParam === 'low' ? 0 : null;
    let quality = softwareGL ? 1 : 2;
    let frameAcc = 0;
    let frameCount = 0;

    const applyQuality = () => {
      const dpr = window.devicePixelRatio || 1;
      if (quality === 2) {
        renderer.setPixelRatio(Math.min(dpr, 1.6));
        renderer.shadowMap.enabled = true;
        key.castShadow = true;
        drops.visible = true;
        dust.visible = true;
        bodyMat.transmission = 0.22;
        glassMat.transmission = 0.96;
        glassMat.opacity = 1;
        bodyMat.needsUpdate = true;
        glassMat.needsUpdate = true;
      } else if (quality === 1) {
        renderer.setPixelRatio(Math.min(dpr, 1));
        renderer.shadowMap.enabled = false;
        key.castShadow = false;
        drops.visible = false;
        dust.visible = false;
        bodyMat.transmission = 0;
        glassMat.transmission = 0.28;
        glassMat.opacity = 0.3;
        bodyMat.needsUpdate = true;
        glassMat.needsUpdate = true;
      } else {
        renderer.setPixelRatio(0.62);
        renderer.shadowMap.enabled = false;
        key.castShadow = false;
        sheen.visible = false;
        drops.visible = false;
        dust.visible = false;
      }
      composer.setPixelRatio(renderer.getPixelRatio());
      renderer.shadowMap.needsUpdate = true;
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      fitCamera();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();
    if (softwareGL) applyQuality();

    /* ── 每帧 ── */
    const dummy = new THREE.Object3D();
    const colorTmp = new THREE.Color();
    const roleColor = new THREE.Color();
    const UP = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const quatV = new THREE.Quaternion();
    let raf = 0;
    let lastTime = performance.now();

    const frame = () => {
      raf = requestAnimationFrame(frame);
      try {
      const now = performance.now();
      const t = now / 1000;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      /* 光照随昼夜变化 */
      const light = engine.light;
      key.intensity = 0.8 + light * 1.7;
      hemi.intensity = 0.28 + light * 0.42;
      rim.intensity = 0.45 + light * 1.35;
      fill.intensity = 6 + light * 16;
      spot.intensity = 160 + light * 520;
      bgCurrent.copy(bgNight).lerp(bgDay, light);
      scene.background = bgCurrent;
      fog.color.copy(bgCurrent);
      agarMat.emissive.setRGB(0.015 * light, 0.04 * light, 0.025 * light);
      (sheen.material as THREE.MeshBasicMaterial).opacity = 0.14 + light * 0.36;

      /* 复位计数 */
      const counts = { coccus: 0, rod: 0, helix: 0, amoeba: 0, flag: 0, cilia: 0, tent: 0, shell: 0, symb: 0, eye: 0 };
      const maps: Record<string, (number | null)[]> = {
        coccus: new Array(MAX_CELLS).fill(null),
        rod: new Array(MAX_CELLS).fill(null),
        helix: new Array(160).fill(null),
        amoeba: new Array(220).fill(null),
      };
      const agents = engine.agents;

      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (!a.alive) continue;
        const form = formOf(a);
        const base = bodyRadius(a) * S * CELL_VIS * 1.35;
        const dirRad = Math.atan2(a.vy, a.vx);
        const bob = Math.sin(t * 1.7 + a.id * 1.4) * 0.008;
        const y = base * 0.42 + 0.02 + bob;

        // 颜色：生态位 / 职能 / 外星物种
        if (a.alien) colorTmp.set('#4fd6c0');
        else if (a.role) {
          roleColor.set(CELL_ROLES[a.role].color);
          colorTmp.setHSL(a.genome.hue / 360, 0.3, 0.55).lerp(roleColor, 0.5);
        } else colorTmp.setHSL(a.genome.hue / 360, 0.32, 0.55).lerp(new THREE.Color(STRATEGY_COLOR[a.strategy]), 0.55);

        let mesh: THREE.InstancedMesh;
        let idx: number;
        if (form === 'amoeba' && counts.amoeba < 220) {
          mesh = amoebaMesh;
          idx = counts.amoeba++;
          dummy.position.set(a.x * S, y * 0.5, a.y * S);
          dummy.rotation.set(0, -dirRad + Math.sin(t * 0.8 + a.id) * 0.2, 0);
          dummy.scale.setScalar(base * (a.dormant ? 0.62 : 1));
        } else if (form === 'spirillum' && counts.helix < 160) {
          mesh = helixMesh;
          idx = counts.helix++;
          dummy.position.set(a.x * S, y * 0.55, a.y * S);
          dummy.rotation.set(0, -dirRad, 0);
          dummy.scale.setScalar(base * 0.62);
        } else if ((form === 'rod' || form === 'predator') && counts.rod < MAX_CELLS) {
          mesh = rodMesh;
          idx = counts.rod++;
          const squat = form === 'predator' ? 0.78 : 1;
          dummy.position.set(a.x * S, y, a.y * S);
          dummy.rotation.set(0, -dirRad, 0);
          dummy.scale.set(base * (a.dormant ? 0.62 : 1) * squat, base * 0.78 * squat, base * 0.78 * squat);
        } else {
          if (counts.coccus >= MAX_CELLS) continue;
          mesh = coccusMesh;
          idx = counts.coccus++;
          dummy.position.set(a.x * S, y, a.y * S);
          dummy.rotation.set(0, -dirRad, 0);
          dummy.scale.setScalar(base * (a.dormant ? 0.62 : 1) * (a.role === 'core' ? 1.12 : 1));
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(idx, colorTmp);
        maps[form === 'spirillum' ? 'helix' : form === 'amoeba' ? 'amoeba' : form === 'rod' || form === 'predator' ? 'rod' : 'coccus'][idx] = a.id;

        /* 鞭毛 */
        const nFlag = flagellaCount(a);
        if (nFlag && counts.flag + nFlag < 2600) {
          const back = -dirRad;
          for (let k = 0; k < nFlag; k++) {
            const lateral = (k - (nFlag - 1) / 2) * base * 0.34;
            const sway = Math.sin(t * 7 + k * 1.4 + a.id) * 0.22;
            const bx = a.x * S - Math.cos(dirRad) * base * (form === 'rod' ? 1.05 : 0.9);
            const bz = a.y * S - Math.sin(dirRad) * base * (form === 'rod' ? 1.05 : 0.9);
            dirV.set(Math.cos(back + sway), 0.15, Math.sin(back + sway)).normalize();
            quatV.setFromUnitVectors(UP, dirV);
            dummy.position.set(bx - Math.sin(dirRad) * lateral, y, bz + Math.cos(dirRad) * lateral);
            dummy.quaternion.copy(quatV);
            dummy.scale.set(base * 0.42, base * (form === 'predator' ? 2.4 : 1.5), base * 0.42);
            dummy.updateMatrix();
            flagMesh.setMatrixAt(counts.flag++, dummy.matrix);
          }
        }

        /* 纤毛 */
        if (a.genome.organelles.includes('cilia') && counts.cilia + 8 < 1600) {
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + a.id;
            const wob = Math.sin(t * 9 + k + a.id) * 0.4;
            dirV.set(Math.cos(ang) * 0.55, 1, Math.sin(ang) * 0.55 + wob * 0.2).normalize();
            quatV.setFromUnitVectors(UP, dirV);
            dummy.position.set(a.x * S + Math.cos(ang) * base * 0.72, y + base * 0.2, a.y * S + Math.sin(ang) * base * 0.72);
            dummy.quaternion.copy(quatV);
            dummy.scale.set(base * 0.28, base * 0.55, base * 0.28);
            dummy.updateMatrix();
            ciliaMesh.setMatrixAt(counts.cilia++, dummy.matrix);
          }
        }

        /* 触手 */
        if (a.genome.organelles.includes('tentacle') && counts.tent + 5 < 900) {
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + a.id * 0.6 + t * 0.4;
            dirV.set(Math.cos(ang), 0.25, Math.sin(ang)).normalize();
            quatV.setFromUnitVectors(UP, dirV);
            dummy.position.set(a.x * S + Math.cos(ang) * base * 0.8, y + base * 0.35, a.y * S + Math.sin(ang) * base * 0.8);
            dummy.quaternion.copy(quatV);
            dummy.scale.set(base * 0.3, base * 0.95, base * 0.3);
            dummy.updateMatrix();
            tentacleMesh.setMatrixAt(counts.tent++, dummy.matrix);
          }
        }

        /* 外壳 */
        if (a.genome.organelles.includes('shell') && counts.shell < 300) {
          dummy.position.set(a.x * S, y, a.y * S);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(base * 1.12);
          dummy.updateMatrix();
          shellMesh.setMatrixAt(counts.shell++, dummy.matrix);
        }

        /* 内共生体：宿主内的一颗共生小球（两层膜用两层球近似） */
        if (a.genome.organelles.includes('mitochondria') && a.genome.organelles.includes('chloroplast') && counts.symb < 260) {
          dummy.position.set(a.x * S + Math.cos(dirRad) * base * 0.28, y * 0.9, a.y * S + Math.sin(dirRad) * base * 0.28);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(base * 0.28);
          dummy.updateMatrix();
          symbiontMesh.setMatrixAt(counts.symb++, dummy.matrix);
        }

        /* 眼点 */
        if (a.genome.organelles.includes('eyespot') && counts.eye < 220) {
          dummy.position.set(a.x * S + Math.cos(dirRad) * base * 0.62, y + base * 0.3, a.y * S + Math.sin(dirRad) * base * 0.62);
          dummy.scale.setScalar(base * 0.13);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          eyeMesh.setMatrixAt(counts.eye++, dummy.matrix);
        }
      }

      coccusMesh.count = counts.coccus;
      rodMesh.count = counts.rod;
      helixMesh.count = counts.helix;
      amoebaMesh.count = counts.amoeba;
      flagMesh.count = counts.flag;
      ciliaMesh.count = counts.cilia;
      tentacleMesh.count = counts.tent;
      shellMesh.count = counts.shell;
      symbiontMesh.count = counts.symb;
      eyeMesh.count = counts.eye;
      for (const m of [coccusMesh, rodMesh, helixMesh, amoebaMesh, flagMesh, ciliaMesh, tentacleMesh, shellMesh, symbiontMesh, eyeMesh]) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      instanceMap.set(coccusMesh, maps.coccus);
      instanceMap.set(rodMesh, maps.rod);
      instanceMap.set(helixMesh, maps.helix);
      instanceMap.set(amoebaMesh, maps.amoeba);

      /* 食物 */
      let foodN = 0;
      let detN = 0;
      for (const f of engine.food) {
        if (f.dead) continue;
        const wob = 1 + Math.sin(t * 2.2 + f.x * 0.05) * 0.1;
        dummy.position.set(f.x * S, 0.05, f.y * S);
        dummy.rotation.set(f.born * 0.7, f.born * 1.3, 0);
        if (f.kind === 'detritus') {
          if (detN >= MAX_DETRITUS) continue;
          dummy.scale.setScalar(0.1 * wob);
          dummy.updateMatrix();
          detritusMesh.setMatrixAt(detN++, dummy.matrix);
        } else {
          if (foodN >= MAX_FOOD) continue;
          dummy.scale.setScalar(0.082 * wob);
          dummy.updateMatrix();
          foodMesh.setMatrixAt(foodN++, dummy.matrix);
        }
      }
      foodMesh.count = foodN;
      detritusMesh.count = detN;
      foodMesh.instanceMatrix.needsUpdate = true;
      detritusMesh.instanceMatrix.needsUpdate = true;

      /* 多细胞体 */
      let linkCount = 0;
      let shellN = 0;
      let discN = 0;
      let funnelN = 0;
      let fruitN = 0;
      for (const colony of engine.colonies.values()) {
        const members: Agent[] = [];
        colony.memberIds.forEach((id) => {
          const m = engine.agentById(id);
          if (m && m.alive) members.push(m);
        });
        if (members.length < 2) continue;
        let cx = 0;
        let cy = 0;
        for (const m of members) {
          cx += m.x;
          cy += m.y;
        }
        cx /= members.length;
        cy /= members.length;

        for (const m of members) {
          if (linkCount >= MAX_LINKS) break;
          const i6 = linkCount * 6;
          linkPos[i6] = cx * S;
          linkPos[i6 + 1] = 0.12;
          linkPos[i6 + 2] = cy * S;
          linkPos[i6 + 3] = m.x * S;
          linkPos[i6 + 4] = 0.12;
          linkPos[i6 + 5] = m.y * S;
          colorTmp.set(colony.route ? ROUTE_COLORS[colony.route] : '#7fc4c9');
          // 起点亮、终点暗，读起来像细胞质连接
          linkCol[i6] = colorTmp.r * 0.7;
          linkCol[i6 + 1] = colorTmp.g * 0.7;
          linkCol[i6 + 2] = colorTmp.b * 0.7;
          linkCol[i6 + 3] = colorTmp.r * 0.28;
          linkCol[i6 + 4] = colorTmp.g * 0.28;
          linkCol[i6 + 5] = colorTmp.b * 0.28;
          linkCount++;
        }

        const spread = 0.34 + members.length * 0.1;
        if (colony.route === 'volvocine' && shellN < 40) {
          // 团藻：空心球壳，细胞排在球面上
          dummy.position.set(cx * S, spread * 0.9 + 0.1, cy * S);
          dummy.rotation.set(0, t * 0.25 + colony.id, 0);
          dummy.scale.set(spread, spread, spread);
          dummy.updateMatrix();
          colonyShell.setMatrixAt(shellN++, dummy.matrix);
        } else if ((colony.route === 'animal' || colony.differentiated) && discN < 40) {
          const flat = colony.fruiting > 0.5 ? 0.22 : 0.4;
          dummy.position.set((cx + colony.swarmX * 10) * S, 0.16, (cy + colony.swarmY * 10) * S);
          dummy.rotation.set(0, t * 0.2, 0);
          dummy.scale.set(spread * 1.25, 1, spread * flat);
          dummy.updateMatrix();
          colonyDisc.setMatrixAt(discN++, dummy.matrix);
        }
        if (colony.route === 'myxomycete' && fruitN < 24) {
          dummy.position.set(cx * S, 0.2 + 0.3 + colony.fruiting * 0.3, cy * S);
          dummy.rotation.set(0, t * 0.2, 0);
          dummy.scale.set(1 + colony.fruiting * 0.8, 1 + colony.fruiting, 1 + colony.fruiting * 0.8);
          dummy.updateMatrix();
          fruitingMesh.setMatrixAt(fruitN++, dummy.matrix);
        }
        if (colony.route === 'animal' && members.length >= 5 && funnelN < 24) {
          dummy.position.set(cx * S, 0.4, cy * S);
          dummy.rotation.set(0, t * 0.2, 0);
          dummy.scale.set(spread * 1.2, spread * 1.6, spread * 1.2);
          dummy.updateMatrix();
          colonyFunnel.setMatrixAt(funnelN++, dummy.matrix);
        }
      }
      linkGeo.setDrawRange(0, linkCount * 2);
      linkGeo.attributes.position.needsUpdate = true;
      linkGeo.attributes.color.needsUpdate = true;
      colonyShell.count = shellN;
      colonyDisc.count = discN;
      colonyFunnel.count = funnelN;
      fruitingMesh.count = fruitN;
      for (const m of [colonyShell, colonyDisc, colonyFunnel, fruitingMesh]) m.instanceMatrix.needsUpdate = true;

      /* 选中环 */
      const sel = selectedRef.current;
      const selAgent = sel !== null ? engine.agentById(sel) : null;
      if (selAgent) {
        selectRing.visible = true;
        const s = bodyRadius(selAgent) * S * CELL_VIS * 2.1;
        selectRing.position.set(selAgent.x * S, 0.1, selAgent.y * S);
        selectRing.scale.setScalar(s * (1 + Math.sin(t * 4) * 0.05));
        (selectRing.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 4) * 0.25;
      } else {
        selectRing.visible = false;
      }

      /* 特效 */
      for (const e of engine.consumeEffects()) {
        const style = EFFECT_STYLE[e.type];
        if (style) spawnRing(e.x * S, e.y * S, style.color, style.scale, style.life);
      }
      for (const r of ringPool) {
        if (!r.mesh.visible) continue;
        const p = (now - r.t0) / 1000 / r.life;
        if (p >= 1) {
          r.mesh.visible = false;
          continue;
        }
        const ease = 1 - Math.pow(1 - p, 3);
        r.mesh.scale.setScalar(0.2 + ease * r.scale);
        r.mat.opacity = 0.85 * (1 - p) * (1 - p);
      }

      /* 画质自适应 */
      frameAcc += rawDt * 1000;
      frameCount++;
      if (frameCount >= 14 || frameAcc > 1400) {
        const avg = frameAcc / frameCount;
        if (pinned !== null) {
          if (quality !== pinned) {
            quality = pinned;
            applyQuality();
          }
        } else if (avg > 48 && quality > 0) {
          quality--;
          applyQuality();
        } else if (avg < 17 && quality < 2) {
          quality++;
          applyQuality();
        }
        frameAcc = 0;
        frameCount = 0;
      }

      controls.update();
      finishPass.uniforms.uTime.value = (now % 100000) / 1000;
      if (quality === 2) composer.render();
      else renderer.render(scene, camera);
      } catch (err) {
        cancelAnimationFrame(raf);
        console.error('[PetriScene] 渲染中断，切换到 2D', err);
        onErrorRef.current?.();
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envRT.dispose();
      composer.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      agarTexture.dispose();
      sheenTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    } catch (err) {
      console.error('[PetriScene] WebGL 初始化失败，切换到 2D', err);
      onErrorRef.current?.();
    }
  }, [engine, toolRef]);

  return <div ref={mountRef} className="absolute inset-0" />;
}