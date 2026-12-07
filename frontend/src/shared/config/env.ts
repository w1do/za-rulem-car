export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1',
} as const;
