/**
 * 参考照片驱动的五个个体模型
 * ---------------------------------------------------------------
 * staph     金黄色葡萄球菌（葡萄串状群体，球心来自 SEM 轮廓拟合）
 * ecoli     大肠杆菌（胶囊体 + 周生鞭毛 + 菌毛）
 * spirillum 螺旋菌（三维螺旋管 + 双极鞭毛）
 * amoeba    大变形虫（轮廓由显微照片描摹后加厚成体积）
 * volvox    团藻（空心球 + 体细胞 + 子群体）
 */
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from '../../model-lab/contours.json';

export type ModelId = 'staph' | 'ecoli' | 'spirillum' | 'amoeba' | 'volvox';

export const MODEL_META: Record<ModelId, { zh: string; en: string; real: string; microns: string }> = {
  staph: { zh: '金黄色葡萄球菌', en: 'Staphylococcus aureus', real: '葡萄串状革兰氏阳性球菌', microns: '单球 ⌀0.6–1.0 μm' },
  ecoli: { zh: '大肠杆菌', en: 'Escherichia coli', real: '周生鞭毛的杆状细菌', microns: '2.0 × 0.5 μm' },
  spirillum: { zh: '螺旋菌', en: 'Spirillum volutans', real: '双极鞭毛的刚性螺旋菌', microns: '体长 5–10 μm' },
  amoeba: { zh: '大变形虫', en: 'Amoeba proteus', real: '叶状伪足与胞质环流', microns: '200–500 μm' },
  volvox: { zh: '团藻', en: 'Volvox sp.', real: '空心球状群体，内含子群体', microns: '球径 200–350 μm' },
};

function noiseTexture(size = 256, base = '#d9d2c2', dark = 'rgba(90,78,58,.35)'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.3 + Math.random() * 1.5;
    g.fillStyle = Math.random() < 0.55 ? dark : 'rgba(255,255,255,.28)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cellMaterial(color: number, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  const tex = noiseTexture(256, '#ffffff', 'rgba(0,0,0,.22)');
  return new THREE.MeshPhysicalMaterial({
    color,
    map: tex,
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.35,
    sheen: 0.55,
    sheenColor: new THREE.Color(0xfff4dc),
    sheenRoughness: 0.7,
    ...opts,
  });
}

/* ───────── 金黄色葡萄球菌：球心来自照片轮廓 ───────── */
function buildStaph(): THREE.Group {
  const group = new THREE.Group();
  const mat = cellMaterial(0xd9b97d, { roughness: 0.56, clearcoat: 0.4, sheenColor: new THREE.Color(0xfff0c8) });
  const geom = new THREE.SphereGeometry(1, 32, 24);
  geom.scale(1, 0.95, 0.98);

  const spheres = (data.staph.spheres as number[][]) ?? [];
  spheres.forEach(([x, y], i) => {
    const m = new THREE.Mesh(geom, mat);
    const layer = i % 3;
    m.position.set(x * 0.86, y * 0.86, (layer - 1) * 0.22 + Math.sin(i * 2.3) * 0.05);
    m.scale.setScalar(0.335 + Math.sin(i * 1.7) * 0.008);
    m.rotation.set(i * 0.7, i * 1.1, i * 0.5);
    group.add(m);
  });
  return group;
}

