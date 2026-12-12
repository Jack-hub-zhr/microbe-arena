/** 图鉴 · 谱系 · 地史 —— 长期目标与收集的独立出口 */
import { useState } from 'react';
import { MorphoArt, allForms } from '../content/morphology';
import {
  ERA_ENTRIES,
  MORPHO_MODELS,
  TRAIT_CARDS,
  formatEra,
  morphoModel,
  type FormId,
} from '../content/knowledge';
import { EARTH_EVENTS, ROUTES, TRAITS } from '../engine/lineages';
import type { CodexState } from '../engine/observe';
import { codexRate } from '../engine/observe';
import { Chip, Donut, Sheet, cx } from './ui/Kit';
import { IconChevron } from './Icons';
import type { OrganelleId } from '../engine/lineages';

interface Props {
  codex: CodexState;
  onOpenTrait: (id: OrganelleId) => void;
  onBack: () => void;
}

type Tab = 'form' | 'trait' | 'lineage' | 'earth';

const BRANCH_ORDER = ['细菌', '古菌', '内共生', '真核', '多细胞起源', '动物', '植物', '真菌'];

export default function Codex({ codex, onOpenTrait, onBack }: Props) {
  const [tab, setTab] = useState<Tab>('form');
  const [formDetail, setFormDetail] = useState<FormId | null>(null);
  const rate = codexRate(codex);
  const unlockedTrait = new Set(codex.traits);
  const unlockedForm = new Set(codex.forms);

  const detail = formDetail ? morphoModel(formDetail) : null;
  const formUnlocked = formDetail ? unlockedForm.has(formDetail) : false;

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] px-4 pb-16 pt-6 sm:px-6">
        {/* 页头 */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <button
              onClick={onBack}
              className="mb-4 flex min-h-[36px] items-center gap-1 text-[13px] font-medium text-[var(--tint)] hover:opacity-80"
            >
              <IconChevron size={12} className="rotate-180" /> 回到实验台
            </button>
            <h1 className="text-[34px] font-semibold leading-none tracking-[-0.035em] sm:text-[42px]">
              图鉴与谱系
            </h1>
            <p className="body mt-2 max-w-[560px]">
              收集不是奖励，是观察的索引。每解锁一项性状或形态，这里就多一张能讲清楚的卡片。
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-[20px] border border-[var(--line)] bg-white/[0.05] px-4 py-3">
            <div className="relative">
              <Donut size={64} thickness={6} data={[{ color: '#b4e05a', value: rate }, { color: 'rgba(238,243,234,.06)', value: 1 - rate }]} total={1} />
              <span className="absolute inset-0 flex items-center justify-center num text-[13px]">
                {Math.round(rate * 100)}%
              </span>
            </div>
            <div className="text-[12px] leading-relaxed text-[var(--text-2)]">
              <div>
                性状 <span className="num">{codex.traits.length}</span> / {TRAIT_CARDS.length}
              </div>
              <div>
                形态 <span className="num">{codex.forms.length}</span> / {MORPHO_MODELS.length}
              </div>
            </div>
          </div>
        </div>

        {/* 分段 */}
        <div className="scroll-thin -mx-4 mt-6 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[
            { id: 'form' as Tab, label: '形态模型', n: `${codex.forms.length}/${MORPHO_MODELS.length}` },
            { id: 'trait' as Tab, label: '性状图鉴', n: `${codex.traits.length}/${TRAIT_CARDS.length}` },
            { id: 'lineage' as Tab, label: '谱系与路线', n: `${codex.routes.length}/${Object.keys(ROUTES).length}` },
            { id: 'earth' as Tab, label: '地史编年', n: `${codex.earth.length}/${Object.keys(EARTH_EVENTS).length}` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                'flex shrink-0 items-baseline gap-2 rounded-[12px] px-3.5 py-2 text-[13px] font-medium transition-all duration-200',
                tab === t.id
                  ? 'bg-white/[0.18] text-[var(--text-1)] shadow-[0_1px_4px_rgba(0,0,0,.35)]'
                  : 'text-[var(--text-3)] hover:text-[var(--text-2)]',
              )}
            >
              {t.label}
              <span className="num text-[10.5px] opacity-60">{t.n}</span>
            </button>
          ))}
        </div>

        <div className="mt-5">
          {tab === 'form' && (
            <div>
              <p className="body mb-4 max-w-[760px]">
                每个形态都指到一个真实物种、一组可量化的几何参数、一条可执行的生成规则。三者齐了才叫模型，
                不是贴图。图中右下角统一带尺度条。
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {allForms().map((id) => {
                  const m = morphoModel(id);
                  const got = unlockedForm.has(id);
                  return (
                    <button
                      key={id}
                      onClick={() => setFormDetail(id)}
                      className={cx(
                        'group overflow-hidden rounded-[20px] border bg-[var(--surface-1)] text-left transition-colors',
                        got ? 'border-[var(--line)] hover:border-[var(--line-strong)]' : 'border-[var(--line)] opacity-70',
                      )}
                    >
                      <div className="relative h-[150px] w-full bg-[radial-gradient(120%_100%_at_50%_0%,rgba(63,147,163,.12),transparent_70%)]">
                        <MorphoArt id={id} className="h-full w-full" />
                        <span className="absolute left-3 top-2.5 text-[10.5px] text-[var(--text-3)]">
                          {got ? '已观察' : '未解锁'}
                        </span>
                      </div>
                      <div className="border-t border-[var(--line)] px-3.5 py-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[14px] font-medium">{m.zh}</span>
                          <span className="num text-[10.5px] text-[var(--text-3)]">{m.size}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-3)]">
                          {m.structure}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trait' && (
            <div>
              <p className="body mb-4 max-w-[760px]">
                每张卡固定六字段：名称、一句话原理、代表生物、起源年代、教材考点、常见误解。
                灰掉的是还没在培养皿里出现过的性状。
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {TRAIT_CARDS.map((c) => {
                  const got = unlockedTrait.has(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => got && onOpenTrait(c.id)}
                      disabled={!got}
                      className={cx(
                        'rounded-[18px] border p-3.5 text-left transition-colors',
                        got
                          ? 'border-[var(--line)] bg-[var(--surface-1)] hover:border-[var(--line-strong)]'
                          : 'cursor-default border-[var(--line)] bg-white/[0.04] opacity-55',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: got ? c.hue : 'rgba(238,243,234,.2)' }} />
                        <span className="text-[14px] font-medium">{c.zh}</span>
                        <span className="text-[11px] text-[var(--text-3)]">{c.en}</span>
                        <span className="ml-auto num text-[10.5px] text-[var(--text-3)]">
                          {formatEra(c.eraMa).replace('约 ', '')}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--text-2)]">
                        {got ? c.principle : `未解锁 · 需要先出现「${TRAITS[c.id].zh}」`}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[var(--text-3)]">
                        <span className="rounded-full border border-[var(--line)] px-1.5 py-0.5">{c.branch}</span>
                        <span className="truncate">{got ? c.syllabus : '在实验台里等它自己出现'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'lineage' && (
            <div className="space-y-6">
              <div className="grid gap-3 md:grid-cols-3">
                {Object.values(ROUTES).map((r) => {
                  const got = codex.routes.includes(r.id);
                  return (
                    <div
                      key={r.id}
                      className={cx(
                        'rounded-[20px] border p-4',
                        got ? 'border-[var(--line-strong)] bg-[var(--surface-1)]' : 'border-[var(--line)] bg-white/[0.04]',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-medium" style={{ color: got ? r.hue : undefined }}>
                          {r.zh}
                        </span>
                        <span className="text-[10.5px] text-[var(--text-3)]">{got ? '已达成' : '未达成'}</span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-[var(--text-3)]">{r.realZh} · {formatEra(r.eraMa)}</p>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--text-2)]">{r.descZh}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {r.requires.map((t) => (
                          <span key={t} className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[10.5px] text-[var(--text-3)]">
                            {TRAITS[t].zh}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <h3 className="text-[14px] font-medium">性状时间轴</h3>
                  <span className="caption">按起源年代排序 · 单位：百万年前</span>
                </div>
                <div className="space-y-1.5">
                  {[...TRAIT_CARDS].sort((a, b) => b.eraMa - a.eraMa).map((c) => {
                    const got = unlockedTrait.has(c.id);
                    const pct = Math.max(0.04, Math.min(1, c.eraMa / 3600));
                    return (
                      <button
                        key={c.id}
                        onClick={() => got && onOpenTrait(c.id)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <span className="w-[74px] shrink-0 text-[11.5px] text-[var(--text-2)]">{c.zh}</span>
                        <span className="relative h-4 flex-1">
                          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--line)]" />
                          <span
                            className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full"
                            style={{ left: `${pct * 100}%`, background: got ? c.hue : 'rgba(238,243,234,.22)' }}
                          />
                        </span>
                        <span className="num w-[86px] shrink-0 text-right text-[10.5px] text-[var(--text-3)]">
                          {c.eraMa >= 100 ? `${(c.eraMa / 100).toFixed(1).replace(/\.0$/, '')} 亿年` : `${(c.eraMa * 100).toLocaleString('zh-CN')} 万年`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
                <h3 className="mb-2 text-[14px] font-medium">谱系结构：六次分叉</h3>
                <p className="mb-3 text-[12.5px] leading-relaxed text-[var(--text-2)]">
                  细菌与古菌分化 → 一次内共生得到线粒体 → 叶绿体再次内共生 → 黏连与群体感应 → 多细胞化 →
                  动物、植物、真菌各自展开。培养皿里只能看到这条路的极小一段，所以要用图鉴补上缺的部分。
                </p>
                <div className="flex flex-wrap gap-2">
                  {BRANCH_ORDER.map((b) => (
                    <span key={b} className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[11.5px] text-[var(--text-2)]">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'earth' && (
            <div>
              <p className="body mb-4 max-w-[760px]">
                每条都标注证据等级：已确证 / 主流观点 / 假说。把假说写成定论，是这一章最需要避免的错误。
              </p>
              <ol className="relative ml-1 border-l border-[var(--line)] pl-5">
                {ERA_ENTRIES.map((e) => {
                  const got = codex.earth.includes(e.id);
                  return (
                    <li key={e.id} className="relative pb-6">
                      <span
                        className="absolute -left-[26px] top-1.5 h-2 w-2 rounded-full"
                        style={{ background: got ? '#b4e05a' : 'rgba(238,243,234,.2)' }}
                      />
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[14px] font-medium">{e.zh}</span>
                        <span className="num text-[10.5px] text-[var(--text-3)]">
                          {e.ma === 0 ? '现在' : formatEra(e.ma)}
                        </span>
                        <span className="rounded-full border border-[var(--line)] px-1.5 py-0.5 text-[10px] text-[var(--text-3)]">
                          {e.confidence}
                        </span>
                      </div>
                      <p className="mt-1 max-w-[720px] text-[12.5px] leading-relaxed text-[var(--text-2)]">{e.text}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      </div>

      <Sheet
        open={Boolean(detail)}
        onClose={() => setFormDetail(null)}
        title={detail ? `${detail.zh} · ${detail.en}` : ''}
        subtitle={detail ? detail.real : ''}
        wide
      >
        {detail && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[18px] border border-[var(--line)] bg-black/20">
              <MorphoArt id={detail.id} className="h-[240px] w-full" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[16px] border border-[var(--line)] p-3.5">
                <div className="overline">关键结构</div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-2)]">{detail.structure}</p>
              </div>
              <div className="rounded-[16px] border border-[var(--line)] p-3.5">
                <div className="overline">尺度</div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-2)]">{detail.size}</p>
              </div>
              <div className="rounded-[16px] border border-[var(--line)] p-3.5">
                <div className="overline">生成规则</div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-2)]">{detail.rule}</p>
              </div>
              <div className="rounded-[16px] border border-[var(--line)] p-3.5">
                <div className="overline">教材考点</div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-2)]">{detail.syllabus}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] text-[var(--text-3)]">需要性状</span>
              {detail.needs.map((n) => (
                <Chip key={n}>{TRAITS[n as OrganelleId]?.zh ?? n}</Chip>
              ))}
              <span className="ml-auto text-[11.5px] text-[var(--text-3)]">
                {formUnlocked ? '已在培养皿中观察到' : '未解锁'}
              </span>
            </div>
            <p className="text-[11.5px] leading-relaxed text-[var(--text-3)]">
              校验：图上不出现眼睛、嘴、牙齿、脊椎与卡通表情；尺度条与体径标注一致；群体细胞数按 2 的幂增长。
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}