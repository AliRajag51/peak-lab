import "server-only";
import { companionAccountApi } from "./commerce";

/*
 * Parts only administrators see for now: the "Shipping claims" link in the footer and its address,
 * /shipping-claims, which opens the claims site. WordPress decides who is an administrator, on every visit.
 */

/** true, false, or null when WordPress could not be asked. */
export async function isAdministrator(auth) {
  if (!auth) return false;
  try {
    return (await companionAccountApi("/me/staff", { auth }))?.administrator === true;
  } catch (error) {
    return error?.status === 401 || error?.status === 403 ? false : null;
  }
}
