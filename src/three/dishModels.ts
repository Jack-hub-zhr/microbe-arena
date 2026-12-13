/**
 * 培养皿用「参考驱动高模」——所有个体共用一套几何，靠 InstancedMesh 撑住数量。
 * 与 model-lab 的区别：这里按培养皿的观感重新降精度（球段数、管段数、轮廓采样），
 * 保留葡萄串 / 杆菌 / 螺旋 / 伪足 / 团藻子群体的外形特征，面数压到实时可控。
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from '../../model-lab/contours.json';

export type DishModelId = 'coccus' | 'rod' | 'spirillum' | 'amoeba' | 'volvox';

function paint(geo: THREE.BufferGeometry, v: number): THREE.BufferGeometry {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  arr.fill(v);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function fit(geo: THREE.BufferGeometry, target: number): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const size = box.getSize(new THREE.Vector3());
  const k = target / Math.max(size.x, size.y, size.z, 1e-4);
  geo.scale(k, k, k);
  geo.computeBoundingBox();
  const c = geo.boundingBox!.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z);
  geo.computeBoundingSphere();
  return geo;
}

/** 金黄色葡萄球菌：从 SEM 拟合的球心里抽 24 颗，压成葡萄串 */
function coccus(): THREE.BufferGeometry {
  const spheres = (data.staph.spheres as number[][]) ?? [];
  const picked = spheres.length > 20
    ? spheres.filter((_, i) => i % Math.ceil(spheres.length / 20) === 0).slice(0, 20)
    : spheres;
  const base = new THREE.SphereGeometry(1, 8, 6);
  const parts: THREE.BufferGeometry[] = [];
  picked.forEach(([x, y, r], i) => {
    const g = base.clone();
    const rr = 0.30 + (r ?? 0.33) * 0.22;
    const z = ((i % 3) - 1) * 0.2 + Math.sin(i * 2.3) * 0.05;
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x * 0.84, y * 0.84, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.7, i * 1.1, i * 0.5)),
      new THREE.Vector3(rr, rr, rr),
    ));
    parts.push(paint(g, 0.94 + (i % 4) * 0.02));
  });
  return fit(mergeGeometries(parts, false)!, 2.0);
}

/** 大肠杆菌：胶囊菌体（鞭毛仍由场景里的独立 InstancedMesh 负责） */
function rod(): THREE.BufferGeometry {
  const g = new THREE.CapsuleGeometry(0.42, 1.02, 4, 12);
  g.rotateZ(Math.PI / 2);
  return fit(paint(g, 1), 2.7);
}

/** 螺旋菌：4.2 圈，管段和径向都压到培养皿尺度够用 */
function spirillum(): THREE.BufferGeometry {
  const turns = 4.2;
  const len = 4.1;
  const amp = 0.62;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 96; i++) {
    const t = i / 96;
    const a = t * Math.PI * 2 * turns + Math.PI * 1.5;
    pts.push(new THREE.Vector3(-len / 2 + t * len, Math.sin(a) * amp, Math.cos(a) * amp));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, 108, 0.1, 6, false);
  return fit(paint(g, 1), 3.7);
}

/** 大变形虫：参考轮廓挤出后放平，顶视能看到伪足 */
function amoeba(): THREE.BufferGeometry {
  const contour = (data.amoeba.contour as number[][]) ?? [];
  const curve = new THREE.CatmullRomCurve3(
    contour.map(([x, y]) => new THREE.Vector3(x * 3.1, y * 1.75, 0)),
    true,
    'catmullrom',
    0.5,
  );
  const shape = new THREE.Shape(curve.getPoints(64).map((p) => new THREE.Vector2(p.x, p.y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  return fit(paint(g, 1), 2.05);
}

/** 团藻：半透明基质球 + 48 个体细胞 + 4 个子群体 */
function volvox(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const matrix = new THREE.SphereGeometry(1, 16, 12);
  parts.push(paint(matrix, 0.68));

  const cell = new THREE.SphereGeometry(0.045, 5, 4);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 48; i++) {
    const y = 1 - (i / 47) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * golden;
    const g = cell.clone();
    g.translate(Math.cos(a) * r, y, Math.sin(a) * r);
    parts.push(paint(g, 1));
  }
  const daughterPos: [number, number, number][] = [
    [0.1, 0.42, 0.55], [-0.45, -0.05, 0.5], [0.42, 0.05, 0.42], [-0.05, -0.45, 0.4],
  ];
  daughterPos.forEach(([x, y, z]) => {
    const g = new THREE.SphereGeometry(0.24, 8, 6);
    g.translate(x, y, z);
    parts.push(paint(g, 1.05));
  });
  return fit(mergeGeometries(parts, false)!, 2.0);
}

const cache = new Map<DishModelId, THREE.BufferGeometry>();
export function dishGeometry(id: DishModelId): THREE.BufferGeometry {
  const hit = cache.get(id);
  if (hit) return hit;
  const builders: Record<DishModelId, () => THREE.BufferGeometry> = { coccus, rod, spirillum, amoeba, volvox };
  const g = builders[id]();
  cache.set(id, g);
  return g;
}
