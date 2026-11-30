import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import { Button, StyleSheet, Text, View } from 'react-native';

const dbPromise = SQLite.openDatabaseAsync('phase00.db');

export default function App() {
  const [savedCount, setSavedCount] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      const db = await dbPromise;
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS proof (id INTEGER PRIMARY KEY NOT NULL, value TEXT NOT NULL)'
      );
      const row = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) AS count FROM proof'
      );
      setSavedCount(row?.count ?? 0);
    })();
  }, []);

  async function saveProof() {
    const db = await dbPromise;
    await db.runAsync('INSERT INTO proof (value) VALUES (?)', 'persisted');
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM proof'
    );
    setSavedCount(row?.count ?? 0);
  }

  async function scheduleLocalNotification() {
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Career Intelligence PoC',
        body: 'Local notification test',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
    });
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Phase 00 mobile proof of concept</Text>
      <Text>SQLite rows saved: {savedCount ?? 'loading'}</Text>
      <Button title="Save SQLite row" onPress={() => void saveProof()} />
      <Button title="Schedule local notification (5 sec)" onPress={() => void scheduleLocalNotification()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 16,
    backgroundColor: '#f7f9fc',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#172b4d',
    fontSize: 20,
    fontWeight: '600',
  },
});
