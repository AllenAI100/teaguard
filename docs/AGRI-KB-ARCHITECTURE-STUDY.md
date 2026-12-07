# 茶园卫士（TeaGuard）后端知识库架构选型与高可靠演进研究报告

> **文档定位**：面向「茶园卫士（TeaGuard）」从单产区植保原型演进至覆盖 **虫害治理、茶叶防害、农药合规、茶叶生产** 四大知识域的生产级架构决策蓝图。  
> **核心准则**：**谨慎回答（拿不准就追问或转人工）、内容安全可靠（零违禁药、零超安全间隔期、零危险混配）**、按规模阈值渐进演进、拒绝盲目引入重型外部框架。  
> **法规与基线核验日期**：2026 年 12 月（对标现行有效的 `GB 2763-2026`、农业农村部公告第 736 号及中国农药信息网 ICAMA 登记规范）。

---

## 一、 执行摘要与核心架构判断

### 1.1 核心结论先行

1. **为什么单一向量切片 RAG（Vanilla Chunk RAG）在农业生产场景必然翻车？**  
   在涉茶农事服务中，「推荐错一种禁用农药」「漏算采茶安全间隔期（PHI）」或「将剂量放大十倍」属于**单次致命错误**（整批干茶农残抽检超标销毁、茶树烧芽绝收乃至触发法律追责）。向量检索本质是基于余弦相似度的概率召回——它会把「茶树禁用氰戊菊酯」与「果树可用氰戊菊酯（PHI 21 天）」映射到极近的语义空间，切块还会把跨页表格的表头与剂量行切散；同时，**虫害鉴别依赖因果与混淆拓扑，气象防害依赖连续数值状态机，农药合规遵循闭合世界布尔/数值硬约束，制茶工艺则依赖茶类分面下的参数区间检索**。用单一向量切片库承载四类异构知识，在数学与工程上均无法兑现 100% 安全承诺。
2. **为什么必须采用「神经符号分层分治架构（Neuro-Symbolic Hybrid KB）」？**  
   纵观全球与国内成熟农技系统（CABI `PlantwisePlus`、Digital Green `Farmer.Chat`、UIUC `CropWizard`、中国农大「神农大模型」、中茶所农残管控体系），行业已形成高度一致的架构铁律：**让确定性符号引擎管红线与算术，让结构化图谱管鉴别与因果，让混合检索管工艺长文，让大模型退居「受控槽位选择器与口语解释层」**。
3. **TeaGuard 最终技术栈选型结论**：  
   明确推荐 **「自研 TypeScript 薄引擎 + PostgreSQL 一体化多模底座（强关系合规表 + 轻量实体关系边表 + 中文分词全文检索 + `pgvector`）+ Git 版本化核心安全编译包双轨兜底」**。
   - **不引入** `RAGFlow` / `Dify` 承载在线核心处方链路（多容器运维重、画布 JSON 难做编译期类型安全与 CI 红线回归门禁；`RAGFlow` 仅在远期离线解析复杂 PDF 时按需借用）；
   - **不引入** `Neo4j` 等独立图数据库（茶树植保与工艺实体仅百至千级、查询固定 1~2 跳，PG 关联边表毫秒级解决，免除 JVM 运维与双写脑裂税）；
   - **不托管** 核心知识库给云厂商黑盒 RAG（如阿里云百炼知识库无法在同一 ACID 事务内对「茶园认证等级 + 采茶倒计时 PHI + 混配禁忌」做硬阻断，仅将其作为底层可替换的模型/Embedding/Rerank API 供应商）。
4. **最关键的一项安全机制升级**：  
   将农药处方生成从当前的「LLM 自由生成文本 + 事后黑名单字面拦截」升级为 **「封闭世界白名单 SQL 求解 + LLM 受控 ID 选择 + 数据库确定性槽位回填（Slot Hydration）」**——大模型只允许从后端算出的合法药剂白名单中勾选 `agent_id` 并撰写农艺实操说明，**药剂标准名、稀释倍数、15L 喷雾器配比、安全间隔期（PHI）与国标文号 100% 由后端代码从数据库直接回填**，从根源上消灭跨作物冷门药穿透与十倍剂量幻觉。

---

### 1.2 TeaGuard 现有家底盘点与规模化演进痛点

基于对仓库现有代码（[BACKEND-KB.md](./BACKEND-KB.md)、[ARCHITECTURE-PHASE1.md](./ARCHITECTURE-PHASE1.md)、[SCHEMA.md](../knowledge/SCHEMA.md)、[pesticides.json](../knowledge/registry/pesticides.json)、[sagWikiEngine.ts](../src/lib/sagWikiEngine.ts)）的走读，当前 Phase 1 架构具备极佳的工程起点，但在迈向四大知识域与多茶区时存在明确演进边界：

- **必须保留的三大优良基因**：
  1. **构建期编译与零外部依赖兜底**：[build-kb.mjs](../scripts/build-kb.mjs) 将 Git 管理的 **30 条药剂记录**（11 条禁限用 + 19 条合规制剂）、**6 条混配禁忌**与 **18 篇双向链接 Wiki** 编译为带 SHA-256 哈希版本号的 [kb-bundle.json](../src/data/generated/kb-bundle.json)，云库断连或无模型 Key 时仍可 100% 确定性安全响应。
  2. **前置三级安全门控**：[sagWikiEngine.ts](../src/lib/sagWikiEngine.ts) 对药害飘移、烂根死树、多药乱炖强制 `bypassLlm = true`（Gate A 弃答转人工），对违禁药/超 PHI/混配冲突执行确定性硬拦截（Gate B），对症状歧义或缺失采茶窗口执行先追问不开化药（Gate C）。
  3. **单一事实源派生的子句级审计**：`buildAuditTerms()` 直接从注册表派生禁用词与 PHI 词表，配合标点子句边界与转折词翻转检测（`isPositiveMention`）及 23 条黄金用例 + 14 条审计夹具，消除了早期的双份词表漂移。
- **向四大知识域与多产区扩展时的六大瓶颈**：
  1. **手写规则 $O(N)$ 膨胀**：`SLUG_CUE_KEYWORDS`（18 组线索词）、`detectMixingConflicts`（4 组硬编码 `if` 分支）及 2 组易混淆判断均写死在 TS 代码中，扩充至 300+ 词条与上百条混配规则时将退化为不可维护的正则面条代码。
  2. **农药表扁平化与静态黑名单局限**：单表未拆分「有效成分（Active Ingredient）」与「复配制剂（Formulation）」，无法拦截复配药导致的同成分每季累计超次；跨作物未登记农药多达上千种，靠 15 个静态词 `OFF_WHITELIST_AGENT_TERMS` 无法穷举。
  3. **缺少法定新规与茶叶专属农残维度**：尚未建模 `GB 2763-2026` 双层限量规则、多销售市场认证白名单（内销国标 / 绿色食品 / 有机 / 出口欧盟）以及中茶所「高水溶性茶汤浸出风险」与「乳油 EC 溶剂慎用」标签。
  4. **植保模板同构假设断裂**：现有 `WikiArticleRow` 强制四段植保结构（含用药避坑），无法自然承载**茶叶防害**（依赖气象极值与茶芽物候期触发）与**茶叶生产**（六大茶类初制工序温湿度参数与品质弊病纠偏，全程不涉农药）。
  5. **纯子串与单字重合检索失真**：`scoreWikiArticles` 仅靠子串包含，`matchedCloudChunks` 靠「单字重合 ≥ 5」，面对制茶工艺或口语化长尾症状（如“杀青叶子发暗有青草气”）召回率会断崖下跌。
  6. **事后字面审计对数值幻觉盲视**：`auditGeneratedAnswer` 只审药名正负面出现，若合规药剂允许使用但 LLM 幻觉把「15L 水兑 15ml」写成「150ml」或篡改 PHI 天数，现有字面审计无法拦截。

---

## 二、 国内外成熟农业案例与开源项目深度拆解

纵观全球与国内已规模化落地的农技知识平台，**没有任何一个严肃生产系统将病虫诊断、气象防害、农药合规与加工工艺混在同一个纯向量库中裸跑**。

### 2.1 国际标杆与开源农业 AI 系统拆解

