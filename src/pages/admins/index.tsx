import { Crown, Plus, Shield, ShieldCheck, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logger } from '../../utils/logger';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../config/firebase';
import { logAudit } from '../../utils/audit';

interface AdminDoc {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  permissions?: Record<string, boolean>;
  createdAt?: unknown;
  lastLoginAt?: unknown;
}

export const AdminsPage: React.FC = () => {
  const [admins, setAdmins] = useState<AdminDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('admin');

  const myUid = getAuth().currentUser?.uid;

  useEffect(() => { load(); }, []);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'admins'));
      setAdmins(snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminDoc)));
    } catch (e) { logger.error(e); }
    setLoading(false);
  };

  const handleAdd = async () => {
    const uid = newUid.trim();
    if (!uid) { flash('❌ UID requis (celui du compte joueur déjà inscrit)'); return; }
    if (!newEmail.trim()) { flash('❌ Email requis'); return; }
    try {
      const payload = {
        name: newName.trim() || newEmail.trim().split('@')[0],
        email: newEmail.trim(),
        role: newRole,
        permissions: {
          manage_users: true, manage_content: true, manage_monetization: true,
          manage_tournaments: true, manage_settings: newRole === 'super_admin',
        },
        createdAt: serverTimestamp(),
        created_by: myUid || '',
      };
      await setDoc(doc(db, 'admins', uid), payload);
      await logAudit('create', 'admin', uid, { newValue: payload, details: `admin ajouté (${newRole})` });
      setShowAdd(false); setNewUid(''); setNewEmail(''); setNewName(''); setNewRole('admin');
      flash('✅ Admin ajouté');
      load();
    } catch (e) {
      logger.error(e);
      flash('❌ Erreur lors de l\'ajout (doc existe peut-être déjà)');
    }
  };

  const handleRole = async (a: AdminDoc, role: string) => {
    if (a.id === myUid) { flash('❌ Impossible de changer son propre rôle'); return; }
    if (!confirm(`Changer le rôle de ${a.email || a.id} en « ${role} » ?`)) return;
    try {
      await updateDoc(doc(db, 'admins', a.id), { role });
      await logAudit('update', 'admin', a.id, { oldValue: a.role, newValue: role, details: 'rôle modifié' });
      flash('✅ Rôle mis à jour');
      load();
    } catch (e) { logger.error(e); flash('❌ Erreur'); }
  };

  const handleDelete = async (a: AdminDoc) => {
    if (a.id === myUid) { flash('❌ Vous ne pouvez pas supprimer votre propre accès'); return; }
    if (!confirm(`Retirer définitivement l'accès admin de ${a.email || a.id} ?`)) return;
    try {
      await deleteDoc(doc(db, 'admins', a.id));
      await logAudit('delete', 'admin', a.id, { oldValue: a, details: 'accès admin retiré' });
      flash('✅ Accès retiré');
      load();
    } catch (e) { logger.error(e); flash('❌ Erreur'); }
  };

  const roleBadge = (r?: string) => r === 'super_admin'
    ? { background: 'rgba(239,68,68,0.15)', color: '#ef4444' }
    : { background: 'rgba(65,105,225,0.15)', color: '#8aa6ff' };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="page-header template-admin-heading">
        <div>
          <h2 className="page-title">
            <ShieldCheck className="template-section-icon" size={26} /> Administrateurs
          </h2>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
            {admins.length} compte(s) avec accès au back-office — <code style={{ background: '#1a1a2e', padding: '1px 5px', borderRadius: 4 }}>admins/&#123;uid&#125;</code>
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={17} /> Ajouter un administrateur
        </button>
      </div>

      {msg && (
        <div style={{
          background: msg.startsWith('✅') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
          border: `1px solid ${msg.startsWith('✅') ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
          borderRadius: 10, padding: '10px 14px', marginBottom: 16,
          color: msg.startsWith('✅') ? '#10b981' : '#ef4444', fontSize: 13,
        }}>{msg}</div>
      )}

      <div className="panel studio-table" tabIndex={0} aria-label="Tableau des administrateurs">
        <table className="data-table">
          <thead>
            <tr><th>Nom</th><th>Email</th><th>Rôle</th><th>UID</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Chargement...</td></tr>
            ) : admins.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Aucun admin</td></tr>
            ) : admins.map(a => (
              <tr key={a.id}>
                <td className="row-primary">
                  {a.name || '—'}
                  {a.id === myUid && <span style={{ marginLeft: 8, fontSize: 10, color: '#10b981' }}>vous</span>}
                </td>
                <td style={{ color: '#94a3b8' }}>{a.email || '—'}</td>
                <td>
                  <span className="tag" style={roleBadge(a.role)}>
                    {a.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                  </span>
                </td>
                <td style={{ color: '#64748b', fontSize: 11, fontFamily: 'monospace' }}>{a.id.substring(0, 14)}…</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {a.id !== myUid && (
                      <>
                        <select className="form-select" style={{ width: 130, fontSize: 12, padding: '4px 6px' }}
                          value={a.role || 'admin'} onChange={e => handleRole(a, e.target.value)}>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                        <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 12, color: '#ef4444' }}
                          onClick={() => handleDelete(a)}>
                          Retirer
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <aside className="panel studio-roles" aria-label="Rôles disponibles">
        <h3 className="studio-config-title">Rôles</h3>
        <div className="page-actions"><span className="tag tag-red">Super administrateur</span><span className="tag tag-blue">Administrateur</span></div>
      </aside>
      {/* ── Dialog ajout ── */}
      {showAdd && (
        <div className="dialog-overlay" onClick={() => setShowAdd(false)}>
          <div className="dialog template-admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-add-heading" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setShowAdd(false); }}>
            <div className="dialog-header">
              <h3 id="admin-add-heading">Ajouter un administrateur</h3>
              <button className="btn btn-ghost" aria-label="Fermer" onClick={() => setShowAdd(false)}><X size={19} /></button>
            </div>
            <div className="dialog-body">
              <p style={{ color: '#64748b', fontSize: 12, marginBottom: 14 }}>
                Le compte doit <b>déjà exister</b> dans Firebase Auth (le joueur s'est inscrit dans l'app).
                Saisissez son identifiant Firebase pour lui donner un accès.
              </p>
              <label style={{ display: 'block', marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>UID Firebase *</div>
                <input autoFocus className="form-input" value={newUid} onChange={e => setNewUid(e.target.value)} placeholder="ex: 7Xk9..." />
              </label>
              <label style={{ display: 'block', marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Email *</div>
                <input className="form-input" type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
              </label>
              <label style={{ display: 'block', marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Nom affiché</div>
                <input className="form-input" value={newName} onChange={e => setNewName(e.target.value)} />
              </label>
              <fieldset className="template-role-picker"><legend className="form-label">Rôle</legend>
                {[{ value: 'admin', label: 'Administrateur', Icon: Shield }, { value: 'super_admin', label: 'Super administrateur', Icon: Crown }].map(({ value, label, Icon }) => <label key={value} className="template-role-option"><input type="radio" name="admin-role" value={value} checked={newRole === value} onChange={() => setNewRole(value)} /><Icon size={17} /> {label}</label>)}
              </fieldset>
            </div>
            <div className="dialog-footer" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Annuler</button>
              <button className="btn btn-primary" onClick={handleAdd}>
                <Plus size={16} /> Ajouter l’accès
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
