import {
  BarChart3,
  BookOpen,
  CalendarRange,
  Crosshair,
  LayoutGrid,
  LineChart,
  Settings,
  Swords,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Shown in the mobile tab bar (others go in "More"). */
  primary: boolean;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Overview", short: "Overview", icon: LayoutGrid, primary: true },
  { href: "/program", label: "Training Program", short: "Program", icon: CalendarRange, primary: true },
  { href: "/trainer", label: "Tactical Trainer", short: "Tactics", icon: Crosshair, primary: true },
  { href: "/academy", label: "Academy", short: "Academy", icon: BookOpen, primary: false },
  { href: "/play", label: "Play", short: "Play", icon: Swords, primary: false },
  { href: "/analysis", label: "Game Analysis", short: "Analysis", icon: LineChart, primary: false },
  { href: "/progress", label: "Progress", short: "Progress", icon: BarChart3, primary: true },
  { href: "/settings", label: "Settings", short: "Settings", icon: Settings, primary: false },
];

export function isActive(pathname: string, href: string) {
  const p = pathname.replace(/\/$/, "") || "/";
  return href === "/" ? p === "/" : p === href || p.startsWith(href + "/");
}
