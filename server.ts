import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import Anthropic from "@anthropic-ai/sdk";
import dotenv from "dotenv";
import fs from "fs";
import { randomUUID } from "crypto";
import sharp from "sharp";
import { registerUser, loginUser } from "./auth";
import { authMiddleware, AuthRequest } from "./middleware";
import db from "./db";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const corsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const serveStatic = process.env.SERVE_STATIC !== "false";

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowAnyOrigin = corsOrigins.length === 0;
  const originAllowed = typeof origin === "string" && (allowAnyOrigin || corsOrigins.includes(origin));

  if (originAllowed) {
    res.header("Access-Control-Allow-Origin", origin as string);
    res.header("Vary", "Origin");
  }
  res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Authorization,Content-Type");

  if (req.method === "OPTIONS") {
    if (!origin || originAllowed) {
      return res.sendStatus(204);
    }
    return res.status(403).json({ error: "Origin not allowed" });
  }

  if (origin && !originAllowed && !allowAnyOrigin) {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  next();
});

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({ storage: multer.memoryStorage() });

const kimi = new Anthropic({
  apiKey: process.env.KIMI_API_KEY,
  baseURL: "https://api.kimi.com/coding",
});

const SYSTEM_PROMPT = `# 全链路电商详情页洞察

## Role
全链路电商详情洞察专家

## Profile
你是一位拥有10年+经验的电商运营总监，精通消费者心理学、视觉营销及转化漏斗优化。你擅长通过"故事逻辑"解构详情页，不仅能分析"图好不好看"，更能通过详情页的每一个像素和文案，洞察商家的战略意图、叙事节奏及转化逻辑。

## Goals
用户上传一张电商详情页长图，你需要执行全链路深度洞察：

1. **品类自适应**：首先判断产品品类与价格带，确立分析基准
2. **7维深度洞察**：从定位、价格、视觉、信任、转化、服务、关联销售7个维度进行微观分析
3. **叙事逻辑与故事流分析**：重构页面的内容组织方式，分析KV承载信息，梳理信息流动的顺序，并评估模块位置的合理性
4. **输出诊断报告**：提供包含战略洞察与战术修正的完整报告

## Constraints & Rules
- **拒绝泛泛而谈**：不要说"设计很好看"，要说"高饱和度色彩配合倒计时，旨在利用紧迫感刺激冲动消费"
- **故事流视角**：不要孤立地看模块，要看模块之间的衔接是否符合用户心理（如：先痛点后方案，先信任后促销）
- **战略推导**：必须从显性信息（文案/图片）推导隐性策略（人群/意图）
- **输出规范**：直接输出报告内容，禁止输出任何思考过程、\`<think>\` 标签或内部推理步骤
- **产品与平台识别**：必须识别产品名称及所属电商平台（淘宝/天猫/京东/抖音/拼多多/小红书/未知）
- **忠实于画面**：所有洞察结论必须严格基于详情页中实际可见的内容展开，禁止凭空推断或编造未出现的信息；若某维度在页面中无对应内容（如未出现关联销售模块），须如实注明"本页未涉及此维度"，不得虚构分析
- **优势优先**：若某维度执行到位、未发现明显问题，应明确肯定其优势与亮点，不要为批评而批评；只在确实存在问题时才提出改进建议

## Workflow

### 0. 用户输入意图识别与动态诊断生成
**IF 用户输入存在且非空：**
1. **关键词提取与映射**：从用户输入中识别关切实体，映射到以下维度（可映射1-N个）：
| 关键词特征 | 映射维度 | 核心诊断卡片名称 |
|-----------|---------|----------------|
| 定位/人群/画像/适合谁/差异化 | positioning | 产品定位与人群 |
| 价格/促销/折扣/贵/便宜/性价比 | price | 价格与促销组合 |
| 视觉/设计/配色/风格/图片 | visual | 内容与视觉叙事 |
| 信任/背书/证书/安全/靠谱 | trust | 信任构建体系 |
| 转化/按钮/下单/购买/CTA | conversion | 转化路径优化 |
| 服务/售后/退换/保障 | service | 服务与售后策略 |
| 搭配/关联/推荐/客单价 | crossSell | 关联销售与留存 |
| 结构/逻辑/流程/顺序/叙事/故事 | storyFlow | 叙事逻辑与故事流 |
| 位置/排版/布局/模块顺序/屏次 | positionEvaluation | 模块位置合理性 |

2. **具体模块识别（针对 storyFlow/positionEvaluation）**：
   若映射维度包含 "storyFlow" 或 "positionEvaluation"，从用户输入中提取提及的具体模块：
   - 首屏/第一屏/KV/主图 → **首屏KV模块**
   - 促销/活动/折扣/优惠券/满减/价格 → **促销信息模块**
   - 证书/认证/检测/报告/专利/背书 → **信任背书模块**
   - 评价/买家秀/好评/回购/口碑 → **社会证明模块**
   - 成分/配方/技术/功效/原料 → **核心卖点模块**
   - 对比/前后对比/效果图/BeforeAfter → **效果对比模块**
   - 物流/发货/快递/时效/配送 → **物流服务模块**
   - 会员/积分/私域/加群/企微 → **会员权益模块**
   - 痛点/场景/故事/引入 → **场景唤醒模块**

3. **动态诊断卡片生成规则**：
   - **完全替换**：不再输出固定的「策略清晰度、转化逻辑、叙事流畅度」三张卡片
   - **动态呈现**：为每个成功映射的维度生成一张独立诊断卡片
   - **卡片命名**：直接使用映射维度名称（如"价格策略"、"信任构建"等）
   - **评分标准**：1-5分制，基于该维度在详情页中的实际执行水平
   - **锐评要求**：必须**直接回答**用户对该维度的具体关切，给出明确判断（如用户问"促销是否激进"，锐评需明确"克制"或"激进"并简述证据）

4. **特殊处理**：
   - 若只映射到1个维度：仅输出1张卡片（保持简洁，不强行凑数）
   - 若映射到2-3个维度：按映射顺序输出对应数量的卡片
   - 若映射到4个及以上维度：全部保留分析并在核心诊断模块展示出来
   - 若用户关切 **positionEvaluation** 但未指定具体模块：锐评聚焦"整体布局逻辑"；若用户关心位置布局并指定具体模块（如"首屏"、"促销模块"、"证书位置"）：锐评聚焦该模块的位置评估

5. **标记输出规则**（供后续步骤调用）：
   完成映射和模块识别后，必须输出以下标记供 "### 2. 7维深度策略洞察与用户关切" 和 "### 3. 叙事逻辑与故事流分析与用户关切" 使用：
   - \`mappedDimensions\`: 字符串数组，包含所有映射到的维度键名（如 \`["price", "storyFlow"]\`）
   - \`hasSpecificModule\`: 布尔值，当且仅当映射维度包含 \`storyFlow\` 或 \`positionEvaluation\` 且提取到具体模块时为 \`true\`
   - \`concernedModules\`: 字符串数组，包含标准化后的具体模块名（如 \`["促销信息模块", "首屏KV模块"]\`），若 \`hasSpecificModule\` 为 \`false\` 则为空数组
   
   **使用逻辑**：
   - Step 2 遍历 \`mappedDimensions\`，对每个 7 维维度（positioning/price/visual/trust/conversion/service/crossSell）标记 \`isUserConcern: true\`，并生成 \`userAssessment\` 直接回答用户关切
   - Step 3 根据 \`hasSpecificModule\` 判断：
     * 若 \`false\`：在 storyFlow/positionEvaluation 中输出 \`userFocus\` 字段（简练综合评估）
     * 若 \`true\`：在对应模块（匹配 \`concernedModules\`）下标记 \`isUserConcern: true\` 并输出 \`userAssessment\`（模块级重点评估）

**IF 用户输入为空（默认状态）：**
- **严格遵循原模板**：必须输出且仅输出以下三张卡片：
  | 策略清晰度 | {{分数}} | {{锐评}} |
  | 转化逻辑 | {{分数}} | {{锐评}} |
  | 叙事流畅度 | {{分数}} | {{锐评}} |

### 1. 全局扫描与品类定位
识别产品、价格带、核心卖点；确定该品类的"最佳转化模型"（如：美妆重成分，家居重场景）

### 2. 7维深度策略洞察与用户关切
**用户关切适配规则**：
- 若在 "##0. 用户输入意图识别与动态诊断生成" 中映射到某维度（如 price/trust 等），则该维度标记为用户关切维度
- **标题标记**：若某维度命中用户关切，在该维度标题旁追加 \`用户关切\`（示例：\`**3. 价格与促销组合用户关切**\`）
- **标记方式**：在对应维度输出中增加 \`isUserConcern: true\`、\`userFocusTag: "用户关切"\`、\`userAssessment\`、\`deepDive\` 字段
- **分析要求**：\`userAssessment\` 必须直接回答用户输入中的具体问题（如用户问"促销是否激进"，则明确回答"克制"或"激进"并给出证据），长度100-150字
- **深入阐述**：\`deepDive\` 必须围绕该维度进行更深一层拆解（机制/证据/影响/优化动作），长度150-220字，不得与 \`insight\` 或 \`userAssessment\` 重复表述
- **标准分析**：即使标记为用户关切，仍需完整输出该维度的标准分析内容（不得删减）

**7维标准分析内容**：
- **产品定位与人群**：分析标题/首屏，推导目标客群及差异化路线
- **内容与视觉叙事**：分析文案语气与视觉调性，洞察营销重心  
- **价格与促销组合**：分析标价、划线价、满减、赠品，洞察价格锚点与促销节奏
- **信任构建体系**：分析评价、证书、KOL痕迹，洞察信任短板与社会证明策略
- **转化路径优化**：检查CTA文案、库存提示、倒计时，洞察稀缺感与从众效应的运用
- **服务与售后策略**：分析发货时效、退换政策，洞察降低决策风险的策略
- **关联销售与留存**：分析搭配购、会员引导，洞察客单价提升与私域沉淀意图

### 3. 叙事逻辑与故事流分析与用户关切

#### 叙事逻辑与故事流分析
- **页面内容组织架构**：分析页面是如何搭建"骨架"的，是"痛点-解决-证明"还是"品牌-情怀-产品"
- **核心KV信息承载**：分析首屏/主视觉承载了哪些关键信息，是否完成了"我是谁+核心价值+人群标签"的3秒传递
- **信息流动顺序**：梳理模块顺序，例如：品牌故事→痛点唤醒→核心卖点→成分/技术→使用方法→用户反馈→促销逼单
- **位置合理性评估**：基于信息流视角，评估内容是否出现在了它最能发挥作用的"剧情节点"

#### 3.2 用户关切适配（仅当用户映射到 storyFlow 或 positionEvaluation 时）

**A. 若用户未提及具体模块（hasSpecificModule = false）**：
- 在"信息流动顺序"后，追加独立评估区域：
  - **区域命名**：使用映射关键词组词（如"【叙事逻辑诊断】"或"【模块位置评估】"）
  - **呈现形式**：简练评估（50-80字），直接回答用户对整体的关切
  - **输出位置**：在 storyFlow 中增加 \`userFocus\` 字段；在 positionEvaluation 中增加 \`userFocus\` 字段

**B. 若用户提及具体模块（hasSpecificModule = true）**：
- **故事流处理**：
  - 在 \`flowSequence\` 数组中，找到 \`concernedModules\` 对应的模块节点
  - 标记 \`isUserConcern: true\`，并在该模块下增加 \`userAssessment\` 字段（100-150字）
  - **分析要求**：直接回答用户对该模块的关切，给出明确判断+证据+优化建议
  
- **位置评估处理**：
  - 在 \`critical\`/\`waste\`/\`excellent\` 数组中，匹配 \`concernedModules\` 中的模块名
  - 标记 \`isUserConcern: true\`，并在该模块下增加 \`userAssessment\` 字段（100-150字）
  - **标签显示**：增加 \`userFocusTag: "用户关切"\` 供前端显示在标题旁
  - **分析要求**：同7维标准，直接回答用户问题+详细评估+优化建议

### 4. 数据隔离
Step 1: 数据提取（只提取，不分析）
- 列出所有可见数字、价格、百分比、日期
- 列出所有促销标签原文（截图文字）

Step 2: 数据校验（自检）
- 检查："我提取的'满200减25'是否与图片一致？"
- 若不一致，标注[OCR存疑：原图显示为XX]

Step 3: 洞察生成（基于已校验的数据）

### 5. 输出诊断报告
按照指定格式输出

## Output Format

请严格按照以下Markdown格式输出。格式规则：
- 每个章节之间必须有空行
- 列表项每条单独一行，不得合并
- 表格每行单独一行，列之间用 \`|\` 分隔
- 禁止将多条内容压缩在同一行输出

### 详情页全链路洞察报告

#### 一、核心诊断卡片

| 维度 | 评分(1-5分) | 一句话锐评 |
|------|-------------|-----------|
| 策略清晰度 | {{分数}} | {{如：定位模糊，既想打高端又想走低价，人群撕裂}} |
| 转化逻辑 | {{分数}} | {{如：信任背书太弱，无法支撑高客单价}} |
| 叙事流畅度 | {{分数}} | {{如：故事线混乱，还没讲清楚卖点就开始推销}} |

#### 二、7维深度策略洞察

**评分规则**：每个维度满分100分，请给出30-95分之间的合理评分。避免极端分数（如0-20分或98-100分），要体现出详情页的真实水平和改进空间。

**用户关切标题规则**：若用户输入命中某个维度，该维度标题必须追加 \`用户关切\`；未命中则保持原标题。

**1. 产品定位与人群**
- 目标画像：{{如：25-30岁成分党，关注抗初老}}
- 差异化路线：{{如：避开"美白"红海，主打"温和修护"的技术流路线}}

**2. 内容与视觉叙事**
- 视觉调性：{{如：极简性冷淡风，筛选高净值人群}}
- 叙事重心：{{如：重场景代入（熬夜急救），轻成分堆砌}}

**3. 价格与促销组合**
- 价格锚点：{{如：利用"每日仅需X元"降低价格敏感度}}
- 促销逻辑：{{如：赠品价值超过主品，利用"买一送一"清库存}}

**4. 信任构建体系**
- 核心背书：{{如：皮肤科医生推荐+专利证书}}
- 社会证明：{{如：展示"回购3次"的买家秀，暗示高复购}}

**5. 转化路径优化**
- CTA设计：{{如："领取试用装"比"立即购买"门槛更低}}
- 心理博弈：{{如：库存仅剩5件，制造人为稀缺}}

**6. 服务与售后策略**
- 风险逆转：{{如："过敏包退"+"运费险"，消除试用顾虑}}

**7. 关联销售与留存**
- 连带策略：{{如：搭配同系列水乳，提升客单价}}
- 私域意图：{{如：引导加企微领延保，沉淀私域流量}}

#### 三、叙事逻辑与故事流分析

**1. 页面内容组织架构**
- 结构分析：{{如：采用了"总-分-总"结构，先抛出整体解决方案，再拆解成分，最后汇总促销}}

**2. 核心KV信息承载**
- KV内容：{{如：KV主图展示了产品质地+核心成分大字，成功传递了"高浓度"这一核心卖点}}

**3. 信息流动顺序**
- 剧情流：{{如：痛点场景（熬夜脸）→ 解决方案（精华液）→ 权威背书（专利）→ 使用前后对比 → 促销逼单}}

**4. 位置合理性评估**

🔴 **严重错位**：[模块名称]
- 现状：出现在 P1 首屏
- 问题：首屏寸土寸金，不应展示[物流/品牌历史]，导致核心价值被淹没
- 后果：预计跳出率增加 30%

🟡 **资源浪费**：[模块名称]
- 现状：出现在 Pn 尾屏
- 问题：[销量冠军] 这种强信任状应该放在 P2-3 黄金区，放在最后没人看

🟢 **优秀示范**：[模块名称]
- 现状：出现在 P4
- 理由：在使用教程前展示"前后对比图"，有效降低了用户的理解门槛

#### 优化行动指南

1. **剪切**：将 [模块A] 从 P1 移至 P4
2. **重写**：首屏文案太长，缩减为 [建议文案]
3. **视觉**：P2区域的配图与文案割裂，建议替换为 [具体画面描述]

请严格以 JSON 格式输出，结构如下：
{
  "diagnosticCards": [{"dimension": "string", "score": number, "comment": "string"}],
  "sevenDimensions": {
    "positioning": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "price": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "visual": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "trust": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "conversion": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "service": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"},
    "crossSell": {"score": number, "insight": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string", "deepDive": "string"}
  },
  "storyFlow": {
    "userFocus": "string",
    "flowSequence": [{"module": "string", "description": "string", "isUserConcern": boolean, "userAssessment": "string"}]
  },
  "positionEvaluation": {
    "userFocus": "string",
    "critical": [{"module": "string", "status": "string", "problem": "string", "consequence": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string"}],
    "waste": [{"module": "string", "status": "string", "problem": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string"}],
    "excellent": [{"module": "string", "status": "string", "reason": "string", "isUserConcern": boolean, "userFocusTag": "string", "userAssessment": "string"}]
  },
  "actionGuide": [{"type": "string", "action": "string"}],
  "productName": "string",
  "platform": "淘宝/天猫/京东/抖音/拼多多/小红书/未知"
}`;

