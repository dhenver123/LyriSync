import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, spacing } from '@/constants/theme';

interface BadgeProps {
  label: string;
  tone?: 'primary' | 'accent' | 'neutral';
}

const toneColors = {
  primary: colors.primary,
  accent: colors.accent,
  neutral: colors.muted,
} as const;

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <View style={[styles.badge, { borderColor: toneColors[tone] }]}>
      <Text style={[styles.label, { color: toneColors[tone] }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    marginRight: spacing.xs,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 999,
    backgroundColor: colors.surfaceRaised,
  },
  label: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
  },
});
