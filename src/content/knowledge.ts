/**
 * 知识层：性状知识卡、形态模型、地史条目
 * ---------------------------------------------------------------
 * 知识卡固定六字段（报告 10 章）：
 *   名称（中英/学名） · 一句话原理 · 代表生物 · 起源年代 · 教材考点 · 常见误解
 * 所有年代都是「约」值，并按 已确证 / 主流观点 / 假说 标注。
 * 这里只写内容，不写样式；界面读同一份数据，保证卡片与图鉴说同样的话。
 */
import { TRAITS, type OrganelleId } from '../engine/lineages';

export type Confidence = '已确证' | '主流观点' | '假说';

export interface TraitKnowledge {
  principle: string;
  syllabus: string;
  misconception: string;
  /** 学名或英文名补充 */
  latin?: string;
  eraNote: string;
  confidence: Confidence;
}

/** 六字段的补充部分：名称/代表生物/年代直接取自谱系数据层，避免两处口径不一致 */
export const TRAIT_KNOWLEDGE: Record<OrganelleId, TraitKnowledge> = {
  flagellum: {
    principle: '一根会旋转的蛋白丝，让细胞能主动游向养分、逃离危险。',
    syllabus: '细胞结构 · 运动 · 细菌与真核细胞的差别',
    misconception: '以为鞭毛像鱼尾巴那样左右摆动。细菌鞭毛其实是像螺旋桨一样旋转的。',
    eraNote: '约 35 亿年前，早于线粒体与叶绿体',
    confidence: '主流观点',
  },
  cilia: {
    principle: '成百上千根短毛同步摆动，像船桨一样把细胞推着走。',
    syllabus: '细胞结构 · 单细胞生物的運動 · 草履虫',
    misconception: '把纤毛和鞭毛当成同一种结构。纤毛短而多、鞭毛长而少，摆动方式也不同。',
    eraNote: '约 10 亿年前，真核细胞出现后',
    confidence: '主流观点',
  },
  tentacle: {
    principle: '能伸长的捕食器官，把毒素或粘丝送到身体够不到的地方。',
    syllabus: '动物类群 · 刺胞动物 · 捕食与防御',
    misconception: '以为触手只是「手」。刺胞动物的触手里藏着刺细胞，是独立的攻击结构。',
    eraNote: '约 6 亿年前，埃迪卡拉纪末至寒武纪',
    confidence: '主流观点',
  },
  pseudopod: {
    principle: '细胞质向一个方向流动，把整个身体推过去，顺手把食物包起来。',
    syllabus: '细胞结构 · 变形虫 · 吞噬作用',
    misconception: '以为变形虫没有形状就是「没有结构」。它有细胞膜、细胞核和食物泡，只是没有固定外形。',
    eraNote: '约 12 亿年前，早期真核生物',
    confidence: '主流观点',
  },
  mitochondria: {
    principle: '把有机物里的能量转成细胞能直接使用的形式，是细胞的「发电站」。',
    syllabus: '细胞结构 · 呼吸作用 · 能量转换',
    misconception: '以为线粒体是细胞自己长出来的。主流观点认为它来自被吞下却没被消化的细菌。',
    eraNote: '约 18 亿年前，一次内共生事件',
    confidence: '主流观点',
  },
  chloroplast: {
    principle: '吸收光能，把二氧化碳和水合成有机物，同时放出氧气。',
    syllabus: '细胞结构 · 光合作用 · 生产者',
    misconception: '以为叶绿体只存在于植物。藻类和部分单细胞真核生物同样有叶绿体。',
    eraNote: '约 15 亿年前，蓝细菌被真核细胞吞入之后',
    confidence: '主流观点',
  },
  chemosynthesis: {
    principle: '不靠阳光，靠氧化硫、氢等物质取得能量，黑暗里也能生存。',
    syllabus: '生态系统 · 生产者 · 深海热液生态系统',
    misconception: '以为所有生态系统的能量都来自太阳。深海热液的食物网由化能合成细菌支撑。',
    eraNote: '约 35 亿年前，可能早于光合作用',
    confidence: '主流观点',
  },
  aerobe: {
    principle: '用氧气把有机物彻底分解，同样一份食物能榨出更多能量。',
    syllabus: '呼吸作用 · 有氧呼吸 · 大氧化事件',
    misconception: '以为氧气对生命永远有益。对早期的厌氧生物来说，氧气是致命的毒气。',
    eraNote: '约 24 亿年前，大氧化事件之后扩张',
    confidence: '已确证',
  },
  lysosome: {
    principle: '装着消化酶的「车间」，把吞进来的食物和废物分解掉。',
    syllabus: '细胞结构 · 细胞内消化 · 物质循环',
    misconception: '以为分解者只存在于体外。单细胞生物在细胞内完成消化，碎屑照样能回到循环里。',
    eraNote: '约 15 亿年前，真核细胞内部区室化',
    confidence: '主流观点',
  },
  shell: {
    principle: '在细胞外沉积钙质或硅质，形成一层硬壳，让捕食者咬不动。',
    syllabus: '动物类群 · 外骨骼 · 化石与地层',
    misconception: '以为外壳一定属于动物。有孔虫、硅藻等单细胞生物也会造壳。',
    eraNote: '约 5.5 亿年前，寒武纪前夕',
    confidence: '已确证',
  },
  toxin: {
    principle: '把毒素装进可弹出的刺丝囊，接触瞬间刺入对方身体。',
    syllabus: '动物类群 · 刺胞动物 · 防御与捕食',
    misconception: '以为有毒就一定有壳。刺胞动物用毒素防御，身体却相当柔软。',
    eraNote: '约 6 亿年前，与触手同期出现',
    confidence: '主流观点',
  },
  capsule: {
    principle: '细胞壁外的一层多糖外衣，既挡免疫细胞，也帮助黏附成膜。',
    syllabus: '细菌结构 · 致病性 · 生物膜',
    misconception: '以为荚膜是细胞壁。荚膜在细胞壁外面，成分是多糖，不是肽聚糖。',
    eraNote: '约 20 亿年前，细菌之间已有',
    confidence: '主流观点',
  },
  endospore: {
    principle: '养分耗尽时把 DNA 包进极耐热耐旱的孢壳，等环境好转再醒来。',
    syllabus: '细菌 · 休眠结构 · 灭菌与消毒',
    misconception: '以为芽孢是繁殖方式。芽孢是一个细菌变成一个芽孢，数量没有增加。',
    eraNote: '约 25 亿年前',
    confidence: '主流观点',
  },
  sensor: {
    principle: '细胞表面的受体探测化学浓度差，让细胞知道「哪边有吃的」。',
    syllabus: '细胞膜 · 信息交流 · 应激性',
    misconception: '以为单细胞生物不会「感知」。趋化性是细胞层面最基础的应激反应。',
    eraNote: '约 10 亿年前，随纤毛一同精细化',
    confidence: '主流观点',
  },
  eyespot: {
    principle: '一小块能吸收光的色素，配合鞭毛让细胞朝着光游。',
    syllabus: '植物 · 向光性 · 感光结构',
    misconception: '把眼点当成「眼睛」。眼点只能分辨明暗与方向，不能成像。',
    eraNote: '约 8 亿年前，团藻一类群体藻类',
    confidence: '主流观点',
  },
  magnetosome: {
    principle: '在体内排列一串磁铁矿晶体，像内置指南针那样感应地磁场。',
    syllabus: '细菌 · 应激性 · 地磁场',
    misconception: '以为只有动物能感知磁场。磁性细菌比动物早出现二十多亿年。',
    eraNote: '约 30 亿年前',
    confidence: '假说',
  },
  adhesion: {
    principle: '细胞表面的黏连蛋白让两个细胞粘在一起，是走向多细胞的第一步。',
    syllabus: '多细胞生物 · 细胞连接 · 细胞分化',
    misconception: '以为多细胞就是「很多细胞凑在一起」。真正的多细胞需要细胞间分工与协同。',
    eraNote: '约 9 亿年前',
    confidence: '主流观点',
  },
  quorum: {
    principle: '细胞分泌信号分子，浓度够高才知道「同伴够多了」，然后统一行动。',
    syllabus: '细菌 · 群体行为 · 信息交流',
    misconception: '以为细菌只会各干各的。群体感应让细菌像一支有指挥的队伍。',
    eraNote: '约 5 亿年前已有明确证据',
    confidence: '已确证',
  },
  myosin: {
    principle: '能主动收缩的蛋白纤维，让细胞改变形状、移动甚至收缩伤口。',
    syllabus: '细胞骨架 · 肌肉收缩 · 运动',
    misconception: '以为收缩丝只存在于肌肉。几乎所有真核细胞都用它完成形变与移动。',
    eraNote: '约 7 亿年前',
    confidence: '主流观点',
  },
  meiosis: {
    principle: '染色体先配对再减半，让子代拿到双亲各一半的基因。',
    syllabus: '生殖 · 有性生殖 · 遗传变异',
    misconception: '以为有性生殖一定需要两个个体。有些单细胞生物也能进行有性过程。',
    eraNote: '约 10 亿年前，真核生物的共同祖先',
    confidence: '主流观点',
  },
  apoptosis: {
    principle: '细胞按程序自我拆解，把资源留给群体里的其他成员。',
    syllabus: '细胞凋亡 · 多细胞生物的发育 · 合作',
    misconception: '以为细胞死亡都是坏事。手指分开、蝌蚪尾巴消失，都是程序性死亡。',
    eraNote: '约 10 亿年前，多细胞化之后',
    confidence: '主流观点',
  },
};

