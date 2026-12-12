import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, FONTS } from "../theme";

export interface ReuseShowcaseStageProps {
  /** Frame when the left PourLog Coffee phone enters */
  coffeeEnterFrame?: number;
  /** Frame when the right PetGuard Health phone enters */
  petEnterFrame?: number;
}

const PhoneStatusBar: React.FC<{ dark?: boolean }> = () => (
  <div
    style={{
      height: 34,
      padding: "0 18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexShrink: 0,
    }}
  >
    <span
      style={{
        fontFamily: FONTS.sans,
        fontSize: 12,
        fontWeight: 700,
        color: "#1B261B",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      9:41
    </span>

    {/* Dynamic Island Pill */}
    <div
      style={{
        width: 72,
        height: 16,
        borderRadius: 999,
        backgroundColor: "#1B261B",
      }}
    />

    {/* Signal + Wi-Fi + Battery SVG */}
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
        <rect x="0" y="6" width="2.2" height="4" rx="0.8" fill="#1B261B" />
        <rect x="3.5" y="4" width="2.2" height="6" rx="0.8" fill="#1B261B" />
        <rect x="7" y="2" width="2.2" height="8" rx="0.8" fill="#1B261B" />
        <rect x="10.5" y="0" width="2.2" height="10" rx="0.8" fill="#1B261B" />
      </svg>
      <svg width="13" height="10" viewBox="0 0 14 10" fill="none">
        <path
          d="M1 3.2C4.3 0.3 9.7 0.3 13 3.2M3.2 5.6C5.3 3.8 8.7 3.8 10.8 5.6M5.6 8C6.4 7.3 7.6 7.3 8.4 8"
          stroke="#1B261B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <svg width="18" height="10" viewBox="0 0 20 10" fill="none">
        <rect
          x="0.7"
          y="0.7"
          width="16"
          height="8.6"
          rx="2.2"
          stroke="#1B261B"
          strokeWidth="1.2"
        />
        <rect x="2.2" y="2.2" width="12.5" height="5.6" rx="1" fill="#1B261B" />
        <rect x="17.5" y="3" width="1.8" height="4" rx="0.7" fill="#1B261B" />
      </svg>
    </div>
  </div>
);

interface BottomNavTab {
  label: string;
  active?: boolean;
  icon: "home" | "book" | "user";
}

const PhoneBottomNav: React.FC<{
  tabs: BottomNavTab[];
  accentColor: string;
  softBg: string;
  borderColor: string;
}> = ({ tabs, accentColor, softBg, borderColor }) => (
  <div
    style={{
      backgroundColor: "#FFFFFF",
      borderTop: `1px solid ${borderColor}`,
      flexShrink: 0,
    }}
  >
    <div
      style={{
        height: 54,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        padding: "0 10px",
      }}
    >
      {tabs.map((tab) => (
        <div
          key={tab.label}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
            padding: "4px 14px",
            borderRadius: 999,
            backgroundColor: tab.active ? softBg : "transparent",
          }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            {tab.icon === "home" && (
              <path
                d="M3 10.5L12 3L21 10.5V20C21 20.6 20.6 21 20 21H4C3.4 21 3 20.6 3 20V10.5Z"
                stroke={tab.active ? accentColor : "#64748B"}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {tab.icon === "book" && (
              <path
                d="M4 5.5C4 4.7 4.7 4 5.5 4H12V20H5.5C4.7 20 4 19.3 4 18.5V5.5ZM12 4H18.5C19.3 4 20 4.7 20 5.5V18.5C20 19.3 19.3 20 18.5 20H12V4Z"
                stroke={tab.active ? accentColor : "#64748B"}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {tab.icon === "user" && (
              <path
                d="M12 12C14.5 12 16.5 10 16.5 7.5C16.5 5 14.5 3 12 3C9.5 3 7.5 5 7.5 7.5C7.5 10 9.5 12 12 12ZM4 20.5C4 16.9 7.6 14.5 12 14.5C16.4 14.5 20 16.9 20 20.5"
                stroke={tab.active ? accentColor : "#64748B"}
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
          <span
            style={{
              fontSize: 12,
              fontWeight: tab.active ? 700 : 500,
              color: tab.active ? accentColor : "#64748B",
            }}
          >
            {tab.label}
          </span>
        </div>
      ))}
    </div>

    {/* iOS Home Indicator */}
    <div
      style={{
        height: 14,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 104,
          height: 4,
          borderRadius: 999,
          backgroundColor: "rgba(27, 38, 27, 0.22)",
        }}
      />
    </div>
  </div>
);

const BlueprintSlot: React.FC<{
  title: string;
  tokenLine: string;
  accentColor: string;
}> = ({ title, tokenLine, accentColor }) => (
  <div
    style={{
      width: 332,
      height: 710,
      borderRadius: 38,
      border: "2px dashed #CBD5E1",
      backgroundColor: "#FFFFFF",
      padding: "32px 24px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
    }}
  >
    <div>
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 13,
          fontWeight: 700,
          color: accentColor,
          marginBottom: 10,
        }}
      >
        TEMPLATE SLOT · 9:19.5
      </div>
      <div
        style={{
          fontFamily: FONTS.displaySerif,
          fontSize: 26,
          fontWeight: 700,
          color: COLORS.textPrimary,
          marginBottom: 12,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 14,
          color: COLORS.textMuted,
          backgroundColor: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: 12,
          padding: "12px 14px",
        }}
      >
        {tokenLine}
      </div>
    </div>

    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          height: 148,
          borderRadius: 20,
          border: "1.5px dashed #CBD5E1",
          backgroundColor: "#F8FAFC",
        }}
      />
      <div
        style={{
          height: 112,
          borderRadius: 20,
          border: "1.5px dashed #CBD5E1",
          backgroundColor: "#F8FAFC",
        }}
      />
    </div>

    <div
      style={{
        height: 54,
        borderTop: "1px dashed #CBD5E1",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: FONTS.mono,
        fontSize: 13,
        color: "#94A3B8",
      }}
    >
      DESIGN.md + ui-system.md
    </div>
  </div>
);

export const ReuseShowcaseStage: React.FC<ReuseShowcaseStageProps> = ({
  coffeeEnterFrame = 0,
  petEnterFrame = 10,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = spring({
    frame,
    fps,
    config: CALM_SPRING,
  });

  const coffeeVisible = frame >= coffeeEnterFrame;
  const petVisible = frame >= petEnterFrame;

  const leftIn = coffeeVisible
    ? spring({
        frame: frame - coffeeEnterFrame,
        fps,
        config: CALM_SPRING,
      })
    : 0;

  const rightIn = petVisible
    ? spring({
        frame: frame - petEnterFrame,
        fps,
        config: CALM_SPRING,
      })
    : 0;

  const renderMotionStyle = (p: number) => ({
    opacity: interpolate(p, [0, 1], [0.2, 1]),
    transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px) scale(${interpolate(p, [0, 1], [0.97, 1])})`,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgPaper,
        padding: "72px 96px 124px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Clean Header */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * 10}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.displaySerif,
            fontSize: 42,
            fontWeight: 700,
            color: COLORS.textPrimary,
          }}
        >
          同套工程模板 · 改名换色 10 分钟复用
        </div>
        <div
          style={{
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "#E8F3E8",
            border: "1px solid #2D5A27",
            color: "#2D5A27",
            fontFamily: FONTS.mono,
            fontSize: 17,
            fontWeight: 700,
          }}
        >
          DESIGN.md + Stitch + Rules
        </div>
      </div>

      {/* Two Full 9:19.5 Mobile Phones (324x702 inner, 332x710 outer) */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          gap: 88,
          flex: 1,
          marginTop: 14,
        }}
      >
        {/* Left Phone: PourLog Coffee Journal (9:19.5) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          {coffeeVisible ? (
            <div
              style={{
                width: 332,
                height: 710,
                borderRadius: 38,
                border: "4px solid #1B261B",
                backgroundColor: "#FAF7F2",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 20px 48px rgba(15, 23, 42, 0.12)",
                ...renderMotionStyle(leftIn),
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <PhoneStatusBar />

                {/* App Header */}
                <div
                  style={{
                    padding: "6px 16px 12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #E7DFD3",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: "#7C4D2B",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      PL
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.displaySerif,
                        fontSize: 18,
                        fontWeight: 700,
                        color: "#2A1F18",
                      }}
                    >
                      手冲咖啡记录本
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "3px 9px",
                      borderRadius: 999,
                      backgroundColor: "#F2EAE1",
                      color: "#7C4D2B",
                      fontFamily: FONTS.mono,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    92°C · 1:15
                  </div>
                </div>

                {/* Body Content */}
                <div
                  style={{
                    padding: "12px 14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 11,
                  }}
                >
                  {/* Environment Strip */}
                  <div
                    style={{
                      backgroundColor: "#F6EFE6",
                      borderLeft: "3px solid #7C4D2B",
                      borderRadius: "4px 12px 12px 4px",
                      padding: "8px 11px",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#5C3A21",
                    }}
                  >
                    浅烘水洗建议：水温 92°C · 闷蒸 35 秒
                  </div>

                  {/* Brand-Color Workbench Card + Single Solid Primary CTA */}
                  <div
                    style={{
                      backgroundColor: "#7C4D2B",
                      borderRadius: 20,
                      padding: "16px 15px",
                      color: "#FFFFFF",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        color: "rgba(255,255,255,0.82)",
                        marginBottom: 4,
                      }}
                    >
                      今日手冲萃取工作台
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.displaySerif,
                        fontSize: 19,
                        fontWeight: 700,
                        marginBottom: 12,
                      }}
                    >
                      拍滤杯状态，记录风味参数
                    </div>
                    <div
                      style={{
                        backgroundColor: "#FFFFFF",
                        color: "#7C4D2B",
                        borderRadius: 12,
                        padding: "11px 14px",
                        textAlign: "center",
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    >
                      记录今日手冲萃取
                    </div>
                  </div>

                  {/* Recent Brew Card */}
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: 20,
                      border: "1px solid #E5DDD0",
                      padding: "13px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: "#2A1F18",
                        }}
                      >
                        耶加雪菲 · 日晒 G1
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#7C4D2B",
                          backgroundColor: "#F6EFE6",
                          padding: "2px 8px",
                          borderRadius: 999,
                        }}
                      >
                        平衡 4.8
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        color: "#5C5148",
                        lineHeight: 1.5,
                      }}
                    >
                      研磨 22 格 · 总时长 2&apos;18&quot; · 柑橘焦糖尾韵
                    </div>
                    <div
                      style={{
                        marginTop: 9,
                        paddingTop: 8,
                        borderTop: "1px solid #EFE9DF",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "#7C6E63",
                        fontFamily: FONTS.mono,
                      }}
                    >
                      <span>15g 粉 / 225ml 水</span>
                      <span>TDS 1.38%</span>
                    </div>
                  </div>

                  {/* Quick Summary Row */}
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: 14,
                      border: "1px solid #E5DDD0",
                      padding: "10px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 13,
                      color: "#5C5148",
                    }}
                  >
                    <span>本周累计冲煮 6 次</span>
                    <span style={{ color: "#7C4D2B", fontWeight: 700 }}>查看豆单</span>
                  </div>
                </div>
              </div>

              <PhoneBottomNav
                accentColor="#7C4D2B"
                softBg="#F6EFE6"
                borderColor="#E7DFD3"
                tabs={[
                  { label: "萃取记录", icon: "home", active: true },
                  { label: "风味豆单", icon: "book" },
                  { label: "我的器材", icon: "user" },
                ]}
              />
            </div>
          ) : (
            <BlueprintSlot
              title="手冲咖啡记录本"
              tokenLine='primary: "#7C4D2B" · paper: "#FAF7F2"'
              accentColor="#7C4D2B"
            />
          )}

          <div
            style={{
              padding: "5px 16px",
              borderRadius: 999,
              backgroundColor: "#F6EFE6",
              border: "1px solid #7C4D2B",
              color: "#7C4D2B",
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            主色替换：#7C4D2B 焦糖棕
          </div>
        </div>

        {/* Right Phone: PetGuard Health Assistant (9:19.5) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          {petVisible ? (
            <div
              style={{
                width: 332,
                height: 710,
                borderRadius: 38,
                border: "4px solid #1B261B",
                backgroundColor: "#F4F8F8",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 20px 48px rgba(15, 23, 42, 0.12)",
                ...renderMotionStyle(rightIn),
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <PhoneStatusBar />

                {/* App Header */}
                <div
                  style={{
                    padding: "6px 16px 12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #DCE7E8",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: "#1D5C63",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      PG
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.displaySerif,
                        fontSize: 18,
                        fontWeight: 700,
                        color: "#132628",
                      }}
                    >
                      宠物健康助手
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "3px 9px",
                      borderRadius: 999,
                      backgroundColor: "#E4F1F2",
                      color: "#1D5C63",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    布偶猫 · 2岁
                  </div>
                </div>

                {/* Body Content */}
                <div
                  style={{
                    padding: "12px 14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 11,
                  }}
                >
                  {/* Left-3px Red Guardrail Strip */}
                  <div
                    style={{
                      backgroundColor: "#FEF2F2",
                      borderLeft: "3px solid #DC2626",
                      borderRadius: "4px 12px 12px 4px",
                      padding: "8px 11px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#991B1B",
                    }}
                  >
                    禁忌红线：严禁喂食葡萄 / 木糖醇 / 洋葱
                  </div>

                  {/* Brand-Color Workbench Card + Single Solid Primary CTA */}
                  <div
                    style={{
                      backgroundColor: "#1D5C63",
                      borderRadius: 20,
                      padding: "16px 15px",
                      color: "#FFFFFF",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        color: "rgba(255,255,255,0.82)",
                        marginBottom: 4,
                      }}
                    >
                      宠物症状快查工作台
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.displaySerif,
                        fontSize: 19,
                        fontWeight: 700,
                        marginBottom: 12,
                      }}
                    >
                      拍异常症状，立刻查安全线
                    </div>
                    <div
                      style={{
                        backgroundColor: "#FFFFFF",
                        color: "#1D5C63",
                        borderRadius: 12,
                        padding: "11px 14px",
                        textAlign: "center",
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    >
                      拍症状照片 · 查安全清单
                    </div>
                  </div>

                  {/* Safe Home Care Card */}
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: 20,
                      border: "1px solid #DCE7E8",
                      padding: "13px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: "#1D5C63",
                        }}
                      >
                        安全居家观察方案
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#1D5C63",
                          backgroundColor: "#E4F1F2",
                          padding: "2px 8px",
                          borderRadius: 999,
                        }}
                      >
                        0 风险
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        color: "#3F5558",
                        lineHeight: 1.5,
                      }}
                    >
                      同款确定性护栏引擎硬兜底，避免误喂高危食物与违规用药
                    </div>
                    <div
                      style={{
                        marginTop: 9,
                        paddingTop: 8,
                        borderTop: "1px solid #E8F0F1",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "#52686B",
                        fontFamily: FONTS.mono,
                      }}
                    >
                      <span>体重 4.3 kg</span>
                      <span>饮水正常</span>
                    </div>
                  </div>

                  {/* Quick Summary Row */}
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      borderRadius: 14,
                      border: "1px solid #DCE7E8",
                      padding: "10px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 13,
                      color: "#3F5558",
                    }}
                  >
                    <span>已同步 12 项饮食红线规则</span>
                    <span style={{ color: "#1D5C63", fontWeight: 700 }}>查看档案</span>
                  </div>
                </div>
              </div>

              <PhoneBottomNav
                accentColor="#1D5C63"
                softBg="#E4F1F2"
                borderColor="#DCE7E8"
                tabs={[
                  { label: "安全初诊", icon: "home", active: true },
                  { label: "禁忌清单", icon: "book" },
                  { label: "宠物档案", icon: "user" },
                ]}
              />
            </div>
          ) : (
            <BlueprintSlot
              title="宠物健康助手"
              tokenLine='primary: "#1D5C63" · paper: "#F4F8F8"'
              accentColor="#1D5C63"
            />
          )}

          <div
            style={{
              padding: "5px 16px",
              borderRadius: 999,
              backgroundColor: "#E4F1F2",
              border: "1px solid #1D5C63",
              color: "#1D5C63",
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            主色替换：#1D5C63 深青 + 同款红线引擎
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