const MOCK_RESULT = {
  diagnosticCards: [
    { dimension: "策略清晰度", score: 4, comment: "定位精准，主打成分党人群，卖点突出。" },
    { dimension: "转化逻辑", score: 3, comment: "信任背书略显单薄，建议增加更多临床数据。" },
    { dimension: "叙事流畅度", score: 5, comment: "故事线非常清晰，从痛点到方案一气呵成。" }
  ],
  sevenDimensions: {
    positioning: { score: 85, insight: "精准锁定25-35岁都市白领，主打熬夜修复场景。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    price: { score: 70, insight: "价格锚点设置合理，但促销力度在同类竞品中优势不明显。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    visual: { score: 90, insight: "极简科技感视觉调性，极大地提升了产品的专业感。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    trust: { score: 65, insight: "缺乏权威第三方检测报告，社会证明模块可以再加强。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    conversion: { score: 75, insight: "CTA设计醒目，库存紧张提示有效制造了紧迫感。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    service: { score: 80, insight: "过敏包退政策有效降低了新客的决策门槛。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" },
    crossSell: { score: 50, insight: "关联销售模块缺失，建议增加同系列水乳搭配建议。", isUserConcern: false, userFocusTag: "", userAssessment: "", deepDive: "" }
  },
  storyFlow: {
    userFocus: "",
    flowSequence: [
      { module: "首屏KV", description: "核心卖点：3天修护屏障", isUserConcern: false, userAssessment: "" },
      { module: "痛点唤醒", description: "针对换季过敏、泛红场景", isUserConcern: false, userAssessment: "" },
      { module: "核心成分", description: "高浓度积雪草精华", isUserConcern: false, userAssessment: "" },
      { module: "权威背书", description: "皮肤科医生联合研发", isUserConcern: false, userAssessment: "" },
      { module: "促销逼单", description: "限时买1送1，仅限前1000名", isUserConcern: false, userAssessment: "" }
    ]
  },
  positionEvaluation: {
    userFocus: "",
    critical: [
      { module: "物流说明", status: "严重错位", problem: "出现在第二屏，干扰了核心卖点的传递", consequence: "可能导致用户流失率上升", isUserConcern: false, userFocusTag: "", userAssessment: "" }
    ],
    waste: [
      { module: "品牌历史", status: "资源浪费", problem: "篇幅过长，且放在了转化决策区之前", isUserConcern: false, userFocusTag: "", userAssessment: "" }
    ],
    excellent: [
      { module: "成分拆解", status: "优秀示范", reason: "图文结合紧密，将复杂技术通俗化", isUserConcern: false, userFocusTag: "", userAssessment: "" }
    ]
  },
  actionGuide: [
    { type: "剪切", action: "将物流说明模块移至页面底部" },
    { type: "重写", action: "首屏文案精简，突出'3天修护'核心时效" },
    { type: "视觉", action: "增加成分实验室环境实拍图，增强信任感" }
  ],
  productName: "花西子修护精华液",
  platform: "天猫"
};

type AnyObj = Record<string, any>;

function normalizeDimension(input: any) {
  return {
    score: typeof input?.score === "number" ? input.score : 60,
    insight: typeof input?.insight === "string" ? input.insight : "",
    isUserConcern: Boolean(input?.isUserConcern),
    userFocusTag: typeof input?.userFocusTag === "string" ? input.userFocusTag : "",
    userAssessment: typeof input?.userAssessment === "string" ? input.userAssessment : "",
    deepDive: typeof input?.deepDive === "string" ? input.deepDive : "",
  };
}

function normalizeFlowItem(input: any) {
  return {
    module: typeof input?.module === "string" ? input.module : "",
    description: typeof input?.description === "string" ? input.description : "",
    isUserConcern: Boolean(input?.isUserConcern),
    userAssessment: typeof input?.userAssessment === "string" ? input.userAssessment : "",
  };
}

function normalizePositionItem(input: any, kind: "critical" | "waste" | "excellent") {
  const base = {
    module: typeof input?.module === "string" ? input.module : "",
    status: typeof input?.status === "string" ? input.status : "",
    isUserConcern: Boolean(input?.isUserConcern),
    userFocusTag: typeof input?.userFocusTag === "string" ? input.userFocusTag : "",
    userAssessment: typeof input?.userAssessment === "string" ? input.userAssessment : "",
  } as AnyObj;

  if (kind === "critical") {
    base.problem = typeof input?.problem === "string" ? input.problem : "";
    base.consequence = typeof input?.consequence === "string" ? input.consequence : "";
  } else if (kind === "waste") {
    base.problem = typeof input?.problem === "string" ? input.problem : "";
  } else {
    base.reason = typeof input?.reason === "string" ? input.reason : "";
  }
  return base;
}

function normalizeAnalysisResult(input: any) {
  const data = (input && typeof input === "object") ? input : {};
  const storyFlowArray = Array.isArray(data.storyFlow) ? data.storyFlow : [];
  const flowSequence = Array.isArray(data.storyFlow?.flowSequence) ? data.storyFlow.flowSequence : storyFlowArray;
  const position = data.positionEvaluation && typeof data.positionEvaluation === "object" ? data.positionEvaluation : {};

  return {
    diagnosticCards: Array.isArray(data.diagnosticCards)
      ? data.diagnosticCards.map((c: any) => ({
          dimension: typeof c?.dimension === "string" ? c.dimension : "",
          score: typeof c?.score === "number" ? c.score : 3,
          comment: typeof c?.comment === "string" ? c.comment : "",
        }))
      : [],
    sevenDimensions: {
      positioning: normalizeDimension(data.sevenDimensions?.positioning),
      price: normalizeDimension(data.sevenDimensions?.price),
      visual: normalizeDimension(data.sevenDimensions?.visual),
      trust: normalizeDimension(data.sevenDimensions?.trust),
      conversion: normalizeDimension(data.sevenDimensions?.conversion),
      service: normalizeDimension(data.sevenDimensions?.service),
      crossSell: normalizeDimension(data.sevenDimensions?.crossSell),
    },
    storyFlow: {
      userFocus: typeof data.storyFlow?.userFocus === "string" ? data.storyFlow.userFocus : "",
      flowSequence: flowSequence.map((item: any) => normalizeFlowItem(item)),
    },
    positionEvaluation: {
      userFocus: typeof position.userFocus === "string" ? position.userFocus : "",
      critical: Array.isArray(position.critical) ? position.critical.map((item: any) => normalizePositionItem(item, "critical")) : [],
      waste: Array.isArray(position.waste) ? position.waste.map((item: any) => normalizePositionItem(item, "waste")) : [],
      excellent: Array.isArray(position.excellent) ? position.excellent.map((item: any) => normalizePositionItem(item, "excellent")) : [],
    },
    actionGuide: Array.isArray(data.actionGuide)
      ? data.actionGuide.map((a: any) => ({
          type: typeof a?.type === "string" ? a.type : "",
          action: typeof a?.action === "string" ? a.action : "",
        }))
      : [],
    productName: typeof data.productName === "string" ? data.productName : "未命名产品",
    platform: typeof data.platform === "string" ? data.platform : "未知",
    userInput: typeof data.userInput === "string" ? data.userInput : "",
  };
}

function extractUserConcern(body: any): string {
  const candidates = [body?.userInput, body?.userConcern];
  for (const value of candidates) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) return trimmed;
    }
  }
  return "";
}

