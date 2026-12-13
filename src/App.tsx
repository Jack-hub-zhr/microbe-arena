/**
 * Petri Lab · 演化实验台
 * ---------------------------------------------------------------
 * 一主两辅：左栏设自变量，中央是唯一主角（培养皿），右栏读结果。
 * 桌面三栏常驻；移动端底部三 tab 切换「环境 / 培养皿 / 档案」。
 * 首屏不出现名次、击杀、胜负；图鉴与实验记录是长期目标。
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import TopBar, { type View } from './components/TopBar';
import LeftRail from './components/LeftRail';
import RightRail from './components/RightRail';
import Stage from './components/Stage';
import RecordStrip from './components/RecordStrip';
import Codex from './components/Codex';
import Journal from './components/Journal';
import KnowledgeCard from './components/KnowledgeCard';
import Intro from './components/Intro';
import { Sheet, cx } from './components/ui/Kit';
import { IconCells, IconChart, IconSun } from './components/Icons';
import { Simulation } from './engine/Simulation';
import type { OrganelleId } from './engine/lineages';
import { TRAITS } from './engine/lineages';
import {
  GOALS,
  captureJournal,
  codexRate,
  downloadReport,
  loadCodex,
  loadJournal,
  mergeProgress,
  saveCodex,
  saveJournal,
  type CodexState,
  type JournalState,
} from './engine/observe';
import type { ToolId } from './components/PetriScene';

type MobileTab = 'env' | 'dish' | 'profile';

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('render') === '2d') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2'));
  } catch {
    return false;
  }
}

function eraOf(tick: number) {
  if (tick < 500) return { label: '太古宙 · 原始汤', color: '#cbae7e' };
  if (tick < 1200) return { label: '元古宙 · 大氧化', color: '#3f93a3' };
  if (tick < 2200) return { label: '雪球地球 · 冰期', color: '#9fc6d8' };
  if (tick < 3200) return { label: '寒武纪 · 爆发', color: '#b4e05a' };
  return { label: '显生宙 · 多样化', color: '#c4603f' };
}

export default function App() {
  const engineRef = useRef<Simulation | null>(null);
  if (!engineRef.current) engineRef.current = new Simulation();
  const engine = engineRef.current;

  const [intro, setIntro] = useState(() => {
    try {
      const forced = new URLSearchParams(window.location.search).get('intro');
      if (forced === '1') return true;
      if (forced === '0') return false;
      return !localStorage.getItem('petri.intro.v2');
    } catch {
      return true;
    }
  });
  const [view, setView] = useState<View>('bench');
  const [mobileTab, setMobileTab] = useState<MobileTab>('dish');
  /** 桌面两侧栏收成抽屉：一次只展开一侧，皿始终占满 */
  const [rail, setRail] = useState<'left' | 'right' | null>(null);
  const [running, setRunning] = useState(() => {
    try {
      return Boolean(localStorage.getItem('petri.intro.v2'));
    } catch {
      return false;
    }
  });
  const [speed, setSpeed] = useState(5);
  const [tool, setTool] = useState<ToolId>('inspect');
  const toolRef = useRef<ToolId>('inspect');
  toolRef.current = tool;

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [traitId, setTraitId] = useState<OrganelleId | null>(null);
  const [help, setHelp] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: string }[]>([]);

  const [codex, setCodex] = useState<CodexState>(() => loadCodex());
  const codexRef = useRef(codex);
  codexRef.current = codex;

  const [journal, setJournal] = useState<JournalState>(() => loadJournal());
  const journalRef = useRef(journal);
  journalRef.current = journal;

  const [fallback, setFallback] = useState(() => !detectWebGL());
  const [, force] = useReducer((x: number) => x + 1, 0);
  const goalDone = useRef<Set<string>>(new Set());

  const toast = useCallback((text: string, tone = 'var(--tint)') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-1), { id, text, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  /* ── 演化主循环：每帧按倍率推步，留 8ms 给界面 ── */
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!running) return;
      const budget = performance.now() + 8;
      let n = 0;
      while (n < speed && performance.now() < budget) {
        engine.step();
        n++;
      }
      engine.pumpMinds();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine, running, speed]);

  /* ── UI 轮询 4Hz ── */
  useEffect(() => {
    const id = window.setInterval(force, 240);
    return () => window.clearInterval(id);
  }, []);

  /* ── 空格暂停/继续 ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── 图鉴与目标：每秒合并一次，只增不减 ── */
  useEffect(() => {
    const id = window.setInterval(() => {
      const prev = codexRef.current;
      const next = mergeProgress(prev, engine);
      const grew =
        next.traits.length > prev.traits.length ||
        next.forms.length > prev.forms.length ||
        next.routes.length > prev.routes.length ||
        next.earth.length > prev.earth.length;
      if (grew) {
        saveCodex(next);
        setCodex(next);
        const fresh = next.traits.find((t) => !prev.traits.includes(t));
        if (fresh) toast(`新性状已解锁 · ${TRAITS[fresh]?.zh ?? fresh}`, 'var(--tint)');
      }

      for (const g of GOALS) {
        const done = g.value(engine) >= g.target;
        if (done && !goalDone.current.has(g.id)) {
          goalDone.current.add(g.id);
          toast(`观察目标达成 · ${g.zh}`, 'var(--tint)');
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [engine, toast]);

  /* ── 选中个体死亡后自动收起 ── */
  useEffect(() => {
    if (selectedId == null) return;
    const a = engine.agentById(selectedId);
    if (!a || !a.alive) setSelectedId(null);
  });

  const selected = selectedId != null ? engine.agentById(selectedId) ?? null : null;
  const alive = engine.agents.reduce((s, a) => s + (a.alive ? 1 : 0), 0);
  const maxGen = engine.agents.reduce((m, a) => Math.max(m, a.generation), 0);
  const rate = codexRate(codex);

  const onSelect = useCallback((id: number | null) => {
    setSelectedId(id);
    if (id == null) return;
    if (window.innerWidth >= 1024) setRail('right');
    else setMobileTab('profile');
  }, []);

  const patchJournal = useCallback((patch: Partial<JournalState>) => {
    const next = { ...journalRef.current, ...patch, updated: Date.now() };
    journalRef.current = next;
    setJournal(next);
    saveJournal(next);
  }, []);

  const doCapture = useCallback(() => {
    const next = captureJournal(engine, journalRef.current);
    journalRef.current = next;
    setJournal(next);
    saveJournal(next);
    toast('已记录此刻快照与证据', 'var(--tint)');
  }, [engine, toast]);

  const doExport = useCallback(() => {
    const merged = captureJournal(engine, journalRef.current);
    journalRef.current = merged;
    setJournal(merged);
    saveJournal(merged);
    downloadReport(merged, engine);
    toast('实验报告已导出（单文件 HTML）', 'var(--tint)');
  }, [engine, toast]);

  const jump = useCallback(() => {
    setRunning(false);
    const n = engine.fastForward(2000, true);
    force();
    toast(n > 0 ? `快进 ${n} 世代，停在下一个事件` : '暂时没有新事件，再快进一次', '#cbae7e');
  }, [engine, toast]);

  const skip = useCallback(() => {
    setRunning(false);
    engine.fastForward(3000);
    force();
    toast('已推进 3000 世代', '#cbae7e');
  }, [engine, toast]);

  const reset = useCallback(() => {
    engine.reset();
    setSelectedId(null);
    goalDone.current = new Set();
    force();
    toast('培养皿已重置，图鉴与记录保留', '#cbae7e');
  }, [engine, toast]);

  const disturb = useCallback(
    (kind: 'plague' | 'alien') => {
      if (kind === 'plague') engine.godPlague(0.4);
      else engine.godAliens(18);
      toast(kind === 'plague' ? '瘟疫已投放，观察谁活下来' : '外来种已进入培养皿', '#c4603f');
    },
    [engine, toast],
  );

  const era = useMemo(() => eraOf(engine.tick), [engine.tick, engine]);

  const openTrait = useCallback((id: OrganelleId) => setTraitId(id), []);

  const renderStage = (bare = false) => (
    <Stage
      engine={engine}
      toolRef={toolRef}
      selectedId={selectedId}
      selected={selected}
      onSelect={onSelect}
      fallback={fallback}
      onSceneError={() => setFallback(true)}
      running={running}
      speed={speed}
      onToggle={() => setRunning((r) => !r)}
      onSpeed={setSpeed}
      onJump={jump}
      onSkip={skip}
      onReset={reset}
      onCapture={doCapture}
      captured={Boolean(journal.snapshot)}
      bare={bare}
    />
  );

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--ink)] text-[var(--text-1)]">
      <div className={intro ? 'hidden' : ''}>
      <TopBar
        view={view}
        onView={(v) => {
          setView(v);
          setRail(null);
          if (v === 'bench') setMobileTab('dish');
        }}
        tick={engine.tick}
        alive={alive}
        maxGen={maxGen}
        running={running}
        speed={speed}
        era={era}
        codex={rate}
        onHelp={() => setHelp(true)}
      />
      </div>

      <main className="relative min-h-0 flex-1">
        {view === 'bench' && intro && (
          <div className="absolute inset-0">
            {/* 手机先把上 46% 留给皿；桌面整幅铺满 */}
            <div className="absolute inset-x-0 top-0 h-[46%] lg:inset-0 lg:h-full">
              {renderStage(true)}
            </div>
          </div>
        )}

        {view === 'bench' && !intro && (
          <>
            {/* 桌面：皿铺满，两侧收成 46px 圆形按钮，点开才是抽屉 */}
            <div className="hidden h-full min-h-0 flex-col lg:flex">
              <div className="relative min-h-0 flex-1">
                <div className="absolute inset-0">{renderStage(false)}</div>

                {/* 抽屉开关 */}
                <button
                  onClick={() => setRail((r) => (r === 'left' ? null : 'left'))}
                  aria-label="打开环境与工具面板"
                  title="环境与工具"
                  className={cx(
                    'absolute left-3 top-1/2 z-30 flex h-[46px] w-[46px] -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-[var(--text-1)] shadow-[var(--lift-2)] backdrop-blur-2xl transition-all duration-300 active:scale-95 hover:border-white/30',
                    rail !== null && 'pointer-events-none opacity-0',
                  )}
                >
                  <IconSun size={19} />
                </button>
                <button
                  onClick={() => setRail((r) => (r === 'right' ? null : 'right'))}
                  aria-label="打开档案与事件面板"
                  title="档案与事件"
                  className={cx(
                    'absolute right-3 top-1/2 z-30 flex h-[46px] w-[46px] -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-[var(--text-1)] shadow-[var(--lift-2)] backdrop-blur-2xl transition-all duration-300 active:scale-95 hover:border-white/30',
                    rail !== null && 'pointer-events-none opacity-0',
                  )}
                >
                  <IconChart size={19} />
                </button>

                {rail && (
                  <button
                    aria-label="收起面板"
                    onClick={() => setRail(null)}
                    className="absolute inset-0 z-30 cursor-default bg-black/35"
                  />
                )}

                <div
                  className={cx(
                    'absolute inset-y-0 left-0 z-40 w-[304px] max-w-[88vw] p-2 transition-transform duration-500 [transition-timing-function:cubic-bezier(.32,.72,0,1)]',
                    rail === 'left' ? 'translate-x-0' : 'pointer-events-none -translate-x-[104%]',
                  )}
                >
                  <LeftRail
                    engine={engine}
                    refresh={force}
                    tool={tool}
                    onTool={setTool}
                    onDisturb={disturb}
                    onClose={() => setRail(null)}
                  />
                </div>

                <div
                  className={cx(
                    'absolute inset-y-0 right-0 z-40 w-[320px] max-w-[90vw] p-2 transition-transform duration-500 [transition-timing-function:cubic-bezier(.32,.72,0,1)]',
                    rail === 'right' ? 'translate-x-0' : 'pointer-events-none translate-x-[104%]',
                  )}
                >
                  <RightRail
                    engine={engine}
                    selected={selected}
                    onOpenTrait={openTrait}
                    onClearSelection={() => setSelectedId(null)}
                    onOpenJournal={() => setView('journal')}
                    onClose={() => setRail(null)}
                  />
                </div>
              </div>

              <RecordStrip
                journal={journal}
                onHypothesis={(v) => patchJournal({ hypothesis: v })}
                onConclusion={(v) => patchJournal({ conclusion: v })}
                onCapture={doCapture}
                onExport={doExport}
                onOpen={() => setView('journal')}
              />
            </div>

            {/* 移动端：底部三 tab */}
            <div className="flex h-full min-h-0 flex-col lg:hidden">
              <div className="min-h-0 flex-1">
                {mobileTab === 'env' && (
                  <div className="h-full anim-rise p-2.5">
                    <LeftRail engine={engine} refresh={force} tool={tool} onTool={setTool} onDisturb={disturb} />
                  </div>
                )}
                {mobileTab === 'dish' && <div className="h-full anim-rise">{renderStage(false)}</div>}
                {mobileTab === 'profile' && (
                  <div className="h-full anim-rise p-2.5">
                    <RightRail
                      engine={engine}
                      selected={selected}
                      onOpenTrait={openTrait}
                      onClearSelection={() => setSelectedId(null)}
                      onOpenJournal={() => setView('journal')}
                    />
                  </div>
                )}
              </div>
              <nav
                className="ios-tabbar z-20 flex shrink-0 items-stretch justify-around"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
              >
                {[
                  { id: 'env' as MobileTab, label: '环境', icon: <IconSun size={21} /> },
                  { id: 'dish' as MobileTab, label: '培养皿', icon: <IconCells size={21} /> },
                  { id: 'profile' as MobileTab, label: '档案', icon: <IconChart size={21} /> },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMobileTab(t.id)}
                    aria-selected={mobileTab === t.id}
                    className={cx(
                      'flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 pb-1 pt-1.5 text-[11.5px] font-medium transition-colors active:opacity-60',
                      mobileTab === t.id ? 'text-[var(--tint)]' : 'text-[var(--text-3)]',
                    )}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                ))}
              </nav>
            </div>
          </>
        )}

        {view === 'codex' && (
          <Codex codex={codex} onOpenTrait={openTrait} onBack={() => setView('bench')} />
        )}

        {view === 'journal' && (
          <Journal
            journal={journal}
            engine={engine}
            onChange={patchJournal}
            onBack={() => setView('bench')}
            onOpenTrait={openTrait}
          />
        )}
      </main>

      {/* 提示 */}
      <div className="pointer-events-none fixed left-1/2 top-[80px] z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="glass-strong anim-rise flex items-center gap-2 rounded-[18px] px-4 py-3 text-[12.5px] shadow-[var(--lift-3)]"
            style={{ borderColor: `${t.tone}55`, color: 'var(--text-1)' }}
          >
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: t.tone }} />
            {t.text}
          </div>
        ))}
      </div>

      <KnowledgeCard
        traitId={traitId}
        onClose={() => setTraitId(null)}
        unlocked={traitId ? codex.traits.includes(traitId) : false}
      />

      <Sheet open={help} onClose={() => setHelp(false)} title="怎么用这只培养皿" subtitle="三步，不需要教程">
        <ol className="space-y-4">
          {[
            ['左手设条件', '光照、温度、养分是自变量。一次只改一个，才知道变化是谁引起的。点「昼夜循环」可固定光照。'],
            ['中间看皿', '拖动旋转、滚轮缩放；点一个细胞即选中它。工具切到投喂/突变/胁迫后，在皿内点一下就能施加。'],
            ['右手读档案', '种群构成看比例，个体档案看它的基因组与形态，事件流自动记录每一次创新与灭绝。'],
            ['留下记录', '底部写一句假设，跑一段，点「记录此刻」固定变量与证据，最后导出报告。'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="num mt-0.5 text-[11px] text-[var(--bud)]">0{i + 1}</span>
              <div>
                <div className="text-[13.5px] font-medium">{t}</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-2)]">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="caption mt-5">
          快捷键：空格暂停/继续。设备不支持 WebGL 时会自动切到 2D 简化画面，功能完全一致。
        </p>
      </Sheet>

      {intro && (
        <Intro
          onEnter={() => {
            setIntro(false);
            setRunning(true);
            localStorage.setItem('petri.intro.v2', '1');
          }}
        />
      )}
    </div>
  );
}