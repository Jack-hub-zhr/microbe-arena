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
    let specks: { x: number; y: number; r: number; a: number }[] = [];
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const R = Math.min(w, h) * 0.455;
      specks = Array.from({ length: 150 }, () => {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * R;
        return {
          x: w / 2 + Math.cos(a) * rr,
          y: h / 2 + Math.sin(a) * rr,
          r: 0.4 + Math.random() * 1.4,
          a: 0.02 + Math.random() * 0.05,
        };
      });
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
      ctx.shadowColor = 'rgba(0,0,0,.5)';
      ctx.shadowBlur = Math.min(14, r * 1.7);
      ctx.shadowOffsetY = Math.max(1, r * 0.16);
      ctx.strokeStyle = 'rgba(233,246,230,.38)';
      ctx.lineWidth = 0.8;

      if (form === 'rod' || form === 'predator') {
        const len = r * (form === 'predator' ? 2.1 : 2.6);
        const hh = r * (form === 'predator' ? 0.9 : 0.78);
        const g = ctx.createRadialGradient(-len * 0.16, -hh * 0.55, 0, 0, 0, len * 0.72);
        g.addColorStop(0, shade(color, 0.5));
        g.addColorStop(0.5, color);
        g.addColorStop(1, shade(color, 0.34));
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
        g.addColorStop(0, shade(color, 0.42));
        g.addColorStop(0.55, color);
        g.addColorStop(1, shade(color, 0.3));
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
        g.addColorStop(0, shade(color, 0.5));
        g.addColorStop(0.52, color);
        g.addColorStop(1, shade(color, 0.3));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
        // 一点镜面高光，菌体才有「湿」的感觉
        ctx.fillStyle = 'rgba(255,255,255,.3)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.26, r * 0.17, -0.5, 0, Math.PI * 2);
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

      // 皿与琼脂
      const grad = ctx.createRadialGradient(c.x, c.y * 0.82, dishR * 0.05, c.x, c.y, dishR);
      grad.addColorStop(0, '#2f5c42');
      grad.addColorStop(0.5, '#1e4130');
      grad.addColorStop(1, '#0c1f16');
      ctx.beginPath();
      ctx.arc(c.x, c.y, dishR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(214,236,226,.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c.x, c.y, dishR * 0.995, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(214,236,226,.1)';
      ctx.lineWidth = 8;
      ctx.stroke();

      // 琼脂颗粒：固定位置，不闪
      for (const sp of specks) {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210,236,220,${sp.a})`;
        ctx.fill();
      }

      // 皿壁上的冷凝水：一圈小亮点
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + Math.sin(i * 7.3) * 0.12;
        const rr = dishR * (0.94 + (i % 3) * 0.012);
        const px = c.x + Math.cos(a) * rr;
        const py = c.y + Math.sin(a) * rr;
        const sr = 1.2 + (i % 4) * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, sr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(240,255,248,.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px - sr * 0.3, py - sr * 0.3, sr * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.fill();
      }

      // 侧上方的一道柔光，模拟影棚灯
      const sheen = ctx.createRadialGradient(c.x - dishR * 0.32, c.y - dishR * 0.42, 0, c.x - dishR * 0.32, c.y - dishR * 0.42, dishR * 0.9);
      sheen.addColorStop(0, 'rgba(220,255,235,.12)');
      sheen.addColorStop(0.45, 'rgba(190,240,215,.03)');
      sheen.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(c.x, c.y, dishR, 0, Math.PI * 2);
      ctx.fill();

      // 边缘压暗，视线回到中间
      const vig = ctx.createRadialGradient(c.x, c.y, dishR * 0.55, c.x, c.y, dishR);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,.34)');
      ctx.fillStyle = vig;
      ctx.beginPath();
      ctx.arc(c.x, c.y, dishR, 0, Math.PI * 2);
      ctx.fill();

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