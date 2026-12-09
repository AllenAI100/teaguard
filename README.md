# 茶园卫士 · TeaGuard

<p align="center">
  <img src="./public/images/teaguard_logo_framed_one_bud_one_leaf.jpg" alt="茶园卫士 TeaGuard Logo" width="96" />
</p>

<p align="center">
  <strong>懂茶山，守红线，护一杯无农残放心茶。</strong><br />
  一套使用 <strong>Antigravity + Google Stitch</strong> 从 0 到 1 构建的高品质移动端全栈 AI 实战开源范本
</p>

<p align="center">
  <a href="https://teaguard-rust.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-%E7%AB%8B%E5%8D%B3%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-2D5A27.svg" alt="Live Demo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-2D5A27.svg" alt="License: MIT" /></a>
  <a href="https://github.com/AllenAI100/teaguard/actions/workflows/ci.yml"><img src="https://github.com/AllenAI100/teaguard/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-1B261B.svg" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-2D5A27.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/Workflow-Antigravity%20%2B%20Stitch-2D5A27.svg" alt="Antigravity + Stitch" />
  <a href="./docs/VIDEO-GUIDE.md"><img src="https://img.shields.io/badge/Tutorial-YouTube%20%26%20X%20%E4%BC%B4%E5%AD%A6%E5%9C%B0%E5%9B%BE-D97706.svg" alt="Video & X Guide" /></a>
</p>

<p align="center">
  <a href="https://teaguard-rust.vercel.app"><strong>🌐 在线体验成品 Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://stitch.withgoogle.com/projects/18298041574031853890"><strong>🎨 一键 Remix 8 屏 Stitch 设计稿</strong></a>
  &nbsp;·&nbsp;
  <a href="./docs/VIDEO-GUIDE.md"><strong>🎬 视频 &amp; X 伴学地图</strong></a>
  &nbsp;·&nbsp;
  <a href="./docs/REUSE-PROMPT.md"><strong>🛠️ 10 分钟复用提示词</strong></a>
</p>

---

## 为什么开源这个项目？

很多新手在用 AI 写产品时，容易做出千篇一律、充满“AI 塑料感”的粗糙界面，或是把所有业务逻辑全赌在大模型自由发挥上，一到真实场景就翻车。

**TeaGuard（茶园卫士）** 不仅是一款面向一线茶农的病虫害多模态诊断与农残双护栏应用，更是一份**完整保留了设计系统、AI 规则、Skills、渐进式 PRD、Git 版本演进史与离线安全评测**的开源工程范本：

- **告别“AI 味”的完整设计资产**：内置 [.stitch/DESIGN.md](./.stitch/DESIGN.md)、8 屏双向同步映射表 [.stitch/manifest.json](./.stitch/manifest.json) 与严苛的 UI 铁律 [.agents/rules/ui-system.md](./.agents/rules/ui-system.md)。
- **AI 理解 + 确定性安全护栏**：大模型负责视觉初诊与口语理解，采茶前农残红线、违禁药拦截、混配禁忌与 48h 降雨护栏全部由**确定性规则引擎**硬性兜底，并配有全自动离线安全评测套件（`npm run eval:offline`）。
- **零门槛 30 秒跑起来**：默认开启本地零配置演示模式（内置预编译知识包 `kb-bundle.json` 与本地持久化 `demoStore`），**无需申请任何 API Key 或配置数据库**即可体验完整业务流。
- **跟着教程一步步复刻**：提供完整的 [YouTube 视频 & X 长文伴学地图](./docs/VIDEO-GUIDE.md)，对应仓库从 `v0.1.0` 到 `v0.4.0+` 的真实 Git 演进记录。

---

## 8 屏开源 Stitch 设计稿一览

无需安装任何环境，即可直接预览全部 8 个移动端界面；支持 **10 秒一键在线复制到你的 Stitch 账号**，或通过 Antigravity 一句话批量导入（详见 [.stitch/screens/README.md](./.stitch/screens/README.md)）：

