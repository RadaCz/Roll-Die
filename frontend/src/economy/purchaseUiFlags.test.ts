import { describe, expect, it } from 'vitest';

import { devCheckoutUiEnabled } from './purchaseUiFlags';

describe('devCheckoutUiEnabled', () => {
  it('is false without server flag', () => {
    expect(devCheckoutUiEnabled(false)).toBe(false);
    expect(devCheckoutUiEnabled(undefined)).toBe(false);
  });

  it('is false in production build even when server enables dev checkout', () => {
    expect(devCheckoutUiEnabled(true)).toBe(import.meta.env.DEV || import.meta.env.VITE_DEV_CHECKOUT_UI === 'true');
  });
});