/** 底部实验记录：一条假设 + 两个动作，不再是一排控件 */
import { IconCheck, IconChevron, IconForward } from './Icons';
import type { Conclusion, JournalState } from '../engine/observe';

interface Props {
  journal: JournalState;
  onHypothesis: (v: string) => void;
  onConclusion: (v: Conclusion) => void;
  onCapture: () => void;
  onExport: () => void;
  onOpen: () => void;
}

export default function RecordStrip({
  journal,
  onHypothesis,
  onConclusion: _onConclusion,
  onCapture,
  onExport,
  onOpen,
}: Props) {
  return (
    <div className="relative z-20 shrink-0 border-t border-white/[0.06] bg-black/35 px-4 py-2 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <span className="hidden shrink-0 text-[11.5px] text-[var(--text-3)] sm:inline">实验记录</span>

        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border-b border-white/[0.12]">
          <span className="shrink-0 text-[11.5px] text-[var(--text-3)]">假设</span>
          <input
            value={journal.hypothesis}
            onChange={(e) => onHypothesis(e.target.value)}
            placeholder="例：光照减半后，光合者占比会先下降"
            className="h-full w-full min-w-0 bg-transparent text-[12.5px] text-[var(--text-1)] outline-none placeholder:text-[var(--text-3)]"
            maxLength={90}
          />
        </label>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={onCapture}
            className="flex min-h-[44px] items-center gap-1.5 px-2 text-[11.5px] text-[var(--text-3)] transition-colors hover:text-[var(--text-1)]"
            title="记录此刻"
          >
            <IconCheck size={13} />
            <span className="hidden sm:inline">记录</span>
          </button>
          <button
            onClick={onExport}
            className="flex min-h-[44px] items-center gap-1.5 px-2 text-[11.5px] font-medium text-[var(--text-1)] transition-opacity hover:opacity-70"
          >
            导出 <IconForward size={12} />
          </button>
          <button
            onClick={onOpen}
            className="flex min-h-[44px] items-center gap-1 px-2 text-[11.5px] text-[var(--text-3)] transition-colors hover:text-[var(--text-1)]"
          >
            展开 <IconChevron size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}