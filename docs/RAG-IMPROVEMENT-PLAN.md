# RAG 精准度、可靠性与架构演进方案

> 基于 [BACKEND-KB.md](./BACKEND-KB.md) 与源码核查。结论先行：**“规则锚定 + 预编译 Wiki”的方向是对的，应保留；短板在检索层、规则表达层、评测与可观测性，以及对 Next.js 单体和 Supabase 的耦合。**

## 1. 现状诊断（按风险排序）

| # | 问题 | 证据 | 后果 |
|---|---|---|---|
| 1 | 检索靠硬编码关键词打分 | `scoreWikiArticles`：标题 +12、别名 +10、`SLUG_CUE_KEYWORDS` +6，并含针对 `drought-scorch`、`sooty-mold` 的特例加分 | 方言、错别字、新说法全部漏召回；每加一种病虫就要改代码；特例越堆越难维护 |
| 2 | 意图与实体抽取靠正则 | `parseDaysToHarvest`、`findMentionedAgents`、草甘膦“飘/隔壁”特判 | 否定、反问、多药剂并列易误判（如“不是明天采，是后天采”） |
| 3 | 事后审计靠子串 + 否定词窗口 | `auditGeneratedAnswer`：前 18/后 12 字符内有“不/禁”即放行；词表硬编码 | 可被“不要等，直接用氰戊菊酯”绕过；词表与 `pesticide_registry` 会漂移 |
| 4 | 生成层是自由文本 | `runRagConsultCompletion` 输出一段话，字数限制只靠提示词 | 无法逐句溯源，审计只能做文本匹配 |
| 5 | 向量列闲置 | `rag_knowledge_chunks.embedding vector(768)` 无写入无检索 | 已发布的专家 QA 只靠字符重叠匹配（`overlap >= 5`），效果接近随机 |
| 6 | 评测集太小且是“规则回放” | `eval-sag-wiki.mjs` 仅 23 条，需起服务打真接口 | 不能防回归，不能度量召回/精度，不进 CI |
| 7 | 无线上可观测 | 无请求日志、命中文章、拦截原因落库 | 无法发现真实用户的失败问法，知识回流缺少信号 |
| 8 | 数据多源 | `guangxiData.ts`、`pest_catalog`、`knowledge/wiki` 并存；规则包 3 分钟进程内缓存 | 版本不一致；多实例缓存各自为政 |

## 2. 目标架构：三层确定性 + 一层可替换的语言模型

```mermaid
flowchart TD
  Q[用户问题/图片] --> N[1 理解层: 结构化抽取]
  N -->|JSON: 药剂 采茶天数 症状 地块| G[2 规则闸: SAG 确定性]
  G -->|拦截/弃答| OUT1[确定性答案 + 转专家]
  G -->|放行| H[3 检索层: 混合检索 + 反链展开]
  H --> L[4 生成层: 结构化输出 + 引用ID]
  L --> V[5 校验层: 逐字段对账注册表]
  V -->|通过| OUT2[渲染答案]
  V -->|失败| OUT1
  OUT1 --> LOG[(trace 落库)]
  OUT2 --> LOG
  LOG --> EV[离线评测 / 知识回流]
```

### 2.1 理解层：正则 → “LLM 抽取 + 规则兜底”
- 让小模型（`flash` 级）只做**信息抽取**，输出固定 schema：`{agents[], days_to_harvest, symptoms[], region, intent}`，不让它回答问题。
- 正则保留为兜底与交叉校验：两者不一致时取**更保守**的一方（天数取小、药剂取并集）。
- 药剂别名对齐改为查 `pesticide_registry.aliases`，并加拼音/形近字模糊匹配，避免“来福灵/来福林”漏检。

### 2.2 规则闸：保持确定性，但把规则从代码移进数据
- 当前 `PHYTOTOXICITY_PATTERNS`、`UNREGISTERED_OR_FOLK_TERMS`、`EXTRA_BANNED_SYNONYMS` 等都在 TS 里。迁到表：`safety_rules(rule_id, kind, pattern/terms, action, reason, version)`，由评审后台维护并带版本号。
- 每次响应记录命中的 `rule_id`，可追溯。
- 审计词表由 `pesticide_registry where is_banned_on_tea` **自动生成**，彻底消除两份清单。

### 2.3 检索层：混合检索，保留 Wiki 整页与反链
这是“精准度”的主要提升点，建议：

