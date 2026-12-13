import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/theme';

interface GroupDialogProps {
  title: string;
  onClose: () => void;
  closeDisabled?: boolean; // true while a request runs, so the dialog cannot vanish mid-request
  children: ReactNode;
}

// The window that group screens open in: a title, scrollable content and a close button.
export function GroupDialog({ title, onClose, closeDisabled = false, children }: GroupDialogProps) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            disabled={closeDisabled}
            onPress={onClose}
            style={styles.close}
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  scroll: { flexShrink: 1 },
  content: { gap: spacing.md },
  close: { alignSelf: 'flex-end', padding: spacing.sm },
  closeText: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
});
