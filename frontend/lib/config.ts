/** Public runtime config. Every value must be set in .env.local; a missing value throws at load time. */
export function requireEnv(name: string, value: string | undefined): string {
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

export interface AppConfig {
  apiBaseUrl: string;
}

export function loadConfig(): AppConfig {
  // NEXT_PUBLIC_* must be referenced literally so Next.js can inline it at build time.
  return { apiBaseUrl: requireEnv("NEXT_PUBLIC_API_BASE_URL", process.env.NEXT_PUBLIC_API_BASE_URL) };
}
