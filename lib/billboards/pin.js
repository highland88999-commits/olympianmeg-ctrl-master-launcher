// lib/billboards/pin.js — ad-spaces names for the shared owner PIN
// lock (lib/owner-pin.js). Same PIN, same tokens, one system.
import { checkOwnerPin, issueOwnerPinToken, verifyOwnerPinToken, ownerPinTokenFromRequest, OWNER_PIN_TTL_MS } from '../owner-pin.js';
export const AD_PIN_HEADER = 'x-ad-pin-token';
export const AD_PIN_TTL_MS = OWNER_PIN_TTL_MS;
export const checkAdPin = checkOwnerPin;
export const issueAdPinToken = issueOwnerPinToken;
export const verifyAdPinToken = verifyOwnerPinToken;
export const adPinTokenFromRequest = ownerPinTokenFromRequest;
