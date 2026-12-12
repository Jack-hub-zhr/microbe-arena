/** 时间轴：播放、配速、跳事件、记录快照 */
import { IconForward, IconPause, IconPlay, IconReset, IconSkip } from './Icons';
import { cx } from './ui/Kit';

interface Props {
  running: boolean;
  speed: number;
  onToggle: () => void;
  onSpeed: (s: number) => void;
  onJump: () => void;
  onSkip: () => void;
  onReset: () => void;
  onCapture: () => void;
  captured: boolean;
}

const SPEEDS = [1, 5, 20, 100];

export default function Transport({
  running,
  speed,
  onToggle,
  onSpeed,
  onJump,
  onSkip,
  onReset,
  onCapture,
  captured,
}: Props) {
  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--line-strong)] bg-[rgba(12,18,14,.82)] px-2 py-1.5 shadow-[var(--lift-3)] backdrop-blur-xl">
      <button
        onClick={onToggle}
        className={cx(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors',
          running ? 'bg-[var(--bud)]/16 text-[var(--bud)]' : 'bg-white/10 text-white',
        )}
        aria-label={running ? '暂停' : '继续'}
      >
        {running ? <IconPause size={16} /> : <IconPlay size={16} />}
      </button>

      <div className="mx-1 flex items-center gap-0.5">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => onSpeed(s)}
            className={cx(
              'num rounded-full px-2 py-1.5 text-[12px] transition-colors sm:px-2.5',
              s === 1 || s === 100 ? 'hidden sm:block' : '',
              speed === s ? 'bg-white/10 text-[var(--text-1)]' : 'text-[var(--text-3)] hover:text-[var(--text-2)]',
            )}
            aria-pressed={speed === s}
          >
            ×{s}
          </button>
        ))}
      </div>

      <span className="mx-1 h-5 w-px bg-[var(--line)]" />

      <button
        onClick={onJump}
        className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[12px] text-[var(--agar)] hover:bg-white/[0.06] sm:px-2.5"
        title="快进到下一个演化事件"
      >
        <IconForward size={12} /> <span className="hidden sm:inline">下一事件</span>
      </button>
      <button
        onClick={onSkip}
        className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-2 text-[12px] text-[var(--text-3)] hover:bg-white/[0.06] hover:text-[var(--text-2)] sm:px-2"
        title="快进 3000 世代"
      >
        <IconSkip size={12} /> <span className="hidden sm:inline">3000</span>
      </button>
      <button
        onClick={onReset}
        className="hidden h-8 w-8 items-center justify-center rounded-full text-[var(--text-3)] hover:bg-white/[0.06] hover:text-[var(--text-1)] sm:flex"
        title="重置培养皿"
        aria-label="重置"
      >
        <IconReset size={13} />
      </button>

      <span className="mx-1 h-5 w-px bg-[var(--line)]" />

      <button
        onClick={onCapture}
        className={cx(
          'shrink-0 whitespace-nowrap rounded-full px-2 py-1.5 text-[12px] transition-colors sm:px-3',
          captured ? 'text-[var(--bud)]' : 'text-[var(--text-2)] hover:bg-white/[0.06]',
        )}
        title="把此刻的变量与事件写进实验记录"
      >
        {captured ? '已记录 ✓' : <><span className="hidden sm:inline">记录此刻</span><span className="sm:hidden">记录</span></>}
      </button>
    </div>
  );
}