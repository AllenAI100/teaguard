import { GUANGXI_PEST_KNOWLEDGE, HARVEST_WINDOW_OPTIONS } from "@/data/guangxiData";
import {
  ActionStep,
  DecisionReport,
  DiagnosisRecord,
  GuardrailBanner,
  HarvestWindow,
  RegionInfo,
} from "@/types/tea";

export function getHarvestLabel(window: HarvestWindow): string {
  return (
    HARVEST_WINDOW_OPTIONS.find((opt) => opt.value === window)?.label ??
    "4-7天"
  );
}

export function generateDecisionReport(params: {
  confirmedId: string;
  harvestWindow: HarvestWindow;
  region: RegionInfo;
}): DecisionReport {
  const { confirmedId, harvestWindow, region } = params;
  const harvestLabel = getHarvestLabel(harvestWindow);
  const isNearHarvest = harvestWindow === "within-3" || harvestWindow === "4-7";
  const isMediumHarvest = harvestWindow === "7-15";
  const isRainy = region.rainAlert;

  // Special non-pest case: 旱害 / 日灼
  if (confirmedId === "drought-scorch") {
    const pesticideGuardrail: GuardrailBanner = {
      type: "pesticide",
      level: "safe",
      title: "【农残安全校验通过 · 无需用药】",
      message:
        "经确认属于非虫害引起的旱害/日灼，严禁盲目喷洒杀虫剂，避免白花钱又增加农残风险。",
    };

    const weatherGuardrail: GuardrailBanner = isRainy
      ? {
          type: "weather",
          level: "warning",
          title: "【气象利好提醒】",
          message: `${region.weatherSummary}（降雨概率 ${region.rainfallProb}%），天然降雨将明显缓解旱情，今日无需叶面喷水或追肥。`,
        }
      : {
          type: "weather",
          level: "safe",
          title: "【气象作业提示】",
          message: "未来 48 小时无明显降雨，建议避开正午高温，于傍晚 17:00 后开展抗旱补水。",
        };

    const actionSteps: ActionStep[] = [
      {
        stepNumber: 1,
        timingTag: "今天马上做",
        title: "先停药，用干草/秸秆盖住茶行泥土",
        detail:
          "千万别再按虫害打药！今天先用稻草、芒草铺在茶行根部（厚 5~8 厘米），把土里水分保住，降温护根。",
      },
      {
        stepNumber: 2,
        timingTag: isRainy ? "明天雨停后做" : "傍晚凉快时做",
        title: isRainy
          ? "借雨水自然回墒，雨后轻采焦边芽头"
          : "傍晚给向阳坡茶树灌一次“跑马水”",
        detail: isRainy
          ? "明天有雨正好帮茶园解渴。雨停天晴后，把已经烤焦发硬的芽头轻采清理掉，促发下一轮壮芽。"
          : "等傍晚太阳落山土温降下来再浇水或微喷，切忌中午大太阳直接浇冷水伤根。",
      },
      {
        stepNumber: 3,
        timingTag: "关键避坑提醒",
        title: "绝不喷高浓度叶面肥，防二次烧叶",
        detail:
          "茶树正缺水受热时，喷尿素或叶面肥会把嫩叶烧得更焦。等连阴雨或土壤湿润恢复后再补肥。",
        isWarning: true,
      },
    ];

    return {
      confirmedId: "drought-scorch",
      confirmedName: "茶园旱害 / 日灼",
      severityLabel: "生理性胁迫 · 无需农药",
      summary:
        "排除茶小绿叶蝉虫害，判断为高温干旱导致的嫩梢焦边，重点做好保墒降温与养根促芽。",
      harvestWindow,
      harvestLabel,
      region,
      pesticideGuardrail,
      weatherGuardrail,
      actionSteps,
      recommendedProducts: [
        {
          name: "茶行稻草/杂草覆盖保墒",
          type: "物理农艺",
          phiDays: 0,
          note: "降温 3~5°C，零农残",
        },
        {
          name: "遮阳网临时拉设（幼龄茶园）",
          type: "物理农艺",
          phiDays: 0,
          note: "向阳坡重点遮荫",
        },
      ],
      speechScript: `茶园卫士为您播报。您确认的情况是茶园旱害日灼，不是虫害，不需要打农药。第一，今天先停药，用稻草把茶行根部盖住保水。第二，${
        isRainy
          ? "明天有雨能帮茶园解渴，雨停后再把焦边老芽轻采掉。"
          : "今天傍晚凉快时给茶树浇水抗旱，千万别中午浇。"
      }第三，切记别喷高浓度叶面肥，避免二次烧叶。`,
    };
  }

  // Standard pest / disease lookup from Guangxi 12-item knowledge base
  const pest =
    GUANGXI_PEST_KNOWLEDGE.find((item) => item.id === confirmedId) ??
    GUANGXI_PEST_KNOWLEDGE[0];

  const blockedChemNames = pest.controlPlan.chemical.map(
    (c) => `${c.name}（安全间隔期 ${c.phiDays} 天）`
  );

  // 1. Build Pesticide Guardrail
  let pesticideGuardrail: GuardrailBanner;
  if (isNearHarvest) {
    pesticideGuardrail = {
      type: "pesticide",
      level: "danger",
      title: "【农残安全护栏已生效】",
      message:
        "距采茶不足安全间隔期，已自动屏蔽化学农药，切换为绿色防控方案",
      blockedItems: blockedChemNames,
    };
  } else if (isMediumHarvest) {
    const longPhiBlocked = pest.controlPlan.chemical
      .filter((c) => c.phiDays > 10)
      .map((c) => `${c.name}（需 ${c.phiDays} 天）`);
    pesticideGuardrail = {
      type: "pesticide",
      level: "caution",
      title: "【农残安全提醒 · 严格控期】",
      message: `距采茶 ${harvestLabel}，仅限选用安全间隔期 ≤7 天的生物制剂或绿色方案，已拦截长残留药剂。`,
      blockedItems: longPhiBlocked.length > 0 ? longPhiBlocked : undefined,
    };
  } else {
    pesticideGuardrail = {
      type: "pesticide",
      level: "safe",
      title: "【农残安全校验通过】",
      message: `距下次采茶 ${harvestLabel}，满足合规用药安全间隔期，仍建议绿色防控优先、严控施药次数。`,
    };
  }

  // 2. Build Weather Guardrail
  const weatherGuardrail: GuardrailBanner = isRainy
    ? {
        type: "weather",
        level: "warning",
        title: "【气象护栏】",
        message: region.weatherGuardrailText,
      }
    : {
        type: "weather",
        level: "safe",
        title: "【气象校验通过】",
        message: region.weatherGuardrailText,
      };

  // 3. Build Plain-Language 1-2-3 Action Steps tailored by pest + guardrails
  let actionSteps: ActionStep[] = [];
  let recommendedProducts: DecisionReport["recommendedProducts"] = [];

  if (pest.id === "leafhopper") {
    if (isNearHarvest) {
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: "趁雨前分批抢采嫩芽，顺手插上黄绿粘板",
          detail:
            "把符合标准的嫩芽抓紧抢采下来，能顺带清走六成以上的虫卵；同时每亩插 20~25 张黄绿诱虫板，板底高出茶蓬一拳（5~10 厘米），零农残快速压虫。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "明后天采完做",
          title: isRainy
            ? "等雨停露水干，检查粘板并清茶行杂草"
            : "采茶结束后再补喷一次生物制剂压虫口",
          detail: isRainy
            ? "今天明日有雨，千万别白喷雾。等雨停天放晴、本轮春茶采完后，把茶行杂草割干净，再视虫量喷一次 0.3% 印楝素或球孢白僵菌巩固。"
            : "把本轮芽叶采干净后，选傍晚 16:30 后喷一次球孢白僵菌或 0.3% 印楝素（间隔期 3 天），把藏在叶背的若虫压下去。",
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "千万别偷偷打联苯菊酯或虫螨腈！",
          detail:
            "离采茶不到 7 天，化学农药肯定来不及降解，卖茶农残快检不过关会被退货扣钱！坚持物理粘板 + 抢采最稳妥。",
          isWarning: true,
        },
      ];
      recommendedProducts = [
        {
          name: "黄绿色诱虫粘板（20~25张/亩）",
          type: "物理农艺",
          phiDays: 0,
          note: "采茶期随时可用，零农残",
        },
        {
          name: "分批勤采嫩芽带走虫卵",
          type: "物理农艺",
          phiDays: 0,
          note: "直接降低虫口基数",
        },
        {
          name: "球孢白僵菌（采后雨停可用）",
          type: "生物制剂",
          phiDays: 0,
          note: "生物防虫，不伤天敌",
        },
      ];
    } else {
      const bio = pest.controlPlan.biological[0];
      const chem = pest.controlPlan.chemical[0];
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: isRainy
            ? "今日严禁打药！先插黄绿粘板 + 清杂草"
            : "每亩挂 20 张黄绿板，准备傍晚喷雾",
          detail: isRainy
            ? "未来 48 小时有中雨，今天打药全会被雨水冲掉白花钱。先插黄绿粘板诱杀成虫，顺手割除茶行边杂草。"
            : "每亩插 20 张黄绿粘板压成虫，同时备好药械，等傍晚 16:30 以后太阳落山再打药，药效最好还不伤茶芽。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "傍晚规范施药",
          title: isMediumHarvest
            ? `雨停叶干后，喷施生物制剂 ${bio.name}`
            : `雨停傍晚喷施 ${bio.name} 或合规药剂 ${chem.name}`,
          detail: isMediumHarvest
            ? `距采茶 ${harvestLabel}，优先用 ${bio.name}（${bio.usage}，安全间隔期仅 ${bio.phiDays} 天），喷头朝上重点打湿嫩叶背面。`
            : `待降雨结束茶蓬无明水后，优先喷 ${bio.name}；若百叶虫量超 15 头，可选 ${chem.name}（${chem.usage}，安全间隔期 ${chem.phiDays} 天），重点扫喷嫩梢叶背。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "记录好施药日期，不到安全间隔期不开采",
          detail:
            "打完药在日历划好勾，务必足天数再采茶；同时不要随意加大药量，避免杀死茶园蜘蛛等吃虫好帮手。",
          isWarning: true,
        },
      ];
      recommendedProducts = [
        {
          name: bio.name,
          type: "生物制剂",
          phiDays: bio.phiDays,
          note: bio.usage,
        },
        ...(!isMediumHarvest
          ? [
              {
                name: chem.name,
                type: "合规化学药剂" as const,
                phiDays: chem.phiDays,
                note: `重发生时可选，严守 ${chem.phiDays} 天间隔期`,
              },
            ]
          : []),
      ];
    }
  } else if (pest.id === "blister-blight") {
    if (isNearHarvest) {
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: "趁白粉未散，手工摘除带鼓包的病叶装袋带走",
          detail:
            "茶饼病白粉一吹就满园传！今天抓紧把长白包的嫩叶、嫩枝轻轻摘进塑料袋，带出茶园挖坑深埋，千万别随手丢在茶行地上。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "采茶后马上做",
          title: isRainy
            ? "雨停清沟排湿，采完茶喷一次枯草芽孢杆菌"
            : "疏通茶园排水沟，并喷施枯草芽孢杆菌护芽",
          detail: isRainy
            ? "今明有中雨，今日严禁打药。等雨一停立刻清通茶行水沟降湿度；本轮茶采完后，傍晚喷一次枯草芽孢杆菌（安全间隔期 0 天）护住新芽。"
            : "降低茶园湿气最防茶饼病。及时疏除过密遮阴枝，傍晚喷施枯草芽孢杆菌（安全间隔期 0 天）保护健康嫩梢。",
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "临近采茶严禁喷吡唑醚菌酯和铜制剂！",
          detail:
            "化学杀菌剂需要 10~14 天才能降解，且铜制剂会在茶叶上留药斑影响卖相。采茶前只做摘病叶 + 降湿 + 零间隔期生防菌。",
          isWarning: true,
        },
      ];
      recommendedProducts = [
        {
          name: "人工摘除病叶装袋深埋",
          type: "物理农艺",
          phiDays: 0,
          note: "阻断白粉孢子二次扩散",
        },
        {
          name: "1000亿芽孢/克 枯草芽孢杆菌",
          type: "生物制剂",
          phiDays: 0,
          note: "采茶期可用，雨停后喷雾",
        },
      ];
    } else {
      const bio = pest.controlPlan.biological[0];
      const chem = pest.controlPlan.chemical[0];
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: isRainy
            ? "今日严禁打药！先摘白粉病叶装袋带离茶园"
            : "先人工摘除重病白包叶，疏通排水沟",
          detail: isRainy
            ? "未来 48 小时有中雨，现在打药马上被冲走既浪费钱又污染茶山。今天先集中摘除鼓白粉的病叶装袋深埋，顺手疏通排水沟。"
            : "先把鼓起白粉的病叶装袋带走深埋，剪除过密遮阴枝通风见光，避免孢子继续传染健康嫩芽。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "傍晚及时喷防",
          title: isMediumHarvest
            ? `雨停叶干后，喷施 ${bio.name} 或 2% 宁南霉素`
            : `雨停露水干后，抢抓窗口喷施 ${chem.name}`,
          detail: isMediumHarvest
            ? `等雨停茶叶表面不滴水，傍晚喷施 2% 宁南霉素（400 倍液，安全间隔期 5 天）或 ${bio.name}，重点喷湿嫩梢和叶背。`
            : `茶饼病怕晴暖通风，等雨停叶片晾干后，抢在下一轮雾雨前喷一次 ${chem.name}（${chem.usage}，安全间隔期 ${chem.phiDays} 天），把病斑彻底压死。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "摘下的病叶绝不能扔地上，也别偏施尿素",
          detail:
            "扔在地上的病叶遇雨还会往上飞孢子；同时这阵子少施纯氮肥，多补点磷钾肥让茶芽长结实，茶饼病就不容易找上门。",
          isWarning: true,
        },
      ];
      recommendedProducts = [
        {
          name: bio.name,
          type: "生物制剂",
          phiDays: bio.phiDays,
          note: bio.usage,
        },
        ...(!isMediumHarvest
          ? [
              {
                name: chem.name,
                type: "合规化学药剂" as const,
                phiDays: chem.phiDays,
                note: `雨停后喷雾，严格执行 ${chem.phiDays} 天安全间隔期`,
              },
            ]
          : [
              {
                name: "2% 宁南霉素水剂",
                type: "生物制剂" as const,
                phiDays: 5,
                note: "300~500 倍液，短安全间隔期",
              },
            ]),
      ];
    }
  } else {
    // Generic intelligent generator for all other pests & diseases (white-scab, anthracnose, etc.)
    const primaryAgronomic = pest.controlPlan.physicalAgronomic.methods[0];
    const secondaryAgronomic =
      pest.controlPlan.physicalAgronomic.methods[1] ??
      "做好茶园清园与排湿通风，减少病虫滋生环境。";
    const bio = pest.controlPlan.biological[0];
    const chem = pest.controlPlan.chemical[0];

    actionSteps = [
      {
        stepNumber: 1,
        timingTag: "今天马上做",
        title: isNearHarvest
          ? `立即切换绿色防控：${pest.category === "disease" ? "清病叶降湿" : "物理诱杀/抢采"}`
          : isRainy
            ? "今日有雨暂缓喷药，先做田间农艺清理"
            : `先做农艺措施，压低${pest.name}基数`,
        detail: `${primaryAgronomic}${isRainy ? "（未来 48 小时有雨，切勿冒雨喷雾）" : ""}`,
      },
      {
        stepNumber: 2,
        timingTag: isRainy ? "明天雨停后做" : "接下来 1-2 天做",
        title: isNearHarvest
          ? `雨停采后可用生物制剂 ${bio.name} 巩固`
          : isMediumHarvest
            ? `雨停傍晚选用低毒生物制剂：${bio.name}`
            : `雨停叶干后按需喷施：${bio.name}${chem ? ` / ${chem.name}` : ""}`,
        detail: isNearHarvest
          ? `${secondaryAgronomic}待本轮采茶结束且雨停天晴后，再视情况喷施 ${bio.name}（安全间隔期 ${bio.phiDays} 天）。`
          : isMediumHarvest
            ? `使用 ${bio.name}（${bio.usage}，安全间隔期 ${bio.phiDays} 天），傍晚 16:30 后重点喷湿叶背。`
            : `优先使用 ${bio.name}（${bio.usage}）；若发生较重，可在雨停后使用 ${chem.name}（${chem.usage}，严守 ${chem.phiDays} 天安全间隔期）。`,
      },
      {
        stepNumber: 3,
        timingTag: "关键避坑提醒",
        title: isNearHarvest
          ? "临近采茶守牢农残红线，绝不私自加打化学药"
          : "避开烈日与雨前喷雾，严守安全间隔期天数",
        detail: isNearHarvest
          ? `系统已自动屏蔽 ${chem.name} 等化学农药。临近采茶安全第一，切勿图快违规用药导致鲜叶检测超标。`
          : `喷药后做好农事记录，未满安全间隔期绝不提前开采；${pest.controlPlan.physicalAgronomic.note}`,
        isWarning: true,
      },
    ];

    recommendedProducts = [
      {
        name: pest.controlPlan.physicalAgronomic.methods[0].slice(0, 18) + "...",
        type: "物理农艺",
        phiDays: 0,
        note: pest.controlPlan.physicalAgronomic.note,
      },
      {
        name: bio.name,
        type: "生物制剂",
        phiDays: bio.phiDays,
        note: bio.usage,
      },
      ...(!isNearHarvest && !isMediumHarvest
        ? [
            {
              name: chem.name,
              type: "合规化学药剂" as const,
              phiDays: chem.phiDays,
              note: chem.usage,
            },
          ]
        : []),
    ];
  }

  const speechScript = `茶园卫士为您播报。当前产区${region.label}，确诊对象为${pest.name}。${pesticideGuardrail.title}${pesticideGuardrail.message}。${weatherGuardrail.title}${weatherGuardrail.message}。以下是大白话三步行动清单：第一步，${actionSteps[0].timingTag}，${actionSteps[0].title}。${actionSteps[0].detail}第二步，${actionSteps[1].timingTag}，${actionSteps[1].title}。${actionSteps[1].detail}第三步，避坑提醒，${actionSteps[2].title}。${actionSteps[2].detail}`;

  return {
    confirmedId: pest.id,
    confirmedPestId: pest.id,
    confirmedName: pest.name,
    severityLabel:
      pest.category === "pest"
        ? `核心虫害 · ${pest.peakMonths}高发`
        : `核心病害 · ${pest.peakMonths}高发`,
    summary: pest.oneLineFeature,
    harvestWindow,
    harvestLabel,
    region,
    pesticideGuardrail,
    weatherGuardrail,
    actionSteps,
    recommendedProducts,
    speechScript,
  };
}

