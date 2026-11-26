// Encrypted on-phone storage. The key is made on first launch and kept in the phone's secure store.
// Nothing here is ever sent to a server.
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import type { Log, Night } from '@kaika/ml';

const KEY_NAME = 'kaika_db_key_v1';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getKey(): Promise<string> {
  let key = await SecureStore.getItemAsync(KEY_NAME);
  if (!key) {
    const bytes = await Crypto.getRandomBytesAsync(32);
    key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync(KEY_NAME, key, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  }
  return key;
}

export function db(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const key = await getKey();
      const d = await SQLite.openDatabaseAsync('kaika.db');
      await d.execAsync(`PRAGMA key = "x'${key}'";`);
      await d.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS nights (date TEXT PRIMARY KEY, temp REAL, rhr REAL, hrv REAL, resp REAL, sleep_min REAL, source TEXT);
        CREATE TABLE IF NOT EXISTS logs (date TEXT PRIMARY KEY, bleeding INTEGER NOT NULL DEFAULT 0, pain INTEGER, symptoms TEXT, lh TEXT, note TEXT);
        CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
      `);
      return d;
    })();
  }
  return dbPromise;
}

export async function getKV(k: string): Promise<string | null> {
  const r = await (await db()).getFirstAsync<{ v: string }>('SELECT v FROM kv WHERE k = ?', k);
  return r?.v ?? null;
}

export async function setKV(k: string, v: string): Promise<void> {
  await (await db()).runAsync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', k, v);
}

export async function allNights(): Promise<Night[]> {
  return (await db()).getAllAsync<Night>('SELECT date, temp, rhr, hrv, resp, sleep_min FROM nights ORDER BY date');
}

export async function putNights(rows: (Night & { source: string })[]): Promise<void> {
  const d = await db();
  await d.withTransactionAsync(async () => {
    for (const r of rows) {
      await d.runAsync(
        'INSERT OR REPLACE INTO nights (date, temp, rhr, hrv, resp, sleep_min, source) VALUES (?, ?, ?, ?, ?, ?, ?)',
        r.date, r.temp, r.rhr, r.hrv, r.resp, r.sleep_min, r.source,
      );
    }
  });
}

type LogRow = { date: string; bleeding: number; pain: number | null; symptoms: string | null; lh: string | null; note: string | null };

export async function allLogs(): Promise<Log[]> {
  const rows = await (await db()).getAllAsync<LogRow>('SELECT * FROM logs ORDER BY date');
  return rows.map((r) => ({ ...r, symptoms: r.symptoms ? (JSON.parse(r.symptoms) as string[]) : [] }));
}

export async function putLog(l: Log): Promise<void> {
  await (await db()).runAsync(
    'INSERT OR REPLACE INTO logs (date, bleeding, pain, symptoms, lh, note) VALUES (?, ?, ?, ?, ?, ?)',
    l.date, l.bleeding, l.pain, JSON.stringify(l.symptoms), l.lh, l.note,
  );
}

export async function putLogs(ls: Log[]): Promise<void> {
  const d = await db();
  await d.withTransactionAsync(async () => {
    for (const l of ls) {
      await d.runAsync(
        'INSERT OR REPLACE INTO logs (date, bleeding, pain, symptoms, lh, note) VALUES (?, ?, ?, ?, ?, ?)',
        l.date, l.bleeding, l.pain, JSON.stringify(l.symptoms), l.lh, l.note,
      );
    }
  });
}

/** Everything the app holds, as one JSON object, for the user's own copy. */
export async function exportAll(): Promise<string> {
  return JSON.stringify({ exported: new Date().toISOString(), nights: await allNights(), logs: await allLogs() }, null, 2);
}

export async function deleteEverything(): Promise<void> {
  const d = await db();
  await d.execAsync('DELETE FROM nights; DELETE FROM logs; DELETE FROM kv;');
}
