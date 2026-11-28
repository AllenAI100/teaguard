"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Phone,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Loader2,
} from "lucide-react";
import { AuthUserProfile } from "@/types/tea";

interface AuthGateModalProps {
  open: boolean;
  reasonText?: string;
  onClose: () => void;
  onSuccess: (user: AuthUserProfile) => void;
}

const QUICK_ROLE_PRESETS = [
  {
    label: "茶农测试号",
    sub: "13800138000",
    phone: "13800138000",
  },
  {
    label: "接单专家号",
    sub: "韦高级农艺师",
    phone: "13900000001",
  },
  {
    label: "主审专家号",
    sub: "陆首席植保",
    phone: "13900000002",
  },
];

export default function AuthGateModal({
  open,
  reasonText = "真实拍照问诊、语音提问与专家求助需注册登录，以便云端保存农事处方并接收专家回复",
  onClose,
  onSuccess,
}: AuthGateModalProps) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wechatNotice, setWechatNotice] = useState(false);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setWechatNotice(false);
    }
  }, [open]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (!open) return null;

  const handleSendCode = async (overridePhone?: string) => {
    const targetPhone = (overridePhone ?? phone).trim();
    if (!/^1[3-9]\d{9}$/.test(targetPhone)) {
      setErrorMsg("请输入正确的 11 位手机号码");
      return;
    }
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", phone: targetPhone }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        devCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "发送验证码失败");
        return;
      }
      setCountdown(60);
      if (data.devCode) {
        setDevCodeHint(data.devCode);
        setCode(data.devCode);
      }
    } catch {
      setErrorMsg("网络请求异常，请重试");
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      setErrorMsg("请输入正确的 11 位手机号码");
      return;
    }
    if (!code.trim()) {
      setErrorMsg("请输入 6 位验证码");
      return;
    }

    setErrorMsg(null);
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          phone: phone.trim(),
          code: code.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        user?: AuthUserProfile;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user) {
        setErrorMsg(data.error || "验证码核验失败");
        return;
      }
      onSuccess(data.user);
    } catch {
      setErrorMsg("登录失败，请检查网络连接");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-slide-up">
      <div className="w-full max-w-[420px] bg-tea-paper rounded-t-[28px] sm:rounded-[28px] border border-tea-deep/15 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="px-5 pt-5 pb-3.5 bg-white border-b border-tea-ink/[0.08] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tea-bud text-tea-deep text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>实名建档 · 首次验证自动注册</span>
            </div>
            <h3 className="text-[20px] font-bold text-tea-ink font-serif leading-snug">
              登录茶园卫士
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭登录弹窗"
            className="w-8 h-8 rounded-full bg-tea-paper flex items-center justify-center text-tea-ink-muted hover:text-tea-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleVerify} className="p-5 space-y-4">
          <p className="text-[13px] text-tea-ink-muted leading-relaxed bg-white rounded-xl p-3 border border-tea-ink/[0.08]">
            {reasonText}
          </p>

          {/* Phone Input */}
          <div className="space-y-2.5">
            <div className="relative">
              <Phone className="w-4 h-4 text-tea-deep absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={11}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="请输入 11 位手机号码"
                className="w-full h-12 pl-10 pr-4 rounded-2xl bg-white border border-tea-deep/20 text-[16px] font-semibold text-tea-ink placeholder:font-normal placeholder:text-tea-ink-muted/60 tabular-nums"
              />
            </div>

            {/* OTP Input + Send Button */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="6 位验证码"
                className="flex-1 h-12 px-4 rounded-2xl bg-white border border-tea-deep/20 text-[16px] font-semibold text-tea-ink placeholder:font-normal placeholder:text-tea-ink-muted/60 tabular-nums tracking-widest"
              />
              <button
                type="button"
                disabled={sending || countdown > 0}
                onClick={() => handleSendCode()}
                className="h-12 px-4 rounded-2xl bg-tea-bud hover:bg-tea-bud-strong disabled:opacity-50 text-tea-deep text-[13px] font-bold shrink-0 transition active:scale-95 tabular-nums"
              >
                {sending
                  ? "发送中…"
                  : countdown > 0
                    ? `${countdown}s 后重发`
                    : "获取验证码"}
              </button>
            </div>
          </div>

          {/* Rapid Validation Test Hint */}
          <div className="rounded-xl bg-tea-bud/60 border border-tea-deep/15 px-3 py-2 text-[12px] text-tea-deep space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">
                快速验证模式（免短信网关已就绪）
              </span>
              {devCodeHint && (
                <span className="font-bold tabular-nums bg-white px-2 py-0.5 rounded-md">
                  测试码：{devCodeHint}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-tea-ink-muted">一键填入角色：</span>
              {QUICK_ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.phone}
                  type="button"
                  onClick={() => {
                    setPhone(preset.phone);
                    setCode("888888");
                    setDevCodeHint("888888");
                    setErrorMsg(null);
                  }}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-tea-deep hover:text-white text-tea-ink font-semibold text-[11px] border border-tea-deep/15 transition"
                  title={`${preset.label} (${preset.sub})`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="text-[13px] font-semibold text-crimson-alert bg-crimson-alert-bg px-3 py-2 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Primary Submit CTA */}
          <button
            type="submit"
            disabled={verifying}
            className="w-full h-12 rounded-2xl bg-tea-deep hover:bg-tea-deep-hover disabled:opacity-60 text-white font-bold text-[16px] flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
          >
            {verifying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>正在登录并同步云端档案…</span>
              </>
            ) : (
              <>
                <span>验证并继续</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {/* Secondary WeChat Auth Placeholder */}
          <div className="pt-1 border-t border-tea-ink/[0.08] space-y-2">
            <button
              type="button"
              onClick={() => setWechatNotice(true)}
              className="w-full h-10 rounded-xl bg-white border border-tea-ink/12 hover:bg-tea-paper text-tea-ink text-[13px] font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>微信一键授权登录</span>
            </button>
            {wechatNotice && (
              <p className="text-[11px] text-tea-ink-muted text-center flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-tea-deep shrink-0" />
                <span>
                  微信开放平台接口已在 users.wechat_openid 预留，当前验证阶段请先用上方手机号秒登
                </span>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
