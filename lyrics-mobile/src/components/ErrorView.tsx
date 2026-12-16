import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, spacing } from '@/constants/theme';

interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorView({ message, onRetry, compact = false }: ErrorViewProps) {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  compact: {
    padding: spacing.md,
  },
  message: {
    color: colors.danger,
    fontSize: fontSizes.sm,
    lineHeight: 21,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    backgroundColor: colors.surfaceRaised,
  },
  retryText: {
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