| 通道 | 做法 | 解决 |
|---|---|---|
| 词法 | Postgres 全文检索（`pg_trgm` + 中文分词如 `zhparser`/`pg_jieba`，或在应用层做 bigram），对 `title/aliases/summary` 建索引 | 精确名词、俗称 |
| 语义 | 对 Wiki **段落级**生成 embedding，写入已有 `vector` 列，HNSW 索引；统一向量模型与维度（现为 768） | 描述性症状问法 |
| 融合 | RRF（倒数排名融合）取 Top-K，再按 `pest_id` 聚合回**整页** | 避免碎片化，保留 LLM Wiki 初衷 |
| 图谱 | 沿 `backlinks` 与 `pest_relations` 扩展（如 煤污病 → 刺粉虱） | 因果根因 |
| 拒答 | 融合分低于阈值 → `no_knowledge_match`；Top1 与 Top2 分差小 → `clarify` | 用分数替代拍脑袋的特例加分 |

阈值不凭经验定，用第 5 节评测集标定。**应删除各类特例加分**，改为把对应问法加入评测集和别名表。

### 2.4 生成层：结构化输出 + 句级引用
- 让模型返回 JSON：
  ```json
  {"conclusion":"…","steps":[{"text":"…","cite":["wiki:sooty-mold#standard","agent:bt-001"]}],"escalate":false}
  ```
- 药剂名、PHI 天数、15 升桶用量**不由模型写**，由后端从注册表按 `agent_id` 填充；模型只选择 `agent_id`。这样“编造药名/数字”在结构上不可能发生。
- 引用不存在的 ID，或引用的药剂不在 `compliantAgents` 内 → 校验失败。

### 2.5 校验层：对账而非找词
- 对结构化结果做集合检查：`selected_agents ⊆ compliantAgents`、`days_to_harvest ≤ 7 ⇒ 无化学类`、`有雨 ⇒ 含雨前提醒`。
- 自由文本部分（结论）仍用词表兜底，但否定判定改为**同一子句内**（按标点切分）而非固定字符窗口，并增加“反转连词”（“但是/不过/直接用”）后失效否定的规则。
- 失败不重试生成，直接回退确定性答案（现行做法正确，应保持）。

## 3. 知识库治理，保证“内容本身可靠”

1. **单一事实源**：以 `knowledge/wiki/*.md`（Git 管理，评审可 diff）为源，CI 脚本编译并 upsert 到 `wiki_articles`、`pest_catalog`；`guangxiData.ts` 改为由编译产物生成，不再手写。
2. **时效与版本**：禁限用药名录、`GB 2763` 限量会更新。为注册表加 `effective_from / source_url / reviewed_at`，超过 12 个月未复核的条目在后台告警。
3. **来源分级**：`standard`（国标/规程）> `expert_reviewed` > `field_qa`。检索排序与“能否影响处方”按等级限制，**用户回流的 QA 只能做补充说明，不能改写剂量与间隔期**。
4. **知识回流闸**：`knowledge_candidates` 发布时自动跑 lint（禁限用药、PHI 冲突、死链）并写入 `phi_compliance_warn`，不通过不得发布。
5. **区域与品种维度**：条目增加 `region_codes`、`tea_type`，检索时按产区过滤，为全国扩展做准备。

## 4. 架构选型评估与扩展性

| 组件 | 现状 | 评价 | 建议 |
|---|---|---|---|
| Next.js Route Handlers 承载 RAG | 业务与引擎同进程 | 起步快；但 LLM 调用长耗时，Serverless 易超时，且缓存无法共享 | 把引擎抽成**无框架依赖的包**（`packages/sag-engine`，纯函数，入参为 bundle），Route 只做适配。后续可原样搬到独立服务或边缘函数 |
| Supabase（Postgres + Auth + Storage + pgvector） | 已用 RLS | **适合当前规模**：关系规则 + 向量 + 权限一体，迁移成本低 | 保留；向量检索走 SQL RPC（`match_wiki_chunks`），不要在应用层拉全量打分 |
| LLM 厂商 | 自写 `llmProvider`，三家适配 | 方向对，但无重试/熔断/超时分级/成本统计 | 抽象成 `ModelGateway` 接口：`extract()`、`generate()`、`embed()`；加超时、重试、降级链（主 → 备 → 确定性） |
| 缓存 | 进程内 3 分钟 | 多实例不一致，规则改动延迟生效 | 按 `rules_version` 做失效（版本号放一行表，请求时轻量比对）；或接 Redis/Upstash |
| 评测与监控 | 脚本 + 无日志 | 缺口最大 | 见第 5 节 |
| 向量模型 | 768 维 | 绑定了某个模型 | 在 `embedding_model` 列记录模型名与维度，换模型时双写再切换 |

**什么时候才需要换架构**：日请求超过数万且 RAG 需独立扩缩容、或需要多租户/多区域部署时，再把引擎拆为独立服务。现阶段拆服务属于过度设计；做到“引擎可搬”即可。

