/**
 * 开场页 · iOS 18 版本
 * ---------------------------------------------------------------
 * 左侧一张 Liquid Glass 卡片，右侧把真正的培养皿直接露出来。
 * 不是选手，没有对手，也没有胜负——只有一次能被记录的观察。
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

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(0,0,0,.94) 0%, rgba(0,0,0,.9) 32%, rgba(0,0,0,.66) 52%, rgba(0,0,0,.24) 72%, rgba(0,0,0,.06) 100%)',
        }}
      />

      <div className="scroll-thin relative h-full w-full overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[1500px] flex-col px-5 py-5 md:px-8 md:py-7">
          <div
            className="flex items-center justify-between gap-4 transition-all duration-500"
            style={{ opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(-6px)' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[15px] font-semibold tracking-[-.02em]">Petri Lab</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[var(--text-2)]">
                培养皿 01
              </span>
            </div>
            <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[var(--text-3)] md:inline">
              观察 · 干预 · 记录
            </span>
          </div>

          <div className="flex flex-1 items-center py-8 lg:py-0">
            <div
              className="glass w-full max-w-[600px] rounded-[34px] p-6 transition-all duration-500 sm:p-8 md:p-10"
              style={{ opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(16px) scale(.985)' }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--tint)]">
                演化实验台
              </p>
              <h1 className="mt-3 whitespace-pre-line text-[40px] font-bold leading-[1.03] tracking-[-0.045em] sm:text-[52px] md:text-[58px]">
                {'把一只手，\n放进培养皿'}
              </h1>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-[1.65] text-[var(--text-2)]">
                两百个原始细胞被接种进这只皿里。你调光照、温度和养分，看它们长出鞭毛、叶绿体、黏连蛋白，
                一步一步走成群体。没有排行榜，也没有输赢——只有一次能被记录、被复述的观察。
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button onClick={onEnter} className="ios-btn ios-btn-primary h-[50px] px-7 text-[16px]">
                  开始实验
                  <IconChevron size={14} />
                </button>
                <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-3)]">
                  <IconScroll size={12} /> 实验记录会自动存在本机
                </span>
              </div>

              <div className="inset-group mt-8">
                {[
                  ['01', '左手设条件', '光照 / 温度 / 养分，一次只改一个'],
                  ['02', '中间看皿', '点选一个细胞，盯住它的形态与行为'],
                  ['03', '右手读档案', '种群构成、个体基因组、事件流'],
                ].map(([n, t, d]) => (
                  <div key={n} className="inset-row">
                    <span className="num w-5 shrink-0 text-[11px] text-[var(--tint)]">{n}</span>
                    <span className="w-[86px] shrink-0 text-[13px] font-medium text-[var(--text-1)]">{t}</span>
                    <span className="min-w-0 text-[11.5px] leading-snug text-[var(--text-3)]">{d}</span>
                  </div>
                ))}
              </div>

              <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                {[
                  ['21 项', '演化创新'],
                  ['11 种', '形态模型'],
                  ['24 cm', '培养皿直径'],
                ].map(([v, k]) => (
                  <div key={k} className="flex items-baseline gap-1.5">
                    <dt className="num text-[15px] font-semibold text-[var(--text-1)]">{v}</dt>
                    <dd className="text-[11px] text-[var(--text-3)]">{k}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <p className="text-[10.5px] text-[var(--text-3)]">
            拖动旋转 · 滚轮缩放 · 点选个体查看档案 · 设备不支持 3D 时自动切到简化画面
          </p>
        </div>
      </div>
    </div>
  );
}