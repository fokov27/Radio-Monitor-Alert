/**
 * Authenticated RevenueCat client via Replit integration.
 *
 * `getUncachableRevenueCatClient` returns a fresh client each call using the
 * credentials injected by the Replit RevenueCat connector. This is server-only
 * code — never import from the Expo app.
 */
import { createClient } from "@replit/revenuecat-sdk/client";

type RevenueCatClient = ReturnType<typeof createClient>;

export async function getUncachableRevenueCatClient(): Promise<RevenueCatClient> {
  // The Replit RevenueCat integration injects the API key via the connector proxy
  const apiKey = process.env.REVENUECAT_SECRET_API_KEY;

  if (!apiKey) {
    throw new Error(
      "REVENUECAT_SECRET_API_KEY is not set. " +
        "Connect the RevenueCat integration in the Replit integrations panel, " +
        "then run the seed script again."
    );
  }

  return createClient({
    baseUrl: "https://api.revenuecat.com/v2",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
}
