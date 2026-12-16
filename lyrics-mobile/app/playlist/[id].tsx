import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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
import type { Playlist } from '@/types';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

export default function PlaylistScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = Array.isArray(id) ? id[0] : id;
  const validId = Boolean(playlistId && /^\d+$/.test(playlistId));

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [removingSongId, setRemovingSongId] = useState<number | null>(null);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadPlaylist = useCallback(async (refresh = false) => {
    if (!validId || !playlistId) {
      setError('This playlist link does not contain a valid playlist ID.');
      setPlaylist(null);
      setIsLoading(false);
      return;
    }

    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const response = await apiRequest<Playlist>(API_ENDPOINTS.playlist(playlistId));
      setPlaylist(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load this playlist.'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [playlistId, validId]);

  useEffect(() => {
    void loadPlaylist();
  }, [loadPlaylist, retryVersion]);

  const removeSong = async (songId: number) => {
    if (!playlist || removingSongId !== null) {
      return;
    }

    const previousPlaylist = playlist;
    setRemovingSongId(songId);
    setPlaylist({
      ...playlist,
      songs: playlist.songs?.filter((song) => song.id !== songId),
      songs_count: Math.max(0, (playlist.songs_count ?? playlist.songs?.length ?? 0) - 1),
    });

    try {
      await apiRequest<null>(API_ENDPOINTS.playlistSong(playlist.id, songId), {
        method: 'DELETE',
      });
    } catch (requestError) {
      setPlaylist(previousPlaylist);
      Alert.alert('Could not remove song', getErrorMessage(requestError, 'Please try again.'));
    } finally {
      setRemovingSongId(null);
    }
  };

  const confirmRemoveSong = (songId: number, songTitle: string) => {
    Alert.alert(
      'Remove song?',
      `Remove “${songTitle}” from this playlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => void removeSong(songId),
        },
      ],
    );
  };

  const renamePlaylist = async (values: { name: string; description: string }) => {
    if (!playlist) {
      return;
    }

    const response = await apiRequest<Playlist>(API_ENDPOINTS.playlist(playlist.id), {
      method: 'PUT',
      body: { name: values.name, description: values.description || null },
    });
    setPlaylist((current) => current ? { ...response.data, songs: current.songs } : response.data);
    setShowRenameModal(false);
  };

  const confirmDeletePlaylist = () => {
    if (!playlist) {
      return;
    }

    Alert.alert(
      'Delete playlist?',
      `“${playlist.name}” and its song list will be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deletePlaylist(),
        },
      ],
    );
  };

  const deletePlaylist = async () => {
    if (!playlist || isDeleting) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiRequest<null>(API_ENDPOINTS.playlist(playlist.id), { method: 'DELETE' });
      router.replace('/(tabs)/library');
    } catch (requestError) {
      Alert.alert('Could not delete playlist', getErrorMessage(requestError, 'Please try again.'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingView message="Loading playlist…" />
      </SafeAreaView>
    );
  }

  if (error || !playlist) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <ErrorView
            message={error ?? 'This playlist could not be loaded.'}
            onRetry={() => setRetryVersion((version) => version + 1)}
          />
          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to library"
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rename playlist"
            onPress={() => setShowRenameModal(true)}
            style={styles.headerButton}
          >
            <Ionicons name="pencil-outline" size={20} color={colors.primaryBright} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete playlist"
            disabled={isDeleting}
            onPress={confirmDeletePlaylist}
            style={styles.headerButton}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.eyebrow}>PLAYLIST</Text>
        <Text style={styles.title}>{playlist.name}</Text>
        {playlist.description ? (
          <Text style={styles.description}>{playlist.description}</Text>
        ) : null}
        <Text style={styles.songCount}>
          {playlist.songs_count ?? playlist.songs?.length ?? 0}{' '}
          {(playlist.songs_count ?? playlist.songs?.length ?? 0) === 1 ? 'song' : 'songs'}
        </Text>
      </View>

      <View style={styles.listContainer}>
        <FlatList
          data={playlist.songs ?? []}
          keyExtractor={(song) => String(song.id)}
          renderItem={({ item }) => (
            <SongCard
              song={item}
              onRemove={() => confirmRemoveSong(item.id, item.track_name)}
              removeLabel={`Remove ${item.track_name} from playlist`}
              isRemoving={removingSongId === item.id}
              actionDisabled={removingSongId !== null}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadPlaylist(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={playlist.songs?.length ? styles.list : styles.emptyList}
          ListEmptyComponent={
            <EmptyState
              title="This playlist is empty"
              description="Add songs from their detail screen."
            />
          }
        />
      </View>

      <PlaylistFormModal
        visible={showRenameModal}
        title="Rename playlist"
        submitLabel="Save"
        initialName={playlist.name}
        initialDescription={playlist.description}
        onClose={() => setShowRenameModal(false)}
        onSubmit={renamePlaylist}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorScreen: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  backLink: {
    alignSelf: 'center',
    marginTop: spacing.md,
    padding: spacing.sm,
  },
  backText: {
    color: colors.primaryBright,
    fontSize: fontSizes.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  titleBlock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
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
  description: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  songCount: {
    marginTop: spacing.sm,
    color: colors.primaryBright,
    fontSize: fontSizes.xs,
    fontWeight: '600',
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
});
