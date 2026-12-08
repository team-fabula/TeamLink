import { useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';

import { colors, fontSize, radius, shadow, spacing } from '@/theme';

export type AuthMode = 'login' | 'register';

const TABS: { mode: AuthMode; label: string; href: Href }[] = [
  { mode: 'login', label: 'Sign in', href: '/login' },
  { mode: 'register', label: 'Create account', href: '/register' },
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// How far the highlight must be dragged, as a share of its full travel, to count as a choice.
// Lower = lighter swipe. 0.5 would mean dragging it all the way to the middle.
const SWITCH_AT = 0.2;
// A flick faster than this (pixels per millisecond) switches no matter how short it was.
const FLICK_SPEED = 0.3;

// The sign in / create account switch. Tap a side, or drag the highlight across and let go.
export function AuthTabs({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [hovered, setHovered] = useState<AuthMode | null>(null);

  // 0 = sign in is selected, 1 = create account is. The highlight and the labels follow it.
  const [progress] = useState(() => new Animated.Value(mode === 'register' ? 1 : 0));
  const dragStart = useRef(0); // where the highlight was when the finger went down
  const travel = useRef(0); // how far the highlight can move, measured once laid out
  const dragging = useRef(false); // true during a drag, so the tab under the finger ignores the press

  // Slide the highlight to a tab, then open that page. The new page starts with the
  // highlight already in place, so the move looks like one smooth motion.
  const select = useCallback(
    (target: AuthMode) => {
      Animated.timing(progress, {
        toValue: target === 'register' ? 1 : 0,
        duration: 180,
        useNativeDriver: false, // `left` in percent cannot run on the native driver
      }).start(({ finished }) => {
        if (finished && target !== mode) {
          router.replace(TABS.find((tab) => tab.mode === target)!.href);
        }
      });
    },
    [mode, progress, router],
  );

  const panResponder = useMemo(() => {
    // Let go (or the system cancels the drag): settle on whichever side is closer.
    const settle = (_: GestureResponderEvent, drag: PanResponderGestureState) => {
      const moved = drag.dx / travel.current; // share of full travel, negative = leftwards
      const startedOnRegister = dragStart.current > 0.5;
      const crossed = startedOnRegister ? moved < -SWITCH_AT : moved > SWITCH_AT;
      // A quick flick counts as a choice even if it was short.
      const flicked = Math.abs(drag.vx) > FLICK_SPEED;
      const toRegister = flicked ? drag.vx > 0 : startedOnRegister !== crossed;
      select(toRegister ? 'register' : 'login');
      // The press on the tab under the finger arrives just after this, so keep ignoring it briefly.
      setTimeout(() => {
        dragging.current = false;
      }, 50);
    };

    // The refs are only read inside the touch handlers below, never while rendering.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      // Only take over once the finger moves sideways, so plain taps still reach the tabs.
      onMoveShouldSetPanResponder: (_, drag) =>
        Math.abs(drag.dx) > 6 && Math.abs(drag.dx) > Math.abs(drag.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true;
        setHovered(null);
        progress.stopAnimation((value) => {
          dragStart.current = value;
        });
      },
      onPanResponderMove: (_, drag) => {
        if (travel.current > 0) {
          progress.setValue(clamp(dragStart.current + drag.dx / travel.current));
        }
      },
      onPanResponderRelease: settle,
      onPanResponderTerminate: settle,
    });
  }, [progress, select]);

  return (
    <View style={styles.track} {...panResponder.panHandlers}>
      <View
        style={styles.thumbArea}
        onLayout={(event) => {
          travel.current = event.nativeEvent.layout.width / 2;
        }}
      >
        <Animated.View
          style={[
            styles.thumb,
            { left: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '50%'] }) },
          ]}
        />
      </View>

      {TABS.map((tab) => {
        const active = tab.mode === mode;
        const labelColor = progress.interpolate({
          inputRange: [0, 1],
          outputRange:
            tab.mode === 'login'
              ? [colors.text, colors.textMuted]
              : [colors.textMuted, colors.text],
        });
        return (
          <Pressable
            key={tab.mode}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!dragging.current) select(tab.mode);
            }}
            onHoverIn={() => {
              if (!dragging.current) setHovered(tab.mode);
            }}
            onHoverOut={() => setHovered(null)}
            style={[styles.tab, !active && hovered === tab.mode && styles.tabHovered]}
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
  tabHovered: { backgroundColor: colors.hover },
  label: { fontSize: fontSize.md, fontWeight: '600' },
});
