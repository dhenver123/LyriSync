import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { colors, fontSizes, spacing } from '@/constants/theme';
import type { LyricLine } from '@/types';
import { getActiveIndex } from '@/utils/lrc';

type LyricsMode = 'synced' | 'plain';

interface LyricsViewerProps {
  syncedLines?: LyricLine[] | null;
  plainLyrics?: string | null;
  instrumental?: boolean;
  currentSeconds?: number;
  activeIndex?: number;
  fontSize?: number;
  immersive?: boolean;
  virtualized?: boolean;
}

export function LyricsViewer({
  syncedLines,
  plainLyrics,
  instrumental = false,
  currentSeconds = 0,
  activeIndex: activeIndexProp,
  fontSize,
  immersive = false,
  virtualized = false,
}: LyricsViewerProps) {
  const [mode, setMode] = useState<LyricsMode>('synced');
  const listRef = useRef<FlatList<LyricLine> | null>(null);
  const { height: viewportHeight } = useWindowDimensions();

  const hasSyncedLyrics = Boolean(syncedLines?.length);
  const hasPlainLyrics = Boolean(plainLyrics?.trim());
  const activeMode: LyricsMode = mode === 'plain' && hasPlainLyrics ? 'plain' : 'synced';
  const activeIndex = useMemo(
    () => {
      const requestedIndex =
        activeIndexProp ?? (hasSyncedLyrics ? getActiveIndex(syncedLines ?? [], currentSeconds) : -1);
      return requestedIndex >= 0 && requestedIndex < (syncedLines?.length ?? 0)
        ? requestedIndex
        : -1;
    },
    [activeIndexProp, currentSeconds, hasSyncedLyrics, syncedLines],
  );

  const scrollToLine = useCallback((index: number) => {
    if (index < 0 || index >= (syncedLines?.length ?? 0)) {
      return;
    }

    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
  }, [syncedLines?.length]);

  useEffect(() => {
    if (virtualized && activeMode === 'synced') {
      scrollToLine(activeIndex >= 0 ? activeIndex : 0);
    }
  }, [activeIndex, activeMode, scrollToLine, syncedLines, virtualized]);

  const renderSyncedLine = useCallback(
    ({ item, index }: { item: LyricLine; index: number }) => {
      const isActive = index === activeIndex;
      const dynamicSize = fontSize
        ? {
            fontSize: isActive ? fontSize : Math.max(14, fontSize * 0.65),
            lineHeight: isActive ? fontSize * 1.25 : Math.max(20, fontSize * 0.85),
          }
        : undefined;

      return (
        <Text
          key={`${item.time}-${index}`}
          style={[
            styles.syncedLine,
            isActive ? styles.activeLine : styles.inactiveLine,
            immersive && styles.immersiveLine,
            dynamicSize,
          ]}
        >
          {item.text}
        </Text>
      );
    },
    [activeIndex, fontSize, immersive],
  );

  if (instrumental) {
    return (
      <View style={styles.instrumental}>
        <Ionicons name="musical-notes-outline" size={30} color={colors.primary} />
        <Text style={styles.instrumentalTitle}>Instrumental</Text>
        <Text style={styles.instrumentalDescription}>This track has no vocal lyrics.</Text>
      </View>
    );
  }

  if (!hasSyncedLyrics && !hasPlainLyrics) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Lyrics are not available for this song.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, immersive && styles.immersiveContainer]}>
      {hasSyncedLyrics && hasPlainLyrics ? (
        <View accessibilityRole="tablist" style={styles.toggle}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeMode === 'synced' }}
            onPress={() => setMode('synced')}
            style={[styles.toggleOption, activeMode === 'synced' && styles.toggleOptionActive]}
          >
            <Text style={[styles.toggleText, activeMode === 'synced' && styles.toggleTextActive]}>
              Synced
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeMode === 'plain' }}
            onPress={() => setMode('plain')}
            style={[styles.toggleOption, activeMode === 'plain' && styles.toggleOptionActive]}
          >
            <Text style={[styles.toggleText, activeMode === 'plain' && styles.toggleTextActive]}>
              Plain
            </Text>
          </Pressable>
        </View>
      ) : null}

      {activeMode === 'synced' && hasSyncedLyrics && virtualized ? (
        <FlatList
          ref={listRef}
          data={syncedLines ?? []}
          extraData={activeIndex}
          keyExtractor={(line, index) => `${line.time}-${index}`}
          renderItem={renderSyncedLine}
          style={[styles.scrollView, immersive && styles.immersiveScrollView]}
          contentContainerStyle={[
            styles.syncedContent,
            immersive && styles.immersiveContent,
            immersive && {
              paddingTop: viewportHeight / 2,
              paddingBottom: viewportHeight / 2,
            },
          ]}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            listRef.current?.scrollToOffset({
              offset: averageItemLength * index,
              animated: false,
            });
            requestAnimationFrame(() => scrollToLine(index));
          }}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        />
      ) : activeMode === 'synced' && hasSyncedLyrics ? (
        <View style={styles.syncedContent}>
          {syncedLines?.map((item, index) => renderSyncedLine({ item, index }))}
        </View>
      ) : (
        <View style={styles.plainContent}>
          <Text style={styles.plainText}>{plainLyrics}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  immersiveContainer: {
    flex: 1,
    minHeight: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  toggle: {
    flexDirection: 'row',
    alignSelf: 'center',
    margin: spacing.sm,
    padding: spacing.xs,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  toggleOption: {
    minWidth: 88,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 9,
  },
  toggleOptionActive: {
    backgroundColor: colors.surfaceRaised,
  },
  toggleText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: colors.primaryBright,
  },
  scrollView: {
    maxHeight: 420,
    minHeight: 220,
  },
  immersiveScrollView: {
    flex: 1,
    maxHeight: '100%',
    minHeight: 0,
  },
  syncedContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 150,
  },
  immersiveContent: {
    flexGrow: 1,
  },
  syncedLine: {
    marginVertical: spacing.md,
    textAlign: 'center',
  },
  immersiveLine: {
    marginVertical: spacing.lg,
  },
  activeLine: {
    color: colors.primaryBright,
    fontSize: fontSizes.xl,
    fontWeight: '800',
    lineHeight: 38,
  },
  inactiveLine: {
    color: colors.muted,
    fontSize: fontSizes.md,
    lineHeight: 26,
  },
  plainContent: {
    padding: spacing.lg,
  },
  plainText: {
    color: colors.text,
    fontSize: fontSizes.md,
    lineHeight: 28,
  },
  instrumental: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  instrumentalTitle: {
    marginTop: spacing.md,
    color: colors.primaryBright,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  instrumentalDescription: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  empty: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  emptyText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    textAlign: 'center',
  },
});
