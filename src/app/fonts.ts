import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";

// T110-R9
const latin = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-latin",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600"],
  variable: "--font-arabic",
});

export const fontVariables = `${latin.variable} ${arabic.variable}`;
