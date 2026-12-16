import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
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
}

interface LineLayout {
  y: number;
  height: number;
}

export function LyricsViewer({
  syncedLines,
  plainLyrics,
  instrumental = false,
  currentSeconds = 0,
}: LyricsViewerProps) {
  const [mode, setMode] = useState<LyricsMode>('synced');
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const layouts = useRef(new Map<number, LineLayout>());
  const viewportHeight = useRef(0);

  const hasSyncedLyrics = Boolean(syncedLines?.length);
  const hasPlainLyrics = Boolean(plainLyrics?.trim());
  const activeMode: LyricsMode = mode === 'plain' && hasPlainLyrics ? 'plain' : 'synced';
  const activeIndex = useMemo(
    () => (hasSyncedLyrics ? getActiveIndex(syncedLines ?? [], currentSeconds) : -1),
    [currentSeconds, hasSyncedLyrics, syncedLines],
  );

  const scrollToActiveLine = useCallback((index: number) => {
    const lineLayout = layouts.current.get(index);
    if (!lineLayout || viewportHeight.current <= 0) {
      return;
    }

    const centeredOffset = lineLayout.y - (viewportHeight.current - lineLayout.height) / 2;
    scrollRef.current?.scrollTo({
      y: Math.max(0, centeredOffset),
      animated: true,
    });
  }, []);

  useEffect(() => {
    layouts.current.clear();
  }, [syncedLines]);

  useEffect(() => {
    if (activeMode === 'synced') {
      scrollToActiveLine(activeIndex);
    }
  }, [activeIndex, activeMode, scrollToActiveLine]);

  const onViewportLayout = (event: LayoutChangeEvent) => {
    viewportHeight.current = event.nativeEvent.layout.height;
    if (activeMode === 'synced') {
      scrollToActiveLine(activeIndex);
    }
  };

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
    <View style={styles.container}>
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

      {activeMode === 'synced' && hasSyncedLyrics ? (
        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={styles.syncedContent}
          onLayout={onViewportLayout}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          {syncedLines?.map((line, index) => {
            const isActive = index === activeIndex;
            return (
              <Text
                key={`${line.time}-${index}`}
                onLayout={(event) => {
                  const { y, height } = event.nativeEvent.layout;
                  layouts.current.set(index, { y, height });
                  if (isActive) {
                    scrollToActiveLine(index);
                  }
                }}
                style={[styles.syncedLine, isActive ? styles.activeLine : styles.inactiveLine]}
              >
                {line.text}
              </Text>
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.plainContent}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.plainText}>{plainLyrics}</Text>
        </ScrollView>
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
  syncedContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 150,
  },
  syncedLine: {
    marginVertical: spacing.md,
    textAlign: 'center',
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
