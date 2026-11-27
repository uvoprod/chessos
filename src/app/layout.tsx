import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { ServiceWorkerRegistration } from "@/components/shell/ServiceWorkerRegistration";
import { ChessOSProvider } from "@/state/store";
import { withBase } from "@/lib/base-path";
import "./globals.css";

// next/font downloads these at build time and serves them from this app,
// so typography works offline with no external font request.
const display = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});
const sans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "ChessOS", template: "%s · ChessOS" },
  description: "A 30-day chess training program for beginners. Works offline.",
  applicationName: "ChessOS",
  appleWebApp: { capable: true, title: "ChessOS", statusBarStyle: "black-translucent" },
  icons: { icon: withBase("/icon.svg"), apple: withBase("/apple-touch-icon.png") },
  manifest: withBase("/manifest.webmanifest"),
};

export const viewport: Viewport = {
  themeColor: "#101210",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface-3 focus:px-3 focus:py-2">
          Skip to content
        </a>
        <ChessOSProvider>
          <AppShell>{children}</AppShell>
        </ChessOSProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
