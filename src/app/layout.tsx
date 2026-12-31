import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { BASE } from "@/utils/base";
import { MESSAGES } from "@/utils/messages";
import { themeScript } from "@/utils/theme";
import "./globals.css";

const geist = Geist({ variable: "--font", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: MESSAGES.en!.tab,
  description: "Improve your new language skills by journaling daily.",
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: "48x48" },
      { url: `${BASE}/icon.svg`, type: "image/svg+xml" },
    ],
    apple: `${BASE}/apple-icon.png`,
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="pink" suppressHydrationWarning>
      <body className={geist.variable}>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
