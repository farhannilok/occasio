import { Geist, Geist_Mono, Hind_Siliguri } from "next/font/google";

// Next.js downloads these while building and serves them from our own address, so a
// visitor's browser never contacts Google.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
});

/** Put on <html>, so that styles.css can use the fonts. */
export const fontVariables = `${geist.variable} ${geistMono.variable} ${hindSiliguri.variable}`;
