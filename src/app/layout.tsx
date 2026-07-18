import type { Metadata } from "next";
import { Manrope, Source_Serif_4 } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-fraunces",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Срез — учёт трат из Т-Банка",
  description:
    "Импорт CSV из Т-Банка, категории, правила авторазметки и аналитика расходов",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${manrope.variable} ${sourceSerif.variable} h-full`}>
      <body className="min-h-full antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
