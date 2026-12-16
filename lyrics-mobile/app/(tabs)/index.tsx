import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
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
import { colors, fontSizes, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import type { Dashboard, HistoryItem } from '@/types';

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : 'Unable to load your dashboard.';
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await apiRequest<Dashboard>(API_ENDPOINTS.dashboard);
      setDashboard(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard]),
  );

  if (isLoading && !dashboard) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingView message="Loading your dashboard…" />
      </SafeAreaView>
    );
  }

  if (error && !dashboard) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <ErrorView message={error} onRetry={() => void loadDashboard()} />
        </View>
      </SafeAreaView>
    );
  }

  const recentHistory = dashboard?.recent_history ?? [];
  const welcomeName = dashboard?.user_name || user?.name || 'there';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadDashboard(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Text style={styles.eyebrow}>LYRISYNC</Text>
        <Text style={styles.title}>Welcome, {welcomeName}</Text>
        <Text style={styles.subtitle}>Your lyrics and practice, all in one place.</Text>

        {error ? <ErrorView compact message={error} onRetry={() => void loadDashboard(true)} /> : null}

        <View style={styles.stats}>
          <StatCard
            label="Favorites"
            count={dashboard?.counts.favorites ?? 0}
            icon="heart"
            onPress={() => router.push({ pathname: '/(tabs)/library', params: { section: 'favorites' } })}
          />
          <StatCard
            label="Playlists"
            count={dashboard?.counts.playlists ?? 0}
            icon="albums"
            onPress={() => router.push({ pathname: '/(tabs)/library', params: { section: 'playlists' } })}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recently viewed</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/history')}
            style={styles.seeAllButton}
          >
            <Text style={styles.seeAllText}>See all</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.primaryBright} />
          </Pressable>
        </View>

        {recentHistory.length > 0 ? (
          <FlatList
            horizontal
            data={recentHistory}
            keyExtractor={(item) => String(item.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentList}
            renderItem={({ item }) => <RecentSongCard item={item} />}
          />
        ) : (
          <View style={styles.recentEmpty}>
            <EmptyState
              title="Nothing here yet"
              description="Open a song to start building your history."
            />
          </View>
        )}

        <Text style={[styles.sectionTitle, styles.quickTitle]}>Quick access</Text>
        <View style={styles.quickGrid}>
          <QuickButton
            label="Search"
            icon="search"
            onPress={() => router.push('/(tabs)/search')}
          />
          <QuickButton
            label="Favorites"
            icon="heart"
            onPress={() => router.push({ pathname: '/(tabs)/library', params: { section: 'favorites' } })}
          />
          <QuickButton
            label="Playlists"
            icon="albums"
            onPress={() => router.push({ pathname: '/(tabs)/library', params: { section: 'playlists' } })}
          />
          <QuickButton
            label="History"
            icon="time"
            onPress={() => router.push('/history')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  count,
  icon,
  onPress,
}: {
  label: string;
  count: number;
  icon: 'heart' | 'albums';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.statCard, pressed && styles.pressed]}
    >
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={19} color={colors.primaryBright} />
      </View>
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

function RecentSongCard({ item }: { item: HistoryItem }) {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/song/[id]',
          params: { id: String(item.song.lrclib_id) },
        })
      }
      style={({ pressed }) => [styles.recentCard, pressed && styles.pressed]}
    >
      <View style={styles.recentArtwork}>
        <Ionicons name="musical-notes" size={24} color={colors.primaryBright} />
      </View>
      <Text numberOfLines={2} style={styles.recentTitle}>{item.song.track_name}</Text>
      <Text numberOfLines={1} style={styles.recentArtist}>{item.song.artist_name}</Text>
      <Badge label={item.action === 'practiced' ? 'Practiced' : 'Viewed'} tone={item.action === 'practiced' ? 'accent' : 'primary'} />
    </Pressable>
  );
}

function QuickButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'search' | 'heart' | 'albums' | 'time';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.quickButton, pressed && styles.pressed]}
    >
      <Ionicons name={`${icon}-outline`} size={20} color={colors.primaryBright} />
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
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
  eyebrow: {
    marginTop: spacing.sm,
    color: colors.primary,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    marginTop: spacing.xs,
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    minHeight: 128,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  statIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  statCount: {
    marginTop: spacing.sm,
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '800',
  },
  statLabel: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  sectionHeader: {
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
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs,
  },
  seeAllText: {
    color: colors.primaryBright,
    fontSize: fontSizes.xs,
    fontWeight: '600',
  },
  recentList: {
    paddingRight: spacing.sm,
  },
  recentCard: {
    width: 154,
    minHeight: 192,
    marginRight: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  recentArtwork: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    borderRadius: 14,
    backgroundColor: colors.surfaceRaised,
  },
  recentTitle: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '700',
    lineHeight: 19,
  },
  recentArtist: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  recentEmpty: {
    minHeight: 160,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  quickTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  quickButton: {
    width: '48%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  quickLabel: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
