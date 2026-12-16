import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ApiError } from '@/api/client';
import { colors, fontSizes, spacing } from '@/constants/theme';
import type { ValidationErrors } from '@/types';

interface PlaylistFormValues {
  name: string;
  description: string;
}

interface PlaylistFormModalProps {
  visible: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialDescription?: string | null;
  onClose: () => void;
  onSubmit: (values: PlaylistFormValues) => Promise<void>;
}

export function PlaylistFormModal({
  visible,
  title,
  submitLabel,
  initialName = '',
  initialDescription = '',
  onClose,
  onSubmit,
}: PlaylistFormModalProps) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? '');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setDescription(initialDescription ?? '');
      setErrors({});
      setFormError(null);
    }
  }, [initialDescription, initialName, visible]);

  const submit = async () => {
    setIsSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      await onSubmit({ name: name.trim(), description: description.trim() });
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const fieldErrors = error.errors ?? {};
        setErrors(fieldErrors);
        const hasVisibleFieldError = Boolean(fieldErrors.name?.length || fieldErrors.description?.length);
        if (!hasVisibleFieldError) {
          setFormError(error.message);
        }
      } else {
        setFormError(error instanceof Error ? error.message : 'Unable to save this playlist.');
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <ScrollView
          contentContainerStyle={styles.modalScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.title}>{title}</Text>

            {formError ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Name</Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                clearError('name');
              }}
              maxLength={100}
              placeholder="Playlist name"
              placeholderTextColor={colors.muted}
              autoFocus
              style={[styles.input, errors.name?.length ? styles.inputError : null]}
            />
            {errors.name?.[0] ? <Text style={styles.fieldError}>{errors.name[0]}</Text> : null}

            <Text style={[styles.label, styles.descriptionLabel]}>Description (optional)</Text>
            <TextInput
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                clearError('description');
              }}
              maxLength={255}
              placeholder="Add a short description"
              placeholderTextColor={colors.muted}
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.descriptionInput,
                errors.description?.length ? styles.inputError : null,
              ]}
            />
            {errors.description?.[0] ? (
              <Text style={styles.fieldError}>{errors.description[0]}</Text>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={onClose}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={submit}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && !isSubmitting && styles.pressed,
                  isSubmitting && styles.disabled,
                ]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <Text style={styles.submitText}>{submitLabel}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    backgroundColor: colors.surfaceRaised,
  },
  title: {
    marginBottom: spacing.lg,
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '800',
  },
  label: {
    marginBottom: spacing.xs,
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  descriptionLabel: {
    marginTop: spacing.md,
  },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: fontSizes.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  descriptionInput: {
    minHeight: 90,
    paddingTop: spacing.md,
  },
  fieldError: {
    marginTop: spacing.xs,
    color: colors.danger,
    fontSize: fontSizes.xs,
    lineHeight: 18,
  },
  errorBanner: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  cancelButton: {
    minWidth: 88,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  cancelText: {
    color: colors.muted,
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  submitButton: {
    minWidth: 112,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  submitText: {
    color: colors.background,
    fontSize: fontSizes.sm,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.72,
  },
});
