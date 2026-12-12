# EP 00 正片分镜定稿单 · `EP00-STORYBOARD.md`

> **状态**：`已定稿执行中`（使用已选定的年轻定制声线 `voice_7u88dww598lb` + Lyria 极轻旋律纯音乐 `-24 dB` 混音）

---

## 一、实测成片规格与音画配比

| 指标 | 实测结果 |
| :--- | :--- |
| **总时长 / 帧数** | **`4 分 40.50 秒`**（`280.50s`，`8415 frames @ 30fps`，`1920×1080`） |
| **锁定专属声线** | `voice_7u88dww598lb`（24 岁年轻轻亮开发者男声，`gemini-3.8-flash-tts`） |
| **开场空镜 B-roll** | 2 段 `1080p` 自然日光实景（`broll_01_teagarden.mp4` + `broll_02_workspace.mp4`） |
| **铺底纯音乐 BGM** | `bgm_ep00_full.wav`（`lyria-3.5` 极简钢琴氛围曲循环淡接，均值 `-36.2 dB` / 低人声 `14.1 dB`） |
| **实操画面占比** | **65.4%**（实机模拟器 / 黑曜石终端 / 亮白 IDE / UI 聚光灯 `61.1%` + 开场 B-roll `4.3%`），**34.6%** 为逻辑/金句卡 |
| **背景明暗节奏** | **Studio White (`#F8FAFC`/`#F1F5F9`) ↔ Deep Obsidian (`#12161E`)** 交替切换，结尾落于 **Deep Tea (`#1E4629`)** |
| **字幕与时间轴产物** | [ep00-timeline.json](file:///Users/allenlai/Documents/VibeCode/TeaGuardian/video-studio/src/data/ep00-timeline.json) · [ep00.srt](file:///Users/allenlai/Documents/VibeCode/TeaGuardian/video-studio/out/ep00.srt) |

---

## 二、逐段 16 镜分镜表（严格对齐 `voice_7u88dww598lb` 实测时间窗）

| 段号 | 章节 | 实测时间窗（时长） | 口播核心内容摘要 | 选用舞台组件 | 背景基调 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **seg_01** | `01` | `0:01.50 – 0:13.60` (`11.55s`) | AI 写应用 90% 一眼塑料感 | `BrollOpener` | 日光实景 |
| **seg_02** | `01` | `0:13.60 – 0:27.09` (`12.94s`) | 紫蓝毛玻璃 + 改两页崩掉：差距不在模型而在工程约束 | `SingleFocusQuote` | 黑曜石 `#12161E` |
| **seg_03** | `01` | `0:27.09 – 0:45.06` (`17.17s`) | MIT 开源全部源码与 8 屏 Stitch，拆解四件套（Gary 清单） | `ProgressiveSpotlightList` | 亮白 `#F8FAFC` |
| **seg_04** | `02` | `0:45.06 – 1:03.99` (`18.38s`) | 90 秒真机演示：首页 48h 气象与极简拍照主入口 | `MobileSimulatorStage` | 亮白 `#F1F5F9` |
| **seg_05** | `02` | `1:03.99 – 1:25.19` (`20.65s`) | 选距采茶 4–7 天：红线硬拦截化药，切 0 天生物方案 | `MobileSimulatorStage` | 亮白 `#F1F5F9` |
| **seg_06** | `02` | `1:25.19 – 1:42.95` (`16.96s`) | 当季图鉴 + `888888` 三角色闭环 + 本地 30 秒跑通 | `MobileSimulatorStage` | 亮白 `#F1F5F9` |
| **seg_07** | `03` | `1:42.95 – 1:57.10` (`13.60s`) | 揭秘四件套工程资产为什么让 AI 改十次不跑偏 | `PerspectiveFlowCanvas` | 黑曜石 `#12161E` |
| **seg_08** | `03` | `1:57.10 – 2:23.16` (`25.51s`) | 第 1 件：把底色与三档字阶白纸黑字写进 `DESIGN.md` | `IdeZoomStage` | 亮白 `#F8FAFC` |
| **seg_09** | `03` | `2:23.16 – 2:42.22` (`18.51s`) | 第 2 件：Stitch 8 屏先定稿 + `manifest.json` 1:1 绑定 | `UiSpotlightMask` (`stitch8`) | 亮白 `#F1F5F9` |
| **seg_10** | `03` | `2:42.22 – 3:02.86` (`20.09s`) | 第 3 件：`ui-system.md` 立死规矩 + 14 个 Skills 去九成塑料感 | `IdeZoomStage` | 亮白 `#F8FAFC` |
| **seg_11** | `03` | `3:02.86 – 3:19.73` (`16.32s`) | 第 4 件：AI 负责理解，确定性规则引擎硬兜底安全红线 | `SingleFocusQuote` | 黑曜石 `#12161E` |
| **seg_12** | `03` | `3:19.73 – 3:35.46` (`14.93s`) | 实跑 `npm run eval:offline`，2 秒全绿通过 + CI 复查 | `TerminalCliStage` | 黑曜石 `#12161E` |
| **seg_13** | `04` | `3:35.46 – 3:45.80` (`9.79s`) | 本地 3 条命令 30 秒跑起完整项目（免 Key 免库） | `TerminalCliStage` | 黑曜石 `#12161E` |
| **seg_14** | `04` | `3:45.80 – 4:07.46` (`20.86s`) | 不做农业怎么复用：`docs/REUSE-PROMPT.md` 10 分钟换皮 | `IdeZoomStage` | 亮白 `#F8FAFC` |
| **seg_15** | `05` | `4:07.46 – 4:27.74` (`19.73s`) | 接下来 5 期保姆级实操路线图（马克 4 列暖黄跳焦） | `ChapterDirectoryGrid` | 哑光灰 `#131720` |
| **seg_16** | `05` | `4:27.74 – 4:40.50` (`11.96s`) | MIT 开源仓库收口 + 点 Star 订阅 + 评论区点单 EP 05 | `SingleFocusQuote` | 深茶绿 `#1E4629` |
