# YouTube 视频 & X 长文伴学地图（Antigravity + Google Stitch 实战）

欢迎跟着 **TeaGuard（茶园卫士）** 一步步掌握 **Antigravity + Google Stitch** 的高品质全栈开发与设计工作流。

本指南将每一期 **YouTube 实操视频**、**X 图文长文** 与仓库里的 **Git 版本标签（Tag）、核心文件、动手作业** 一一对应，方便你边看边敲，直接把这套方法论复用到自己的项目里。

---

## 先跑起来（0 基础 30 秒体验）

- **1 秒在线体验（免安装）**：直接打开 👉 **[https://teaguard-rust.vercel.app](https://teaguard-rust.vercel.app)**（演示验证码通用 `888888`），先直观感受成品效果；
- **本地克隆跟练（零配置，无需 API Key 或数据库）**：

```bash
git clone https://github.com/AllenAI100/teaguard.git
cd teaguard
npm install
npm run dev
```

打开浏览器访问 `http://localhost:3000` 即可边体验成品、边对照下面每期章节拆解代码。

---

## 6 期实战路线图（视频 ↔ X 长文 1:1 同步）

> 发布后，每一期的 YouTube 视频链接与 X 长文链接会第一时间更新到下表。

| 期数 | 核心主题 | 对应 Git 节点 | 重点阅读文件 | YouTube 视频 | X 图文长文 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **EP 00** | **总览篇**：告别“AI 塑料感”，用 Antigravity + Stitch 从 0 打造商用级应用的完整方法论 | `main` | [README.md](../README.md) | 即将上线 | 即将上线 |
| **EP 01** | **需求与原型篇**：别急着让 AI 写代码！先写渐进式 PRD，10 分钟跑出 `v0.1` 最小闭环 | `v0.1.0` / `v0.2.0` | [PRD-v0.2.md](./PRD-v0.2.md)<br>[CHANGELOG.md](./CHANGELOG.md) | 即将上线 | 即将上线 |
| **EP 02** | **Google Stitch 设计篇**：用 `DESIGN.md` 统一全站审美，8 屏出图并建 `manifest.json` 双向同步 | `00b6701` / `d7be391` | [.stitch/DESIGN.md](../.stitch/DESIGN.md)<br>[.stitch/manifest.json](../.stitch/manifest.json) | 即将上线 | 即将上线 |
| **EP 03** | **Antigravity 规则篇**：为什么 AI 越改越乱？用 `.agents/rules` 和 Skills 给 AI 立“铁律” | `5758835` | [.agents/rules/ui-system.md](../.agents/rules/ui-system.md)<br>`.agents/skills/` | 即将上线 | 即将上线 |
| **EP 04** | **全栈与安全护栏篇**：Supabase 全栈落地 + 让 AI 负责理解，让确定性代码守住安全底线 | `v0.4.0` → `v0.5.0` | [decisionEngine.ts](../src/lib/decisionEngine.ts)<br>[sagWikiEngine.ts](../src/lib/sagWikiEngine.ts)<br>`supabase/migrations/` | 即将上线 | 即将上线 |
| **EP 05** | **模板复用与上线篇**：10 分钟把这套开源工作流“换皮”套用到你的下一个项目并免费上线 | `v0.5.0` / `main` | [REUSE-PROMPT.md](./REUSE-PROMPT.md)<br>[CONTRIBUTING.md](../CONTRIBUTING.md)<br>`scripts/eval-offline.mjs` | 即将上线 | 即将上线 |

---

## 按章节切换历史版本（时光机学习法）

仓库完整保留了每个阶段的里程碑 Tag，你可以随时切回早期版本，直观感受项目是如何从简单原型一步步长成完整产品的：

```bash
# 查看所有里程碑标签
git tag -l

# 切到首个可交互原型，看最初的代码有多精简
git checkout v0.1.0

# 切到视觉精修与当季图鉴重构版
git checkout v0.3.2

# 切到 Supabase 全栈持久化版
git checkout v0.4.0

# 切到编译期 SAG/Wiki 安全引擎与开源首发版
git checkout v0.5.0

# 切回最新主分支
git checkout main
```

---

## 新手复用最小清单（抄作业指南）

当你准备启动**属于自己的新项目**时，不需要复制 TeaGuard 的业务代码，只需带走下面 **4 样东西** 并配合 **[10 分钟复用提示词手册（REUSE-PROMPT.md）](./REUSE-PROMPT.md)** 按你的业务改写：

1. **设计系统规范源**：复制 [.stitch/DESIGN.md](../.stitch/DESIGN.md)，替换你的品牌主色、底色与字体规范。
2. **UI 铁律规则文件**：复制 [.agents/rules/ui-system.md](../.agents/rules/ui-system.md) 到新项目的 `.agents/rules/`，保留「单一主操作、3 级圆角、3 档正文字阶、禁露技术黑话、禁止装饰性毛玻璃」等通用防跑偏约束。
3. **Stitch 页面映射表**：参考 [.stitch/manifest.json](../.stitch/manifest.json) 的 JSON 结构，记录你的 Stitch `projectId` 和每个页面的 `screenId ↔ React 组件` 映射。
4. **离线评测思维**：如果你的项目涉及高风险输出（金融、医疗、法律、农业、教育评分），参考 [eval-offline.mjs](../scripts/eval-offline.mjs) 为核心规则编写自动化回归测试，每次让 AI 改完代码都跑一遍 `npm run eval:offline`。

---

## 交作业与交流

如果你跟着本系列教程做出了自己的作品，欢迎：
- 在 GitHub 本仓库提交一个 **[🎨 新手交作业 Showcase Issue](../.github/ISSUE_TEMPLATE/showcase.md)**，附上截图或预览链接；
- 在 X 推文或 YouTube 评论区贴出你的作品链接，我们会精选优秀案例在后续内容中分享！
