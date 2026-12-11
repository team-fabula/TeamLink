import { useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { colors, fontSize, radius, shadow, spacing } from '@/theme';

import { useSlidingSwitch } from './useSlidingSwitch';

export type AuthMode = 'login' | 'register';

const TABS: { mode: AuthMode; side: 0 | 1; label: string; href: Href }[] = [
  { mode: 'login', side: 0, label: 'Sign in', href: '/login' },
  { mode: 'register', side: 1, label: 'Create account', href: '/register' },
];

// The sign in / create account switch. Tap a side, or drag the highlight across and let go.
// The sliding and dragging live in useSlidingSwitch; this file only draws the switch.
export function AuthTabs({ mode, disabled }: { mode: AuthMode; disabled: boolean }) {
  const router = useRouter();
  const selected = mode === 'register' ? 1 : 0;

  // The highlight has slid over, so now open the matching page.
  const openPage = useCallback(
    (side: 0 | 1) => {
      const tab = TABS[side];
      if (tab) router.replace(tab.href);
    },
    [router],
  );
  const { progress, panHandlers, onLayout, press } = useSlidingSwitch({
    selected,
    disabled,
    onChange: openPage,
  });

  return (
    <View style={[styles.track, disabled && styles.disabled]} {...panHandlers}>
      <View style={styles.thumbArea} onLayout={onLayout}>
        <Animated.View
          style={[
            styles.thumb,
            { left: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '50%'] }) },
          ]}
        />
      </View>

      {TABS.map((tab) => {
        // The label of the side the highlight is moving towards turns bright as it arrives.
        const labelColor = progress.interpolate({
          inputRange: [0, 1],
          outputRange:
            tab.side === 0 ? [colors.text, colors.textMuted] : [colors.textMuted, colors.text],
        });
        return (
          <Pressable
            key={tab.mode}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab.side === selected, disabled }}
            disabled={disabled}
            onPress={() => press(tab.side)}
            style={styles.tab}
          >
            <Animated.Text style={[styles.label, { color: labelColor }]}>{tab.label}</Animated.Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Two equal buttons in a grooved track, with one highlight sliding between them.
  track: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.sm + spacing.xs,
    backgroundColor: colors.track,
    userSelect: 'none', // on the web a drag across the labels would otherwise select their text
  },
  disabled: { opacity: 0.6 },
  // Same size as the area inside the track's padding, so the highlight lines up with the tabs.
  thumbArea: {
    position: 'absolute',
    top: spacing.xs,
    bottom: spacing.xs,
    left: spacing.xs,
    right: spacing.xs,
    pointerEvents: 'none',
  },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    borderRadius: radius.sm,
    backgroundColor: colors.tabActive,
    boxShadow: shadow.raised,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    borderRadius: radius.sm,
  },
  label: { fontSize: fontSize.md, fontWeight: '600' },
});
