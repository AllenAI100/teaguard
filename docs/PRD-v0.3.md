# 茶园卫士 · TeaGuard v0.3.0 技术架构与真能力接入文档

> **阶段定位**：三步走战略的第一步（**先真能力** → 再专家端 → 最后商业溯源闭环）  
> **核心目标**：打通真实视觉大模型（VLM）识图、知识图谱增强 RAG 农事问答与县域 48 小时真实气象预警，同时保障无 Key / 弱网环境下 100% 优雅降级、开箱可用。

---

## 1. 服务端接口架构（Next.js App Router API Routes）

| 接口 | 方法 | 核心职责 | 降级策略 |
| :--- | :--- | :--- | :--- |
| `/api/status` | `GET` | 返回当前激活的 VLM 厂商状态与实时气象引擎信息 | 始终返回可用状态 |
| `/api/weather` | `GET` | 接入 **Open-Meteo** 免费免 Key 气象接口，按广西 4 县精确经纬度拉取未来 48 小时降雨概率、降水毫米数与温湿度，动态生成 `rainAlert` 与气象护栏文案（带 10 分钟服务端缓存） | 网络异常或超时自动回退至本地产区基准气象数据 |
| `/api/diagnose` | `POST` | 接收病叶 Base64 图像与口述文本，调用统一 VLM 客户端识别视觉特征并输出与知识图谱 12 类病虫对齐的 Top-2 疑似对象 | 未配置 API Key 或调用超时自动降级至本地视觉特征推理引擎 |
| `/api/rag` | `POST` | 先从「病虫害 — 症状 — 防治药剂（安全间隔期）」知识图谱检索 Top-K 结构化三元组，再注入实时气象上下文调用 VLM/LLM 生成严格合规的大白话农事解答 | 未配置 Key 时基于检索命中的图谱节点合成零幻觉本地答复 |

---

## 2. 统一多厂商 VLM / LLM 适配层（`src/lib/llmProvider.ts`）

通过项目根目录 `.env.local`（参考 `.env.example`）按需配置任意一家即可立即切换，零代码改动：
1. **阿里通义千问 DashScope**（`DASHSCOPE_API_KEY`，默认 `qwen-vl-max` + `qwen-plus`，国内直连稳定）；
2. **Google Gemini API**（`GEMINI_API_KEY`，默认 `gemini-2.5-flash`，原生多模态识图强）；
3. **任意 OpenAI 兼容网关**（`OPENAI_API_KEY` + `OPENAI_BASE_URL`）。

---

## 3. 安全合规机制（防大模型农残幻觉）

- **结构化知识图谱注入**：检索引擎（`src/lib/knowledgeRag.ts`）优先抽取精准的 `病虫害 — 症状 — 防治药剂 — 安全间隔期天数` 数据注入 System Prompt；
- **确定性护栏二次把关**：VLM 输出 Top-2 疑似对象并经茶农在 Step 2 确认后，最终的化学药剂屏蔽与雨前禁喷逻辑依然由确定性规则引擎（`src/lib/decisionEngine.ts`）严格执行，确保农残红线零失误。
