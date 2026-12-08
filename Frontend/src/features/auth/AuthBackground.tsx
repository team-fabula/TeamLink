import { StyleSheet, View } from 'react-native';

import { glow } from '@/theme';

// Fixed positions, so the background looks the same every time the page is shown.
// left/top are percentages of the screen, size is in pixels.
const ORBS = [
  { color: glow.blue, alpha: 0.35, size: 620, left: '-10%', top: '-18%' },
  { color: glow.crimson, alpha: 0.22, size: 460, left: '70%', top: '55%' },
  { color: glow.blue, alpha: 0.22, size: 400, left: '74%', top: '-14%' },
  { color: glow.orange, alpha: 0.14, size: 260, left: '10%', top: '62%' },
  { color: glow.crimson, alpha: 0.12, size: 220, left: '34%', top: '4%' },
] as const;

// Small dots scattered between the glows.
const DOTS = [
  { size: 6, alpha: 0.35, left: '14%', top: '24%' },
  { size: 4, alpha: 0.25, left: '22%', top: '78%' },
  { size: 8, alpha: 0.18, left: '38%', top: '90%' },
  { size: 5, alpha: 0.3, left: '58%', top: '12%' },
  { size: 4, alpha: 0.22, left: '66%', top: '30%' },
  { size: 7, alpha: 0.2, left: '82%', top: '44%' },
  { size: 5, alpha: 0.3, left: '90%', top: '80%' },
  { size: 4, alpha: 0.25, left: '6%', top: '46%' },
  { size: 6, alpha: 0.15, left: '48%', top: '70%' },
] as const;

// Decoration only: sits behind the page and never takes taps or clicks.
export function AuthBackground() {
  return (
    <View style={styles.fill}>
      {ORBS.map((orb, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            left: orb.left,
            top: orb.top,
            width: orb.size,
            height: orb.size,
            borderRadius: orb.size / 2,
            // A circle that is solid in the middle and fades to nothing, so there is no hard edge.
            backgroundImage: `radial-gradient(circle, rgba(${orb.color}, ${orb.alpha}) 0%, rgba(${orb.color}, 0) 65%)`,
          }}
        />
      ))}
      {DOTS.map((dot, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            left: dot.left,
            top: dot.top,
            width: dot.size,
            height: dot.size,
            borderRadius: dot.size / 2,
            backgroundColor: `rgba(255, 255, 255, ${dot.alpha})`,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
});
