/** 左栏：环境参数（自变量） · 干预工具 · 观察目标 */
import { IconAlien, IconClose, IconDroplet, IconEye, IconFeed, IconMutate, IconPlague, IconSmite, IconSun, IconThermometer } from './Icons';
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
  onClose?: () => void;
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

export default function LeftRail({ engine, refresh, tool, onTool, onDisturb, onClose }: Props) {
  const isDay = engine.light > 0.45;
  return (
    <aside className="glass scroll-thin flex h-full min-h-0 flex-col overflow-y-auto rounded-[24px]">
      {onClose && (
        <div className="flex items-center justify-between px-4 pb-0.5 pt-3">
          <span className="text-[11.5px] uppercase tracking-[0.12em] text-[var(--text-3)]">环境与工具</span>
          <button onClick={onClose} className="tap -mr-2 text-[var(--text-3)] hover:text-[var(--text-1)]" aria-label="收起面板">
            <IconClose size={16} />
          </button>
        </div>
      )}
      <Section
        title="环境参数"
        meta={
          <span className="text-[var(--text-2)]">
            {isDay ? '白昼' : '黑夜'} {(engine.light * 100).toFixed(0)}%
          </span>
        }
      >
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconSun size={13} className="text-[var(--text-3)]" /> 光照
              </span>
              <button
                onClick={() => {
                  engine.lightOverride = engine.lightOverride === null ? engine.light : null;
                  refresh();
                }}
                className={cx(
                  'rounded-[9px] px-2 py-1 text-[11.5px] font-medium transition-colors',
                  engine.lightOverride === null
                    ? 'bg-[var(--tint)]/16 text-[var(--tint)]'
                    : 'bg-white/10 text-[var(--text-2)]',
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
              color="var(--tint)"
              onChange={(v) => {
                engine.lightOverride = v / 100;
                refresh();
              }}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconThermometer size={13} className="text-[var(--text-3)]" /> 温度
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
              color="var(--tint)"
              onChange={(v) => {
                engine.temperature = v / 100;
                refresh();
              }}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-[var(--text-2)]">
              <span className="flex items-center gap-1.5">
                <IconDroplet size={13} className="text-[var(--text-3)]" /> 养分
              </span>
              <span className="num text-[12px] text-[var(--text-3)]">×{engine.nutrient.toFixed(2)}</span>
            </div>
            <Slider
              label="养分"
              value={Math.round(engine.nutrient * 100)}
              min={35}
              max={240}
              color="var(--tint)"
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
                  'flex min-h-[64px] flex-col items-start gap-1.5 rounded-[16px] px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.97]',
                  active
                    ? 'bg-[var(--tint)]/14 shadow-[inset_0_0_0_1px_rgba(48,209,88,.5)]'
                    : 'bg-white/[0.055] hover:bg-white/[0.09]',
                )}
              >
                <span className={cx('flex items-center gap-1.5 text-[13px] font-medium', active ? 'text-[var(--tint)]' : 'text-[var(--text-1)]')}>
                  {t.icon}
                  {t.zh}
                </span>
                <span className="line-clamp-2 text-[10.5px] leading-snug text-[var(--text-3)]">{t.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={() => onDisturb('plague')}
            className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-white/[0.06] py-2 text-[11.5px] text-[var(--text-2)] transition-colors active:bg-white/[0.12] hover:text-[var(--text-1)]"
          >
            <IconPlague size={12} /> 瘟疫
          </button>
          <button
            onClick={() => onDisturb('alien')}
            className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-white/[0.06] py-2 text-[11.5px] text-[var(--text-2)] transition-colors active:bg-white/[0.12] hover:text-[var(--text-1)]"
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
                          ? 'border-[var(--tint)] bg-[var(--tint)] text-black'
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
                  <Progress value={pct} tone={done ? 'var(--tint)' : 'rgba(235,235,245,.38)'} />
                  {!done && <p className="mt-1 line-clamp-1 text-[10.5px] leading-snug text-[var(--text-3)]">{g.hint}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>
    </aside>
  );
}