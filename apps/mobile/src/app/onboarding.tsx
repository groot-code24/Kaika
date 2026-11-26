import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { loadDemo } from '../data/band';
import { setKV } from '../data/db';
import { useApp } from '../data/store';
import { Button, Card, H1, H2, P, Screen, Small, Wordmark } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

function Check({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={st.check}>
      <View style={[st.box, on && st.boxOn]}>{on ? <Text style={st.tick}>✓</Text> : null}</View>
      <Text style={st.checkText}>{label}</Text>
    </Pressable>
  );
}

export default function Onboarding() {
  const { refresh } = useApp();
  const [step, setStep] = useState(0);
  const [adult, setAdult] = useState(false);
  const [wellness, setWellness] = useState(false);
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(false);

  async function finish(demo: boolean) {
    setBusy(true);
    if (demo) await loadDemo();
    await setKV('consent', JSON.stringify({ adult, wellness, local, at: new Date().toISOString(), version: 1 }));
    await setKV('onboarded', '1');
    await refresh();
    router.replace('/');
  }

  if (step === 0)
    return (
      <Screen>
        <View style={{ height: 40 }} />
        <Wordmark size={34} />
        <H1>Your hormones, in plain words.</H1>
        <P muted>Kaika reads your cycle and your body’s night signals and tells you, without jargon, where you are and what it means.</P>
        <Card>
          <P>No account. No email. Everything stays on this phone.</P>
        </Card>
        <Button title="Get started" onPress={() => setStep(1)} />
      </Screen>
    );

  if (step === 1)
    return (
      <Screen>
        <H2>Before we begin</H2>
        <Check on={adult} onPress={() => setAdult(!adult)} label="I am 18 or older." />
        <Check on={wellness} onPress={() => setWellness(!wellness)} label="I understand Kaika is a wellness tool. It does not diagnose, it is not contraception, and it does not replace my doctor." />
        <Check on={local} onPress={() => setLocal(!local)} label="I agree that my cycle and body data are stored, encrypted, on this phone only." />
        <Small>Kaika is not yet built for pregnancy or breastfeeding.</Small>
        <Button title="Continue" disabled={!(adult && wellness && local)} onPress={() => setStep(2)} />
      </Screen>
    );

  return (
    <Screen>
      <H2>Connect your band</H2>
      <P muted>The Kaika band is not shipping yet. You can try the app with a simulated band that replays five months of a sample person’s nights and periods, or start empty and log your own periods.</P>
      <Button title={busy ? 'Setting up…' : 'Use simulated band'} disabled={busy} onPress={() => finish(true)} />
      <Button title="Start empty" kind="ghost" disabled={busy} onPress={() => finish(false)} />
      <Small>Apple Health and Health Connect arrive in a later build.</Small>
    </Screen>
  );
}

const st = StyleSheet.create({
  check: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 6 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.plum, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  boxOn: { backgroundColor: colors.plum },
  tick: { color: '#fff', fontSize: 14, fontFamily: fonts.sansBold },
  checkText: { flex: 1, fontFamily: fonts.sans, fontSize: 16, lineHeight: 23, color: colors.ink },
});
