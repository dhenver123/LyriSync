import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiRequest, ApiError } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView } from '@/components/ErrorView';
import { LoadingView } from '@/components/LoadingView';
import { LyricsViewer } from '@/components/LyricsViewer';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { Playlist, Song } from '@/types';

function formatDuration(duration: number | null) {
  if (duration === null || !Number.isFinite(duration) || duration < 0) {
    return null;
  }
  return `${Math.floor(duration / 60)}:${Math.floor(duration % 60).toString().padStart(2, '0')}`;
}

export default function SongScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lrclibId = Array.isArray(id) ? id[0] : id;
  const validId = Boolean(lrclibId && /^\d+$/.test(lrclibId));

  const [song, setSong] = useState<Song | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isUpdatingFavorite, setIsUpdatingFavorite] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoadingPlaylists, setIsLoadingPlaylists] = useState(false);
  const [isRefreshingPlaylists, setIsRefreshingPlaylists] = useState(false);
  const [activePlaylistId, setActivePlaylistId] = useState<number | null>(null);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [playlistLoadFailed, setPlaylistLoadFailed] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isRecordingHistory, setIsRecordingHistory] = useState(false);

  const loadSong = useCallback(async () => {
    if (!validId || !lrclibId) {
      setLoadError('This song link does not contain a valid LRCLIB ID.');
      setSong(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest<Song>(API_ENDPOINTS.song(lrclibId));
      setSong(response.data);
      setIsFavorite(response.data.is_favorite ?? false);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'Unable to load this song.');
    } finally {
      setIsLoading(false);
    }
  }, [lrclibId, validId]);

  useEffect(() => {
    void loadSong();
  }, [loadSong, retryVersion]);

  useEffect(() => {
    if (!validId || !lrclibId) {
      return;
    }

    let active = true;
    setHistoryError(null);
    setIsRecordingHistory(true);

    apiRequest(API_ENDPOINTS.history, {
      method: 'POST',
      body: { lrclib_id: Number(lrclibId), action: 'viewed' },
    }).catch((error: unknown) => {
      if (active) {
        setHistoryError(error instanceof ApiError ? error.message : 'Could not record this view in your history.');
      }
    }).finally(() => {
      if (active) {
        setIsRecordingHistory(false);
      }
    });

    return () => {
      active = false;
    };
  }, [lrclibId, validId]);

  const toggleFavorite = async () => {
    if (!song || isUpdatingFavorite) {
      return;
    }

    setIsUpdatingFavorite(true);
    setActionError(null);
    try {
      if (isFavorite) {
        await apiRequest<null>(API_ENDPOINTS.favorite(song.id), { method: 'DELETE' });
        setIsFavorite(false);
      } else {
        await apiRequest(API_ENDPOINTS.favorites, {
          method: 'POST',
          body: { song_id: song.id },
        });
        setIsFavorite(true);
      }
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'Unable to update your favorites.');
    } finally {
      setIsUpdatingFavorite(false);
    }
  };

  const openPlaylistPicker = async () => {
    setShowPlaylistModal(true);
    setIsLoadingPlaylists(true);
    setPlaylistError(null);
    setPlaylistLoadFailed(false);
    try {
      const response = await apiRequest<Playlist[]>(API_ENDPOINTS.playlists);
      setPlaylists(response.data);
    } catch (error) {
      setPlaylistError(error instanceof ApiError ? error.message : 'Unable to load your playlists.');
      setPlaylistLoadFailed(true);
    } finally {
      setIsLoadingPlaylists(false);
    }
  };

  const refreshPlaylists = async () => {
    setIsRefreshingPlaylists(true);
    setPlaylistError(null);
    setPlaylistLoadFailed(false);
    try {
      const response = await apiRequest<Playlist[]>(API_ENDPOINTS.playlists);
      setPlaylists(response.data);
    } catch (error) {
      setPlaylistError(error instanceof ApiError ? error.message : 'Unable to load your playlists.');
      setPlaylistLoadFailed(true);
    } finally {
      setIsRefreshingPlaylists(false);
    }
  };

  const addToPlaylist = async (playlist: Playlist) => {
    if (!song) {
      return;
    }

    setActivePlaylistId(playlist.id);
    setPlaylistError(null);
    setPlaylistLoadFailed(false);
    try {
      const response = await apiRequest<Playlist>(API_ENDPOINTS.playlistSongs(playlist.id), {
        method: 'POST',
        body: { lrclib_id: song.lrclib_id },
      });
      setShowPlaylistModal(false);
      Alert.alert('Added to playlist', response.message);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Unable to add this song to the playlist.';
      setPlaylistError(message);
      if (error instanceof ApiError && error.status === 422) {
        Alert.alert('Already in playlist', message);
      }
    } finally {
      setActivePlaylistId(null);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingView message="Loading song…" />
      </SafeAreaView>
    );
  }

  if (loadError || !song) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <ErrorView
            message={loadError ?? 'This song could not be loaded.'}
            onRetry={() => setRetryVersion((version) => version + 1)}
          />
          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backLinkText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const karaokeDisabled = song.instrumental || !song.synced_lines?.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.topBarTitle}>SONG DETAILS</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            disabled={isUpdatingFavorite}
            onPress={toggleFavorite}
            style={styles.iconButton}
          >
            {isUpdatingFavorite ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={23}
                color={isFavorite ? colors.accent : colors.text}
              />
            )}
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.artwork}>
            <Ionicons name="musical-notes" size={42} color={colors.primaryBright} />
          </View>
          <Text style={styles.title}>{song.track_name}</Text>
          <Text style={styles.artist}>{song.artist_name}</Text>
          {song.album_name ? <Text style={styles.album}>{song.album_name}</Text> : null}
          {formatDuration(song.duration) ? (
            <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
          ) : null}
          <View style={styles.badges}>
            {song.synced_lines?.length ? <Badge label="Synced" tone="primary" /> : null}
            {song.plain_lyrics ? <Badge label="Plain" /> : null}
            {song.instrumental ? <Badge label="Instrumental" tone="accent" /> : null}
          </View>
        </View>

        {actionError ? <ErrorView compact message={actionError} /> : null}
        {isRecordingHistory ? (
          <View style={styles.historyStatus}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.notice}>Recording this view…</Text>
          </View>
        ) : null}
        {historyError ? <Text style={styles.notice}>{historyError}</Text> : null}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={openPlaylistPicker}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.primaryBright} />
            <Text style={styles.secondaryButtonText}>Add to playlist</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={karaokeDisabled}
            onPress={() =>
              router.push({
                pathname: '/karaoke/[id]',
                params: { id: String(song.lrclib_id) },
              })
            }
            style={({ pressed }) => [
              styles.karaokeButton,
              karaokeDisabled && styles.disabledButton,
              pressed && !karaokeDisabled && styles.pressed,
            ]}
          >
            <Ionicons
              name="mic-outline"
              size={20}
              color={karaokeDisabled ? colors.muted : colors.background}
            />
            <Text style={[styles.karaokeButtonText, karaokeDisabled && styles.disabledButtonText]}>
              Start Karaoke
            </Text>
          </Pressable>
        </View>
        {karaokeDisabled ? (
          <Text style={styles.disabledHint}>
            Karaoke requires synced lyrics and is unavailable for instrumental tracks.
          </Text>
        ) : null}

        <View style={styles.lyricsHeader}>
          <Text style={styles.sectionTitle}>Lyrics preview</Text>
        </View>
        <LyricsViewer
          syncedLines={song.synced_lines}
          plainLyrics={song.plain_lyrics}
          instrumental={song.instrumental}
        />
      </ScrollView>

      <Modal
        visible={showPlaylistModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPlaylistModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add to playlist</Text>
                <Text style={styles.modalSubtitle}>{song.track_name}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close playlists"
                onPress={() => setShowPlaylistModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>

            {isLoadingPlaylists ? (
              <LoadingView compact message="Loading playlists…" />
            ) : playlistError ? (
              <ErrorView
                compact
                message={playlistError}
                onRetry={playlistLoadFailed ? openPlaylistPicker : undefined}
              />
            ) : playlists.length === 0 ? (
              <EmptyState title="No playlists yet" description="Create a playlist in your library first." />
            ) : (
              <FlatList
                data={playlists}
                keyExtractor={(playlist) => String(playlist.id)}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshingPlaylists}
                    onRefresh={() => void refreshPlaylists()}
                    tintColor={colors.primary}
                    colors={[colors.primary]}
                  />
                }
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    disabled={activePlaylistId !== null}
                    onPress={() => addToPlaylist(item)}
                    style={({ pressed }) => [styles.playlistRow, pressed && styles.pressed]}
                  >
                    <View style={styles.playlistIcon}>
                      <Ionicons name="albums-outline" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.playlistDetails}>
                      <Text numberOfLines={1} style={styles.playlistName}>{item.name}</Text>
                      <Text style={styles.playlistCount}>
                        {item.songs_count ?? 0} {(item.songs_count ?? 0) === 1 ? 'song' : 'songs'}
                      </Text>
                    </View>
                    {activePlaylistId === item.id ? (
                      <ActivityIndicator color={colors.primary} />
                    ) : (
                      <Ionicons name="add" size={22} color={colors.primaryBright} />
                    )}
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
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
  backLinkText: {
    color: colors.primaryBright,
    fontSize: fontSizes.md,
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarTitle: {
    color: colors.muted,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  iconButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  artwork: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 28,
    backgroundColor: colors.surfaceRaised,
  },
  title: {
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '800',
    textAlign: 'center',
  },
  artist: {
    marginTop: spacing.xs,
    color: colors.primaryBright,
    fontSize: fontSizes.lg,
    textAlign: 'center',
  },
  album: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.sm,
    textAlign: 'center',
  },
  duration: {
    marginTop: spacing.sm,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  notice: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.xs,
    textAlign: 'center',
  },
  historyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  secondaryButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  karaokeButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  karaokeButtonText: {
    color: colors.background,
    fontSize: fontSizes.md,
    fontWeight: '800',
  },
  disabledButton: {
    backgroundColor: colors.surfaceRaised,
  },
  disabledButtonText: {
    color: colors.muted,
  },
  disabledHint: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.xs,
    textAlign: 'center',
  },
  lyricsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  modalCard: {
    maxHeight: '78%',
    minHeight: 280,
    padding: spacing.md,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '800',
  },
  modalSubtitle: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  playlistRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  playlistIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  playlistDetails: {
    flex: 1,
  },
  playlistName: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  playlistCount: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  pressed: {
    opacity: 0.72,
  },
});
