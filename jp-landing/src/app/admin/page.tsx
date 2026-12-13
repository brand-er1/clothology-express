import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = { title: "BRAND-ER JP 문의 관리", robots: { index: false, follow: false, nocache: true } };

export default function AdminPage() {
  return <AdminApp />;
}
