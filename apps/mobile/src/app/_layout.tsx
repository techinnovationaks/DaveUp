import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Button, Heading, Loading, Screen } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";
import { standingOf } from "@/lib/standing";
import { color } from "@/lib/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Root />
    </SessionProvider>
  );
}

function Root() {
  const { state, reload, signOut } = useSession();
  useEffect(() => {
    if (state.status !== "loading") SplashScreen.hide();
  }, [state.status]);

  if (state.status === "loading") return <Loading />;
  if (state.status === "unreachable")
    return (
      <Screen center>
        <Heading sub={state.message}>Can't connect</Heading>
        <Button onPress={() => void reload()}>Try again</Button>
        <Button variant="ghost" onPress={() => void signOut()}>Sign out</Button>
      </Screen>
    );

  const signedIn = state.status === "in";
  const named = signedIn && standingOf(state.me) !== "name";
  // Where a screen that is not for them sends each person.
  const home = named ? "(app)" : signedIn ? "profile" : "welcome";
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page } }}>
      <Stack.Protected guard={named} redirectTo={home}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !named} redirectTo={home}>
        <Stack.Screen name="profile" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={home}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="signin" />
        <Stack.Screen name="signup" />
      </Stack.Protected>
    </Stack>
  );
}
