/**
 * 开场页
 * ---------------------------------------------------------------
 * 身份只有一个：实验员。不是选手，没有对手，也没有胜负。
 * 左侧文案，右侧把真正的培养皿露出来，进站即见皿。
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
            'linear-gradient(100deg, rgba(8,12,9,.985) 0%, rgba(8,12,9,.97) 38%, rgba(8,12,9,.86) 50%, rgba(8,12,9,.42) 64%, rgba(8,12,9,.1) 80%, rgba(8,12,9,.02) 100%)',
        }}
      />

      <div className="scroll-thin relative h-full w-full overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[1440px] flex-col px-6 py-10 md:px-10 md:py-14">
          <div
            className="flex items-center justify-between gap-4 transition-all duration-500"
            style={{ opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(-8px)' }}
          >
            <div className="flex items-baseline gap-3">
              <span className="text-[14px] font-semibold tracking-[-.01em]">Petri Lab</span>
              <span className="overline">演化实验台 · 培养皿 01</span>
            </div>
            <span className="overline hidden md:inline">观察 · 干预 · 记录</span>
          </div>

          <div className="flex flex-1 items-center py-10 md:py-0">
            <div
              className="max-w-[540px] transition-all duration-500"
              style={{ opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(14px)' }}
            >
              <h1 className="whitespace-pre-line text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] md:text-[52px]">
                {'把一只手，\n放进培养皿'}
              </h1>
              <p className="mt-5 max-w-[44ch] text-[14px] leading-[1.8] text-[var(--text-2)]">
                两百个原始细胞被接种进这只皿里。你调光照、温度和养分，看它们长出鞭毛、叶绿体、黏连蛋白，
                一步一步走成群体。没有排行榜，也没有输赢——只有一次能被记录、被复述的观察。
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={onEnter}
                  className="flex items-center gap-2 rounded-full bg-[var(--bud)] px-6 py-3 text-[13.5px] font-medium text-[#0b0f0c] transition-transform hover:scale-[1.02] active:scale-[.99]"
                >
                  开始实验 <IconChevron size={13} />
                </button>
                <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-3)]">
                  <IconScroll size={12} /> 实验记录会自动存在本机
                </span>
              </div>

              <ol className="mt-10 max-w-[500px] border-t border-[var(--line)]">
                {[
                  ['01', '左手设条件', '光照 / 温度 / 养分，一次只改一个'],
                  ['02', '中间看皿', '点选一个细胞，盯住它的形态与行为'],
                  ['03', '右手读档案', '种群构成、个体基因组、事件流'],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex items-baseline gap-4 border-b border-[var(--line)] py-3">
                    <span className="num text-[11px] text-[var(--bud)]">{n}</span>
                    <span className="w-[92px] shrink-0 text-[12.5px] text-[var(--text-1)]">{t}</span>
                    <span className="text-[11.5px] leading-relaxed text-[var(--text-3)]">{d}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div
            className="flex items-end justify-between gap-6 border-t border-[var(--line)] pt-4 transition-all duration-500"
            style={{ opacity: ready ? 1 : 0 }}
          >
            <dl className="grid max-w-[720px] flex-1 grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-3">
              {[
                ['生态位', '光合 / 化能 / 分解 / 共生 / 猎手'],
                ['演化创新', '21 项 · 各有真实代表生物'],
                ['形态模型', '11 种 · 带尺度条与生成规则'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-2">
                  <dt className="overline shrink-0">{k}</dt>
                  <dd className="truncate text-[11.5px] text-[var(--text-2)]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="hidden text-right lg:block">
              <div className="overline text-[var(--bud)]">PL-01</div>
              <div className="mt-0.5 text-[11.5px] text-[var(--text-3)]">培养皿 · 实时演化</div>
            </div>
          </div>

          <p className="mt-4 text-[10.5px] text-[var(--text-3)]">
            拖动旋转 · 滚轮缩放 · 点选个体查看档案 · 设备不支持 3D 时自动切到简化画面
          </p>
        </div>
      </div>
    </div>
  );
}