import { GUANGXI_PEST_KNOWLEDGE, HARVEST_WINDOW_OPTIONS } from "../data/guangxiData";
import {
  PesticideRegistryRow,
  queryPestCompliancePlan,
} from "./sagWikiEngine";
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

function formatRegistryProductNote(agent: PesticideRegistryRow): string {
  const parts: string[] = [];
  if (agent.bucket_15l_ml) {
    parts.push(agent.bucket_15l_ml);
  }
  if (agent.dilution_ratio) {
    parts.push(`稀释 ${agent.dilution_ratio}`);
  }
  if (agent.phi_days !== null) {
    parts.push(
      agent.phi_days === 0
        ? "安全间隔期 0 天"
        : `严守 ${agent.phi_days} 天安全间隔期`
    );
  }
  return parts.join(" · ");
}

function formatAgentInlineSpec(agent: PesticideRegistryRow): string {
  const dose = agent.bucket_15l_ml || agent.dilution_ratio || "按登记标签配比";
  const phi =
    agent.phi_days === 0
      ? "安全间隔期 0 天"
      : `安全间隔期 ${agent.phi_days} 天`;
  return `${agent.standard_name}（${dose}，${phi}）`;
}

function summarizeAgronomicTitle(rawMethod: string): string {
  const cleaned = rawMethod
    .replace(/[！!。；;]+$/g, "")
    .replace(/（.*?）/g, "")
    .trim();
  const firstClause = cleaned.split(/[，,]/)[0]?.trim() || cleaned;
  return firstClause.length > 20 ? `${firstClause.slice(0, 20)}` : firstClause;
}

