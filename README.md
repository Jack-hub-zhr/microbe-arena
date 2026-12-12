# Petri Lab · 演化实验台

一只培养皿，两百个原始细胞，一套可复述的观察流程。
你调光照、温度和养分，看它们长出鞭毛、叶绿体、黏连蛋白，一步步走成群体；
每一步都能在图鉴里找到对应的真实物种、年代与教材考点，最后导出成一份实验报告。

> 本版依据《PetriLab-设计复审与重构-v2》整站重构：
> 从「微生物进化大赛」改为「演化实验台」，移除排行榜、击杀积分与胜负叙事，
> 主屏只保留一主两辅的三栏结构。

---

## 一、快速开始

```bash
npm ci
npm run dev        # 本地开发
npm run typecheck  # tsc --noEmit
npm run build      # 生产构建，产物在 dist/
npm run preview    # 预览生产构建
```

技术栈：Vite 5 + React 18 + TypeScript 5（strict）+ Tailwind CSS 3 + Three.js 0.169。
产物是纯静态文件，`dist/` 可直接部署到任意静态托管。

### 画质与降级

| 参数 / 条件 | 行为 |
| --- | --- |
| `?render=2d` | 强制 2D 简化画面 |
| `?q=high` / `?q=low` | 3D 画质锁定（默认按帧率自动升降档） |
| 设备无 WebGL2 | 自动切 Canvas 2D，并在皿顶说明「简化画面」，功能不减 |

### 画面：微距影棚，而不是「网页里的球」

3D 场景按实拍思路搭建，而不是给球体加高光：

- **影棚环境**：程序化生成 6 块柔光板（暖主光、顶光、冷侧光、背后轮廓灯、底部反弹光），经 PMREM 预过滤后给玻璃、菌膜和水珠提供真实反射；
- **材质**：培养皿用 `MeshPhysicalMaterial` 的 transmission / thickness / IOR，皿壁有冷凝水珠；菌体带 transmission、clearcoat、iridescence 与 sheen，像湿润的细胞膜；
- **琼脂**：多尺度噪声高度图 + clearcoat + 弯月面水线，掠射光下能看到细碎反光；
- **落地**：深色石材台面 + 2048 阴影 + 假接触阴影，培养皿不会「浮」在黑底上；
- **胶片**：EffectComposer → Bloom → OutputPass → 暗角/色散/颗粒，全部克制；帧率不够时自动降档并关闭水珠与尘埃。

### 界面：iOS 18 的摆放习惯

按「Inset Grouped + Liquid Glass + 单一 Tint」落地，不靠圆角堆苹果感：

- 控制层（顶栏、左右栏、时间轴、记录条）用 Liquid Glass：36px 模糊、180% 饱和、0.5px 高光边；
- 内容层用 inset grouped 半透明盒子，盒内发丝线分隔；
- 只有 `systemGreen` 一个强调色；滑杆全部是 26px 白色拇指 + 绿色进程；
- 圆角三档：10 / 24 / 34，浮层 28；
- 顶栏分段控件、移动端三 tab、弹出 sheet 都按 iOS 的尺寸与 spring 曲线；
- 所有可点区域 ≥44px，尊重 `prefers-reduced-motion`。

---

## 二、界面结构

**桌面：一主两辅**

- 左栏：环境参数（光照 / 温度 / 养分）、四种干预工具、本次观察目标进度
- 中央：培养皿。顶部皿号，右上选中个体，底部时间轴（播放、×1/5/20/100、下一事件、3000、重置、记录此刻）
- 右栏：种群构成环图、个体档案（形态线稿 + 性状 chip）、事件流
- 底部：实验记录条（假设、结论、记录快照、导出报告）

**移动端：底部三 tab**

环境 / 培养皿 / 档案。点选个体会自动切到「档案」；顶栏提供图鉴与记录的入口。

**独立页面**

- 图鉴与谱系：形态模型 11 种、性状图鉴 21 张、谱系与路线、地史编年
- 实验记录：五步流程、变量快照、证据、结论、导出单文件 HTML 报告

---

## 三、设计系统

`src/index.css` 定义全部 token，组件不写死颜色：

| token | 值 | 用途 |
| --- | --- | --- |
| `--ink` | `#0B0F0C` | 墨底 |
| `--moss` | `#2F5D45` | 苔绿，培养基层 |
| `--bud` | `#B4E05A` | 嫩芽，主操作与达成 |
| `--chemo` | `#3F93A3` | 化能青，信息与链接 |
| `--hunter` | `#C4603F` | 猎手橙，警示与扰动 |
| `--agar` | `#CBAE7E` | 琼脂砂，时间与年代 |

