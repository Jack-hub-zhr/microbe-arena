/** 时间轴：只留播放与倍速；快进/重置/记录收进「更多」 */
import { useState } from 'react';
import { IconCheck, IconForward, IconPause, IconPlay, IconReset, IconSkip } from './Icons';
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
  const [more, setMore] = useState(false);

  return (
    <div className="glass-strong pointer-events-auto relative flex items-center gap-1 rounded-[20px] p-1 shadow-[var(--lift-3)]">
      <button
        onClick={onToggle}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--tint)] text-black transition-transform duration-200 active:scale-95"
        aria-label={running ? '暂停' : '继续'}
      >
        {running ? <IconPause size={16} /> : <IconPlay size={16} />}
      </button>

      <div className="flex items-center rounded-[14px] bg-white/[0.07] p-[3px]">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => onSpeed(s)}
            className={cx(
              'num rounded-[11px] px-2 py-[6px] text-[11.5px] font-medium transition-all duration-200 sm:px-2.5',
              s === 1 || s === 100 ? 'hidden sm:block' : '',
              speed === s
                ? 'bg-white/[0.18] text-[var(--text-1)]'
                : 'text-[var(--text-3)] hover:text-[var(--text-2)]',
            )}
            aria-pressed={speed === s}
          >
            ×{s}
          </button>
        ))}
      </div>

      <button
        onClick={() => setMore((v) => !v)}
        className="flex h-11 w-9 items-center justify-center rounded-[14px] text-[15px] tracking-[0.08em] text-[var(--text-3)] transition-colors hover:bg-white/[0.08] hover:text-[var(--text-1)]"
        aria-label="更多操作"
        aria-expanded={more}
      >
        ⋯
      </button>

      {more && (
        <>
          <button
            aria-label="收起更多操作"
            onClick={() => setMore(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div className="glass-strong absolute bottom-[calc(100%+10px)] left-1/2 z-40 w-[190px] -translate-x-1/2 overflow-hidden rounded-[18px] p-1.5 shadow-[var(--lift-3)]">
            {[
              { label: '下一事件', icon: <IconForward size={13} />, run: onJump },
              { label: '快进 3000 世代', icon: <IconSkip size={13} />, run: onSkip },
              { label: captured ? '已记录此刻' : '记录此刻', icon: <IconCheck size={13} />, run: onCapture },
              { label: '重置培养皿', icon: <IconReset size={13} />, run: onReset },
            ].map((it) => (
              <button
                key={it.label}
                onClick={() => {
                  it.run();
                  setMore(false);
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[13px] px-3 text-left text-[12px] text-[var(--text-2)] transition-colors hover:bg-white/[0.1] hover:text-[var(--text-1)]"
              >
                <span className="text-[var(--text-3)]">{it.icon}</span>
                {it.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}