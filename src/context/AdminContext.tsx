import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

interface AdminData {
  uid: string;
  email: string;
  role: string;
  permissions: Record<string, boolean>;
}

const AdminContext = createContext<AdminData | null>(null);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminData | null>(null);

  useEffect(() => {
    let generation = 0;
    const unsub = onAuthStateChanged(auth, async (u) => {
      const current = ++generation;
      setAdmin(null);
      if (!u) return;
      try {
        const snap = await getDoc(doc(db, 'admins', u.uid));
        if (current === generation && snap.exists()) {
          const data = snap.data();
          setAdmin({
            uid: u.uid,
            email: u.email || '',
            role: data.role || 'admin',
            permissions: data.permissions || {},
          });
        }
      } catch { /* No profile means no admin permissions. */ }
    });
    return () => { generation++; unsub(); };
  }, []);

  return <AdminContext.Provider value={admin}>{children}</AdminContext.Provider>;
};

export function useAdmin(): AdminData | null {
  return useContext(AdminContext);
}

export function useCanDelete(): boolean {
  const admin = useAdmin();
  return admin?.permissions?.manage_content === true || admin?.role === 'super_admin';
}

export function useCanManageUsers(): boolean {
  const admin = useAdmin();
  return admin?.permissions?.manage_users === true || admin?.role === 'super_admin';
}
