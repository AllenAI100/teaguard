# 10 分钟复用到你自己的项目（新手提示词手册）

如果你想把 **TeaGuard（茶园卫士）** 这套 **Antigravity + Google Stitch** 工作流套用到你自己的产品（例如咖啡馆点单、宠物健康、健身打卡、效率工具或垂直 SaaS），不需要读懂茶园业务代码——按下面 **4 步复制提示词** 即可直接开工。

---

## 第一步：只带走这 4 样核心工程资产

在你的新项目根目录，从本仓库复制以下文件和目录（其余业务代码不需要复制）：

1. `.stitch/DESIGN.md`（视觉设计规范源，后面用提示词 1 改写成你的品牌色）
2. `.stitch/manifest.json`（Stitch 画布与 React 组件的 1:1 映射表）
3. `.agents/rules/ui-system.md`（防止 AI 越改越乱、告别“AI 塑料感”的 UI 铁律）
4. `.agents/skills/`（按需保留 `taste-skill` 与 `stitch-*` Skills）

---

## 第二步：3 条可直接复制给 Antigravity 的提示词

### 提示词 1：30 秒改写设计系统（把茶园风换成你的品牌）

复制下面这段话发给 Antigravity，替换 `【...】` 里的内容即可：

```text
请读取当前项目的 `.stitch/DESIGN.md` 和 `.agents/rules/ui-system.md` 作为结构范本，帮我改写为面向我新项目的设计规范：
- 产品名称与一句话定位：【例如：豆语 · BeanNote，面向手冲咖啡新手的冲煮记录与风味诊断助手】
- 目标用户：【例如：20–40 岁居家手冲爱好者，手机单手高频使用】
- 品牌主色与底色倾向：【例如：暖燕麦米白底 #F8F5F0 + 深烘焙浓缩咖 #3B281E + 浅奶泡点缀 #EFE7DC】
- 排版与气质：【克制、清晰、高对比度，90% 中性留白，零毛玻璃、零霓虹渐变】

要求：
1. 保持 `.stitch/DESIGN.md` 的结构化 Token 写法，直接更新该文件；
2. 同步把 `.agents/rules/ui-system.md` 中的色值与示例文案替换为我的业务语境，同时完整保留「单一主按钮、3 级圆角、3 档正文字阶、细线代替投影、禁露技术黑话」这些通用铁律。
```

---

### 提示词 2：在 Google Stitch 生成高颜值页面并建 `manifest.json`

如果你的 Antigravity 已连接 **Google Stitch MCP**，继续发送：

```text
请根据刚更新好的 `.stitch/DESIGN.md`，在我的 Google Stitch 账号里新建一个移动端项目：
1. 先把 `.stitch/DESIGN.md` 导入为项目设计系统；
2. 依次生成 3 个核心页面：【① 首页工作台、② 核心结果详情页、③ 我的记录页】；
3. 生成完成后，帮我把项目 ID 和这 3 个页面的 `screenId` 与对应 React 组件路径写入 `.stitch/manifest.json`，方便后续原地修改和设计↔代码双向同步。
```

> **提示**：你也可以先打开 [TeaGuard 公开 Stitch 项目](https://stitch.withgoogle.com/projects/18298041574031853890) 点击 **Remix / Duplicate** 复制到自己账号，直接在原画布上改色改字，10 秒就能看到成品效果。

---

### 提示词 3：上线前 UI 防塑料感自检（每次改完界面跑一次）

当你让 AI 写完或改完 React 页面后，发送这段验收提示词：

```text
请严格对照 `.agents/rules/ui-system.md` 和 `.stitch/DESIGN.md` 逐项审查我刚刚修改的页面代码：
1. 是否每个页面/弹窗都只有 1 个实心主按钮，其余均为白底细边次按钮或文字链接？
2. 是否误用了 `backdrop-blur-*`、多重渐变光晕、静止卡片投影（`shadow-sm` / `shadow-card`）、`10px/11px` 极小字号、装饰性 Eyebrow 眉标或 `transition-all`？
3. 界面文案里是否泄露了后端/AI 技术术语（如 API、RAG、Token、数据库字段名）或混入了系统 Emoji？
请直接列出不符合项并帮我原地修复。
```

---

## 第三步：如果你做的是高风险/强规则业务，顺手加上“安全护栏”

如果你的产品涉及 **金融计算、医疗/健康建议、法律合规、农事用药或电商退款**，千万不要把硬性规则只写在 System Prompt 里：

- 参考 [src/lib/decisionEngine.ts](../src/lib/decisionEngine.ts)：让大模型负责“看图和听懂人话”，把红线拦截写成**确定性 TypeScript 代码**；
- 参考 [scripts/eval-offline.mjs](../scripts/eval-offline.mjs)：为最怕翻车的 10–20 个边界用例写离线回归脚本，每次 AI 改完代码都跑一遍自动验货。

---

## 交作业 & 交流

跟着本手册做出你的第一个作品后，欢迎在仓库提一个 **[新手交作业 Showcase Issue](../.github/ISSUE_TEMPLATE/showcase.md)**，贴上你的截图或在线链接！
