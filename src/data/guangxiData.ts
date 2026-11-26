import {
  DiagnosisScenario,
  HarvestWindow,
  PestKnowledgeItem,
  RegionInfo,
} from "@/types/tea";

export const GUANGXI_REGIONS: RegionInfo[] = [
  {
    id: "sanjiang",
    label: "广西·三江县",
    countyName: "三江侗族自治县",
    specialtyTea: "三江早春茶核心产区",
    weatherCapsule: "明日中雨 · 降雨概率 75% · 不宜喷药",
    weatherSummary: "明日中雨",
    rainfallProb: 75,
    rainAlert: true,
    weatherGuardrailText: "未来 48 小时有中雨，今日严禁叶面喷雾",
    tempRange: "16°C ~ 23°C",
    humidity: "86%",
    sprayAdvice: "不宜喷药",
  },
  {
    id: "zhaoping",
    label: "广西·昭平县",
    countyName: "贺州昭平县",
    specialtyTea: "昭平有机茶核心产区",
    weatherCapsule: "明日阵雨 · 降雨概率 65% · 不宜喷药",
    weatherSummary: "明日阵雨",
    rainfallProb: 65,
    rainAlert: true,
    weatherGuardrailText: "未来 48 小时有阵雨，今日严禁叶面喷雾",
    tempRange: "18°C ~ 25°C",
    humidity: "82%",
    sprayAdvice: "不宜喷药",
  },
  {
    id: "lingyun",
    label: "广西·凌云县",
    countyName: "百色凌云县",
    specialtyTea: "凌云白毫茶核心产区",
    weatherCapsule: "明日多云 · 降雨概率 20% · 适宜农事",
    weatherSummary: "明日多云",
    rainfallProb: 20,
    rainAlert: false,
    weatherGuardrailText: "未来 48 小时无明显降雨，可按建议时段规范作业",
    tempRange: "17°C ~ 26°C",
    humidity: "68%",
    sprayAdvice: "适宜农事",
  },
  {
    id: "hengzhou",
    label: "广西·横州市",
    countyName: "南宁横州市",
    specialtyTea: "中国茉莉之乡茶产区",
    weatherCapsule: "明日中雨 · 降雨概率 80% · 不宜喷药",
    weatherSummary: "明日中雨",
    rainfallProb: 80,
    rainAlert: true,
    weatherGuardrailText: "未来 48 小时有中到大雨，今日严禁叶面喷雾",
    tempRange: "20°C ~ 27°C",
    humidity: "88%",
    sprayAdvice: "不宜喷药",
  },
];

export const HARVEST_WINDOW_OPTIONS: {
  value: HarvestWindow;
  label: string;
  sublabel: string;
  riskLevel: "high" | "medium" | "low";
}[] = [
  {
    value: "within-3",
    label: "3天内",
    sublabel: "即将开采",
    riskLevel: "high",
  },
  {
    value: "4-7",
    label: "4-7天",
    sublabel: "临近采茶",
    riskLevel: "high",
  },
  {
    value: "7-15",
    label: "7-15天",
    sublabel: "短间隔期",
    riskLevel: "medium",
  },
  {
    value: "over-15",
    label: "15天以上",
    sublabel: "封园/生长期",
    riskLevel: "low",
  },
];

export const DEMO_SCENARIOS: Record<"A" | "B", DiagnosisScenario> = {
  A: {
    id: "scenario-a",
    title: "演示场景 A：嫩叶焦边发黄",
    shortLabel: "触发茶小绿叶蝉追问 + 临近采茶农残拦截",
    image: "/images/tea_leafhopper_damage.jpg",
    visualTags: ["叶缘焦枯", "嫩梢停滞", "叶尖微红卷缩"],
    confidence: 72,
    initialSummary:
      "AI 视觉初诊识别到茶树嫩芽边缘焦黄卷曲、芽头生长停滞，疑似「茶小绿叶蝉」刺吸危害，但与向阳坡旱害症状相近，请通过田间自查进一步确认。",
    suspects: [
      {
        id: "leafhopper",
        pestId: "leafhopper",
        name: "茶小绿叶蝉",
        subtitle: "刺吸式害虫 · 广西高发",
        probability: 72,
        badge: "Top 1 疑似",
        fieldCheckTip: "轻摇茶蓬，叶背有会跳、会横着爬的小绿虫",
        visualCue: "嫩叶边缘先黄后焦，叶脉变红，叶尖卷缩",
        image: "/images/tea_leafhopper_damage.jpg",
      },
      {
        id: "drought-scorch",
        name: "旱害 / 日灼",
        subtitle: "非虫害 · 生理性胁迫",
        probability: 28,
        badge: "Top 2 排除",
        fieldCheckTip: "摇晃茶树无活虫，向阳坡整片焦边、土壤干裂",
        visualCue: "叶片整体失水发脆，无虫粪及刺吸红脉",
      },
    ],
    recommendedHarvestHint: "提示：可尝试选择「3天内」或「4-7天」体验农残安全红线拦截",
  },
  B: {
    id: "scenario-b",
    title: "演示场景 B：叶背有白粉鼓包",
    shortLabel: "触发茶饼病诊断 + 明日降雨暂缓打药提醒",
    image: "/images/tea_blister_blight.jpg",
    visualTags: ["叶背白粉鼓包", "叶面浅黄凹陷", "嫩叶水渍斑"],
    confidence: 78,
    initialSummary:
      "AI 视觉初诊检测到嫩叶背面有明显白色绒粉状凸起鼓包、叶面微凹，高度疑似早春低温高湿诱发的「茶饼病」，请与「茶白星病」做最后区分。",
    suspects: [
      {
        id: "blister-blight",
        pestId: "blister-blight",
        name: "茶饼病",
        subtitle: "真菌性病害 · 阴湿高发",
        probability: 78,
        badge: "Top 1 疑似",
        fieldCheckTip: "叶背有像小馒头一样凸起的白色粉状鼓包，手摸有粉感",
        visualCue: "叶面凹陷发黄，叶背凸起白粉，后期变黑枯穿孔",
        image: "/images/tea_blister_blight.jpg",
      },
      {
        id: "white-scab",
        pestId: "white-scab",
        name: "茶白星病",
        subtitle: "真菌性病害 · 高山早春",
        probability: 22,
        badge: "Top 2 排除",
        fieldCheckTip: "叶片布满扁平灰白针尖小圆斑，边缘紫褐，叶背无鼓包",
        visualCue: "病斑直径仅 1~2 毫米，中央灰白凹陷带小黑点",
      },
    ],
    recommendedHarvestHint: "提示：结合三江县明日中雨，体验气象暂缓打药护栏",
  },
};

