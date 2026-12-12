/** 界面基元：分段控件、知识标签、区块、统计、环图、抽屉 */
import { useEffect, type ReactNode } from 'react';
import type { Strategy } from '../../engine/types';

export const cx = (...p: (string | false | null | undefined)[]) => p.filter(Boolean).join(' ');

export const STRATEGY_COLOR: Record<Strategy, string> = {
  photosynthesizer: '#8fc07a',
  chemotroph: '#3f93a3',
  decomposer: '#cba57c',
  symbiote: '#7fc4c9',
  hunter: '#c4603f',
  gatherer: '#cbbf94',
};

export const STRATEGY_LABEL: Record<Strategy, string> = {
  photosynthesizer: '光合者',
  chemotroph: '化能者',
  decomposer: '分解者',
  symbiote: '共生体',
  hunter: '猎手',
  gatherer: '采集者',
};

export function Section({
  title,
  meta,
  action,
  children,
  className,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('px-4 pb-3.5 pt-3.5', className)}>
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-3)]">{title}</h2>
        {action ?? (meta ? <span className="caption num">{meta}</span> : null)}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, unit, tone }: { label: string; value: ReactNode; unit?: string; tone?: string }) {
  return (
    <div>
      <div className="overline">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="num text-[19px] leading-none tracking-tight" style={tone ? { color: tone } : undefined}>
          {value}
        </span>
        {unit && <span className="text-[11px] text-[var(--text-3)]">{unit}</span>}
      </div>
    </div>
  );
}

export function Chip({
  children,
  active,
  onClick,
  color,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  color?: string;
  className?: string;
}) {
  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] leading-none transition-colors',
        active
          ? 'border-transparent bg-[var(--tint)] text-black'
          : 'border-white/10 bg-white/[0.06] text-[var(--text-2)]',
        onClick && 'hover:border-[var(--line-strong)] hover:text-[var(--text-1)]',
        className,
      )}
      style={color && !active ? { color } : undefined}
    >
      {children}
    </Comp>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      className={cx(
        'inline-flex items-center rounded-[11px] bg-[rgba(120,120,128,0.24)] p-[2px]',
        size === 'sm' ? 'text-[12px]' : 'text-[13px]',
      )}
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'rounded-[9px] font-medium transition-all duration-200',
            size === 'sm' ? 'px-2.5 py-[5px]' : 'px-3.5 py-[6px]',
            value === o.id
              ? 'bg-[rgba(255,255,255,0.18)] text-[var(--text-1)] shadow-[0_1px_4px_rgba(0,0,0,.35),inset_0_.5px_0_rgba(255,255,255,.2)]'
              : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Donut({
  data,
  size = 96,
  thickness = 10,
  total,
}: {
  data: { color: string; value: number }[];
  size?: number;
  thickness?: number;
  total?: number;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const sum = total ?? data.reduce((s, d) => s + d.value, 0);
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(238,243,234,.08)" strokeWidth={thickness} />
      {sum > 0 &&
        data.map((d, i) => {
          const len = (d.value / sum) * c;
          const dash = `${Math.max(0, len - 1.5)} ${c - Math.max(0, len - 1.5)}`;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={thickness}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += len;
          return el;
        })}
    </svg>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] anim-fade"
      />
      <div
        className={cx(
          'glass-strong relative flex max-h-[90vh] w-full flex-col overflow-hidden anim-sheet',
          'rounded-t-[32px] sm:rounded-[28px]',
          wide ? 'sm:max-w-[900px]' : 'sm:max-w-[660px]',
        )}
      >
        <div className="mx-auto mt-2 h-[5px] w-9 rounded-full bg-white/25 sm:hidden" />
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-3 sm:pt-5">
          <div>
            <h2 className="large-title">{title}</h2>
            {subtitle && <p className="caption mt-1.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="ios-icon-btn -mr-1 -mt-1 shrink-0"
            aria-label="关闭"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 pb-6 pt-1">{children}</div>
        {footer && <div className="border-t border-white/10 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Progress({ value, tone = 'var(--bud)' }: { value: number; tone?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: tone }}
      />
    </div>
  );
}