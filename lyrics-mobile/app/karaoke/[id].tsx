import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type GestureResponderEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiRequest, ApiError } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { colors, fontSizes, spacing } from '@/constants/theme';
import { useKaraokeTimer } from '@/hooks/useKaraokeTimer';
import type { LyricLine, Song } from '@/types';
import { getActiveIndex } from '@/utils/lrc';

const MIN_TEXT_SIZE = 24;
const MAX_TEXT_SIZE = 64;
const TEXT_SIZE_STEP = 4;

function KeepAwakeWhilePlaying() {
  useKeepAwake('lyrisync-karaoke');
  return null;
}

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = String(safeSeconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function getTimerDuration(song: Song | null) {
  if (!song) {
    return 0;
  }

  if (song.duration !== null && song.duration > 0) {
    return song.duration;
  }

  const lastLineTime = song.synced_lines?.[song.synced_lines.length - 1]?.time ?? 0;
  return lastLineTime > 0 ? lastLineTime + 5 : 0;
}

export default function KaraokeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lrclibId = Array.isArray(id) ? id[0] : id;
  const validId = Boolean(lrclibId && /^\d+$/.test(lrclibId));

  const [song, setSong] = useState<Song | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [textSize, setTextSize] = useState(42);
  const [progressWidth, setProgressWidth] = useState(0);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isRecordingPractice, setIsRecordingPractice] = useState(false);
  const practiceRecorded = useRef(false);

  const duration = getTimerDuration(song);
  const timer = useKaraokeTimer(duration);
  const lines: LyricLine[] = song?.synced_lines ?? [];
  const activeIndex = getActiveIndex(lines, timer.elapsedSeconds);
  const displayIndex = activeIndex < 0 && lines.length > 0 ? 0 : activeIndex;
  const previousLine = displayIndex > 0 ? lines[displayIndex - 1] : null;
  const currentLine = displayIndex >= 0 ? lines[displayIndex] : null;
  const nextLine = displayIndex >= 0 ? lines[displayIndex + 1] : lines[0] ?? null;
  const progress = timer.durationSeconds > 0
    ? Math.min(1, timer.elapsedSeconds / timer.durationSeconds)
    : 0;

  const loadSong = useCallback(async () => {
    if (!validId || !lrclibId) {
      setLoadError('This karaoke link does not contain a valid LRCLIB ID.');
      setSong(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest<Song>(API_ENDPOINTS.song(lrclibId));
      setSong(response.data);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'Unable to load this song.');
    } finally {
      setIsLoading(false);
    }
  }, [lrclibId, validId]);

  useEffect(() => {
    void loadSong();
  }, [loadSong, retryVersion]);

  const startKaraoke = () => {
    timer.play();
    if (practiceRecorded.current || !song || duration <= 0) {
      return;
    }

    practiceRecorded.current = true;
    setHistoryError(null);
    setIsRecordingPractice(true);
    apiRequest(API_ENDPOINTS.history, {
      method: 'POST',
      body: { lrclib_id: song.lrclib_id, action: 'practiced' },
    }).catch((error: unknown) => {
      setHistoryError(
        error instanceof ApiError ? error.message : 'Could not record this practice session in your history.',
      );
    }).finally(() => {
      setIsRecordingPractice(false);
    });
  };

  const seekToLine = (line: LyricLine | null) => {
    if (line) {
      timer.seekTo(line.time);
    }
  };

  const seekToPreviousLine = () => {
    const targetIndex = activeIndex <= 0 ? 0 : activeIndex - 1;
    seekToLine(lines[targetIndex] ?? null);
  };

  const seekToNextLine = () => {
    const targetIndex = activeIndex < 0 ? 0 : Math.min(lines.length - 1, activeIndex + 1);
    seekToLine(lines[targetIndex] ?? null);
  };

  const seekFromProgress = (event: GestureResponderEvent) => {
    if (progressWidth <= 0 || timer.durationSeconds <= 0) {
      return;
    }

    const position = Math.max(0, Math.min(1, event.nativeEvent.locationX / progressWidth));
    timer.seekTo(position * timer.durationSeconds);
  };

  const onProgressLayout = (event: LayoutChangeEvent) => {
    setProgressWidth(event.nativeEvent.layout.width);
  };

  const changeTextSize = (amount: number) => {
    setTextSize((current) => Math.max(MIN_TEXT_SIZE, Math.min(MAX_TEXT_SIZE, current + amount)));
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar hidden />
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Preparing karaoke…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !song) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar hidden />
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Karaoke unavailable</Text>
          <Text style={styles.errorMessage}>{loadError ?? 'This song could not be loaded.'}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryVersion((version) => version + 1)}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Try again</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (song.instrumental || lines.length === 0 || duration <= 0) {
    const message = song.instrumental
      ? 'This song is instrumental and has no vocal lyrics to follow.'
      : lines.length === 0
        ? 'This song does not have synced lyrics for karaoke.'
        : 'A usable song duration is not available for this track.';

    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar hidden />
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.center}>
          <Ionicons name="musical-notes-outline" size={40} color={colors.primary} />
          <Text style={styles.errorTitle}>Karaoke unavailable</Text>
          <Text style={styles.errorMessage}>{message}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar hidden />
      <Stack.Screen options={{ headerShown: false }} />
      {timer.isPlaying ? <KeepAwakeWhilePlaying /> : null}

      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Exit karaoke"
            onPress={() => router.back()}
            style={styles.headerButton}
          >
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <View style={styles.songInfo}>
            <Text numberOfLines={1} style={styles.songTitle}>{song.track_name}</Text>
            <Text numberOfLines={1} style={styles.songArtist}>{song.artist_name}</Text>
          </View>
          <View style={styles.headerButton} />
        </View>

        <View style={styles.lyricStage}>
          <Text
            numberOfLines={2}
            style={[styles.neighborLine, { fontSize: Math.max(MIN_TEXT_SIZE - 6, textSize - 12) }]}
          >
            {previousLine?.text ?? ''}
          </Text>
          <View style={styles.currentLineContainer}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.currentLine, { fontSize: textSize, lineHeight: textSize * 1.25 }]}
            >
              {currentLine?.text ?? 'Get ready…'}
            </Text>
          </View>
          <Text
            numberOfLines={2}
            style={[styles.neighborLine, { fontSize: Math.max(MIN_TEXT_SIZE - 6, textSize - 12) }]}
          >
            {nextLine?.text ?? ''}
          </Text>
        </View>

        {isRecordingPractice ? (
          <View style={styles.practiceStatus}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.historyError}>Recording practice…</Text>
          </View>
        ) : null}
        {historyError ? <Text style={styles.historyError}>{historyError}</Text> : null}

        <View style={styles.playerControls}>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(timer.elapsedSeconds)}</Text>
            <Text style={styles.timeText}>{formatTime(timer.durationSeconds)}</Text>
          </View>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel="Seek through lyrics"
            accessibilityValue={{
              min: 0,
              max: Math.round(timer.durationSeconds),
              now: Math.round(timer.elapsedSeconds),
            }}
            onLayout={onProgressLayout}
            onPress={seekFromProgress}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            <View style={[styles.progressThumb, { left: `${progress * 100}%` }]} />
          </Pressable>

          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous lyric line"
              onPress={seekToPreviousLine}
              style={styles.controlButton}
            >
              <Ionicons name="play-skip-back" size={25} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset karaoke timer"
              onPress={timer.reset}
              style={styles.controlButton}
            >
              <Ionicons name="refresh" size={25} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={timer.isPlaying ? 'Pause karaoke' : 'Play karaoke'}
              onPress={timer.isPlaying ? timer.pause : startKaraoke}
              style={styles.playButton}
            >
              <Ionicons
                name={timer.isPlaying ? 'pause' : 'play'}
                size={32}
                color={colors.background}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next lyric line"
              onPress={seekToNextLine}
              style={styles.controlButton}
            >
              <Ionicons name="play-skip-forward" size={25} color={colors.text} />
            </Pressable>
            <View style={styles.textSizeControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease lyric text size"
                disabled={textSize <= MIN_TEXT_SIZE}
                onPress={() => changeTextSize(-TEXT_SIZE_STEP)}
                style={styles.textSizeButton}
              >
                <Text style={styles.textSizeLabel}>A-</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase lyric text size"
                disabled={textSize >= MAX_TEXT_SIZE}
                onPress={() => changeTextSize(TEXT_SIZE_STEP)}
                style={styles.textSizeButton}
              >
                <Text style={styles.textSizeLabel}>A+</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.note}>
            Timer-based sync: start your own music alongside the lyrics.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.muted,
    fontSize: fontSizes.md,
  },
  errorTitle: {
    marginTop: spacing.md,
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorMessage: {
    marginTop: spacing.sm,
    color: colors.muted,
    fontSize: fontSizes.md,
    lineHeight: 24,
    textAlign: 'center',
  },
  secondaryButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    color: colors.primaryBright,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  backButton: {
    marginTop: spacing.md,
    padding: spacing.sm,
  },
  backButtonText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  songInfo: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  songTitle: {
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  songArtist: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSizes.xs,
  },
  lyricStage: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  neighborLine: {
    minHeight: 54,
    color: colors.lyricDim,
    lineHeight: 36,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  currentLineContainer: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  currentLine: {
    color: colors.primaryBright,
    fontWeight: '800',
    textAlign: 'center',
  },
  historyError: {
    marginBottom: spacing.sm,
    color: colors.danger,
    fontSize: fontSizes.xs,
    textAlign: 'center',
  },
  practiceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  playerControls: {
    paddingBottom: spacing.xs,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  timeText: {
    color: colors.muted,
    fontSize: fontSizes.xs,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 14,
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  progressThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: 6,
    backgroundColor: colors.primaryBright,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlButton: {
    width: 42,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: colors.primary,
  },
  textSizeControls: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSizeButton: {
    minWidth: 40,
    alignItems: 'center',
    paddingVertical: 2,
  },
  textSizeLabel: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  note: {
    marginTop: spacing.md,
    color: colors.muted,
    fontSize: fontSizes.xs,
    lineHeight: 18,
    textAlign: 'center',
  },
});
