# TeaGuard LLM Wiki 编纂规范与维护契约（`SCHEMA.md`）

本目录遵循 **LLM Wiki（预编译双向链接百科）+ SAG（结构化规则锚定）** 架构，拒绝传统 RAG 将植保文档盲切成无上下文碎片的做法。

## 1. 目录职责
- `knowledge/raw/`：不可变原始资料归档区（农残国标条文、茶科所植保规程原文、农艺师访谈稿、主审通过的疑难工单导出件），只增不改。
- `knowledge/wiki/pests/`：侵染性病害与虫害主词条（一病/一虫唯一权威页）。
- `knowledge/wiki/disorders/`：非侵染性生理灾害词条（旱害日灼、倒春寒冻害等，专门防误诊乱打药）。
- `knowledge/wiki/playbooks/`：农技专家横向实操专题页（混配禁忌、采前红线、雨季抢晴、秋冬封园）。

## 2. 词条强制结构（YAML Frontmatter + 四段正文）
每篇 `.md` 词条必须包含以下 Frontmatter 字段，并通过 `npm run wiki:lint` 校验：
- `slug`：全局唯一标识（与文件名一致）
- `article_type`：`pest_wiki` | `disorder_wiki` | `expert_playbook`
- `title`：词条标准标题
- `aliases`：茶农田间口语俗称数组（用于土话实体对齐）
- `backlinks`：关联词条 `slug` 数组（对应正文中 `[[slug]]` 双向链接，不得出现悬空死链）
- `standard_citation`：权威植保规程或国家标准出处
- `expert_source`：一线农艺师实战经验来源

正文必须依次包含 4 个固定二级标题：
1. `## 一句话速认结论`
2. `## 植保标准依据`
3. `## 农艺师实战经验`
4. `## 误判与用药避坑警示`

## 3. 安全硬约束（Wiki Lint 自动拦截项）
- 正文推荐方案中**严禁正向推荐任何国家茶树禁限用农药**（如氰戊菊酯/来福灵、灭多威、水胺硫磷、乙酰甲胺磷、氟虫腈、三氯杀螨醇、氧乐果、硫丹、克百威、毒死蜱、百草枯等）；仅允许在「避坑警示」章节作为明确禁止项点名警告。
- 所有 `[[slug]]` 内部引用必须在 `knowledge/wiki/` 中真实存在目标文件。
