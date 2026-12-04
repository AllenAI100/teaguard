---
trigger: always_on
description: TeaGuard (茶园卫士) UI 设计系统与交互铁律，防止新功能开发时出现风格回退。
---

# TeaGuard UI System Rules

面向 **20–50+ 全年龄段茶叶从业者** 的现代茶园农事工作台视觉与交互准则（融合 `gemini-frontend-design`、`design-taste-frontend` 与 `copybook.page` 方法论）。开发或修改任何页面、弹窗、卡片时必须遵守以下约束：

## 1. 动手前先收口（Strategic Intake）
- 每个页面或弹窗只保留 **1 个明确主操作**（实心茶山深绿 `bg-tea-deep`），其余均为次按钮（白底 `1px` 细边）或文字链接。
- 面向用户的界面禁止暴露研发/架构术语（如 `RAG`、`VLM`、`EXIF`、`Open-Meteo`、`配 Key`、`users.wechat_openid`）。

## 2. 色彩与材质（90–95% 中性克制）
- **主色与底色**：底色 `bg-tea-paper`（`#F7F5EF`）、卡片 `bg-white`、主强调色 `bg-tea-deep`（`#2D5A27`）、主文字 `text-tea-ink`（`#1B261B`）、辅助文字 `text-tea-ink-muted`（`#556455`）。
- **禁止装饰性特效**：禁止毛玻璃（`backdrop-blur-*`）、禁止首页主卡三段渐变/模糊光晕球/透明水印、禁止无真实心跳的合成在线绿点。
- **告警样式统一**：安全护栏与提示条统一使用「浅色底 + 左侧 `3px` 色条（`border-l-[3px]`）」，避免大面积高饱和 `border-2` 色块。

## 3. 圆角、边框与层级（Two Levels, Never Three）
- **3 级圆角家族**：弹窗与主卡片 `rounded-[20px]`（桌面外框 `rounded-[24px]`）、输入与按钮控件 `rounded-[12px]`、胶囊 `rounded-full`。禁止混用 `rounded-[22px]` / `rounded-[28px]` / `rounded-[36px]`。
- **细线代替投影与套盒**：静止卡片不加模糊投影（不用 `shadow-card` / `shadow-sm`），靠白底与宣纸底的明度差 + `border border-tea-ink/10` 区分；卡片内部用 `1px` 分割线（`divide-tea-ink/[0.08]`）分组，严禁「白卡套灰框再套白卡」。

## 4. 排版纪律（Plan A 字体 + 3 档正文字阶）
- **字体**：仅用 2 套字体——品牌与主标题用 `font-serif`（`LXGWWenKai`），正文、按钮与数据用系统无衬线 `font-sans` + `tabular-nums`。
- **正文字阶**：严格收敛到 `16px`（卡片/分区标题）、`14px`（正文与主按钮）、`13px`（辅助元信息与次按钮）；仅底部导航与极少角标允许 `12px`，**严禁出现 `10px` / `11px` 文字**。
- **字重与标题**：严禁全站堆砌 `font-extrabold`（标题用 `font-semibold` / `font-bold`，正文 `font-normal`，标签 `font-medium`）；版块直接由 `h2` / `h3` 开场，**禁止在标题上方放置装饰性 Eyebrow 眉标或圆角小胶囊**。

## 5. 文案与动效卫生
- **文案**：平等、专业、利落的同行口吻；禁止系统 Emoji 混入 Lucide 线性图标体系；禁止在链接后无脑加 `→` 箭头或正文滥用感叹号 `!`。
- **动效**：禁止 `transition-all`，只对具体属性（如 `transition-colors`、`transition-transform`）使用 `150ms–220ms` ease-out 过渡，并确保 `globals.css` 中的 `@media (prefers-reduced-motion: reduce)` 生效。

## 6. Google Stitch 双向同步约定
- 设计稿映射表位于 `.stitch/manifest.json`，设计系统规范源位于 `.stitch/DESIGN.md`。
- 同步页面时优先通过 `.stitch/manifest.json` 查找对应 `screenId`，使用 `edit_screens` 原地更新（设计→代码则使用 `get_screen` 拉取后按 React 组件落地，保留业务逻辑）。
