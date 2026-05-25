import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kindred",
  description:
    "A quiet companion that helps you be more compassionate in a real, present moment of difficulty."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-parchment text-ink font-serif antialiased">
        {children}
      </body>
    </html>
  );
}
