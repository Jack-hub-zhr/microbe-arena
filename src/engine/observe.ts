/**
 * 观测层：观察目标、图鉴解锁进度、实验记录与报告
 * ---------------------------------------------------------------
 * 报告 08 章的五步循环：假设 → 变量 → 观察 → 证据 → 结论。
 * 这一层不操作渲染，只负责「这次实验留下了什么」。
 */
import type { Simulation } from './Simulation';
import type { OrganelleId } from './lineages';
import { TRAITS, ROUTES, EARTH_EVENTS } from './lineages';
import { TRAIT_CARDS, MORPHO_MODELS, formatEra, type FormId } from '../content/knowledge';

const CODEX_KEY = 'petri.codex.v2';
const JOURNAL_KEY = 'petri.journal.v2';

export interface CodexState {
  traits: OrganelleId[];
  forms: FormId[];
  routes: string[];
  earth: string[];
}

export function loadCodex(): CodexState {
  try {
    const raw = localStorage.getItem(CODEX_KEY);
    if (!raw) return { traits: [], forms: [], routes: [], earth: [] };
    const parsed = JSON.parse(raw) as Partial<CodexState>;
    return {
      traits: Array.isArray(parsed.traits) ? (parsed.traits as OrganelleId[]) : [],
      forms: Array.isArray(parsed.forms) ? (parsed.forms as FormId[]) : [],
      routes: Array.isArray(parsed.routes) ? (parsed.routes as string[]) : [],
      earth: Array.isArray(parsed.earth) ? (parsed.earth as string[]) : [],
    };
  } catch {
    return { traits: [], forms: [], routes: [], earth: [] };
  }
}

export function saveCodex(state: CodexState) {
  try {
    localStorage.setItem(CODEX_KEY, JSON.stringify(state));
  } catch {
    /* 隐私模式下不可写，忽略 */
  }
}

/** 把引擎当下的观测进度合并进图鉴（只增不减） */
export function mergeProgress(prev: CodexState, engine: Simulation): CodexState {
  const traits = new Set(prev.traits);
  engine.seenOrganelles.forEach((t) => traits.add(t));

  const forms = new Set(prev.forms);
  // 形态随性状解锁：能推导出来的形态，就算在培养皿里见过
  for (const a of engine.agents) {
    if (!a.alive) continue;
    const g = a.genome.organelles;
    if (g.includes('pseudopod')) forms.add('amoeba');
    if (g.includes('flagellum') && g.includes('chemosynthesis')) forms.add('spirillum');
    if (g.includes('flagellum') && g.includes('toxin')) forms.add('predator');
    if (g.includes('flagellum')) forms.add('rod');
    if (g.includes('adhesion')) forms.add('coccus');
    if (g.includes('chloroplast') && g.includes('adhesion')) forms.add('filament');
    if (g.includes('adhesion') && g.includes('eyespot')) forms.add('volvox');
    if (g.includes('adhesion') && g.includes('quorum')) forms.add('disc');
    if (g.includes('adhesion') && g.includes('tentacle')) forms.add('sponge');
    if (g.includes('adhesion') && g.includes('cilia') && g.includes('eyespot')) forms.add('larva');
    if (g.includes('mitochondria') && g.includes('chloroplast')) forms.add('endosymbiont');
  }

  const routes = new Set(prev.routes);
  engine.seenRoutes.forEach((r) => routes.add(r));

  const earth = new Set(prev.earth);
  engine.seenEarthEvents.forEach((e) => earth.add(e));

  return { traits: [...traits], forms: [...forms], routes: [...routes], earth: [...earth] };
}

export function codexRate(state: CodexState): number {
  const total = TRAIT_CARDS.length + MORPHO_MODELS.length;
  return Math.min(1, (state.traits.length + state.forms.length) / total);
}

/* ───────── 观察目标：一次实验有三个明确看点 ───────── */

export interface Goal {
  id: string;
  zh: string;
  hint: string;
  target: number;
  value: (engine: Simulation) => number;
  label: (v: number) => string;
}

