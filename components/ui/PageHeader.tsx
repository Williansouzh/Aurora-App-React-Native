import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.copy}>
        <AppText variant="2xl" serif>{title}</AppText>
        {subtitle ? <AppText variant="sm" muted>{subtitle}</AppText> : null}
      </View>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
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
