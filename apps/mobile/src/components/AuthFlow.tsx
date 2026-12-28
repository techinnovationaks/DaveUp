import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { BackHandler, View } from "react-native";
import type { SignedInDto } from "@daveup/shared";
import { ApiError } from "@/lib/api";
import { api, useAction, useSession } from "@/lib/session";
import { BackButton, Body, Button, Checkbox, ErrorText, Field, Heading, LinkText, Screen } from "./ui";

type Stage = "enter" | "code" | "second";

const open = (page: "terms" | "privacy") => void WebBrowser.openBrowserAsync(`https://daveup.app/${page}`);

/**
 * Sign in and sign up with a 6-digit code sent by email, then a code from an
 * authenticator app when the account asks for one. Same steps as the web app.
 */
export function AuthFlow({ mode }: { mode: "signin" | "signup" }) {
  const signup = mode === "signup";
  const router = useRouter();
  const { signIn } = useSession();
  const [stage, setStage] = useState<Stage>("enter");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState(false);
  /** Good for nothing but the second step, so it is never stored. */
  const halfToken = useRef<string | null>(null);
  /** The code was accepted but a later step failed: "try again" must not send the used code. */
  const accepted = useRef<SignedInDto | null>(null);
  const { busy, error, setError, run } = useAction();

  const startOver = (why: string | null = null) => {
    halfToken.current = null;
    accepted.current = null;
    setStage("enter");
    setCode("");
    setRecovery(false);
    setError(why);
  };

  // Android's back button leaves the code, not the app.
  useEffect(() => {
    if (stage === "enter") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) startOver();
      return true;
    });
    return () => sub.remove();
  });

  const goOn = async (r: SignedInDto) => {
    if (r.twoFactor) {
      halfToken.current = r.token;
      setCode("");
      return setStage("second");
    }
    accepted.current = r;
    if (signup) {
      const named = r.needsProfile && fullName.trim().length >= 2;
      await api("/me", { method: "PATCH", token: r.token, body: { ...(named ? { fullName: fullName.trim() } : {}), acceptTerms: true } });
    }
    await signIn(r.token);
  };

  const sendCode = () =>
    run(async () => {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error("Enter your email address, for example ada@example.com");
      await api("/auth/email/request", { method: "POST", body: { email: email.trim() } });
      accepted.current = null;
      setCode("");
      setStage("code");
    });

  const verify = () =>
    run(async () => goOn(accepted.current ?? (await api<SignedInDto>("/auth/email/verify", { method: "POST", body: { email: email.trim(), code } }))));

  const verifySecond = () =>
    run(async () => {
      let r = accepted.current;
      if (!r) {
        try {
          r = await api<SignedInDto>("/auth/two-factor", { method: "POST", token: halfToken.current!, body: { code } });
        } catch (e) {
          // useAction clears the error first, so this one stays on the first screen.
          if (e instanceof ApiError && e.status === 401) return startOver(e.message);
          throw e;
        }
      }
      await goOn(r);
    });

  if (stage === "second") {
    const enough = code.replace(/[^a-z0-9]/gi, "").length >= (recovery ? 10 : 6);
    return (
      <Screen>
        <Heading sub={recovery ? "Enter one of the recovery codes you saved. Each works once." : "Open your authenticator app and enter the code it shows for DaveUp."}>{recovery ? "Use a recovery code" : "One more step"}</Heading>
        <Field
          key={String(recovery)}
          label={recovery ? "Recovery code" : "6-digit code"}
          code
          autoFocus
          autoCapitalize="characters"
          autoCorrect={false}
          keyboardType={recovery ? "default" : "number-pad"}
          textContentType="oneTimeCode"
          maxLength={recovery ? 14 : 6}
          value={code}
          onChangeText={(v) => setCode(recovery ? v : v.replace(/\D/g, ""))}
        />
        <ErrorText>{error}</ErrorText>
        <Button disabled={busy || !enough} onPress={verifySecond}>{busy ? "Checking…" : "Sign in"}</Button>
        <Button variant="ghost" disabled={busy} onPress={() => (setCode(""), setError(null), setRecovery(!recovery))}>{recovery ? "Use my authenticator app" : "I don't have my authenticator app"}</Button>
        <Button variant="ghost" disabled={busy} onPress={() => startOver()}>Start again</Button>
        {recovery ? <Body center>Lost your recovery codes too? Write to support@daveup.app.</Body> : null}
      </Screen>
    );
  }

  if (stage === "code")
    return (
      <Screen>
        <Heading sub={`We sent a 6-digit code to ${email.trim().toLowerCase()}. It expires in 10 minutes. Check your spam folder if you cannot see it.`}>Enter your code</Heading>
        <Field label="6-digit code" code autoFocus keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ""))} />
        <ErrorText>{error}</ErrorText>
        <Button disabled={busy || code.length !== 6} onPress={verify}>{busy ? "Checking…" : signup ? "Create account" : "Sign in"}</Button>
        <Button variant="ghost" disabled={busy} onPress={sendCode}>Send a new code</Button>
        <Button variant="ghost" disabled={busy} onPress={() => startOver()}>Use a different email</Button>
      </Screen>
    );

  const valid = email.trim().length >= 5 && (!signup || (fullName.trim().length >= 2 && agreed));
  return (
    <Screen>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} disabled={busy} />
      <Heading sub={signup ? "We will email you a 6-digit code to confirm it is you." : "Enter your email and we will send you a 6-digit code."}>{signup ? "Create your account" : "Welcome back"}</Heading>
      {signup ? <Field label="Full name" autoComplete="name" textContentType="name" autoCapitalize="words" value={fullName} onChangeText={setFullName} /> : null}
      <Field
        label="Email address"
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        returnKeyType="send"
        onSubmitEditing={() => valid && !busy && void sendCode()}
      />
      {signup ? (
        <Checkbox checked={agreed} onChange={setAgreed} label="I agree to the Terms and Conditions and Privacy Policy">
          I agree to the <LinkText onPress={() => open("terms")}>Terms and Conditions</LinkText> and <LinkText onPress={() => open("privacy")}>Privacy Policy</LinkText>.
        </Checkbox>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy || !valid} onPress={sendCode}>{busy ? "Sending…" : "Send code"}</Button>
      <View style={{ marginTop: 24, gap: 8 }}>
        {signup ? null : (
          <Body center>
            By continuing you agree to the <LinkText onPress={() => open("terms")}>Terms</LinkText> and <LinkText onPress={() => open("privacy")}>Privacy Policy</LinkText>.
          </Body>
        )}
        <Button variant="secondary" disabled={busy} onPress={() => router.replace(signup ? "/signin" : "/signup")}>{signup ? "I already have an account" : "Create an account"}</Button>
      </View>
    </Screen>
  );
}
