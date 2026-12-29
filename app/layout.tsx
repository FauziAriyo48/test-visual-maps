import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CourtLine | Everyday tools, all in one place",
  description: "CourtLine brings together practical tools for daily plans, monthly finances, and exploring places.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
