import {
  ExpertConsultTicket,
  RegionInfo,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";

export const INITIAL_TEA_PLOTS: TeaPlot[] = [
  {
    id: "plot-sj-1",
    regionId: "sanjiang",
    name: "布央仙人山 · 3号向阳坡",
    areaMu: "12 亩",
    terrainNote: "海拔 680m · 早春茶核心片区",
  },
  {
    id: "plot-sj-2",
    regionId: "sanjiang",
    name: "八江屋后老茶园 · 东坡",
    areaMu: "5.5 亩",
    terrainNote: "近溪谷阴湿 · 易发茶饼病",
  },
  {
    id: "plot-zp-1",
    regionId: "zhaoping",
    name: "象棋山有机茶区 · A2块",
    areaMu: "18 亩",
    terrainNote: "有机认证区 · 严禁化学农药",
  },
  {
    id: "plot-zp-2",
    regionId: "zhaoping",
    name: "故乡茶博园南坡 · 幼龄茶",
    areaMu: "8 亩",
    terrainNote: "日照充足 · 需防旱害与叶蝉",
  },
  {
    id: "plot-ly-1",
    regionId: "lingyun",
    name: "浪伏白毫茶基地 · 高山2区",
    areaMu: "15 亩",
    terrainNote: "高山云雾 · 早春防白星病",
  },
  {
    id: "plot-hz-1",
    regionId: "hengzhou",
    name: "校椅镇茶花间作片 · 西块",
    areaMu: "10 亩",
    terrainNote: "暖湿平地 · 防蓟马与粉虱",
  },
];

export const VIDEO_TUTORIAL_LIBRARY: VideoTutorial[] = [
  {
    id: "vid-photo-guide",
    title: "10秒教你拍清病叶，AI 和专家一眼看准",
    category: "guide",
    categoryLabel: "拍照指引",
    duration: "00:15",
    poster: "/images/tea_leafhopper_damage.jpg",
    speaker: "三江县农技站 · 韦高级农艺师",
    summary:
      "顺光靠近 15 厘米，正面拍芽头、翻面拍叶背，有条件再慢扫 5 秒整片茶蓬。",
    captions: [
      {
        timeRange: "00:00 - 00:05",
        text: "① 背对太阳别逆光，手机凑近病叶一巴掌距离（约 15 厘米）拍清边缘。",
      },
      {
        timeRange: "00:05 - 00:10",
        text: "② 轻轻翻过叶背再拍一张，茶饼病白粉、小绿叶蝉和粉虱大多藏在叶背。",
      },
      {
        timeRange: "00:10 - 00:15",
        text: "③ 拍不清也别慌，点「拍短视频」边晃茶树边用话讲，发给专家照样能确诊！",
      },
    ],
    narrationScript:
      "老乡您好，拍茶树病叶记住三句话。第一，背着太阳顺光拍，手机离嫩芽一巴掌远最清楚。第二，一定要翻开叶子背面拍，很多白粉和小虫都躲在背面。第三，如果手抖拍不清楚，直接拍个十秒小视频边摇茶蓬边讲话，发给专家一样看得准。",
  },
  {
    id: "vid-leafhopper-id",
    title: "30秒田间辨认：茶小绿叶蝉 vs 旱害焦边",
    category: "identify",
    categoryLabel: "田间辨认",
    duration: "00:32",
    poster: "/images/tea_leafhopper_damage.jpg",
    pestId: "leafhopper",
    speaker: "广西茶叶创新团队 · 陆农艺师",
    summary:
      "实拍演示如何轻摇茶蓬看横着跳的小绿虫，一眼区分虫害焦边和晒伤干枯。",
    captions: [
      {
        timeRange: "00:00 - 00:10",
        text: "看到嫩叶边缘发黄发焦先别急着买药，把手伸进茶蓬轻轻一抖！",
      },
      {
        timeRange: "00:10 - 00:22",
        text: "看到叶背有半粒米大的小绿虫横着爬、受惊一跳就飞，那就是茶小绿叶蝉。",
      },
      {
        timeRange: "00:22 - 00:32",
        text: "如果整片向阳坡都发脆焦边、摇树没活虫且土干裂，就是旱害，千万别白打杀虫剂。",
      },
    ],
    narrationScript:
      "三十秒教您分清茶小绿叶蝉和旱害。发现茶芽焦边，先用手轻摇茶蓬，如果看到叶背有会横着爬、一碰就跳的小绿虫，就是茶小绿叶蝉。如果向阳坡整片焦边、摇树根本没虫，那是干旱晒伤，千万不要乱打杀虫药。",
  },
  {
    id: "vid-leafhopper-board",
    title: "40秒实操：黄绿粘虫板怎么插高度最管用",
    category: "control",
    categoryLabel: "绿色防控实操",
    duration: "00:40",
    poster: "/images/tea_leafhopper_damage.jpg",
    pestId: "leafhopper",
    speaker: "三江县农技站 · 韦高级农艺师",
    summary:
      "采茶前 7 天严禁打化学药，演示黄绿板正确插设高度与每亩密度，零农残稳压虫口。",
    captions: [
      {
        timeRange: "00:00 - 00:14",
        text: "临近采茶 7 天内守牢农残红线，化学农药一律停用，马上改插黄绿色诱虫粘板。",
      },
      {
        timeRange: "00:14 - 00:28",
        text: "关键高度：粘板下沿高出茶蓬面一拳头（5~10 厘米），太高诱不到、太低沾茶叶。",
      },
      {
        timeRange: "00:28 - 00:40",
        text: "每亩棋盘式插 20~25 张，再配合分批勤采嫩芽带走虫卵，省钱又保零农残！",
      },
    ],
    narrationScript:
      "临近采茶期不能打化学农药，插黄绿粘虫板最稳妥。记住关键高度：粘板底部高出茶蓬面一拳头，也就是五到十厘米，每亩均匀插二十到二十五张，配合分批抢采嫩芽，零农残就能把虫口压下来。",
  },
  {
    id: "vid-blister-id",
    title: "28秒实拍：茶饼病叶背白粉鼓包怎么认",
    category: "identify",
    categoryLabel: "田间辨认",
    duration: "00:28",
    poster: "/images/tea_blister_blight.jpg",
    pestId: "blister-blight",
    speaker: "凌云县茶业技术站 · 黄站长",
    summary:
      "高山雾雨天最容易发茶饼病，近距离展示“叶面凹、叶背鼓白包”的典型病斑。",
    captions: [
      {
        timeRange: "00:00 - 00:10",
        text: "早春连阴雨、高山起浓雾时，翻开嫩叶背面看到一个个像小馒头的白包就是茶饼病。",
      },
      {
        timeRange: "00:10 - 00:20",
        text: "用手轻轻一摸有白色粉末感，正面对应是发黄凹陷的油渍斑，这和扁平的白星病不一样。",
      },
      {
        timeRange: "00:20 - 00:28",
        text: "千万趁白粉还没爆散前，赶紧带塑料袋手工摘除病叶带出茶园深埋！",
      },
    ],
    narrationScript:
      "早春阴雨雾大，翻开嫩叶背面如果看到凸起像小馒头一样的白粉鼓包，正面微微凹陷发黄，这就是茶饼病。记住趁白粉没散之前，装塑料袋里手工摘走深埋，绝不能乱丢在茶行地上。",
  },
  {
    id: "vid-blister-safety",
    title: "25秒避坑：为什么雨前严禁打药？雨停怎么做",
    category: "safety",
    categoryLabel: "避坑红线",
    duration: "00:25",
    poster: "/images/tea_blister_blight.jpg",
    pestId: "blister-blight",
    speaker: "三江县农技站 · 韦高级农艺师",
    summary:
      "讲解降雨前喷雾的三大危害，以及雨停叶干后如何安全喷施枯草芽孢杆菌或合规药剂。",
    captions: [
      {
        timeRange: "00:00 - 00:10",
        text: "预报 48 小时有中雨，今天打药不到两小时就被雨水冲进泥土，既白花药钱又没效果。",
      },
      {
        timeRange: "00:10 - 00:18",
        text: "下雨天先做两件事：装袋摘除白粉病叶 + 疏通茶行排水沟把湿气降下来。",
      },
      {
        timeRange: "00:18 - 00:25",
        text: "等雨停茶蓬不滴水后，傍晚再喷枯草芽孢杆菌（0天间隔期），护住下一轮春芽！",
      },
    ],
    narrationScript:
      "未来两天有中雨，今天千万别冒雨打药，药液全会被冲走白花钱。今天先装袋摘除白粉病叶、清通水沟排湿，等雨停叶片晾干后，傍晚喷一次枯草芽孢杆菌，安全零间隔期就能护好新芽。",
  },
  {
    id: "vid-anthracnose-control",
    title: "35秒区分茶炭疽病与清园排湿实操",
    category: "control",
    categoryLabel: "规范防治实操",
    duration: "00:35",
    poster: "/images/tea_anthracnose_leaf.jpg",
    pestId: "anthracnose",
    speaker: "昭平有机茶示范基地 · 陈农艺师",
    summary:
      "成叶叶缘出现灰白干斑带清晰褐边怎么治？手把手演示清落叶、开排水沟和增施钾肥。",
    captions: [
      {
        timeRange: "00:00 - 00:12",
        text: "茶炭疽病主要长在中下部成叶边缘，病斑干枯发灰白，边缘有一圈清晰的深褐线。",
      },
      {
        timeRange: "00:12 - 00:24",
        text: "第一步先把茶蓬底下的落叶枯枝清干净带出茶园，梅雨季一定把行间排水沟挖通。",
      },
      {
        timeRange: "00:24 - 00:35",
        text: "采茶期优先喷枯草芽孢杆菌；若距采茶超 15 天且发病重，再雨停喷吡唑醚菌酯（严守10天间隔期）。",
      },
    ],
    narrationScript:
      "成叶边缘长出灰白干斑、边缘有明显深褐色线的，多半是茶炭疽病。先清干净茶行落叶、挖通排水沟降湿，采茶期间只用枯草芽孢杆菌护树，绝不违规打长残留杀菌剂。",
  },
  {
    id: "vid-whitefly-sooty",
    title: "30秒看懂：茶叶发黑长煤灰，为什么要先治黑刺粉虱",
    category: "identify",
    categoryLabel: "图谱关联实拍",
    duration: "00:30",
    poster: "/images/tea_anthracnose_leaf.jpg",
    pestId: "spiny-whitefly",
    speaker: "广西茶叶创新团队 · 陆农艺师",
    summary:
      "揭秘黑刺粉虱排泄蜜露诱发茶煤病的因果关系，教茶农“治煤先治虫，通风黑自退”。",
    captions: [
      {
        timeRange: "00:00 - 00:10",
        text: "叶片表面像蒙了一层锅底黑灰，光喷杀菌剂根本治不好，因为病根在上面的虫子！",
      },
      {
        timeRange: "00:10 - 00:20",
        text: "扒开中下部茶枝看叶背，密密麻麻黑亮带白边的小圆点就是黑刺粉虱，它拉的黏液招来黑煤病。",
      },
      {
        timeRange: "00:20 - 00:30",
        text: "先修剪过密下垂枝透光，挂黄板配合苦参碱打透叶背控住粉虱，黑煤层很快自然脱落。",
      },
    ],
    narrationScript:
      "茶树叶子发黑像沾了锅底灰，记住口诀：治煤先治虫！翻看上方叶背通常躲着大量黑刺粉虱，它分泌黏液才会长黑煤。先疏枝透光、挂黄板和喷苦参碱把粉虱清掉，茶煤病自然就退了。",
  },
];

export function getVideosForPest(pestId: string): VideoTutorial[] {
  const exact = VIDEO_TUTORIAL_LIBRARY.filter((v) => v.pestId === pestId);
  if (exact.length > 0) {
    // Also attach rain safety video for diseases
    const pest = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === pestId);
    if (
      pest?.category === "disease" &&
      !exact.some((v) => v.id === "vid-blister-safety")
    ) {
      const safetyVid = VIDEO_TUTORIAL_LIBRARY.find(
        (v) => v.id === "vid-blister-safety"
      );
      return safetyVid ? [...exact, safetyVid] : exact;
    }
    return exact;
  }

  // Fallback: smart match by category so all 12 pests have crisp relevant teaching videos
  const pest = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === pestId);
  if (pest?.category === "disease") {
    return VIDEO_TUTORIAL_LIBRARY.filter(
      (v) => v.id === "vid-blister-safety" || v.id === "vid-anthracnose-control"
    );
  }
  return VIDEO_TUTORIAL_LIBRARY.filter(
    (v) => v.id === "vid-leafhopper-board" || v.id === "vid-photo-guide"
  );
}

