/** 知识卡：六字段 + 形态对照 + 下一个观察问题 */
import { Sheet } from './ui/Kit';
import { MorphoArt } from '../content/morphology';
import { INQUIRY_PROMPTS, formatEra, morphoModel, traitCard } from '../content/knowledge';
import type { FormId } from '../content/knowledge';
import type { OrganelleId } from '../engine/lineages';

const TRAIT_FORM: Partial<Record<OrganelleId, FormId>> = {
  flagellum: 'rod',
  pseudopod: 'amoeba',
  adhesion: 'volvox',
  chloroplast: 'filament',
  cilia: 'larva',
  eyespot: 'volvox',
  tentacle: 'sponge',
  toxin: 'predator',
  mitochondria: 'endosymbiont',
  capsule: 'rod',
  shell: 'coccus',
  lysosome: 'amoeba',
};

export default function KnowledgeCard({
  traitId,
  onClose,
  unlocked,
}: {
  traitId: OrganelleId | null;
  onClose: () => void;
  unlocked: boolean;
}) {
  const card = traitId ? traitCard(traitId) : null;
  const form = traitId ? TRAIT_FORM[traitId] : undefined;
  const prompt = traitId ? INQUIRY_PROMPTS.find((p) => p.trait === traitId) : undefined;

  return (
    <Sheet
      open={Boolean(card)}
      onClose={onClose}
      title={card ? `${card.zh} · ${card.en}` : ''}
      subtitle={card ? `${card.branch} · 在实验台里：${card.effect}` : ''}
      footer={
        card && (
          <div className="flex items-center justify-between gap-3">
            <span className="caption">
              {unlocked ? '已解锁 · 收进图鉴' : '未解锁 · 先在培养皿里演化出它'}
            </span>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 px-4 py-1.5 text-[12.5px] text-[var(--text-1)] hover:bg-white/15"
            >
              继续观察
            </button>
          </div>
        )
      }
    >
      {card && (
        <div className="space-y-5">
          <div>
            <div className="overline">一句话原理</div>
            <p className="mt-1.5 text-[16px] leading-[1.75] text-[var(--text-1)]">{card.principle}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--line)] bg-white/[0.02] p-3.5">
              <div className="overline">代表生物</div>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-2)]">{card.real}</p>
            </div>
            <div className="rounded-[12px] border border-[var(--line)] bg-white/[0.02] p-3.5">
              <div className="flex items-center gap-2">
                <span className="overline">起源年代</span>
                <span className="rounded-full border border-[var(--line)] px-1.5 py-0.5 text-[10px] text-[var(--text-3)]">
                  {card.confidence}
                </span>
              </div>
              <p className="num mt-1 text-[13.5px] text-[var(--text-2)]">{formatEra(card.eraMa)}</p>
              <p className="mt-0.5 text-[11.5px] text-[var(--text-3)]">{card.eraNote}</p>
            </div>
            <div className="rounded-[12px] border border-[var(--line)] bg-white/[0.02] p-3.5">
              <div className="overline">教材考点</div>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-2)]">{card.syllabus}</p>
            </div>
            <div className="rounded-[12px] border border-[var(--hunter)]/35 bg-[var(--hunter)]/[0.07] p-3.5">
              <div className="overline text-[var(--hunter)]">常见误解</div>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-2)]">{card.misconception}</p>
            </div>
          </div>

          {form && (
            <div className="rounded-[14px] border border-[var(--line)] bg-black/20 p-3">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[13px] font-medium">对应的形态</span>
                <span className="caption">{morphoModel(form).zh} · {morphoModel(form).size}</span>
              </div>
              <MorphoArt id={form} className="h-[150px] w-full" />
              <p className="caption mt-1">{morphoModel(form).structure}</p>
            </div>
          )}

          {prompt && (
            <div className="rounded-[12px] border border-[var(--chemo)]/35 bg-[var(--chemo)]/[0.06] px-3.5 py-3">
              <div className="overline text-[var(--chemo)]">下一个可以验证的问题</div>
              <p className="mt-1 text-[14px] text-[var(--text-1)]">{prompt.question}</p>
            </div>
          )}

          <p className="text-[11.5px] leading-relaxed text-[var(--text-3)]">
            年代为「约」值；标注「假说」的条目在学界仍有争议，报告与作业中请按标注等级表述。
          </p>
        </div>
      )}
    </Sheet>
  );
}