- 动效两条曲线：强调 `cubic-bezier(.34,1.56,.64,1)` 260ms；常态 `cubic-bezier(.22,1,.36,1)` 400ms
- 玻璃 `.glass` 只用于控制层；内容层 `.surface` 用实色，保证对比度
- 触控目标 ≥ 44px（`.tap`），滑块与滚动条统一重绘
- `prefers-reduced-motion` 与 `print` 均有降级规则

---

## 四、形态模型

`src/content/knowledge.ts` 定义 11 个形态（球菌、杆菌、螺旋菌、丝状体、团藻、变形虫、捕食者、内共生体、扁盘、海绵、幼虫），
每个都带：真实参照、几何参数、生成规则、尺度、教材考点、所需性状。

`src/content/morphology.tsx` 负责两件事：

1. `formOf(agent)` 由基因组推导形态；`bodyRadius` 按体积守恒，个体差异限制在 ±8%
2. 11 种 SVG 线稿 + 自动尺度条（按微米量级选 30–64px 的整齐刻度）

约束：不画眼睛、嘴、牙齿、脊椎与卡通表情；鞭毛位置随参照；群体细胞数按 2 的幂；
内共生体画双层膜；同一性状的形态差异不超过 ±8%。

---

## 五、知识与记录

- `src/content/knowledge.ts`：21 张性状卡（名称、原理、代表生物、起源年代、教材考点、常见误解）、9 条地史条目、6 个探究问题
- `src/engine/observe.ts`：
  - 图鉴持久化 `petri.codex.v2`，只增不减
  - 观察目标 3 条（解锁 6 种细胞器 / 出现多细胞群体 / 光合者 ≥ 40%）
  - 实验记录持久化 `petri.journal.v2`
  - `buildReportHTML` / `downloadReport` 导出单文件报告（假设、变量、证据、结论、教材对照）

年代一律按「1 亿年 = 100 Ma」换算，并标注证据等级：已确证 / 主流观点 / 假说。

---

## 六、目录

```
src/
├─ App.tsx                 编排：主循环、视图、移动端 tab、降级探测
├─ index.css               token、字阶、玻璃与动效
├─ components/
│  ├─ TopBar / LeftRail / RightRail / Stage / Transport / RecordStrip
│  ├─ Codex / Journal / KnowledgeCard / Intro
│  ├─ PetriScene.tsx       3D：按形态分组的 InstancedMesh
│  ├─ Petri2D.tsx          Canvas 2D 降级
│  └─ ui/Kit.tsx           Section / Chip / Segmented / Donut / Sheet / Progress
├─ content/
│  ├─ knowledge.ts         性状卡、形态模型、地史、探究问题
│  └─ morphology.tsx       形态推导 + 11 种线稿 + 尺度条
└─ engine/
   ├─ Simulation.ts        演化引擎（谱系、生态位、多细胞路线、地史事件）
   ├─ lineages.ts          21 项性状、3 条多细胞路线、3 次地史事件
   └─ observe.ts           图鉴、目标、记录、报告
```

---

## 七、部署（Render 静态站点）

仓库自带 `render.yaml`：

```yaml
buildCommand: npm ci && npm run build
staticPublishPath: ./dist
```

推送到 `main` 会触发自动部署；也可用 Render API 手动触发：

```bash
curl -X POST "https://api.render.com/v1/services/$SERVICE_ID/deploys" \
  -H "Authorization: Bearer $RENDER_API_KEY" \
  -H "Content-Type: application/json" -d '{}'
```

线上地址：<https://microbe-arena.onrender.com>

---

## 八、验收对照

| 要求 | 落点 |
| --- | --- |
| 首屏不出现大赛 / 猎杀 / 胜负 / 排行 | Intro 与 TopBar；事件流过滤 `apex` |
| 主屏唯一主角是培养皿 | Stage 占中央全部剩余高度 |
| 知识卡六字段 | `KnowledgeCard.tsx` |
| 2D 降级 | `Petri2D.tsx` + `?render=2d` |
| 移动端三 tab、44px 触控 | `App.tsx` 底部导航、`.tap` |
| 报告可导出 | `observe.ts` 的 `buildReportHTML` |
| 形态科学约束 | `morphology.tsx` + 11 个模型参数 |