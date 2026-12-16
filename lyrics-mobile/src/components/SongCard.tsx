import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { SearchResult } from '@/types';

interface SongCardProps {
  song: SearchResult;
  onRemove?: () => void;
  removeLabel?: string;
  isRemoving?: boolean;
  actionDisabled?: boolean;
}

function formatDuration(duration: number | null) {
  if (duration === null || !Number.isFinite(duration) || duration < 0) {
    return null;
  }
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function SongCard({
  song,
  onRemove,
  removeLabel = 'Remove song',
  isRemoving = false,
  actionDisabled = false,
}: SongCardProps) {
  const router = useRouter();

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/song/[id]',
            params: { id: String(song.lrclib_id) },
          })
        }
        style={({ pressed }) => [styles.songButton, pressed && styles.pressed]}
      >
        <View style={styles.artwork}>
          <Ionicons name="musical-note" size={24} color={colors.primaryBright} />
        </View>
        <View style={styles.details}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={styles.title}>
              {song.track_name}
            </Text>
            {formatDuration(song.duration) ? (
              <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
            ) : null}
          </View>
          <Text numberOfLines={1} style={styles.artist}>
            {song.artist_name}
          </Text>
          {song.album_name ? (
            <Text numberOfLines={1} style={styles.album}>
              {song.album_name}
            </Text>
          ) : null}
          <View style={styles.badges}>
            {song.has_synced ? <Badge label="Synced" tone="primary" /> : null}
            {song.has_plain ? <Badge label="Plain" tone="neutral" /> : null}
            {song.instrumental ? <Badge label="Instrumental" tone="accent" /> : null}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={removeLabel}
          disabled={actionDisabled || isRemoving}
          onPress={onRemove}
          style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
        >
          {isRemoving ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Ionicons name="trash-outline" size={19} color={colors.danger} />
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  songButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  pressed: {
    opacity: 0.75,
  },
  artwork: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.surfaceRaised,
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  duration: {
    marginLeft: spacing.sm,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  artist: {
    marginTop: 2,
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
  },
  album: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.xs,
  },
  removeButton: {
    width: 48,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
});