export function createCustomUploadScenario(
  imageDataUrl: string,
  voiceTranscript?: string
): DiagnosisScenario {
  const isBlisterHint =
    voiceTranscript &&
    (voiceTranscript.includes("白粉") ||
      voiceTranscript.includes("鼓包") ||
      voiceTranscript.includes("发白"));

  if (isBlisterHint) {
    return {
      ...DEMO_SCENARIOS.B,
      id: "custom-voice-b",
      title: "茶农实拍 / 语音问诊",
      image: imageDataUrl || "/images/tea_blister_blight.jpg",
      voiceTranscript,
    };
  }

  return {
    id: "custom-upload",
    title: voiceTranscript ? "语音描述智能初诊" : "病叶照片智能初诊",
    shortLabel: "基于上传样本生成启发式追问",
    image: imageDataUrl || "/images/tea_anthracnose_leaf.jpg",
    voiceTranscript,
    visualTags: voiceTranscript
      ? ["嫩芽焦边发黄", "芽头偏短", "局部叶片卷曲"]
      : ["叶缘焦斑", "叶肉失绿", "局部坏死"],
    confidence: 74,
    initialSummary: voiceTranscript
      ? `已提取您的语音描述：「${voiceTranscript}」。结合广西当前气候与物候期，初步锁定以下 2 类高发情况，请点选更符合茶园现状的一项。`
      : "AI 已完成上传病叶图像特征提取，识别到叶缘褐变与局部失绿斑块，疑似茶小绿叶蝉危害或茶炭疽病，请结合茶园实地情况确认。",
    suspects: voiceTranscript
      ? DEMO_SCENARIOS.A.suspects
      : [
          {
            id: "leafhopper",
            pestId: "leafhopper",
            name: "茶小绿叶蝉",
            subtitle: "刺吸式害虫 · 嫩梢为主",
            probability: 64,
            badge: "Top 1 疑似",
            fieldCheckTip: "主要发生在最顶端的嫩芽嫩叶，摇动茶蓬有小绿虫跳动",
            visualCue: "嫩叶焦边卷缩，老叶通常完好",
            image: "/images/tea_leafhopper_damage.jpg",
          },
          {
            id: "anthracnose",
            pestId: "anthracnose",
            name: "茶炭疽病",
            subtitle: "真菌病害 · 成叶边缘为主",
            probability: 36,
            badge: "Top 2 排除",
            fieldCheckTip: "多发生在中下部成熟叶边缘，病斑灰白干枯、边缘有深褐色界线",
            visualCue: "病斑表面可见细小黑色小粒点，摇树无虫",
            image: "/images/tea_anthracnose_leaf.jpg",
          },
        ],
  };
}

