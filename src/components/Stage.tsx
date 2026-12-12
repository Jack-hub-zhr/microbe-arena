/** 中央舞台：培养皿 + 提示 + 时间轴 */
import type { MutableRefObject } from 'react';
import PetriScene, { type ToolId } from './PetriScene';
import Petri2D from './Petri2D';
import Transport from './Transport';
import { morphoModel } from '../content/knowledge';
import { formOf } from '../content/morphology';
import type { Simulation } from '../engine/Simulation';
import type { Agent } from '../engine/types';

interface Props {
  engine: Simulation;
  toolRef: MutableRefObject<ToolId>;
  tool: ToolId;
  selectedId: number | null;
  selected: Agent | null;
  onSelect: (id: number | null) => void;
  fallback: boolean;
  onSceneError?: () => void;
  running: boolean;
  speed: number;
  onToggle: () => void;
  onSpeed: (s: number) => void;
  onJump: () => void;
  onSkip: () => void;
  onReset: () => void;
  onCapture: () => void;
  captured: boolean;
  onOpenCodex: () => void;
  /** 开场页期间只留培养皿本体 */
  bare?: boolean;
}

const TOOL_HINT: Record<ToolId, string> = {
  inspect: '点一个细胞，档案会展开它的性状与形态',
  feed: '在皿内点一下，撒一份养分',
  mutate: '点一处区域，诱发一次突变',
  stress: '点一处区域，模拟热激或毒性冲击',
};

export default function Stage({
  engine,
  toolRef,
  tool,
  selectedId,
  selected,
  onSelect,
  fallback,
  onSceneError,
  running,
  speed,
  onToggle,
  onSpeed,
  onJump,
  onSkip,
  onReset,
  onCapture,
  captured,
  onOpenCodex,
  bare = false,
}: Props) {
  return (
    <div
      className={
        bare
          ? 'relative h-full min-h-0 overflow-hidden'
          : 'relative h-full min-h-0 overflow-hidden rounded-[28px] bg-black shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12)]'
      }
    >
      {fallback ? (
        <Petri2D engine={engine} toolRef={toolRef} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <PetriScene engine={engine} toolRef={toolRef} selectedId={selectedId} onSelect={onSelect} onError={onSceneError} />
      )}

      {bare ? null : (
      <>
      {/* 顶部说明：2D 降级时说清楚，不让用户以为坏了 */}
      {fallback && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-[10.5px] text-[var(--text-2)] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12)] backdrop-blur-xl sm:text-[11.5px]">
          简化画面（2D）· 设备不支持 WebGL
        </div>
      )}

      {/* 左上：皿的标识 */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 hidden sm:block">
        <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[11px] text-[var(--text-2)] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12)] backdrop-blur-xl">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--tint)] shadow-[0_0_8px_rgba(48,209,88,.8)]" />
          培养皿 · 24 cm
        </div>
      </div>

      {/* 右上：选中个体 */}
      {selected && (
        <div className="absolute right-3 top-3 z-10 flex max-w-[260px] items-center gap-2 rounded-full border border-[var(--line)] bg-black/55 px-3 py-1.5 backdrop-blur">
          <span className="num text-[12px]">#{selected.id}</span>
          <span className="truncate text-[11.5px] text-[var(--text-2)]">
            {morphoModel(formOf(selected)).zh}
          </span>
          <button
            onClick={() => onSelect(null)}
            className="ml-1 text-[11px] text-[var(--text-3)] hover:text-[var(--text-1)]"
          >
            取消
          </button>
        </div>
      )}

      {/* 左下：当前工具与形态入口 */}
      <div className="pointer-events-none absolute bottom-[92px] left-4 z-10 hidden max-w-[70%] sm:block">
        <p className="text-[11.5px] text-[var(--text-3)]">{TOOL_HINT[tool]}</p>
        <button
          onClick={onOpenCodex}
          className="pointer-events-auto mt-1.5 text-[11.5px] text-[var(--chemo)] hover:underline"
        >
          看不出形状？对照 11 种形态模型 →
        </button>
      </div>

      {/* 右下：操作提示（桌面） */}
      <div className="pointer-events-none absolute bottom-[76px] right-4 z-10 hidden text-right text-[11px] text-[var(--text-3)] md:block">
        拖动旋转 · 滚轮缩放
      </div>

      {/* 底部时间轴 */}
      <div className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
        <Transport
          running={running}
          speed={speed}
          onToggle={onToggle}
          onSpeed={onSpeed}
          onJump={onJump}
          onSkip={onSkip}
          onReset={onReset}
          onCapture={onCapture}
          captured={captured}
        />
      </div>
      </>
      )}
    </div>
  );
}