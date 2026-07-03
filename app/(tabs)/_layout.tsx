import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { typography } from '@/theme/typography';

// Estado ativo do design Quiet: ponto preenchido em indigo, inativo em cinza
function TabDot({ focused, active, inactive }: { focused: boolean; active: string; inactive: string }) {
  return <View style={[styles.dot, { backgroundColor: focused ? active : inactive }]} />;
}

const styles = StyleSheet.create({
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
});

export default function TabLayout() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const insets = useSafeAreaInsets();
  const inactiveDot = scheme === 'dark' ? '#3A3940' : '#CFCCC4';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 8,
          paddingTop: 2,
        },
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontSize: 10.5, fontFamily: typography.fontFamily.semi },
        tabBarIcon: ({ focused }) => (
          <TabDot focused={focused} active={C.primary} inactive={inactiveDot} />
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="today" options={{ title: 'Hoje' }} />
      <Tabs.Screen name="habits" options={{ title: 'Rituais' }} />
      <Tabs.Screen name="goals" options={{ title: 'Jornada' }} />
      <Tabs.Screen name="more" options={{ title: 'Mais' }} />
      <Tabs.Screen name="finance" options={{ href: null }} />
      <Tabs.Screen name="diary" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}
