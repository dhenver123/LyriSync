import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { AuthTextField } from '@/components/AuthTextField';
import { colors, fontSizes, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import type { ValidationErrors } from '@/types';

export default function LoginScreen() {
  const router = useRouter();
  const { login, sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setIsSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        setErrors(error.errors ?? {});
        if (!error.errors) {
          setFormError(error.message);
        }
      } else {
        setFormError(error instanceof Error ? error.message : 'Unable to log in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearError = (field: string) => {
    setErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>LYRISYNC</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Log in to your account to continue.</Text>

        <View style={styles.form}>
          {formError || sessionError ? (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{formError ?? sessionError}</Text>
            </View>
          ) : null}

          <AuthTextField
            label="Email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              clearError('email');
            }}
            error={errors.email?.[0]}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            placeholder="you@example.com"
            returnKeyType="next"
          />
          <AuthTextField
            label="Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              clearError('password');
            }}
            error={errors.password?.[0]}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            placeholder="Your password"
            returnKeyType="done"
            onSubmitEditing={submit}
          />

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={submit}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && !isSubmitting ? styles.buttonPressed : null,
              isSubmitting ? styles.buttonDisabled : null,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={styles.submitButtonText}>Log in</Text>
            )}
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to LyriSync?</Text>
            <Link href="/(auth)/register" style={styles.footerLink}>
              Create an account
            </Link>
          </View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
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
  subtitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    color: colors.muted,
    fontSize: fontSizes.md,
  },
  form: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
  },
  errorBanner: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  submitButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  submitButtonText: {
    color: colors.background,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: spacing.lg,
  },
  footerText: {
    marginRight: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  footerLink: {
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
});
