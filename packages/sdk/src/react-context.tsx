import type { ReactNode } from "react";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { Reflet } from "./client";
import type { RefletConfig, RefletUser } from "./types";

// ============================================
// Context Types
// ============================================

export interface RefletContextValue {
  baseUrl?: string;
  client: Reflet;
  isReady: boolean;
  publicKey: string;
  setUser: (user: RefletUser | undefined) => void;
  user: RefletUser | undefined;
  userToken: string | undefined;
}

// ============================================
// Context
// ============================================

export const RefletContext = createContext<RefletContextValue | null>(null);

// ============================================
// Provider
// ============================================

export interface RefletProviderProps {
  /** API base URL (optional, defaults to Reflet production API) */
  baseUrl?: string;
  /** Children */
  children: ReactNode;
  /** Your organization's public API key */
  publicKey: string;
  /** User identification; a changed value replaces any identity set with `setUser`. */
  user?: RefletUser;
  /** Pre-signed user token (alternative to user) */
  userToken?: string;
}

function subscribeToNothing(): () => void {
  return () => undefined;
}

/**
 * Provider component for Reflet SDK
 *
 * @example
 * ```tsx
 * import { RefletProvider } from 'reflet-sdk/react';
 *
 * function App() {
 *   return (
 *     <RefletProvider
 *       publicKey="fb_pub_xxx"
 *       user={{ id: 'user_123', email: 'user@example.com', name: 'John' }}
 *     >
 *       <YourApp />
 *     </RefletProvider>
 *   );
 * }
 * ```
 */
export function RefletProvider({
  publicKey,
  baseUrl,
  user: userProp,
  userToken,
  children,
}: RefletProviderProps) {
  // By value, so an inline `user={{ ... }}` prop is not a new identity on every render.
  const userPropKey = JSON.stringify(userProp ?? null);
  const [identity, setIdentity] = useState({
    propKey: userPropKey,
    user: userProp,
  });
  if (identity.propKey !== userPropKey) {
    setIdentity({ propKey: userPropKey, user: userProp });
  }
  const { user } = identity;
  const setUser = useMemo(
    () => (nextUser: RefletUser | undefined) =>
      setIdentity((current) => ({ ...current, user: nextUser })),
    []
  );
  const isReady = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );

  const client = useMemo(() => {
    const config: RefletConfig = {
      baseUrl,
      publicKey,
      user,
      userToken,
    };
    return new Reflet(config);
  }, [publicKey, baseUrl, user, userToken]);

  const value = useMemo(
    () => ({
      baseUrl,
      client,
      isReady,
      publicKey,
      setUser,
      user,
      userToken,
    }),
    [client, publicKey, baseUrl, isReady, setUser, user, userToken]
  );

  return (
    <RefletContext.Provider value={value}>{children}</RefletContext.Provider>
  );
}

// ============================================
// Hook to access context
// ============================================

export function useRefletContext(): RefletContextValue {
  const context = useContext(RefletContext);
  if (!context) {
    throw new Error("useRefletContext must be used within a RefletProvider");
  }
  return context;
}

export function useRefletClient(): Reflet {
  const { client } = useRefletContext();
  return client;
}
