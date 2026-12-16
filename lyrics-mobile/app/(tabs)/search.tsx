import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { apiRequest, ApiError } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { EmptyState } from '@/components/EmptyState';
import { ErrorView } from '@/components/ErrorView';
import { LoadingView } from '@/components/LoadingView';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SongCard } from '@/components/SongCard';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { SearchResult } from '@/types';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [songs, setSongs] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const preserveResultsForRefresh = useRef(false);
  const normalizedQuery = query.trim();

  useEffect(() => {
    if (normalizedQuery.length < 2) {
      setSongs([]);
      setError(null);
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    let active = true;
    const preserveResults = preserveResultsForRefresh.current;
    preserveResultsForRefresh.current = false;
    if (!preserveResults) {
      setSongs([]);
      setIsLoading(true);
    }
    setError(null);
    const timer = setTimeout(async () => {
      try {
        const response = await apiRequest<SearchResult[]>(API_ENDPOINTS.songsSearch(normalizedQuery));
        if (active) {
          setSongs(response.data);
        }
      } catch (requestError) {
        if (active) {
          setSongs([]);
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'Unable to search for songs right now.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [normalizedQuery, retryVersion]);

  const refreshSearch = () => {
    if (normalizedQuery.length < 2) {
      return;
    }
    preserveResultsForRefresh.current = true;
    setIsRefreshing(true);
    setRetryVersion((version) => version + 1);
  };

  const updateQuery = (value: string) => {
    preserveResultsForRefresh.current = false;
    setIsRefreshing(false);
    setQuery(value);
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
      <Text style={styles.eyebrow}>DISCOVER</Text>
      <Text style={styles.title}>Find a song</Text>
      <Text style={styles.subtitle}>Search lyrics by song title or artist.</Text>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          accessibilityLabel="Search songs"
          value={query}
          onChangeText={updateQuery}
          placeholder="Try “Perfect Ed Sheeran”"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
        {query.length > 0 ? (
          <Text onPress={() => updateQuery('')} style={styles.clearButton}>
            Clear
          </Text>
        ) : null}
      </View>

      <View style={styles.results}>
        {isLoading && !isRefreshing ? (
          <LoadingView message="Searching songs…" />
        ) : error ? (
          <ErrorView message={error} onRetry={() => setRetryVersion((version) => version + 1)} />
        ) : normalizedQuery.length < 2 ? (
          <EmptyState
            title="Start typing to search"
            description="Enter at least two characters to find lyrics."
          />
        ) : songs.length === 0 ? (
          <EmptyState
            title="No songs found"
            description="Try another title or artist name."
          />
        ) : (
          <FlatList
            data={songs}
            keyExtractor={(song) => String(song.lrclib_id)}
            renderItem={({ item }) => <SongCard song={item} />}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={refreshSearch}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          />
        )}
      </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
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
    fontWeight: '700',
  },
  subtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  searchBox: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minWidth: 0,
    marginLeft: spacing.sm,
    color: colors.text,
    fontSize: fontSizes.md,
  },
  clearButton: {
    padding: spacing.xs,
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  results: {
    flex: 1,
    marginTop: spacing.md,
  },
  list: {
    paddingBottom: spacing.lg,
  },
});
