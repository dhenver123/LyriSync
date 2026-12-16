import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, spacing } from '@/constants/theme';

interface LoadingViewProps {
  message?: string;
  compact?: boolean;
}

export function LoadingView({ message = 'Loading…', compact = false }: LoadingViewProps) {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <ActivityIndicator color={colors.primary} size={compact ? 'small' : 'large'} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  compact: {
    minHeight: 72,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  message: {
    marginTop: spacing.sm,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
});
