/** Dev checkout UI — never in production builds unless explicitly opted in. */
export function devCheckoutUiEnabled(serverFlag: boolean | undefined): boolean {
  return Boolean(serverFlag) && (import.meta.env.DEV || import.meta.env.VITE_DEV_CHECKOUT_UI === 'true');
}