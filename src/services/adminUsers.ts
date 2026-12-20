import { auth } from '../config/firebase';

// Enable only after the server-side manage_users check and purge have been verified.
export const adminDeletionEnabled = import.meta.env.VITE_ENABLE_ADMIN_USER_DELETION === 'true';

export async function deletePlayerAccount(uid: string): Promise<void> {
  if (!adminDeletionEnabled) throw new Error('La suppression définitive est indisponible.');
  const actor = auth.currentUser;
  const projectId = auth.app.options.projectId;
  if (!actor || !projectId) throw new Error('Session administrateur indisponible.');
  if (!uid || uid === actor.uid) throw new Error('Compte cible invalide.');

  const token = await actor.getIdToken();
  if (auth.currentUser !== actor) throw new Error('La session administrateur a changé.');
  const response = await fetch(`https://us-central1-${projectId}.cloudfunctions.net/adminDeleteUser`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid }),
  });
  if (response.status === 401 || response.status === 403) throw new Error('Accès refusé.');
  if (response.status === 404) throw new Error('Service de suppression indisponible.');
  if (!response.ok) throw new Error('La suppression n’a pas été confirmée par le serveur.');
  const result = await response.json().catch(() => null);
  if (result?.ok !== true) throw new Error('Réponse inattendue du service de suppression.');
}
