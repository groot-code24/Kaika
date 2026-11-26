import { StyleSheet, Text, View } from 'react-native';
import { model, useApp } from '../../data/store';
import { pretty, today } from '@kaika/core';
import { Card, H2, P, Row, Screen, Small, Wordmark } from '../../ui/kit';
import { colors, fonts, phaseColor, phaseName } from '../../ui/theme';

const plain: Record<string, string> = {
  period: 'Your period. Energy can dip; rest and iron rich food help.',
  follicular: 'Before ovulation. Estrogen is rising, many people feel more energy.',
  fertile: 'Ovulation is likely close, based on your cycle length.',
  luteal: 'After ovulation. Progesterone keeps your night temperature a little higher.',
  unknown: 'Log your period and wear the band; Kaika needs a little history first.',
};

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={st.tile}>
      <Small>{label}</Small>
      <Text style={st.tileValue}>{value}</Text>
      <Small>{note}</Small>
    </View>
  );
}

const fmt = (v: number | null, digits: number, unit: string) => (v === null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(digits)}${unit}`);

export default function Today() {
  const { summary } = useApp();
  if (!summary) return null;
  const t = summary.today;
  const sourceLine =
    t.source === 'wearable'
      ? `Estimate from your night signals · ${summary.confidence} confidence`
      : t.source === 'calendar'
        ? `Calendar estimate · wear the band ${Math.max(0, summary.nightsNeeded - summary.nightsTracked)} more nights for a body based estimate`
        : t.source === 'log'
          ? 'From your log'
          : 'No estimate yet';

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Wordmark />
        <Small>{pretty(today())}</Small>
      </Row>

      <Card style={{ borderColor: phaseColor[t.phase], borderWidth: 1.5 }}>
        <Row>
          <View style={[st.dot, { backgroundColor: phaseColor[t.phase] }]} />
          <Small>{summary.cycleDay ? `Cycle day ${summary.cycleDay}` : 'Cycle day unknown'}</Small>
        </Row>
        <Text style={st.phase}>{phaseName[t.phase]}</Text>
        <P>{plain[t.phase]}</P>
        <Small>{sourceLine}</Small>
      </Card>

      <Card>
        <H2>Ovulation</H2>
        {summary.ovulation ? (
          <P>
            Likely happened around {pretty(summary.ovulation.date)}. Your temperature rise confirmed it on {pretty(summary.ovulation.confirmedOn)}.
          </P>
        ) : (
          <P muted>Not confirmed yet this cycle. Kaika confirms ovulation one to three days after it happens, never in advance.</P>
        )}
        {summary.nextPeriod ? <Small>Next period expected around {pretty(summary.nextPeriod)}.</Small> : null}
      </Card>

      <H2>Last night</H2>
      <View style={st.grid}>
        <Tile label="Temperature" value={fmt(t.tempDev, 2, '°C')} note="vs your usual" />
        <Tile label="Resting heart rate" value={fmt(t.rhrDev, 1, ' bpm')} note="vs your usual" />
        <Tile label="Heart rate variability" value={fmt(t.hrvDev, 1, ' ms')} note="3 night average vs usual" />
        <Tile label="Sleep" value={t.sleepMin === null ? '—' : `${Math.floor(t.sleepMin / 60)}h ${Math.round(t.sleepMin % 60)}m`} note="total" />
      </View>

      <Small>
        Wellness estimate, not a diagnosis and not contraception. Model {model.version}, trained on synthetic data for this demo.
      </Small>
    </Screen>
  );
}

const st = StyleSheet.create({
  dot: { width: 10, height: 10, borderRadius: 5 },
  phase: { fontFamily: fonts.serif, fontSize: 28, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: colors.card, borderRadius: 16, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.line },
  tileValue: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
});
