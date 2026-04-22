import { Poppins, Inter } from "next/font/google";

export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  preload: false,
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  preload: false,
});
