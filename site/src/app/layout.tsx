import type { Metadata } from "next";
import localFont from "next/font/local";
import { Shell } from "@/components/Shell";
import "./globals.css";

const wenkai = localFont({
  src: "../../public/fonts/LXGWWenKai.ttf",
  variable: "--font-wenkai",
  display: "swap",
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "茶园卫士 · 技术框架",
    template: "%s · 茶园卫士",
  },
  description:
    "TeaGuard 技术框架文档：设计规则、问诊双护栏、编译期知识引擎、数据权限，以及四个可替换接缝。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={wenkai.variable}>
      <body className="font-sans antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
