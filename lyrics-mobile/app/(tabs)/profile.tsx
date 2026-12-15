import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontSizes, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export default function ProfileScreen() {
  const { user, sessionError, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to contact the server while logging out.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>ACCOUNT</Text>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.card}>
          <Text style={styles.name}>{user?.name ?? 'LyriSync member'}</Text>
          <Text style={styles.email}>{user?.email ?? 'Your profile is not available yet.'}</Text>
        </View>

        {sessionError ? (
          <View accessibilityRole="alert" style={styles.infoBanner}>
            <Text style={styles.infoText}>{sessionError}</Text>
          </View>
        ) : null}
        {logoutError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{logoutError}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isLoggingOut}
          onPress={handleLogout}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && !isLoggingOut ? styles.buttonPressed : null,
            isLoggingOut ? styles.buttonDisabled : null,
          ]}
        >
          {isLoggingOut ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <Text style={styles.logoutText}>Log out</Text>
          )}
        </Pressable>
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
    padding: spacing.lg,
  },
  eyebrow: {
    marginTop: spacing.lg,
    color: colors.primary,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    color: colors.text,
    fontSize: fontSizes.xl,
    fontWeight: '700',
  },
  card: {
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  name: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  email: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.md,
  },
  infoBanner: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  infoText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  errorBanner: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  logoutButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  logoutText: {
    color: colors.danger,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
