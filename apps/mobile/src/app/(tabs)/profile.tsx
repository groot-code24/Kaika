import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Share } from 'react-native';
import { BAND_NAME, lastSync, syncBand } from '../../data/band';
import { deleteEverything, exportAll } from '../../data/db';
import { model, useApp } from '../../data/store';
import { pretty } from '@kaika/core';
import { Button, Card, H1, H2, P, Row, Screen, Small } from '../../ui/kit';

export default function Profile() {
  const { nights, logs, refresh } = useApp();
  const [sync, setSync] = useState<string | null>(null);
  useEffect(() => {
    lastSync().then(setSync);
  }, [nights]);

  async function onSync() {
    setSync(await syncBand());
    await refresh();
  }

  async function onExport() {
    await Share.share({ message: await exportAll() });
  }

  function onDelete() {
    Alert.alert('Delete everything?', 'This removes all your nights, logs and settings from this phone. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteEverything();
          await refresh();
          router.replace('/onboarding');
        },
      },
    ]);
  }

  return (
    <Screen>
      <H1>Profile</H1>
      <Card>
        <H2>Data sources</H2>
        <P>{BAND_NAME}</P>
        <Small>{nights.length} nights stored · last sync {sync ? pretty(sync) : 'never'}</Small>
        <Button title="Sync band" kind="ghost" onPress={onSync} />
        <Row><Small>Apple Health and Health Connect: next build. WHOOP and Oura: later.</Small></Row>
      </Card>
      <Card>
        <H2>Your data</H2>
        <P>Stored encrypted on this phone. Kaika has no account and no server.</P>
        <Small>{logs.length} days logged</Small>
        <Button title="Export my data" kind="ghost" onPress={onExport} />
        <Button title="Delete everything" kind="danger" onPress={onDelete} />
      </Card>
      <Card>
        <H2>About the estimate</H2>
        <P>Model {model.version}, trained {model.trained}.</P>
        <Small>{model.training_data}</Small>
        {model.held_out ? (
          <Small>On {model.held_out.women} held out synthetic women it told before and after ovulation apart with balanced accuracy {model.held_out.balanced_accuracy}. Real world accuracy is not known yet; it will be measured in the KHW-01 study.</Small>
        ) : null}
        <Small>Kaika is a wellness tool. It does not diagnose, it is not contraception, and it does not replace your doctor.</Small>
      </Card>
    </Screen>
  );
}
