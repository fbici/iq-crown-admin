import { addDoc, collection } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../config/firebase';
import { logger } from './logger';

/**
 * Écrit une entrée dans `audit_logs` (journal d'audit du back-office).
 * Best-effort: un échec de journalisation ne doit jamais casser l'action.
 *
 * @param action create | update | delete | login | status | adjust | ...
 * @param entity question | user | category | event | announcement | config | admin | ...
 * @param entityId identifiant du document concerné
 */
export async function logAudit(
  action: string,
  entity: string,
  entityId: string,
  opts?: { oldValue?: unknown; newValue?: unknown; details?: string },
): Promise<void> {
  try {
    await addDoc(collection(db, 'audit_logs'), {
      admin: getAuth().currentUser?.email || 'unknown',
      action,
      entity,
      entityId,
      oldValue: opts?.oldValue ?? null,
      newValue: opts?.newValue ?? null,
      details: opts?.details ?? '',
      // Même format ISO que les écritures existantes: tri lexicographique
      // équivalent à un tri temporel pour les chaînes UTC.
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    logger.error('[logAudit]', e);
  }
}
