/** App-wide wiring: one auth store and one authenticated API client that refreshes on expiry. */
import { createApiClient } from "@/lib/apiClient";
import { createAuthApi } from "@/lib/authApi";
import { loadConfig } from "@/lib/config";
import { createAuthStore } from "@/store/authStore";
import { createFamilyStore } from "@/store/familyStore";

export const config = loadConfig();

export const useAuthStore = createAuthStore(createAuthApi(createApiClient(config.apiBaseUrl)));

export const api = createApiClient(config.apiBaseUrl, fetch, {
  getAccessToken: () => useAuthStore.getState().accessToken,
  refreshAccessToken: () => useAuthStore.getState().refresh(),
});

export const useFamilyStore = createFamilyStore(api);
