import {
  EMPTY_ACADEMY_STATE,
  hasEnrollments,
  mergeAcademyStates,
  parseAcademyState,
} from "./progress";
import { deleteAcademyState, getAcademyState, saveAcademyState } from "./state.functions";
import type { AcademyState } from "./types";

const STORAGE_PREFIX = "lagrange-academy-state-v1";

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}:${userId}`;
}

export function readLocalAcademyState(userId: string): AcademyState {
  if (typeof localStorage === "undefined") return EMPTY_ACADEMY_STATE;
  try {
    return parseAcademyState(localStorage.getItem(storageKey(userId)));
  } catch {
    return EMPTY_ACADEMY_STATE;
  }
}

export function writeLocalAcademyState(userId: string, state: AcademyState): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // El estado remoto sigue siendo la fuente de verdad si el navegador no permite guardar.
  }
}

export async function readRemoteAcademyState(): Promise<AcademyState | null> {
  const remote = await getAcademyState();
  return remote.persisted ? remote.state : null;
}

export async function writeRemoteAcademyState(state: AcademyState): Promise<void> {
  await saveAcademyState({ data: { state } });
}

export async function loadAcademyState(
  userId: string,
): Promise<{ state: AcademyState; synced: boolean }> {
  const local = readLocalAcademyState(userId);
  const remote = await readRemoteAcademyState();
  if (!remote) {
    if (hasEnrollments(local)) await writeRemoteAcademyState(local);
    return { state: local, synced: true };
  }
  if (!hasEnrollments(remote)) {
    writeLocalAcademyState(userId, remote);
    return { state: remote, synced: true };
  }
  const merged = mergeAcademyStates(local, remote);
  writeLocalAcademyState(userId, merged);
  if (JSON.stringify(merged) !== JSON.stringify(remote)) {
    await writeRemoteAcademyState(merged);
  }
  return { state: merged, synced: true };
}

export async function clearAcademyState(userId: string): Promise<void> {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(storageKey(userId));
    } catch {
      // Sin almacenamiento local no hay nada que borrar.
    }
  }
  await deleteAcademyState();
}
