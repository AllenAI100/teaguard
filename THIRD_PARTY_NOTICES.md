# 第三方开源组件与资源声明（Third-Party Notices）

本项目主体代码采用 [MIT License](./LICENSE) 开源，同时在字体、设计工作流 Skills、图标与开源生态方面使用了以下第三方资源，在此致谢并说明各自许可协议：

## 1. 字体资源
- **霞鹜文楷（LXGW WenKai）**（`public/fonts/LXGWWenKai.ttf`）
  - 项目地址：https://github.com/lxgw/LxgwWenKai
  - 许可协议：SIL Open Font License 1.1（OFL-1.1）

## 2. Agent Skills 与设计工作流参考
- **Google Labs Stitch Skills**（`.agents/skills/stitch-*`）
  - 项目地址：https://github.com/google-labs-code/stitch-skills
  - 用途：用于 `.stitch/DESIGN.md` 设计系统提取、Stitch 提示词增强与 React 组件双向同步。
- **Design Taste Frontend Skill（`taste-skill`）**（`.agents/skills/taste-skill/`）
  - 用途：用于前端反模板化审美校验与排版交互精修。

## 3. 核心开源框架与公共数据服务
- **Next.js / React / Tailwind CSS / TypeScript**：MIT / Apache-2.0 协议
- **Lucide Icons**（`lucide-react`）：ISC 协议
- **Supabase JS & SSR**（`@supabase/supabase-js`, `@supabase/ssr`）：MIT 协议
- **Open-Meteo Weather API**：用于免 Key 获取县域 48h 农事气象数据（非商业/开源示范用途遵循 CC BY 4.0，生产商用请按 Open-Meteo 官方条款采购商业许可）

## 4. 农艺安全免责声明
本仓库内置的病虫害图谱、药剂注册表与安全间隔期（PHI）规则仅用于 **AI 安全护栏工程架构教学与开源示范**。实际农业生产施药前，请务必核对国家农业农村部最新公告、当地农技推广站指导意见以及农药产品包装标签。
