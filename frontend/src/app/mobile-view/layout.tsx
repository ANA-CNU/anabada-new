import type { ReactNode } from "react";
import type { Viewport } from "next";
import { MobileShell } from "@/mobile/shell";

export const viewport: Viewport = { viewportFit: "cover", colorScheme: "dark", themeColor: "#0b0b0c" };

export default function MobileLayout({ children }: { readonly children: ReactNode }) {
  return <MobileShell>{children}</MobileShell>;
}
