# 茶园卫士 · TeaGuard v0.4.0 全栈数据流与存储架构文档

> **版本定位**：打通「浏览免登 + 提问强注册」准入边界、Supabase 云端持久化存储，以及「农技专家接单 → 待审知识候选池 → 植保主审发布入库」的数据飞轮闭环。

---

## 1. 核心业务规则（Locked Rules）

1. **浏览免登 vs 提问强注册拦截**
   - **公开只读层（免登录、零写库开销）**：实时县域气象浏览、「常见病虫」当季视频与对照图卡、首页 2 个静态症状演示模板（纯前端静态体验，不写入云端数据库）。
   - **实名写入层（强制注册登录并绑定 `user_id`）**：真实拍照初诊、短视频上传初诊、语音口述症状、右下角「求助」对话与专家派单、新增茶园片区、查看「我的」农事台账。
2. **不可变农事快照（Immutability）**
   - `diagnosis_sessions` 在生成处方时刻完整冻结 48h 气象快照（`env_snapshot`）与 1-2-3 行动处方快照（`report_snapshot`），后续线上知识库药剂调整不影响历史处方责任留痕。
3. **有机茶园纯档案标签**
   - `tea_plots.is_organic_certified` 仅作为片区档案标识（`有机：有 / 无`）展示于片区栏与专家工单，不与化学农药屏蔽逻辑硬耦合。
4. **双层隔离「待审知识候选池 → 主审入库」**
   - 接单专家（`expert`）回复工单后，解答草稿仅写入隔离表 `knowledge_candidates`（`pending_review`），若推翻 AI 初诊自动打标 `vision_hard_case`，含高风险药剂词自动打标 `phi_compliance_warn`；
   - 仅植保主审专家（`chief_reviewer`）可审批发布写入正式 `rag_knowledge_chunks`（支持一键撤回下架），`/api/rag` 实时检索生效。

---

## 2. 数据库与存储分层清单

- **PostgreSQL + `pgvector`（Supabase）**：承载 `users`、`tea_plots`、`media_assets`、`diagnosis_sessions`、`consult_conversations`、`consult_messages`、`expert_tickets`、`pest_catalog`、`pest_relations`、`video_tutorials`、`rag_knowledge_chunks`、`knowledge_candidates` 共 12 张关系与向量表，全表启用 RLS 与外键索引。
- **Supabase Storage 分桶隔离**：
  - `public-edu`（公开桶）：标准病虫对照图与平台大字幕教学短视频；
  - `private-user`（私有桶）：茶农上传的病叶原图、短视频与语音，仅本人与农技专家通过签名 URL 可读。
- **端侧弱网只读缓存**：登录后在浏览器缓存最近 20 条处方副本，茶山断网仍可离线翻阅历史指导。
