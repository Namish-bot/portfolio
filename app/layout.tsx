import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { SceneLoader } from "@/components/canvas/SceneLoader";
import { person } from "@/lib/content";

export const metadata: Metadata = {
  title: `${person.name}, ${person.role}`,
  description:
    "Namish C builds computer vision systems that find defects and know when to be trusted.",
  openGraph: { type: "website", siteName: person.name },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f3f3ec" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SceneLoader />
        <SmoothScroll>{children}</SmoothScroll>
        <CustomCursor />
      </body>
    </html>
  );
}
