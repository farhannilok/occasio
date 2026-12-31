import { Anek_Bangla, Geist, Geist_Mono } from "next/font/google";

// Next.js downloads these while building and serves them from our own address, so a
// visitor's browser never contacts Google.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
// Chosen for its digits: in many Bangla fonts the "১" is too small to read in a price.
const anekBangla = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-anek-bangla",
});

/** Put on <html>, so that styles.css can use the fonts. */
export const fontVariables = `${geist.variable} ${geistMono.variable} ${anekBangla.variable}`;
