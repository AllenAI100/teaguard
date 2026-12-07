# 茶园卫士 · TeaGuard v0.4.0 全栈数据流与存储架构文档（PRD & Schema）

> **版本定位**：打通「浏览免登 + 提问强注册」准入边界、Supabase 云端持久化存储，以及「农技专家接单 → 待审知识候选池 → 植保主审发布入库」的受控数据飞轮闭环。  
> **前置文档**：[PRD-v0.2.md](./PRD-v0.2.md)（人机协同与短视频交互） · [PRD-v0.3.md](./PRD-v0.3.md)（真实 VLM、RAG 与实时气象接入）

---

## 1. 全场景用户行为与数据流全景

系统遵循 **「前端极度克制，后台自动拼装与严守红线」** 原则，围绕茶农在田间的真实动作分为 5 层流转：

```mermaid
flowchart TD
    subgraph L0["0. 身份与权限准入层（浏览开放 · 提问强注册）"]
        G1["未登录游客：开放只读浏览（实时气象 / 当季常见病虫与视频 / 首页静态演示样板）"]
        G2["提问强注册拦截：手机号免密验证码 / 微信预留授权（生成唯一实名 user_id）"]
    end

    subgraph L1["1. 田间行为采集层（已登录茶农）"]
        A1["拍照 / 相册上传病叶图"]
        A2["上传茶园短视频 / 口述症状（支持编辑修正）"]
        A3["点右下角「求助」向 AI 茶博士提问或转专家"]
    end

    subgraph L2["2. 环境与农事上下文拼装层"]
        B1["端侧图片压缩 / 视频关键帧提取 / 私有桶签名上传"]
        B2["常驻茶园片区关联（含「有机:有/无」纯档案标识）"]
        B3["Open-Meteo 产区未来 48h 降雨概率与温湿度快照"]
        B4["自然月份时令先验 + 茶农点选距下次采茶天数"]
    end

    subgraph L3["3. AI 初诊、混合知识库与硬护栏层"]
        C1["视觉大模型 VLM（客观症状提取 + Top-2 疑似病虫召回）"]
        C2["植保主知识图谱（病虫-症状-关联边-分级药剂-PHI安全间隔期）"]
        C3["云端主审知识库 + 图谱混合 RAG（农技解答与实拍视频联动召回）"]
        C4["确定性双安全护栏引擎（采前7天硬屏蔽化学药 + 48h中雨暂缓喷雾）"]
    end

    subgraph L4["4. 专家协同与双层隔离知识回流层"]
        D1["结构化病情转诊工单 expert_tickets（免茶农重复描述）"]
        D2["农技专家工作台（人工确诊 / 防治指导 / 随单挂载实操视频）"]
        D3["「我的」云端处方与工单档案（支持弱网离线只读缓存）"]
        D4["待审知识候选池 knowledge_candidates（隔离草稿，不直改线上库）"]
        D5["植保主审审核台（chief_reviewer 核验 PHI 无误后一键发布或撤回）"]
    end

    G1 -.->|"点击真实拍照/视频/语音/求助/我的"| G2
    G2 --> A1 & A2 & A3
    A1 & A2 & A3 --> B1 --> B2 --> B3 --> B4
    B4 --> C1 --> C2 --> C4
    B1 & C2 --> C3
    C3 -->|"转人工看图"| D1
    C4 -->|"对处方存疑转人工"| D1
    C4 -->|"冻结气象与处方快照"| D3
    D1 --> D2
    D2 -->|"专家回复同步"| D3
    D2 -->|"自动抽取纠偏样本与新QA草稿"| D4
    D4 -->|"主审复核发布"| D5 -->|"写入 rag_knowledge_chunks 实时生效"| C3
```

---

## 2. 已锁定的 4 项核心业务与安全规则

1. **浏览免登 vs 提问强注册拦截（P0）**
   - **公开只读层（零数据库写开销）**：查看顶部产区天气、浏览「常见病虫」当季视频与对照图卡、点选首页 2 个静态演示模板（纯前端静态体验，不写入云数据库）。
   - **实名写入层（数据库 `user_id NOT NULL` 强约束）**：真实拍照、短视频上传、语音口述、打开「求助」对话或派单、新增茶园片区、访问「我的」档案，均须先完成注册登录，杜绝匿名临时账号合并冲突。
2. **历史处方与气象快照不可变（Immutability）**
   - `diagnosis_sessions` 在处方生成当刻冻结 `env_snapshot`（当时 48h 降雨预报）与 `report_snapshot`（当时展示的 1-2-3 步骤与药剂列表）。后续线上图谱调整配比或天气变化，绝不篡改历史农事台账记录。
3. **有机茶园标识纯档案化**
   - `tea_plots.is_organic_certified` 与工单 `is_organic_plot` 仅作为片区档案标签展示（`有机：有 / 无`），不与化学农药屏蔽逻辑硬耦合，尊重实际生产中有机专用允许投入品的业务细分。
