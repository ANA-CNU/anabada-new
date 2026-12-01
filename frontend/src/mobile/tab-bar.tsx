"use client";

import { BarChart3, BookOpen, House, Trophy } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import type { ComponentType, CSSProperties } from "react";
import type { LucideProps } from "lucide-react";
import styles from "./mobile.module.css";

const tabs = [
  { segment: null, href: "/", label: "홈", icon: House },
  { segment: "ranking", href: "/ranking", label: "랭킹", icon: BarChart3 },
  { segment: "contest", href: "/contest", label: "대회", icon: Trophy },
  { segment: "board", href: "/board", label: "블로그", icon: BookOpen },
] as const;

function TabIcon({ icon: Icon }: { readonly icon: ComponentType<LucideProps> }) {
  const { pending } = useLinkStatus();

  return (
    <span className={styles.tabIcon} data-pending={pending || undefined}>
      <Icon aria-hidden="true" size={20} strokeWidth={2} />
    </span>
  );
}

export function MobileTabBar() {
  const segment = useSelectedLayoutSegment();
  const section = segment === "user" ? "ranking" : segment;
  const matchingIndex = tabs.findIndex((tab) => tab.segment === section);
  const activeIndex = Math.max(0, matchingIndex);
  const current = matchingIndex === -1 || section !== segment ? "location" : "page";
  const trackStyle: CSSProperties & { readonly "--mobile-tab-index": number } =
    { "--mobile-tab-index": activeIndex };

  return (
    <nav className={styles.tabs} aria-label="주요 메뉴">
      <div className={styles.tabTrack} style={trackStyle}>
        <span className={styles.tabIndicator} data-mobile-tab-indicator aria-hidden="true" />
        {tabs.map(({ href, label, icon }, index) => (
          <Link key={href} href={href} prefetch={false} aria-current={index === activeIndex ? current : undefined}>
            <TabIcon icon={icon} />
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