export const GOALS: Goal[] = [
  {
    id: 'organelles',
    zh: '解锁 6 种细胞器',
    hint: '让突变在培养皿里自己发生，或点化一处区域',
    target: 6,
    value: (e) => e.seenOrganelles.size,
    label: (v) => `${v} / 6 种`,
  },
  {
    id: 'colony',
    zh: '看到第一个多细胞群体',
    hint: '黏连蛋白出现后，同色细胞会聚在一起',
    target: 1,
    value: (e) => (e.colonyEventDone || e.colonies.size > 0 ? 1 : 0),
    label: (v) => (v >= 1 ? '已出现' : '尚未出现'),
  },
  {
    id: 'photo',
    zh: '让光合者占比超过 40%',
    hint: '把光照拉到 70% 以上，再等几个世代',
    target: 0.4,
    value: (e) => e.composition().photosynthesizer,
    label: (v) => `${(v * 100).toFixed(0)}% / 40%`,
  },
];

/* ───────── 实验记录 ───────── */

export type Conclusion = 'support' | 'refute' | 'retry';

export interface JournalState {
  hypothesis: string;
  conclusion: Conclusion | null;
  note: string;
  snapshot: {
    tick: number;
    light: number;
    temperature: number;
    nutrient: number;
    population: number;
    photo: number;
    hunter: number;
    colonies: number;
  } | null;
  evidence: { tick: number; zh: string; type: string }[];
  updated: number;
}

export const emptyJournal: JournalState = {
  hypothesis: '',
  conclusion: null,
  note: '',
  snapshot: null,
  evidence: [],
  updated: 0,
};

export function loadJournal(): JournalState {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (!raw) return { ...emptyJournal };
    return { ...emptyJournal, ...(JSON.parse(raw) as Partial<JournalState>) };
  } catch {
    return { ...emptyJournal };
  }
}

export function saveJournal(j: JournalState) {
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(j));
  } catch {
    /* ignore */
  }
}

/** 从引擎抓一份「此刻」的实验快照与证据 */
export function captureJournal(engine: Simulation, base: JournalState): JournalState {
  const comp = engine.composition();
  const evidence = engine.events
    .filter((e) =>
      ['organelle', 'colony', 'route', 'earth', 'extinction', 'milestone'].includes(e.type),
    )
    .slice(-14)
    .map((e) => ({ tick: e.tick, zh: e.zh, type: e.type }));

  return {
    ...base,
    snapshot: {
      tick: engine.tick,
      light: engine.lightOverride ?? engine.light,
      temperature: engine.temperature,
      nutrient: engine.nutrient,
      population: engine.agents.filter((a) => a.alive).length,
      photo: comp.photosynthesizer,
      hunter: comp.hunter,
      colonies: engine.colonies.size,
    },
    evidence,
    updated: Date.now(),
  };
}

