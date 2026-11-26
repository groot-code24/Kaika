import { useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { useApp } from '../../data/store';
import { pretty } from '@kaika/core';
import type { DayResult } from '@kaika/ml';
import { Card, H1, H2, P, Row, Screen, Small } from '../../ui/kit';
import { colors, phaseColor } from '../../ui/theme';

const DAYS = 35;

function Chart({ days, pick, color, width }: { days: DayResult[]; pick: (d: DayResult) => number | null; color: string; width: number }) {
  const h = 140;
  const pad = 8;
  const vals = days.map(pick);
  const nums = vals.filter((v): v is number => v !== null);
  if (nums.length < 2) return <Small>Not enough nights yet.</Small>;
  let lo = Math.min(...nums, 0);
  let hi = Math.max(...nums, 0);
  if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (days.length - 1);
  const y = (v: number) => pad + ((hi - v) * (h - 2 * pad)) / (hi - lo);
  let d = '';
  vals.forEach((v, i) => {
    if (v === null) return;
    d += `${d && vals[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
  });
  const step = (width - 2 * pad) / (days.length - 1);
  return (
    <Svg width={width} height={h}>
      {days.map((day, i) => (day.phase === 'period' ? <Rect key={i} x={x(i) - step / 2} y={0} width={step} height={h} fill={phaseColor.period} opacity={0.15} /> : null))}
      <Line x1={pad} x2={width - pad} y1={y(0)} y2={y(0)} stroke={colors.line} strokeWidth={1} strokeDasharray="4 4" />
      <Path d={d} stroke={color} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}

export default function Trends() {
  const { summary } = useApp();
  const { width } = useWindowDimensions();
  if (!summary) return null;
  const days = summary.days.slice(-DAYS);
  const w = width - 64;
  return (
    <Screen>
      <H1>Trends</H1>
      <P muted>The last five weeks against your own usual levels. Shaded days are your period.</P>
      <Card>
        <H2>Night temperature</H2>
        <Chart days={days} pick={(d) => d.tempDev} color={colors.rose} width={w} />
        <Small>A rise of about 0.2 to 0.4 °C that holds for days usually follows ovulation.</Small>
      </Card>
      <Card>
        <H2>Resting heart rate</H2>
        <Chart days={days} pick={(d) => d.rhrDev} color={colors.plum} width={w} />
        <Small>Often a few beats higher after ovulation.</Small>
      </Card>
      <Card>
        <H2>Heart rate variability</H2>
        <Chart days={days} pick={(d) => d.hrvDev} color={phaseColor.follicular} width={w} />
        <Small>Tends to dip in the second half of the cycle.</Small>
      </Card>
      {days.length ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Small>{pretty(days[0].date)}</Small>
          <Small>{pretty(days[days.length - 1].date)}</Small>
        </Row>
      ) : null}
      <View style={{ height: 8 }} />
    </Screen>
  );
}
