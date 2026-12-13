import "@fontsource-variable/inter";
import { colors } from "@servicehub/shared/theme/colors";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ServiceHub Admin",
  description: "ServiceHub administration workspace",
};

const themeColors = {
  "--background": colors.background,
  "--foreground": colors.text,
  "--primary": colors.primary,
  "--primary-dark": colors.primaryDark,
  "--primary-foreground": colors.white,
  "--surface": colors.surface,
  "--card": colors.white,
  "--muted-foreground": colors.textSecondary,
  "--border": colors.border,
  "--success": colors.success,
  "--warning": colors.warning,
  "--error": colors.error,
} satisfies Record<`--${string}`, string>;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={themeColors as CSSProperties}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