<table>
  <tr>
    <td align="center" width="25%">
      <a href="./.stitch/screens/01-diagnosis-home.png"><img src="./.stitch/screens/01-diagnosis-home.png" alt="茶园问诊首页" width="180" /></a><br />
      <sub><b>01 · 茶园问诊首页</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/02-diagnosis-report.png"><img src="./.stitch/screens/02-diagnosis-report.png" alt="双护栏农事处方" width="180" /></a><br />
      <sub><b>02 · 双护栏农事处方</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/03-encyclopedia-list.png"><img src="./.stitch/screens/03-encyclopedia-list.png" alt="常见病虫图鉴" width="180" /></a><br />
      <sub><b>03 · 常见病虫图鉴</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/04-pest-detail-drawer.png"><img src="./.stitch/screens/04-pest-detail-drawer.png" alt="病虫详情与防治" width="180" /></a><br />
      <sub><b>04 · 病虫详情抽屉</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="25%">
      <a href="./.stitch/screens/05-profile-records.png"><img src="./.stitch/screens/05-profile-records.png" alt="我的个人事务区" width="180" /></a><br />
      <sub><b>05 · 我的农事台账</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/06-expert-consult-drawer.png"><img src="./.stitch/screens/06-expert-consult-drawer.png" alt="在线咨询抽屉" width="180" /></a><br />
      <sub><b>06 · 在线求助工作台</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/07-auth-gate-modal.png"><img src="./.stitch/screens/07-auth-gate-modal.png" alt="登录建档弹窗" width="180" /></a><br />
      <sub><b>07 · 登录建档弹窗</b></sub>
    </td>
    <td align="center" width="25%">
      <a href="./.stitch/screens/08-expert-workbench-modal.png"><img src="./.stitch/screens/08-expert-workbench-modal.png" alt="农技专家与主审工作台" width="180" /></a><br />
      <sub><b>08 · 专家与主审工作台</b></sub>
    </td>
  </tr>
</table>

