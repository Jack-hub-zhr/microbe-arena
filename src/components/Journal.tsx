/** 实验记录：假设 → 变量 → 证据 → 结论 → 报告 */
import { useState } from 'react';
import {
  CONCLUSION_LABEL,
  buildReportHTML,
  downloadReport,
  captureJournal,
  type Conclusion,
  type JournalState,
} from '../engine/observe';
import { INQUIRY_PROMPTS, TRAIT_CARDS } from '../content/knowledge';
import { Section, cx } from './ui/Kit';
import { IconChevron, IconForward, IconScroll } from './Icons';
import type { Simulation } from '../engine/Simulation';
import type { OrganelleId } from '../engine/lineages';

interface Props {
  journal: JournalState;
  engine: Simulation;
  onChange: (patch: Partial<JournalState>) => void;
  onBack: () => void;
  onOpenTrait: (id: OrganelleId) => void;
}

const STEPS = [
  { n: '01', zh: '提出假设', d: '一句话写清要验证什么' },
  { n: '02', zh: '设置变量', d: '光照 / 温度 / 养分，一次只改一个' },
  { n: '03', zh: '运行观察', d: '暂停、倍速、点选一个种群盯住' },
  { n: '04', zh: '记录证据', d: '事件流与快照自动留档' },
  { n: '05', zh: '得出结论', d: '支持、推翻，或需要再试' },
];

