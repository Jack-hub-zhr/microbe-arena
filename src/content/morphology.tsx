/**
 * 形态层：从性状推导形态 + 可用于图鉴/知识卡的形态插画
 * ---------------------------------------------------------------
 * 规则来自报告 07 章：形态 = f(性状 flags, 体型)；随机只用于 ±8% 的自然扰动。
 * 插画是矢量线稿，统一带尺度条 —— 图鉴里每一张图都能读出体径。
 */
import type { Agent } from '../engine/types';
import type { OrganelleId } from '../engine/lineages';
import { MORPHO_MODELS, morphoModel, type FormId } from './knowledge';

/** 稳定哈希：同一组性状在任意设备上得到同一个微扰 */
function hash(nums: number[]): number {
  let h = 2166136261;
  for (const n of nums) {
    h ^= Math.round(n * 1000) | 0;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * 由性状推导形态。
 * 优先级：伪足 > 多细胞（群体层面处理）> 螺旋 > 双鞭毛捕食 > 周生鞭毛 > 球菌
 */
export function formOf(a: Agent): FormId {
  const g = a.genome.organelles;
  const has = (id: OrganelleId) => g.includes(id);
  if (has('pseudopod')) return 'amoeba';
  if (has('flagellum') && has('chemosynthesis')) return 'spirillum';
  if (has('flagellum') && has('toxin')) return 'predator';
  if (has('flagellum')) return 'rod';
  return 'coccus';
}

/** 体积守恒：半径随质量 1/3 次方增长，扰动 ≤ ±8% */
export function bodyRadius(a: Agent): number {
  const r = Math.cbrt(Math.max(0.4, a.genome.size / 3.6));
  const jitter = 0.92 + hash([a.genome.hue, a.genome.size, a.id]) * 0.16;
  return r * jitter;
}

/** 鞭毛数量：4 根起步，运动能力强的个体最多 8 根 */
export function flagellaCount(a: Agent): number {
  if (!a.genome.organelles.includes('flagellum')) return 0;
  if (formOf(a) === 'predator') return 2;
  const n = 4 + Math.round(hash([a.id, a.genome.maxSpeed]) * 4);
  return Math.min(8, n);
}

/** 群体细胞数按 2 的幂增长，单细胞半径按体积均分缩小 */
export function colonyCells(memberCount: number): number {
  const p = Math.max(3, Math.ceil(Math.log2(Math.max(2, memberCount))));
  return Math.pow(2, p);
}

/* ───────────────────────── 插画 ───────────────────────── */

const C = {
  body: '#7fae83',
  bodyDeep: '#3c6b4d',
  membrane: '#d7e8cd',
  accent: '#b4e05a',
  chemo: '#3f93a3',
  hunter: '#c4603f',
  agar: '#cbae7e',
  ink: '#0b0f0c',
  dim: 'rgba(238,243,234,.45)',
};

/** 尺度条：自动选择一个 30–64px 的整齐刻度，并标注真实单位 */
function scaleBar(microns: number, x = 168, y = 126) {
  const steps = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  const pxPerUm = 210 / microns; // 210px 对应整个视野宽度
  let value = steps[0];
  for (const s of steps) {
    const px = s * pxPerUm;
    if (px >= 30 && px <= 64) {
      value = s;
    }
    if (px > 64) break;
  }
  const w = Math.max(22, Math.min(66, value * pxPerUm));
  return (
    <g>
      <line x1={x} y1={y} x2={x + w} y2={y} stroke="rgba(238,243,234,.6)" strokeWidth="1.5" />
      <line x1={x} y1={y - 3} x2={x} y2={y + 3} stroke="rgba(238,243,234,.6)" strokeWidth="1.5" />
      <line
        x1={x + w}
        y1={y - 3}
        x2={x + w}
        y2={y + 3}
        stroke="rgba(238,243,234,.6)"
        strokeWidth="1.5"
      />
      <text x={x + w / 2} y={y - 8} textAnchor="middle" fontSize="9" fill="rgba(238,243,234,.55)">
        {value} μm
      </text>
    </g>
  );
}

function Flagella({ x, y, angle, count, color }: { x: number; y: number; angle: number; count: number; color: string }) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 7;
    const a = (angle * Math.PI) / 180;
    const ox = Math.cos(a) * spread;
    const oy = Math.sin(a) * spread;
    items.push(
      <path
        key={i}
        d={`M ${x + ox} ${y + oy} q ${-14 - i * 2} ${-9 + spread * 0.4} ${-26} ${-2 + spread * 0.5} q -10 5 -18 -1`}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.75"
      />,
    );
  }
  return <g>{items}</g>;
}

