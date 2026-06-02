import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type IconName = keyof typeof Ionicons.glyphMap;

function icon(focused: boolean, active: IconName, inactive: IconName): IconName {
  return focused ? active : inactive;
}

export default function TabLayout() {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.tabIconDefault,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Hoje',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'today', 'today-outline')} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Hábitos',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'repeat', 'repeat-outline')} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: 'Metas',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'flag', 'flag-outline')} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="diary"
        options={{
          title: 'Diário',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'journal', 'journal-outline')} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={icon(focused, 'person', 'person-outline')} size={24} color={color} />
          ),
        }}
      />
      {/* Esconde a tab "two" herdada do template */}
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}
