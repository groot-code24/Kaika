import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { ColorValue } from "react-native";

type P = { color: ColorValue; size?: number };

export const TodayIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={1.8}>
    <Circle cx={12} cy={12} r={8} />
    <Path d="M12 7v5l3 2" strokeLinecap="round" />
  </Svg>
);

export const CalendarIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={1.8}>
    <Rect x={4} y={5} width={16} height={15} rx={3} />
    <Path d="M4 10h16M9 3v4M15 3v4" strokeLinecap="round" />
  </Svg>
);

export const TrendsIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={1.8}>
    <Path d="M4 17l5-5 4 3 7-8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ProfileIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={1.8}>
    <Circle cx={12} cy={9} r={4} />
    <Path d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" strokeLinecap="round" />
  </Svg>
);

export const PlusIcon = ({ color, size = 24 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={2.2}>
    <Path d="M12 5v14M5 12h14" strokeLinecap="round" />
  </Svg>
);
