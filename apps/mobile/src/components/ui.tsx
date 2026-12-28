import type { ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, radius } from "@/lib/theme";

export function Screen({ children, center = false }: { children: ReactNode; center?: boolean }) {
  const inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        style={s.fill}
        contentContainerStyle={[s.screen, { paddingTop: inset.top + 24, paddingBottom: inset.bottom + 24 }, center && s.center]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.column}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Loading() {
  return (
    <View style={[s.fill, s.middle]}>
      <ActivityIndicator color={color.brandText} size="large" accessibilityLabel="Loading" />
    </View>
  );
}

export function Heading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <View style={s.heading}>
      <Text style={s.h1} accessibilityRole="header">{children}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  );
}

export function Body({ children, center = false }: { children: ReactNode; center?: boolean }) {
  return <Text style={[s.sub, center && s.textCenter]}>{children}</Text>;
}

export function Field({ label, code = false, ...input }: { label: string; code?: boolean } & TextInputProps) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={color.muted} selectionColor={color.brandText} style={[s.input, code && s.code, input.multiline && s.multiline]} {...input} />
    </View>
  );
}

export function Button({ children, onPress, disabled = false, variant = "primary" }: { children: string; onPress: () => void; disabled?: boolean; variant?: "primary" | "secondary" | "ghost" }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, variant === "primary" && s.primary, variant === "secondary" && s.secondary, pressed && (variant === "primary" ? s.primaryPressed : s.pressed), disabled && s.disabled]}
    >
      <Text style={[s.buttonText, variant !== "primary" && { color: color.brandText }]}>{children}</Text>
    </Pressable>
  );
}

export function Checkbox({ checked, onChange, label, children }: { checked: boolean; onChange: (v: boolean) => void; label: string; children: ReactNode }) {
  return (
    <View style={s.checkRow}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={() => onChange(!checked)} hitSlop={12} style={[s.box, checked && s.boxOn]}>
        {checked ? <Text style={s.tick}>✓</Text> : null}
      </Pressable>
      <Text style={[s.sub, s.fill]}>{children}</Text>
    </View>
  );
}

export function LinkText({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Text accessibilityRole="link" onPress={onPress} style={s.link}>
      {children}
    </Text>
  );
}

export function BackButton({ onPress, disabled = false }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={disabled} onPress={onPress} hitSlop={10} style={({ pressed }) => [s.back, pressed && s.pressed]}>
      <Text style={s.backText}>‹ Back</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <View style={s.segments} accessibilityRole="tablist">
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)} style={[s.segment, o.value === value && s.segmentOn]}>
          <Text style={[s.segmentText, o.value === value && { color: color.onBrand }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A tappable line: a title, what it is, and what tapping does. */
export function Row({ title, sub, action, onPress, disabled = false }: { title: string; sub?: string; action: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, sub, action].filter(Boolean).join(", ")} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.row, pressed && s.pressed]}>
      <View style={s.fill}>
        <Text style={s.rowTitle}>{title}</Text>
        {sub ? <Text style={s.rowSub}>{sub}</Text> : null}
      </View>
      <Text style={s.rowAction}>{action}</Text>
    </Pressable>
  );
}

export function Label({ children }: { children: string }) {
  return <Text style={s.section} accessibilityRole="header">{children}</Text>;
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <View style={s.track} accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={[s.bar, { width: `${Math.round(value * 100)}%` }]} />
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <View style={s.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={s.errorText}>{children}</Text>
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <Text style={s.cardTitle}>{children}</Text>;
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  middle: { alignItems: "center", justifyContent: "center", backgroundColor: color.page },
  screen: { flexGrow: 1, paddingHorizontal: 24, backgroundColor: color.page },
  center: { justifyContent: "center" },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  heading: { marginBottom: 28, gap: 8 },
  h1: { color: color.ink, fontSize: 30, lineHeight: 36, fontWeight: "800" },
  sub: { color: color.muted, fontSize: 16, lineHeight: 23 },
  textCenter: { textAlign: "center" },
  field: { marginBottom: 18, gap: 8 },
  label: { color: color.ink, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 52, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, color: color.ink, fontSize: 17, paddingHorizontal: 16 },
  multiline: { minHeight: 96, paddingTop: 14, paddingBottom: 14, textAlignVertical: "top" },
  code: { textAlign: "center", fontSize: 24, letterSpacing: 6 },
  button: { minHeight: 52, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, marginTop: 8 },
  primary: { backgroundColor: color.brand },
  primaryPressed: { backgroundColor: color.brandPressed },
  secondary: { borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
  buttonText: { color: color.onBrand, fontSize: 16, fontWeight: "700" },
  checkRow: { flexDirection: "row", gap: 12, marginBottom: 18 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: color.muted, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: color.brand, borderColor: color.brandText },
  tick: { color: color.onBrand, fontSize: 15, fontWeight: "800" },
  link: { color: color.brandText, fontWeight: "600" },
  back: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", marginBottom: 8 },
  backText: { color: color.brandText, fontSize: 16, fontWeight: "600" },
  segments: { flexDirection: "row", padding: 4, marginBottom: 20, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  segment: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  segmentOn: { backgroundColor: color.brand },
  segmentText: { color: color.muted, fontSize: 15, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 10, borderRadius: radius.control, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  rowTitle: { color: color.ink, fontSize: 16, fontWeight: "700" },
  rowSub: { color: color.muted, fontSize: 14, marginTop: 2 },
  rowAction: { color: color.brandText, fontSize: 14, fontWeight: "600" },
  section: { color: color.muted, fontSize: 14, fontWeight: "700", marginTop: 12, marginBottom: 10 },
  track: { height: 8, borderRadius: 4, backgroundColor: color.line, overflow: "hidden", marginVertical: 6 },
  bar: { height: 8, borderRadius: 4, backgroundColor: color.accent },
  error: { backgroundColor: color.dangerSoft, borderRadius: 12, padding: 14, marginBottom: 10 },
  errorText: { color: color.danger, fontSize: 15, lineHeight: 21 },
  card: { backgroundColor: color.card, borderColor: color.line, borderWidth: 1, borderRadius: radius.card, padding: 20, gap: 6, marginBottom: 20 },
  cardTitle: { color: color.ink, fontSize: 18, fontWeight: "700" },
});
