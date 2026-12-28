import { useRouter } from "expo-router";
import { Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ErrorText } from "@/components/ui";
import { useSession } from "@/lib/session";
import { color } from "@/lib/theme";

/** The first screen for anyone not signed in. */
export default function Welcome() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { state } = useSession();
  return (
    <View style={s.page}>
      {/* The photo already fades into the page colour (assets/welcome.jpg). */}
      <Image source={require("../../assets/welcome.jpg")} style={[s.photo, { height: Math.round(height * 0.58) }]} resizeMode="cover" accessible={false} />
      <Image source={require("../../assets/logo.png")} style={[s.logo, { marginTop: inset.top + 20 }]} resizeMode="contain" accessibilityLabel="DaveUp" />
      <View style={[s.bottom, { paddingBottom: inset.bottom + 24 }]}>
        <Text style={s.title} accessibilityRole="header">Level up in faith, work and life</Text>
        <Text style={s.text}>Grow with people who have your back.</Text>
        <ErrorText>{state.status === "out" ? state.notice : null}</ErrorText>
        <Button onPress={() => router.push("/signup")}>Create an account</Button>
        <Button variant="secondary" onPress={() => router.push("/signin")}>Sign in</Button>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.page },
  photo: { position: "absolute", top: 0, left: 0, right: 0, width: "100%" },
  logo: { width: 126, height: 50, marginLeft: 24 },
  bottom: { flex: 1, justifyContent: "flex-end", width: "100%", maxWidth: 488, alignSelf: "center", paddingHorizontal: 24 },
  title: { color: color.ink, fontSize: 36, lineHeight: 42, fontWeight: "800" },
  text: { color: color.muted, fontSize: 17, lineHeight: 24, marginTop: 10, marginBottom: 20 },
});