export default function Journal({ journal, engine, onChange, onBack, onOpenTrait }: Props) {
  const [copied, setCopied] = useState(false);
  const s = journal.snapshot;

  const print = () => {
    const html = buildReportHTML(journal, engine);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 400);
  };

  const copy = async () => {
    const lines = [
      '# Petri Lab 实验记录',
      `世代：${engine.tick}`,
      `假设：${journal.hypothesis || '—'}`,
      `结论：${journal.conclusion ? CONCLUSION_LABEL[journal.conclusion] : '未填写'}`,
      `说明：${journal.note || '—'}`,
      `证据：${journal.evidence.slice(-5).map((e) => `${e.tick} ${e.zh}`).join('；') || '—'}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* 剪贴板不可用时静默 */
    }
  };

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[980px] px-4 pb-20 pt-6 sm:px-6">
        <button
          onClick={onBack}
          className="mb-4 flex min-h-[36px] items-center gap-1 text-[13px] font-medium text-[var(--tint)] hover:opacity-80"
        >
          <IconChevron size={12} className="rotate-180" /> 回到实验台
        </button>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[34px] font-semibold leading-none tracking-[-0.035em] sm:text-[42px]">
              实验记录
            </h1>
            <p className="body mt-2 max-w-[600px]">
              一次实验只有能被复述，才算做完。这里保存你的假设、变量、证据与结论，最后导出成一份可以提交的报告。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onChange(captureJournal(engine, journal));
              }}
              className="rounded-full border border-[var(--line-strong)] px-3.5 py-2 text-[12.5px] text-[var(--text-1)] hover:bg-white/[0.06]"
            >
              记录此刻快照
            </button>
            <button
              onClick={() => {
                const merged = captureJournal(engine, journal);
                onChange(merged);
                downloadReport(merged, engine);
              }}
              className="flex items-center gap-1.5 rounded-full bg-[var(--bud)] px-4 py-2 text-[12.5px] font-medium text-[#0b0f0c]"
            >
              导出报告 <IconForward size={12} />
            </button>
          </div>
        </div>

        {/* 五步 */}
        <div className="scroll-thin mt-5 flex gap-2 overflow-x-auto pb-1">
          {STEPS.map((st, i) => (
            <div
              key={st.n}
              className="min-w-[152px] flex-1 rounded-[16px] border border-[var(--line)] bg-white/[0.05] px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span className="num text-[10.5px] text-[var(--bud)]">{st.n}</span>
                <span className="text-[12.5px] font-medium">{st.zh}</span>
                {i === 0 && journal.hypothesis.trim() && <span className="ml-auto text-[10.5px] text-[var(--bud)]">✓</span>}
                {i === 3 && s && <span className="ml-auto text-[10.5px] text-[var(--bud)]">✓</span>}
                {i === 4 && journal.conclusion && <span className="ml-auto text-[10.5px] text-[var(--bud)]">✓</span>}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[var(--text-3)]">{st.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          {/* 左：假设与结论 */}
          <div className="space-y-4">
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <label className="overline" htmlFor="hypothesis">
                ① 假设
              </label>
              <textarea
                id="hypothesis"
                value={journal.hypothesis}
                onChange={(e) => onChange({ hypothesis: e.target.value })}
                placeholder="例：把光照从 80% 降到 40% 后，光合者的占比会先下降，猎手随后下降。"
                rows={3}
                maxLength={240}
                className="mt-2 w-full resize-none rounded-[14px] border border-[var(--line)] bg-black/25 px-3 py-2.5 text-[14px] leading-relaxed text-[var(--text-1)] outline-none focus:border-[var(--line-strong)] placeholder:text-[var(--text-3)]"
              />
              <p className="caption mt-1.5">只改一个变量，结论才归因得清。</p>
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <div className="overline">④ 证据</div>
              {journal.evidence.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[var(--text-3)]">
                  还没有证据。回到实验台，点「记录此刻」或「记录快照」。
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {journal.evidence
                    .slice()
                    .reverse()
                    .map((e, i) => (
                      <li key={`${e.tick}-${i}`} className="flex gap-2.5 text-[12.5px]">
                        <span className="num w-[52px] shrink-0 text-right text-[10.5px] text-[var(--text-3)]">
                          {e.tick.toLocaleString()}
                        </span>
                        <span className="text-[var(--text-2)]">{e.zh}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <div className="overline">⑤ 结论</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['support', 'refute', 'retry'] as Conclusion[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => onChange({ conclusion: c })}
                    className={cx(
                      'rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors',
                      journal.conclusion === c
                        ? 'border-[var(--bud)]/60 bg-[var(--bud)]/12 text-[var(--bud)]'
                        : 'border-[var(--line)] text-[var(--text-2)] hover:border-[var(--line-strong)]',
                    )}
                  >
                    {CONCLUSION_LABEL[c]}
                  </button>
                ))}
              </div>
              <textarea
                value={journal.note}
                onChange={(e) => onChange({ note: e.target.value })}
                placeholder="写清哪一条证据支持了这个结论，或者为什么还需要再试。"
                rows={3}
                maxLength={300}
                className="mt-3 w-full resize-none rounded-[14px] border border-[var(--line)] bg-black/25 px-3 py-2.5 text-[13.5px] leading-relaxed text-[var(--text-1)] outline-none focus:border-[var(--line-strong)] placeholder:text-[var(--text-3)]"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={print}
                  className="rounded-full border border-[var(--line)] px-3 py-1.5 text-[12px] text-[var(--text-2)] hover:text-[var(--text-1)]"
                >
                  打印
                </button>
                <button
                  onClick={copy}
                  className="rounded-full border border-[var(--line)] px-3 py-1.5 text-[12px] text-[var(--text-2)] hover:text-[var(--text-1)]"
                >
                  {copied ? '已复制 ✓' : '复制要点'}
                </button>
                <span className="ml-auto self-center text-[11px] text-[var(--text-3)]">
                  报告含假设、变量、证据、结论与教材对照
                </span>
              </div>
            </div>
          </div>

          {/* 右：变量快照与提问 */}
          <div className="space-y-4">
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <div className="flex items-center justify-between">
                <span className="overline">② 变量快照</span>
                {s && <span className="num text-[10.5px] text-[var(--text-3)]">第 {s.tick.toLocaleString()} 代</span>}
              </div>
              {!s ? (
                <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--text-3)]">
                  还没有快照。点击「记录此刻快照」，把当前的光照、温度、养分与种群构成固定下来。
                </p>
              ) : (
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {[
                    ['光照', `${Math.round(s.light * 100)}%`],
                    ['温度', `${Math.round(s.temperature * 40)} °C`],
                    ['养分', `${s.nutrient.toFixed(2)}×`],
                    ['存活', `${s.population}`],
                    ['光合者', `${(s.photo * 100).toFixed(0)}%`],
                    ['猎手', `${(s.hunter * 100).toFixed(0)}%`],
                    ['多细胞群体', `${s.colonies}`],
                    ['已解锁性状', `${engine.seenOrganelles.size}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-2 border-b border-[var(--line)] pb-1.5">
                      <dt className="text-[11.5px] text-[var(--text-3)]">{k}</dt>
                      <dd className="num text-[12.5px] text-[var(--text-1)]">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <div className="overline">可以接着问的问题</div>
              <ul className="mt-2 space-y-2.5">
                {INQUIRY_PROMPTS.slice(0, 5).map((p) => (
                  <li key={p.question} className="text-[12.5px] leading-relaxed text-[var(--text-2)]">
                    · {p.question}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <div className="flex items-center gap-2">
                <IconScroll size={13} className="text-[var(--bud)]" />
                <span className="text-[12.5px] font-medium">本次已解锁</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[...engine.seenOrganelles].length === 0 && (
                  <span className="text-[11.5px] text-[var(--text-3)]">还没有。让突变发生。</span>
                )}
                {[...engine.seenOrganelles].map((id) => {
                  const card = TRAIT_CARDS.find((c) => c.id === id);
                  if (!card) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => onOpenTrait(id)}
                      className="rounded-full border border-[var(--line)] px-2 py-1 text-[11.5px] text-[var(--text-2)] hover:text-[var(--text-1)]"
                    >
                      {card.zh}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <Section title="报告里会写什么" className="mt-6 rounded-[20px] border border-[var(--line)] bg-white/[0.05]">
          <p className="body">
            导出的单文件 HTML 包含：假设原文、变量与种群快照、事件流证据、结论与说明、
            本次出现的细胞器及其代表生物 / 年代 / 教材考点。打开即可打印，也可以直接作为作业附件提交。
          </p>
        </Section>
      </div>
    </div>
  );
}