/* ───────── 大肠杆菌：胶囊 + 周生鞭毛 + 菌毛 ───────── */
function buildEcoli(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = cellMaterial(0xcfe0c6, { roughness: 0.5, clearcoat: 0.55 });
  bodyMat.map = null;
  bodyMat.needsUpdate = true;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.02, 10, 32), bodyMat);
  body.rotation.z = Math.PI / 2;
  group.add(body);

  const flagMat = new THREE.MeshPhysicalMaterial({
    color: 0xe7f4e4,
    roughness: 0.35,
    transmission: 0.2,
    thickness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  // 周生鞭毛：从体表伸出，向后拖成低幅螺旋
  const anchors = [
    [-0.7, 0.28, 0.12], [-0.25, -0.3, 0.14], [0.2, 0.3, -0.1],
    [0.62, -0.24, 0.16], [-0.55, 0.05, -0.3], [0.5, 0.18, 0.26],
  ];
  anchors.forEach(([x, y, z], i) => {
    const start = new THREE.Vector3(x, y, z);
    const dir = i % 3 === 0 ? 1 : -1;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 32; k++) {
      const t = k / 32;
      const a = t * Math.PI * 1.9 + i * 0.9;
      const spread = 0.35 + t * 0.55;
      pts.push(
        new THREE.Vector3(
          start.x + dir * t * (1.1 + (i % 2) * 0.45),
          start.y + Math.sin(a) * 0.11 * spread + t * 0.04,
          start.z + Math.cos(a) * 0.11 * spread,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.012, 5, false), flagMat);
    group.add(tube);
  });

  // 菌毛：短而密的细丝
  const piliMat = new THREE.MeshStandardMaterial({ color: 0xdcebdc, roughness: 0.5, transparent: true, opacity: 0.65 });
  const pili = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.004, 0.22, 4), piliMat, 60);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2;
    const x = -0.85 + Math.random() * 1.7;
    const rr = Math.sqrt(Math.max(0, 1 - Math.pow(x / 1.05, 2))) * 0.36;
    dummy.position.set(x, Math.cos(a) * rr, Math.sin(a) * rr);
    dummy.rotation.set(a, 0, Math.PI / 2 + (Math.random() - 0.5) * 0.8);
    dummy.updateMatrix();
    pili.setMatrixAt(i, dummy.matrix);
  }
  group.add(pili);
  return group;
}

/* ───────── 螺旋菌 ───────── */
function buildSpirillum(): THREE.Group {
  const group = new THREE.Group();
  const mat = cellMaterial(0xc97686, { roughness: 0.46, clearcoat: 0.6, sheenColor: new THREE.Color(0xffd9df) });
  const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
  const turns = parseFloat(q.get('turns') ?? '4.2');
  const phase = parseFloat(q.get('phase') ?? '4.7124');
  const length = 4.1;
  const amp = 0.62;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const a = t * Math.PI * 2 * turns + phase;
    // 两端收细：用横向半径做包络
    pts.push(new THREE.Vector3(-length / 2 + t * length, Math.sin(a) * amp, Math.cos(a) * amp));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 340, 0.082, 14, false), mat);
  group.add(tube);

  // 两端钝圆
  for (const t of [0, 1]) {
    const p = curve.getPointAt(t);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.083, 18, 14), mat);
    cap.position.copy(p);
    group.add(cap);
  }

  const flagMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2dbe0, roughness: 0.4, transmission: 0.15, thickness: 0.15, transparent: true, opacity: 0.85,
  });
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const start = new THREE.Vector3(side * (length / 2 + 0.02), Math.sin(k * 2) * 0.04, Math.cos(k * 2) * 0.04);
      const pts2: THREE.Vector3[] = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        pts2.push(new THREE.Vector3(
          start.x + side * t * 1.15,
          start.y + Math.sin(t * 4.2 + k * 2.4) * 0.1 * t,
          start.z + Math.cos(t * 4.2 + k * 2.4) * 0.1 * t,
        ));
      }
      const c2 = new THREE.CatmullRomCurve3(pts2);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 48, 0.013, 5, false), flagMat));
    }
  }
  return group;
}

/* ───────── 大变形虫：照片轮廓 → 极坐标膨胀成体积 ───────── */
function buildAmoeba(): THREE.Group {
  const group = new THREE.Group();
  const contour = data.amoeba.contour as number[][];
  const scaleX = 3.1;
  const scaleY = 1.75;

  // 轮廓直接挤出成有厚度的细胞体：正视轮廓与显微照片严格一致，
  // 厚度由 bevel 收圆，避免出现“纸片”硬边。
  const curve = new THREE.CatmullRomCurve3(
    contour.map(([x, y]) => new THREE.Vector3(x * scaleX, y * scaleY, 0)),
    true,
    'catmullrom',
    0.5,
  );
  const outline = curve.getPoints(220);
  const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, p.y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.9,
    bevelEnabled: true,
    bevelThickness: 0.34,
    bevelSize: 0.16,
    bevelSegments: 8,
    curveSegments: 6,
  });
  geo.center();
  const smooth = toCreasedNormals(geo, Math.PI / 2.6);
  smooth.computeBoundingBox();
  smooth.computeBoundingSphere();

  const cyto = cytoplasmTexture();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e9c9,
    map: cyto,
    bumpMap: cyto,
    bumpScale: 0.035,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.28,
    transmission: 0.06,
    thickness: 1.1,
    ior: 1.36,
    attenuationColor: new THREE.Color(0x6f8f6a),
    attenuationDistance: 1.8,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xe8ffe0),
  });
  group.add(new THREE.Mesh(smooth, mat));

  return group;
}


