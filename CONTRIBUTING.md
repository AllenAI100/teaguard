# 参与贡献指南（Contributing to TeaGuard）

欢迎每一个正在学习 **Antigravity + Google Stitch**、或是关注农业数字化与 AI 安全护栏的开发者参与本项目。

无论你是修一个小错别字、补充一条安全评测用例，还是分享你用这套工作流复刻出的新项目，我们都非常欢迎！

## 一、快速本地开发

```bash
# 1. Fork 并克隆仓库
git clone https://github.com/<your-username>/teaguard.git
cd teaguard

# 2. 安装依赖
npm install

# 3. 零配置直接启动本地体验（无需任何 API Key 或数据库）
npm run dev
```

打开 `http://localhost:3000` 即可体验完整的前端交互、本地 Demo 持久化与确定性知识库问答。如需联调真实 VLM / Supabase，请复制 `.env.example` 为 `.env.local` 并填入对应配置。

## 二、开发与设计约束（非常重要）

本项目本身是 **Antigravity Rules + Stitch 设计系统** 的实战范本，提交 UI 或知识库改动时请遵守以下约定：

1. **UI 与交互规范**：请阅读 [.agents/rules/ui-system.md](./.agents/rules/ui-system.md) 与 [.stitch/DESIGN.md](./.stitch/DESIGN.md)。
   - 保持 90–95% 中性克制色彩（宣纸底 `#F7F5EF` + 茶山深绿 `#2D5A27`）；
   - 禁止毛玻璃、禁止 `10px/11px` 极小字号、禁止向终端用户暴露 `RAG / VLM / EXIF` 等技术术语；
   - 如修改了核心界面布局，建议同步更新 [.stitch/manifest.json](./.stitch/manifest.json) 对应的 Stitch 设计说明。
2. **知识库与安全红线**：
   - 修改 `knowledge/` 下的 Wiki 词条或 `knowledge/registry/*.json` 药剂数据时，需运行编译与校验脚本。

## 三、提交 PR 前的质量检查

请确保以下命令全部通过：

```bash
# 1. 重新编译知识库并跑通全量离线安全评测（含黄金用例、审计夹具与护栏矩阵）
npm run eval:offline

# 2. 校验 18 篇 Wiki 词条结构与反链完整性
npm run wiki:lint

# 3. TypeScript 类型检查与生产构建
npx tsc --noEmit && npm run build
```

## 四、其他欢迎的贡献方式

- 🐛 **反馈 Bug**：通过 Issue 模板提交复现步骤与截图。
- ✨ **分享你的作品**：如果你跟着本仓库的教程做出了自己的新应用（咖啡店、宠物、健身、效率工具等），欢迎用「作品展示」Issue 模板来交作业！
- 📚 **完善教程与双语文档**：帮助新手把入门步骤写得更清晰。
