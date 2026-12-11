import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native';

// How far the highlight must be dragged, as a share of its full travel, to count as a choice.
// Lower = lighter swipe. 0.5 would mean dragging it all the way to the middle.
const SWITCH_AT = 0.2;
// A flick faster than this (pixels per millisecond) switches no matter how short it was.
const FLICK_SPEED = 0.3;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

type Side = 0 | 1; // 0 = left option, 1 = right option

interface Options {
  selected: Side; // the option that is chosen right now
  disabled: boolean; // ignore taps and drags, for example while a request is running
  // Called once the highlight has slid onto the other option. Pass a stable function (useCallback).
  onChange: (next: Side) => void;
}

// The behaviour of a two-option switch whose highlight slides. Three parts work together:
//   1. `progress` is a number from 0 to 1 that says where the highlight is.
//   2. `slideTo` animates `progress` to a side and then calls `onChange`.
//   3. The drag handlers move `progress` with the finger and, on release, pick the nearer side.
export function useSlidingSwitch({ selected, disabled, onChange }: Options) {
  const [progress] = useState(() => new Animated.Value(selected));
  const dragStart = useRef(0); // where the highlight was when the finger went down
  const travel = useRef(0); // how far the highlight can move, in pixels
  const dragging = useRef(false); // true during a drag, so the tab under the finger ignores the press

  const slideTo = useCallback(
    (next: Side) => {
      Animated.timing(progress, {
        toValue: next,
        duration: 180,
        useNativeDriver: false, // `left` in percent cannot run on the native driver
      }).start(({ finished }) => {
        if (finished && next !== selected) onChange(next);
      });
    },
    [progress, selected, onChange],
  );

  const panResponder = useMemo(() => {
    // Let go (or the system cancels the drag): settle on whichever side is closer.
    const settle = (_: GestureResponderEvent, drag: PanResponderGestureState) => {
      const moved = drag.dx / travel.current; // share of full travel, negative = leftwards
      const startedOnRight = dragStart.current > 0.5;
      const crossed = startedOnRight ? moved < -SWITCH_AT : moved > SWITCH_AT;
      // A quick flick counts as a choice even if it was short.
      const flicked = Math.abs(drag.vx) > FLICK_SPEED;
      const toRight = flicked ? drag.vx > 0 : startedOnRight !== crossed;
      slideTo(toRight ? 1 : 0);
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
        !disabled && Math.abs(drag.dx) > 6 && Math.abs(drag.dx) > Math.abs(drag.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true;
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
  }, [disabled, progress, slideTo]);

  return {
    progress,
    panHandlers: panResponder.panHandlers,
    // Put on the area the highlight moves in: it needs to know how far it can travel.
    onLayout: (event: LayoutChangeEvent) => {
      travel.current = event.nativeEvent.layout.width / 2;
    },
    // For a tap on an option.
    press: (next: Side) => {
      if (!disabled && !dragging.current) slideTo(next);
    },
  };
}
