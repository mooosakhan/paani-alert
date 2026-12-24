import { FILLED_ICONS, ICONS, textOn } from "@paani/shared";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { createContext, use, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Mask, Path, Rect } from "react-native-svg";
import { useLang, useT } from "@/lib/i18n";

// Rang wahi jo website ke globals.css mein hain. Laal sirf kharab ya late cheez ke liye.
export const C = {
  ink: "#101418", muted: "#66707A", page: "#EEF0F2", night: "#14181C", field: "#F3F4F6", soft: "#F9F9F9", edge: "#EBEDEF", off: "#DFE3E6", dot: "#D3D9DE", dash: "#93A3AE", white: "#FFFFFF",
  broken: "#D91C33", brokenBg: "#FEF1F2", repair: "#7D5200", repairBg: "#FFF2D3", fixed: "#0B7468", fixedBg: "#DDF3EF",
};
export const BLUE = "#2459F2";
// Organization ke rang ka halka roop
export function tint(hex: string, share = 0.13) {
  const n = parseInt(hex.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(255 - (255 - ((n >> s) & 255)) * share).toString(16).padStart(2, "0")).join("")}`;
}

const Brand = createContext(BLUE);
export const BrandProvider = ({ color, children }: { color: string; children: ReactNode }) => <Brand value={color}>{children}</Brand>;
export const useBrand = () => use(Brand);

export const FONT = { 400: "DMSans_400Regular", 500: "DMSans_500Medium", 600: "DMSans_600SemiBold" } as const;
type TProps = TextProps & { size?: number; weight?: keyof typeof FONT; color?: string; center?: boolean; tight?: boolean };
export function Txt({ size = 17, weight = 400, color = C.ink, center, tight, style, ...rest }: TProps) {
  const { lang } = useLang();
  // Urdu aur Sindhi ke huroof DM Sans mein nahi: phone ka apna font, aur zyada unchi line
  const look: TextStyle = lang && lang !== "en"
    ? { fontSize: size * 0.94, lineHeight: size * 1.65, fontWeight: `${weight}` }
    : { fontFamily: FONT[weight], fontSize: size, lineHeight: Math.round(size * (tight ? 1.08 : 1.42)), letterSpacing: size * (tight ? -0.04 : -0.008) };
  return <Text style={[look, { color }, center && { textAlign: "center" }, style]} {...rest} />;
}
// Har screen ki bari surkhi
export const Title = (props: TProps) => <Txt accessibilityRole="header" size={36} weight={500} tight {...props} />;

// Pani ka nal website par nahi, is liye yahin
const PATHS = { ...ICONS, tap: "M3.5 18.5V10a2 2 0 0 1 2-2h7a6 6 0 0 1 6 6v1.5h-4V14a2 2 0 0 0-2-2H7.500v6.500zM9.500 8V4.500M6.500 4.500h6" };
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, size = 22, color = C.ink, stroke = 1.5 }: { name: IconName; size?: number; color?: string; stroke?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <Path d={PATHS[name]} />
  </Svg>
);
export const FilledIcon = ({ name, size = 22, color }: { name: keyof typeof FILLED_ICONS; size?: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Path d={FILLED_ICONS[name]} /></Svg>
);

export const LogoMark = ({ size = 26, color = C.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Mask id="a"><Rect width="24" height="24" fill="#fff" /><Circle cx="17.2" cy="7.4" r="4.7" fill="#000" /></Mask>
    <Path d="M10.8 1.8c4.9 5.6 7.7 9.4 7.7 13a7.7 7.7 0 0 1-15.4 0c0-3.600 2.800-7.400 7.700-13z" fill={color} mask="url(#a)" />
    <Circle cx="17.2" cy="7.4" r="3.2" fill={C.broken} />
  </Svg>
);
export const Logo = ({ size = 21 }: { size?: number }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
    <LogoMark size={size * 1.2} />
    <Text style={{ fontFamily: FONT[600], fontSize: size, color: C.white, letterSpacing: -size * 0.035 }}>Paani Alert</Text>
  </View>
);

const CLOUD = { big: [require("../assets/cloud.webp"), 631 / 1100], small: [require("../assets/cloud-small.webp"), 482 / 700] } as const;
type Spot = { small?: boolean; width: number; left?: number; right?: number; top?: number; bottom?: number };
export const Cloud = ({ small, width, ...at }: Spot) => {
  const [source, ratio] = CLOUD[small ? "small" : "big"];
  return <Image source={source} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: "absolute", width, height: width * ratio, pointerEvents: "none" }, at]} />;
};
// Neela aasman aur badal: khulne wali screen, zaban, aur location
export const Sky = ({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flex: 1, backgroundColor: BLUE, overflow: "hidden" }, style]}>
    <StatusBar style="light" />
    <Cloud width={420} left={-96} top={-92} />
    {children}
  </View>
);
export function Splash() {
  return (
    <Sky style={{ alignItems: "center", justifyContent: "center" }}>
      <Cloud small width={236} left={214} top={176} />
      <Cloud width={540} left={-70} bottom={-86} />
      <Logo size={40} />
    </Sky>
  );
}
// Neeche tairta hua safed khana
export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[{ backgroundColor: C.white, borderRadius: 36, marginHorizontal: 12, marginBottom: Math.max(12, bottom), padding: 16 }, style]}>{children}</View>;
}

export function Button({ children, onPress, kind = "primary", disabled, icon, style }: {
  children: string; onPress: () => void; kind?: "primary" | "soft"; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  const brand = useBrand();
  const color = disabled ? C.muted : kind === "primary" ? textOn(brand) : C.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [
        s.button, kind === "primary" ? { backgroundColor: disabled ? C.off : brand } : { backgroundColor: C.soft, borderWidth: 1, borderColor: C.edge },
        pressed && { opacity: 0.85 }, style,
      ]}>
      {icon && <Icon name={icon} size={21} color={color} />}
      <Txt weight={500} color={color} numberOfLines={1}>{children}</Txt>
    </Pressable>
  );
}
export function TextButton({ children, onPress, color = C.ink, underline }: { children: string; onPress: () => void; color?: string; underline?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 5 }}>
      <Txt size={15} weight={500} color={color} style={underline && { textDecorationLine: "underline" }}>{children}</Txt>
    </Pressable>
  );
}
export const Round = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.round, pressed && { opacity: 0.8 }]}><Icon name={icon} /></Pressable>
);
// Rang bhare daire mein icon
export const Dot = ({ icon, size = 48, icon2 = 20, back = C.night, color = C.white, stroke }: { icon: IconName; size?: number; icon2?: number; back?: string; color?: string; stroke?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: back, alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={icon2} color={color} stroke={stroke} /></View>
);

export const ErrorText = ({ children }: { children?: string | null }) =>
  children ? <View accessibilityRole="alert" style={[s.note, { backgroundColor: C.brokenBg }]}><Txt size={15} weight={500} color={C.broken}>{children}</Txt></View> : null;
export const Note = ({ children, tone = "repair" }: { children: string; tone?: "repair" | "fixed" }) => (
  <View style={[s.note, { backgroundColor: tone === "fixed" ? C.fixedBg : C.repairBg }]}><Txt size={15} weight={500} color={C[tone]}>{children}</Txt></View>
);
const TONES = { quiet: [C.ink, C.field], white: [C.ink, C.white], repair: [C.repair, C.repairBg], fixed: [C.fixed, C.fixedBg], broken: [C.broken, C.brokenBg], late: [C.white, C.broken] } as const;
export const Tag = ({ children, tone = "quiet", big }: { children: string; tone?: keyof typeof TONES; big?: boolean }) => (
  <View style={{ alignSelf: "flex-start", minHeight: big ? 34 : 28, justifyContent: "center", borderRadius: 17, paddingHorizontal: big ? 14 : 11, backgroundColor: TONES[tone][1] }}>
    <Txt size={big ? 14 : 13} weight={500} color={TONES[tone][0]} numberOfLines={1}>{children}</Txt>
  </View>
);
export const SampleTag = () => <Tag tone="repair" big>{useT()("Sample data")}</Tag>;

// Baqi waqt ki lakeerein. Late ho to sab laal.
export function TimeTicks({ createdAt, dueAt, now, count = 48, height = 20 }: { createdAt: string; dueAt: string; now: number; count?: number; height?: number }) {
  const brand = useBrand();
  const left = Date.parse(dueAt) - now;
  const late = left <= 0;
  const on = late ? count : Math.min(count, Math.max(1, Math.round((left / (Date.parse(dueAt) - Date.parse(createdAt))) * count)));
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", justifyContent: "space-between", height }}>
      {Array.from({ length: count }, (_, i) => <View key={i} style={{ width: 3, borderRadius: 3, backgroundColor: i >= on ? "#DDE2E6" : late ? C.broken : brand }} />)}
    </View>
  );
}

export const Label = ({ children }: { children: string }) => <Txt size={14} weight={500} style={{ paddingLeft: 4 }}>{children}</Txt>;
type FieldProps = TextInputProps & { label: string; secret?: boolean };
export function Field({ label, secret, style, ...input }: FieldProps) {
  const [hidden, setHidden] = useState(true);
  const t = useT();
  return (
    <View style={{ gap: 7 }}>
      <Label>{label}</Label>
      <View>
        <TextInput accessibilityLabel={label} placeholderTextColor="#6D767E" secureTextEntry={!!secret && hidden} style={[s.input, secret && { paddingRight: 58 }, input.multiline && s.area, style]} {...input} />
        {secret && (
          <Pressable accessibilityRole="button" accessibilityLabel={t(hidden ? "Show password" : "Hide password")} onPress={() => setHidden(!hidden)} style={s.eye}>
            <Icon name="eye" size={21} color={hidden ? C.muted : C.ink} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export const Chip = ({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={[s.chip, on && { backgroundColor: C.night }]}>
    <Txt size={15} weight={500} color={on ? C.white : C.ink}>{children}</Txt>
  </Pressable>
);

// Login wali screens: upar bari surkhi, neeche safed sheet
export function AuthScreen({ title, text, onBack, children, foot }: { title: string; text: string; onBack: () => void; children: ReactNode; foot?: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  const t = useT();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: top }} bounces={false}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 16 }}>
          <Round icon="back" label={t("Back")} onPress={onBack} />
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: BLUE, alignItems: "center", justifyContent: "center" }}><LogoMark /></View>
        </View>
        <View style={{ paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20, gap: 8 }}>
          <Title>{title}</Title>
          <Txt size={16} color={C.muted}>{text}</Txt>
        </View>
        <View style={[s.sheet, { paddingBottom: bottom + 18 }]}>
          {children}
          {foot && <View style={{ marginTop: "auto", gap: 10, paddingTop: 14 }}>{foot}</View>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Onboarding aur Pending: badalon wala neela khana, mitti ki cheez, bari line, neeche button
const CLOUDS: Record<number, [Spot, Spot]> = {
  1: [{ small: true, width: 236, left: -74, bottom: -44 }, { small: true, width: 220, right: -92, top: 44 }],
  2: [{ small: true, width: 246, right: -86, bottom: -40 }, { small: true, width: 216, left: -104, top: 62 }],
  3: [{ width: 330, left: -64, bottom: -70 }, { small: true, width: 210, right: -96, top: 58 }],
};
export function PosterScreen({ image, alt, step, title, text, children }: { image: number; alt: string; step?: number; title: string; text: string; children: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  const [one, two] = CLOUDS[step ?? 1];
  return (
    <View style={{ flex: 1, backgroundColor: C.white, paddingTop: top }}>
      <View style={{ flexGrow: 1000, flexShrink: 1, flexBasis: 0, minHeight: 200, maxHeight: 452, margin: 12, marginBottom: 0, borderRadius: 36, backgroundColor: BLUE, overflow: "hidden", alignItems: "center", paddingTop: 24 }}>
        <Cloud {...one} />
        <Cloud {...two} />
        <Logo />
        <Image source={image} accessibilityLabel={alt} contentFit="contain" style={{ flex: 1, width: 330, marginTop: 14, marginBottom: 34 }} />
      </View>
      <View style={{ flexGrow: 1, alignItems: "center", paddingHorizontal: 16, paddingTop: step ? 22 : 28, paddingBottom: bottom + 18 }}>
        {step && (
          <View accessible accessibilityLabel={`Step ${step} of 3`} style={{ flexDirection: "row", gap: 6, marginBottom: 20 }}>
            {[1, 2, 3].map((i) => <View key={i} style={{ width: i === step ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? C.night : C.dot }} />)}
          </View>
        )}
        <Title size={step ? 34 : 32} center>{title}</Title>
        <Txt size={16} color={C.muted} center style={{ marginTop: 12, marginBottom: 28, maxWidth: 300 }}>{text}</Txt>
        <View style={{ marginTop: "auto", alignSelf: "stretch", gap: 10 }}>{children}</View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  button: { minHeight: 58, borderRadius: 29, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 24 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  note: { borderRadius: 22, paddingHorizontal: 20, paddingVertical: 13 },
  input: { height: 54, borderRadius: 27, paddingHorizontal: 20, fontSize: 16, color: C.ink, backgroundColor: C.field, fontFamily: FONT[400] },
  area: { height: undefined, minHeight: 90, borderRadius: 22, paddingTop: 15, paddingBottom: 15, textAlignVertical: "top" },
  eye: { position: "absolute", right: 4, top: 3, width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  chip: { minHeight: 44, borderRadius: 22, backgroundColor: C.field, paddingHorizontal: 17, justifyContent: "center" },
  sheet: { flexGrow: 1, backgroundColor: C.white, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 16, paddingTop: 26, gap: 14 },
});