export const GUANGXI_PEST_KNOWLEDGE: PestKnowledgeItem[] = [
  // ================= 核心虫害 (8) =================
  {
    id: "leafhopper",
    name: "茶小绿叶蝉",
    alias: "假眼小绿叶蝉 / 浮尘子",
    category: "pest",
    earlySpringHigh: true,
    peakMonths: "4-6月、9-10月",
    guangxiDistribution: "三江、昭平、凌云、横州全区普遍高发",
    harmParts: "嫩芽、一芽二叶嫩梢",
    oneLineFeature: "嫩叶边缘先变黄后焦枯卷曲，轻摇茶蓬可见小绿虫横爬跳跃。",
    accentColor: "#2D5A27",
    image: "/images/tea_leafhopper_damage.jpg",
    typicalSymptoms: [
      "成虫和若虫用刺吸式口器吸食嫩芽汁液，芽头生长停滞、发硬变脆。",
      "受害嫩叶叶尖、叶缘先失绿发黄，随后变红褐色焦枯（俗称“焦边”）。",
      "制成的干茶碎末多、带青涩苦味，早春及夏秋茶减产最明显。",
    ],
    relations: [
      {
        targetName: "旱害 / 日灼",
        relationType: "易混淆",
        explanation: "都会引起嫩叶焦边，但旱害无活虫且向阳坡成片均匀发生。",
      },
      {
        targetId: "tea-thrips",
        targetName: "茶黄蓟马",
        relationType: "易混淆",
        explanation: "蓟马危害叶背出现红褐色条状锉痕，不像叶蝉以焦边为主。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "分批及时勤采嫩芽，带走大量叶蝉卵粒和低龄若虫。",
          "每亩插挂 20~25 张黄绿色诱虫粘板，板底高出茶蓬面 5~10 厘米。",
          "及时清除茶行及周边杂草，减少害虫藏身和产卵场所。",
        ],
        note: "采茶期首选方案，零农残风险。",
      },
      biological: [
        {
          name: "0.3% 印楝素乳油",
          usage: "800~1000 倍液傍晚均匀喷雾叶背",
          phiDays: 3,
        },
        {
          name: "0.5% 苦参碱水剂",
          usage: "800~1000 倍液喷雾，低毒植物源",
          phiDays: 5,
        },
        {
          name: "球孢白僵菌可湿性粉剂",
          usage: "傍晚阴湿天气喷雾，保护天敌蜘蛛",
          phiDays: 0,
        },
      ],
      chemical: [
        {
          name: "10% 联苯菊酯乳油",
          usage: "2500~3000 倍液蓬面扫喷",
          phiDays: 10,
          warning: "距采茶不足 10 天严禁使用",
        },
        {
          name: "10% 虫螨腈悬浮剂",
          usage: "1500~2000 倍液均匀喷雾",
          phiDays: 14,
          warning: "长安全间隔期，采茶前 14 天内禁用",
        },
      ],
    },
  },
  {
    id: "tea-geometrid",
    name: "灰茶尺蠖",
    alias: "茶尺蠖 / 拱拱虫 / 量步虫",
    category: "pest",
    earlySpringHigh: true,
    peakMonths: "3-5月、7-10月",
    guangxiDistribution: "三江、桂林、昭平连片茶园易暴发",
    harmParts: "嫩叶及成叶整片咬食",
    oneLineFeature: "幼虫爬行时身体拱起像量尺，暴发时几天就能把茶蓬啃光成光杆。",
    accentColor: "#3D6B35",
    typicalSymptoms: [
      "低龄幼虫把嫩叶啃出半透明小缺刻，3 龄后食量暴增，把整叶吃光只剩叶脉。",
      "幼虫受惊后会吐丝下垂，或笔直挺立在枝条上伪装成小茶枝。",
      "一年发生 6~7 代，3 月底至 4 月第一代防控是全年压低虫口的关键。",
    ],
    relations: [
      {
        targetId: "tea-tussock-moth",
        targetName: "茶毛虫",
        relationType: "易混淆",
        explanation: "茶毛虫浑身长毒毛且成群聚集，灰茶尺蠖体表光滑无毛、走路拱背。",
      },
      {
        targetId: "tea-leaf-beetle",
        targetName: "茶角胸叶甲",
        relationType: "易混淆",
        explanation: "叶甲咬出的孔洞呈不规则“筛网状”圆孔，尺蠖多从叶缘大口啃缺。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "茶园安装太阳能频振式杀虫灯（每 30 亩 1 盏）诱杀成虫蛾子。",
          "配合灰茶尺蠖性信息素诱捕器（每亩 3~4 套）干扰交配。",
          "秋冬季浅耕茶行培土，冻死或掩埋土表浅层越冬蛹。",
        ],
        note: "压低第一、二代蛾量效果显著。",
      },
      biological: [
        {
          name: "茶尺蠖核型多角体病毒 (EoNPV)",
          usage: "在 1~2 龄低龄幼虫高峰期喷雾，专杀尺蠖",
          phiDays: 0,
        },
        {
          name: "苏云金杆菌 (Bt) 可湿性粉剂",
          usage: "800 倍液傍晚喷雾，阴天效果更佳",
          phiDays: 0,
        },
        {
          name: "2.5% 鱼藤酮乳油",
          usage: "500~600 倍液均匀喷雾",
          phiDays: 5,
        },
      ],
      chemical: [
        {
          name: "10% 联苯菊酯乳油",
          usage: "2500 倍液喷雾，低龄期施药",
          phiDays: 10,
          warning: "采茶前 10 天内禁用",
        },
        {
          name: "2.5% 高效氯氟氰菊酯",
          usage: "2000~2500 倍液，注意轮换用药防抗性",
          phiDays: 10,
          warning: "每季最多使用 1 次，严禁超量",
        },
      ],
    },
  },
  {
    id: "orange-mite",
    name: "茶橙瘿螨",
    alias: "茶锈壁虱 / 红叶螨",
    category: "pest",
    earlySpringHigh: false,
    peakMonths: "4-6月、8-10月",
    guangxiDistribution: "广西高温少雨坡地茶园高发",
    harmParts: "嫩叶及成叶背面",
    oneLineFeature: "虫体极小肉眼难见，受害叶片失去光泽、主脉发红，整叶呈古铜色发硬。",
    accentColor: "#B45309",
    typicalSymptoms: [
      "成叶和嫩叶表面失去翠绿油光，逐渐变成暗淡的紫红色或古铜色。",
      "叶片主脉先变红褐色，叶缘向上微卷、质地变脆易折断。",
      "用 10 倍放大镜看叶背，可见大量橙红色胡萝卜状微小虫体和白色蜕皮。",
    ],
    relations: [
      {
        targetId: "leafhopper",
        targetName: "茶小绿叶蝉",
        relationType: "常伴发",
        explanation: "高温干旱季常与小绿叶蝉同时危害，导致芽叶既焦边又呈红铜色。",
      },
      {
        targetName: "缺肥红叶 / 日灼",
        relationType: "易混淆",
        explanation: "瘿螨红叶表面带灰白细粉（蜕皮），摸起来发涩不光滑。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "高温干旱期适当喷灌增湿，高湿环境可明显抑制螨类繁殖。",
          "分批及时采茶，减少栖息在嫩叶上的虫口基数。",
          "秋末封园时用石硫合剂清园，大幅压低越冬螨量。",
        ],
        note: "螨类繁殖极快，发现铜红叶要早干预。",
      },
      biological: [
        {
          name: "0.5% 藜芦碱可溶液剂",
          usage: "800~1000 倍液重点喷湿叶背",
          phiDays: 5,
        },
        {
          name: "99% 矿物油乳油（封园/非采茶期）",
          usage: "200 倍液均匀喷雾窒息螨虫",
          phiDays: 7,
        },
      ],
      chemical: [
        {
          name: "15% 哒螨灵乳油",
          usage: "2000~2500 倍液，重点喷叶背",
          phiDays: 14,
          warning: "安全间隔期 14 天，临近采茶严禁使用",
        },
        {
          name: "24% 螺螨酯悬浮剂",
          usage: "3000~4000 倍液，杀卵和若螨特效",
          phiDays: 14,
          warning: "仅限封园或距采茶 15 天以上使用",
        },
      ],
    },
  },
  {
    id: "spiny-whitefly",
    name: "黑刺粉虱",
    alias: "橘刺粉虱 / 黑虱子",
    category: "pest",
    earlySpringHigh: true,
    peakMonths: "4-5月、7-8月、9-10月",
    guangxiDistribution: "昭平、三江、凌云郁闭老茶园高发",
    harmParts: "茶树中下部成叶背面",
    oneLineFeature: "叶背密布芝麻大小黑亮带白边的小虫，拨动茶丛飞起灰白色小飞蛾，极易引来黑煤病。",
    accentColor: "#374151",
    typicalSymptoms: [
      "成虫为灰白色微小飞虫，早晨扒开茶蓬下部，可见成群小飞虫惊起乱飞。",
      "若虫固定在茶树中下部老叶背面，呈漆黑椭圆形，边缘有一圈白色蜡丝。",
      "害虫排泄大量黏糊糊的“蜜露”，落到下层叶片上迅速长出黑烟灰状霉层。",
    ],
    relations: [
      {
        targetId: "sooty-mold",
        targetName: "茶煤病",
        relationType: "易诱发",
        explanation: "黑刺粉虱排泄的蜜露是茶煤病菌的温床，治煤病必须先治粉虱！",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "疏枝修剪、去除过密细弱枝和下垂枝，让茶蓬下部通风透光。",
          "成虫羽化盛期，在茶蓬中下部挂黄色粘虫板诱杀成虫。",
          "避免偏施氮肥，保持茶园行间清爽排水。",
        ],
        note: "改善茶蓬透光率是根治粉虱和煤病的基础。",
      },
      biological: [
        {
          name: "韦伯虫座孢菌（寄生真菌）",
          usage: "雨后高湿天气喷施，可持续寄生杀灭若虫",
          phiDays: 0,
        },
        {
          name: "0.5% 苦参碱水剂",
          usage: "800 倍液重点喷透茶蓬中下部叶背",
          phiDays: 5,
        },
      ],
      chemical: [
        {
          name: "25% 噻嗪酮可湿性粉剂",
          usage: "1000~1500 倍液，在 1~2 龄若虫盛期喷叶背",
          phiDays: 10,
          warning: "距采茶不足 10 天禁用；勿在桑园附近漂移",
        },
        {
          name: "10% 联苯菊酯乳油",
          usage: "2500 倍液兼治成虫与低龄若虫",
          phiDays: 10,
          warning: "采茶前 10 天内严禁使用",
        },
      ],
    },
  },
  {
    id: "tea-thrips",
    name: "茶黄蓟马",
    alias: "茶棍蓟马",
    category: "pest",
    earlySpringHigh: false,
    peakMonths: "5-9月高温干旱期",
    guangxiDistribution: "横州、凌云、昭平夏秋茶园常见",
    harmParts: "茶芽及嫩叶背面",
    oneLineFeature: "嫩叶背面出现两条或多条红褐色纵行“锉伤疤痕”，叶片僵硬卷缩无光泽。",
    accentColor: "#CA8A04",
    typicalSymptoms: [
      "虫体极细小呈金黄色，像小碎屑一样躲在未展开的茶芽缝和叶背。",
      "嫩叶背面沿主脉两侧出现红褐色条状粗糙疤痕，像被细砂纸磨过一样。",
      "夏秋高温少雨时暴发极快，受害嫩芽变小僵化，几乎无茶可采。",
    ],
    relations: [
      {
        targetId: "leafhopper",
        targetName: "茶小绿叶蝉",
        relationType: "易混淆",
        explanation: "叶蝉以叶缘焦枯为主；蓟马重点在叶背出现纵向红褐色锉伤纹。",
      },
      {
        targetId: "orange-mite",
        targetName: "茶橙瘿螨",
        relationType: "常伴发",
        explanation: "高温干旱季二者常同时发生，加剧夏秋茶僵叶失水。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "每亩悬挂 20~25 张蓝色粘虫板（蓟马趋蓝性最强），高出蓬面 10 厘米。",
          "适时喷灌浇水保湿，并勤采茶芽带走芽内隐蔽虫体。",
        ],
        note: "蓝板诱杀对茶黄蓟马效果远好于黄板。",
      },
      biological: [
        {
          name: "60g/L 乙基多杀菌素悬浮剂",
          usage: "1500~2000 倍液傍晚喷雾（微生物源）",
          phiDays: 5,
        },
        {
          name: "0.3% 印楝素乳油",
          usage: "800 倍液喷透嫩芽与叶背",
          phiDays: 3,
        },
      ],
      chemical: [
        {
          name: "10% 虫螨腈悬浮剂",
          usage: "1500 倍液喷雾，渗透性好",
          phiDays: 14,
          warning: "安全间隔期 14 天，采茶前 2 周严禁施用",
        },
      ],
    },
  },
  {
    id: "tea-tussock-moth",
    name: "茶毛虫",
    alias: "毒毛虫 / 摆头虫",
    category: "pest",
    earlySpringHigh: true,
    peakMonths: "3-5月、8-9月",
    guangxiDistribution: "广西山地茶园局部点片发生",
    harmParts: "成叶、老叶及嫩梢",
    oneLineFeature: "成群扎堆啃食叶片，幼虫背上长满黄黑毒毛，采茶手碰到会奇痒起红疹。",
    accentColor: "#991B1B",
    typicalSymptoms: [
      "低龄幼虫几十头挤在一片叶背取食，把叶子啃成透明白膜状“天窗”。",
      "3 龄后分散啃食整张叶片，并带有剧烈刺激性毒毛，严重影响茶农下地采茶。",
      "卵块产在老叶背面，外面覆盖一层像黄褐色绒棉一样的毛。",
    ],
    relations: [
      {
        targetId: "tea-geometrid",
        targetName: "灰茶尺蠖",
        relationType: "易混淆",
        explanation: "灰茶尺蠖无毒毛、单头分散；茶毛虫有毒毛且低龄期明显扎堆群聚。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "人工巡园发现卵块（叶背黄绒团）或刚孵化的扎堆幼虫枝条，戴手套剪除深埋。",
          "安装杀虫灯或茶毛虫性诱剂诱杀成虫蛾子。",
          "切忌徒手拍打，防止毒毛沾染皮肤和眼睛！",
        ],
        note: "低龄群聚期人工摘除省钱又零农残，务必做好防护。",
      },
      biological: [
        {
          name: "茶毛虫核型多角体病毒 (EpNPV)",
          usage: "低龄群聚期定向点喷",
          phiDays: 0,
        },
        {
          name: "苏云金杆菌 (Bt) 悬浮剂",
          usage: "500~800 倍液傍晚喷雾",
          phiDays: 0,
        },
      ],
      chemical: [
        {
          name: "2.5% 高效氯氟氰菊酯",
          usage: "2500 倍液局部点喷虫窝",
          phiDays: 10,
          warning: "距采茶不足 10 天严禁使用",
        },
      ],
    },
  },
  {
    id: "tea-leaf-beetle",
    name: "茶角胸叶甲",
    alias: "黑壳虫 / 跳甲",
    category: "pest",
    earlySpringHigh: false,
    peakMonths: "4-6月",
    guangxiDistribution: "桂北三江、桂东昭平林缘茶园多见",
    harmParts: "嫩叶及成叶",
    oneLineFeature: "黑褐色反光小硬壳虫，把茶叶咬出一个个小圆孔像“筛子”，受惊立刻装死滚落地面。",
    accentColor: "#4B5563",
    typicalSymptoms: [
      "成虫为红褐至黑褐色小甲虫，有金属光泽，专挑嫩叶和二三叶咬出密密麻麻小圆孔。",
      "早晚和阴天最活跃，手一碰茶枝立刻缩脚“假死”掉进土缝或枯叶里。",
      "幼虫藏在土里啃食茶树须根，影响树势恢复。",
    ],
    relations: [
      {
        targetId: "tea-geometrid",
        targetName: "灰茶尺蠖",
        relationType: "易混淆",
        explanation: "叶甲啃洞呈散点圆孔，尺蠖多从叶片边缘大片缺刻啃食。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "利用成虫假死习性，早晨露水未干时在树下铺塑料布，摇树振落集中消灭。",
          "秋季深翻茶行泥土并清草，破坏地下越冬幼虫和蛹的栖息环境。",
        ],
        note: "人工振落捕杀在成虫出土高峰期非常管用。",
      },
      biological: [
        {
          name: "绿僵菌 / 白僵菌颗粒剂",
          usage: "结合中耕撒施茶行表土，杀灭地下幼虫",
          phiDays: 0,
        },
        {
          name: "2.5% 鱼藤酮乳油",
          usage: "500 倍液傍晚成虫活动时喷雾",
          phiDays: 5,
        },
      ],
      chemical: [
        {
          name: "10% 联苯菊酯乳油",
          usage: "2000~2500 倍液傍晚喷施蓬面及地面",
          phiDays: 10,
          warning: "距采茶不足 10 天禁用",
        },
      ],
    },
  },
  {
    id: "green-mirid-bug",
    name: "绿盲蝽",
    alias: "花叶虫 / 小臭虫",
    category: "pest",
    earlySpringHigh: true,
    peakMonths: "3-5月早春高发",
    guangxiDistribution: "三江、桂林早春名优茶区重点防范",
    harmParts: "早春萌发的新芽、嫩叶",
    oneLineFeature: "刚冒头的嫩芽出现针尖小红点，叶子长大后裂开变成破洞碎叶，早春茶卖相大跌。",
    accentColor: "#15803D",
    typicalSymptoms: [
      "早春茶芽刚露白时被刺吸，出现针尖大小的红褐色小黑点。",
      "随着嫩叶展开，小黑点拉扯裂开形成不规则破洞、叶缘残缺，俗称“破叶疯”。",
      "成虫行动敏捷，清晨露水时易在蓬面发现，太阳一出来就飞走躲藏。",
    ],
    relations: [
      {
        targetId: "white-scab",
        targetName: "茶白星病",
        relationType: "易混淆",
        explanation: "早春都在嫩叶上出小点，但绿盲蝽穿孔边缘破烂无白灰圆斑，白星病有灰白斑心。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "早春芽萌发前彻底清除茶园周边蒿类、杂草，消灭越冬卵源。",
          "每亩挂 15~20 张绿色或黄绿色粘虫板，配合绿盲蝽性诱剂。",
        ],
        note: "清杂草 + 芽前预防比出芽后再补救有效得多。",
      },
      biological: [
        {
          name: "0.5% 苦参碱水剂",
          usage: "800 倍液在清晨 8 点前蓬面喷雾",
          phiDays: 5,
        },
        {
          name: "0.3% 印楝素乳油",
          usage: "800 倍液清晨喷雾驱避兼杀若虫",
          phiDays: 3,
        },
      ],
      chemical: [
        {
          name: "22% 噻虫·高氯氟微囊悬浮剂",
          usage: "仅限越冬卵孵化期（采茶前 15 天以上）封园喷施",
          phiDays: 14,
          warning: "春茶开采前 14 天内严禁使用",
        },
      ],
    },
  },

  // ================= 核心病害 (4) =================
  {
    id: "blister-blight",
    name: "茶饼病",
    alias: "叶肿病 / 肉包子病",
    category: "disease",
    earlySpringHigh: true,
    peakMonths: "3-5月、9-11月",
    guangxiDistribution: "三江、凌云、昭平高山云雾阴湿茶园高发",
    harmParts: "嫩叶、嫩茎、幼芽",
    oneLineFeature: "嫩叶叶面凹陷发黄，叶背鼓起白色粉状“小馒头”肉包，雨雾天扩散极快。",
    accentColor: "#047857",
    image: "/images/tea_blister_blight.jpg",
    typicalSymptoms: [
      "初期嫩叶上出现淡黄绿色油渍状小圆点，对光看半透明。",
      "3~5 天后病斑扩大，叶面下凹，叶背明显隆起形成半球形鼓包，表面长满雪白绒粉。",
      "后期白粉脱落，病斑变黑褐色干枯穿孔，嫩茎发病会肿胀弯曲甚至整梢枯死。",
    ],
    relations: [
      {
        targetId: "white-scab",
        targetName: "茶白星病",
        relationType: "易混淆",
        explanation: "同为高山早春低温高湿病害，但茶白星病斑扁平细小无鼓包，茶饼病叶背明显凸起白粉包。",
      },
      {
        targetId: "anthracnose",
        targetName: "茶炭疽病",
        relationType: "易混淆",
        explanation: "茶炭疽病主要危害成叶边缘、病斑平展发灰；茶饼病专攻嫩叶并鼓白包。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "雨停后第一时间人工摘除带白粉鼓包的病叶、病梢，装袋带出茶园深埋（绝不能乱丢茶行！）。",
          "修剪过密遮阴枝，开沟排清茶园积水，降低茶蓬湿度、增加透光。",
          "增施磷钾肥和有机肥，切忌偏施氮肥导致茶芽过嫩抗病差。",
        ],
        note: "白粉孢子随风和雨水飞溅传播，趁白粉未散前摘除最有效。",
      },
      biological: [
        {
          name: "1000 亿芽孢/克 枯草芽孢杆菌",
          usage: "800 倍液于雨后晴天傍晚喷雾预防扩展",
          phiDays: 0,
        },
        {
          name: "2% 宁南霉素水剂",
          usage: "300~500 倍液均匀喷雾嫩梢",
          phiDays: 5,
        },
      ],
      chemical: [
        {
          name: "25% 吡唑醚菌酯悬浮剂",
          usage: "1500~2000 倍液雨停后保护+治疗喷雾",
          phiDays: 10,
          warning: "安全间隔期 10 天，采茶前 10 天内禁用",
        },
        {
          name: "77% 氢氧化铜可湿性粉剂（非采茶期）",
          usage: "600~800 倍液清园保护，切勿高温强光喷施",
          phiDays: 14,
          warning: "铜制剂易留药斑，仅限封园或采后 14 天以上使用",
        },
      ],
    },
  },
  {
    id: "anthracnose",
    name: "茶炭疽病",
    alias: "茶褐枯病",
    category: "disease",
    earlySpringHigh: false,
    peakMonths: "5-6月、8-9月梅雨季",
    guangxiDistribution: "广西雨季湿热茶园普遍发生",
    harmParts: "当年生成叶、老叶边缘或叶尖",
    oneLineFeature: "成叶叶尖或叶缘先变暗绿水渍状，随后枯成灰白色大片干斑，上面密布细小黑点。",
    accentColor: "#9A3412",
    image: "/images/tea_anthracnose_leaf.jpg",
    typicalSymptoms: [
      "多从成熟叶的叶尖或叶缘开始发病，初期为暗绿色水渍状，很快转为红褐色。",
      "后期病斑变灰白色干枯，与健康绿叶之间有一道清晰明显的深褐色分界线。",
      "对着阳光仔细看灰白病斑表面，能看到许多针尖大小的黑色小粒点，容易引起早期落叶。",
    ],
    relations: [
      {
        targetId: "blister-blight",
        targetName: "茶饼病",
        relationType: "易混淆",
        explanation: "茶饼病危害嫩芽且叶背鼓白粉包；茶炭疽病主要长在成叶叶缘且平展带小黑点。",
      },
      {
        targetId: "leafhopper",
        targetName: "茶小绿叶蝉",
        relationType: "易混淆",
        explanation: "叶蝉焦边多集中在嫩芽且摇树有虫；炭疽病多在中下层成叶，病健交界清晰。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "及时清理茶园落叶和枯病枝，集中带离茶园减少越冬菌源。",
          "疏通茶园排水沟，避免梅雨季茶树长期沤根树势衰弱。",
          "增施腐熟农家肥与钾肥，提高叶片角质层抗病能力。",
        ],
        note: "树势弱、积水、偏施氮肥的茶园最容易暴发炭疽病。",
      },
      biological: [
        {
          name: "1000 亿芽孢/克 枯草芽孢杆菌",
          usage: "800 倍液叶面喷雾预防侵染",
          phiDays: 0,
        },
        {
          name: "0.5% 几丁聚糖水剂",
          usage: "500 倍液增强茶树抗病免疫力",
          phiDays: 0,
        },
      ],
      chemical: [
        {
          name: "25% 吡唑醚菌酯悬浮剂",
          usage: "1500~2000 倍液在发病初期喷雾",
          phiDays: 10,
          warning: "安全间隔期 10 天，临近采茶严禁使用",
        },
        {
          name: "10% 苯醚甲环唑水分散粒剂",
          usage: "1500 倍液均匀喷雾",
          phiDays: 14,
          warning: "安全间隔期 14 天，仅限长间隔期使用",
        },
      ],
    },
  },
  {
    id: "sooty-mold",
    name: "茶煤病",
    alias: "煤污病 / 黑烟灰病",
    category: "disease",
    earlySpringHigh: false,
    peakMonths: "4-6月、9-11月",
    guangxiDistribution: "荫蔽潮湿、粉虱或蚧壳虫较重茶园",
    harmParts: "叶片正面及枝干表面",
    oneLineFeature: "叶片和枝条像被锅底黑灰盖住一样发黑发暗，用手能蹭掉黑皮，几乎全由虫害蜜露引起。",
    accentColor: "#1F2937",
    typicalSymptoms: [
      "初期叶片正面出现灰黑色小煤点，逐渐连成一整片乌黑发亮的“黑锅灰”霉层。",
      "黑霉遮挡阳光，茶树无法光合作用，抽芽稀少、叶片发黄脱落。",
      "翻看上方茶蓬的叶背，通常能找到大量黑刺粉虱、蚜虫或蚧壳虫。",
    ],
    relations: [
      {
        targetId: "spiny-whitefly",
        targetName: "黑刺粉虱",
        relationType: "常伴发",
        explanation: "90% 的茶煤病由黑刺粉虱排泄蜜露引发，治病先治虫，否则越喷越重！",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "第一步先查治上方叶片的黑刺粉虱、蚜虫或蚧壳虫，断掉蜜露来源！",
          "对郁闭老茶园适度修剪透光，剪除黑霉严重的老弱下垂枝。",
          "开沟排湿，改善茶园行间通风。",
        ],
        note: "记住口诀：治煤先治虫，通风黑自退。",
      },
      biological: [
        {
          name: "0.5% 苦参碱 + 枯草芽孢杆菌复配",
          usage: "先控虫再抑菌，雨后晴天傍晚喷透中下部",
          phiDays: 5,
        },
      ],
      chemical: [
        {
          name: "石硫合剂（冬季封园清园专用）",
          usage: "冬剪后 0.5~0.8 波美度彻底洗蓬清园",
          phiDays: 30,
          warning: "严禁在春茶萌发期及采茶季使用！仅限冬季封园",
        },
        {
          name: "45% 代森铵 / 合规铜制剂（非采茶期）",
          usage: "仅限封园修剪后清理严重黑霉枝干",
          phiDays: 14,
          warning: "采茶前 14 天内严禁使用",
        },
      ],
    },
  },
  {
    id: "white-scab",
    name: "茶白星病",
    alias: "白星病 / 胡椒斑",
    category: "disease",
    earlySpringHigh: true,
    peakMonths: "3-5月高山早春茶园",
    guangxiDistribution: "三江、凌云海拔 600 米以上高山云雾茶园高发",
    harmParts: "早春嫩芽、一芽二叶嫩叶",
    oneLineFeature: "嫩叶布满密密麻麻针尖大小的灰白色小圆点，像撒了盐星，边缘带紫褐圈。",
    accentColor: "#6B7280",
    typicalSymptoms: [
      "早春低温多雾时，嫩叶表面突然冒出大量直径 1~2 毫米的灰白色小圆斑。",
      "病斑中央略凹陷发白、仔细看有极细小黑点，四周有一圈明显的紫褐色细边。",
      "严重时病斑连片使嫩芽卷曲变脆，制成的春茶带明显苦涩味。",
    ],
    relations: [
      {
        targetId: "blister-blight",
        targetName: "茶饼病",
        relationType: "易混淆",
        explanation: "两者都爱在早春高山雾天发病；白星病是扁平小圆点，茶饼病叶背会鼓白粉包。",
      },
      {
        targetId: "green-mirid-bug",
        targetName: "绿盲蝽",
        relationType: "易混淆",
        explanation: "绿盲蝽造成的是不规则碎裂破洞，没有紫褐边灰白圆斑。",
      },
    ],
    controlPlan: {
      physicalAgronomic: {
        methods: [
          "早春分批抢采、嫩采，把初期病芽及时采下减少病斑产孢传播。",
          "增施有机肥和磷钾肥，增强高山茶园早春抗寒抗病力。",
          "合理疏除茶园遮阴过密的林木，改善上午见光散热。",
        ],
        note: "高山早春茶园重点靠勤采 + 增施磷钾肥防控。",
      },
      biological: [
        {
          name: "2% 宁南霉素水剂",
          usage: "400 倍液在发病初期晴天傍晚喷雾",
          phiDays: 5,
        },
        {
          name: "1000 亿芽孢/克 枯草芽孢杆菌",
          usage: "800 倍液预防保护嫩梢",
          phiDays: 0,
        },
      ],
      chemical: [
        {
          name: "25% 吡唑醚菌酯悬浮剂",
          usage: "1500~2000 倍液雨停后喷雾",
          phiDays: 10,
          warning: "安全间隔期 10 天，采茶前 10 天内禁用",
        },
        {
          name: "10% 苯醚甲环唑水分散粒剂",
          usage: "1500 倍液喷雾保护嫩梢",
          phiDays: 14,
          warning: "安全间隔期 14 天，临近采茶严禁使用",
        },
      ],
    },
  },
];
