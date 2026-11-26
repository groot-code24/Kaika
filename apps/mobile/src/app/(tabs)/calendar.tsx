import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../data/store';
import { monthName, toKey, today } from '@kaika/core';
import type { DayResult } from '@kaika/ml';
import { H1, P, Row, Screen, Small } from '../../ui/kit';
import { colors, fonts, phaseColor, phaseName } from '../../ui/theme';

export default function Calendar() {
  const { summary, logs } = useApp();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [picked, setPicked] = useState<string | null>(null);

  const byDate = useMemo(() => new Map<string, DayResult>((summary?.days ?? []).map((d) => [d.date, d])), [summary]);
  const logBy = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);

  const first = new Date(ym.y, ym.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => toKey(new Date(ym.y, ym.m, i + 1)))];
  const t = today();
  const move = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));
  const sel = picked ? byDate.get(picked) : null;
  const selLog = picked ? logBy.get(picked) : null;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityLabel="Previous month" onPress={() => move(-1)} hitSlop={12}><Text style={st.nav}>‹</Text></Pressable>
        <H1>{monthName(ym.m)} {ym.y}</H1>
        <Pressable accessibilityLabel="Next month" onPress={() => move(1)} hitSlop={12}><Text style={st.nav}>›</Text></Pressable>
      </Row>
      <View style={st.week}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} style={st.wd}>{d}</Text>)}
      </View>
      <View style={st.grid}>
        {cells.map((k, i) => {
          if (!k) return <View key={i} style={st.cell} />;
          const d = byDate.get(k);
          const future = k > t;
          const c = d && !future ? phaseColor[d.phase] : 'transparent';
          const ov = summary?.ovulation?.date === k;
          return (
            <Pressable key={k} style={st.cell} onPress={() => setPicked(k)} accessibilityLabel={`${k}${d ? ', ' + phaseName[d.phase] : ''}`}>
              <View style={[st.day, { backgroundColor: d?.phase === 'period' ? c : 'transparent', borderColor: c }, k === t && st.todayRing, picked === k && st.picked]}>
                <Text style={[st.num, d?.phase === 'period' && { color: '#fff' }, future && { color: colors.muted }]}>{Number(k.slice(8))}</Text>
              </View>
              {ov ? <View style={st.ov} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Row style={{ gap: 14 }}>
        {(['period', 'follicular', 'fertile', 'luteal'] as const).map((p) => (
          <Row key={p} style={{ gap: 6 }}><View style={[st.key, { backgroundColor: phaseColor[p] }]} /><Small>{phaseName[p]}</Small></Row>
        ))}
        <Row style={{ gap: 6 }}><View style={[st.key, { backgroundColor: colors.plum, borderRadius: 3 }]} /><Small>Ovulation confirmed</Small></Row>
      </Row>
      {picked ? (
        <View style={st.detail}>
          <Text style={st.detailTitle}>{picked}</Text>
          <P>{sel ? phaseName[sel.phase] : 'No data for this day'}{sel?.source === 'calendar' ? ' (calendar estimate)' : ''}</P>
          {selLog ? <Small>Logged: bleeding {['none', 'spotting', 'light', 'medium', 'heavy'][selLog.bleeding]}{selLog.pain !== null ? `, pain ${selLog.pain}/10` : ''}{selLog.symptoms.length ? `, ${selLog.symptoms.join(', ')}` : ''}</Small> : null}
        </View>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  nav: { fontSize: 32, color: colors.plum, paddingHorizontal: 8 },
  week: { flexDirection: 'row' },
  wd: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.sansMedium, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  todayRing: { shadowColor: colors.plum, shadowOpacity: 0.4, shadowRadius: 4, elevation: 2 },
  picked: { borderColor: colors.ink },
  num: { fontFamily: fonts.sansMedium, color: colors.ink, fontSize: 15 },
  ov: { position: 'absolute', bottom: 2, width: 6, height: 6, borderRadius: 2, backgroundColor: colors.plum },
  key: { width: 12, height: 12, borderRadius: 6 },
  detail: { backgroundColor: colors.card, borderRadius: 16, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.line },
  detailTitle: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink },
});
