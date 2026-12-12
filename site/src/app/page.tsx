import type { Metadata } from "next";
import { Article } from "@/components/Article";
import { getDoc } from "@/lib/content";
import { notFound } from "next/navigation";

export function generateMetadata(): Metadata {
  const doc = getDoc("overview");
  if (!doc) return {};
  return { title: doc.title, description: doc.description };
}

export default function HomePage() {
  const doc = getDoc("overview");
  if (!doc) notFound();
  return <Article doc={doc} />;
}