1. **CABI `PlantwisePlus Knowledge Bank` / `BioProtection Portal` / `Crop Sprayer`（全球 30+ 国植保与合规物理隔离标杆）**
   - **架构精髓（四层分离）**：① **症状诊断层**（跨国共享的部位×症状×易混淆鉴别矩阵，覆盖茶树茶饼病 *Exobasidium vexans*、小绿叶蝉等）；② **PMDG 绿单/黄单分级层**（绿单预防与生防优先，黄单受控化防兜底）；③ **双层农药合规硬拦截层**——顶层硬编码封禁 WHO Ia/Ib 高毒及鹿特丹/斯德哥尔摩/蒙特利尔公约成分，底层在 [BioProtection Portal](https://bioprotectionportal.com)（及印度茶叶局 [Plant Protection Code](https://www.teaboard.gov.in) / [Tocklai TRA](https://www.tocklai.org)）中建立 `国家 × 登记作物(Tea) × 靶标 × 活性成分 × PHI × MRL` **强关系正名单数据库**，无茶树专属登记标签直接返回空集；④ **确定性算药工具**（[Crop Sprayer](https://plantwiseplustoolkit.org) 用纯数学公式计算亩用量与背负式喷雾器兑水量，零文本生成自由度）。
   - **踩坑教训**：早期静态 PDF 指南跟不上农药年中禁限令，导致过期文档成为违法推荐源；且若只屏蔽违禁药却不同步给出本地可采购的绿单/生物替代方案，农户会私自去农资店买禁药。
2. **Digital Green `Farmer.Chat` & `FarmStack`（印/肯/埃/尼四国百万农户开源多模态农技平台）**
   - **开源与论文实证**：[digitalgreenorg/DG_Open](https://github.com/digitalgreenorg/DG_Open)、[farmstack-open](https://github.com/digitalgreenorg/farmstack-open) 及 2026 年架构评测论文（[arXiv:2603.03294](https://arxiv.org/abs/2603.03294)）。
   - **从粗切片 RAG 到 `Golden Facts + Stitching Layer` 的跃迁**：团队早期直接对官方作物手册（PoP）PDF 做向量切片，结果跨页大表格表头丢失导致药剂与剂量张冠李戴。第二代架构将手册拆解为专家审定的**原子级农业事实（Golden Facts）**，配合「区域+作物」元数据硬路由、口语浓缩改写（`Shrink Query`），由独立的 **Stitching Layer（安全缝合层）** 将召回事实转为通俗农事话术，并用 `DG-Eval` 做原子级矛盾检测与高危症状转当地农技推广员（EA）工单闭环。
3. **UIUC `CropWizard` & `AgMMU`（文献溯源 RAG + 农艺确定性 Tool Calling）**
   - **开源与基准**：[AIFARMS/cropwizard-project](https://github.com/AIFARMS/cropwizard-project)、[Illinois-Chat](https://github.com/Center-for-AI-Innovation/Illinois-Chat) 及基于 *Ask Extension* **11 万+ 真实农户-专家问答**构建的 `AgMMU` 基准（[arXiv:2504.10568](https://arxiv.org/abs/2504.10568)）。
   - **核心启示**：底层用 `Supabase + pgvector` 索引 40 万份农技推广文献并强制行内原文角标引用，气象、土壤与氮肥计算全部交由确定性工具调用。`AgMMU` 实测证明：**单张农户随手拍叶片高度歧义，真实农技专家在开方前必然先追问品种、发病部位、近期施药史与天气**。
4. **Penn State / CGIAR `PlantVillage Nuru`（结构化多样本采样协议战胜单图盲猜）**
   - **田间实证**：东非田间盲测研究（[DOI: 10.3389/fpls.2020.590889](https://doi.org/10.3389/fpls.2020.590889)）显示，实验室白底叶片 99% 准确率的视觉模型在田间逆光与复合侵染下骤降；`Nuru` 单叶识别率为 **65%**，但**一旦在交互层强制引导农户采集植株上中下 6 片代表性叶片，综合准确率直接跃升至 74%–88%**。证明**前置问诊采样协议比单纯堆大模型参数更有效**。
5. **CGIAR `AgriLLM` / `AgriGPT (Tri-RAG)` / KissanAI `Dhenu2`（领域微调边界与三路混合检索）**
   - **核实出处**：[Llama-agrillm-3.3-70B](https://huggingface.co/AI71ai/Llama-agrillm-3.3-70B)、`AgriGPT`（[arXiv:2508.08632](https://arxiv.org/abs/2508.08632)）、[KissanAI/Dhenu2](https://huggingface.co/KissanAI)。
   - **核心教训**：`AgriLLM`（14.6 万专家问答 SFT）与轻量 `Dhenu2`（1B/3B/8B）能显著改善方言农事行话理解，但**参数微调记不住各国动态法规与精确化学剂量（极易发生数字串味）**；`AgriGPT` 的 **`Tri-RAG`（稠密向量 + 稀疏 BM25 锁死化学名/标准号 + 多跳知识图谱推理伴发链）** 为非结构化农艺检索提供了最佳范式。
6. **欧美三大气象物候植保 DSS：`IPM Decisions` / `Cornell NEWA` / `WSU DAS`**
   - **核实出处**：欧盟开源平台 [H2020-IPM-Decisions](https://github.com/H2020-IPM-Decisions)、康奈尔 [NEWA](https://newa.cornell.edu)、华盛顿州立 [WSU-DAS](https://decisionaid.systems)。
   - **核心范式**：从不让 LLM 读天气预报文本做算术，而是采用三层解耦：① 园区气象站实测 + 缺测时自动无缝回退（Fallback）国家级网格预报；② 确定性物候积温（Degree-Days）与霜冻/日灼物理阈值状态机；③ 输出结构化风险等级 JSON 主键，精准拉取审定防灾 SOP，并在山区微气候高差大时显式提示人工实地复核。

### 2.2 国内成熟农业大模型、茶业科研与数字化农技平台拆解

1. **中国农业大学「神农大模型」（1.0 → 3.0/4.0 智能体平台）**
   - 由中国农大信电学院团队研发（[中国农业大学](https://www.cau.edu.cn)），2.0 按育种（固芯）、种植植保（筑基）、养殖（强牧）、遥感气象（问穹）垂直分治，底层采用 **「多维农业知识图谱 + 向量 RAG」** 协同；3.0 转向动态稀疏轻量化并基于 **MCP 协议**将大模型与结构化关系数据库、物联网传感器和 36 个专业智能体解耦，印证了「图谱管逻辑边界、关系库管精确农资配比」的路线。
2. **中国农业科学院茶叶研究所（TRICAAS）农残风险管控与数字茶园体系**
   - 中茶所（[tri.caas.cn](https://tri.caas.cn)）陈宗懋院士团队创建的**「茶汤浸出率与有效风险量」管控体系**（2019 年度国家科技进步二等奖）揭示了茶叶区别于果蔬的根本行业特性：**鲜叶不洗直接加工、冲泡饮汤不食渣**。高水溶性农药（如乙酰甲胺磷、灭多威、水胺硫磷、吡虫啉、啶虫脒）茶汤浸出率极高，直接威胁饮用安全；强脂溶性农药则易在干茶国标/欧盟抽检中富集超标，且茶园必须推行以**水乳剂（EW）/悬浮剂（SC）替代含有机溶剂助剂的乳油（EC）**，优先使用窄波 LED 灯、数字化色板与专化微生物制剂（`EoNPV`、韦伯虫座孢菌、球孢白僵菌）。在加工端，「数字龙井」体系将「看青做青」转化为鲜叶含水率、摊放失水率、杀青锅温与揉捻加压的参数化工艺库。
3. **全国农技推广平台 / 江苏「农技耘」 / 惠农网 / 极飞与阿里云农业大脑**
   - **全国农技推广信息服务平台**（[natesc.org.cn](https://www.natesc.org.cn) / [njtg.nercita.org.cn](https://njtg.nercita.org.cn)）与**江苏「农技耘」**验证了「AI 初筛 + 属地县乡农技员网格派单 + 省级产业体系专家升级 + 审核问答沉淀入库」的闭环；**惠农网**（[cnhnb.com](https://www.cnhnb.com)）验证了「CV 识虫仅给疑似候选科普卡，涉及复杂药害或处方引导转专家随诊」的三级漏斗；**极飞科技**（[xa.com](https://www.xa.com)）与**阿里云农业大脑**则将风速、降雨、高温直接编码为作业处方层的硬阈值禁喷状态机。

### 2.3 国内外标杆系统架构共性对比总表

| 系统 / 平台 | 机构与开源/公开状态 | 底层知识表示架构 | 谨慎拒答与防幻觉核心机制 | 对 TeaGuard 的核心工程启示 |
| :--- | :--- | :--- | :--- | :--- |
| **CABI `PlantwisePlus` + `BioProtection` + `Crop Sprayer`** | CABI（全球 30+ 国落地，开放知识库与工具） | 跨国症状鉴别矩阵 + 分国别 PMDG 绿/黄单 + **国家登记强关系表** + 确定性算药器 | 国际公约黑名单一票否决 ∩ 茶树登记正名单 SQL 查询；未确诊禁开黄单化药 | **诊断 Wiki 与农药合规表必须物理分离**；禁药拦截时必须同步给出绿单/生防合规替代品 |
| **Digital Green `Farmer.Chat` + `FarmStack`** | Digital Green（开源：`digitalgreenorg`，`arXiv:2603.03294`） | 区域/作物元数据库 + **专家审核原子事实（Golden Facts）+ 安全缝合层** | 区域+作物画像硬路由；`DG-Eval` 原子级矛盾审计；疑难症状升级当地农技员 | 废除跨页 PDF 盲切块；将「权威事实召回/查询」与「面向农户的口语组织」彻底解耦 |
| **UIUC `CropWizard` + `AgMMU`** | UIUC AIFARMS（开源：`cropwizard-project`，`arXiv:2504.10568`） | `Supabase/pgvector`（40 万文献）+ 农艺/气象/空间确定性 Tool Calling | 强制行内角标直链官方出版物；数值计算交由专用函数而非 LLM | 单图单句提问切忌直接开药，必须设计前置槽位追问 Gate |
| **`PlantVillage Nuru` / `AgriGPT Tri-RAG`** | Penn State（`DOI:10.3389/fpls.2020.590889`）/ `arXiv:2508.08632` | 端侧 CV + **6 叶采样协议**；`Tri-RAG`：**稠密向量 + BM25 + 多跳因果图谱** | 采样不足拒绝独断；三路交叉检索锁死化学专名与「虫→煤病」多跳因果链 | 拍照问诊引导补齐「叶面+叶背+整丛」特征；用「全文分词 + 向量 + 轻量边表」替代纯向量检索 |
| **`IPM Decisions` / `NEWA` / `WSU DAS`** | 欧盟 H2020（开源）/ 康奈尔 / 华盛顿州立 | **气象 QC 与网格预报回退 + 物候/霜冻数值状态机** + 防灾指南映射 | 站点断流自动切网格预报；山区高差超限显式提示实地温度计复核 | 茶叶防害必须由「数值触发规则表 → 风险等级 → 防灾 SOP」驱动 |
| **神农大模型 / 中茶所体系 / 全国农技推广云** | 中国农大 / 中国农科院茶叶所 / 全国农技中心 | 图谱 + 向量 RAG + MCP 结构化库；茶汤浸出率风险模型；属地专家工单网 | 结构化农资配比工具查询；水溶性与 PHI 硬约束；带定位属地派单回流 | 农药模型融入 `GB 2763-2026`、水溶性浸出风险与乳油慎用标记；弃答工单附带地块/物候快照 |

---

## 三、 TeaGuard 四大知识域异质性与存储建模蓝图

### 3.1 四大知识域全维度异质性矩阵

「虫害治理、茶叶防害、农药合规、茶叶生产」表面同属涉茶问答，但底层数据结构、容错红线与时效特征截然不同：

| 维度 | 1. 虫害治理（识别与分级 IPM） | 2. 茶叶防害（气象灾害与生理逆境） | 3. 农药合规（ICAMA / GB 2763） | 4. 茶叶生产（栽培采摘与六大茶类初制） |
| :--- | :--- | :--- | :--- | :--- |
| **典型问题** | 叶尖焦黄是小绿叶蝉还是日灼？为什么治了茶煤病还复发？该挂板还是打药？ | 明晚倒春寒降到 -1℃ 怎么办？高温干旱焦叶能打杀菌剂吗？秋冬何时封园？ | 吡虫啉/灭多威茶树能打吗？离采茶 5 天能打联苯菊酯吗？白僵菌能混杀菌剂吗？ | 一芽一叶怎么采？绿茶杀青出红梗或青草气怎么调温？红茶发酵酸馊怎么纠偏？ |
| **知识形态** | **多模态症状 + 易混淆/伴发有向小图**（`黑刺粉虱 --诱发--> 茶煤病`） | **物候期 × 气象数值阈值状态机 + 灾前/灾中/灾后时序 SOP** | **闭合世界（Closed-World）多维强关系布尔/数值约束表** | **分面分类树（茶类×品种×季节）+ 连续工艺参数区间 + 品质缺陷归因经验** |
| **错误容错率** | **低容错**：生理病害误判为虫害会导致盲目喷药烧叶、贻误防治窗口 | **中低容错**：漏报霜冻前 24h 防护窗口可致明前名优春茶芽头冻死超 50% | **零容错（红线级）**：违禁或超 PHI 用药直接导致农残超标销毁与行政/刑事风险 | **中等容错**：不触犯食安法规，但跨茶类串味参数会毁掉单锅干茶风味与收益 |
| **时效与跳变** | **按年微调**：生物学特性稳定，区域抗药性与主推生防菌按年小幅迭代 | **小时级气象触发 + 规程稳定**：SOP 长期稳定，触发依赖未来 24–72h 预报 | **政策事件瞬时硬跳变**：新国标生效、禁令到期、PD 证撤销使旧文本瞬间违法 | **十年级高稳定性**：加工国标与多酚氧化酶生化机理长期稳定 |
| **地域/茶类耦合** | **强气候带耦合**：华南茶区世代重叠重；高山多雾茶区茶饼病高发 | **强微地形与品种耦合**：谷底聚霜比山腰低 3–4℃；乌牛早等特早生种极易受冻 | **国标全国刚性统一 + 渠道分流**：内销国标、绿色、有机与出口欧盟白名单不同 | **极强茶类排斥耦合**：绿茶高温杀青钝化酶，红茶严禁杀青促酶促氧化，绝不可混答 |
| **必填澄清槽位** | 受害部位（嫩梢/老叶）、叶背虫象/霉层、距下次采茶天数 | 茶芽当前物候期（休眠/鱼叶/一芽一叶）、园地坡位、未来 48h 极值温湿度 | **距下次采摘天数（PHI 锁）**、药剂成分与剂型、本季已用次数、目标销售标准 | **目标茶类（绿/红/乌龙/白/黄/黑）**、鲜叶品种/雨水叶状态、当前工序与设备 |
| **最佳存储引擎** | **结构化 Wiki + 轻量实体关系边表（`kb_entity_relations`）** | **气象防害数值触发规则表（`agro_hazard_triggers`）+ 防灾 Playbook** | **PostgreSQL 强关系约束 6 表 + 编译期 SHA-256 静态安全快照包** | **结构化工序与缺陷表（`tea_process_specs`）+ 带 `tea_category` 硬过滤的混合检索库** |

### 3.2 整体多模分层架构图（PostgreSQL 一体化底座 + 编译包双轨兜底）

```mermaid
flowchart TB
  U["茶农多模态输入 (文字 / 语音 / 叶片或茶青图 + 茶园地块档案)"] --> GATE1["第1层: 高危盲区强制弃答闸 (药害飘移 / 烂根 / 乱炖 / 偏方)"]
  GATE1 -->|"命中高危盲区 (bypassLlm=true)"| ESC["固定急救止损SOP + 生成属地专家工单"]
  GATE1 -->|"常规农事咨询"| GATE2["第2层: 意图路由与多域动态槽位澄清机"]
  GATE2 -->|"槽位缺失 或 症状落入易混淆簇"| CLARIFY["下发田间5秒二分自查法 + 追问采茶期或茶类 (锁死化药)"]
  GATE2 -->|"槽位齐备且靶标收敛"| DISPATCH{"按四大知识域分治调度"}

  subgraph PG["PostgreSQL 一体化多模知识底座 (含 Git 编译核心红线快照包)"]
    RDB["强关系规则库 (SQL): ICAMA登记 / GB2763-2026 / PHI / 混配标签"]
    HAZ["防害触发规则库 (SQL): QX/T 410-2017 物候×气象极值阈值表"]
    EDGE["轻量因果鉴别图 (SQL边表): confused_with / induces / 天敌保护"]
    HYB["混合检索库: pg_jieba茶业词典全文 + pgvector HNSW + 分面元数据"]
  end

  DISPATCH -->|"农药合规 / 处方筛选"| RDB
  DISPATCH -->|"茶叶防害预警"| HAZ
  DISPATCH -->|"虫害鉴别 / 伴发溯源"| EDGE
  DISPATCH -->|"制茶工艺 / 栽培农艺"| HYB

  RDB --> GATE3["第3层: 封闭世界白名单集合求解 + RRF与Rerank证据门控"]
  HAZ --> GATE3
  EDGE --> GATE3
  HYB --> GATE3

  GATE3 -->|"证据不足 或 多源标准冲突"| ABSTAIN["诚实拒答说明边界 + 引导补图转人工专家"]
  GATE3 -->|"候选白名单ID + 高置信原文"| GATE4["第4层: LLM受控勾选白名单ID + 数据库确定性槽位回填"]
  GATE4 --> GATE5["第5层: 线上子句/集合/数值机器对账审计 + 旁路NLI巡检"]
  GATE5 -->|"审计拦截"| FALLBACK["0ms无缝降级确定性模板答案"]
  GATE5 -->|"审计通过"| OUT["安全处方/工艺卡片 + 国标出处 + 实操视频"]
  ESC --> GATE6["第6层: 专家工单审核回流 + CI黄金评测集防退化门禁"]
  ABSTAIN --> GATE6
  GATE6 -.->|"主审发布与构建编译"| PG
```

### 3.3 四大知识域核心存储 Schema 设计

#### （1）农药合规域：对齐 ICAMA 与 `GB 2763-2026` 的 6 表强关系模型

> [!IMPORTANT]
> **2026 法定监管硬基线**：① **ICAMA 四元组授权**（`登记证号 × 登记作物='茶树' × 防治对象 × 施药方法`），未在茶树登记的跨作物药剂一律定性为违法超范围用药；② **农业农村部公告第 736 号**（氧乐果、克百威、灭多威、涕灭威已于 **2026 年 6 月 1 日**起全面禁止销售和使用）及茶树特定禁用令（氰戊菊酯、三氯杀螨醇、氟虫腈、水胺硫磷、硫丹、百草枯等）；③ **`GB 2763-2026`**（2026 年 3 月 1 日实施，涵盖 585 种农药 10,749 项限量，其中茶叶专有限量扩增至 **112 项**，软件建模须遵循**「茶叶专有项优先，未单列茶叶则继承饮料类大类限量」**规则）。

为彻底解决现有 `pesticides.json` 单复配混同与静态混配文本漏检问题，生产级合规库拆分为以下 6 张强关系表：

```mermaid
erDiagram
  active_ingredients ||--o{ registration_active_map : "contains"
  icama_registrations ||--|{ registration_active_map : "composed_of"
  icama_registrations ||--o{ tea_crop_usages : "authorizes"
  pest_catalog ||--o{ tea_crop_usages : "targets"
  active_ingredients ||--o{ tea_mrl_standards : "regulated_by"
  active_ingredients ||--o{ ingredient_traits : "has_trait"
  chemical_incompatibility_rules }o--|| ingredient_traits : "conflicts_on"

  active_ingredients {
    string ingredient_id PK "如 ai-bifenthrin"
    string cn_name "中文通用名 如 联苯菊酯"
    string irac_frac_group "抗药性机理分组 如 IRAC-3A"
    string water_solubility_risk "low_medium_high 茶汤浸出风险"
    string national_ban_status "allowed_tea_banned_all_banned"
    string ban_announcement_ref "如 农业农村部公告第736号"
    date ban_effective_date "禁令生效日 如 2026-06-01"
  }

  icama_registrations {
    string reg_id PK "ICAMA登记证号 如 PD2018xxxx"
    string product_standard_name "如 10%联苯菊酯水乳剂"
    string formulation_code "剂型 EW_SC_WP_WG_SL_EC"
    boolean is_ec_solvent_warn "乳油EC有机溶剂慎用标记"
    string reg_status "active_expired_revoked"
    date valid_until "五年登记有效期截止日"
  }

  registration_active_map {
    string reg_id FK "关联制剂登记证"
    string ingredient_id FK "关联单一有效成分"
    numeric content_pct "有效成分含量百分比"
  }

  tea_crop_usages {
    string usage_id PK "茶树合法使用授权ID"
    string reg_id FK "关联制剂"
    string crop_code "强制固定约束为 tea_plant"
    string target_pest_id FK "核准防治病虫ID"
    string allowed_phenology "plucking_season_or_closed_garden"
    int phi_days "法定安全间隔期天数 NOT_NULL"
    int max_uses_per_season "每季最多使用次数 NOT_NULL"
    string dosage_per_mu "法定亩用制剂量区间"
    string bucket_15l_guide "15升背负式喷雾器折算毫升或克"
    numeric max_safe_temp_c "高温药害上限温度 如矿物油30度"
  }

  tea_mrl_standards {
    string ingredient_id FK "关联有效成分"
    string standard_code "GB2763_2026_NYT393_GB19630_EU"
    string category_scope "tea_specific_or_beverage_group"
    numeric mrl_mg_kg "最大残留限量值 mg_per_kg"
    boolean is_allowed_in_cert "该认证基地是否准用"
  }

  chemical_incompatibility_rules {
    string rule_id PK "混配禁忌规则ID"
    string trait_a "理化或生物标签A 如 live_fungus"
    string trait_b "理化或生物标签B 如 chem_fungicide"
    string risk_level "strictly_forbidden_or_interval"
    int min_interval_days "最小安全间隔天数 如石硫合剂20天"
    string mechanism_reason "失活或烧叶药害化学机理"
  }
```

- **设计亮点**：通过 `registration_active_map` 拆解复配制剂（如打过 `10% 虫螨腈` 后再问 `虫螨腈·茚虫威` 时，系统按 `ai-chlorfenapyr` 汇总本季次数并精准拦截超次）；通过 `ingredient_traits`（如 `live_fungus`、`live_bacteria`、`strong_alkaline`、`copper_ion`、`mineral_oil`）替代手写药名列表，任何新增杀菌剂只要打上 `chem_fungicide` 标签，即自动继承「与白僵菌/韦伯虫座孢菌严禁同桶混配」规则。

#### （2）虫害治理域：结构化 Wiki + 轻量因果鉴别边表（`kb_entity_relations`）
- 保留 Markdown/数据库双同步的受控词条（含田间土话别名 `colloquial_aliases`），将硬编码鉴别与反链升级为通用关系边表：
  - `src_entity_id` / `dst_entity_id`（关联病虫害或生理灾害 slug）
  - `relation_type`：`confused_with`（易混淆鉴别对，如 `leafhopper ↔ drought-scorch ↔ tea-thrips`、`blister-blight ↔ white-scab`）｜ `induces`（伴发诱发链，如 `spiny-whitefly --分泌蜜露--> sooty-mold`）｜ `natural_enemy`（天敌保护关系，如蜘蛛/瓢虫捕食叶蝉若虫）
  - `discriminate_prompt`：面向茶农的「5~10 秒田间二分自查指令」（如叶背是否有鼓起白粉包 vs 平滑星点），供第 2 层澄清机直接调用。
  - **外键解耦铁律**：虫害词条正文只写农艺与物理诱控原则，具体推荐药剂只绑 `target_pest_id`，运行时动态关联上述合规库，杜绝法规变更导致词条正文过期违法。

#### （3）茶叶防害域：气象×物候数值触发器表（`agro_hazard_triggers`）+ 应急 SOP
- 对标中国气象局行标 **`QX/T 410-2017`《茶树霜冻害等级》** 及地方防霜规范（如 `DB 3301/T 1110-2021`），不靠 LLM 读天气文字，而是建立结构化规则表：
  - 核心字段：`hazard_type`（`late_spring_frost` 倒春寒 / `heat_drought_scorch` 高温日灼 / `waterlogging` 梅雨涝渍 / `winter_closure` 秋冬封园）、`phenology_stage`（`dormant` / `fish_leaf` / `one_bud_one_leaf`）、`variety_earliness`（特早生如乌牛早 / 中生 / 晚生）、`temp_min_c_lte`、`temp_max_c_gte`、`consecutive_dry_days_gte`、`rain_24h_mm_gte`、`terrain_modifier`（低洼冷空气沉积谷底温度修正 `-2.5℃`）、`risk_level`（轻/中/重/特重）、`sop_article_slug`、`forbid_pesticide_prescription BOOLEAN DEFAULT TRUE`。
  - **硬安全锁**：凡命中非侵染性气象/生理灾害，`forbid_pesticide_prescription = true` 强制锁死杀虫杀菌剂推荐，按「灾前预防（防霜扇/熏烟/抢采名优芽）→ 灾中控损（遮阳铺草/清沟排渍）→ 灾后复壮（分级修剪剪口深度 + 薄肥催芽）」三阶段输出 SOP。

#### （4）茶叶生产域：工序参数纠偏表（`tea_process_specs`）+ 分面混合检索库
- 对标 `NY/T 5018-2015`《茶叶生产技术规程》、《茶叶分类》（`GB/T 30766-2014`）、《茶叶加工术语》（`GB/T 40633-2021`）、《茶鲜叶处理要求》（`GB/T 31748-2015`）及六大茶类加工国标（`GB/T 35810-2018` 红茶、`GB/T 32743-2016` 白茶、`GB/T 35863-2018` 乌龙茶、`GB/T 39592-2020`《黄茶加工技术规程》、《眉茶生产加工技术规范》`GB/T 32742-2016` 等）：
  1. **结构化参数与弊病纠偏表 `tea_process_specs`**：主键维度为 `tea_category`（绿/红/乌龙/白/黄/黑，**必填前置分面**）× `process_step`（采摘标准/摊放/萎凋/做青/杀青/闷黄/揉捻/发酵/渥堆/毛火足火干燥）× `leaf_condition`（晴天壮芽/雨水叶/夏暑粗老叶），存储标准温湿度、失水率区间，以及原子级「品质缺陷现象（如杀青红梗、闷黄味、高火焦边、发酵酸馊）→ 生化成因 → 下一锅参数调整动作」。
  2. **混合检索知识块 `kb_document_chunks`**：承载栽培修剪、肥水管理与详细初制技术手册，带强类型元数据列 `domain`、`tea_category`、`season`、`province_codes`、`standard_ref`、`effective_year`，先做 SQL 元数据硬过滤（彻底杜绝把白茶 48h 萎凋参数串味答给绿茶鲜叶摊放），再走「中文分词全文检索 + `pgvector`」混合召回。

---

## 四、 「谨慎回答、内容安全可靠」的六层工程机制

研究表明，面对噪声上下文或高歧义农户提问时，仅在 System Prompt 里叮嘱“不确定请不要乱说”极易失效。结合临床辅助决策（CDS）、`Self-RAG`（[arXiv:2310.11511](https://arxiv.org/abs/2310.11511)）、`CRAG`（[arXiv:2401.15884](https://arxiv.org/abs/2401.15884)）与 TeaGuard 现有基因，系统在工程链路上构建**六层正交安全防线**：

```mermaid
sequenceDiagram
  autonumber
  participant U as 茶农终端
  participant L1 as 第1层_高危盲区弃答闸
  participant L2 as 第2层_动态槽位澄清Gate
  participant L3 as 第3层_封闭白名单与混合检索
  participant L4 as 第4层_受控ID与槽位回填
  participant L5 as 第5层_子句集合对账审计
  participant L6 as 第6层_专家工单与黄金集闭环

  U->>L1: 提问或上传叶片与茶青图并附地块环境快照
  L1->>L1: 匹配除草剂飘移或烂根死树或多药乱炖或偏方跨作物药
  alt 命中不可逆高危盲区
    L1-->>U: 零LLM调用(bypassLlm)直接返回急救止损SOP
    L1->>L6: 自动创建带环境快照的专家工单(expert_tickets)
  else 常规四域请求
    L1->>L2: 路由知识域并校验必填槽位与易混淆边(confused_with)
    alt 缺采茶倒计时 或 缺目标茶类 或 症状高歧义
      L2-->>U: Clarify态下发6叶采样与5秒自查法并追问槽位(禁开化药)
    else 槽位完备且病因明确
      L2->>L3: 并发执行封闭世界SQL过滤与混合检索及因果反链展开
      L3->>L3: 计算 RRF 与 Rerank 分数并校验版本与地域冲突
      alt Rerank分数低于下限阈值 或 权威规程冲突
        L3-->>U: Abstain态坦诚超出把握范围并引导补图转人工
        L3->>L6: 挂起疑难问诊工单
      else 证据充分且白名单收敛
        L3->>L4: 注入 allowed_agent_ids 与高置信度原文块
        L4->>L4: LLM 仅按 JSON Schema 勾选ID与生成农艺说明
        L4->>L4: 代码校验ID子集并从数据库100%确定性回填药名与剂量及PHI
        L4->>L5: 送入线上毫秒级规则审计与异步旁路NLI抽检
        alt 发现越界药名或违禁正向词或擅自夹带浓度数字
          L5-->>U: 0ms无缝回退确定性拼装答案(audit-fallback)
        else 审计通过
          L5-->>U: 输出安全方案卡片与国标文号及实操视频
        end
      end
    end
  end
  L6->>L6: 专家答复经主审分流入库并强制追加黄金评测集回归用例
```

### 第 1 层：输入意图路由与高危盲区强制弃答闸（Mandatory Abstention Gate）
- **职责**：在触碰任何生成式模型前，硬拦截四类「线上误判代价不可承受」场景：① 疑似除草剂飘移（如草甘膦、2,4-D）或打错药急性烧芽；② 根腐病、白绢病或施肥过量烧根引发的整株成片枯死（叶面打药纯属延误，必须挖根看皮层）；③ 三种及以上药肥“一桶乱炖”；④ 询问洗衣粉、柴油、烟头水、果树/蔬菜剩药能否上茶蓬。
- **机制**：强制 `bypassLlm = true`，直接返回省级植保主审定稿的止损步骤（停药、留样、拍根颈/叶背对比照），并一键拉起人工工单。

### 第 2 层：多域动态槽位澄清与多样本采样 Gate（Slot-Filling & Multi-Sample Clarification）
- **数据驱动槽位表**：将当前硬编码的 `daysToHarvest` 追问升级为按知识域配置的必填槽位契约：
  - **虫害开方域**：缺省 `days_to_harvest` 时，绝不盲开单一化学药，而是分档展示「0–3 天物理抢采/生防 vs 10–14 天以上非采茶期化防」并追问预计开采日；命中 `confused_with` 易混淆簇或单张模糊叶图时，借鉴 `PlantVillage Nuru` 协议引导补拍「嫩梢+叶背+整丛茶行」并给出 5 秒田间二分自查点，确认前锁死化药。
  - **防害与制茶域**：防害缺省茶芽物候期时追问芽头萌展状态；制茶工艺缺省 `tea_category`（如仅问“杀青温度多少”或“萎凋多久”）时必须先确认茶类再给参数。

### 第 3 层：确定性合规硬过滤 + 混合检索与因果反链门控（Closed-World SQL + Hybrid Retrieval & Backlinks）
- **农药闭合世界白名单硬过滤**：废除“靠黑名单防乱推药”的被动模式，仅允许 SQL 查询结果集内的药剂进入候选池：
  ```sql
  SELECT u.usage_id, r.product_standard_name, u.phi_days, u.dosage_per_mu,
         u.bucket_15l_guide, u.max_uses_per_season, a.water_solubility_risk
  FROM tea_crop_usages u
  JOIN icama_registrations r ON r.reg_id = u.reg_id
  JOIN registration_active_map m ON m.reg_id = r.reg_id
  JOIN active_ingredients a ON a.ingredient_id = m.ingredient_id
  JOIN tea_mrl_standards s ON s.ingredient_id = a.ingredient_id AND s.standard_code = $4
  WHERE u.crop_code = 'tea_plant'
    AND r.reg_status = 'active' AND r.valid_until >= CURRENT_DATE
    AND u.target_pest_id = $1
    AND u.phi_days <= $2                              -- 严格小于等于距下批采茶天数
    AND ($2 > 7 OR a.water_solubility_risk = 'low')   -- 采前7天硬禁化学/矿物及高浸出药剂
    AND s.is_allowed_in_cert = TRUE                   -- 满足内销国标/绿色/有机/欧盟基地要求
  GROUP BY u.usage_id, r.product_standard_name, u.phi_days, u.dosage_per_mu,
           u.bucket_15l_guide, u.max_uses_per_season, a.water_solubility_risk
  HAVING BOOL_AND(a.national_ban_status = 'allowed'); -- 复配中任一成分禁用即整证一票否决
  ```
- **混合检索 + 因果反链 + CRAG 双阈值门控**：对非结构化知识同步执行「中文分词全文检索 + `pgvector` HNSW」，用 SQL `RRF` 融合后经 Rerank 精排，并沿 `kb_entity_relations(induces)` 自动追加根源词条（如查茶煤病必带出黑刺粉虱治虫方案）。若 Rerank Top-1 分数 `< τ_low` 直接诚实拒答；若同时召回冲突规程，按 `effective_year DESC` 与用户所属省份优先裁剪，同级冲突则转人工确认。

### 第 4 层：受控槽位选择与数据库确定性回填（Constrained ID Selection + Slot Hydration）
- **核心设计**：**大模型只做选择题与农艺动作翻译，绝不手写药名与剂量数字**。通过 TypeScript `zod` 强制模型返回受限 JSON：
  ```typescript
  const SafeAdvisoryOutputSchema = z.object({
    selected_usage_ids: z.array(z.string()).max(3), // 只能从第3层产出的合法 usage_id 白名单中勾选
    symptom_and_cause_note: z.string(),             // 症状与成因通俗说明（严禁出现药名、稀释倍数或毫升数）
    agronomic_steps: z.array(z.string()).max(4),    // 抢采、挂色板、修剪、叶背喷透等农艺动作
    cited_slugs: z.array(z.string()),               // 引用的权威词条或国标 slug
  });
  ```
- **确定性回填**：服务端校验 `selected_usage_ids` 必须为白名单真子集，随后由纯函数直接从数据库行对象回填标准药名、`phi_days`、`bucket_15l_guide`、`max_uses_per_season` 与标准号。如此一来，无论冷门跨作物农药还是“15 毫升写成 150 毫升”的数值幻觉，在结构上均无从发生。

### 第 5 层：事后子句/集合/数值对账审计 + 旁路轻量 NLI 巡检（Dual-Track Post-Audit）
1. **线上第一轨（0ms 确定性规则对账）**：对 `symptom_and_cause_note` 与 `agronomic_steps` 执行升级版 `auditGeneratedAnswer`：① 脱敏研发术语（对齐 UI 准则）；② 校验子句级违禁词与转折词翻转；③ **新增集合与数值禁令**——说明文本中一旦检测到白名单外药名，或擅自出现百分比浓度/`ml`/`倍液`等定量配药数字，立即判定越权并在 0 毫秒内无缝回退至确定性模板答案（`mode: audit-fallback`）。
2. **旁路第二轨（异步轻量 NLI 忠实度巡检）**：针对自由度较高的「制茶工艺纠偏」与「栽培问答」，在离线回归与生产日志异步抽检中引入开源轻量事实核查模型（如 **MiniCheck** [arXiv:2404.10774](https://arxiv.org/abs/2404.10774)、**Vectara HHEM** [vectara/hallucination_evaluation_model](https://huggingface.co/vectara/hallucination_evaluation_model) 或 **Patronus Lynx** [arXiv:2407.08488](https://arxiv.org/abs/2407.08488)），对模型每句输出与检索原文做句级蕴含（Entailment）打分，低分样本自动告警入审。

### 第 6 层：属地专家工单受控回流与黄金评测集防退化闭环（HITL & CI Safety Gate）
- **带上下文属地工单**：当触发第 1/3 层弃答或农户追问无果时，生成的 `expert_tickets` 自动打包「地块经纬度/海拔、茶树品种、未来 48h 气象快照、已拍叶片图、规则引擎拦截原因」，方便县乡农技员或省级茶叶专家一屏复核。
- **结构化分流回写与 CI 死命令**：专家回复经 `chief_reviewer` 审核后分流——药剂/混配更新入关系注册表，鉴别/工艺经验入受控 Wiki 或标准切片库；**每修复一例线上误答或关闭一张高风险工单，必须向 `npm run eval:safety` 黄金评测集中追加一条永久回归用例**。CI 流水线中 `wiki:lint` 与 `eval:safety` 安全红线通过率必须保持 **100%**，否则直接阻断发布。

---

## 五、 技术栈选型诚实权衡表与国内云部署指南

### 5.1 候选知识库技术栈全方位权衡矩阵

| 架构方案 | 代表技术与核实仓库 | 核心优势 | 核心劣势与风险（针对 TeaGuard 四域） | 国内云部署运维成本 | 厂商/框架锁定风险 | 选型结论 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A. 推荐方案：自研 TS 薄引擎 + PostgreSQL 一体化多模底座 + Git 编译核心快照包** | Next.js TS + PostgreSQL (`pgvector` + `pg_jieba`/`zhparser`) + `kb-bundle.json` | 1. 单一数据库事务内同时完成 **ICAMA/PHI 强关系过滤 + 1~2跳鉴别边展开 + 分词与向量 RRF 混合检索**；<br>2. Git 编译快照包保证云库抖动时安全红线 100% 内存常驻；<br>3. 全链路纯 TypeScript + Zod，CI 离线评测毫秒级跑完。 | 需团队自行编写约千行级 SQL 混合检索、槽位状态机与后台审核表单代码（无现成拖拽画布）。 | **极低**：单实例阿里云/腾讯云托管 RDS PG（约 ¥200–600/月）即可支撑全栈业务与知识库，零额外中间件。 | **零锁定**：标准 SQL + 开源 PG 扩展 + 模型网关抽象，随时可在阿里云、腾讯云、自建 Docker 间平滑迁移。 | **首选核心底座** |
| **B. 深度文档开源 RAG 引擎** | **RAGFlow** ([infiniflow/ragflow](https://github.com/infiniflow/ragflow)) | `DeepDoc` 对复杂跨页国标表格、扫描版农技 PDF 的版面识别与块级原文高亮溯源业界领先。 | 1. 在线栈极重（需同时跑 ES/Infinity + MySQL + MinIO + Redis）；<br>2. 本质仍是文档切片检索，无法原生执行 `PHI <= 采茶天数` 及复配成分累计次数关系约束。 | **高**：多容器有状态集群至少需 16G–32G 内存主机及专人维护 ES/对象存储备份。 | **中**：切片索引结构与内部管线耦合较深。 | **不作在线引擎**；仅在 Stage 3 作**离线 PDF 解析辅助工具** |
| **C. 低代码工作流编排平台** | **Dify** ([langgenius/dify](https://github.com/langgenius/dify)) | 可视化拖拽画布、多模型路由与非技术人员调试 Prompt 体验好，搭内部原型快。 | 1. 农残安全逻辑碎裂在画布节点 JSON 中，极难做严格类型检查、代码 Code Review 与自动化子句级审计；<br>2. 自建包含 API/Worker/Celery/Redis 等多组件。 | **中高**：独立维护一套 Python/Celery/Redis/DB 服务栈，与现有 Next.js 工程割裂。 | **中高**：复杂 DSL 画布导出后难迁移回原生代码。 | **不承载生产处方链路**；仅限内部快速试错 |
| **D. 独立原生图数据库 + 向量库双栈** | **Neo4j** + 独立向量库（Milvus/Qdrant） | 千万级节点、6 跳以上深层图路径分析与可视化图探索能力极强。 | 1. 茶树病虫、药剂与六大茶类工序总节点仅百至千级、查询固定 1~2 跳，用 Neo4j 属严重杀鸡用牛刀；<br>2. 业务库、图库、向量库三处双写极易产生数据不一致（Split-brain）。 | **高**：额外维护独立 JVM 图库与向量集群，内存与备份成本翻倍。 | **中**：Cypher 查询与双写同步逻辑增加迁移负担。 | **明确弃用**（PG 关系边表或内置 `age` 扩展已完全覆盖） |
| **E. 重型 Python 框架与外置护栏** | **LlamaIndex** ([llama_index](https://github.com/run-llama/llama_index)) + **NeMo Guardrails** ([NeMo-Guardrails](https://github.com/NVIDIA/NeMo-Guardrails)) | `PropertyGraphIndex` 受控本体抽取与 NeMo 四层护栏设计理念先进。 | 1. 强绑定 Python 生态，需为 Next.js 额外拆跨语言微服务；<br>2. NeMo 默认多轮 LLM 判定轨道会增加 1–3 秒额外延迟与双倍 Token 消耗，山区弱网体验差。 | **中**：需额外部署维护 Python AI 推理编排服务。 | **中低**：开源 MIT/Apache，但升级频繁 API 变动快。 | **借鉴思想、不引重包**：用本地零延迟 TS 纯函数复刻 |
| **F. 云厂商全托管黑盒 RAG PaaS** | **阿里云百炼知识库**（Model Studio RAG） | 免运维切片入库、自带通义 Embedding 与 Rerank，几天即可跑通纯问答 Demo。 | 1. 检索重排黑盒化，无法把业务库中的「农户地块认证 + 实时气象 + 精确 PHI 不等式」纳入同事务硬过滤；<br>2. 公网 API 故障或欠费时丧失本地离线兜底能力。 | **低（初期）→ 中高（放量后按调用计费）**。 | **极高**：切片策略、索引与专有 API 强绑定单一云厂商。 | **不托管核心知识库**；仅调用其无状态大模型/Embedding/Rerank API |

### 5.2 国内云 PostgreSQL 部署避坑实操要点

在国内公有云落地上述推荐方案 A 时，务必注意**托管 RDS 与自建容器的扩展白名单差异**：
1. **生产首选：阿里云 RDS PostgreSQL / 腾讯云 PostgreSQL 托管版**
   - **原生白名单已支持**：`pgvector`（向量 HNSW 索引）、`pg_jieba`（结巴中文分词，支持加载自定义词典）、`zhparser`（SCWS 中文分词）以及 `age`（Apache AGE 图查询扩展）。
   - **关键避坑点**：海外社区推崇的 Rust BM25 扩展 **`ParadeDB pg_search` 不在阿里云/腾讯云标准 RDS PG 的扩展白名单内**。因此在国内托管 RDS 上，全文检索应标准采用 **`pg_jieba`（或 `zhparser`，控制台配置 `shared_preload_libraries` 后一次重启生效）+ 原生 `tsvector` GIN 索引**，并必须注入**茶业专属分词词典**（收录「茶小绿叶蝉」「黑刺粉虱」「吡唑醚菌酯」「安全间隔期」「杀青闷黄」「倒春寒」「一芽二叶」等专名，防止被切成碎字漏召回），再用单条 SQL 完成 `ts_rank_cd` 与 `pgvector` 余弦距离的 **RRF（Reciprocal Rank Fusion）** 融合，最后调轻量 Rerank API（如 `bge-reranker-v2-m3` / 百炼 `gte-rerank`）精排 Top-5。
2. **私有化/一体机备选：国内云 ECS 自建 Docker**
   - 若面向县域农技站私有化交付或追求极致原生 BM25，可直接运行 `paradedb/paradedb` 官方容器镜像（内置 `pg_search` + `pgvector`），配合定时 `pg_dump` + WAL 归档至阿里云 OSS / 腾讯云 COS。
3. **双轨常驻兜底**：无论云端采用哪种 PG 形态，CI 每次发版仍运行 `npm run kb:build` 将「国家禁限用名录 + 茶树核心登记药剂表 + 高危弃答规则」编译为静态 JSON 随镜像发布，确保极端断网或 RDS 维护窗口期安全红线 **零裸奔**。

---

## 六、 务实的三阶段演进路线图与明确触发阈值

遵循**「当前阶段只付当前规模的成本，绝不提前过度设计，但把演进接缝一次性留准」**的工程纪律，规划三阶段路线如下：

```mermaid
flowchart LR
  S1["Stage 1 单省精磨 (约50词条): Git编译包 + Next.js纯函数 + 受控ID回填"] -->|"词条超150篇 或 工艺口语Top3召回低于85% 或 拓第2茶区"| S2["Stage 2 多茶区全四域 (约300词条): 托管RDS PG + 6张合规表 + pg_jieba与pgvector混合检索"]
  S2 -->|"词条超1000篇 或 需解析上百份PDF规程 或 日问诊超1000次"| S3["Stage 3 全国规模化 (1000+词条): 离线RAGFlow辅助解析入库 + 旁路MiniCheck与HHEM全量巡检"]
```

### Stage 1：当前 Demo 与单产区安全闭环加固（~50 词条｜广西核心茶区）
- **目标与架构形态**：保持 `knowledge/` Git 版本化事实源 + `npm run kb:build` 静态编译 `kb-bundle.json` + Next.js 单体零检索中间件架构，确保无云库、无模型 Key 也能完整可靠运行。
- **立即落地的 3 项高优改造**：
  1. **落地第 4 层「受控 ID 选择 + 槽位确定性回填」**：改造 `/api/rag` 与 `llmProvider.ts`，禁止大模型在自由文本中手写药名与配比数字，彻底堵死跨作物未登记药穿透与剂量放大幻觉。
  2. **解除 `sagWikiEngine.ts` 硬编码耦合**：将写死在代码里的 4 组混配 `if-else` 改为读取 `ingredient_traits` 理化活性标签表；将 2 组易混淆症状提取为 `knowledge/registry/entity-relations.json` 数据驱动；在 `SCHEMA.md` 中新增 `hazard_playbook` 与 `process_guide` 词条类型契约，不再强迫防害与制茶词条硬套“用药避坑”标题。
  3. **更新 2026 法规基线与上线前安全债**：同步农业农村部第 736 号公告（将氧乐果、克百威、灭多威、涕灭威明确标为全国全面禁售禁用）与 `GB 2763-2026` 标准文号；公网开放前替换开发态 OTP 万能验证码并补齐 `/api/*` 速率限制。
- **本阶段明确不做**：不买独立向量数据库、不引 Python 微服务、不部署 `RAGFlow`/`Dify`/`Neo4j`。

### Stage 2：多茶区与四大知识域全面投产（~150–500 词条｜扩展江南/西南/闽北等 2–3 省茶区 + 茶叶生产与防害全覆盖）
- **升级触发阈值（满足任一即启动，未满足前绝不提前升配）**：
  1. 受控知识词条与工艺片段总量突破 **150 篇**；
  2. 黄金评测集显示纯关键词/别名打分对「六大茶类加工弊病纠偏」或「农户方言口语描述」的 **Top-3 召回率低于 85%**；
  3. 业务正式拓展第 2 个省级生态茶区（需按省份物候、早中晚生茶树品种与茶园绿色/出口认证等级裁剪处方）。
- **核心架构升级动作**：
  1. **数据库迁入国内托管 RDS PostgreSQL**：落地第 3.3 节设计的 **6 张 ICAMA & `GB 2763-2026` 强关系合规表**（完整录入 112 项茶叶 MRL 与主流茶树 PD 登记证）、`kb_entity_relations` 鉴别因果边表、`agro_hazard_triggers`（对齐 `QX/T 410-2017` 霜冻与高温日灼数值触发器，支持站点实测断流回退网格气象 API）及 `tea_process_specs` 六大茶类工序参数表。
  2. **开启 PG 原生混合检索**：启用 `pg_jieba`（注入茶业词典）+ `pgvector` HNSW 索引，实现「分面元数据硬过滤（如 `tea_category`、`province_code`）→ SQL RRF 混合召回 → 轻量 Rerank API 精排 → CRAG 双阈值置信度门控」。
  3. **打通人机协同管理台**：将 `teaDbClient.ts` 切换为服务端国内 RDS 访问，启用专家工单（`expert_tickets`）审核转化发布台，同时保留每日编译核心红线快照包作为断网降级底座。
- **本阶段明确不做**：不引入独立图数据库 Neo4j，不做自训百亿参数基础大模型。

### Stage 3：全国多生态茶区规模化运营（1,000–5,000+ 词条｜全国主产省地方规程与高并发服务）
- **升级触发阈值（满足任一即启动）**：
  1. 需批量消化入库 **100+ 份** 各省地方植保标准、茶科所历年规程与初制技术手册扫描版 PDF，人工逐篇手工拆解 Markdown 成为瓶颈；
  2. 日均真实农事问诊与工单量突破 **1,000 次**，人工抽检线上问答日志无法全覆盖；
  3. 多省地方标准与企业内控标准频繁出现跨版本、跨区域细粒度条文冲突。
- **核心架构升级动作**：
  1. **离线半自动知识入库管线**：在内部离线环境部署 `RAGFlow`（利用 `DeepDoc` 解析复杂跨页表格 PDF），产出结构化草稿与原子级 `Golden Facts` 候选件，经主审专家在后台一键校对签字后写入生产 PostgreSQL（`RAGFlow` 绝不直接暴露给线上农户请求）。
  2. **旁路全量 NLI 忠实度质检与领域小模型加速**：部署轻量事实核查模型（`MiniCheck-7B` 或 `Vectara HHEM`）对每日全量生产生成日志做异步句级忠实度打分，低分回答自动回流专家工单池并扩充 `eval:safety` 至 500+ 黄金回归集；若高频意图分类与口语改写（`Shrink Query`）API 成本高企，可基于积累的真实审核语料用 LoRA 微调 3B/7B 轻量路由模型降本增效（但合规裁决权永久保留在关系型 SQL 引擎中）。

---

## 七、 已核验一手标准、学术论文与开源仓库索引

### 7.1 中国国家/行业标准、法规公告与官方平台
1. **中国农药信息网（农业农村部农药检定所 ICAMA）**：[http://www.chinapesticide.org.cn](http://www.chinapesticide.org.cn)（茶树登记作物、防治对象、制剂用量、PHI 与登记证有效期法定数据源）
2. **食品安全国家标准数据检索平台（`GB 2763-2026`）**：[https://sppt.cfsa.net.cn:8086/db](https://sppt.cfsa.net.cn:8086/db)（国家卫健委、农业农村部、市场监管总局联合发布，2026 年第 2 号公告，2026-03-01 实施，含 585 种农药 10,749 项限量、茶叶专有 112 项及饮料类继承规则）
3. **全国标准信息公共服务平台**：[https://std.samr.gov.cn](https://std.samr.gov.cn) / [https://openstd.samr.gov.cn](https://openstd.samr.gov.cn)
   - 植保与气象防害：`NY/T 393-2020`《绿色食品 农药使用准则》、`GB/T 8321`《农药合理使用准则》、`QX/T 410-2017`《茶树霜冻害等级》、`DB 3301/T 1110-2021`《茶园霜冻害防御技术规范》
   - 茶叶生产与初制加工：`NY/T 5018-2015`《茶叶生产技术规程》、`GB/T 30766-2014`《茶叶分类》、`GB/T 40633-2021`《茶叶加工术语》、`GB/T 31748-2015`《茶鲜叶处理要求》、`GB/T 32744-2016`《茶叶加工良好规范》、`GB/T 35810-2018`《红茶加工技术规范》、`GB/T 32743-2016`《白茶加工技术规范》、`GB/T 35863-2018`《乌龙茶加工技术规范》、`GB/T 39592-2020`《黄茶加工技术规程》、`GB/T 32742-2016`《眉茶生产加工技术规范》
4. **农业农村部禁限用农药公告**：农业农村部公告第 736 号（氧乐果、克百威、灭多威、涕灭威自 2026-06-01 起全面禁止销售和使用）、第 536 号公告及《禁限用农药名录》
5. **国内科研与农技数字化平台**：中国农业科学院茶叶研究所（[https://tri.caas.cn](https://tri.caas.cn)）、中国农业大学神农大模型团队（[https://www.cau.edu.cn](https://www.cau.edu.cn)）、全国农业技术推广服务中心（[https://www.natesc.org.cn](https://www.natesc.org.cn) / [https://njtg.nercita.org.cn](https://njtg.nercita.org.cn)）、惠农网（[https://www.cnhnb.com](https://www.cnhnb.com)）、极飞科技（[https://www.xa.com](https://www.xa.com)）

### 7.2 国际农业知识系统、学术论文与开源工程
1. **Digital Green (`Farmer.Chat` / `FarmStack` / `DG-Eval`)**：[github.com/digitalgreenorg/DG_Open](https://github.com/digitalgreenorg/DG_Open) ｜ [github.com/digitalgreenorg/farmstack-open](https://github.com/digitalgreenorg/farmstack-open) ｜ 论文 [arXiv:2603.03294](https://arxiv.org/abs/2603.03294)
2. **CABI 全球植保与生物防治合规体系**：[plantwiseplusknowledgebank.org](https://www.plantwiseplusknowledgebank.org) ｜ [plantwiseplustoolkit.org](https://plantwiseplustoolkit.org) ｜ [bioprotectionportal.com](https://bioprotectionportal.com) ｜ 印度茶叶局 PPC [teaboard.gov.in](https://www.teaboard.gov.in) & [tocklai.org](https://www.tocklai.org)
3. **UIUC `CropWizard` / `Illinois Chat` / `AgMMU`**：[github.com/AIFARMS/cropwizard-project](https://github.com/AIFARMS/cropwizard-project) ｜ [github.com/Center-for-AI-Innovation/Illinois-Chat](https://github.com/Center-for-AI-Innovation/Illinois-Chat) ｜ `AgMMU` [arXiv:2504.10568](https://arxiv.org/abs/2504.10568)
4. **CGIAR `AgriLLM` / `AgriGPT` / `PlantVillage Nuru` / `KissanAI Dhenu`**：[huggingface.co/AI71ai/Llama-agrillm-3.3-70B](https://huggingface.co/AI71ai/Llama-agrillm-3.3-70B) ｜ `AgriGPT (Tri-RAG)` [arXiv:2508.08632](https://arxiv.org/abs/2508.08632) ｜ `PlantVillage Nuru` [doi.org/10.3389/fpls.2020.590889](https://doi.org/10.3389/fpls.2020.590889) ｜ `KissanAI` [huggingface.co/KissanAI](https://huggingface.co/KissanAI)
5. **气象物候植保 DSS**：欧盟 `IPM Decisions` [github.com/H2020-IPM-Decisions](https://github.com/H2020-IPM-Decisions) ｜ 康奈尔 `NEWA` [newa.cornell.edu](https://newa.cornell.edu) ｜ 华盛顿州立 `WSU-DAS` [decisionaid.systems](https://decisionaid.systems)
6. **PostgreSQL 多模检索与安全护栏/事实核查开源组件**：
   - PG 生态：[pgvector/pgvector](https://github.com/pgvector/pgvector) ｜ [jaiminpan/pg_jieba](https://github.com/jaiminpan/pg_jieba) ｜ [amutu/zhparser](https://github.com/amutu/zhparser) ｜ [apache/age](https://github.com/apache/age) ｜ [paradedb/paradedb](https://github.com/paradedb/paradedb)
   - 框架对比参考：[infiniflow/ragflow](https://github.com/infiniflow/ragflow) ｜ [langgenius/dify](https://github.com/langgenius/dify) ｜ [run-llama/llama_index](https://github.com/run-llama/llama_index) ｜ [NVIDIA/NeMo-Guardrails](https://github.com/NVIDIA/NeMo-Guardrails) ｜ [guardrails-ai/guardrails](https://github.com/guardrails-ai/guardrails)
   - 门控与事实对账：`Self-RAG` [arXiv:2310.11511](https://arxiv.org/abs/2310.11511) ｜ `CRAG` [arXiv:2401.15884](https://arxiv.org/abs/2401.15884) ｜ `MiniCheck` [github.com/Liyan06/MiniCheck](https://github.com/Liyan06/MiniCheck) ([arXiv:2404.10774](https://arxiv.org/abs/2404.10774)) ｜ `Vectara HHEM` [huggingface.co/vectara/hallucination_evaluation_model](https://huggingface.co/vectara/hallucination_evaluation_model) ｜ `Patronus Lynx` [arXiv:2407.08488](https://arxiv.org/abs/2407.08488)
