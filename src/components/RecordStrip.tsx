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
    <div className="relative z-20 shrink-0 border-t border-[var(--line)] bg-[rgba(12,18,14,.8)] px-4 py-2.5 backdrop-blur-xl sm:px-5">
      <div className="flex items-center gap-3">
        <span className="hidden shrink-0 text-[11.5px] text-[var(--text-3)] sm:inline">实验记录</span>

        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--line)] bg-black/25 px-3">
          <span className="shrink-0 text-[10.5px] text-[var(--text-3)]">假设</span>
          <input
            value={journal.hypothesis}
            onChange={(e) => onHypothesis(e.target.value)}
            placeholder="例：光照减半后，光合者占比会先下降"
            className="h-8 w-full min-w-0 bg-transparent text-[12.5px] text-[var(--text-1)] outline-none placeholder:text-[var(--text-3)]"
            maxLength={90}
          />
        </div>

        <div className="hidden shrink-0 items-center gap-0.5 rounded-full border border-[var(--line)] p-0.5 md:flex">
          {CONCLUSIONS.map((c) => (
            <button
              key={c.id}
              onClick={() => onConclusion(c.id)}
              className={cx(
                'rounded-full px-2.5 py-1 text-[11.5px] transition-colors',
                journal.conclusion === c.id
                  ? 'bg-white/10 text-[var(--text-1)]'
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
            className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 text-[11.5px] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text-1)] sm:flex"
          >
            <IconCheck size={12} /> 记录快照
          </button>
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 rounded-full bg-[var(--bud)] px-3 py-1.5 text-[11.5px] font-medium text-[#0b0f0c] transition-opacity hover:opacity-90"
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