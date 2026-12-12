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
    <div className="glass-strong pointer-events-auto flex items-center gap-1 rounded-full p-1.5 shadow-[var(--lift-3)]">
      <button
        onClick={onToggle}
        className={cx(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95',
          running ? 'bg-[var(--tint)] text-black shadow-[0_6px_20px_-6px_rgba(48,209,88,.7)]' : 'bg-[var(--tint)] text-black shadow-[0_6px_20px_-6px_rgba(48,209,88,.7)]',
        )}
        aria-label={running ? '暂停' : '继续'}
      >
        {running ? <IconPause size={16} /> : <IconPlay size={16} />}
      </button>

      <div className="mx-0.5 flex items-center rounded-full bg-white/[0.07] p-[3px]">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => onSpeed(s)}
            className={cx(
              'num rounded-full px-2 py-[5px] text-[11.5px] font-medium transition-all duration-200 sm:px-2.5',
              s === 1 || s === 100 ? 'hidden sm:block' : '',
              speed === s ? 'bg-white/[0.2] text-[var(--text-1)] shadow-[0_1px_4px_rgba(0,0,0,.35)]' : 'text-[var(--text-3)] hover:text-[var(--text-2)]',
            )}
            aria-pressed={speed === s}
          >
            ×{s}
          </button>
        ))}
      </div>

      <span className="mx-0.5 hidden h-5 w-px bg-white/12 sm:block" />

      <button
        onClick={onJump}
        className="flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[11.5px] font-medium text-[var(--text-2)] transition-colors hover:bg-white/[0.08] active:bg-white/[0.12] sm:px-2.5"
        title="快进到下一个演化事件"
      >
        <IconForward size={12} /> <span className="hidden sm:inline">下一事件</span>
      </button>
      <button
        onClick={onSkip}
        className="flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-2 text-[11.5px] text-[var(--text-3)] transition-colors hover:bg-white/[0.08] hover:text-[var(--text-2)] sm:px-2"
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

      <span className="mx-0.5 hidden h-5 w-px bg-white/12 sm:block" />

      <button
        onClick={onCapture}
        className={cx(
          'shrink-0 whitespace-nowrap rounded-full px-2 py-1.5 text-[11.5px] font-medium transition-colors sm:px-3',
          captured ? 'text-[var(--tint)]' : 'text-[var(--text-2)] hover:bg-white/[0.08]',
        )}
        title="把此刻的变量与事件写进实验记录"
      >
        {captured ? '已记录 ✓' : <><span className="hidden sm:inline">记录此刻</span><span className="sm:hidden">记录</span></>}
      </button>
    </div>
  );
}