import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const CHECKOUT_STATE_COOKIE = 'nvm_checkout_state';
export const checkoutStateCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/checkout-confirm',
  maxAge: 120,
};

/*
 * The same secret where WordPress can read it too, so it can check the browser itself instead of sending it back to
 * www once more (Storefront Skin 1.0.5, peak-lab-fast-checkout.php): two WordPress starts fewer per checkout. Only when
 * this site is the www of the store's own address; anywhere else null, and the hand-off goes through
 * /api/checkout-confirm.
 */
export const SHARED_STATE_COOKIE = 'pl_checkout_state';
export function sharedStateCookieOptions(hostname, backendUrl) {
  let store;
  try {
    store = new URL(backendUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (String(hostname || '').toLowerCase() !== `www.${store}`) return null;
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', domain: `.${store}`, maxAge: 120 };
}

export const clearedCheckoutStateCookie = {
  ...checkoutStateCookieOptions,
  maxAge: 0,
};

export const newCheckoutState = () => randomBytes(32).toString('hex');
export const checkoutStateHash = (state) => createHash('sha256').update(state).digest('hex');
export const validCheckoutCode = (value) => typeof value === 'string' && /^[a-f0-9]{48}$/.test(value);

export function validCheckoutState(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

export function matchingCheckoutState(incoming, held) {
  if (!validCheckoutState(incoming) || !validCheckoutState(held)) return false;
  return timingSafeEqual(Buffer.from(incoming, 'hex'), Buffer.from(held, 'hex'));
}

/** Server-only proof of the browser's basket at departure, not a display hint. */
export function cartReturnBinding(binding, revision, auth) {
  if (!binding || !revision || !auth) return null;
  const key = process.env.NVM_BRIDGE_KEY;
  if (!key) throw new Error('Cart return signing key is unavailable');
  return createHmac('sha256', key)
    .update(JSON.stringify(['cart-return-v2', binding, revision, auth]))
    .digest('hex');
}