export interface TraitCard {
  id: OrganelleId;
  zh: string;
  en: string;
  latin?: string;
  principle: string;
  real: string;
  eraMa: number;
  eraNote: string;
  confidence: Confidence;
  syllabus: string;
  misconception: string;
  hue: string;
  branch: string;
  /** 机制说明：在实验台里它到底带来什么 */
  effect: string;
}

export const TRAIT_CARDS: TraitCard[] = (Object.keys(TRAITS) as OrganelleId[]).map((id) => {
  const t = TRAITS[id];
  const k = TRAIT_KNOWLEDGE[id];
  return {
    id,
    zh: t.zh,
    en: t.en,
    latin: k.latin,
    principle: k.principle,
    real: t.realZh,
    eraMa: t.eraMa,
    eraNote: k.eraNote,
    confidence: k.confidence,
    syllabus: k.syllabus,
    misconception: k.misconception,
    hue: t.hue,
    branch: t.branch,
    effect: t.descZh,
  };
});

export const traitCard = (id: OrganelleId) => TRAIT_CARDS.find((c) => c.id === id);

/** 年代显示：Ma = 百万年前 */
export function formatEra(ma: number): string {
  // 1 亿年 = 100 百万年（Ma）
  if (ma >= 100) return `约 ${(ma / 100).toFixed(1).replace(/\.0$/, '')} 亿年前`;
  return `约 ${(ma * 100).toLocaleString('zh-CN')} 万年前`;
}

