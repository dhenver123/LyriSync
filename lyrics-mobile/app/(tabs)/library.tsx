import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiRequest, ApiError } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView } from '@/components/ErrorView';
import { LoadingView } from '@/components/LoadingView';
import { PlaylistFormModal } from '@/components/PlaylistFormModal';
import { SongCard } from '@/components/SongCard';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { Favorite, Playlist } from '@/types';

type LibrarySection = 'favorites' | 'playlists';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

export default function LibraryScreen() {
  const router = useRouter();
  const { section: requestedSection } = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<LibrarySection>('favorites');
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removingSongId, setRemovingSongId] = useState<number | null>(null);
  const [deletingPlaylistId, setDeletingPlaylistId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const requestSequence = useRef(0);

  useEffect(() => {
    const sectionParam = Array.isArray(requestedSection) ? requestedSection[0] : requestedSection;
    if (sectionParam === 'favorites' || sectionParam === 'playlists') {
      setSection(sectionParam);
    }
  }, [requestedSection]);

  const loadLibrary = useCallback(async (refresh = false) => {
    const requestId = ++requestSequence.current;
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      if (section === 'favorites') {
        const response = await apiRequest<{ favorites: Favorite[]; pagination: unknown }>(
          API_ENDPOINTS.favorites,
        );
        if (requestId === requestSequence.current) {
          setFavorites(response.data.favorites);
        }
      } else {
        const response = await apiRequest<Playlist[]>(API_ENDPOINTS.playlists);
        if (requestId === requestSequence.current) {
          setPlaylists(response.data);
        }
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) {
        setError(getErrorMessage(requestError, 'Unable to load your library.'));
      }
    } finally {
      if (requestId === requestSequence.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [section]);

  useFocusEffect(
    useCallback(() => {
      void loadLibrary();
    }, [loadLibrary]),
  );

  const confirmRemoveFavorite = (favorite: Favorite) => {
    Alert.alert(
      'Remove favorite?',
      `Remove “${favorite.song.track_name}” from your favorites?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => void removeFavorite(favorite),
        },
      ],
    );
  };

  const removeFavorite = async (favorite: Favorite) => {
    if (removingSongId !== null) {
      return;
    }

    const previousFavorites = favorites;
    setRemovingSongId(favorite.song.id);
    setFavorites((current) => current.filter((item) => item.song.id !== favorite.song.id));

    try {
      await apiRequest<null>(API_ENDPOINTS.favorite(favorite.song.id), { method: 'DELETE' });
    } catch (requestError) {
      setFavorites(previousFavorites);
      Alert.alert('Could not remove favorite', getErrorMessage(requestError, 'Please try again.'));
    } finally {
      setRemovingSongId(null);
    }
  };

  const confirmDeletePlaylist = (playlist: Playlist) => {
    Alert.alert(
      'Delete playlist?',
      `“${playlist.name}” and its song list will be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deletePlaylist(playlist),
        },
      ],
    );
  };

  const deletePlaylist = async (playlist: Playlist) => {
    if (deletingPlaylistId !== null) {
      return;
    }

    setDeletingPlaylistId(playlist.id);
    try {
      await apiRequest<null>(API_ENDPOINTS.playlist(playlist.id), { method: 'DELETE' });
      setPlaylists((current) => current.filter((item) => item.id !== playlist.id));
    } catch (requestError) {
      Alert.alert('Could not delete playlist', getErrorMessage(requestError, 'Please try again.'));
    } finally {
      setDeletingPlaylistId(null);
    }
  };

  const showPlaylistMenu = (playlist: Playlist) => {
    Alert.alert(playlist.name, 'Choose a playlist action.', [
      {
        text: 'Rename',
        onPress: () => setEditingPlaylist(playlist),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => confirmDeletePlaylist(playlist),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const createPlaylist = async (values: { name: string; description: string }) => {
    const response = await apiRequest<Playlist>(API_ENDPOINTS.playlists, {
      method: 'POST',
      body: { name: values.name, description: values.description || null },
    });
    setPlaylists((current) => [response.data, ...current]);
    setShowCreateModal(false);
    Alert.alert('Playlist created', `“${response.data.name}” is ready.`);
  };

  const renamePlaylist = async (values: { name: string; description: string }) => {
    if (!editingPlaylist) {
      return;
    }

    const response = await apiRequest<Playlist>(API_ENDPOINTS.playlist(editingPlaylist.id), {
      method: 'PUT',
      body: { name: values.name, description: values.description || null },
    });
    setPlaylists((current) =>
      current.map((playlist) => playlist.id === response.data.id ? response.data : playlist),
    );
    setEditingPlaylist(null);
  };

  const renderFavorites = () => {
    if (isLoading) {
      return <LoadingView message="Loading favorites…" />;
    }
    if (error && favorites.length === 0) {
      return <ErrorView message={error} onRetry={() => void loadLibrary()} />;
    }

    return (
      <>
        {error ? <ErrorView compact message={error} onRetry={() => void loadLibrary()} /> : null}
        <FlatList
          data={favorites}
          keyExtractor={(favorite) => String(favorite.id)}
          renderItem={({ item }) => (
            <SongCard
              song={item.song}
              onRemove={() => confirmRemoveFavorite(item)}
              removeLabel={`Remove ${item.song.track_name} from favorites`}
              isRemoving={removingSongId === item.song.id}
              actionDisabled={removingSongId !== null}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadLibrary(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={favorites.length ? styles.list : styles.emptyList}
          ListEmptyComponent={
            <EmptyState
              title="No favorites yet"
              description="Tap the heart on a song to save it here."
            />
          }
        />
      </>
    );
  };

  const renderPlaylists = () => {
    if (isLoading) {
      return <LoadingView message="Loading playlists…" />;
    }
    if (error && playlists.length === 0) {
      return <ErrorView message={error} onRetry={() => void loadLibrary()} />;
    }

    return (
      <>
        {error ? <ErrorView compact message={error} onRetry={() => void loadLibrary()} /> : null}
        <FlatList
          data={playlists}
          keyExtractor={(playlist) => String(playlist.id)}
          renderItem={({ item }) => (
            <PlaylistRow
              playlist={item}
              onOpen={() =>
                router.push({
                  pathname: '/playlist/[id]',
                  params: { id: String(item.id) },
                })
              }
              onMenu={() => showPlaylistMenu(item)}
              isDeleting={deletingPlaylistId === item.id}
              actionDisabled={deletingPlaylistId !== null}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadLibrary(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={playlists.length ? styles.list : styles.emptyList}
          ListEmptyComponent={
            <EmptyState
              title="No playlists yet"
              description="Create a playlist to keep songs together."
            />
          }
        />
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR MUSIC</Text>
          <Text style={styles.title}>Library</Text>
        </View>
        {section === 'playlists' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowCreateModal(true)}
            style={({ pressed }) => [styles.newPlaylistButton, pressed && styles.pressed]}
          >
            <Ionicons name="add" size={20} color={colors.background} />
            <Text style={styles.newPlaylistText}>New Playlist</Text>
          </Pressable>
        ) : null}
      </View>

      <View accessibilityRole="tablist" style={styles.segmentedControl}>
        <SegmentButton
          label="Favorites"
          icon="heart"
          selected={section === 'favorites'}
          onPress={() => setSection('favorites')}
        />
        <SegmentButton
          label="Playlists"
          icon="albums"
          selected={section === 'playlists'}
          onPress={() => setSection('playlists')}
        />
      </View>

      <View style={styles.listContainer}>
        {section === 'favorites' ? renderFavorites() : renderPlaylists()}
      </View>

      <PlaylistFormModal
        visible={showCreateModal}
        title="New playlist"
        submitLabel="Create"
        onClose={() => setShowCreateModal(false)}
        onSubmit={createPlaylist}
      />
      <PlaylistFormModal
        visible={editingPlaylist !== null}
        title="Rename playlist"
        submitLabel="Save"
        initialName={editingPlaylist?.name}
        initialDescription={editingPlaylist?.description}
        onClose={() => setEditingPlaylist(null)}
        onSubmit={renamePlaylist}
      />
    </SafeAreaView>
  );
}

function SegmentButton({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: 'heart' | 'albums';
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.segment, selected && styles.segmentSelected]}
    >
      <Ionicons name={selected ? icon : `${icon}-outline`} size={17} color={selected ? colors.primaryBright : colors.muted} />
      <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function PlaylistRow({
  playlist,
  onOpen,
  onMenu,
  isDeleting,
  actionDisabled,
}: {
  playlist: Playlist;
  onOpen: () => void;
  onMenu: () => void;
  isDeleting: boolean;
  actionDisabled: boolean;
}) {
  return (
    <View style={styles.playlistRow}>
      <Pressable
        accessibilityRole="button"
        disabled={actionDisabled}
        onPress={onOpen}
        onLongPress={onMenu}
        style={({ pressed }) => [styles.playlistMain, pressed && styles.pressed]}
      >
        <View style={styles.playlistIcon}>
          <Ionicons name="albums-outline" size={22} color={colors.primaryBright} />
        </View>
        <View style={styles.playlistInfo}>
          <Text numberOfLines={1} style={styles.playlistName}>{playlist.name}</Text>
          <Text style={styles.playlistCount}>
            {playlist.songs_count ?? 0} {(playlist.songs_count ?? 0) === 1 ? 'song' : 'songs'}
          </Text>
          {playlist.description ? (
            <Text numberOfLines={1} style={styles.playlistDescription}>{playlist.description}</Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={19} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Actions for ${playlist.name}`}
        disabled={actionDisabled}
        onPress={onMenu}
        style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color={colors.danger} />
        ) : (
          <Ionicons name="ellipsis-vertical" size={19} color={colors.muted} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    marginTop: spacing.xs,
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '800',
  },
  newPlaylistButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  newPlaylistText: {
    color: colors.background,
    fontSize: fontSizes.xs,
    fontWeight: '800',
  },
  segmentedControl: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.xs,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: 11,
  },
  segmentSelected: {
    backgroundColor: colors.surfaceRaised,
  },
  segmentText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  segmentTextSelected: {
    color: colors.primaryBright,
    fontWeight: '700',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  list: {
    paddingBottom: spacing.lg,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  playlistMain: {
    flex: 1,
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  playlistIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.surfaceRaised,
  },
  playlistInfo: {
    flex: 1,
    minWidth: 0,
  },
  playlistName: {
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  playlistCount: {
    marginTop: 3,
    color: colors.primaryBright,
    fontSize: fontSizes.xs,
  },
  playlistDescription: {
    marginTop: 3,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  menuButton: {
    width: 44,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  pressed: {
    opacity: 0.72,
  },
});