export interface SeasonalSpotlight {
  seasonKey: "spring" | "summer" | "autumn" | "winter";
  seasonLabel: string;
  monthTag: string;
  headline: string;
  tip: string;
  featuredVideoId: string;
  keyPests: { id: string; name: string }[];
}

export const SEASONAL_SPOTLIGHTS: SeasonalSpotlight[] = [
  {
    seasonKey: "spring",
    seasonLabel: "春季高发",
    monthTag: "3-5月 · 早春茶季",
    headline: "早春低温多雾，严防茶饼病与第一代虫害",
    tip: "采茶期守牢农残红线，优先手工摘病叶、插黄绿板和 0 天间隔期生物防控。",
    featuredVideoId: "vid-blister-id",
    keyPests: [
      { id: "blister-blight", name: "茶饼病" },
      { id: "leafhopper", name: "茶小绿叶蝉" },
      { id: "white-scab", name: "茶白星病" },
    ],
  },
  {
    seasonKey: "summer",
    seasonLabel: "夏季高发",
    monthTag: "6-8月 · 高温梅雨",
    headline: "高温少雨防刺吸虫害，梅雨季严防炭疽病",
    tip: "茶小绿叶蝉、茶黄蓟马和茶橙瘿螨繁殖极快，记得傍晚施药重点打湿叶背。",
    featuredVideoId: "vid-leafhopper-id",
    keyPests: [
      { id: "leafhopper", name: "茶小绿叶蝉" },
      { id: "tea-thrips", name: "茶黄蓟马" },
      { id: "anthracnose", name: "茶炭疽病" },
    ],
  },
  {
    seasonKey: "autumn",
    seasonLabel: "秋季高发",
    monthTag: "9-11月 · 秋茶封园前",
    headline: "防叶蝉第二高峰，留意黑刺粉虱诱发茶煤病",
    tip: "叶片发黑别光打杀菌剂，先疏枝透光治黑刺粉虱，把越冬虫口压下去。",
    featuredVideoId: "vid-whitefly-sooty",
    keyPests: [
      { id: "spiny-whitefly", name: "黑刺粉虱" },
      { id: "sooty-mold", name: "茶煤病" },
      { id: "tea-geometrid", name: "灰茶尺蠖" },
    ],
  },
  {
    seasonKey: "winter",
    seasonLabel: "冬季清园",
    monthTag: "12-2月 · 休眠封园",
    headline: "秋冬季修剪清落叶，压低来年春茶病虫基数",
    tip: "剪除病弱郁闭枝、清扫行间落叶并浅耕培土，来年早春茶省一半药钱。",
    featuredVideoId: "vid-anthracnose-control",
    keyPests: [
      { id: "anthracnose", name: "茶炭疽病" },
      { id: "orange-mite", name: "茶橙瘿螨" },
      { id: "tea-tussock-moth", name: "茶毛虫" },
    ],
  },
];

