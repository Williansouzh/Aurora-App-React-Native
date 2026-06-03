import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuthStore } from '@/stores/authStore';
import { api, getApiErrorMessage } from '@/lib/api';

export default function ProfileScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const { user, logout, updateUser } = useAuthStore();
  const router = useRouter();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const updateProfileMutation = useMutation({
    mutationFn: () => api.put('/api/auth/profile', { name: name.trim(), email: email.trim() }),
    onSuccess: (res) => {
      updateUser({ name: res.data.data?.name ?? name, email: res.data.data?.email ?? email });
      setShowEditModal(false);
      showToast('Perfil atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      api.put('/api/auth/password', { currentPassword, newPassword, confirmPassword }),
    onSuccess: () => {
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Senha alterada com sucesso', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const handleUpdateProfile = () => {
    if (!name.trim() || !email.trim()) {
      showToast('Preencha todos os campos', 'info');
      return;
    }
    updateProfileMutation.mutate();
  };

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Preencha todos os campos', 'info');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('As senhas não coincidem', 'info');
      return;
    }
    if (newPassword.length < 6) {
      showToast('A nova senha deve ter pelo menos 6 caracteres', 'info');
      return;
    }
    changePasswordMutation.mutate();
  };

  const handleLogout = () => {
    Alert.alert('Sair', 'Deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: logout },
    ]);
  };

  const initials = user?.name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: C.border }]}>
          <Text style={[styles.headerTitle, { color: C.text }]}>Perfil</Text>
        </View>

        {/* Avatar + Info */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: C.primary }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={[styles.userName, { color: C.text }]}>{user?.name}</Text>
          <Text style={[styles.userEmail, { color: C.textSecondary }]}>{user?.email}</Text>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>CONTA</Text>
          <Card style={styles.menuCard}>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: C.border }]}
              onPress={() => router.push('/admin')}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={C.warning} />
              <Text style={[styles.menuLabel, { color: C.text }]}>Painel Admin</Text>
              <Ionicons name="chevron-forward" size={18} color={C.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: C.border }]}
              onPress={() => {
                setName(user?.name ?? '');
                setEmail(user?.email ?? '');
                setShowEditModal(true);
              }}
            >
              <Ionicons name="person-outline" size={20} color={C.primary} />
              <Text style={[styles.menuLabel, { color: C.text }]}>Editar perfil</Text>
              <Ionicons name="chevron-forward" size={18} color={C.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => setShowPasswordModal(true)}
            >
              <Ionicons name="lock-closed-outline" size={20} color={C.primary} />
              <Text style={[styles.menuLabel, { color: C.text }]}>Alterar senha</Text>
              <Ionicons name="chevron-forward" size={18} color={C.textSecondary} />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <Button title="Sair da conta" variant="outline" onPress={handleLogout} fullWidth />
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={() => setShowEditModal(false)} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Editar perfil</Text>
          <Input label="Nome" value={name} onChangeText={setName} autoFocus />
          <Input
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button
            title="Salvar"
            onPress={handleUpdateProfile}
            loading={updateProfileMutation.isPending}
            fullWidth
          />
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showPasswordModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={() => setShowPasswordModal(false)} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Alterar senha</Text>
          <Input
            label="Senha atual"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            autoFocus
          />
          <Input
            label="Nova senha"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
          />
          <Input
            label="Confirmar nova senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
          <Button
            title="Alterar senha"
            onPress={handleChangePassword}
            loading={changePasswordMutation.isPending}
            fullWidth
          />
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontWeight: '700' },
  avatarSection: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#fff' },
  userName: { fontSize: 20, fontWeight: '700' },
  userEmail: { fontSize: 15 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  menuCard: { padding: 0, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  menuLabel: { flex: 1, fontSize: 16 },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: {
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetTitle: { fontSize: 20, fontWeight: '700' },
});
