import { Plus_Jakarta_Sans, Poppins } from "next/font/google";

const heading = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-gv-head",
  display: "swap",
});
const body = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-gv-body",
  display: "swap",
});

/** Website fonts as CSS variables. Put on every .gv wrapper. */
export const siteFontClass = `${heading.variable} ${body.variable}`;
