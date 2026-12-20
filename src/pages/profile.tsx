import { ArrowLeft, Camera, Clock3, KeyRound, LockKeyhole, Pencil, ShieldCheck, UserRound } from 'lucide-react';
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { logger } from '../utils/logger';
import { stripHtml } from '../utils/validation';
import { onAuthStateChanged, sendPasswordResetEmail, updateProfile } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '../config/firebase';
import { useTheme } from '../hooks/useTheme';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isLight = theme === 'light';
  const [user, setUser] = useState<any>(null);
  const [adminData, setAdminData] = useState<any>(null);
  const [resetting, setResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const adminDoc = await getDoc(doc(db, 'admins', u.uid));
        if (adminDoc.exists()) {
          const data = adminDoc.data();
          setAdminData(data);
          setName(data.name || '');
        }
      }
    });
    return () => unsub();
  }, []);

  const handleSave = async () => {
    if (!user || !name.trim()) return;
    setSaving(true);
    const safeName = stripHtml(name.trim());
    await updateDoc(doc(db, 'admins', user.uid), { name: safeName });
    await updateProfile(user, { displayName: safeName });
    setAdminData({ ...adminData, name: safeName });
    setEditing(false);
    setSaving(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) { setStatus('Non connecte'); return; }

    setUploading(true);
    setStatus('Upload en cours...');

    try {
      const storageRef = ref(storage, `admin-avatars/${user.uid}`);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      await updateDoc(doc(db, 'admins', user.uid), { photoURL: url });

      try { await updateProfile(user, { photoURL: url }); } catch (e) { logger.error('Profile update error:', e); }

      setUser((prev: any) => ({ ...prev, photoURL: url }));
      setAdminData((prev: any) => ({ ...prev, photoURL: url }));
      setStatus('Photo mise a jour !');
      setTimeout(() => setStatus(''), 3000);
    } catch (err: any) {
      logger.error('Upload error:', err);
      setStatus("Echec de l'upload. Reessayez.");
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const avatarUrl = user?.photoURL || adminData?.photoURL;

  if (!adminData) return <div style={{ color: isLight ? '#94a3b8' : '#64748b', textAlign: 'center', padding: 40 }}>Chargement...</div>;

  const resetPassword = async () => {
    const email = auth.currentUser?.email;
    if (!email || resetting || !window.confirm('Envoyer un lien de réinitialisation à l’adresse de ce compte ?')) return;
    setResetting(true);
    setResetFeedback('');
    try { await sendPasswordResetEmail(auth, email); setResetFeedback('Le lien de réinitialisation a été envoyé.'); }
    catch (error) { logger.error(error); setResetFeedback('Impossible d’envoyer le lien de réinitialisation.'); }
    finally { setResetting(false); }
  };

  return (
    <div className="template-profile">
      <div className="page-header studio-back-heading">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Retour
        </button>
        <h2 className="page-title">Mon profil</h2>
      </div>

      <div className="studio-profile-grid">
        {/* Avatar Card */}
        <div className="panel template-profile-identity">
          <div className="template-profile-avatar">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 58, fontWeight: 800, color: 'white' }}>{adminData.name?.[0]?.toUpperCase() || '?'}</span>
            )}
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
            style={{ display: 'none' }}
            onChange={handleImageUpload}
          />

          {/* Upload button */}
          <button
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            style={{ marginBottom: 12 }}
          >
            <Camera size={17} /> {uploading ? 'Envoi…' : 'Changer la photo'}
          </button>

          {/* Status message */}
          {status && (
            <div style={{
              background: status.includes('mise a jour') ? 'rgba(16,185,129,0.1)' : status.includes('Echec') || status.includes('Non connecte') ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)',
              border: `1px solid ${status.includes('mise a jour') ? 'rgba(16,185,129,0.3)' : status.includes('Echec') || status.includes('Non connecte') ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.3)'}`,
              borderRadius: 8, padding: '8px 12px', marginBottom: 12,
              color: status.includes('mise a jour') ? '#10b981' : status.includes('Echec') || status.includes('Non connecte') ? '#ef4444' : '#3b82f6',
              fontSize: 12,
            }}>
              {status}
            </div>
          )}

          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{adminData.name}</h3>
          <p style={{ color: isLight ? '#94a3b8' : '#64748b', fontSize: 13 }}>{adminData.email}</p>
          <div style={{ marginTop: 12 }}>
            <span className="tag tag-violet"><ShieldCheck size={15} /> {adminData.role || 'admin'}</span>
          </div>
        </div>

        {/* Info Card */}
        <div className="panel studio-config-card">
          <h3 className="template-profile-title"><UserRound size={20} /> Informations</h3>
          <div className="template-profile-fields">
            <div>
              <label className="form-label">Nom</label>
              {editing ? (
                <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
              ) : (
                <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 14, padding: '10px 0' }}>{adminData.name}</div>
              )}
            </div>
            <div className="template-profile-email">
              <label className="form-label">Email</label>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 14, padding: '10px 0' }}>{adminData.email}</div>
            </div>
            <div>
              <label className="form-label">Rôle</label>
              <span className="tag tag-violet">{adminData.role}</span>
            </div>
          </div>

          {adminData.permissions && (
            <>
              <h4 className="template-profile-title template-permissions-title"><KeyRound size={20} /> Permissions</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.entries(adminData.permissions).filter(([, val]) => val).map(([key]) => (
                  <span key={key} className={`tag tag-${key.includes('delete') || key.includes('admin') ? 'red' : key.includes('user') ? 'green' : 'blue'}`}>
                    {key.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </>
          )}

          <div className="template-profile-actions">
            {editing ? (
              <>
                <button className="btn btn-secondary" onClick={() => { setEditing(false); setName(adminData.name); }}>Annuler</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => setEditing(true)}><Pencil size={16} /> Modifier le nom</button>
                <button className="btn btn-secondary" disabled={resetting || !auth.currentUser?.email} onClick={resetPassword}><LockKeyhole size={16} /> {resetting ? 'Envoi…' : 'Changer le mot de passe'}</button>
              </>
            )}
          </div>
          {resetFeedback && <p className="page-subtitle" role="status">{resetFeedback}</p>}
        </div>
      </div>
      <section className="panel studio-config-card studio-profile-security">
        <h3 className="studio-config-title">Sécurité du compte</h3>
        <p className="page-subtitle template-security-detail"><Clock3 size={16} /> Dernière connexion : {auth.currentUser?.metadata.lastSignInTime ? new Date(auth.currentUser.metadata.lastSignInTime).toLocaleString('fr') : 'Non disponible'}</p>
      </section>
    </div>
  );
};