/* ───────── 形态模型（报告 07 章） ───────── */

export type FormId =
  | 'coccus'
  | 'rod'
  | 'spirillum'
  | 'filament'
  | 'volvox'
  | 'amoeba'
  | 'predator'
  | 'endosymbiont'
  | 'disc'
  | 'sponge'
  | 'larva';

export interface MorphoModel {
  id: FormId;
  zh: string;
  en: string;
  /** 真实参照物种或类群 */
  real: string;
  /** 关键结构约束 */
  structure: string;
  /** 尺度：体径/体长，写单位 */
  size: string;
  /** 生成规则：由哪些性状推导 */
  rule: string;
  /** 形态学要点（教材考点） */
  syllabus: string;
  /** 该形态出现所需的性状 */
  needs: string[];
  /** SVG 绘图用的微米宽度，用于画尺度条 */
  microns: number;
}

export const MORPHO_MODELS: MorphoModel[] = [
  {
    id: 'coccus',
    zh: '球菌群体',
    en: 'Coccus cluster',
    real: '金黄色葡萄球菌 Staphylococcus aureus',
    structure: '球形，分裂后不分离，堆成葡萄串状；无鞭毛，无固定方向',
    size: '单球直径约 0.6 μm，簇含 6–20 个',
    rule: '无荚膜、无鞭毛的球形细胞 + 黏连蛋白 → 按球面最近邻堆叠',
    syllabus: '细菌的形态 · 细胞分裂 · 群体',
    needs: ['adhesion'],
    microns: 2.4,
  },
  {
    id: 'rod',
    zh: '杆菌 · 周生鞭毛',
    en: 'Rod with peritrichous flagella',
    real: '大肠杆菌 Escherichia coli',
    structure: '胶囊形，鞭毛从体表多点伸出，成束旋转推进',
    size: '约 2.0 × 0.5 μm；鞭毛 4–8 根',
    rule: '荚膜或鞭毛 → 长轴延长的胶囊体，鞭毛沿体表周生分布',
    syllabus: '细菌的形态 · 运动 · 鞭毛',
    needs: ['flagellum'],
    microns: 3.2,
  },
  {
    id: 'spirillum',
    zh: '螺旋菌',
    en: 'Spirillum',
    real: '螺旋菌属 Spirillum',
    structure: '细长螺旋体，靠轴丝旋转推进，体外无鞭毛',
    size: '体长 5–10 μm，螺距 2–3 μm',
    rule: '化能合成 + 鞭毛 → 螺旋路径，振幅 0.4 μm',
    syllabus: '细菌的形态 · 运动方式',
    needs: ['flagellum', 'chemosynthesis'],
    microns: 8,
  },
  {
    id: 'filament',
    zh: '丝状蓝细菌',
    en: 'Filamentous cyanobacteria',
    real: '鱼腥藻 Anabaena',
    structure: '珠状细胞首尾相连成丝，夹杂固氮的异形胞',
    size: '单细胞 3–5 μm，丝长 20–100 个细胞',
    rule: '光合作用 + 黏连 + 无运动 → 沿一个方向串联成丝',
    syllabus: '蓝细菌 · 固氮 · 多细胞雏形',
    needs: ['chloroplast', 'adhesion'],
    microns: 20,
  },
  {
    id: 'volvox',
    zh: '团藻 · 空心球',
    en: 'Volvox hollow sphere',
    real: '团藻 Volvox',
    structure: '单层细胞排在球壳上，内部中空，含少数大生殖细胞',
    size: '球径 200–350 μm；体细胞 500–2000 个',
    rule: '黏连 + 眼点 → 细胞按球面均布，半径按体积守恒',
    syllabus: '多细胞化 · 细胞分化 · 群体',
    needs: ['adhesion', 'eyespot'],
    microns: 280,
  },
  {
    id: 'amoeba',
    zh: '变形虫 · 伪足',
    en: 'Amoeba with pseudopodia',
    real: '大变形虫 Amoeba proteus',
    structure: '无固定形状，叶状伪足流动包抄，胞质环流',
    size: '约 200–500 μm；伪足 3–6 条',
    rule: '伪足 → 低频噪声驱动的形变轮廓，体表持续起伏',
    syllabus: '单细胞生物 · 吞噬 · 细胞膜',
    needs: ['pseudopod'],
    microns: 300,
  },
  {
    id: 'predator',
    zh: '捕食性鞭毛虫',
    en: 'Predatory flagellate',
    real: '波豆虫类 Bodo',
    structure: '小型椭圆体，一前一后两根鞭毛，吞食颗粒',
    size: '10–20 μm；前鞭毛向前、后鞭毛拖曳',
    rule: '鞭毛 + 刺丝泡 → 椭圆体 + 双鞭毛（前 1、后 1）',
    syllabus: '单细胞生物 · 捕食 · 食物链',
    needs: ['flagellum', 'toxin'],
    microns: 16,
  },
  {
    id: 'endosymbiont',
    zh: '内共生体',
    en: 'Endosymbiont',
    real: '蓝细菌被吞入后的叶绿体祖先',
    structure: '宿主细胞质内被膜包裹的共生体，保留独立膜',
    size: '共生体直径约为宿主 1/5',
    rule: '内共生 → 宿主内嵌入一颗小球，两层膜可见',
    syllabus: '内共生假说 · 细胞器起源',
    needs: ['mitochondria', 'chloroplast'],
    microns: 12,
  },
  {
    id: 'disc',
    zh: '扁盘状',
    en: 'Flat disc',
    real: '扁盘动物 Trichoplax',
    structure: '扁平圆盘，上下两层细胞，无体腔、无器官',
    size: '直径 0.5–1 mm；厚约 3 层细胞',
    rule: '多细胞 + 无触手 → 厚度压到体径的 1/8',
    syllabus: '早期动物 · 体构 · 细胞层',
    needs: ['adhesion', 'quorum'],
    microns: 700,
  },
  {
    id: 'sponge',
    zh: '海绵 · 滤食体',
    en: 'Sponge filter body',
    real: '海绵动物 Porifera',
    structure: '漏斗状多孔体，内腔排列领鞭毛细胞，靠水流滤食',
    size: '高 1–3 cm；孔密度与体表面积成正比',
    rule: '多细胞 + 触手 + 纤毛 → 漏斗体，孔数随体径平方增长',
    syllabus: '动物类群 · 海绵 · 滤食',
    needs: ['adhesion', 'tentacle'],
    microns: 1500,
  },
  {
    id: 'larva',
    zh: '两侧对称幼虫',
    en: 'Bilateral larva',
    real: '早期两侧对称动物幼虫',
    structure: '椭圆形，纤毛带环绕，出现前后轴与口雏形',
    size: '长 100–300 μm；纤毛带 3–5 圈',
    rule: '多细胞 + 纤毛 + 眼点 → 前后极性与等距纤毛带',
    syllabus: '动物发育 · 两侧对称 · 体轴',
    needs: ['adhesion', 'cilia', 'eyespot'],
    microns: 200,
  },
];

