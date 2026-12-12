import type { Metadata } from "next";
import { Cover } from "@/components/Cover";

export const metadata: Metadata = {
  title: { absolute: "茶园卫士 · TeaGuard" },
  description: "模型负责看和说，确定性代码守住农残与气象红线。",
};

export default function HomePage() {
  return <Cover />;
}
