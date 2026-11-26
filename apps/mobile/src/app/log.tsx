import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { putLog } from '../data/db';
import { useApp } from '../data/store';
import { addDays, pretty, today } from '@kaika/core';
import { Button, Card, Chip, H1, H2, P, Row, Screen, Small } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

const BLEEDING = ['None', 'Spotting', 'Light', 'Medium', 'Heavy'];
const SYMPTOMS = ['Cramps', 'Bloating', 'Headache', 'Acne', 'Tender breasts', 'Low mood', 'Tired', 'Back pain', 'Pain with sex', 'Pain passing stool'];
const LH = ['Not tested', 'Negative', 'Positive', 'Peak'];

export default function LogScreen() {
  const { logs, refresh } = useApp();
  const [date, setDate] = useState(today());
  const existing = useMemo(() => logs.find((l) => l.date === date), [logs, date]);
  const [bleeding, setBleeding] = useState(existing?.bleeding ?? 0);
  const [pain, setPain] = useState<number | null>(existing?.pain ?? null);
  const [symptoms, setSymptoms] = useState<string[]>(existing?.symptoms ?? []);
  const [lh, setLh] = useState<string>(existing?.lh ?? 'Not tested');
  const [note, setNote] = useState(existing?.note ?? '');

  function pickDate(d: string) {
    const e = logs.find((l) => l.date === d);
    setDate(d);
    setBleeding(e?.bleeding ?? 0);
    setPain(e?.pain ?? null);
    setSymptoms(e?.symptoms ?? []);
    setLh(e?.lh ?? 'Not tested');
    setNote(e?.note ?? '');
  }

  async function save() {
    await putLog({ date, bleeding, pain, symptoms, lh: lh === 'Not tested' ? null : lh, note: note.trim() || null });
    await refresh();
    router.back();
  }

  const toggle = (s: string) => setSymptoms((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const strong = (pain ?? 0) >= 8 || bleeding === 4;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Log</H1>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={st.close}>Close</Text></Pressable>
      </Row>
      <Row>
        {[-2, -1, 0].map((o) => {
          const d = addDays(today(), o);
          return <Chip key={o} label={o === 0 ? 'Today' : o === -1 ? 'Yesterday' : pretty(d)} on={date === d} onPress={() => pickDate(d)} />;
        })}
      </Row>

      <Card>
        <H2>Bleeding</H2>
        <Row>{BLEEDING.map((b, i) => <Chip key={b} label={b} on={bleeding === i} onPress={() => setBleeding(i)} />)}</Row>
      </Card>

      <Card>
        <H2>Pain</H2>
        <View style={st.scale}>
          {Array.from({ length: 11 }, (_, i) => (
            <Pressable key={i} accessibilityLabel={`Pain ${i} of 10`} onPress={() => setPain(i)} style={[st.dot, pain !== null && i <= pain && { backgroundColor: colors.rose, borderColor: colors.rose }]}>
              <Text style={[st.dotText, pain !== null && i <= pain && { color: '#fff' }]}>{i}</Text>
            </Pressable>
          ))}
        </View>
        <Small>0 is no pain, 10 is the worst you can imagine.</Small>
      </Card>

      <Card>
        <H2>Symptoms</H2>
        <Row>{SYMPTOMS.map((s) => <Chip key={s} label={s} on={symptoms.includes(s)} onPress={() => toggle(s)} />)}</Row>
      </Card>

      <Card>
        <H2>LH test</H2>
        <Row>{LH.map((x) => <Chip key={x} label={x} on={lh === x} onPress={() => setLh(x)} />)}</Row>
      </Card>

      <Card>
        <H2>Note</H2>
        <TextInput value={note} onChangeText={setNote} placeholder="Anything else" placeholderTextColor={colors.muted} multiline style={st.input} />
      </Card>

      {strong ? (
        <Card style={{ borderColor: colors.warn }}>
          <P>If pain or bleeding this strong happens often, please talk to a doctor. Kaika can make a summary for that visit soon.</P>
        </Card>
      ) : null}

      <Button title="Save" onPress={save} />
    </Screen>
  );
}

const st = StyleSheet.create({
  close: { fontFamily: fonts.sansMedium, color: colors.plum, fontSize: 16 },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: { width: 25, height: 25, borderRadius: 13, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.ink },
  input: { minHeight: 70, fontFamily: fonts.sans, fontSize: 16, color: colors.ink, textAlignVertical: 'top' },
});
