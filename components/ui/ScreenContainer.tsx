import { StyleSheet, View, ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

const TAB_BAR_HEIGHT = 60;

interface Props extends ViewProps {
  /** Adiciona padding extra no bottom para não ficar atrás da tab bar */
  withTabBar?: boolean;
}

export function ScreenContainer({ style, children, withTabBar = true, ...props }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: C.background,
          paddingTop: insets.top,
          paddingBottom: withTabBar ? insets.bottom + TAB_BAR_HEIGHT : insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

/** Valor de paddingBottom para usar em FlatList/ScrollView dentro de ScreenContainer */
export function useListPadding() {
  const insets = useSafeAreaInsets();
  return { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 16, paddingHorizontal: 16 };
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
