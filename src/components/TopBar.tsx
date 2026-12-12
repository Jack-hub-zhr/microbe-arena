/** 顶栏：唯一身份、三个出口、实时状态 */
import { Segmented } from './ui/Kit';
import { IconBook, IconScroll } from './Icons';

export type View = 'bench' | 'codex' | 'journal';

interface Props {
  view: View;
  onView: (v: View) => void;
  tick: number;
  alive: number;
  maxGen: number;
  running: boolean;
  speed: number;
  era: { label: string; color: string };
  codex: number;
  onHelp: () => void;
}

function Mark() {
  return (
    <span className="relative flex h-7 w-7 items-center justify-center">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12.4" stroke="rgba(232,246,228,.38)" strokeWidth="1.1" />
        <circle cx="14" cy="14" r="9.6" stroke="rgba(232,246,228,.16)" strokeWidth="0.9" />
        <circle cx="14" cy="14" r="4.2" fill="#30d158" fillOpacity="0.95" />
        <circle cx="21.6" cy="9.2" r="1.7" fill="#3f93a3" />
        <circle cx="7.4" cy="18.4" r="1.4" fill="#c4603f" />
      </svg>
    </span>
  );
}

export default function TopBar({
  view,
  onView,
  tick,
  alive,
  maxGen,
  running,
  speed,
  era,
  codex,
  onHelp,
}: Props) {
  return (
    <header className="glass relative z-30 mx-3 mt-3 flex h-[54px] shrink-0 items-center gap-3 rounded-[20px] px-3">
      <button
        onClick={() => onView('bench')}
        className="flex items-center gap-2.5 text-left"
        aria-label="回到实验台"
      >
        <Mark />
        <span className="leading-none">
          <span className="block text-[14px] font-semibold tracking-[-0.02em]">Petri Lab</span>
          <span className="mt-0.5 hidden text-[10.5px] tracking-[0.12em] text-[var(--text-3)] sm:block">
            演化实验台
          </span>
        </span>
      </button>

      <span className="hidden h-5 w-px bg-white/12 sm:block" />

      <nav className="hidden md:block">
        <Segmented
          value={view}
          onChange={onView}
          options={[
            { id: 'bench', label: '实验台' },
            { id: 'codex', label: '图鉴' },
            { id: 'journal', label: '实验记录' },
          ]}
        />
      </nav>

      <div className="flex-1" />

      <div className="hidden items-center gap-4 lg:flex">
        <div className="text-right leading-tight">
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-3)]">世代</div>
          <div className="num text-[13px] font-medium">{tick.toLocaleString()}</div>
        </div>
        <div className="text-right leading-tight">
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-3)]">存活</div>
          <div className="num text-[13px] font-medium text-[var(--tint)]">{alive}</div>
        </div>
        <div className="text-right leading-tight">
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-3)]">最高世代</div>
          <div className="num text-[13px] font-medium">{maxGen}</div>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-medium"
          style={{ color: era.color, background: `${era.color}18` }}
        >
          {era.label}
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${running ? 'animate-pulse bg-[var(--tint)]' : 'bg-white/30'}`}
          />
          {running ? `运行 ×${speed}` : '已暂停'}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onView('codex')}
          className="tap rounded-full text-[var(--text-3)] hover:text-[var(--text-1)] md:hidden"
          aria-label="图鉴"
          title="图鉴"
        >
          <IconBook size={18} />
        </button>
        <button
          onClick={() => onView('journal')}
          className="tap rounded-full text-[var(--text-3)] hover:text-[var(--text-1)] md:hidden"
          aria-label="实验记录"
          title="实验记录"
        >
          <IconScroll size={18} />
        </button>
        <button
          onClick={() => onView('codex')}
          className="hidden items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11.5px] text-[var(--text-2)] lg:flex"
          title="图鉴完成度"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--bud)]" />
          图鉴 {Math.round(codex * 100)}%
        </button>
        <button
          onClick={onHelp}
          className="tap rounded-full text-[var(--text-3)] hover:text-[var(--text-1)]"
          aria-label="使用说明"
          title="使用说明"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6v.4" />
            <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
          </svg>
        </button>
      </div>
    </header>
  );
}