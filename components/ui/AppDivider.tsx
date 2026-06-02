import { View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export function AppDivider() {
  const scheme = useColorScheme();
  return <View style={{ height: 1, backgroundColor: Colors[scheme].border }} />;
}
