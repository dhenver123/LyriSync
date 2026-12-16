import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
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
import type { ProfileUpdate, ValidationErrors } from '@/types';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, sessionError, logout, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user?.email, user?.name]);

  const clearError = (field: string) => {
    setErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const beginEditing = () => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setCurrentPassword('');
    setPassword('');
    setPasswordConfirmation('');
    setErrors({});
    setFormError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setCurrentPassword('');
    setPassword('');
    setPasswordConfirmation('');
    setErrors({});
    setFormError(null);
    setIsEditing(false);
  };

  const saveProfile = async () => {
    setIsSaving(true);
    setErrors({});
    setFormError(null);

    try {
      const profile: ProfileUpdate = {
        name: name.trim(),
        email: email.trim(),
      };

      if (password.length > 0) {
        profile.current_password = currentPassword;
        profile.password = password;
        profile.password_confirmation = passwordConfirmation;
      } else if (currentPassword || passwordConfirmation) {
        setErrors({
          password: ['Enter a new password to change your password.'],
        });
        setIsSaving(false);
        return;
      }

      await updateProfile(profile);
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
      setIsEditing(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const fieldErrors = error.errors ?? {};
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) {
          setFormError(error.message);
        }
      } else {
        setFormError(error instanceof Error ? error.message : 'Unable to save your profile.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Logged out on this device',
        `The server logout could not be confirmed: ${
          error instanceof Error ? error.message : 'Unable to contact the server.'
        }`,
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>ACCOUNT</Text>
        <Text style={styles.title}>Profile</Text>

        {sessionError ? (
          <View accessibilityRole="alert" style={styles.infoBanner}>
            <Text style={styles.infoText}>{sessionError}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          {isEditing ? (
            <>
              {formError ? (
                <View accessibilityRole="alert" style={styles.errorBanner}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}
              <AuthTextField
                label="Name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  clearError('name');
                }}
                error={errors.name?.[0]}
                autoCapitalize="words"
                autoComplete="name"
                placeholder="Your name"
              />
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
              />

              <Text style={styles.passwordHeading}>Change password (optional)</Text>
              <AuthTextField
                label="Current password"
                value={currentPassword}
                onChangeText={(value) => {
                  setCurrentPassword(value);
                  clearError('current_password');
                }}
                error={errors.current_password?.[0]}
                secureTextEntry
                autoComplete="current-password"
                placeholder="Required to set a new password"
              />
              <AuthTextField
                label="New password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearError('password');
                }}
                error={errors.password?.[0]}
                secureTextEntry
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
              <AuthTextField
                label="Confirm new password"
                value={passwordConfirmation}
                onChangeText={(value) => {
                  setPasswordConfirmation(value);
                  clearError('password_confirmation');
                }}
                error={errors.password_confirmation?.[0]}
                secureTextEntry
                autoComplete="new-password"
                placeholder="Enter the new password again"
              />

              <View style={styles.formActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={cancelEditing}
                  style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={() => void saveProfile()}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && !isSaving && styles.pressed,
                    isSaving && styles.buttonDisabled,
                  ]}
                >
                  {isSaving ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <Text style={styles.saveText}>Save changes</Text>
                  )}
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.profileHeading}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={25} color={colors.primaryBright} />
                </View>
                <View style={styles.profileIdentity}>
                  <Text style={styles.name}>{user?.name ?? 'LyriSync member'}</Text>
                  <Text style={styles.email}>{user?.email ?? 'Profile unavailable'}</Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={beginEditing}
                style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
              >
                <Ionicons name="pencil-outline" size={18} color={colors.primaryBright} />
                <Text style={styles.editText}>Edit profile</Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/history')}
          style={({ pressed }) => [styles.historyButton, pressed && styles.pressed]}
        >
          <View style={styles.historyIcon}>
            <Ionicons name="time-outline" size={21} color={colors.primaryBright} />
          </View>
          <Text style={styles.historyText}>Practice history</Text>
          <Ionicons name="chevron-forward" size={19} color={colors.muted} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isLoggingOut}
          onPress={() => void handleLogout()}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && !isLoggingOut && styles.pressed,
            isLoggingOut && styles.buttonDisabled,
          ]}
        >
          {isLoggingOut ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={19} color={colors.danger} />
              <Text style={styles.logoutText}>Log out</Text>
            </>
          )}
        </Pressable>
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
    padding: spacing.lg,
  },
  eyebrow: {
    marginTop: spacing.md,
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
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  profileHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
  },
  profileIdentity: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  email: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  editButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  editText: {
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  passwordHeading: {
    marginBottom: spacing.md,
    color: colors.primaryBright,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  cancelButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  cancelText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  saveButton: {
    minHeight: 48,
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  saveText: {
    color: colors.background,
    fontSize: fontSizes.sm,
    fontWeight: '800',
  },
  historyButton: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  historyIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  historyText: {
    flex: 1,
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  infoBanner: {
    marginBottom: spacing.md,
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
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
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
  buttonDisabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
  },
});
