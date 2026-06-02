import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { AppText } from './AppText';
import { Button } from './Button';

interface Props {
  visible: boolean;
  title: string;
  description?: string;
  danger?: boolean;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  visible,
  title,
  description,
  danger,
  confirmLabel = 'Confirmar',
  onCancel,
  onConfirm,
}: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.overlay} onPress={onCancel} />
      <View style={[styles.dialog, { backgroundColor: C.card, borderColor: C.border }]}>
        <AppText variant="xl" weight="bold">{title}</AppText>
        {description ? <AppText muted>{description}</AppText> : null}
        <View style={styles.actions}>
          <Button title="Cancelar" variant="outline" onPress={onCancel} />
          <Button title={confirmLabel} variant={danger ? 'destructive' : 'primary'} onPress={onConfirm} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: '#00000066',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  dialog: {
    borderRadius: 10,
    borderWidth: 1,
    gap: 16,
    left: 24,
    padding: 20,
    position: 'absolute',
    right: 24,
    top: '35%',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
});
