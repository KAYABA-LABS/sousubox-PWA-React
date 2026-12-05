/** True only when running the local dev server (NODE_ENV is "development"). */
export function isDevMode(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * True only for the local dev server with NEXT_PUBLIC_DEV_BYPASS=true.
 * Both conditions are required so a stray flag can never skip auth in a production build.
 */
export function isDevBypassEnabled(): boolean {
  return process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEV_BYPASS === "true";
}
