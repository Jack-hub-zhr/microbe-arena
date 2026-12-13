/** 顶栏：身份、三个出口、四个状态数字；颜色只留给培养皿 */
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
    <span className="relative flex h-6 w-6 items-center justify-center">
      <svg width="23" height="23" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12.4" stroke="rgba(245,245,247,.3)" strokeWidth="1.1" />
        <circle cx="14" cy="14" r="9.6" stroke="rgba(245,245,247,.13)" strokeWidth="0.9" />
        <circle cx="14" cy="14" r="4.2" fill="var(--tint)" fillOpacity="0.92" />
        <circle cx="21.6" cy="9.2" r="1.5" fill="rgba(245,245,247,.34)" />
        <circle cx="7.4" cy="18.4" r="1.3" fill="rgba(245,245,247,.2)" />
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
  const metrics = [
    { label: '世代', value: tick.toLocaleString() },
    { label: '存活', value: String(alive) },
    { label: '最高世代', value: String(maxGen) },
  ];

  return (
    <header className="relative z-30 flex h-[56px] shrink-0 items-center gap-3 border-b border-white/[0.07] bg-black/25 px-4 backdrop-blur-2xl">
      <button
        onClick={() => onView('bench')}
        className="flex items-center gap-2.5 text-left"
        aria-label="回到实验台"
      >
        <Mark />
        <span className="leading-none">
          <span className="block text-[14px] font-semibold tracking-[-0.02em]">Petri Lab</span>
          <span className="mt-1 hidden items-center gap-1.5 text-[11.5px] tracking-[0.1em] text-[var(--text-3)] sm:flex">
            演化实验台
            <span
              className={`h-1 w-1 rounded-full ${running ? 'animate-pulse bg-[var(--tint)]' : 'bg-white/25'}`}
              title={running ? `运行 ×${speed}` : '已暂停'}
            />
          </span>
        </span>
      </button>

      <span className="hidden h-5 w-px bg-white/10 sm:block" />

      <nav className="hidden md:block">
        <Segmented
          value={view}
          onChange={onView}
          size="sm"
          options={[
            { id: 'bench', label: '实验台' },
            { id: 'codex', label: '图鉴' },
            { id: 'journal', label: '实验记录' },
          ]}
        />
      </nav>

      <span className="hidden items-center gap-2 text-[11.5px] text-[var(--text-3)] xl:flex">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: era.color }} />
        {era.label}
      </span>

      <div className="flex-1" />

      <div className="hidden items-center gap-6 lg:flex">
        {metrics.map((m) => (
          <div key={m.label} className="text-right leading-tight">
            <div className="text-[11.5px] text-[var(--text-3)]">{m.label}</div>
            <div className="num mt-0.5 text-[13.5px] font-medium">{m.value}</div>
          </div>
        ))}
        <button
          onClick={() => onView('codex')}
          className="text-right leading-tight transition-opacity hover:opacity-70"
          title="图鉴完成度"
        >
          <div className="text-[11.5px] text-[var(--text-3)]">图鉴</div>
          <div className="num mt-0.5 text-[13.5px] font-medium">{Math.round(codex * 100)}%</div>
        </button>

      </div>

      <div className="flex items-center gap-1.5">
        <a
          href="./model-lab/lab.html"
          className="ml-3 hidden px-2 text-[11.5px] text-[var(--text-3)] transition-colors hover:text-[var(--text-1)] lg:inline"
        >
          显微模型台 ↗
        </a>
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