export const RAG_QUICK_QUESTIONS = [
  "采茶前 5 天能不能打苦参碱或联苯菊酯？",
  "明天预报有中雨，今天能不能抢着打药？",
  "叶子背面发黑像锅底灰是怎么回事？",
  "嫩叶焦边分不清是小绿叶蝉还是旱害怎么办？",
];

export function queryRagKnowledge(
  question: string,
  region: RegionInfo
): {
  answer: string;
  relatedPestId?: string;
  relatedPestName?: string;
  recommendedVideoId?: string;
  sourceCitation: string;
} {
  const q = question.toLowerCase();

  if (
    q.includes("雨") ||
    q.includes("喷药") ||
    q.includes("打药") && q.includes("天")
  ) {
    return {
      answer: region.rainAlert
        ? `当前「${region.label}」气象监测显示「${region.weatherCapsule}」。**今日严禁叶面喷雾！** 药液在 4 小时内遇雨会被冲刷流失 70% 以上，既浪费药钱又污染茶山。建议今天先做农艺措施（摘病叶、插粘板、通水沟），等雨停叶片不滴水后于傍晚 16:30 后再作业。`
        : `当前「${region.label}」未来 48 小时无明显降雨（${region.weatherCapsule}），天气条件适宜。若确需喷药，请先核对距离下次采茶的安全间隔期，并选在傍晚 16:30 后避开烈日施药，重点喷湿嫩叶背面。`,
      recommendedVideoId: "vid-blister-safety",
      sourceCitation: "《广西茶园绿色防控与气象农事作业规范》第 3.2 节",
    };
  }

  if (
    q.includes("安全间隔") ||
    q.includes("采茶前") ||
    q.includes("农残") ||
    q.includes("联苯菊酯") ||
    q.includes("苦参碱")
  ) {
    return {
      answer:
        "严守农残红线！不同药剂安全间隔期差别很大：\n• **联苯菊酯（化学）**：安全间隔期 **10 天**，采前 5 天**绝对禁止**使用，抽检必超标；\n• **虫螨腈（化学）**：安全间隔期 **14 天**，临近采茶禁用；\n• **0.5% 苦参碱（生物源）**：安全间隔期 **5 天**，采前 5 天刚好卡红线，稳妥起见仍建议优先用**黄绿粘板 + 分批抢采**或 **0 天间隔期**的球孢白僵菌 / 枯草芽孢杆菌。",
      relatedPestId: "leafhopper",
      relatedPestName: "茶小绿叶蝉",
      recommendedVideoId: "vid-leafhopper-board",
      sourceCitation: "《GB 2763 茶叶农药最大残留限量与安全间隔期速查表》",
    };
  }

  if (q.includes("发黑") || q.includes("煤") || q.includes("粉虱") || q.includes("锅底")) {
    return {
      answer:
        "叶片表面发黑像蒙了一层锅底灰，基本是 **茶煤病**，但**90% 的病根都是上方叶背的「黑刺粉虱」**排泄黏糊糊的蜜露招来的！\n切记口诀：**治煤先治虫，通风黑自退**。光打杀菌剂没用，先疏剪郁闭下垂枝透光，挂黄板并用苦参碱打透中下部叶背控住粉虱，黑霉就会慢慢脱落。",
      relatedPestId: "spiny-whitefly",
      relatedPestName: "黑刺粉虱",
      recommendedVideoId: "vid-whitefly-sooty",
      sourceCitation: "《广西茶园病虫知识图谱 · 伴发关系库》",
    };
  }

  if (q.includes("白粉") || q.includes("鼓包") || q.includes("茶饼")) {
    return {
      answer:
        "嫩叶背面鼓起白色粉状“小馒头”且叶面凹陷，是早春低温高湿典型的 **茶饼病**。\n最关键的一步：**趁白粉孢子还没飘散前，立刻带塑料袋手工摘除病叶带出茶园深埋**（千万别丢在茶行地上！），再清通排水沟降湿；采茶期只用 0 天间隔期的枯草芽孢杆菌护芽。",
      relatedPestId: "blister-blight",
      relatedPestName: "茶饼病",
      recommendedVideoId: "vid-blister-id",
      sourceCitation: "《广西高山早春茶饼病绿色防控指南》",
    };
  }

  if (q.includes("焦边") || q.includes("叶蝉") || q.includes("旱害") || q.includes("小绿虫")) {
    return {
      answer:
        "区分 **茶小绿叶蝉** 和 **旱害焦边** 只需一招：**用手轻摇茶蓬！**\n• 看到叶背有半粒米大的小绿虫横着爬、一碰就跳，就是**茶小绿叶蝉**（采前 7 天内切忌打化学药，改用黄绿粘板 + 勤采）；\n• 摇树看不到活虫、向阳坡整片干脆焦边、茶行土干裂，则是**旱害/日灼**，先铺草保墒降温，别白打杀虫剂。",
      relatedPestId: "leafhopper",
      relatedPestName: "茶小绿叶蝉",
      recommendedVideoId: "vid-leafhopper-id",
      sourceCitation: "《广西早春茶主要刺吸害虫田间鉴别手册》",
    };
  }

  return {
    answer: `已为您检索广西茶园农技知识库（当前产区：${region.label}）：\n1. 若您不确定病症，建议直接点下方 **「拍图/传图」或「拍15秒短视频」** 顺光拍清嫩芽和叶背；\n2. 若距离采茶不足 7 天，系统一律建议优先使用**物理/农艺或 0 天安全间隔期生物方案**；\n3. 如果情况较复杂，点上方 **「一键转广西农技专家复核」**，农艺师将人工看图给您出明确方案！`,
    recommendedVideoId: "vid-photo-guide",
    sourceCitation: "《TeaGuard 广西茶园植保知识库 RAG》",
  };
}

