import { View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useTheme } from "~/theme/theme";
import { Txt } from "./ui";

const STARS = Array.from({ length: 22 }, (_, i) => ({ cx: 205 + ((i * 97) % 190), cy: 8 + ((i * 41) % 90), r: 0.8 + (i % 3) * 0.5 }));

/** Fjället överst på Översikten, i Fjälls färger. Dekorativt utom rubriken. */
export function Landscape() {
  const { c, dark } = useTheme();
  return (
    <View style={{ borderRadius: 22, overflow: "hidden", backgroundColor: c.sky2 }}>
      <Svg aria-hidden viewBox="0 0 400 210" width="100%" style={{ aspectRatio: 400 / 210 }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.sky1} />
            <Stop offset="1" stopColor={c.sky2} />
          </LinearGradient>
          <LinearGradient id="peak" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c.peak1} />
            <Stop offset="1" stopColor={c.peak2} />
          </LinearGradient>
        </Defs>
        <Rect width={400} height={210} fill="url(#sky)" />
        {dark ? (
          <G fill="#ffffff">
            {STARS.map((star) => (
              <Circle key={`${star.cx}-${star.cy}`} {...star} />
            ))}
          </G>
        ) : null}
        <Path d="M150 210 L236 104 L292 34 Q304 20 316 34 L352 84 L400 138 V210Z" fill="url(#peak)" />
        <Path d="M292 34 Q304 20 316 34 L343 72 Q332 82 324 70 L312 90 Q302 68 292 82 L280 96 Q270 76 257 78Z" fill={c.snow} />
        <Path d="M304 25 V6" stroke={c.ink} strokeWidth={2} strokeLinecap="round" />
        <Path d="M305 6 q9 -4 18 1 q-4 5 0 11 q-9 -4 -18 0Z" fill={c.gold} />
        <Path d="M0 182 Q110 128 210 160 T400 148 V210 H0Z" fill={c.hill1} />
        <Path d="M92 210 C160 196 262 194 262 176 S214 156 238 138 S300 116 292 92 S300 52 304 30" fill="none" stroke={c.gold} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 9" />
      </Svg>
      <View style={{ position: "absolute", left: 18, top: 16, right: "38%" }}>
        <Txt variant="title" maxFontSizeMultiplier={1.4} style={{ color: c.heroInk }}>
          Vägen till toppen
        </Txt>
      </View>
    </View>
  );
}
