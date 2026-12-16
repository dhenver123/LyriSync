import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView } from '@/components/ErrorView';
import { LoadingView } from '@/components/LoadingView';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { HistoryItem } from '@/types';

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : 'Unable to load your history.';
}

function formatHistoryDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function HistoryScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const response = await apiRequest<HistoryItem[]>(API_ENDPOINTS.history);
      setHistory(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [loadHistory]),
  );

  const confirmClearHistory = () => {
    if (history.length === 0 || isClearing) {
      return;
    }

    Alert.alert(
      'Clear history?',
      'This will remove all viewed and practiced songs from your history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear history',
          style: 'destructive',
          onPress: () => void clearHistory(),
        },
      ],
    );
  };

  const clearHistory = async () => {
    const previousHistory = history;
    setHistory([]);
    setIsClearing(true);
    setError(null);

    try {
      await apiRequest<{ deleted_count: number }>(API_ENDPOINTS.history, { method: 'DELETE' });
    } catch (requestError) {
      setHistory(previousHistory);
      Alert.alert('Could not clear history', getErrorMessage(requestError));
    } finally {
      setIsClearing(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingView message="Loading history…" />
      </SafeAreaView>
    );
  }

  if (error && history.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <ErrorView message={error} onRetry={() => void loadHistory()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR ACTIVITY</Text>
          <Text style={styles.title}>History</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={history.length === 0 || isClearing}
          onPress={confirmClearHistory}
          style={({ pressed }) => [
            styles.clearButton,
            (history.length === 0 || isClearing) && styles.disabledButton,
            pressed && history.length > 0 && !isClearing && styles.pressed,
          ]}
        >
          {isClearing ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <>
              <Ionicons name="trash-outline" size={17} color={history.length ? colors.danger : colors.muted} />
              <Text style={[styles.clearText, history.length === 0 && styles.clearTextDisabled]}>
                Clear
              </Text>
            </>
          )}
        </Pressable>
      </View>

      <View style={styles.listContainer}>
        {error ? <ErrorView compact message={error} onRetry={() => void loadHistory(true)} /> : null}
        <FlatList
          data={history}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <HistoryRow item={item} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadHistory(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={history.length ? styles.list : styles.emptyList}
          ListEmptyComponent={
            <EmptyState
              title="No history yet"
              description="Songs you view or practice will appear here."
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

function HistoryRow({ item }: { item: HistoryItem }) {
  const router = useRouter();
  const practiced = item.action === 'practiced';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/song/[id]',
          params: { id: String(item.song.lrclib_id) },
        })
      }
      style={({ pressed }) => [styles.historyRow, pressed && styles.pressed]}
    >
      <View style={styles.artwork}>
        <Ionicons name={practiced ? 'mic-outline' : 'musical-note'} size={22} color={colors.primaryBright} />
      </View>
      <View style={styles.songInfo}>
        <Text numberOfLines={1} style={styles.songTitle}>{item.song.track_name}</Text>
        <Text numberOfLines={1} style={styles.songArtist}>{item.song.artist_name}</Text>
        <View style={styles.metaRow}>
          <Badge label={practiced ? 'Practiced' : 'Viewed'} tone={practiced ? 'accent' : 'primary'} />
          {formatHistoryDate(item.created_at) ? (
            <Text style={styles.date}>{formatHistoryDate(item.created_at)}</Text>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={19} color={colors.muted} />
    </Pressable>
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
  clearButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  clearText: {
    color: colors.danger,
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  clearTextDisabled: {
    color: colors.muted,
  },
  disabledButton: {
    opacity: 0.6,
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
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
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
  songInfo: {
    flex: 1,
    minWidth: 0,
  },
  songTitle: {
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  songArtist: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  date: {
    marginLeft: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  pressed: {
    opacity: 0.72,
  },
});