export const CONCLUSION_LABEL: Record<Conclusion, string> = {
  support: '支持假设',
  refute: '推翻假设',
  retry: '需要再试',
};

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 导出成一份可直接打印/提交的实验报告（单文件 HTML） */
export function buildReportHTML(j: JournalState, engine: Simulation): string {
  const s = j.snapshot;
  const traits = [...engine.seenOrganelles].map((id) => TRAITS[id]?.zh ?? id);
  const routes = [...engine.seenRoutes].map((id) => ROUTES[id]?.zh ?? id);
  const earth = [...engine.seenEarthEvents].map((id) => EARTH_EVENTS[id]?.zh ?? id);
  const conclusion = j.conclusion ? CONCLUSION_LABEL[j.conclusion] : '未填写';

  const rows = (j.evidence.length ? j.evidence : [])
    .map(
      (e) =>
        `<tr><td class="num">${e.tick.toLocaleString()}</td><td>${esc(e.zh)}</td></tr>`,
    )
    .join('');

  const cards = [...engine.seenOrganelles]
    .slice(0, 8)
    .map((id) => TRAIT_CARDS.find((c) => c.id === id))
    .filter(Boolean)
    .map(
      (c) => `<li><b>${c!.zh} ${c!.en}</b>：${esc(c!.principle)}<br>
      <span class="muted">代表生物：${esc(c!.real)} · ${esc(formatEra(c!.eraMa))} · 教材：${esc(c!.syllabus)}</span></li>`,
    )
    .join('');

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>Petri Lab 实验报告 · 第 ${engine.tick.toLocaleString()} 世代</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; padding: 56px 64px; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
         color: #16211a; background: #fff; font-size: 15px; line-height: 1.8; }
  h1 { font-size: 30px; letter-spacing: -.03em; margin: 0 0 6px; }
  h2 { font-size: 16px; letter-spacing: .02em; margin: 34px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #e3e8de; }
  .meta { color: #6c7a6f; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 10px; }
  .cell { border: 1px solid #e3e8de; border-radius: 10px; padding: 10px 12px; }
  .cell b { display: block; font-size: 20px; letter-spacing: -.02em; }
  .muted { color: #6c7a6f; font-size: 12.5px; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  td { border-bottom: 1px solid #eef1ea; padding: 7px 4px; vertical-align: top; }
  .num { font-variant-numeric: tabular-nums; color: #6c7a6f; width: 96px; }
  .box { border: 1px solid #e3e8de; border-radius: 12px; padding: 14px 16px; background: #fafbf8; }
  ul { padding-left: 18px; }
  footer { margin-top: 40px; font-size: 12px; color: #8a968c; }
</style></head><body>
<h1>Petri Lab · 演化实验报告</h1>
<div class="meta">观察者：八年级实验员 · 生成于第 ${engine.tick.toLocaleString()} 世代 · ${new Date().toLocaleString('zh-CN')}</div>

<h2>① 假设</h2>
<div class="box">${j.hypothesis ? esc(j.hypothesis) : '<span class="muted">未填写</span>'}</div>

<h2>② 变量与快照</h2>
<div class="grid">
  <div class="cell"><b>${s ? Math.round(s.light * 100) : '—'}%</b><span class="muted">光照</span></div>
  <div class="cell"><b>${s ? Math.round(s.temperature * 40) : '—'}°C</b><span class="muted">温度</span></div>
  <div class="cell"><b>${s ? s.nutrient.toFixed(2) : '—'}×</b><span class="muted">养分</span></div>
  <div class="cell"><b>${s ? s.population : '—'}</b><span class="muted">存活个体</span></div>
  <div class="cell"><b>${s ? (s.photo * 100).toFixed(0) : '—'}%</b><span class="muted">光合者</span></div>
  <div class="cell"><b>${s ? (s.hunter * 100).toFixed(0) : '—'}%</b><span class="muted">猎手</span></div>
  <div class="cell"><b>${s ? s.colonies : '—'}</b><span class="muted">多细胞群体</span></div>
  <div class="cell"><b>${engine.seenOrganelles.size}</b><span class="muted">已解锁细胞器</span></div>
</div>

<h2>③ 证据（事件流）</h2>
<table>${rows || '<tr><td class="muted">尚无事件记录</td></tr>'}</table>

<h2>④ 结论</h2>
<div class="box"><b>${conclusion}</b><br>${j.note ? esc(j.note) : '<span class="muted">未填写说明</span>'}</div>

<h2>⑤ 教材对照</h2>
<p class="muted">本次实验中出现的细胞器：${traits.length ? traits.join('、') : '—'}</p>
<p class="muted">达成的多细胞路线：${routes.length ? routes.join('、') : '—'}</p>
<p class="muted">经历的地史事件：${earth.length ? earth.join('、') : '—'}</p>
${cards ? `<ul>${cards}</ul>` : ''}

<footer>Petri Lab · 依据 apple-design skill 的 HIG 复审重构 · 形态模型参数见报告第 07 章</footer>
</body></html>`;
}

export function downloadReport(j: JournalState, engine: Simulation) {
  const html = buildReportHTML(j, engine);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PetriLab-实验报告-第${engine.tick}世代.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}