4. **双层隔离「待审知识候选池 → 主审入库」（P0）**
   - 接单专家（`expert`）回复工单后，解答仅写入隔离表 `knowledge_candidates`（`review_status = 'pending_review'`）：若 `expert_pest_id != ai_top1_pest_id` 自动标为 `vision_hard_case`（黄金视觉纠偏样本）；若提及高风险化药词自动标 `phi_compliance_warn = true`；
   - 仅具备 `chief_reviewer`（或 `admin`）角色的主审专家可将候选条目审批发布至线上 `rag_knowledge_chunks`，且保留 `published_chunk_id` 支持一键撤回下架。

---

## 3. 五层存储策略与数据表字典

### 3.1 存储分层策略
1. **端侧只读离线缓存（`localStorage`）**：仅缓存已登录用户最近 20 条处方副本与产区偏好，保障茶山无信号时仍可翻阅历史处方。
2. **服务端热点缓存（内存缓存）**：缓存县域 48h 实时气象（10～15 分钟 TTL）与登录验证码（5 分钟 TTL），拦截高频重复外部请求。
3. **关系、图谱与向量合一主库（Supabase PostgreSQL + `pgvector`）**：单库统一承载业务事务表、JSONB 快照、三元组关联表与 RAG 知识块，全表开启 RLS 行级安全策略并为所有外键建立索引。
4. **公私分桶对象存储（Supabase Storage）**：
   - `public-edu`（公开桶）：标准病虫对照大图与平台教学短视频；
   - `private-user`（私有桶）：农户上传的病叶原图、短视频与语音，按 `{user_id}/` 目录隔离，仅上传者本人与农技专家通过短期签名 URL 可读。

### 3.2 核心数据库表清单（共 12 张表）

| 业务域 | 表名 | 主键 | 核心职责与关键约束 |
| :--- | :--- | :--- | :--- |
| **身份与空间域** | `public.users` | `id (uuid)` | 关联 `auth.users`（级联同步触发器），统一管理 `farmer` / `expert` / `chief_reviewer` / `admin` 角色 |
| | `public.tea_plots` | `id (uuid)` | 实名茶农常驻片区表（含面积、品种说明及纯展示用的 `is_organic_certified` 标签） |
| **问诊与工单域** | `public.media_assets` | `id (uuid)` | 私有/公开媒体文件轻量索引表（仅存 `storage_key` 与 EXIF 元数据，不存 Base64） |
| | `public.diagnosis_sessions` | `id (uuid)` | AI 问诊主表，含非空 `user_id`、`env_snapshot`、`report_snapshot`、`phi_guardrail_hit`、`is_adopted` |
| | `public.consult_conversations` | `id (uuid)` | 在线求助会话表，可关联来源问诊单 `source_session_id` |
| | `public.consult_messages` | `id (uuid)` | 求助多轮消息表，记录农户提问、AI 茶博士回答及命中的 `rag_trace` 引用链 |
| | `public.expert_tickets` | `id (uuid)` | 农技专家复核工单表（单号 `TG-YYYYMMDD-XXXX`），记录 `expert_pest_id` 与 `is_ai_overridden` 纠偏标记 |
| **知识与主审域** | `public.pest_catalog` | `id (varchar)` | 12 类核心病虫主表（含季节标签 `seasons[]`、典型症状与分级防治 JSONB） |
| | `public.pest_relations` | `id (uuid)` | 知识图谱关联边表（`易混淆` / `易诱发` / `常伴发`），支持双向图谱查询 |
| | `public.video_tutorials` | `id (varchar)` | 大字幕实拍短视频元数据、主讲专家与时间轴字幕表 |
| | `public.rag_knowledge_chunks` | `id (uuid)` | 线上正式 RAG 知识块表（含 `vector(768)` 向量列与 `is_active` 上下架开关） |
| | `public.knowledge_candidates` | `id (uuid)` | **待审知识候选池隔离表**（`pending_review` / `published` / `archived`，双向关联来源工单与发布块 ID） |

---

## 4. 迁移脚本与权限安全核验

- 完整 DDL、触发器、RLS 策略与存储桶定义位于：[20261128120000_init_teaguard_v04_schema.sql](../supabase/migrations/20261128120000_init_teaguard_v04_schema.sql)
- 12 类病虫、图谱关系、教学视频与基础安全规范种子数据位于：[20261128120500_seed_pest_knowledge_and_videos.sql](../supabase/migrations/20261128120500_seed_pest_knowledge_and_videos.sql)
- **RLS 安全要点**：
  - 严禁使用已弃用的 `auth.role()` 或用户可篡改的 `user_metadata` 做鉴权；
  - 统一通过非暴露 `private.current_user_role()`（`SECURITY DEFINER` + `set search_path = ''`）结合 `(select auth.uid())` 进行行级隔离，已通过 Supabase Security Advisors **0 告警**校验。
