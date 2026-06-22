import React, { createContext, useContext } from "react";

// Stub — RevenueCat integration pending account connection
export const REVENUECAT_ENTITLEMENT_IDENTIFIER = "pro";

export function initializeRevenueCat() {
  // No-op until RevenueCat is connected
}

type SubscriptionContextValue = {
  isSubscribed: boolean;
  isLoading: boolean;
  offerings: null;
  purchase: () => Promise<void>;
  restore: () => Promise<void>;
  isPurchasing: boolean;
  isRestoring: boolean;
};

const Context = createContext<SubscriptionContextValue>({
  isSubscribed: false,
  isLoading: false,
  offerings: null,
  purchase: async () => {},
  restore: async () => {},
  isPurchasing: false,
  isRestoring: false,
});

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  return (
    <Context.Provider
      value={{
        isSubscribed: false,
        isLoading: false,
        offerings: null,
        purchase: async () => {},
        restore: async () => {},
        isPurchasing: false,
        isRestoring: false,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useSubscription() {
  return useContext(Context);
}
