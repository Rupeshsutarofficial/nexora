/**
 * Firebase integration disabled for GestionaleImmobiliare Property Assistant.
 * Local Chrome storage is the only persistence layer.
 */

import { IDevAutofillSettings } from "src/types";

export type FirebaseUser = null;
export type FirebaseCustomClaims = null;

type AuthStateChangeCallback = (user: FirebaseUser, claims: FirebaseCustomClaims) => void;
type OptionsChangeCallback = (options: IDevAutofillSettings) => void;

export function onAuthStateChange(callback: AuthStateChangeCallback): void {
  callback(null, null);
}

export function onOptionsChange(_callback: OptionsChangeCallback): void {
  // no cloud sync
}

export async function login(_email: string, _password: string): Promise<null> {
  return null;
}

export function logout(): Promise<void> {
  return Promise.resolve();
}

export async function saveOptionsToDb(_options: IDevAutofillSettings): Promise<null> {
  return null;
}

export async function getOptionsLastUpdatedTimestamp(): Promise<undefined> {
  return undefined;
}