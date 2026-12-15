import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontSizes, spacing } from '@/constants/theme';

interface PlaceholderLink {
  label: string;
  href: Href;
}

interface PlaceholderScreenProps {
  title: string;
  description: string;
  links?: PlaceholderLink[];
}

export function PlaceholderScreen({ title, description, links = [] }: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.mark}>
          <Ionicons name="musical-notes" size={28} color={colors.primaryBright} />
        </View>
        <Text style={styles.eyebrow}>LYRISYNC</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>

        {links.map((link) => (
          <Link key={link.label} href={link.href} asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}
            >
              <Text style={styles.linkText}>{link.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  mark: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
  },
  eyebrow: {
    marginBottom: spacing.sm,
    color: colors.primary,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '700',
  },
  description: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: colors.muted,
    fontSize: fontSizes.md,
    lineHeight: 24,
  },
  link: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  linkPressed: {
    opacity: 0.72,
  },
  linkText: {
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: '600',
  },
});
