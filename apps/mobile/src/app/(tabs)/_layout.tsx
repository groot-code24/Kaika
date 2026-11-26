import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../data/store';
import { CalendarIcon, PlusIcon, ProfileIcon, TodayIcon, TrendsIcon } from '../../ui/icons';
import { colors, fonts } from '../../ui/theme';

export default function TabsLayout() {
  const { onboarded } = useApp();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.plum,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
          tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 12 },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: ({ color }) => <TodayIcon color={color} /> }} />
        <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarIcon: ({ color }) => <CalendarIcon color={color} /> }} />
        <Tabs.Screen name="trends" options={{ title: 'Trends', tabBarIcon: ({ color }) => <TrendsIcon color={color} /> }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <ProfileIcon color={color} /> }} />
      </Tabs>
      <Pressable accessibilityRole="button" accessibilityLabel="Log today" style={st.fab} onPress={() => router.push('/log')}>
        <PlusIcon color="#fff" size={20} />
        <Text style={st.fabText}>Log</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  fab: {
    position: 'absolute', right: 18, bottom: 96, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.rose, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  fabText: { color: '#fff', fontFamily: fonts.sansBold, fontSize: 15 },
});
