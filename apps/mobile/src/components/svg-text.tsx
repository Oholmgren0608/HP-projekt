import { Text } from "react-native-svg";
import { FONT } from "~/theme/theme";

/**
 * Text i en figur. `y` är textens mitt om `middle`: iOS har ingen
 * dominantBaseline, så baslinjen räknas ut. `halo` ritar en kant i
 * bakgrundens färg så att texten går att läsa ovanpå linjer.
 */
export function SvgText({
  x,
  y,
  size,
  fill,
  anchor = "middle",
  middle = false,
  bold = false,
  halo,
  children,
}: {
  x: number;
  y: number;
  size: number;
  fill: string;
  anchor?: "start" | "middle" | "end";
  middle?: boolean;
  bold?: boolean;
  halo?: string;
  children: string;
}) {
  const props = {
    x,
    y: middle ? y + size * 0.35 : y,
    fontSize: size,
    fontFamily: bold ? FONT.bold : FONT.body,
    textAnchor: anchor,
  } as const;
  return (
    <>
      {halo ? (
        <Text {...props} fill={halo} stroke={halo} strokeWidth={4} strokeLinejoin="round">
          {children}
        </Text>
      ) : null}
      <Text {...props} fill={fill}>
        {children}
      </Text>
    </>
  );
}
