/** 右栏：种群构成 · 个体档案 · 事件流 */
import { MorphoArt } from '../content/morphology';
import { formOf } from '../content/morphology';
import { morphoModel, traitCard } from '../content/knowledge';
import { IconChevron, IconClose, IconInfo } from './Icons';
import { Donut, Progress, Section, STRATEGY_COLOR, STRATEGY_LABEL, cx } from './ui/Kit';
import type { Simulation } from '../engine/Simulation';
import type { Agent, Strategy } from '../engine/types';

interface Props {
  engine: Simulation;
  selected: Agent | null;
  onOpenTrait: (id: Agent['genome']['organelles'][number]) => void;
  onClearSelection: () => void;
  onOpenJournal: () => void;
  onClose?: () => void;
}

const EVENT_TONE: Record<string, string> = {
  organelle: '#b4e05a',
  colony: '#7fc4c9',
  route: '#cbae7e',
  earth: '#d8c68a',
  extinction: '#c4603f',
  milestone: 'rgba(238,243,234,.5)',
  god: '#a98ade',
  cannibal: '#c4603f',
  differentiate: '#7fc4c9',
  apex: '#c4603f',
};

export default function RightRail({ engine, selected, onOpenTrait, onClearSelection, onOpenJournal, onClose }: Props) {
  const counts = engine.compositionCounts();
  const comp = engine.composition();
  const order: Strategy[] = ['photosynthesizer', 'chemotroph', 'decomposer', 'symbiote', 'hunter', 'gatherer'];
  const total = order.reduce((s, k) => s + (counts[k] ?? 0), 0);
  const alive = engine.agents.filter((a) => a.alive);
  const avgGen = alive.length ? alive.reduce((s, a) => s + a.generation, 0) / alive.length : 0;

  // 事件流只留可读的观察记录：去掉胜负叙事，同一条内容只出现一次
  const seen = new Set<string>();
  const events: typeof engine.events = [];
  for (let i = engine.events.length - 1; i >= 0 && events.length < 9; i--) {
    const e = engine.events[i];
    if (e.type === 'apex' || seen.has(e.zh)) continue;
    seen.add(e.zh);
    events.push(e);
  }

  return (
    <aside className="glass scroll-thin flex h-full min-h-0 flex-col overflow-y-auto rounded-[24px]">
      {onClose && (
        <div className="flex items-center justify-between px-4 pb-0.5 pt-3">
          <span className="text-[11.5px] uppercase tracking-[0.12em] text-[var(--text-3)]">档案与事件</span>
          <button onClick={onClose} className="tap -mr-2 text-[var(--text-3)] hover:text-[var(--text-1)]" aria-label="收起面板">
            <IconClose size={16} />
          </button>
        </div>
      )}
      <Section title="种群构成" meta={`${total} 个体`}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Donut
              size={92}
              thickness={9}
              data={order.map((k) => ({ color: STRATEGY_COLOR[k], value: counts[k] ?? 0 }))}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="num text-[15px]">{total}</span>
              <span className="mt-1 text-[10px] text-[var(--text-3)]">存活</span>
            </div>
          </div>
          <ul className="flex-1 space-y-1.5">
            {order
              .filter((k) => (counts[k] ?? 0) > 0 || k === 'photosynthesizer' || k === 'hunter')
              .map((k) => (
                <li key={k} className="flex items-center gap-2 text-[12px]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: STRATEGY_COLOR[k] }} />
                  <span className="flex-1 truncate text-[var(--text-2)]">{STRATEGY_LABEL[k]}</span>
                  <span className="num text-[11px] text-[var(--text-3)]">
                    {((comp[k] ?? 0) * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
          </ul>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--line)] pt-3">
          <div>
            <div className="overline">多细胞群体</div>
            <div className="num mt-1 text-[14px]">{engine.colonies.size}</div>
          </div>
          <div>
            <div className="overline">平均世代</div>
            <div className="num mt-1 text-[14px]">{avgGen.toFixed(0)}</div>
          </div>
          <div>
            <div className="overline">细胞器</div>
            <div className="num mt-1 text-[14px]">{engine.seenOrganelles.size}</div>
          </div>
        </div>
      </Section>

      <div className="hairline" />

      <Section
        title="个体档案"
        action={
          selected ? (
            <button onClick={onClearSelection} className="text-[11.5px] text-[var(--tint)] hover:opacity-80">
              取消选中
            </button>
          ) : undefined
        }
      >
        {!selected ? (
          <div className="rounded-[18px] border border-dashed border-white/15 px-3 py-6 text-center">
            <p className="text-[12.5px] text-[var(--text-2)]">点选培养皿里的任意一个细胞</p>
            <p className="caption mt-1">这里会显示它的形态、性状与知识卡</p>
          </div>
        ) : (
          <div>
            <div className="flex items-start gap-3">
              <div className="h-[62px] w-[96px] shrink-0 overflow-hidden rounded-[14px] bg-black/30 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.1)]">
                <MorphoArt id={formOf(selected)} showScale={false} className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="num text-[13px]">#{selected.id}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-[var(--text-2)]">
                    {STRATEGY_LABEL[selected.strategy]}
                  </span>
                  {selected.role && (
                    <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] text-[var(--text-3)]">
                      {selected.role === 'core'
                        ? '核心'
                        : selected.role === 'worker'
                          ? '采集'
                          : selected.role === 'guard'
                            ? '守卫'
                            : selected.role === 'brooder'
                              ? '繁殖'
                              : '养护'}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[12px] text-[var(--text-3)]">
                  {morphoModel(formOf(selected)).zh} · {morphoModel(formOf(selected)).real.split(' ')[0]}
                </p>
                <div className="mt-2">
                  <div className="mb-1 flex justify-between text-[10.5px] text-[var(--text-3)]">
                    <span>能量</span>
                    <span className="num">{selected.energy.toFixed(0)}</span>
                  </div>
                  <Progress value={selected.energy / 100} tone="var(--tint)" />
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {selected.genome.organelles.length === 0 && (
                <span className="text-[11.5px] text-[var(--text-3)]">还没有演化出任何细胞器</span>
              )}
              {selected.genome.organelles.map((id) => {
                const card = traitCard(id);
                if (!card) return null;
                return (
                  <button
                    key={id}
                    onClick={() => onOpenTrait(id)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11.5px] text-[var(--text-2)] transition-colors active:bg-white/[0.14] hover:text-[var(--text-1)]"
                    style={{ borderColor: `${card.hue}40` }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: card.hue }} />
                    {card.zh}
                  </button>
                );
              })}
            </div>
            {selected.genome.organelles.length > 0 && (
              <p className="mt-2 flex items-center gap-1 text-[11px] text-[var(--text-3)]">
                <IconInfo size={11} /> 点性状打开知识卡
              </p>
            )}
          </div>
        )}
      </Section>

      <div className="hairline" />

      <Section title="事件流" meta="自动留档">
        <ul className="space-y-2.5">
          {events.length === 0 && <li className="caption">还没有事件。把配速调快一点。</li>}
          {events.map((e, i) => (
            <li key={`${e.tick}-${i}`} className="event-in flex gap-2.5">
              <span className="num mt-0.5 w-[46px] shrink-0 text-right text-[10.5px] text-[var(--text-3)]">
                {e.tick.toLocaleString()}
              </span>
              <span
                className="mt-[6px] h-1 w-1 shrink-0 rounded-full"
                style={{ background: EVENT_TONE[e.type] ?? 'var(--text-3)' }}
              />
              <span className="text-[12px] leading-relaxed text-[var(--text-2)]">{e.zh}</span>
            </li>
          ))}
        </ul>
        <button
          onClick={onOpenJournal}
          className={cx('mt-3 flex min-h-[36px] items-center gap-1 text-[11.5px] text-[var(--tint)] hover:opacity-80')}
        >
          想看得更远？在「实验记录」里复盘全部证据 <IconChevron size={11} />
        </button>
      </Section>
    </aside>
  );
}