export const morphoModel = (id: FormId) => MORPHO_MODELS.find((m) => m.id === id)!;

/* ───────── 地史条目（带证据等级，避免把假说写成定论） ───────── */

export interface EraEntry {
  id: string;
  zh: string;
  en: string;
  ma: number;
  text: string;
  confidence: Confidence;
}

export const ERA_ENTRIES: EraEntry[] = [
  {
    id: 'origin',
    zh: '生命起源',
    en: 'Origin of life',
    ma: 3800,
    text: '最早的生命痕迹出现在约 38 亿年前的深海热液附近。第一批细胞不靠阳光，靠化学能生存。',
    confidence: '主流观点',
  },
  {
    id: 'photosynthesis',
    zh: '产氧光合作用',
    en: 'Oxygenic photosynthesis',
    ma: 3000,
    text: '蓝细菌学会用光分解水，副产物是氧气。这一步改写了整颗星球的大气。',
    confidence: '主流观点',
  },
  {
    id: 'goe',
    zh: '大氧化事件',
    en: 'Great Oxidation Event',
    ma: 2400,
    text: '氧气第一次在大气中积累。对厌氧生物是毒气浩劫，对有氧呼吸者却是燃料。',
    confidence: '已确证',
  },
  {
    id: 'eukaryote',
    zh: '真核细胞出现',
    en: 'First eukaryotes',
    ma: 1800,
    text: '一个古菌吞下细菌却没有消化，线粒体由此诞生。细胞第一次有了「内部器官」。',
    confidence: '主流观点',
  },
  {
    id: 'chloroplast',
    zh: '叶绿体诞生',
    en: 'Chloroplast endosymbiosis',
    ma: 1500,
    text: '真核细胞吞入蓝细菌，叶绿体出现。植物与藻类的祖先从此能自己造有机物。',
    confidence: '主流观点',
  },
  {
    id: 'multicell',
    zh: '多细胞化',
    en: 'Multicellularity',
    ma: 900,
    text: '细胞学会黏在一起并分工。团藻、粘菌、海绵各自独立地跨过了这道门槛。',
    confidence: '主流观点',
  },
  {
    id: 'snowball',
    zh: '雪球地球',
    en: 'Snowball Earth',
    ma: 700,
    text: '成冰纪的冰期可能让海洋几乎全部冻结。能形成休眠孢子的谱系更容易活下来。',
    confidence: '主流观点',
  },
  {
    id: 'cambrian',
    zh: '寒武纪大爆发',
    en: 'Cambrian explosion',
    ma: 541,
    text: '身体蓝图在短时间内集中出现：外骨骼、眼睛、触手、消化腔同时登场。',
    confidence: '已确证',
  },
  {
    id: 'anthropocene',
    zh: '人类世',
    en: 'Anthropocene',
    ma: 0,
    text: '人类活动成为改变生态系统的最大力量。培养皿之外的演化，也正在被观察。',
    confidence: '主流观点',
  },
];

/* ───────── 观察时可提的问题（报告 10 章：性状 × 考点对照） ───────── */

export const INQUIRY_PROMPTS: { trait: OrganelleId | 'environment'; question: string }[] = [
  { trait: 'chloroplast', question: '光照减半，光合者会先掉，还是猎手先掉？' },
  { trait: 'mitochondria', question: '能耗降到 65% 后，繁殖速度会怎么变？' },
  { trait: 'lysosome', question: '如果没有分解者，养分会枯竭吗？' },
  { trait: 'endospore', question: '灾变之后，哪一类个体活了下来？' },
  { trait: 'adhesion', question: '被吞下却没消化的个体，怎样一步步变成细胞器？' },
  { trait: 'environment', question: '温度升高 10°C，猎手比例会上升还是下降？' },
];