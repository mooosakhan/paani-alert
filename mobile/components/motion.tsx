import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

// Saari harkat isi file mein. Phone mein "Reduce motion" on ho to cheezein seedhi aa jati hain, sirf spinner ghoomta hai.
const native = Platform.OS !== "web";
let still = false;
const hearers = new Set<() => void>();
const setStill = (on: boolean) => ((still = on), hearers.forEach((h) => h()));
AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
const hear = (h: () => void) => (hearers.add(h), () => void hearers.delete(h));
export const useStill = () => useSyncExternalStore(hear, () => still, () => false);

const useValue = (start: number) => useState(() => new Animated.Value(start))[0];

export function Spinner({ size = 21, color }: { size?: number; color: string }) {
  const turn = useValue(0);
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [turn]);
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round">
        <Circle cx={12} cy={12} r={9} opacity={0.25} />
        <Path d="M12 3a9 9 0 0 1 9 9" />
      </Svg>
    </Animated.View>
  );
}

// Skeleton ke saare tukre aik sath halke aur gehre hote hain, is liye aik hi value
const pulse = new Animated.Value(1);
let beating: Animated.CompositeAnimation | null = null;
let bones = 0;
export function Bone({ style }: { style?: StyleProp<ViewStyle> }) {
  const quiet = useStill();
  useEffect(() => {
    if (quiet) return;
    bones += 1;
    if (!beating) {
      const go = (toValue: number) => Animated.timing(pulse, { toValue, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: native });
      beating = Animated.loop(Animated.sequence([go(0.55), go(1)]));
      beating.start();
    }
    return () => {
      bones -= 1;
      if (bones > 0) return;
      beating?.stop();
      beating = null;
      pulse.setValue(1);
    };
  }, [quiet]);
  return <Animated.View style={[{ height: 14, borderRadius: 14, backgroundColor: "#DCE1E6", opacity: pulse }, style]} />;
}

// Zara neeche se upar aata hai. when: sirf tab jab bande ne intezar kiya ho, warna har dafa hilta hua lagta hai.
export function Rise({ children, when = true, delay = 0, from = 12, style }: { children?: ReactNode; when?: boolean; delay?: number; from?: number; style?: StyleProp<ViewStyle> }) {
  const [move] = useState(when && !still);
  const at = useValue(move ? 0 : 1);
  useEffect(() => {
    if (!move) return;
    const go = Animated.timing(at, { toValue: 1, duration: 340, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    go.start();
    return () => go.stop();
  }, [at, delay, move]);
  if (!move) return <View style={style}>{children}</View>;
  return <Animated.View style={[style, { opacity: at, transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>{children}</Animated.View>;
}

// Foran aa jane wali cheez ka loader na jhapke: thori der baad nazar aata hai
export function Late({ children, after = 180, style }: { children: ReactNode; after?: number; style?: StyleProp<ViewStyle> }) {
  const at = useValue(0);
  useEffect(() => {
    const go = Animated.timing(at, { toValue: 1, duration: 200, delay: after, useNativeDriver: native });
    go.start();
    return () => go.stop();
  }, [after, at]);
  return <Animated.View style={[style, { opacity: at }]}>{children}</Animated.View>;
}

const DROP = "M10.8 1.8c4.9 5.6 7.7 9.4 7.7 13a7.7 7.7 0 0 1-15.4 0c0-3.600 2.800-7.400 7.700-13z";
const Drop = ({ size, color }: { size: number; color: string }) => <Svg width={size} height={size} viewBox="-1.200 0 24 24"><Path d={DROP} fill={color} /></Svg>;

// Hamara apna qatra jo paani se bharta hai (website ke DropLoader jaisa)
export function FillingDrop({ size = 64, color, back }: { size?: number; color: string; back: string }) {
  const quiet = useStill();
  const level = useValue(0);
  useEffect(() => {
    if (quiet) return level.setValue(0.5);
    const go = (toValue: number, duration: number, delay = 0) => Animated.timing(level, { toValue, duration, delay, easing: Easing.inOut(Easing.quad), useNativeDriver: native });
    level.setValue(0);
    const loop = Animated.loop(Animated.sequence([go(1, 1100), go(0, 700, 200)]));
    loop.start();
    return () => loop.stop();
  }, [level, quiet]);
  // Khirki upar uthti hai aur andar wala qatra utna hi neeche: qatra apni jagah, paani charhta hua
  const down = level.interpolate({ inputRange: [0, 1], outputRange: [size * 0.92, 0] });
  const up = level.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.92, 0] });
  return (
    <View style={{ width: size, height: size }}>
      <Drop size={size} color={back} />
      <Animated.View style={{ position: "absolute", inset: 0, overflow: "hidden", transform: [{ translateY: down }] }}>
        <Animated.View style={{ transform: [{ translateY: up }] }}><Drop size={size} color={color} /></Animated.View>
      </Animated.View>
    </View>
  );
}

// Onboarding ke nuqte: chuna hua lamba ho jata hai
export function StepDots({ step, count, on, off }: { step: number; count: number; on: string; off: string }) {
  const at = useValue(step);
  useEffect(() => {
    if (still) return at.setValue(step);
    const go = Animated.timing(at, { toValue: step, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    go.start();
    return () => go.stop();
  }, [at, step]);
  return Array.from({ length: count }, (_, i) => {
    const near = (outputRange: [number, number, number] | [string, string, string]) => at.interpolate({ inputRange: [i, i + 1, i + 2], outputRange: outputRange as number[], extrapolate: "clamp" });
    return <Animated.View key={i} style={{ width: near([8, 26, 8]), height: 8, borderRadius: 4, backgroundColor: near([off, on, off]) }} />;
  });
}
