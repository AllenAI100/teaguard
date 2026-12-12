# 茶园卫士 · 技术框架文档站

独立于茶农应用的阅读站。首页是封面，正文在 `content/*.mdx`，按 `order` 出现在「先读这几篇」。视频课在 `/videos`。

产品应用仍在仓库根目录，用根目录的 `npm run dev` 启动。本目录单独安装、单独构建、单独部署。

## 本地

```bash
cd site
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。生产构建：

```bash
npm run build
```

## 部署

在 Vercel 新建一个项目，指向本仓库，**Root Directory 设为 `site`**。不要和茶农应用 [teaguard-rust.vercel.app](https://teaguard-rust.vercel.app) 共用同一个项目。

根目录的 GitHub Actions 只安装并构建产品应用（知识库检查、离线评测、`tsc`、`next build`）。文档站不进那条流水线。发布前在 `site/` 本地执行 `npm run build`。

## 改一篇文章

编辑 `content/` 下对应的 `.mdx`。frontmatter 需要 `title`、`description`、`order`、`nav`、`href` 和至少一条 `sources`。`href` 是唯一的站内路径。总览长文在 `/framework/overview`。新文章放进这个目录后，首页会按 `order` 多一张卡片。

正文支持标题、段落、有序与无序列表、行内代码、粗体、链接和围栏代码块。链接只用站内路径或 `http(s)` 地址。

页脚的农艺免责声明写在 `src/components/Shell.tsx`，每页都会显示。药剂与间隔期的事实源仍是仓库 `knowledge/`，不要在文章里抄登记表全文。

视频目录在 `src/lib/videos.ts`，状态保持「未发布」，直到有真实视频地址再改。
