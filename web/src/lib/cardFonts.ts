import fs from "fs";
import path from "path";

export interface CardFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700 | 800 | 900;
  style: "normal";
}

let cachedFonts: CardFont[] | null = null;

export function getCardFonts(): CardFont[] {
  if (cachedFonts) return cachedFonts;
  const dir = path.join(process.cwd(), "assets", "fonts");
  const weights: Array<400 | 600 | 700 | 800 | 900> = [400, 600, 700, 800, 900];
  const fonts: CardFont[] = [];
  for (const w of weights) {
    const file = path.join(dir, `Inter-${w}.ttf`);
    if (fs.existsSync(file)) {
      const buf = fs.readFileSync(file);
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      fonts.push({ name: "sans-serif", data: ab, weight: w, style: "normal" });
    }
  }
  cachedFonts = fonts;
  return fonts;
}
