/** 左栏：环境参数（自变量） · 干预工具 · 观察目标 */
import { IconAlien, IconDroplet, IconEye, IconFeed, IconMutate, IconPlague, IconSmite, IconSun, IconThermometer } from './Icons';
import { Section, Progress, cx } from './ui/Kit';
import type { Simulation } from '../engine/Simulation';
import { GOALS } from '../engine/observe';
import type { ToolId } from './PetriScene';

interface Props {
  engine: Simulation;
  refresh: () => void;
  tool: ToolId;
  onTool: (t: ToolId) => void;
  onDisturb: (kind: 'plague' | 'alien') => void;
}

const TOOLS: { id: ToolId; zh: string; hint: string; icon: React.ReactNode; tone: string }[] = [
  { id: 'inspect', zh: '观察', hint: '点选个体，读它的性状与形态', icon: <IconEye size={15} />, tone: '#7fc4c9' },
  { id: 'feed', zh: '投喂', hint: '在皿内撒一份养分，观察谁先到', icon: <IconFeed size={15} />, tone: '#b4e05a' },
  { id: 'mutate', zh: '诱发突变', hint: '让一处区域发生突变，新性状随机出现', icon: <IconMutate size={15} />, tone: '#a98ade' },
  { id: 'stress', zh: '环境胁迫', hint: '清除一小片区域，模拟热激或毒性冲击', icon: <IconSmite size={15} />, tone: '#c4603f' },
];

function Slider({
  value,
  min,
  max,
  color,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  color: string;
  onChange: (v: number) => void;
  label: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range"
      aria-label={label}
      className="slider"
      min={min}
      max={max}
      value={Math.round(value)}
      style={{ ['--track-c' as string]: color, ['--pct' as string]: `${pct}%` }}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export default function LeftRail({ engine, refresh, tool, onTool, onDisturb }: Props) {
  const isDay = engine.light > 0.45;
  return (
    <aside className="scroll-thin flex h-full min-h-0 flex-col overflow-y-auto rounded-[18px] border border-[var(--line)] bg-[rgba(16,23,18,.72)] backdrop-blur-xl">
      <Section
        title="环境参数"
        meta={
          <span className={isDay ? 'text-[var(--agar)]' : 'text-[var(--chemo)]'}>
            {isDay ? '白昼' : '黑夜'} {(engine.light * 100).toFixed(0)}%
          </span>
        }
      >
        <div className="space-y-4">
          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconSun size={13} className="text-[var(--agar)]" /> 光照
              </span>
              <button
                onClick={() => {
                  engine.lightOverride = engine.lightOverride === null ? engine.light : null;
                  refresh();
                }}
                className={cx(
                  'rounded-full border px-2 py-0.5 text-[11px]',
                  engine.lightOverride === null
                    ? 'border-[var(--bud)]/45 text-[var(--bud)]'
                    : 'border-[var(--line)] text-[var(--text-3)]',
                )}
              >
                {engine.lightOverride === null ? '昼夜循环' : '固定'}
              </button>
            </div>
            <Slider
              label="光照"
              value={Math.round((engine.lightOverride ?? engine.light) * 100)}
              min={0}
              max={100}
              color="#cbae7e"
              onChange={(v) => {
                engine.lightOverride = v / 100;
                refresh();
              }}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconThermometer size={13} className="text-[var(--hunter)]" /> 温度
              </span>
              <span className="num text-[12px] text-[var(--text-3)]">
                {(engine.temperature * 40).toFixed(0)} °C
              </span>
            </div>
            <Slider
              label="温度"
              value={Math.round(engine.temperature * 100)}
              min={0}
              max={100}
              color="#c4603f"
              onChange={(v) => {
                engine.temperature = v / 100;
                refresh();
              }}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconDroplet size={13} className="text-[var(--bud)]" /> 养分
              </span>
              <span className="num text-[12px] text-[var(--text-3)]">×{engine.nutrient.toFixed(2)}</span>
            </div>
            <Slider
              label="养分"
              value={Math.round(engine.nutrient * 100)}
              min={35}
              max={240}
              color="#b4e05a"
              onChange={(v) => {
                engine.nutrient = v / 100;
                refresh();
              }}
            />
            <p className="caption mt-1">分解者会把尸体碎屑还原成养分</p>
          </div>
        </div>
      </Section>

      <div className="hairline" />

      <Section title="干预工具" meta="一次只做一件事">
        <div className="grid grid-cols-2 gap-2">
          {TOOLS.map((t) => {
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onTool(t.id)}
                aria-pressed={active}
                className={cx(
                  'flex min-h-[64px] flex-col items-start gap-1.5 rounded-[12px] border px-2.5 py-2 text-left transition-colors',
                  active
                    ? 'border-transparent bg-white/[0.07]'
                    : 'border-[var(--line)] bg-white/[0.02] hover:border-[var(--line-strong)]',
                )}
                style={active ? { boxShadow: `inset 0 0 0 1px ${t.tone}66` } : undefined}
              >
                <span className="flex items-center gap-1.5 text-[13px]" style={{ color: active ? t.tone : undefined }}>
                  {t.icon}
                  {t.zh}
                </span>
                <span className="text-[11px] leading-snug text-[var(--text-3)]">{t.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={() => onDisturb('plague')}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--line)] py-1.5 text-[11.5px] text-[var(--text-2)] hover:border-[var(--hunter)]/50 hover:text-[var(--hunter)]"
          >
            <IconPlague size={12} /> 瘟疫
          </button>
          <button
            onClick={() => onDisturb('alien')}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--line)] py-1.5 text-[11.5px] text-[var(--text-2)] hover:border-[var(--chemo)]/60 hover:text-[var(--chemo)]"
          >
            <IconAlien size={12} /> 外来种
          </button>
        </div>
        <p className="caption mt-2">扰动前先在记录里写下假设，才知道该看什么。</p>
      </Section>

      <div className="hairline" />

      <Section title="观察目标" meta="本次实验">
        <ul className="space-y-3">
          {GOALS.map((g) => {
            const v = g.value(engine);
            const done = v >= g.target;
            const pct = Math.min(1, g.target === 0 ? 1 : v / g.target);
            return (
              <li key={g.id}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[12.5px]">
                    <span
                      className={cx(
                        'flex h-4 w-4 items-center justify-center rounded-full border text-[9px]',
                        done
                          ? 'border-[var(--bud)] bg-[var(--bud)] text-[#0b0f0c]'
                          : 'border-[var(--line-strong)] text-transparent',
                      )}
                    >
                      ✓
                    </span>
                    {g.zh}
                  </span>
                  <span className="num text-[11px] text-[var(--text-3)]">{g.label(v)}</span>
                </div>
                <div className="mt-1.5 pl-[22px]">
                  <Progress value={pct} tone={done ? '#b4e05a' : '#3f93a3'} />
                  {!done && <p className="mt-1 text-[11px] leading-snug text-[var(--text-3)]">{g.hint}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>
    </aside>
  );
}