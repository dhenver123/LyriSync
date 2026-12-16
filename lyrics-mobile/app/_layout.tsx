import 'react-native-reanimated';

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { testApiConnection } from '@/api/client';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { colors, fontSizes, spacing } from '@/constants/theme';

let didRunApiConnectionTest = false;

function RootNavigator() {
  const { token, isLoading } = useAuth();
  const segments = useSegments();
  const inAuthGroup = segments[0] === '(auth)';

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>Restoring your session…</Text>
      </View>
    );
  }

  if (!token && !inAuthGroup) {
    return <Redirect href="/(auth)/login" />;
  }

  if (token && inAuthGroup) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="song/[id]" />
      <Stack.Screen name="karaoke/[id]" />
      <Stack.Screen name="playlist/[id]" />
      <Stack.Screen name="history" />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (!__DEV__ || didRunApiConnectionTest) {
      return;
    }

    didRunApiConnectionTest = true;
    void testApiConnection()
      .then((message) => console.log('[LyriSync] API connection test succeeded:', message))
      .catch((error: unknown) => {
        console.warn(
          '[LyriSync] API connection test failed:',
          error instanceof Error ? error.message : 'Unknown connection error.',
        );
      });
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.muted,
    fontSize: fontSizes.md,
  },
});
