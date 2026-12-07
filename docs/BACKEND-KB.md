# TeaGuard 后端知识库（v0.4.0 + SAG/Wiki）

> 基于源码梳理，路径均相对仓库根目录。后端 = Next.js Route Handlers（`src/app/api/*`）+ `src/lib/*` 引擎 + Supabase（Postgres / Auth / Storage）+ `knowledge/` 本地 Wiki。

## 1. 架构总览

```mermaid
flowchart LR
  C[前端 Tab/抽屉] --> D[/api/diagnose/]
  C --> R[/api/rag/]
  C --> A[/api/auth/otp, me/]
  C --> W[/api/weather/]
  C --> T[/api/tts/]
  D --> V[llmProvider: VLM 初诊]
  R --> S[sagWikiEngine: 规则+Wiki 评估]
  S -->|可放行| L[llmProvider: 受约束生成]
  L --> AU[auditGeneratedAnswer 事后审计]
  S -->|拦截| DET[确定性答案]
  S <--> SB[(Supabase)]
  S <--> KW[knowledge/wiki 本地兜底]
  C --> DE[decisionEngine: 三步处方 + 双护栏]
```

核心思想：**LLM 只是可选的“措辞层”，安全结论由确定性规则与审计决定**，任何外部依赖失败都有本地兜底。

## 2. API 路由

| 路由 | 方法 | 职责 | 兜底 |
|---|---|---|---|
| `/api/diagnose` | POST | 图片/语音 → VLM 提取症状标签 + Top-2 疑似，经 `enrichSuspect` 对齐本地 12 种病虫 ID | 无 Key 或失败 → `local-demo` 场景 |
| `/api/rag` | POST | 咨询问答，见第 4 节流水线 | Wiki 确定性拼装 `deterministic-wiki` |
| `/api/auth/otp` | POST `send`/`verify` | 手机号验证码 → 派生内部邮箱密码 → Supabase 登录/自动注册，首登写入默认茶园 | — |
| `/api/auth/me` | GET | 当前会话与 `public.users` 资料 | — |
| `/api/weather` | GET | 产区 48h 气象 | 见文件 |
| `/api/tts` | POST | 云端神经语音（DashScope/OpenAI 兼容/Gemini） | 前端端侧 TTS |
| `/api/status` | GET | 当前 VLM 厂商与气象源状态 | — |

## 3. 核心模块（`src/lib`）

| 文件 | 作用 |
|---|---|
| [llmProvider.ts](../src/lib/llmProvider.ts) | 厂商探测 `dashscope \| gemini \| openai \| none`（`TEAGUARD_AI_PROVIDER` 可强制）；`runVlmVisionDiagnosis`（识图 JSON 输出）、`runRagConsultCompletion`（带检索上下文的问答） |
| [sagWikiEngine.ts](../src/lib/sagWikiEngine.ts) | **后端核心（1920 行）**：加载规则包、解析采茶间隔、药剂识别、禁限用/PHI/混配冲突检测、Wiki 评分与反链扩展、三级置信度、答案审计 |
| [decisionEngine.ts](../src/lib/decisionEngine.ts) | `generateDecisionReport`：确认病虫 + 采茶窗口 + 降雨 → 农残护栏、气象护栏、1-2-3 步处方与播报稿 |
| [knowledgeRag.ts](../src/lib/knowledgeRag.ts) | 本地病虫图谱分块 + 二元组（bigram）关键词检索 + 本地兜底回答（旧版 RAG，逐步被 SAG/Wiki 取代） |
| [serverFetch.ts](../src/lib/serverFetch.ts) | 代理感知的服务端 fetch，Supabase 客户端使用，代理不可用回退原生 fetch |
| `supabase/server.ts` / `client.ts` / `teaDbClient.ts` | SSR（cookie）与浏览器 Supabase 客户端 |
| [ttsClient.ts](../src/lib/ttsClient.ts) | 浏览器端播放与端侧语音回退 |

## 4. `/api/rag` 安全流水线（最关键）

1. `loadSagWikiBundle()`：并行读取 `pesticide_registry`、`agent_incompatibility`、`wiki_articles(is_active)`、`rag_knowledge_chunks`（最近 20 条已发布）；**3 分钟内存缓存**；任一为空/失败 → 本地镜像（`knowledge/wiki/*.md` + 内置药剂表）。
2. `evaluateSagWikiQuery()`：
   - `parseDaysToHarvest` 抽取距采茶天数；`findMentionedAgents` 做药剂别名对齐；
   - 命中**禁限用药** → 拦截；PHI 超限药剂 → `phiBlockedAgents`；`detectMixingConflicts` 查混配矩阵；
   - `scoreWikiArticles` 取 Top3，并沿 `backlinks` 展开因果文章（如 煤污病 → 刺粉虱）。
3. 三级置信度 `ConsultConfidenceLevel`：`grounded`（可调 LLM）/ `clarify`（先鉴别，不开化学药方）/ `abstain`（转专家）。
4. 弃答原因 `AbstainReasonCode`：`phytotoxicity_or_drift`、`root_or_fertilizer_crisis`、`unregistered_or_folk_agent`、`multi_agent_cocktail`、`no_knowledge_match`。
5. `bypassLlm = true` 时**绝不调用 LLM**，直接返回确定性答案并带 `requiresExpertEscalation`。
6. 否则调 LLM（注入 `structuredPromptContext`），再经 `auditGeneratedAnswer`：
   - 术语脱敏（RAG/SAG/VLM/EXIF → 植保智库等，对应 UI 规则）；
   - 禁限用药词表，**前后窗口无否定词即判违规**；
   - 距采茶 ≤7 天，正向出现化学药剂词即违规；
   - 违规 → 回退 `deterministicAnswer`（`mode: audit-fallback`）。