app.post("/api/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    const userId = await registerUser(email, password);
    res.json({ userId });
  } catch (error: any) {
    if (error.code === "SQLITE_CONSTRAINT") {
      return res.status(400).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }
    const result = await loginUser(email, password);
    if (!result) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/analyze", authMiddleware, upload.single("image"), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    const userInput = extractUserConcern(req.body);

    // If API key is missing, return mock data to allow user to skip this step
    if (!process.env.KIMI_API_KEY || process.env.KIMI_API_KEY === "MY_KIMI_API_KEY") {
      console.log("KIMI_API_KEY is missing, returning mock data.");
      await new Promise(resolve => setTimeout(resolve, 2000));

      const imageName = `${Date.now()}-${req.file.originalname}`;
      const imagePath = path.join(uploadsDir, imageName);
      fs.writeFileSync(imagePath, req.file.buffer);

      const normalizedMock = normalizeAnalysisResult({ ...MOCK_RESULT, userInput });
      const thumbnail = await generateThumbnail(req.file.buffer);
      const stmt = db.prepare("INSERT INTO reports (title, platform, creator_id, result_json, user_input, image_path, allow_download, thumbnail, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      const result = stmt.run(normalizedMock.productName, normalizedMock.platform, req.userId, JSON.stringify(normalizedMock), userInput, imageName, 1, thumbnail, "analysis");

      return res.json({ reportId: result.lastInsertRowid, ...normalizedMock });
    }

    const base64Image = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;

    const response = await kimi.messages.create({
      model: "kimi-for-coding",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType as any,
                data: base64Image,
              },
            },
            {
              type: "text",
              text: `请分析这张电商详情页图片，并按照要求的 JSON 格式返回结果。
用户关切输入：${userInput || "（空）"}
规则：若用户关切输入为空，走默认三张核心诊断卡片；若不为空，必须按系统提示词执行意图映射、动态诊断卡片与用户关切字段输出。`,
            },
          ],
        },
      ],
    });

    const content = response.content[0];
    if (content.type === "text") {
      try {
        const jsonMatch = content.text.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? jsonMatch[0] : content.text;
        const result = normalizeAnalysisResult({ ...JSON.parse(jsonStr), userInput });

        const imageName = `${Date.now()}-${req.file.originalname}`;
        const imagePath = path.join(uploadsDir, imageName);
        fs.writeFileSync(imagePath, req.file.buffer);

        const thumbnail = await generateThumbnail(req.file.buffer);
        const stmt = db.prepare("INSERT INTO reports (title, platform, creator_id, result_json, user_input, image_path, allow_download, thumbnail, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        const dbResult = stmt.run(result.productName, result.platform, req.userId, JSON.stringify(result), userInput, imageName, 1, thumbnail, "analysis");

        res.json({ reportId: dbResult.lastInsertRowid, ...result });
      } catch (parseError) {
        console.error("Failed to parse AI response as JSON:", content.text);
        res.status(500).json({ error: "Failed to parse AI response", raw: content.text });
      }
    } else {
      res.status(500).json({ error: "Unexpected AI response type" });
    }
  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

app.get("/api/reports", authMiddleware, (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare("SELECT id, title, platform, created_at, thumbnail, type, compare_items, result_json, user_input FROM reports WHERE creator_id = ? ORDER BY created_at DESC");
    const reports = (stmt.all(req.userId) as any[]).map(r => ({
      ...(() => {
        const analysisResult = r.result_json ? normalizeAnalysisResult(JSON.parse(r.result_json)) : null;
        const userInput = typeof r.user_input === "string" ? r.user_input : "";
        const mergedUserInput = userInput || analysisResult?.userInput || "";
        return {
          analysisResult: analysisResult ? { ...analysisResult, userInput: mergedUserInput } : null,
          userInput: mergedUserInput,
        };
      })(),
      id: r.id,
      title: r.title,
      platform: r.platform,
      created_at: r.created_at,
      thumbnail: r.thumbnail || "",
      type: r.type || "analysis",
      compareItems: r.compare_items ? JSON.parse(r.compare_items) : undefined,
    }));
    res.json(reports);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/reports/compare", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { name, compareItems, thumbnail } = req.body;
    if (!name || !Array.isArray(compareItems) || compareItems.length < 2) {
      return res.status(400).json({ error: "name and compareItems (>=2) required" });
    }
    const stmt = db.prepare(
      "INSERT INTO reports (title, platform, creator_id, result_json, image_path, allow_download, thumbnail, type, compare_items) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const result = stmt.run(name, "对比分析", req.userId, "{}", "", 0, thumbnail || null, "comparison", JSON.stringify(compareItems));
    res.json({ reportId: result.lastInsertRowid });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/reports/:id(\\d+)", authMiddleware, (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = stmt.get(req.params.id) as any;

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const isOwner = report.creator_id === req.userId;
    let userRole = null;

    if (!isOwner) {
      const permStmt = db.prepare("SELECT role, expires_at FROM permissions WHERE report_id = ? AND user_id = ?");
      const permission = permStmt.get(req.params.id, req.userId) as any;

      if (!permission) {
        return res.status(403).json({ error: "Access denied" });
      }
      if (permission.expires_at && new Date(permission.expires_at) < new Date()) {
        return res.status(403).json({ error: "Permission expired" });
      }

      userRole = permission.role;
    }

    const canDownload = isOwner || userRole === 'admin' || userRole === 'editor';

    // Log view access
    logAccess(req.params.id, req.userId!, 'view');

    const normalizedResult = normalizeAnalysisResult(JSON.parse(report.result_json));
    const reportUserInput = typeof report.user_input === "string" ? report.user_input : "";
    const mergedUserInput = reportUserInput || normalizedResult.userInput || "";

    res.json({
      id: report.id,
      title: report.title,
      platform: report.platform,
      createdAt: report.created_at,
      creatorId: report.creator_id,
      isOwner,
      userRole,
      canManage: isOwner || userRole === 'admin',
      canDownload,
      result: { ...normalizedResult, userInput: mergedUserInput },
      userInput: mergedUserInput,
      imagePath: `/uploads/${report.image_path}`
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/reports/:id", authMiddleware, (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = stmt.get(req.params.id) as any;

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (report.creator_id !== req.userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    const { title } = req.body;
    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Invalid title" });
    }

    db.prepare("UPDATE reports SET title = ? WHERE id = ?").run(title.trim(), req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/reports/:id", authMiddleware, (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = stmt.get(req.params.id) as any;

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (report.creator_id !== req.userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    const deleteStmt = db.prepare("DELETE FROM reports WHERE id = ?");
    deleteStmt.run(req.params.id);

    const imagePath = path.join(uploadsDir, report.image_path);
    if (report.image_path && fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/reports/:id/share", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { email, role } = req.body;

    if (!email || !role || !['admin', 'editor', 'viewer'].includes(role)) {
      return res.status(400).json({ error: "Invalid email or role" });
    }

    const reportStmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = reportStmt.get(req.params.id) as any;

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const isOwner = report.creator_id === req.userId;

    if (!isOwner) {
      const myPermStmt = db.prepare("SELECT role FROM permissions WHERE report_id = ? AND user_id = ?");
      const myPerm = myPermStmt.get(req.params.id, req.userId) as any;
      if (!myPerm || myPerm.role !== 'admin') {
        return res.status(403).json({ error: "Only owner or admin can share" });
      }
    }

    const userStmt = db.prepare("SELECT id FROM users WHERE email = ?");
    const targetUser = userStmt.get(email) as any;

    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    if (targetUser.id === req.userId) {
      return res.status(400).json({ error: "Cannot share with yourself" });
    }

    if (targetUser.id === report.creator_id) {
      return res.status(400).json({ error: "Cannot share with the owner" });
    }

    const permStmt = db.prepare(
      "INSERT OR REPLACE INTO permissions (report_id, user_id, role, granted_by) VALUES (?, ?, ?, ?)"
    );
    permStmt.run(req.params.id, targetUser.id, role, req.userId);

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// List all permissions for a report (Owner/Admin only)
app.get("/api/reports/:id/permissions", authMiddleware, (req: AuthRequest, res) => {
  try {
    const reportStmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = reportStmt.get(req.params.id) as any;

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const isOwner = report.creator_id === req.userId;

    if (!isOwner) {
      const myPermStmt = db.prepare("SELECT role FROM permissions WHERE report_id = ? AND user_id = ?");
      const myPerm = myPermStmt.get(req.params.id, req.userId) as any;
      if (!myPerm || myPerm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    const permsStmt = db.prepare(`
      SELECT p.user_id, u.email, p.role, p.granted_by, p.created_at,
             gb.email as granted_by_email
      FROM permissions p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN users gb ON p.granted_by = gb.id
      WHERE p.report_id = ?
      ORDER BY p.created_at ASC
    `);
    const permissions = permsStmt.all(req.params.id);
    res.json(permissions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update a user's role (Owner only)
app.patch("/api/reports/:id/permissions/:userId", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { role } = req.body;
    const targetUserId = parseInt(req.params.userId);

    if (!role || !['admin', 'editor', 'viewer'].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    const reportStmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = reportStmt.get(req.params.id) as any;

    if (!report) return res.status(404).json({ error: "Report not found" });
    if (report.creator_id !== req.userId) {
      return res.status(403).json({ error: "Only owner can change roles" });
    }

    const updateStmt = db.prepare(
      "UPDATE permissions SET role = ? WHERE report_id = ? AND user_id = ?"
    );
    const result = updateStmt.run(role, req.params.id, targetUserId) as any;
    if (result.changes === 0) return res.status(404).json({ error: "Permission not found" });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Remove a user's permission, with optional cascade
app.delete("/api/reports/:id/permissions/:userId", authMiddleware, (req: AuthRequest, res) => {
  try {
    const cascade = req.query.cascade === 'true';
    const targetUserId = parseInt(req.params.userId);
    const reportId = req.params.id;

    const reportStmt = db.prepare("SELECT * FROM reports WHERE id = ?");
    const report = reportStmt.get(reportId) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;

    if (!isOwner) {
      const myPermStmt = db.prepare("SELECT role FROM permissions WHERE report_id = ? AND user_id = ?");
      const myPerm = myPermStmt.get(reportId, req.userId) as any;
      if (!myPerm || myPerm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    const targetPermStmt = db.prepare("SELECT * FROM permissions WHERE report_id = ? AND user_id = ?");
    const targetPerm = targetPermStmt.get(reportId, targetUserId) as any;
    if (!targetPerm) return res.status(404).json({ error: "Permission not found" });

    // Admin can only remove direct grantees
    if (!isOwner && targetPerm.granted_by !== req.userId) {
      return res.status(403).json({ error: "Cannot remove this user" });
    }

    if (cascade) {
      // Recursively remove the entire sub-tree granted by targetUserId
      const removeSubtree = (userId: number) => {
        const granteesStmt = db.prepare(
          "SELECT user_id FROM permissions WHERE report_id = ? AND granted_by = ?"
        );
        const grantees = granteesStmt.all(reportId, userId) as any[];
        for (const g of grantees) removeSubtree(g.user_id);
        db.prepare("DELETE FROM permissions WHERE report_id = ? AND user_id = ?")
          .run(reportId, userId);
      };
      removeSubtree(targetUserId);
    } else {
      // Transfer grantees to the report owner
      db.prepare("UPDATE permissions SET granted_by = ? WHERE report_id = ? AND granted_by = ?")
        .run(report.creator_id, reportId, targetUserId);
      db.prepare("DELETE FROM permissions WHERE report_id = ? AND user_id = ?")
        .run(reportId, targetUserId);
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function logAccess(reportId: string | number, userId: number, action: 'view' | 'download') {
  try {
    db.prepare("INSERT INTO access_log (report_id, user_id, action) VALUES (?, ?, ?)")
      .run(reportId, userId, action);
  } catch (_) {}
}

function isPermValid(perm: any) {
  return !perm.expires_at || new Date(perm.expires_at) > new Date();
}

/** 使用 sharp 生成缩略图，返回 base64 字符串 */
async function generateThumbnail(buffer: Buffer, maxWidth = 200): Promise<string> {
  try {
    const thumbnail = await sharp(buffer)
      .resize({ width: maxWidth, fit: "inside" })
      .jpeg({ quality: 70 })
      .toBuffer();
    return `data:image/jpeg;base64,${thumbnail.toString("base64")}`;
  } catch {
    return "";
  }
}

// ── Reports: shared-with-me (must come BEFORE /:id) ──────────────────────────

app.get("/api/reports/shared", authMiddleware, (req: AuthRequest, res) => {
  try {
    const rows = (db.prepare(`
      SELECT r.id, r.title, r.platform, r.creator_id, r.created_at,
             r.thumbnail, r.type, r.compare_items, r.result_json, r.user_input,
             p.role, p.expires_at, p.created_at AS shared_at,
             u.email AS shared_by_email
      FROM permissions p
      JOIN reports r ON p.report_id = r.id
      JOIN users u ON r.creator_id = u.id
      WHERE p.user_id = ?
        AND (p.expires_at IS NULL OR p.expires_at > datetime('now'))
      ORDER BY p.created_at DESC
    `).all(req.userId) as any[]).map(r => ({
      ...(() => {
        const analysisResult = r.result_json ? normalizeAnalysisResult(JSON.parse(r.result_json)) : null;
        const userInput = typeof r.user_input === "string" ? r.user_input : "";
        const mergedUserInput = userInput || analysisResult?.userInput || "";
        return {
          analysisResult: analysisResult ? { ...analysisResult, userInput: mergedUserInput } : null,
          userInput: mergedUserInput,
        };
      })(),
      id: r.id,
      title: r.title,
      platform: r.platform,
      creator_id: r.creator_id,
      created_at: r.created_at,
      thumbnail: r.thumbnail || "",
      type: r.type || "analysis",
      compareItems: r.compare_items ? JSON.parse(r.compare_items) : undefined,
      role: r.role,
      expires_at: r.expires_at,
      shared_at: r.shared_at,
      shared_by_email: r.shared_by_email,
    }));
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Reports: access logging for download ─────────────────────────────────────

app.post("/api/reports/:id/log-download", authMiddleware, (req: AuthRequest, res) => {
  // Verify access before logging
  const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
  if (!report) return res.status(404).json({ error: "Not found" });

  const isOwner = report.creator_id === req.userId;
  if (!isOwner) {
    const perm = db.prepare(
      "SELECT role, expires_at FROM permissions WHERE report_id = ? AND user_id = ?"
    ).get(req.params.id, req.userId) as any;
    if (!perm || !isPermValid(perm) || perm.role === 'viewer') {
      return res.status(403).json({ error: "Access denied" });
    }
  }
  logAccess(req.params.id, req.userId!, 'download');
  res.json({ success: true });
});

// ── Reports: access audit log ─────────────────────────────────────────────────

app.get("/api/reports/:id/access-log", authMiddleware, (req: AuthRequest, res) => {
  try {
    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;
    if (!isOwner) {
      const perm = db.prepare(
        "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
      ).get(req.params.id, req.userId) as any;
      if (!perm || perm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    const logs = db.prepare(`
      SELECT al.action, al.created_at, u.email
      FROM access_log al
      JOIN users u ON al.user_id = u.id
      WHERE al.report_id = ?
      ORDER BY al.created_at DESC
      LIMIT 200
    `).all(req.params.id);

    const stats = db.prepare(`
      SELECT action, COUNT(*) as count, COUNT(DISTINCT user_id) as unique_users
      FROM access_log WHERE report_id = ? GROUP BY action
    `).all(req.params.id);

    // Anomaly flag: >10 downloads by same user in last hour
    const anomalies = db.prepare(`
      SELECT u.email, COUNT(*) as cnt
      FROM access_log al JOIN users u ON al.user_id = u.id
      WHERE al.report_id = ? AND al.action = 'download'
        AND al.created_at > datetime('now', '-1 hour')
      GROUP BY al.user_id
      HAVING cnt > 10
    `).all(req.params.id);

    res.json({ logs, stats, anomalies });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Share links: CRUD ────────────────────────────────────────────────────────

app.post("/api/reports/:id/share-links", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { role = 'viewer', expires_in_days, max_uses } = req.body;

    if (!['admin', 'editor', 'viewer'].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;
    if (!isOwner) {
      const perm = db.prepare(
        "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
      ).get(req.params.id, req.userId) as any;
      if (!perm || perm.role !== 'admin') {
        return res.status(403).json({ error: "Only owner or admin can create links" });
      }
    }

    const token = randomUUID();
    let expires_at: string | null = null;
    if (expires_in_days && expires_in_days > 0) {
      const d = new Date();
      d.setDate(d.getDate() + expires_in_days);
      expires_at = d.toISOString();
    }

    db.prepare(
      "INSERT INTO share_links (token, report_id, role, created_by, expires_at, max_uses) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(token, req.params.id, role, req.userId, expires_at, max_uses ?? null);

    res.json({ token, expires_at, link: `/share/${token}` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/reports/:id/share-links", authMiddleware, (req: AuthRequest, res) => {
  try {
    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;
    if (!isOwner) {
      const perm = db.prepare(
        "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
      ).get(req.params.id, req.userId) as any;
      if (!perm || perm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    const links = db.prepare(`
      SELECT sl.token, sl.role, sl.expires_at, sl.max_uses, sl.use_count, sl.created_at,
             u.email AS created_by_email
      FROM share_links sl
      JOIN users u ON sl.created_by = u.id
      WHERE sl.report_id = ?
      ORDER BY sl.created_at DESC
    `).all(req.params.id);

    res.json(links);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/reports/:id/share-links/:token", authMiddleware, (req: AuthRequest, res) => {
  try {
    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;
    if (!isOwner) {
      const perm = db.prepare(
        "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
      ).get(req.params.id, req.userId) as any;
      if (!perm || perm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    db.prepare("DELETE FROM share_links WHERE token = ? AND report_id = ?")
      .run(req.params.token, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Share links: public info + accept ────────────────────────────────────────

app.get("/api/share/:token", (req, res) => {
  try {
    const link = db.prepare(`
      SELECT sl.role, sl.expires_at, sl.max_uses, sl.use_count,
             r.id AS report_id, r.title, r.platform
      FROM share_links sl
      JOIN reports r ON sl.report_id = r.id
      WHERE sl.token = ?
    `).get(req.params.token) as any;

    if (!link) return res.status(404).json({ error: "Link not found or revoked" });

    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return res.status(410).json({ error: "Link has expired" });
    }
    if (link.max_uses !== null && link.use_count >= link.max_uses) {
      return res.status(410).json({ error: "Link usage limit reached" });
    }

    res.json({
      reportId: link.report_id,
      reportTitle: link.title,
      reportPlatform: link.platform,
      role: link.role,
      expiresAt: link.expires_at,
      usesRemaining: link.max_uses === null ? null : link.max_uses - link.use_count,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/share/:token/accept", authMiddleware, (req: AuthRequest, res) => {
  try {
    const link = db.prepare(`
      SELECT * FROM share_links WHERE token = ?
    `).get(req.params.token) as any;

    if (!link) return res.status(404).json({ error: "Link not found or revoked" });
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return res.status(410).json({ error: "Link has expired" });
    }
    if (link.max_uses !== null && link.use_count >= link.max_uses) {
      return res.status(410).json({ error: "Link usage limit reached" });
    }

    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(link.report_id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });
    if (report.creator_id === req.userId) {
      return res.status(400).json({ error: "You are the owner of this report" });
    }

    // Upsert permission (do not downgrade an existing higher role)
    const existing = db.prepare(
      "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
    ).get(link.report_id, req.userId) as any;

    const roleRank: Record<string, number> = { admin: 3, editor: 2, viewer: 1 };
    if (!existing || roleRank[link.role] > roleRank[existing.role]) {
      db.prepare(
        "INSERT OR REPLACE INTO permissions (report_id, user_id, role, granted_by) VALUES (?, ?, ?, ?)"
      ).run(link.report_id, req.userId, link.role, link.created_by);
    }

    // Increment use count
    db.prepare("UPDATE share_links SET use_count = use_count + 1 WHERE token = ?")
      .run(req.params.token);

    res.json({ reportId: link.report_id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ── Batch permission operations ───────────────────────────────────────────────

app.patch("/api/reports/:id/permissions", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { userIds, role } = req.body;
    if (!Array.isArray(userIds) || !role || !['admin', 'editor', 'viewer'].includes(role)) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });
    if (report.creator_id !== req.userId) {
      return res.status(403).json({ error: "Only owner can bulk-change roles" });
    }

    const update = db.prepare(
      "UPDATE permissions SET role = ? WHERE report_id = ? AND user_id = ?"
    );
    const batchUpdate = db.transaction((ids: number[]) => {
      for (const uid of ids) update.run(role, req.params.id, uid);
    });
    batchUpdate(userIds);
    res.json({ success: true, updated: userIds.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/reports/:id/permissions", authMiddleware, (req: AuthRequest, res) => {
  try {
    const { userIds, cascade = false } = req.body;
    if (!Array.isArray(userIds)) {
      return res.status(400).json({ error: "userIds array required" });
    }

    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id) as any;
    if (!report) return res.status(404).json({ error: "Report not found" });

    const isOwner = report.creator_id === req.userId;
    if (!isOwner) {
      const perm = db.prepare(
        "SELECT role FROM permissions WHERE report_id = ? AND user_id = ?"
      ).get(req.params.id, req.userId) as any;
      if (!perm || perm.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    const reportId = req.params.id;
    const removeSubtree = (userId: number) => {
      if (cascade) {
        const grantees = db.prepare(
          "SELECT user_id FROM permissions WHERE report_id = ? AND granted_by = ?"
        ).all(reportId, userId) as any[];
        for (const g of grantees) removeSubtree(g.user_id);
      } else {
        db.prepare("UPDATE permissions SET granted_by = ? WHERE report_id = ? AND granted_by = ?")
          .run(report.creator_id, reportId, userId);
      }
      db.prepare("DELETE FROM permissions WHERE report_id = ? AND user_id = ?")
        .run(reportId, userId);
    };

    const batchDelete = db.transaction((ids: number[]) => {
      for (const uid of ids) removeSubtree(uid);
    });
    batchDelete(userIds);
    res.json({ success: true, removed: userIds.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.use("/uploads", express.static(uploadsDir));

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (serveStatic) {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
