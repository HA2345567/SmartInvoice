'use client';

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MacIcon } from "@/components/ui/mac-icon";
import {
  ChevronRight,
  Plus,
  FileText,
  Users,
  Settings,
  Sparkles,
  Receipt,
} from "lucide-react";

const actions = [
  {
    title: "Create Invoice",
    description: "31 brand & modern PDF templates.",
    href: "/dashboard/create",
    icon: Plus,
    tint: "blue" as const,
  },
  {
    title: "Manage Invoices",
    description: "Track sent, paid & overdue items.",
    href: "/dashboard/invoices",
    icon: FileText,
    tint: "indigo" as const,
  },
  {
    title: "Clients Directory",
    description: "GST/VAT IDs, contacts & currencies.",
    href: "/dashboard/clients",
    icon: Users,
    tint: "green" as const,
  },
  {
    title: "AI Receipt OCR",
    description: "Scan expenses with BYOK vision.",
    href: "/dashboard/expenses",
    icon: Receipt,
    tint: "amber" as const,
  },
  {
    title: "AI Proposals",
    description: "Draft client proposals with AI.",
    href: "/dashboard/proposals",
    icon: Sparkles,
    tint: "purple" as const,
  },
  {
    title: "Settings & BYOK",
    description: "Company branding & AI API keys.",
    href: "/dashboard/settings",
    icon: Settings,
    tint: "slate" as const,
  },
];

export function QuickActions() {
  return (
    <Card className="col-span-1 lg:col-span-2 bg-[#1c1c1f] border-[#2e3338] rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-sm font-semibold">Quick Actions</CardTitle>
        <CardDescription className="text-[#939ea9] text-xs">
          Jump directly to core billing &amp; AI workflows
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0">
        {actions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="group flex items-center gap-3 rounded-lg border border-[#2e3338] bg-[#1f2024] hover:bg-[#2e3338]/70 px-3 py-2.5 transition-colors"
          >
            <MacIcon icon={action.icon} tint={action.tint} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{action.title}</p>
              <p className="text-[11px] text-[#939ea9] truncate">{action.description}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71808e] group-hover:text-white transition-colors shrink-0" />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
