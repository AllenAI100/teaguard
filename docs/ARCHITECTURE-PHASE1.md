# 第一阶段（Demo）架构说明

> 原则：只做能演示的最小闭环；但把"以后一定会换的东西"提前隔离成接缝，换的时候不动主流程。

## 1. 第一阶段范围

**做**
- 拍照/描述 → 初诊 → 追问采茶期 → 双护栏处方（已有）
- 咨询问答：规则闸 → Wiki 检索 → （可选）LLM 措辞 → 答案审计（已有）
- 无任何云 Key 也能完整演示（确定性兜底路径）
- 离线评测 `npm run eval:offline`，每次改规则/知识库都跑

**不做（明确推迟）**
- 向量检索 / 百炼知识库 / LLM 路由
- 业务库迁国内云、短信登录、OSS
- 规则入库（`safety_rules` 表）、trace 落库、结构化输出
- 全国多产区

## 2. 数据流

```mermaid
flowchart LR
  Q[问题] --> R[/api/rag/]
  R --> L[Loader: 取知识包]
  L --> E[Engine 纯函数: 规则闸 + 检索 + 确定性答案]
  E -->|拦截/弃答| A[直接返回]
  E -->|放行且有 Key| M[llmProvider 措辞]
  M --> U[auditGeneratedAnswer]
  U -->|通过| A
  U -->|违规| D[回退确定性答案]
  E -->|无 Key| D
```

## 3. 第一阶段必须定下来的 4 个接缝

| 接缝 | 现在的形态 | 以后替换成 | 为什么现在就定 |
|---|---|---|---|
| **知识包**（`SagWikiBundle`） | `npm run kb:build` 从 `knowledge/` 编译为 `src/data/generated/kb-bundle.json`（带内容哈希版本）；`sagWikiLoader.ts` 默认直接读编译包，仅可选叠加云端专家 QA | 扩展多产区包或按需切外置对象存储 | 引擎只认 bundle，RAG 核心彻底与业务库解耦，零外部依赖 |
| **纯引擎**（`sagWikiEngine.ts`） | 零 IO、无框架依赖、静态导入编译包 | 抽成独立包 / 服务 | 离线评测和跨云迁移都靠它可独立运行；已完成 |
| **模型调用**（`llmProvider.ts`） | 三厂商适配，路由是唯一调用方 | `ModelGateway`（超时、降级、LLM 路由） | 只要保持"只有 route 调用模型"，后续加路由不动引擎 |
| **业务数据访问**（`teaDbClient.ts`） | 浏览器直连 Supabase | 服务端 API + 国内 RDS | 它是唯一直接碰库的文件；上线前整体替换，页面组件不用改 |

## 4. 本轮已落地的改动（均为小改，无新依赖）

1. 引擎与 Supabase 解耦：`loadSagWikiBundle` 移到 [sagWikiLoader.ts](../src/lib/sagWikiLoader.ts)，引擎新增 `getLocalSagWikiBundle()`。
2. 审计词表由 `pesticide_registry` 自动派生（禁用词、临近采茶的化学/矿物药、按 PHI 对比实际天数），仅"注册表外药剂"保留静态清单 `OFF_WHITELIST_AGENT_TERMS`。
3. 否定判断改为**子句级**：否定词必须与药名在同一子句，且中间没有"但是/可以/直接"等转折；拿不准一律判违规并回退确定性答案。
4. 离线评测：23 条黄金用例 + 14 条审计夹具，全部通过；`tsc` 通过。
5. 知识包编译解耦：药剂注册表与混配禁忌表抽离至 `knowledge/registry/*.json`，新增 `npm run kb:build`（[build-kb.mjs](../scripts/build-kb.mjs)）编译生成带内容哈希版本号的 [kb-bundle.json](../src/data/generated/kb-bundle.json)，[sagWikiEngine.ts](../src/lib/sagWikiEngine.ts) 去掉了运行时 `fs` 扫描与手写药剂表，核心问答零数据库依赖。

## 5. Demo 阶段已知限制（有意保留）

- **OTP 登录仍是演示态**（返回 `devCode`、万能码 `888888`）。Demo 需要免短信登录，所以先保留；**公网部署前必须替换**。
- 检索仍是关键词打分，对 18 篇词条够用；词条超过约 150 篇或评测显示召回不足再升级。
- 两条用例（WIKI-02/04）原本依赖模型在答案里说出病虫名，离线版改为把界面会显示的"匹配词条名"一并计入。

## 6. 下一步（按需，不急）

1. 跑一遍 Demo，确认无 Key 路径与有 Key 路径体验。
2. 往评测集里补真实问法（每次发现误答就加一条）。
3. 需要时再做：LLM 路由检索 → 国内部署（RDS + OSS + 短信）。