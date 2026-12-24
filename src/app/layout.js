import { Wix_Madefor_Display, Instrument_Sans, Source_Code_Pro, Poppins, Mukta, Noto_Sans } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import { noFlashScript } from "@/theme/modeStore";
import { INSTALL_CAPTURE_SCRIPT } from "@/components/pwa/installStore";
import { splashScript } from "@/components/pwa/splash";

// Design system fonts (ui/agriquick_design_system.md)
const heading = Wix_Madefor_Display({
  variable: "--font-wix-madefor",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const body = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  weight: ["500", "600"],
});

// Theme settings mein chunne wale fonts (src/theme/theme.options.js). Hindi (Devanagari) bhi.
// Browser font file tabhi download karta hai jab wo font sach mein use ho.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin", "devanagari"],
  weight: ["400", "600", "700"],
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "600", "700"],
});

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "devanagari"],
});

const fontVariables = [heading, body, mono, poppins, mukta, notoSans].map((f) => f.variable).join(" ");

export const metadata = {
  title: "AgriQuick",
  description: "Khad, beej aur keetnashak, ek bharosemand dukaan",
  applicationName: "AgriQuick",
  // iPhone: home screen se app jaisa (manifest: app/manifest.js)
  appleWebApp: { capable: true, title: "AgriQuick", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

// Mobile: browser / status bar ka rang + notch wale phone par poori screen (safe-area)
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#176B3A" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1511" },
  ],
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: data-theme / theme ke rang no-flash script server se pehle lagati hai
    <html lang="en" suppressHydrationWarning className={`${fontVariables} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
        {/* "Install" ka event React se pehle aa sakta hai - pakad ke rakho */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Phone par app khulte hi poora logo (components/pwa/splash.js) */}
        <div id="aq-splash" aria-hidden="true">
          <span />
        </div>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
