# TeaGuard · 8 屏 Google Stitch 开源设计稿

本目录保存了 **TeaGuard（茶园卫士）** 全部 8 个核心移动端界面的 Stitch 导出资产（高清预览图 `.png` + 完整静态源码 `.html`），与 [../DESIGN.md](../DESIGN.md) 和 [../manifest.json](../manifest.json) 保持 1:1 对应。

## 两种方式复制到你自己的 Google Stitch 账号

### 方式一：10 秒一键在线复制（零配置，最推荐新手）
1. 打开公开设计稿：[TeaGuard · 茶园卫士（Google Stitch）](https://stitch.withgoogle.com/projects/18298041574031853890)
2. 登录你的 Google 账号后，点击页面上的 **Remix / Duplicate**，即可在 10 秒内把整套 8 屏设计稿复制到你自己的 Stitch 账号下自由改色、改文案、做二开。

### 方式二：用 Antigravity 一句话批量导入到你的 Stitch 账号（离线兜底 & 进阶玩法）
如果你已经克隆本仓库并在 Antigravity 中连上了 Stitch MCP，直接对 Antigravity 说：

> “帮我在我的 Stitch 账号里新建一个项目，先导入 `.stitch/DESIGN.md` 创建设计系统，再把 `.stitch/screens/` 里的 8 个 HTML 页面上传到画布，并帮我更新一份新的 `.stitch/manifest.json`。”

Antigravity 会自动调用 Stitch MCP 与 `.agents/skills/stitch-upload-to-stitch`，把整套设计系统和 8 个页面完整还原到你的个人账号里。

---

## 8 屏文件清单

| 编号 | 页面名称 | 对应 React 组件 | 高清预览图 | 静态 HTML 源码 |
| :--- | :--- | :--- | :--- | :--- |
| 01 | 茶园问诊 · 首页 | `src/components/DiagnosisTab.tsx` | [01-diagnosis-home.png](./01-diagnosis-home.png) | [01-diagnosis-home.html](./01-diagnosis-home.html) |
| 02 | 合规农事处方 · Step 3 决策报告 | `src/components/DiagnosisTab.tsx` | [02-diagnosis-report.png](./02-diagnosis-report.png) | [02-diagnosis-report.html](./02-diagnosis-report.html) |
| 03 | 常见病虫图鉴 · 列表页 | `src/components/EncyclopediaTab.tsx` | [03-encyclopedia-list.png](./03-encyclopedia-list.png) | [03-encyclopedia-list.html](./03-encyclopedia-list.html) |
| 04 | 病虫详情与分层防治抽屉 | `src/components/PestDetailDrawer.tsx` | [04-pest-detail-drawer.png](./04-pest-detail-drawer.png) | [04-pest-detail-drawer.html](./04-pest-detail-drawer.html) |
| 05 | 我的 · 个人事务区 | `src/components/RecordsTab.tsx` | [05-profile-records.png](./05-profile-records.png) | [05-profile-records.html](./05-profile-records.html) |
| 06 | 在线咨询抽屉 | `src/components/ExpertConsultDrawer.tsx` | [06-expert-consult-drawer.png](./06-expert-consult-drawer.png) | [06-expert-consult-drawer.html](./06-expert-consult-drawer.html) |
| 07 | 登录建档弹窗 | `src/components/AuthGateModal.tsx` | [07-auth-gate-modal.png](./07-auth-gate-modal.png) | [07-auth-gate-modal.html](./07-auth-gate-modal.html) |
| 08 | 农技专家与主审工作台 | `src/components/ExpertWorkbenchModal.tsx` | [08-expert-workbench-modal.png](./08-expert-workbench-modal.png) | [08-expert-workbench-modal.html](./08-expert-workbench-modal.html) |
