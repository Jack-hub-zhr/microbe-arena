/** 中央舞台：培养皿本体 + 时间轴；不放卡片、不贴说明 */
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
  /** 开场页期间只留培养皿本体 */
  bare?: boolean;
}

export default function Stage({
  engine,
  toolRef,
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
  bare = false,
}: Props) {
  return (
    <div className="relative h-full min-h-0 overflow-hidden bg-black">
      {fallback ? (
        <Petri2D engine={engine} toolRef={toolRef} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <PetriScene engine={engine} toolRef={toolRef} selectedId={selectedId} onSelect={onSelect} onError={onSceneError} hero={bare} />
      )}

      {bare ? null : (
        <>
          {/* 底部压暗，只为了播放条可读 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-black/55 to-transparent" />

          {fallback && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1.5 text-[11.5px] text-[var(--text-2)] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12)] backdrop-blur-xl">
              简化画面（2D）· 设备不支持 WebGL
            </div>
          )}

          {/* 选中个体只留一行，不抢皿 */}
          {selected && (
            <div className="absolute right-3 top-3 z-20 flex max-w-[280px] items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.14)] backdrop-blur-xl">
              <span className="num text-[12px]">#{selected.id}</span>
              <span className="truncate text-[11.5px] text-[var(--text-2)]">
                {morphoModel(formOf(selected)).zh}
              </span>
              <button
                onClick={() => onSelect(null)}
                className="ml-1 text-[11.5px] text-[var(--text-3)] hover:text-[var(--text-1)]"
              >
                取消
              </button>
            </div>
          )}

          <div className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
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