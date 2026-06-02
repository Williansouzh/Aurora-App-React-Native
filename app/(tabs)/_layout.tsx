import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type IconName = keyof typeof Ionicons.glyphMap;

function icon(focused: boolean, active: IconName, inactive: IconName): IconName {
  return focused ? active : inactive;
}

export default function TabLayout() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 6,
          paddingTop: 6,
        },
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.tabIconDefault,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'home', 'home-outline')} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="today"
        options={{
          title: 'Hoje',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'checkbox', 'checkbox-outline')} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Hábitos',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'repeat', 'repeat-outline')} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: 'Metas',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'flag', 'flag-outline')} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Mais',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'menu', 'menu-outline')} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="finance" options={{ href: null }} />
      <Tabs.Screen name="diary" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}
