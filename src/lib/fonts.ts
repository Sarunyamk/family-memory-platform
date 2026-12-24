import localFont from "next/font/local";

// Self-hosted variable fonts downloaded from the Google Fonts repository
// (SIL Open Font License 1.1; license files live beside the font assets).
export const notoSansThai = localFont({
  src: "../assets/fonts/noto-sans-thai-variable.ttf",
  variable: "--font-noto-sans-thai",
  weight: "100 900",
  style: "normal",
  display: "swap",
});

export const notoSerifThai = localFont({
  src: "../assets/fonts/noto-serif-thai-variable.ttf",
  variable: "--font-noto-serif-thai",
  weight: "100 900",
  style: "normal",
  display: "swap",
});