/** 细胞质颗粒纹理：细密暗点 + 少量大液泡，作为 map/bumpMap 使用 */
function cytoplasmTexture(): THREE.CanvasTexture {
  const size = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#dcead2');
  g.addColorStop(1, '#c3d6b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.5 + Math.random() * 2.2;
    const dark = Math.random() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(96,118,86,${0.1 + Math.random() * 0.22})`
      : `rgba(246,255,238,${0.12 + Math.random() * 0.25})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 16;
    ctx.strokeStyle = 'rgba(120,142,108,0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,172,136,0.12)';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  return tex;
}

/* ───────── 团藻 ───────── */
function buildVolvox(): THREE.Group {
  const group = new THREE.Group();
  const R = 1.55;
  const matrix = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0xd7edb8,
      roughness: 0.18,
      transmission: 0.8,
      thickness: 0.45,
      ior: 1.34,
      transparent: true,
      opacity: 0.46,
      clearcoat: 1,
      depthWrite: false,
    }),
  );
  matrix.renderOrder = -1;
  group.add(matrix);

  // 体细胞：Fibonacci 球面均布
  const count = 560;
  const cellMat = new THREE.MeshPhysicalMaterial({
    color: 0x8fcf46,
    roughness: 0.42,
    clearcoat: 0.5,
    emissive: 0x2c4a12,
    emissiveIntensity: 0.25,
  });
  const cells = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), cellMat, count);
  const dummy = new THREE.Object3D();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * golden;
    const px = Math.cos(a) * r * R;
    const pz = Math.sin(a) * r * R;
    dummy.position.set(px, y * R, pz);
    dummy.updateMatrix();
    cells.setMatrixAt(i, dummy.matrix);
    const front = Math.max(0, pz / R);
    cells.setColorAt(i, new THREE.Color().setHSL(0.25, 0.6, 0.32 + front * 0.26));
  }
  group.add(cells);

  // 子群体：位置与参考照片对应
  const daughters = [
    [0.08, 0.78, 0.92, 0.4],
    [-0.6, -0.02, 0.95, 0.42],
    [0.62, 0.2, 0.86, 0.38],
    [0.5, -0.55, 0.9, 0.34],
    [-0.12, -0.76, 0.82, 0.3],
  ];
  daughters.forEach(([x, y, z, r]) => {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(r, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x78b637,
        roughness: 0.32,
        transmission: 0.1,
        thickness: 0.2,
        emissive: 0x31540f,
        emissiveIntensity: 0.45,
      }),
    );
    d.position.set(x, y, z);
    d.renderOrder = 2;
    group.add(d);
    // 子群体表面的小细胞
    const dc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 6, 5), cellMat, 90);
    for (let i = 0; i < 90; i++) {
      const yy = 1 - (i / 89) * 2;
      const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
      const aa = i * golden;
      dummy.position.set(x + Math.cos(aa) * rr * r, y + yy * r, z + Math.sin(aa) * rr * r);
      dummy.updateMatrix();
      dc.setMatrixAt(i, dummy.matrix);
    }
    group.add(dc);
  });
  return group;
}

export function buildModel(id: ModelId): THREE.Group {
  switch (id) {
    case 'staph': return buildStaph();
    case 'ecoli': return buildEcoli();
    case 'spirillum': return buildSpirillum();
    case 'amoeba': return buildAmoeba();
    case 'volvox': return buildVolvox();
  }
}
