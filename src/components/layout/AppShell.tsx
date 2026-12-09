"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  FileText,
  Layers,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    icon: BarChart3,
    description: "Sentiment & source KPIs",
  },
  {
    label: "Feedback Explorer",
    href: "/explorer",
    icon: MessageSquareText,
    description: "Search, inspect & retry",
  },
  {
    label: "Topics & Issues",
    href: "/topics",
    icon: Layers,
    description: "Complaints vs. praise",
  },
  {
    label: "AI Business Insights",
    href: "/insights",
    icon: Sparkles,
    description: "Executive reports & PDF",
  },
  {
    label: "Feedback Channels",
    href: "/channels",
    icon: UploadCloud,
    description: "CSV import & PII scrub",
  },
];

export function AppShell({
  children,
  clerkEnabled,
}: {
  children: React.ReactNode;
  clerkEnabled: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#EAECEF]">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-[#F0F1F4] flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-8 h-8 rounded-xl bg-[#111827] text-white flex items-center justify-center shadow-sm group-hover:bg-[#1F2937] transition-colors">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight text-[#111827] leading-none">
              PulseAI
            </div>
            <div className="text-[11px] text-[#6B7280] mt-1 leading-none">
              Sentiment Intelligence
            </div>
          </div>
        </Link>

        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
          Analytics & Ops
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all",
                isActive
                  ? "bg-[#F3F5F8] text-[#111827] font-semibold shadow-[inset_0_0_0_1px_#E5E7EB]"
                  : "text-[#4B5563] hover:bg-[#F8F9FB] hover:text-[#111827] font-medium"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  isActive ? "text-[#111827]" : "text-[#6B7280]"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Guardrail & Workspace Card */}
      <div className="p-3.5 border-t border-[#F0F1F4] space-y-2.5">
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E6EAF0] p-3">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#111827]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#32A86D]" />
            <span>PII Scrubber Active</span>
          </div>
          <p className="text-[11px] text-[#6B7280] mt-1 leading-relaxed">
            Emails, phones, cards & order IDs are masked locally before LLM calls.
          </p>
        </div>

        <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-[#F9FAFB] border border-[#ECEEF2]">
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#111827] truncate">
              Acme SaaS Corp
            </div>
            <div className="text-[10.5px] text-[#6B7280]">
              {clerkEnabled ? "Clerk Organization" : "Demo Workspace"}
            </div>
          </div>
          <Link
            href="/insights"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-white transition-colors"
            title="Saved Executive Reports"
          >
            <FileText className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7F9]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[260px] max-w-[80vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#EAECEF] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#374151]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-[15px] font-semibold text-[#111827]">
              PulseAI
            </span>
          </div>
          <Link
            href="/channels"
            className="text-[12px] font-medium px-2.5 py-1 rounded-lg bg-[#111827] text-white"
          >
            Import CSV
          </Link>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
