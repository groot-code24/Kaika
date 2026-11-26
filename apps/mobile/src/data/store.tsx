// App state: loads nights and logs from the phone, runs the model, shares the result with screens.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { today } from '@kaika/core';
import { analyse, bundledModel, type Log, type Night, type Summary } from '@kaika/ml';
import { allLogs, allNights, getKV } from './db';

export const model = bundledModel;

type State = {
  ready: boolean;
  onboarded: boolean;
  nights: Night[];
  logs: Log[];
  summary: Summary | null;
  refresh: () => Promise<void>;
};

const Ctx = createContext<State | null>(null);

type Loaded = { nights: Night[]; logs: Log[]; onboarded: boolean };

async function load(): Promise<Loaded> {
  const [nights, logs, o] = await Promise.all([allNights(), allLogs(), getKV('onboarded')]);
  return { nights, logs, onboarded: o === '1' };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [nights, setNights] = useState<Night[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);

  const apply = useCallback((d: Loaded) => {
    setNights(d.nights);
    setLogs(d.logs);
    setOnboarded(d.onboarded);
    setReady(true);
  }, []);

  const refresh = useCallback(async () => apply(await load()), [apply]);

  // First load. State is set only in the promise callbacks, after the database answers.
  useEffect(() => {
    let live = true;
    load().then(
      (d) => live && apply(d),
      () => live && setReady(true),
    );
    return () => {
      live = false;
    };
  }, [apply]);

  const summary = useMemo(() => (ready ? analyse(model, nights, logs, today()) : null), [ready, nights, logs]);

  return <Ctx.Provider value={{ ready, onboarded, nights, logs, summary, refresh }}>{children}</Ctx.Provider>;
}

export function useApp(): State {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}