export function buildInitialMockExpertTickets(): ExpertConsultTicket[] {
  return [
    {
      id: "exp-2026-01",
      timestamp: "昨天 14:12",
      regionLabel: "广西·三江县",
      plotName: "布央仙人山 · 3号向阳坡",
      status: "replied",
      expertName: "韦高级农艺师",
      expertTitle: "三江县茶业农技站 · 植保专家",
      questionSummary:
        "拍了 12 秒茶蓬视频：向阳坡嫩叶边缘有点发黄发卷，拿不准是茶小绿叶蝉还是太阳晒伤，还有 4 天就要采明前茶了。",
      harvestLabel: "4-7天",
      weatherNote: "明日中雨 · 降雨概率 75%",
      mediaImage: "/images/tea_leafhopper_damage.jpg",
      aiVisualTags: ["叶缘焦枯", "嫩梢停滞"],
      expertReply: {
        repliedAt: "昨天 14:28（16分钟响应）",
        diagnosisConclusion: "人工复核确诊：轻度茶小绿叶蝉（合并轻微日灼）",
        adviceText:
          "我仔细看了你发的小视频，抖动茶枝时叶背确实有零星小绿叶蝉若虫。离采明前茶只剩 4 天，**千万不要打任何化学杀虫剂！** 今天抓紧把能采的一芽一叶抢采下来，每亩插 20 张黄绿板高出蓬面一拳头；下面我附了一条 40 秒插板实操视频，照着插准没错。",
        recommendedVideoId: "vid-leafhopper-board",
        speechScript:
          "韦高级农艺师为您回复。我看了您发的小视频，确诊是轻度茶小绿叶蝉。离采明前茶只剩四天，千万不要打化学杀虫剂。今天先把符合标准的嫩芽抢采下来，每亩插二十张黄绿粘虫板，高出茶蓬面一拳头，可以点下方四十秒实操视频照着做。",
      },
    },
  ];
}
