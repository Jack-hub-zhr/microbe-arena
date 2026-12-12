/** 底部实验记录条：假设 → 证据 → 结论，随时可导出 */
import { IconCheck, IconForward } from './Icons';
import { cx } from './ui/Kit';
import type { Conclusion, JournalState } from '../engine/observe';

interface Props {
  journal: JournalState;
  onHypothesis: (v: string) => void;
  onConclusion: (v: Conclusion) => void;
  onCapture: () => void;
  onExport: () => void;
  onOpen: () => void;
}

const CONCLUSIONS: { id: Conclusion; label: string }[] = [
  { id: 'support', label: '支持假设' },
  { id: 'refute', label: '推翻假设' },
  { id: 'retry', label: '需要再试' },
];

export default function RecordStrip({ journal, onHypothesis, onConclusion, onCapture, onExport, onOpen }: Props) {
  return (
    <div className="glass relative z-20 mx-3 mb-3 shrink-0 rounded-[22px] px-3 py-2">
      <div className="flex items-center gap-3">
        <span className="hidden shrink-0 text-[11.5px] text-[var(--text-3)] sm:inline">实验记录</span>

        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full bg-black/30 px-3.5 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.1)]">
          <span className="shrink-0 text-[10.5px] text-[var(--text-3)]">假设</span>
          <input
            value={journal.hypothesis}
            onChange={(e) => onHypothesis(e.target.value)}
            placeholder="例：光照减半后，光合者占比会先下降"
            className="h-full w-full min-w-0 bg-transparent text-[12.5px] text-[var(--text-1)] outline-none placeholder:text-[var(--text-3)]"
            maxLength={90}
          />
        </div>

        <div className="hidden shrink-0 items-center rounded-full bg-white/[0.07] p-[3px] md:flex">
          {CONCLUSIONS.map((c) => (
            <button
              key={c.id}
              onClick={() => onConclusion(c.id)}
              className={cx(
                'rounded-full px-2.5 py-[5px] text-[11.5px] font-medium transition-all duration-200',
                journal.conclusion === c.id
                  ? 'bg-white/[0.2] text-[var(--text-1)] shadow-[0_1px_4px_rgba(0,0,0,.35)]'
                  : 'text-[var(--text-3)] hover:text-[var(--text-2)]',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onCapture}
            className="hidden min-h-[34px] items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11.5px] text-[var(--text-2)] transition-colors hover:bg-white/[0.12] sm:flex"
          >
            <IconCheck size={12} /> 记录快照
          </button>
          <button
            onClick={onExport}
            className="flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--tint)] px-3.5 py-1.5 text-[11.5px] font-semibold text-black shadow-[0_6px_18px_-8px_rgba(48,209,88,.8)] transition-transform active:scale-95"
          >
            导出报告 <IconForward size={12} />
          </button>
          <button
            onClick={onOpen}
            className="hidden rounded-full px-2 py-1.5 text-[11.5px] text-[var(--text-3)] hover:text-[var(--text-1)] sm:block"
          >
            展开
          </button>
        </div>
      </div>
    </div>
  );
}