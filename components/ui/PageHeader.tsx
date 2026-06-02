import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { AppText } from './AppText';

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={[styles.header, { borderBottomColor: C.border }]}>
      <View style={styles.copy}>
        <AppText variant="2xl" weight="bold">{title}</AppText>
        {subtitle ? <AppText variant="sm" muted>{subtitle}</AppText> : null}
      </View>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
});
