import { Poppins, Inter, Changa_One } from "next/font/google";

export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const changaOne = Changa_One({
  subsets: ["latin"],
  weight: "400", // Changa One only has 400
});
