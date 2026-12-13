/**
 * 开场页 · 一扇窗
 * ---------------------------------------------------------------
 * 没有卡片、没有描边容器。培养皿铺满画面，文字直接落在左侧暗部。
 * 一个画面、一句话、一个动作。
 */
import { useEffect, useState } from 'react';
import { IconChevron, IconScroll } from './Icons';

export default function Intro({ onEnter }: { onEnter: () => void }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    const timer = window.setTimeout(() => setReady(true), 400);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(timer);
    };
  }, []);

  const rise = (delay: number) => ({
    opacity: ready ? 1 : 0,
    transform: ready ? 'none' : 'translateY(14px)',
    transition: `opacity .8s cubic-bezier(.32,.72,0,1) ${delay}ms, transform .8s cubic-bezier(.32,.72,0,1) ${delay}ms`,
  });

  return (
    <div className="fixed inset-0 z-50 text-[var(--text-1)]">
      {/* 桌面：横向渐变托住文字，右侧让皿露出来 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,.97) 0%, rgba(0,0,0,.94) 20%, rgba(0,0,0,.72) 38%, rgba(0,0,0,.32) 54%, rgba(0,0,0,.06) 66%, transparent 76%)',
        }}
      />
      {/* 桌面：底部压暗，保证页脚可读 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[28%] lg:block"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(0,0,0,.72))' }}
      />
      {/* 手机：皿占上半屏，文字落在下半屏 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(0,0,0,.55) 12%, rgba(0,0,0,.94) 26%, #000 38%, #000 100%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-black/70 to-transparent lg:hidden"
      />

      <div className="relative flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 px-5 pt-[max(18px,env(safe-area-inset-top))] md:px-8 md:pt-6">
          <div className="flex items-baseline gap-3" style={rise(0)}>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">Petri Lab</span>
            <span className="text-[11.5px] text-[var(--text-3)]">培养皿 01</span>
          </div>
          <span
            className="hidden text-[11.5px] uppercase tracking-[0.16em] text-[var(--text-3)] md:inline"
            style={rise(60)}
          >
            观察 · 干预 · 记录
          </span>
        </header>

        <div className="flex min-h-0 flex-1 flex-col justify-end lg:justify-center">
          <div className="w-full px-5 pb-6 lg:w-auto lg:max-w-none lg:px-0 lg:pl-[8vw] lg:pb-0">
            <div className="max-w-[440px]">
              <p
                className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[var(--tint)]"
                style={rise(120)}
              >
                演化实验台
              </p>

              <h1
                className="mt-3 whitespace-pre-line text-[42px] font-bold leading-[1.04] tracking-[-0.05em] sm:text-[56px] lg:text-[74px]"
                style={rise(180)}
              >
                {'把一只手，\n放进培养皿'}
              </h1>

              <p
                className="mt-5 max-w-[30em] text-[15px] leading-[1.72] text-[var(--text-2)] sm:text-[15.5px]"
                style={rise(260)}
              >
                两百个原始细胞被接种进这只皿里。你调光照、温度和养分，看它们长出鞭毛、叶绿体、黏连蛋白，
                一步一步走成群体。没有排行榜，也没有输赢——只有一次能被记录、被复述的观察。
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" style={rise(340)}>
                <button
                  onClick={onEnter}
                  className="group inline-flex min-h-[44px] items-center gap-3 text-[17px] font-semibold tracking-[-0.01em]"
                >
                  <span className="border-b border-white/45 pb-1 transition-colors group-hover:border-white">
                    开始实验
                  </span>
                  <IconChevron
                    size={15}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
                <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-3)]">
                  <IconScroll size={12} /> 实验记录会自动存在本机
                </span>
              </div>
            </div>
          </div>
        </div>

        <footer className="hidden shrink-0 items-end justify-between gap-8 px-8 pb-5 lg:flex">
          <dl className="flex gap-7">
            {[
              ['21 项', '演化创新'],
              ['11 种', '形态模型'],
              ['24 cm', '培养皿直径'],
            ].map(([v, k]) => (
              <div key={k} className="flex items-baseline gap-2">
                <dt className="num text-[13px] font-medium text-[var(--text-1)]">{v}</dt>
                <dd className="text-[11.5px] text-[var(--text-3)]">{k}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[11.5px] text-[var(--text-3)]">
            拖动旋转 · 滚轮缩放 · 点选个体查看档案
          </p>
        </footer>
      </div>
    </div>
  );
}