> **把这 8 屏复制到你自己的 Google Stitch 账号：**
> 1. **10 秒极速体验**：直接打开 [TeaGuard 公开 Stitch 项目](https://stitch.withgoogle.com/projects/18298041574031853890) → 点击 **Remix / Duplicate** 复制到你的账号；
> 2. **Antigravity 一句话批量导入（离线兜底）**：Clone 本仓库后，直接对 Antigravity 说 *“在我的 Stitch 账号新建项目，导入 `.stitch/DESIGN.md` 和 `.stitch/screens/` 里的 8 个 HTML 页面”*。

---

## 30 秒零配置快速体验

> **懒得装环境？直接点开在线体验**：👉 **[https://teaguard-rust.vercel.app](https://teaguard-rust.vercel.app)**（免登录浏览图鉴与演示问诊，登录台账/专家工作台通用演示验证码 `888888`）

本地运行环境要求：Node.js `>= 22`（Node `20` 亦可运行）

### 方式一：零配置本地体验（推荐新手第一步）

无需任何 API Key，也无需部署 Supabase，3 条命令即可在本地完整体验前端交互、农残/气象双护栏、18 篇植保 Wiki 确定性问答与专家工作台：

```bash
git clone https://github.com/AllenAI100/teaguard.git
cd teaguard
npm install
npm run dev
```

启动后浏览器打开 `http://localhost:3000` 即可体验。

### 方式二：接入真实多模态 AI 与 Supabase 全栈

如需体验真实病叶 VLM 视觉识图、云端神经语音播报（TTS）与 Supabase 数据库持久化：

```bash
# 复制环境变量模板并按需填入 Supabase / Gemini / 通义千问 DashScope / OpenAI 兼容 Key
cp .env.example .env.local
npm run dev
```

### 内置三角色快速验证账号（演示验证码通用：`888888`）

在登录弹窗可直接点击「一键填入角色」或输入任意 11 位手机号体验完整数据闭环：
- **茶农账号**：`13800138000`（`farmer` · 体验问诊入库、农事台账与提交专家工单）
- **接单专家**：`13900000001`（`expert` · 体验复核工单，提交草稿进入待审知识候选池）
- **主审专家**：`13900000002`（`chief_reviewer` · 体验核验药剂合规性并一键发布至线上知识库）

---

## 如何把这套 Antigravity + Stitch 工作流复用到你自己的项目？

如果你想用 **Antigravity + Google Stitch** 做出同样干净、统一、不跑偏的高品质应用，只需重点参考并复制仓库中的 **4 组核心工程资产**：

| 资产路径 | 作用 | 复用方法 |
| :--- | :--- | :--- |
| [.stitch/DESIGN.md](./.stitch/DESIGN.md) | 机器与人都能读懂的设计系统规范源（色板、字阶、圆角、排版） | 替换为你自己的品牌色与字体体系 |
| [.stitch/manifest.json](./.stitch/manifest.json) | Google Stitch 画布 `screenId` 与 React 组件的 1:1 双向映射表 | 按你的页面清单替换 `screens`，实现设计↔代码原地同步 |
| [.agents/rules/ui-system.md](./.agents/rules/ui-system.md) | 给 Antigravity 立的 UI/交互硬性红线（禁毛玻璃、3 级圆角、禁露技术黑话） | 直接复制到你的 `.agents/rules/`，防止 AI 越改越乱 |
| [.agents/skills/](./.agents/skills/) | 14 个实战 Skills（`stitch-*` 与 `taste-skill`） | 配合 Antigravity 实现设计提取、提示词增强与视觉精修 |

> 完整分步拆解请查看 👉 **[YouTube 视频 & X 长文伴学地图（EP 00 – EP 05）](./docs/VIDEO-GUIDE.md)** · 直接抄提示词开工请看 **[10 分钟复用提示词手册](./docs/REUSE-PROMPT.md)**

---

## 核心产品能力一览

茶农在茶园遇到病虫害时，最怕的不是“找不到药”，而是**误判病虫害、雨前白打药、采茶前误用长残留农药导致农残超标**。TeaGuard 通过 **「拍照/短视频/语音采集 → 视觉初诊与启发式追问 → 农残与气象双护栏校验 → 大白话 1-2-3 行动处方 → 农技专家复核与受控知识回流」** 守住安全底线。

### 1. 顶部茶区切换与 48h 实时农事气象（[TopStatusBar.tsx](./src/components/TopStatusBar.tsx)）
- 支持茶产区定位切换，接入 **Open-Meteo 免 Key 实时气象 API** 拉取未来 48 小时降雨概率、降水量与温湿度，并支持一键切换「模拟中雨演示态」。

### 2. 茶园问诊与双安全护栏（[DiagnosisTab.tsx](./src/components/DiagnosisTab.tsx) & [decisionEngine.ts](./src/lib/decisionEngine.ts)）
- **浏览免登 vs 实名建档**：游客可直接体验静态演示样板；真实拍照、短视频抽帧、可编辑语音口述支持实名归档。
- **三步渐进式决策流**：
  1. **Step 1 视觉初诊**：提取客观症状标签并召回 Top-2 疑似病虫，无 GPS 信息时柔性关联常驻茶园片区（[PlotSelectorBar.tsx](./src/components/PlotSelectorBar.tsx)）。
  2. **Step 2 启发式追问与采茶期确认**：对照自查要点确认对象，必选距下次采茶天数（`3天内` / `4-7天` / `7-15天` / `15天以上`）。
  3. **Step 3 确定性双安全护栏处方**：距采茶 ≤7 天硬性拦截化学合成农药并切换绿色方案；预报中到大雨自动改写首步动作为排湿摘病叶；支持一键复制与语音播报。

### 3. 当季病虫直觉对照与图谱（[EncyclopediaTab.tsx](./src/components/EncyclopediaTab.tsx) & [PestDetailDrawer.tsx](./src/components/PestDetailDrawer.tsx)）
- 面向中老年田间适老化体验，去除了繁琐搜索框与分页器，按自然月份自动推荐当季高发病虫与大字幕实操短视频（[VideoPlayerModal.tsx](./src/components/VideoPlayerModal.tsx)）。
- 内置 12 类核心病虫害（8 虫 4 病），支持 `易混淆 / 易诱发 / 常伴发` 图谱跳转及一键带入问诊核算安全处方。

### 4. 在线求助与确定性植保知识库（[ExpertConsultDrawer.tsx](./src/components/ExpertConsultDrawer.tsx) & [sagWikiEngine.ts](./src/lib/sagWikiEngine.ts)）
- **前置三级安全门控 + 编译期知识包**：将 `knowledge/registry/` 下的 31 条药剂记录、6 条混配禁忌与 `knowledge/wiki/` 下的 18 篇双向链接 Wiki 编译为 [kb-bundle.json](./src/data/generated/kb-bundle.json)，对违禁药、超安全间隔期、混配冲突执行代码级硬拦截与输出审计。
- **L2 农技专家复核与主审工作台**（[RecordsTab.tsx](./src/components/RecordsTab.tsx) & `/expert`）：接单专家回复进入隔离候选池 `knowledge_candidates`，经主审专家核验发布后实时生效。

---

## 视觉体系与设计资产

- **新中式茶园视觉（Plan A 字体混搭）**：
  - 色彩：宣纸米白底（`#F7F5EF`）、茶山深绿（`#2D5A27`）、嫩芽浅绿（`#E8F3E8`），90–95% 中性克制留白；
  - 字体：品牌与主标题采用开源 **霞鹜文楷（LXGW WenKai）**，正文、按钮与指标采用现代无衬线字体 + 等宽数字；
  - 品牌标识：采用符合茶学形态的 **「一芽一叶 · 经典徽章双线盾」**。
- **设计资产源**：
  - Google Stitch 公开设计稿（支持在线预览 / Remix 复制）：[TeaGuard · 茶园卫士（Stitch Project）](https://stitch.withgoogle.com/projects/18298041574031853890)
  - 仓库内置 8 屏高清预览图与 HTML 源码：[.stitch/screens/](./.stitch/screens/README.md)
  - 本地设计规范与双向映射：[.stitch/DESIGN.md](./.stitch/DESIGN.md) 与 [.stitch/manifest.json](./.stitch/manifest.json)

---

## 技术栈与项目结构

- **前端与全栈框架**：Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 3 + Lucide React
- **数据与鉴权底座**：本地零配置 `demoStore`（开箱即用）+ Supabase（PostgreSQL + `pgvector` + RLS + Storage + `@supabase/ssr`）
- **AI 与知识引擎**：多厂商 VLM/LLM 适配层（Google Gemini / 阿里通义千问 DashScope / OpenAI 兼容网关）+ 编译期 SAG/Wiki 确定性安全引擎 + Open-Meteo 48h 气象 API

```text
TeaGuardian/
├── .agents/                             # Antigravity 工程资产（可直接复用到你的项目）
│   ├── rules/ui-system.md               # UI 审美、字阶、圆角与文案禁令铁律
│   └── skills/                          # 14 个实战 Skills（stitch-* & taste-skill）
├── .stitch/                             # Google Stitch 设计系统、8 屏导出源码与双向映射
│   ├── DESIGN.md                        # 语义化设计规范源
│   ├── manifest.json                    # 8 个核心移动端页面 screenId ↔ React 组件映射
│   └── screens/                         # 全部 8 屏高清预览图 (.png) 与可导入静态源码 (.html)
├── knowledge/                           # Git 管理的确定性植保知识库（单一事实源）
│   ├── SCHEMA.md                        # Wiki 词条契约规范
│   ├── registry/                        # 药剂白名单/禁限用表与混配禁忌表
│   └── wiki/                            # 18 篇双向链接病虫害/生理障碍/农事手册
├── scripts/                             # 知识库编译、结构检查与离线安全评测套件
│   ├── build-kb.mjs                     # 编译生成 src/data/generated/kb-bundle.json
│   ├── lint-wiki.mjs                    # Wiki 结构、反链与禁用词检查
│   ├── eval-offline.mjs                 # 全量离线安全评测（黄金用例 + 审计夹具 + 护栏矩阵）
│   └── eval-sag-wiki.mjs                # 联调模式 /api/rag 安全回归评测
├── docs/                                # 完整迭代 PRD、架构笔记与视频伴学地图
│   ├── VIDEO-GUIDE.md                   # YouTube 视频 & X 长文 6 期伴学指南
│   ├── REUSE-PROMPT.md                  # 10 分钟复用到自己项目的新手提示词手册
│   ├── CHANGELOG.md                     # v0.1.0 ~ v0.5.0 完整演进日志
│   ├── PRD-v0.2.md ~ PRD-v0.4.md        # 渐进式产品需求文档
│   └── BACKEND-KB.md / ARCHITECTURE-PHASE1.md
├── supabase/migrations/                 # PostgreSQL 建表、RLS、SAG/Wiki 与种子数据迁移
├── public/                              # 霞鹜文楷字体、品牌 Logo 与实拍病叶素材
└── src/
    ├── app/
    │   ├── api/                         # auth / diagnose / rag / weather / tts / status / demo-state
    │   ├── expert/page.tsx              # 农技专家与主审工作台独立路由 (/expert)
    │   └── page.tsx                     # 主应用入口
    ├── components/                      # 430px 移动端主容器、问诊流、图鉴、台账与弹窗抽屉
    ├── data/                            # 示范茶区数据与编译产物 generated/kb-bundle.json
    └── lib/                             # sagWikiEngine、decisionEngine、llmProvider、demoStore、supabase
```

---

## 常用开发与安全评测命令

```bash
# 本地开发服务器（默认 http://localhost:3000）
npm run dev

# 编译 knowledge/ 知识库生成 src/data/generated/kb-bundle.json
npm run kb:build

# 校验 18 篇 Wiki 词条结构、反链与违禁药泄露
npm run wiki:lint

# 运行全量离线安全评测（黄金用例 + 输出审计夹具 + 护栏矩阵 + 槽位幻觉拦截）
npm run eval:offline

# TypeScript 类型检查与生产构建
npx tsc --noEmit && npm run build
```

---

## 参与贡献、协议与免责声明

- **开源协议**：本项目源代码基于 [MIT License](./LICENSE) 开源，欢迎学习、二开与复用其中的 `.agents/` 与 `.stitch/` 工作流模板。
- **第三方致谢**：字体（霞鹜文楷 OFL-1.1）与引用的开源 Skills 声明详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
- **参与贡献与交作业**：欢迎阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)，如果你跟着视频或 X 长文做出了自己的作品，欢迎在 Issues 使用「新手交作业」模板展示！
- **农艺安全免责声明**：本仓库内置的药剂表与安全间隔期规则仅作 AI 安全护栏架构示范用途，实际农业生产施药请务必以国家农业农村部现行法规、当地农技部门指导及农药标签为准。
