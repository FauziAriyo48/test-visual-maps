import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Courtline Tennis",
  description: "Choose your session and play the point in front of you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
