import { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import { areaColors } from '@/theme/colors';
import type { EvolutionAlbum, EvolutionPhoto } from '@/types';

async function fetchAlbums(): Promise<EvolutionAlbum[]> {
  const res = await api.get('/api/evolution/albums');
  return asArray<EvolutionAlbum>(res.data.data, ['albums']);
}

async function fetchPhotos(albumId: string): Promise<EvolutionPhoto[]> {
  const res = await api.get(`/api/evolution/albums/${albumId}/photos`);
  return asArray<EvolutionPhoto>(res.data.data, ['photos']);
}

export default function EvolutionScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [albumSheet, setAlbumSheet] = useState(false);
  const [openAlbum, setOpenAlbum] = useState<EvolutionAlbum | null>(null);

  const { data: albums = [], isLoading } = useQuery({ queryKey: ['evolution-albums'], queryFn: fetchAlbums });

  const createAlbum = useMutation({
    mutationFn: (body: { title: string; area?: string; description?: string }) =>
      api.post('/api/evolution/albums', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evolution-albums'] });
      setAlbumSheet(false);
      showToast('Álbum criado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Evolução</Text>
        <TouchableOpacity onPress={() => setAlbumSheet(true)} style={styles.iconBtn}>
          <Ionicons name="add-circle" size={26} color={C.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={albums}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[styles.list, !albums.length && styles.grow]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="images-outline"
            title="Nenhum álbum"
            subtitle="Crie álbuns de antes/depois para visualizar sua evolução física, projetos e conquistas."
          />
        }
        renderItem={({ item }) => {
          const color = item.area ? areaColors[item.area] : C.primary;
          return (
            <TouchableOpacity style={styles.albumWrap} onPress={() => setOpenAlbum(item)}>
              <Card style={styles.album}>
                {item.coverImage ? (
                  <Image source={{ uri: item.coverImage }} style={styles.cover} />
                ) : (
                  <View style={[styles.coverPlaceholder, { backgroundColor: `${color}18` }]}>
                    <Ionicons name="image-outline" size={28} color={color} />
                  </View>
                )}
                <Text style={[styles.albumTitle, { color: C.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.albumMeta, { color: C.textSecondary }]}>
                  {item.photoCount ?? 0} {(item.photoCount ?? 0) === 1 ? 'foto' : 'fotos'}
                </Text>
              </Card>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      />

      <AlbumSheet
        visible={albumSheet}
        loading={createAlbum.isPending}
        onClose={() => setAlbumSheet(false)}
        onSubmit={(v) => createAlbum.mutate(v)}
      />

      <AlbumViewer album={openAlbum} onClose={() => setOpenAlbum(null)} />
    </ScreenContainer>
  );
}

function AlbumViewer({ album, onClose }: { album: EvolutionAlbum | null; onClose: () => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');

  const { data: photos = [], isLoading } = useQuery({
    queryKey: ['evolution-photos', album?.id],
    queryFn: () => fetchPhotos(album!.id),
    enabled: !!album,
  });

  const addPhoto = useMutation({
    mutationFn: (body: { imageUrl: string; caption?: string }) =>
      api.post(`/api/evolution/albums/${album!.id}/photos`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evolution-photos', album?.id] });
      qc.invalidateQueries({ queryKey: ['evolution-albums'] });
      setAdding(false);
      setImageUrl('');
      setCaption('');
      showToast('Foto adicionada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  return (
    <Modal visible={!!album} animationType="slide" onRequestClose={onClose}>
      <ScreenContainer withTabBar={false}>
        <View style={[styles.header, { borderBottomColor: C.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>
            {album?.title}
          </Text>
          <TouchableOpacity onPress={() => setAdding(true)} style={styles.iconBtn}>
            <Ionicons name="add-circle" size={26} color={C.primary} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <LoadingScreen />
        ) : (
          <FlatList
            data={photos}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, !photos.length && styles.grow]}
            ListEmptyComponent={
              <EmptyState icon="image-outline" title="Álbum vazio" subtitle="Adicione a primeira foto deste álbum." />
            }
            renderItem={({ item }) => (
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                <Image source={{ uri: item.imageUrl }} style={styles.photo} resizeMode="cover" />
                {item.caption || item.date ? (
                  <View style={styles.photoCaption}>
                    {item.caption ? <Text style={[styles.captionText, { color: C.text }]}>{item.caption}</Text> : null}
                    {item.date ? (
                      <Text style={[styles.captionDate, { color: C.textSecondary }]}>
                        {new Date(item.date).toLocaleDateString('pt-BR')}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </Card>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          />
        )}

        <Modal visible={adding} animationType="slide" transparent>
          <Pressable style={styles.overlay} onPress={() => setAdding(false)} />
          <ScrollView
            style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.handle, { backgroundColor: C.border }]} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>Adicionar foto</Text>
            <Input label="URL da imagem *" placeholder="https://..." value={imageUrl} onChangeText={setImageUrl} autoCapitalize="none" autoFocus />
            {imageUrl.trim() ? <Image source={{ uri: imageUrl.trim() }} style={styles.previewImg} resizeMode="cover" /> : null}
            <Input label="Legenda" placeholder="Ex: Semana 1" value={caption} onChangeText={setCaption} />
            <Button
              title="Adicionar"
              loading={addPhoto.isPending}
              fullWidth
              onPress={() => {
                if (!imageUrl.trim()) return showToast('Informe a URL da imagem', 'info');
                addPhoto.mutate({ imageUrl: imageUrl.trim(), caption: caption.trim() || undefined });
              }}
            />
          </ScrollView>
        </Modal>
      </ScreenContainer>
    </Modal>
  );
}

function AlbumSheet({
  visible,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (v: { title: string; area?: string; description?: string }) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<string | undefined>(undefined);
  const areas = Object.keys(areaColors);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setDescription('');
      setArea(undefined);
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <ScrollView
        style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.sheetTitle, { color: C.text }]}>Novo álbum</Text>
        <Input label="Título *" placeholder="Ex: Evolução física" value={title} onChangeText={setTitle} autoFocus />
        <Input label="Descrição" placeholder="Opcional" value={description} onChangeText={setDescription} />
        <Text style={[styles.areaLabel, { color: C.textSecondary }]}>Área</Text>
        <View style={styles.wrapRow}>
          {areas.map((a) => (
            <TouchableOpacity
              key={a}
              onPress={() => setArea(area === a ? undefined : a)}
              style={[styles.areaChip, { borderColor: areaColors[a], backgroundColor: area === a ? areaColors[a] : 'transparent' }]}
            >
              <Text style={[styles.areaChipText, { color: area === a ? '#fff' : areaColors[a] }]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button
          title="Criar álbum"
          loading={loading}
          fullWidth
          onPress={() => {
            if (!title.trim()) return showToast('Informe o título', 'info');
            onSubmit({ title: title.trim(), description: description.trim() || undefined, area });
          }}
        />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  title: { flex: 1, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  list: { padding: 16 },
  grow: { flexGrow: 1 },
  row: { gap: 12 },
  albumWrap: { flex: 1 },
  album: { gap: 8, padding: 10 },
  cover: { borderRadius: 8, height: 110, width: '100%' },
  coverPlaceholder: { alignItems: 'center', borderRadius: 8, height: 110, justifyContent: 'center', width: '100%' },
  albumTitle: { fontSize: 14, fontWeight: '800' },
  albumMeta: { fontSize: 12 },
  photo: { height: 240, width: '100%' },
  photoCaption: { gap: 2, padding: 12 },
  captionText: { fontSize: 14, fontWeight: '700' },
  captionDate: { fontSize: 12 },
  previewImg: { borderRadius: 8, height: 160, width: '100%' },
  overlay: { backgroundColor: '#00000066', flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '88%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  areaLabel: { fontSize: 14, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  areaChip: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 8 },
  areaChipText: { fontSize: 12, fontWeight: '800' },
});
