import type { LucideIcon } from "lucide-react";
import { Activity, BarChart3, BedDouble, Database, Globe2, HeartPulse, LayoutDashboard, Settings, Sparkles, Users, Wallet } from "lucide-react";

export type NavUrl = "/" | "/analytics" | "/capacity" | "/workforce" | "/outcomes" | "/finance" | "/resilience" | "/ai-insights" | "/data-methodology" | "/settings";
export interface NavItem { title: string; url: NavUrl; icon: LucideIcon }
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Monitor", items: [
    { title: "Overview", url: "/", icon: LayoutDashboard },
    { title: "Country & Regional Explorer", url: "/analytics", icon: Globe2 },
  ] },
  { label: "Analysis", items: [
    { title: "Capacity & Service Delivery", url: "/capacity", icon: BedDouble },
    { title: "Workforce Intelligence", url: "/workforce", icon: Users },
    { title: "Health Outcomes & Disease", url: "/outcomes", icon: HeartPulse },
    { title: "Spending & Resource Efficiency", url: "/finance", icon: Wallet },
    { title: "Resilience & Recovery", url: "/resilience", icon: Activity },
  ] },
  { label: "Intelligence", items: [{ title: "AI Insights", url: "/ai-insights", icon: Sparkles }] },
  { label: "System", items: [
    { title: "Data & Methodology", url: "/data-methodology", icon: Database },
    { title: "Settings & Profile", url: "/settings", icon: Settings },
  ] },
];

export const ALL_NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
export { BarChart3 };