function sanitizePeerCopy(text: string): string {
  return text.replace(/[！!]/g, "。").replace(/。。+/g, "。");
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
        "经确认属于非虫害引起的旱害或日灼，严禁盲目喷洒杀虫剂，避免浪费农资成本并增加农残风险。",
    };

    const weatherGuardrail: GuardrailBanner = isRainy
      ? {
          type: "weather",
          level: "warning",
          title: "【气象利好提醒】",
          message: `${region.weatherSummary}（降雨概率 ${region.rainfallProb}%），天然降雨将缓解旱情，今日无需叶面喷水或追肥。`,
        }
      : {
          type: "weather",
          level: "safe",
          title: "【气象作业提示】",
          message:
            "未来 48 小时无明显降雨，建议避开正午高温，于傍晚 17:00 后开展抗旱补水。",
        };

    const actionSteps: ActionStep[] = [
      {
        stepNumber: 1,
        timingTag: "今天马上做",
        title: "先停药，用干草或秸秆盖住茶行泥土",
        detail:
          "切勿按虫害喷施杀虫剂。今天先用稻草、芒草铺在茶行根部（厚 5 至 8 厘米），保住土壤水分并降温护根。",
      },
      {
        stepNumber: 2,
        timingTag: isRainy ? "明天雨停后做" : "傍晚凉快时做",
        title: isRainy
          ? "借雨水自然回墒，雨后轻采焦边芽头"
          : "傍晚给向阳坡茶树灌一次跑马水",
        detail: isRainy
          ? "明天降雨有助茶园解渴。雨停天晴后，把已经烤焦发硬的芽头轻采清理掉，促发下一轮壮芽。"
          : "等傍晚太阳落山、土温降下来再浇水或微喷，切忌正午烈日直接浇冷水伤根。",
      },
      {
        stepNumber: 3,
        timingTag: "关键避坑提醒",
        title: "切勿喷高浓度叶面肥，防二次烧叶",
        detail:
          "茶树缺水受热时喷施尿素或高浓度叶面肥会加重嫩叶焦枯，待连阴雨或土壤湿润恢复后再补肥。",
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
          : "今天傍晚凉快时给茶树浇水抗旱，切勿正午浇水。"
      }第三，切记别喷高浓度叶面肥，避免二次烧叶。`,
    };
  }

  // Standard pest / disease lookup for agronomic & symptom metadata
  const pest =
    GUANGXI_PEST_KNOWLEDGE.find((item) => item.id === confirmedId) ??
    GUANGXI_PEST_KNOWLEDGE[0];

  // Unified closed-world pesticide compliance lookup from compiled `kb-bundle.json`
  const compliance = queryPestCompliancePlan(pest.id, harvestWindow);
  const primaryBio = compliance.compliantBio[0];
  const secondaryBio = compliance.compliantBio[1];
  const primaryChem = compliance.compliantChem[0];

  const blockedLabels = compliance.blockedByPhi.map(
    (agent) => `${agent.standard_name}（安全间隔期 ${agent.phi_days} 天）`
  );

  // 1. Build Pesticide Guardrail
  let pesticideGuardrail: GuardrailBanner;
  if (isNearHarvest) {
    pesticideGuardrail = {
      type: "pesticide",
      level: "danger",
      title: "【农残安全护栏已生效】",
      message: `距采茶 ${harvestLabel}，已自动屏蔽全部化学农药及超间隔期制剂，切换为绿色防控方案。`,
      blockedItems: blockedLabels.length > 0 ? blockedLabels : undefined,
    };
  } else if (isMediumHarvest) {
    pesticideGuardrail = {
      type: "pesticide",
      level: "caution",
      title: "【农残安全提醒 · 严格控期】",
      message: `距采茶 ${harvestLabel}，优先选用短间隔期生物制剂，已自动拦截超过当前采摘窗口的长残留药剂。`,
      blockedItems: blockedLabels.length > 0 ? blockedLabels : undefined,
    };
  } else {
    pesticideGuardrail = {
      type: "pesticide",
      level: "safe",
      title: "【农残安全校验通过】",
      message: `距下次采茶 ${harvestLabel}，满足登记药剂安全间隔期，仍建议绿色防控优先并严控每季施药次数。`,
      blockedItems: blockedLabels.length > 0 ? blockedLabels : undefined,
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

  // 3. Build Plain-Language 1-2-3 Action Steps & Recommended Products backed strictly by `compliance`
  let actionSteps: ActionStep[] = [];
  let recommendedProducts: DecisionReport["recommendedProducts"] = [];

  const blockedShortNames = compliance.blockedByPhi
    .slice(0, 2)
    .map((a) => a.standard_name)
    .join("、");

  if (pest.id === "leafhopper") {
    if (isNearHarvest) {
      const bioChoiceText = primaryBio
        ? secondaryBio
          ? `${formatAgentInlineSpec(primaryBio)}或 ${secondaryBio.standard_name}（安全间隔期 ${secondaryBio.phi_days} 天）`
          : formatAgentInlineSpec(primaryBio)
        : "0 天间隔期物理诱控措施";

      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: "趁雨前分批抢采嫩芽，顺手插挂黄绿粘板",
          detail:
            "把符合标准的嫩芽抓紧抢采下来，可顺带清走六成以上虫卵；同时每亩插挂 20 至 25 张黄绿诱虫粘板，板底高出茶蓬 5 至 10 厘米，零农残压低虫量。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "采茶窗口合规防治",
          title: isRainy
            ? "等雨停露水干，检查粘板并清理茶行杂草"
            : `傍晚按规程选用生物制剂 ${primaryBio?.standard_name || "绿色防控"}`,
          detail: isRainy
            ? `今明预报有雨，雨前切勿叶面喷雾。待雨停茶蓬晾干后清理茶行杂草，视虫量于傍晚 16:30 后喷施 ${bioChoiceText}。`
            : `选傍晚 16:30 后太阳偏西喷施 ${bioChoiceText}，喷头从下往上重点打透蓬面以下嫩叶背面。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "临近采茶严禁喷施联苯菊酯或虫螨腈",
          detail: `距采茶 ${harvestLabel}，系统已硬性屏蔽 ${blockedShortNames || "全部化学合成农药"}，切勿违规抢打化学药导致鲜叶农残抽检超标。`,
          isWarning: true,
        },
      ];

      recommendedProducts = [
        {
          name: "黄绿色诱虫粘板（20~25张/亩）",
          type: "物理农艺",
          phiDays: 0,
          note: "采茶期随时可用 · 安全间隔期 0 天",
        },
        {
          name: "分批勤采嫩芽带走虫卵",
          type: "物理农艺",
          phiDays: 0,
          note: "直接压低嫩梢若虫与虫卵基数",
        },
        ...(primaryBio
          ? [
              {
                name: primaryBio.standard_name,
                type: "生物制剂" as const,
                phiDays: primaryBio.phi_days ?? 0,
                note: formatRegistryProductNote(primaryBio),
              },
            ]
          : []),
      ];
    } else {
      const bio = primaryBio;
      const chem = primaryChem;
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: isRainy
            ? "今日暂缓喷药，先插黄绿粘板并清杂草"
            : "每亩插挂 20 张黄绿粘板，准备傍晚喷雾",
          detail: isRainy
            ? "未来 48 小时有降雨，雨前喷药易被雨水冲刷失效。今天先插黄绿粘板诱杀成虫，顺手割除茶行边杂草。"
            : "每亩插 20 张黄绿粘板压成虫，同时备好药械，等傍晚 16:30 以后太阳偏西再打药。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "傍晚规范施药",
          title:
            isMediumHarvest || !chem
              ? `雨停叶干后，喷施生物制剂 ${bio?.standard_name || ""}`
              : `雨停傍晚喷施 ${bio?.standard_name || ""} 或 ${chem.standard_name}`,
          detail:
            isMediumHarvest || !chem
              ? `距采茶 ${harvestLabel}，优先选用 ${bio ? formatAgentInlineSpec(bio) : "绿色防控"}，喷头朝上重点打湿嫩叶背面。`
              : `待茶蓬无明水后，优先喷施 ${bio ? formatAgentInlineSpec(bio) : "生物制剂"}；若百叶虫量超标，可选用 ${formatAgentInlineSpec(chem)}，重点扫喷嫩梢叶背。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "记录施药日期，未满安全间隔期不开采",
          detail:
            "施药后做好台账记录，足天数再开秤采茶；切勿擅自加大配比浓度，保护茶园蜘蛛等捕食天敌。",
          isWarning: true,
        },
      ];

      recommendedProducts = [
        ...(bio
          ? [
              {
                name: bio.standard_name,
                type: "生物制剂" as const,
                phiDays: bio.phi_days ?? 0,
                note: formatRegistryProductNote(bio),
              },
            ]
          : []),
        ...(!isMediumHarvest && chem
          ? [
              {
                name: chem.standard_name,
                type: "合规化学药剂" as const,
                phiDays: chem.phi_days ?? 10,
                note: formatRegistryProductNote(chem),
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
            "茶饼病担孢子随雾风快速传播。今天抓紧把长白包的嫩叶、嫩枝轻摘进塑料袋，带出茶园深埋，切勿随手丢在茶行地面。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "排湿与生防护芽",
          title: isRainy
            ? `雨停清沟排湿，晾干后喷施 ${primaryBio?.standard_name || "生防菌剂"}`
            : `疏通茶园排水沟，傍晚喷施 ${primaryBio?.standard_name || "生防菌剂"}`,
          detail: isRainy
            ? `今明有雨，雨前严禁打药。等雨停立刻清通茶行水沟降湿度，叶面明水吹干后傍晚喷施 ${primaryBio ? formatAgentInlineSpec(primaryBio) : "生物菌剂"} 护住新芽。`
            : `及时疏除过密遮阴枝通风降湿，傍晚喷施 ${primaryBio ? formatAgentInlineSpec(primaryBio) : "生物菌剂"} 保护健康嫩梢，严禁与杀菌剂或铜制剂混用。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "临近采茶严禁喷施吡唑醚菌酯与铜制剂",
          detail: `距采茶 ${harvestLabel}，系统已硬性屏蔽 ${blockedShortNames || "化学杀菌剂"}。采茶窗口内坚持摘病叶、排湿与合规生物菌剂防护。`,
          isWarning: true,
        },
      ];

      recommendedProducts = [
        {
          name: "人工摘除病叶装袋深埋",
          type: "物理农艺",
          phiDays: 0,
          note: "阻断白粉孢子二次扩散 · 安全间隔期 0 天",
        },
        ...(primaryBio
          ? [
              {
                name: primaryBio.standard_name,
                type: "生物制剂" as const,
                phiDays: primaryBio.phi_days ?? 0,
                note: formatRegistryProductNote(primaryBio),
              },
            ]
          : []),
      ];
    } else {
      const bio = primaryBio;
      const bioAlt = secondaryBio;
      const chem = primaryChem;
      actionSteps = [
        {
          stepNumber: 1,
          timingTag: "今天马上做",
          title: isRainy
            ? "今日有雨暂缓喷药，先摘白粉病叶装袋带离茶园"
            : "先人工摘除重病白包叶，疏通排水沟",
          detail: isRainy
            ? "未来 48 小时有降雨，今天先集中摘除鼓白粉的病叶装袋深埋，顺手疏通茶行排水沟。"
            : "先把鼓起白粉的病叶装袋带走深埋，剪除过密遮阴枝通风见光，减少孢子再侵染。",
        },
        {
          stepNumber: 2,
          timingTag: isRainy ? "明天雨停后做" : "傍晚及时喷防",
          title:
            isMediumHarvest || !chem
              ? `雨停叶干后，喷施 ${bio?.standard_name || ""}${bioAlt ? ` 或 ${bioAlt.standard_name}` : ""}`
              : `雨停露水干后，抢抓窗口喷施 ${chem.standard_name}`,
          detail:
            isMediumHarvest || !chem
              ? `待茶蓬表面无明水后，傍晚喷施 ${bioAlt ? formatAgentInlineSpec(bioAlt) : bio ? formatAgentInlineSpec(bio) : "生物制剂"}，重点护住嫩梢与叶背。`
              : `等雨停叶片晾干后，抢在下一轮雾雨前喷施 ${formatAgentInlineSpec(chem)}，控制病斑扩展。`,
        },
        {
          stepNumber: 3,
          timingTag: "关键避坑提醒",
          title: "摘下的病叶切勿丢在茶行，少施纯氮肥",
          detail:
            "落在地面的病叶遇雾雨仍会散发孢子；近期控氮增施磷钾肥，增强新梢抗病力。",
          isWarning: true,
        },
      ];

      recommendedProducts = [
        ...(bio
          ? [
              {
                name: bio.standard_name,
                type: "生物制剂" as const,
                phiDays: bio.phi_days ?? 0,
                note: formatRegistryProductNote(bio),
              },
            ]
          : []),
        ...(isMediumHarvest && bioAlt
          ? [
              {
                name: bioAlt.standard_name,
                type: "生物制剂" as const,
                phiDays: bioAlt.phi_days ?? 5,
                note: formatRegistryProductNote(bioAlt),
              },
            ]
          : []),
        ...(!isMediumHarvest && chem
          ? [
              {
                name: chem.standard_name,
                type: "合规化学药剂" as const,
                phiDays: chem.phi_days ?? 10,
                note: formatRegistryProductNote(chem),
              },
            ]
          : []),
      ];
    }
  } else {
    // Unified closed-world generator for all other 10 pests & diseases
    const primaryAgronomic = sanitizePeerCopy(
      pest.controlPlan.physicalAgronomic.methods[0]
    );
    const secondaryAgronomic = sanitizePeerCopy(
      pest.controlPlan.physicalAgronomic.methods[1] ??
        "做好茶园清园与排湿通风，减少病虫滋生环境。"
    );
    const agronomicNote = sanitizePeerCopy(
      pest.controlPlan.physicalAgronomic.note
    );

    actionSteps = [
      {
        stepNumber: 1,
        timingTag: "今天马上做",
        title: isNearHarvest
          ? `立即切换绿色防控：${pest.category === "disease" ? "清病叶排湿" : "物理诱控与勤采"}`
          : isRainy
            ? "今日有雨暂缓喷药，先做田间农艺清理"
            : `先做田间农艺措施，压低${pest.name}基数`,
        detail: `${primaryAgronomic}${isRainy ? "（未来 48 小时预报有雨，切勿冒雨叶面喷雾）" : ""}`,
      },
      {
        stepNumber: 2,
        timingTag: isRainy ? "明天雨停后做" : "接下来 1-2 天做",
        title: isNearHarvest
          ? primaryBio
            ? `雨停叶干后可选生物制剂 ${primaryBio.standard_name}`
            : "本轮采前纯物理农艺控害，采后再施生物制剂"
          : isMediumHarvest || !primaryChem
            ? `雨停傍晚选用生物制剂：${primaryBio?.standard_name || "绿色防控"}`
            : `雨停叶干后按需选用：${primaryBio ? `${primaryBio.standard_name} / ` : ""}${primaryChem.standard_name}`,
        detail: isNearHarvest
          ? primaryBio
            ? `${secondaryAgronomic}如需生物压虫抑菌，可在茶蓬无明水时于傍晚喷施 ${formatAgentInlineSpec(primaryBio)}。`
            : `${secondaryAgronomic}距采茶仅 ${harvestLabel}，已一并拦截超过窗口期的植物源及化学药剂，请先分批抢采并做好保水通风，待本轮采毕后再用药巩固。`
          : isMediumHarvest || !primaryChem
            ? `选用 ${primaryBio ? formatAgentInlineSpec(primaryBio) : "合规生物制剂"}，傍晚 16:30 后重点喷湿靶标叶背。`
            : `优先使用 ${primaryBio ? formatAgentInlineSpec(primaryBio) : "生物防控"}；若虫病发生较重且处于非采茶期，可按规程选用 ${formatAgentInlineSpec(primaryChem)}。`,
      },
      {
        stepNumber: 3,
        timingTag: "关键避坑提醒",
        title: isNearHarvest
          ? "临近采茶守住农残红线，严禁私自加打化学农药"
          : "避开烈日与雨前喷雾，严守安全间隔期天数",
        detail: isNearHarvest
          ? `系统已硬性拦截 ${blockedShortNames || "全部化学农药"}。临近采茶切勿违规施药，确保鲜叶质量抽检合规。`
          : `喷药后做好农事台账，未满安全间隔期绝不提前开采。${agronomicNote}`,
        isWarning: true,
      },
    ];

    recommendedProducts = [
      {
        name: summarizeAgronomicTitle(
          pest.controlPlan.physicalAgronomic.methods[0]
        ),
        type: "物理农艺",
        phiDays: 0,
        note: `${agronomicNote} · 安全间隔期 0 天`,
      },
      ...(primaryBio
        ? [
            {
              name: primaryBio.standard_name,
              type: "生物制剂" as const,
              phiDays: primaryBio.phi_days ?? 0,
              note: formatRegistryProductNote(primaryBio),
            },
          ]
        : [
            {
              name: summarizeAgronomicTitle(secondaryAgronomic),
              type: "物理农艺" as const,
              phiDays: 0,
              note: "采前零农残农艺管理 · 安全间隔期 0 天",
            },
          ]),
      ...(!isNearHarvest && !isMediumHarvest && primaryChem
        ? [
            {
              name: primaryChem.standard_name,
              type: "合规化学药剂" as const,
              phiDays: primaryChem.phi_days ?? 14,
              note: formatRegistryProductNote(primaryChem),
            },
          ]
        : []),
    ];
  }

  const speechScript = `茶园卫士为您播报。当前产区${region.label}，确诊对象为${pest.name}。${pesticideGuardrail.title}${pesticideGuardrail.message}${weatherGuardrail.title}${weatherGuardrail.message}。以下是三步农事执行清单：第一步，${actionSteps[0].timingTag}，${actionSteps[0].title}。${actionSteps[0].detail}第二步，${actionSteps[1].timingTag}，${actionSteps[1].title}。${actionSteps[1].detail}第三步，避坑提醒，${actionSteps[2].title}。${actionSteps[2].detail}`;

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
