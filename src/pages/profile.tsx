import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { logger } from '../utils/logger';
import { stripHtml } from '../utils/validation';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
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

  return (
    <div>
      <div className="page-header studio-back-heading">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
          Retour
        </button>
        <h2 className="page-title">Mon profil</h2>
      </div>

      <div className="studio-profile-grid">
        {/* Avatar Card */}
        <div style={{ background: isLight ? '#ffffff' : '#16162a', border: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, borderRadius: 16, padding: 32, textAlign: 'center' }}>
          {/* Avatar */}
          <div style={{
            width: 146, height: 146, borderRadius: '50%', margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #4169e1, #2b4bc9)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(65,105,225,0.3)',
          }}>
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
            {uploading ? 'Upload...' : 'Changer la photo'}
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
            <span className="tag tag-violet">{adminData.role || 'admin'}</span>
          </div>
        </div>

        {/* Info Card */}
        <div className="panel studio-config-card">
          <h3 style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Informations</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label className="form-label">Nom</label>
              {editing ? (
                <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
              ) : (
                <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 14, padding: '10px 0' }}>{adminData.name}</div>
              )}
            </div>
            <div>
              <label className="form-label">Email</label>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 14, padding: '10px 0' }}>{adminData.email}</div>
            </div>
            <div>
              <label className="form-label">Rôle</label>
              <div style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontSize: 14, padding: '10px 0' }}>{adminData.role}</div>
            </div>
          </div>

          {adminData.permissions && (
            <>
              <h4 style={{ color: isLight ? '#94a3b8' : '#94a3b8', fontSize: 13, marginTop: 20, marginBottom: 12 }}>Permissions</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.entries(adminData.permissions).filter(([, val]) => val).map(([key]) => (
                  <span key={key} className={`tag tag-${key.includes('delete') || key.includes('admin') ? 'red' : key.includes('user') ? 'green' : 'blue'}`}>
                    {key.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </>
          )}

          <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
            {editing ? (
              <>
                <button className="btn btn-secondary" onClick={() => { setEditing(false); setName(adminData.name); }}>Annuler</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => setEditing(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"/></svg>
                Modifier le nom
              </button>
            )}
          </div>
        </div>
      </div>
      <section className="panel studio-config-card studio-profile-security">
        <h3 className="studio-config-title">Sécurité du compte</h3>
        <p className="page-subtitle">Dernière connexion : {auth.currentUser?.metadata.lastSignInTime ? new Date(auth.currentUser.metadata.lastSignInTime).toLocaleString('fr') : 'Non disponible'}</p>
      </section>
    </div>
  );
};