export function buildInitialMockRecords(regions: RegionInfo[]): DiagnosisRecord[] {
  const sanjiang = regions[0];
  const zhaoping = regions[1];
  const lingyun = regions[2];

  const r1 = generateDecisionReport({
    confirmedId: "leafhopper",
    harvestWindow: "within-3",
    region: sanjiang,
  });

  const r2 = generateDecisionReport({
    confirmedId: "blister-blight",
    harvestWindow: "7-15",
    region: zhaoping,
  });

  const r3 = generateDecisionReport({
    confirmedId: "anthracnose",
    harvestWindow: "over-15",
    region: lingyun,
  });

  return [
    {
      id: "rec-2026-01",
      timestamp: "今天 09:20",
      regionLabel: sanjiang.label,
      image: "/images/tea_leafhopper_damage.jpg",
      confirmedName: "茶小绿叶蝉",
      confirmedPestId: "leafhopper",
      harvestLabel: "3天内",
      visualTags: ["叶缘焦枯", "嫩梢停滞"],
      guardrailTags: [
        { label: "已拦截化学药剂", tone: "danger" },
        { label: "降雨暂缓喷雾", tone: "warning" },
      ],
      adopted: true,
      report: r1,
    },
    {
      id: "rec-2026-02",
      timestamp: "昨天 16:45",
      regionLabel: zhaoping.label,
      image: "/images/tea_blister_blight.jpg",
      confirmedName: "茶饼病",
      confirmedPestId: "blister-blight",
      harvestLabel: "7-15天",
      visualTags: ["叶背白粉鼓包", "叶面浅黄凹陷"],
      guardrailTags: [
        { label: "雨停后生物防控", tone: "warning" },
        { label: "严控安全间隔期", tone: "safe" },
      ],
      adopted: true,
      report: r2,
    },
    {
      id: "rec-2026-03",
      timestamp: "3天前 10:15",
      regionLabel: lingyun.label,
      image: "/images/tea_anthracnose_leaf.jpg",
      confirmedName: "茶炭疽病",
      confirmedPestId: "anthracnose",
      harvestLabel: "15天以上",
      visualTags: ["成叶灰白干斑", "褐色清晰边缘"],
      guardrailTags: [{ label: "气象与农残校验通过", tone: "safe" }],
      adopted: false,
      report: r3,
    },
  ];
}