function Art({ id }: { id: FormId }) {
  switch (id) {
    case 'coccus': {
      const pts = [
        [120, 58, 11], [106, 70, 10], [134, 70, 10], [118, 82, 11], [94, 60, 8],
        [144, 58, 8], [102, 88, 8], [140, 86, 8], [128, 46, 7], [112, 44, 7],
      ];
      return (
        <g>
          {pts.map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={C.body}
              fillOpacity={0.55}
              stroke={C.membrane}
              strokeWidth="1.2"
            />
          ))}
          <line x1="113" y1="60" x2="113" y2="78" stroke={C.bodyDeep} strokeWidth="1.2" />
          <line x1="127" y1="60" x2="127" y2="78" stroke={C.bodyDeep} strokeWidth="1.2" />
          <text x="20" y="24" fontSize="10" fill={C.dim}>
            分裂后不分离 → 葡萄串状
          </text>
        </g>
      );
    }
    case 'rod':
      return (
        <g>
          <Flagella x={84} y={70} angle={0} count={5} color={C.membrane} />
          <rect x="84" y="56" width="86" height="28" rx="14" fill={C.body} fillOpacity={0.6} stroke={C.membrane} strokeWidth="1.3" />
          <rect x="92" y="63" width="34" height="14" rx="7" fill={C.bodyDeep} fillOpacity={0.35} />
          <circle cx="158" cy="70" r="4" fill={C.accent} fillOpacity="0.5" />
          <text x="96" y="40" fontSize="10" fill={C.dim}>
            胶囊形 · 周生鞭毛
          </text>
        </g>
      );
    case 'spirillum':
      return (
        <g>
          <path
            d="M54 70 C 64 40, 80 40, 90 70 S 116 100, 126 70 S 152 40, 162 70 S 186 96, 194 66"
            fill="none"
            stroke={C.chemo}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M54 70 C 64 40, 80 40, 90 70 S 116 100, 126 70 S 152 40, 162 70 S 186 96, 194 66"
            fill="none"
            stroke={C.membrane}
            strokeWidth="1.2"
            opacity="0.7"
          />
          <line x1="40" y1="70" x2="206" y2="70" stroke={C.dim} strokeWidth="0.8" strokeDasharray="3 4" />
          <text x="58" y="34" fontSize="10" fill={C.dim}>
            螺旋体 · 轴丝推进
          </text>
        </g>
      );
    case 'filament':
      return (
        <g>
          {Array.from({ length: 8 }).map((_, i) => (
            <circle
              key={i}
              cx={56 + i * 18}
              cy={70 + Math.sin(i * 0.9) * 5}
              r="9"
              fill={C.body}
              fillOpacity={0.55}
              stroke={C.membrane}
              strokeWidth="1.1"
            />
          ))}
          <circle cx="182" cy={70 + Math.sin(7 * 0.9) * 5} r="12" fill={C.accent} fillOpacity="0.32" stroke={C.accent} strokeWidth="1.2" />
          <circle cx="182" cy={70 + Math.sin(7 * 0.9) * 5} r="7" fill="none" stroke={C.accent} strokeWidth="1" />
          <text x="48" y="36" fontSize="10" fill={C.dim}>
            珠状串联 · 异形胞（固氮）
          </text>
        </g>
      );
    case 'volvox':
      return (
        <g>
          <circle cx="120" cy="70" r="50" fill={C.body} fillOpacity="0.1" stroke={C.membrane} strokeWidth="1.3" />
          <circle cx="120" cy="70" r="44" fill="none" stroke={C.dim} strokeWidth="0.8" strokeDasharray="3 5" />
          {Array.from({ length: 26 }).map((_, i) => {
            const a = (i / 26) * Math.PI * 2;
            return (
              <circle
                key={i}
                cx={120 + Math.cos(a) * 47}
                cy={70 + Math.sin(a) * 47}
                r="4.2"
                fill={C.body}
                stroke={C.membrane}
                strokeWidth="0.8"
              />
            );
          })}
          <circle cx="108" cy="64" r="7" fill={C.accent} fillOpacity="0.4" stroke={C.accent} strokeWidth="1" />
          <circle cx="132" cy="80" r="6" fill={C.accent} fillOpacity="0.3" stroke={C.accent} strokeWidth="1" />
          <text x="30" y="24" fontSize="10" fill={C.dim}>
            单层细胞 + 中空 + 生殖细胞分工
          </text>
        </g>
      );
    case 'amoeba':
      return (
        <g>
          <path
            d="M70 78 C 52 64, 58 44, 80 46 C 92 36, 104 46, 106 58 C 118 44, 140 48, 146 66 C 162 68, 168 84, 154 94 C 156 108, 136 116, 122 106 C 108 118, 88 112, 86 98 C 70 96, 62 88, 70 78 Z"
            fill={C.body}
            fillOpacity="0.5"
            stroke={C.membrane}
            strokeWidth="1.4"
          />
          <circle cx="112" cy="76" r="10" fill={C.bodyDeep} fillOpacity="0.5" stroke={C.membrane} strokeWidth="1" />
          <circle cx="136" cy="96" r="6" fill={C.agar} fillOpacity="0.45" stroke={C.agar} strokeWidth="1" />
          <path d="M60 60 q 10 -12 26 -8" fill="none" stroke={C.accent} strokeWidth="1.6" opacity="0.7" />
          <text x="26" y="26" fontSize="10" fill={C.dim}>
            叶状伪足 · 胞质环流
          </text>
        </g>
      );
    case 'predator':
      return (
        <g>
          <Flagella x={78} y={70} angle={0} count={1} color={C.membrane} />
          <path d="M172 62 q 16 8 0 16 q -8 4 -14 -2" fill="none" stroke={C.membrane} strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="126" cy="70" rx="36" ry="22" fill={C.hunter} fillOpacity="0.45" stroke={C.membrane} strokeWidth="1.3" />
          <circle cx="118" cy="64" r="7" fill={C.bodyDeep} fillOpacity="0.5" />
          <circle cx="150" cy="76" r="4.5" fill={C.agar} fillOpacity="0.5" stroke={C.agar} strokeWidth="1" />
          <text x="58" y="32" fontSize="10" fill={C.dim}>
            前鞭毛向前 · 后鞭毛拖曳
          </text>
        </g>
      );
    case 'endosymbiont':
      return (
        <g>
          <circle cx="112" cy="70" r="44" fill={C.body} fillOpacity="0.14" stroke={C.membrane} strokeWidth="1.4" />
          <circle cx="112" cy="70" r="11" fill={C.bodyDeep} fillOpacity="0.4" stroke={C.membrane} strokeWidth="1" />
          <circle cx="144" cy="82" r="13" fill={C.chemo} fillOpacity="0.3" stroke={C.chemo} strokeWidth="1.2" />
          <circle cx="144" cy="82" r="16" fill="none" stroke={C.chemo} strokeWidth="0.9" strokeDasharray="2 3" />
          <path d="M128 66 q 10 -8 20 -2" fill="none" stroke={C.membrane} strokeWidth="1" strokeDasharray="2 3" />
          <text x="24" y="26" fontSize="10" fill={C.dim}>
            宿主内共生体 · 双层膜
          </text>
        </g>
      );
    case 'disc':
      return (
        <g>
          <ellipse cx="120" cy="70" rx="58" ry="40" fill={C.body} fillOpacity="0.4" stroke={C.membrane} strokeWidth="1.4" />
          <ellipse cx="120" cy="70" rx="46" ry="31" fill="none" stroke={C.bodyDeep} strokeWidth="0.9" strokeDasharray="3 4" />
          <ellipse cx="120" cy="64" rx="58" ry="40" fill="none" stroke={C.membrane} strokeWidth="0.8" opacity="0.5" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <circle key={i} cx={120 + Math.cos(a) * 30} cy={70 + Math.sin(a) * 20} r="2.6" fill={C.accent} fillOpacity="0.55" />;
          })}
          <text x="26" y="24" fontSize="10" fill={C.dim}>
            上下两层细胞 · 无体腔
          </text>
        </g>
      );
    case 'sponge':
      return (
        <g>
          <path
            d="M78 34 C 64 62, 70 100, 92 112 L 148 112 C 170 100, 176 62, 162 34 C 146 24, 96 24, 78 34 Z"
            fill={C.body}
            fillOpacity="0.35"
            stroke={C.membrane}
            strokeWidth="1.4"
          />
          <ellipse cx="120" cy="36" rx="30" ry="8" fill={C.ink} fillOpacity="0.4" stroke={C.membrane} strokeWidth="1" />
          {[
            [96, 52], [110, 46], [128, 50], [144, 58], [90, 74], [150, 78], [102, 92], [136, 96],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.8" fill={C.ink} fillOpacity="0.55" stroke={C.dim} strokeWidth="0.6" />
          ))}
          <path d="M120 30 L 120 90" stroke={C.chemo} strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />
          <path d="M114 90 L 120 96 L 126 90" fill="none" stroke={C.chemo} strokeWidth="1" opacity="0.7" />
          <text x="22" y="24" fontSize="10" fill={C.dim}>
            漏斗状多孔体 · 水流滤食
          </text>
        </g>
      );
    case 'larva':
      return (
        <g>
          <ellipse cx="120" cy="70" rx="52" ry="30" fill={C.body} fillOpacity="0.4" stroke={C.membrane} strokeWidth="1.4" />
          {[28, 44, 60, 76].map((dx, i) => (
            <path
              key={i}
              d={`M ${120 - dx} ${70 - Math.sqrt(Math.max(0, 900 - dx * dx)) * 0.9} Q ${120 - dx + 6} 70 ${120 - dx} ${70 + Math.sqrt(Math.max(0, 900 - dx * dx)) * 0.9}`}
              fill="none"
              stroke={C.accent}
              strokeWidth="1.4"
              opacity="0.6"
            />
          ))}
          <circle cx="166" cy="70" r="4" fill={C.bodyDeep} fillOpacity="0.6" />
          <line x1="58" y1="104" x2="166" y2="104" stroke={C.dim} strokeWidth="0.9" />
          <path d="M162 101 L 166 104 L 162 107" fill="none" stroke={C.dim} strokeWidth="0.9" />
          <text x="62" y="118" fontSize="9" fill={C.dim}>
            前后轴
          </text>
        </g>
      );
    default:
      return null;
  }
}

export function MorphoArt({
  id,
  className,
  showScale = true,
}: {
  id: FormId;
  className?: string;
  showScale?: boolean;
}) {
  const model = morphoModel(id);
  return (
    <svg viewBox="0 0 240 140" className={className} role="img" aria-label={`${model.zh}形态示意`}>
      <Art id={id} />
      {showScale && scaleBar(model.microns)}
    </svg>
  );
}

/** 供图鉴封面使用：从 11 个模型里取一个代表 */
export function allForms(): FormId[] {
  return MORPHO_MODELS.map((m) => m.id);
}