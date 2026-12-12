/**
 * 影棚与胶片：让培养皿不像「网页里的球」，而像被微距镜头拍下来的实物。
 * ---------------------------------------------------------------
 *  · 程序化影棚环境：几块大面积柔光板 + 冷色轮廓光条，给玻璃和菌膜真实高光；
 *  · 琼脂表面：多尺度噪声高度图，压出细微凹凸与反光碎点；
 *  · 桌面：深色石材，带同心磨痕，用来接住培养皿的接触阴影；
 *  · 胶片：Bloom + 暗角 + 极轻的色散与颗粒，克制，不抢内容。
 */
import * as THREE from 'three';

/* ───────── 影棚环境（PMREM） ───────── */

export function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x030507);

  const plane = new THREE.PlaneGeometry(1, 1);

  const panel = (
    color: number,
    intensity: number,
    w: number,
    h: number,
    pos: [number, number, number],
    target: [number, number, number] = [0, 0, 0],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(plane, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(...pos);
    mesh.lookAt(new THREE.Vector3(...target));
    env.add(mesh);
  };

  // 主柔光箱：左前上方，暖白，决定菌落的立体感
  panel(0xfff2e0, 5.2, 11, 8, [-7, 9, 7]);
  // 顶部天光：面积大、强度低，让琼脂整片有细腻的明暗过渡
  panel(0xe8f6ff, 2.1, 16, 9, [2, 11, -1], [0, 0, 0]);
  // 右侧冷光：玻璃壁上的长条高光
  panel(0x9ed8ff, 2.8, 3.4, 12, [9.5, 4, 2.5]);
  // 背后轮廓灯：勾出皿沿和细胞边缘
  panel(0xd8f1ff, 4.6, 15, 1.1, [0, 3.4, -9.5]);
  // 底部反弹光：避免皿底死黑
  panel(0x6f8f78, 0.9, 14, 14, [0, -5, 3]);
  // 一点高光点，模拟顶灯在玻璃上的小反射
  panel(0xffffff, 7, 1.6, 1.6, [2.5, 8.5, 5.5]);

  const rt = pmrem.fromScene(env, 0.035, 0.1, 100);
  env.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | undefined;
    mat?.dispose();
  });
  pmrem.dispose();
  return rt;
}

/* ───────── 琼脂：高度图 ───────── */

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a * (1 - xf) * (1 - yf) + b * xf * (1 - yf) + c * (1 - xf) * yf + d * xf * yf;
}

/** 细密凹凸：细胞尺度的琼脂纹理，让掠射光有碎而柔的反射 */
export function createAgarBump(size = 512): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let n = 0;
      n += valueNoise(x / 9, y / 9) * 0.5;
      n += valueNoise(x / 26, y / 26) * 0.28;
      n += valueNoise(x / 70, y / 70) * 0.14;
      n += valueNoise(x / 180, y / 180) * 0.08;
      const v = Math.max(0, Math.min(255, 90 + (n - 0.5) * 150));
      const i = (y * size + x) * 4;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/* ───────── 桌面：深色石材 ───────── */

export function createBenchTexture(size = 1024): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const R = size / 2;
  const g = ctx.createRadialGradient(R, R, 0, R, R, R);
  g.addColorStop(0, '#171c1a');
  g.addColorStop(0.45, '#101412');
  g.addColorStop(1, '#050706');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 11;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  // 同心磨痕：只在掠光时出现
  for (let i = 0; i < 90; i++) {
    const r = Math.pow(i / 90, 0.7) * R;
    ctx.beginPath();
    ctx.arc(R, R, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(210, 225, 214, ${0.006 + Math.random() * 0.01})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.4;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* ───────── 胶片收尾：暗角 + 色散 + 颗粒 ───────── */

export const FinishShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uGrain: { value: 0.032 },
    uVignette: { value: 0.42 },
    uAberration: { value: 0.0009 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAberration;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;
      vec2 d = uv - 0.5;
      float r2 = dot(d, d);
      vec2 off = d * r2 * uAberration * 4.0;

      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;

      // 极轻的暗角，把视线压回培养皿中心
      float vig = smoothstep(1.0, 0.28, length(d) * 1.34);
      col *= mix(1.0, vig, uVignette);

      // 胶片颗粒：只在高光之外出现，避免死黑处发灰
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float grain = (rand(uv * vec2(1920.0, 1080.0) + uTime) - 0.5) * uGrain;
      col += grain * smoothstep(0.02, 0.5, lum);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};