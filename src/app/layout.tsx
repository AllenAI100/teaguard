import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "茶园卫士 · TeaGuard | 广西茶产区病虫害诊断与农事决策智能体",
  description:
    "茶园卫士（TeaGuard）：面向广西一线茶农的适老化病虫害视觉诊断、启发式追问、农残与气象双护栏智能农事决策助手，守好每一片无农残放心茶。",
  icons: {
    icon: "/images/teaguard_logo_framed_one_bud_one_leaf.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#2D5A27",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="font-sans antialiased text-tea-ink bg-[#eae6dc]">
        {children}
      </body>
    </html>
  );
}