响应 `mode` 取值：`sag-deterministic` / `abstain-gate` / `live-sag-wiki` / `audit-fallback` / `deterministic-wiki`。

## 5. 数据模型（Supabase，4 个迁移）

迁移：`20261128120000_init_teaguard_v04_schema`、`…120500_seed_pest_knowledge_and_videos`、`20261201130000_init_sag_and_llm_wiki`、`…130200_seed_sag_registry`、`…130500_seed_wiki_articles`。

```mermaid
erDiagram
  users ||--o{ tea_plots : owns
  users ||--o{ diagnosis_sessions : creates
  tea_plots ||--o{ diagnosis_sessions : at
  diagnosis_sessions ||--o{ consult_conversations : source
  consult_conversations ||--o{ consult_messages : has
  diagnosis_sessions ||--o{ expert_tickets : escalates
  expert_tickets ||--o{ knowledge_candidates : yields
  knowledge_candidates ||--o| rag_knowledge_chunks : publishes
  pest_catalog ||--o{ pest_relations : source
  pest_catalog ||--o{ video_tutorials : has
  pest_catalog ||--o{ wiki_articles : documents
  pesticide_registry ||--o{ agent_incompatibility : conflicts
```

| 分层 | 表 | 说明 |
|---|---|---|
| 用户 | `users`（枚举角色 `farmer/expert/chief_reviewer/admin`）、`tea_plots` | `users.id` = `auth.users.id`；预留 `wechat_openid` |
| 静态知识 | `pest_catalog`（12 种，`symptoms`/`control_plan` JSONB）、`pest_relations`（易混淆/易诱发/常伴发）、`video_tutorials` | 公开只读 |
| 动态知识 | `rag_knowledge_chunks`（`source_type`: pest_graph/policy_rule/video_caption/approved_expert_qa；含 `vector(768)` 但引擎当前未用向量检索） | 仅主审可写 |
| SAG 规则 | `pesticide_registry`（PHI、次数、稀释、`is_banned_on_tea`）、`agent_incompatibility`（`strictly_forbidden`/`interval_required`） | 公开读，评审写 |
| Wiki | `wiki_articles`（slug、反链、四段正文、引用、`version`） | 公开读，评审写 |
| 业务 | `diagnosis_sessions`（`env_snapshot`、`report_snapshot` 不可变快照，护栏命中标记）、`consult_*`、`media_assets` | 本人 + 员工可见 |
| 人机协同 | `expert_tickets`（pending→replied→closed）、`knowledge_candidates`（pending_review→published/archived，`phi_compliance_warn`） | 员工可见 |

**权限（RLS 全开）**：`private.current_user_role()`（security definer）判角色；农户仅访问自己数据；专家接单；仅 `chief_reviewer/admin` 可发布知识与改规则；Storage 桶 `private-user` 按 `auth.uid()` 目录隔离。Auth 触发器自动确认 `@auth.teaguard.internal` 邮箱并同步 `public.users`。

## 6. 本地 Wiki（`knowledge/`）

- 结构：`raw/`（不可变原始资料）、`wiki/pests`（12 条）、`wiki/disorders`（2）、`wiki/playbooks`（4：采前红线、封园、雨季抢晴、混配禁忌）。
- 词条契约见 [SCHEMA.md](../knowledge/SCHEMA.md)：Frontmatter（slug / article_type / aliases / backlinks / standard_citation / expert_source）+ 固定四段（速认结论、标准依据、农艺师经验、避坑警示）。
- 质量闸：`npm run wiki:lint`（死链、结构、禁限用药正向推荐）；`npm run eval:safety`（SAG/Wiki 安全回归评测）。
- 知识回流：问诊 → 专家工单 → `knowledge_candidates` → 主审发布为 `rag_knowledge_chunks`（`approved_expert_qa`）→ 下次检索可用。

## 7. 配置

`.env.example`：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`、`TEAGUARD_OTP_HMAC_SECRET`、`TEAGUARD_AI_PROVIDER`、`DASHSCOPE_*` / `GEMINI_*` / `OPENAI_*`、`TTS_*`。

## 8. 发现的风险与待办

> [!WARNING]
> 以下均来自源码阅读，上线前需处理。

1. **OTP 仅为开发态**：`/api/auth/otp` 的 `send` 响应直接返回 `devCode`，`verify` 接受万能码 `888888`；验证码存放于进程内存 `otpStore`（多实例/重启失效）；HMAC 密钥缺省回退到硬编码值。任何人知道手机号即可登录该账号。
2. **审计词表与 Wiki 规范不一致**：`auditGeneratedAnswer` 的禁用词含 `多菌灵/甲维盐/阿维菌素`，请与 `pesticide_registry` 实际 `is_banned_on_tea` 数据核对，避免两处漂移（建议由注册表生成词表）。
3. **否定词窗口判定较粗**：前 18/后 12 字符内出现“不/禁”即放行，存在误放行可能（如“不要等，直接用氰戊菊酯”）。
4. **向量列未使用**：`embedding vector(768)` 无写入与检索逻辑，当前为关键词/评分检索，需决定是否接入或删除。
5. **缓存与一致性**：规则包 3 分钟内存缓存，评审改规则后最长 3 分钟生效；多实例各自缓存。
6. **双份知识源**：`guangxiData.ts`（本地 12 种）、`pest_catalog`、`knowledge/wiki` 三处并存，需确定唯一事实源与同步脚本。
7. 缺少 `/api/*` 的限流与入参校验（如图片大小、`question` 长度）。