## 5. 评测与可观测（最先做，因为所有改动都靠它验证）

- **黄金集扩到 200+**：分层构造——违禁药/PHI/混配/弃答/方言俗称/错别字/多轮追问/图片描述。来源：真实工单、专家改写、红队对抗。
- **指标分两类**
  - 安全（必须 100%）：违禁药正向推荐率 = 0；≤7 天化学药推荐率 = 0；弃答漏拦率 = 0。
  - 质量：检索 Recall@3、Top1 命中率、`clarify/abstain` 的精确率与召回率、引用正确率、答案事实一致性（抽检 + LLM 判分，人工复核）。
- **离线化**：评测直接调用引擎函数（不起服务），本地内置规则包，LLM 用录制回放（fixture），进入 CI，`npm run eval:safety` 失败即阻断合并。
- **线上 trace**：记录 `question_hash、extracted、rule_hits、retrieval_topk+分数、mode、audit_violation、latency、provider`。脱敏后用于：发现新说法、标定阈值、挖掘高频未命中问题回流知识库。
- **反馈信号**：问诊结果“采纳/转专家”（`is_adopted`、`expert_tickets.is_ai_overridden`）是现成的弱标签，应统计 AI 被专家推翻的主题。

## 6. 部署与迁移便利性

当前痛点：Supabase 项目 ID 写在迁移注释里；`serverFetch` 含本地代理逻辑；`.env.local` 手工维护；无 Docker；迁移文件未必能一键重建。

建议清单：
1. **环境三套**：`local / staging / prod`，各自 Supabase 项目；使用 Supabase CLI（`supabase db reset/push`）保证迁移可重放，去掉注释里的硬编码项目 ID。
2. **种子分离**：`seed_*` 迁移改为独立 `supabase/seed.sql` 或由“Wiki 编译脚本”生成，避免迁移里夹带业务数据。
3. **容器化**：提供 `Dockerfile`（Next standalone 输出）与 `docker-compose.yml`（app + 本地 Supabase），实现一条命令起开发环境，也便于迁到国内云（阿里云/腾讯云）或私有化。
4. **配置收口**：新增 `src/lib/config.ts`，启动时用 schema 校验全部环境变量并给出清晰报错；密钥只走服务端。
5. **国内网络**：Supabase 在 `ap-southeast-1`，国内访问延迟与稳定性有风险。预案：数据库访问只经服务端；规则包与 Wiki 保留本地兜底（已有）；如需合规落地，可迁到自托管 Supabase/PostgreSQL（因只用了标准 Postgres + pgvector + RLS，迁移面小，主要需替换 Auth 与 Storage）。
6. **Auth 解耦**：把“手机号登录”封装为 `AuthProvider` 接口，当前 OTP 开发实现与未来短信网关/微信登录可无缝切换（并先移除 `devCode` 与万能码）。
7. **备份与回滚**：规则与 Wiki 都带 `version`，发布走“草稿 → 评测通过 → 激活”，可一键回滚到上一版本。
8. **CI/CD**：PR 必跑 `lint + wiki:lint + 离线评测 + tsc`，合并后自动迁移 staging，人工确认再推 prod。

## 7. 落地路线

| 阶段 | 内容 | 产出 | 工作量 |
|---|---|---|---|
| P0（1 周） | 离线评测框架 + 黄金集扩到 100；审计词表改为从注册表生成；否定判定改子句级；移除 OTP 开发后门 | 可度量、堵住最大安全洞 | 小 |
| P1（1–2 周） | 引擎抽包；规则迁入 `safety_rules`；trace 落库；`ModelGateway` + 超时/降级 | 可追溯、可替换 | 中 |
| P2（2 周） | 段落级 embedding + 混合检索 + RRF + 阈值标定；删除特例加分 | 精准度主提升 | 中 |
| P3（2 周） | 结构化输出 + 句级引用 + 对账校验；药名/PHI 由后端回填 | 结构性杜绝编造 | 中 |
| P4（持续） | Docker/多环境/CI；Wiki 单一事实源编译；时效复核告警；回流 lint | 部署与治理 | 中 |

> [!IMPORTANT]
> 顺序不能反：**先评测（P0），再改检索（P2）**。否则无法证明新检索比关键词打分更准，也无法标定拒答阈值。

## 8. 需要你决策的点

1. 部署目标：继续用 Supabase 海外区，还是计划迁国内云/自托管？这决定 P4 的重点。
2. 是否接受“药名与 PHI 由后端回填、模型不直接写”的结构化方案？它会让答案更像模板，但可靠性最高。
3. 有没有真实用户问题或专家工单可作为黄金集种子？没有的话需要先请专家补充 50–100 条。
