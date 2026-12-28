// Who is signed in. The token lives in the phone's secure storage (Keychain on
// iOS, Keystore on Android), never in ordinary app storage.
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import type { MeDto } from "@daveup/shared";
import { ApiError, createApi } from "./api";
import { pickApiUrl } from "./api-url";

const KEY = "daveup.session";
const STORE = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

let expired = () => {};
const client = createApi(
  pickApiUrl({ set: process.env.EXPO_PUBLIC_API_URL, dev: __DEV__, devHost: Constants.expoConfig?.hostUri }),
  () => expired(),
);
export const api = client.api;

type State =
  | { status: "loading" }
  | { status: "out"; notice?: string }
  /** Signed in, but the person could not be loaded yet (no connection). */
  | { status: "unreachable"; message: string }
  | { status: "in"; me: MeDto };

interface SessionValue {
  state: State;
  reload: () => Promise<void>;
  /** Keep this token and load the person. */
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  setMe: (me: MeDto) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const forget = useCallback(async (notice?: string) => {
    client.setToken(null);
    setState({ status: "out", notice });
    await SecureStore.deleteItemAsync(KEY).catch(() => {});
  }, []);

  const reload = useCallback(async () => {
    try {
      const me = await api<MeDto>("/me");
      setState({ status: "in", me });
    } catch (e) {
      // An ended session was already handled by `expired`.
      if (e instanceof ApiError && e.status === 401) return;
      const message = e instanceof Error ? e.message : "Something went wrong";
      // Keep showing what was loaded before when a refresh fails.
      setState((s) => (s.status === "in" || s.status === "out" ? s : { status: "unreachable", message }));
    }
  }, []);

  useEffect(() => {
    expired = () => void forget("You were signed out. Sign in again to carry on.");
    void (async () => {
      // Unreadable storage (such as a phone restored from a backup) means signing in again.
      const token = await SecureStore.getItemAsync(KEY, STORE).catch(() => null);
      if (!token) return setState({ status: "out" });
      client.setToken(token);
      await reload();
    })();
    return () => void (expired = () => {});
  }, [forget, reload]);

  // Coming back to the app: an administrator may have approved them, or
  // something may have been bought on the website.
  const signedIn = state.status === "in" || state.status === "unreachable";
  useEffect(() => {
    if (!signedIn) return;
    const sub = AppState.addEventListener("change", (s) => s === "active" && void reload());
    return () => sub.remove();
  }, [signedIn, reload]);

  const signIn = useCallback(
    async (token: string) => {
      await SecureStore.setItemAsync(KEY, token, STORE);
      client.setToken(token);
      setState({ status: "loading" });
      await reload();
    },
    [reload],
  );

  const signOut = useCallback(async () => {
    // Ends it on the server too. With no connection, this phone still forgets it.
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    await forget();
  }, [forget]);

  const value = useMemo(
    () => ({ state, reload, signIn, signOut, setMe: (me: MeDto) => setState({ status: "in", me }) }),
    [state, reload, signIn, signOut],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const v = use(SessionContext);
  if (!v) throw new Error("useSession needs SessionProvider");
  return v;
}

/** The signed-in person; only for screens behind sign-in. */
export function useMe(): MeDto | null {
  const { state } = useSession();
  return state.status === "in" ? state.me : null;
}

/** Wrap an action: tracks busy state and the last error message. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}
