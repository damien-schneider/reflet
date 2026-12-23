import { useEffect, useState, useSyncExternalStore } from "react";

interface PageOwnership {
  claims: Map<symbol, { hasWidget: boolean }>;
  name: string;
  notify: () => void;
  subscribe: (listener: () => void) => () => void;
}

function createPageOwnership(name: string): PageOwnership {
  const listeners = new Set<() => void>();
  return {
    claims: new Map(),
    name,
    notify: () => {
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function currentOwner({ claims }: PageOwnership): symbol | undefined {
  for (const [token, claim] of claims) {
    if (claim.hasWidget) {
      return token;
    }
  }
  return claims.keys().next().value;
}

function useOwnsPage(
  ownership: PageOwnership,
  wants: boolean,
  hasWidget: boolean
): boolean {
  const [token] = useState(() => Symbol(ownership.name));

  useEffect(() => {
    if (!wants) {
      return;
    }
    ownership.claims.set(token, { hasWidget });
    ownership.notify();
    return () => {
      ownership.claims.delete(token);
      ownership.notify();
    };
  }, [hasWidget, ownership, token, wants]);

  return useSyncExternalStore(
    ownership.subscribe,
    () => currentOwner(ownership) === token,
    () => false
  );
}

const devtoolsOwnership = createPageOwnership("reflet-devtools");
const teamToolsOwnership = createPageOwnership("reflet-team-tools");

export function useOwnsDevtools(wants: boolean, hasWidget: boolean): boolean {
  return useOwnsPage(devtoolsOwnership, wants, hasWidget);
}

export function useOwnsTeamTools(wants: boolean, hasWidget: boolean): boolean {
  return useOwnsPage(teamToolsOwnership, wants, hasWidget);
}

export function useHasDevtoolsOnPage(): boolean {
  return useSyncExternalStore(
    devtoolsOwnership.subscribe,
    () => devtoolsOwnership.claims.size > 0,
    () => false
  );
}
