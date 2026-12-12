/**
 * Petri2D —— 无 WebGL 时的简化画面
 * ---------------------------------------------------------------
 * 报告 11 章：WebGL 不可用 → 自动切 Canvas 2D，并在顶部说明「当前为简化画面」。
 * 这里不是静态截图：观察、投喂、点化、胁迫、选中个体、昼夜都在，只是没有立体光照。
 */
import { useEffect, useRef } from 'react';
import { STRATEGIES } from '../engine/Simulation';
import type { Simulation } from '../engine/Simulation';
import type { Agent, SimEffect } from '../engine/types';
import { bodyRadius, formOf } from '../content/morphology';
import { STRATEGY_COLOR } from './ui/Kit';
import type { ToolId } from './PetriScene';

interface Props {
  engine: Simulation;
  toolRef: React.MutableRefObject<ToolId>;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

/** 把生态位颜色向白色提亮一点，保留个体差异但不跳出配色 */
function tint(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const k = Math.max(0, Math.min(0.3, amount));
  const mix = (c: number) => Math.round(c + (255 - c) * k);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

function parseRgb(color: string): [number, number, number] {
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = color.match(/\d+(\.\d+)?/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [200, 220, 200];
}

/** 把颜色向白（amt>0）或向深绿（amt<0）推，做菌体的受光与背光 */
function shade(color: string, amt: number): string {
  const [r, g, b] = parseRgb(color);
  const target = amt >= 0 ? 255 : 8;
  const k = Math.min(1, Math.abs(amt));
  return `rgb(${Math.round(r + (target - r) * k)},${Math.round(g + (target - g) * k)},${Math.round(b + (target - b) * k)})`;
}

const EFFECT_COLOR: Record<SimEffect['type'], string> = {
  feed: '#b4e05a',
  smite: '#c4603f',
  mutate: '#a98ade',
  cannibal: '#c4603f',
  plague: '#c4603f',
  alien: '#4fd6c0',
  spore: '#cbae7e',
  earth: '#d8c68a',
};

export default function Petri2D({ engine, toolRef, selectedId, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  selectedRef.current = selectedId;
  onSelectRef.current = onSelect;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let bg: HTMLCanvasElement | null = null;
    let bgPad = 12;
    let bgR = 0;

    /** 预渲染整块「微距照片」背景：琼脂纹理、光斑、皿沿折射、冷凝水、颗粒 */
    const buildBackground = (R: number) => {
      if (R < 8) return;
      const pad = 14;
      const size = Math.max(2, Math.ceil((R * 2 + pad * 2) * dpr));
      const cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      const g = cv.getContext('2d');
      if (!g) return;
      g.scale(dpr, dpr);
      const cx = R + pad;
      const cy = R + pad;
      g.save();
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.clip();

      // 琼脂底色：偏心主光，让皿心偏亮、边缘沉下去
      const base = g.createRadialGradient(cx - R * 0.26, cy - R * 0.32, R * 0.04, cx, cy, R * 1.02);
      base.addColorStop(0, '#3d6f50');
      base.addColorStop(0.34, '#2b573f');
      base.addColorStop(0.7, '#173a29');
      base.addColorStop(1, '#081a12');
      g.fillStyle = base;
      g.fillRect(0, 0, size, size);

      // 斜向柔光带
      const band = g.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R);
      band.addColorStop(0, 'rgba(206,255,226,.13)');
      band.addColorStop(0.35, 'rgba(206,255,226,.02)');
      band.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = band;
      g.fillRect(0, 0, size, size);

      // 大尺度不均匀：琼脂不是纯色
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + Math.sin(i * 3.1) * 0.5;
        const rr = R * (0.15 + ((i * 0.618) % 1) * 0.72);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        const rad = R * (0.12 + ((i * 0.37) % 1) * 0.2);
        const mot = g.createRadialGradient(px, py, 0, px, py, rad);
        mot.addColorStop(0, i % 3 === 0 ? 'rgba(180,235,200,.06)' : 'rgba(12,32,22,.09)');
        mot.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = mot;
        g.beginPath();
        g.arc(px, py, rad, 0, Math.PI * 2);
        g.fill();
      }

      // 细颗粒
      for (let i = 0; i < 9000; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * R;
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        const sr = 0.3 + Math.random() * 1.15;
        const bright = Math.random() < 0.6;
        g.fillStyle = bright
          ? `rgba(214,246,224,${0.02 + Math.random() * 0.05})`
          : `rgba(4,14,9,${0.02 + Math.random() * 0.05})`;
        g.beginPath();
        g.arc(px, py, sr, 0, Math.PI * 2);
        g.fill();
      }

      // 培养皿里的高光焦散
      g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i++) {
        const px = cx - R * (0.1 + i * 0.13) + Math.sin(i * 4.2) * R * 0.12;
        const py = cy - R * 0.28 + Math.cos(i * 2.7) * R * 0.26;
        const rad = R * (0.1 + (i % 3) * 0.06);
        const ca = g.createRadialGradient(px, py, 0, px, py, rad);
        ca.addColorStop(0, 'rgba(220,255,236,.16)');
        ca.addColorStop(0.45, 'rgba(190,245,215,.05)');
        ca.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ca;
        g.beginPath();
        g.ellipse(px, py, rad, rad * 0.62, i * 0.5, 0, Math.PI * 2);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';

      // 皿沿内阴影：玻璃壁把边缘压暗
      const edge = g.createRadialGradient(cx, cy, R * 0.76, cx, cy, R);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(0.82, 'rgba(0,0,0,.18)');
      edge.addColorStop(1, 'rgba(0,0,0,.62)');
      g.fillStyle = edge;
      g.fillRect(0, 0, size, size);

      // 冷凝水：大小不一，带暗边和高光
      let seed = 7;
      const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      for (let i = 0; i < 86; i++) {
        const a = rand() * Math.PI * 2;
        const rr = R * (0.9 + rand() * 0.085);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        const sr = 0.7 + rand() * 3.1;
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.beginPath();
        g.arc(px + 0.5, py + 0.9, sr, 0, Math.PI * 2);
        g.fill();
        const drop = g.createRadialGradient(px - sr * 0.35, py - sr * 0.4, 0, px, py, sr);
        drop.addColorStop(0, 'rgba(255,255,255,.72)');
        drop.addColorStop(0.45, 'rgba(214,240,228,.26)');
        drop.addColorStop(1, 'rgba(120,160,146,.14)');
        g.fillStyle = drop;
        g.beginPath();
        g.arc(px, py, sr, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(235,255,246,.34)';
        g.lineWidth = 0.4;
        g.stroke();
      }

      // 皿沿玻璃：斜向反光 + 内外两道折射
      const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rim.addColorStop(0, 'rgba(245,255,250,.62)');
      rim.addColorStop(0.28, 'rgba(220,245,235,.16)');
      rim.addColorStop(0.62, 'rgba(150,190,175,.05)');
      rim.addColorStop(0.86, 'rgba(230,255,246,.34)');
      rim.addColorStop(1, 'rgba(255,255,255,.2)');
      g.strokeStyle = rim;
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(cx, cy, R - 1.2, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = 'rgba(226,248,238,.1)';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(cx, cy, R - 5.5, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.5)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(cx, cy, R - 1.6, -2.55, -1.15);
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.24)';
      g.beginPath();
      g.arc(cx, cy, R - 1.6, 0.62, 1.5);
      g.stroke();

      // 胶片颗粒
      for (let i = 0; i < 3600; i++) {
        const px = rand() * size;
        const py = rand() * size;
        g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.03)';
        g.fillRect(px, py, 1, 1);
      }

      // 暗角
      const vig = g.createRadialGradient(cx, cy, R * 0.5, cx, cy, R);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.72, 'rgba(0,0,0,.1)');
      vig.addColorStop(1, 'rgba(0,0,0,.52)');
      g.fillStyle = vig;
      g.fillRect(0, 0, size, size);

      g.restore();
      bg = cv;
      bgPad = pad;
      bgR = R;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildBackground(Math.min(w, h) * 0.455);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const effects: { x: number; y: number; t0: number; color: string; scale: number }[] = [];
    let raf = 0;
    let lastDraw = 0;

    const worldToScreen = (x: number, y: number) => {
      const radius = Math.min(w, h) * 0.455;
      const k = radius / 900;
      return { x: w / 2 + x * k, y: h / 2 + y * k, k };
    };

    const drawAgent = (a: Agent, t: number) => {
      const { x, y, k } = worldToScreen(a.x, a.y);
      const r = Math.max(3.2, bodyRadius(a) * k * 13);
      const form = formOf(a);
      const angle = Math.atan2(a.vy, a.vx);
      const color = a.alien
        ? '#4fd6c0'
        : tint(a.role ? STRATEGIES[a.strategy].color : STRATEGY_COLOR[a.strategy], (a.genome.hue % 60) / 300);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = a.dormant ? 0.55 : 0.94;
      ctx.shadowColor = 'rgba(0,0,0,.62)';
      ctx.shadowBlur = Math.min(16, r * 1.9);
      ctx.shadowOffsetY = Math.max(1.2, r * 0.2);
      ctx.strokeStyle = 'rgba(16,28,20,.42)';
      ctx.lineWidth = 0.9;

      if (form === 'rod' || form === 'predator') {
        const len = r * (form === 'predator' ? 2.1 : 2.6);
        const hh = r * (form === 'predator' ? 0.9 : 0.78);
        const g = ctx.createRadialGradient(-len * 0.16, -hh * 0.55, 0, 0, 0, len * 0.72);
        g.addColorStop(0, shade(color, 0.55));
        g.addColorStop(0.42, shade(color, 0.12));
        g.addColorStop(0.82, color);
        g.addColorStop(1, shade(color, 0.42));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(-len / 2, -hh, len, hh * 2, hh);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
        // 鞭毛
        ctx.strokeStyle = 'rgba(220,243,239,.5)';
        ctx.lineWidth = 0.7;
        const n = form === 'predator' ? 2 : 5;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * hh * 0.6;
          ctx.beginPath();
          ctx.moveTo(-len / 2, off);
          ctx.quadraticCurveTo(-len, off + Math.sin(t * 6 + i) * 4, -len * 1.7, off + Math.sin(t * 6 + i) * 6);
          ctx.stroke();
        }
      } else if (form === 'spirillum') {
        ctx.strokeStyle = shade(color, 0.1);
        ctx.lineWidth = Math.max(1.6, r * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const px = -r * 2.4 + (i / 24) * r * 4.8;
          const py = Math.sin((i / 24) * Math.PI * 4 + t * 2) * r * 0.5;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (form === 'amoeba') {
        const g = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, 0, r * 1.4);
        g.addColorStop(0, shade(color, 0.48));
        g.addColorStop(0.5, color);
        g.addColorStop(1, shade(color, 0.38));
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const ang = (i / 40) * Math.PI * 2;
          const rr = r * (1.18 + Math.sin(ang * 3 + t * 0.8 + a.id) * 0.16 + Math.cos(ang * 5 - t) * 0.09);
          const px = Math.cos(ang) * rr;
          const py = Math.sin(ang) * rr * 0.8;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
        ctx.fillStyle = 'rgba(11,15,12,.3)';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.06, 0, 0, r * 1.32);
        g.addColorStop(0, shade(color, 0.54));
        g.addColorStop(0.45, shade(color, 0.13));
        g.addColorStop(0.82, color);
        g.addColorStop(1, shade(color, 0.38));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
        // 湿面：一层宽的柔光 + 一点紧的镜面
        ctx.fillStyle = 'rgba(255,255,255,.12)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.26, -r * 0.3, r * 0.48, r * 0.3, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.62)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.33, -r * 0.4, r * 0.2, r * 0.12, -0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.16)';
        ctx.beginPath();
        ctx.ellipse(r * 0.24, r * 0.34, r * 0.42, r * 0.22, -0.5, 0, Math.PI * 2);
        ctx.fill();
        if (a.genome.organelles.includes('adhesion')) {
          // 球菌群体：贴几个小圆，读起来像葡萄串
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + a.id;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * r * 0.9, Math.sin(ang) * r * 0.9, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 眼点
      if (a.genome.organelles.includes('eyespot')) {
        ctx.fillStyle = '#20160f';
        ctx.beginPath();
        ctx.arc(r * 0.55, 0, Math.max(1, r * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 33) return; // 30fps 上限
      lastDraw = now;
      const t = now / 1000;

      ctx.clearRect(0, 0, w, h);
      const c = worldToScreen(0, 0);
      const dishR = Math.min(w, h) * 0.455;

      // 预渲染的「微距照片」底：琼脂、焦散、玻璃皿沿、冷凝水、颗粒
      if (bg) {
        const span = (bgR + bgPad) * 2;
        ctx.drawImage(bg, c.x - bgR - bgPad, c.y - bgR - bgPad, span, span);
      }

      // 昼夜
      const light = engine.light;
      if (light < 0.85) {
        ctx.fillStyle = `rgba(4,8,10,${(1 - light) * 0.42})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, dishR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 食物
      for (const f of engine.food) {
        if (f.dead) continue;
        const p = worldToScreen(f.x, f.y);
        ctx.beginPath();
        ctx.arc(p.x, p.y, f.kind === 'detritus' ? 2.2 : 1.7, 0, Math.PI * 2);
        ctx.fillStyle = f.kind === 'detritus' ? 'rgba(140,110,80,.7)' : 'rgba(201,232,138,.8)';
        ctx.fill();
      }

      // 多细胞群体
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
        const p = worldToScreen(cx, cy);
        const spread = members.length * 3.4 + 8;
        ctx.strokeStyle = 'rgba(127,196,201,.25)';
        ctx.lineWidth = 0.8;
        for (const m of members) {
          const q = worldToScreen(m.x, m.y);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
        if (colony.route === 'volvocine' || colony.differentiated) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, spread * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(154,215,164,.12)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(154,215,164,.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 个体
      for (const a of engine.agents) {
        if (!a.alive) continue;
        drawAgent(a, t);
      }

      // 选中
      const sel = selectedRef.current;
      if (sel !== null) {
        const a = engine.agentById(sel);
        if (a) {
          const p = worldToScreen(a.x, a.y);
          const r = Math.max(11, bodyRadius(a) * p.k * 11 * 1.9);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = '#b4e05a';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      // 特效
      for (const e of engine.consumeEffects()) {
        const p = worldToScreen(e.x, e.y);
        effects.push({ x: p.x, y: p.y, t0: now, color: EFFECT_COLOR[e.type] ?? '#b4e05a', scale: e.type === 'earth' ? 120 : 54 });
      }
      for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];
        const p = (now - e.t0) / 900;
        if (p >= 1) {
          effects.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, 4 + p * e.scale, 0, Math.PI * 2);
        ctx.strokeStyle = e.color;
        ctx.globalAlpha = (1 - p) * 0.8;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };
    raf = requestAnimationFrame(draw);

    /* 交互 */
    const onPointerUp = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const c = worldToScreen(0, 0);
      const k = Math.min(w, h) * 0.455 / 900;

      const tool = toolRef.current;
      if (tool === 'inspect') {
        let best: Agent | null = null;
        let bestD = 28;
        for (const a of engine.agents) {
          if (!a.alive) continue;
          const p = worldToScreen(a.x, a.y);
          const d = Math.hypot(p.x - px, p.y - py);
          const hitR = Math.max(14, bodyRadius(a) * k * 12);
          if (d < hitR && d < bestD) {
            bestD = d;
            best = a;
          }
        }
        onSelectRef.current(best ? best.id : null);
        return;
      }

      const wx = (px - c.x) / k;
      const wy = (py - c.y) / k;
      if (Math.hypot(wx, wy) > 890) return;
      if (tool === 'feed') engine.godFeed(wx, wy);
      else if (tool === 'mutate') engine.godMutate(wx, wy);
      else if (tool === 'stress') engine.godSmite(wx, wy);
    };
    canvas.addEventListener('pointerup', onPointerUp);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerup', onPointerUp);
    };
  }, [engine, toolRef]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}