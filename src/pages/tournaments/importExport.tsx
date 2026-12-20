import { ArrowDownUp } from 'lucide-react';
import React, { useState, useRef } from 'react';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { parseCsv } from '../../utils/validation';
import { glass } from '../../styles/glass';

export const TournamentImportExportPage: React.FC = () => {
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const errors: string[] = [];
    let success = 0;

    try {
      const content = await file.text();
      let data: any[];
      if (file.name.endsWith('.json')) { data = JSON.parse(content); }
      else if (file.name.endsWith('.csv')) {
        data = parseCsv(content);
      } else { errors.push('Format non supporté'); setImportResult({ success: 0, errors }); setImporting(false); return; }

      for (const t of data) {
        if (!t.name) { errors.push(`Tournoi sans nom ignoré`); continue; }
        try {
          const allowed: Record<string, any> = {};
          const allowedKeys = ['name', 'description', 'image', 'color', 'icon', 'gameMode', 'categories', 'leagues', 'languages', 'maxParticipants', 'status'];
          for (const key of allowedKeys) { if (t[key] !== undefined) allowed[key] = t[key]; }
          allowed.name = String(t.name).substring(0, 200);
          allowed.description = String(t.description || '').substring(0, 2000);
          await addDoc(collection(db, 'tournaments'), {
            ...allowed, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            currentParticipants: 0, questionsCount: 0, gamesPlayed: 0, xpDistributed: 0, coinsDistributed: 0, adRevenue: 0,
          });
          success++;
        } catch (err: any) { errors.push(err.message); }
      }
      setImportResult({ success, errors });
    } catch (err: any) { errors.push(err.message); setImportResult({ success, errors }); }
    setImporting(false);
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setExporting(true);
    try {
      const snap = await getDocs(collection(db, 'tournaments'));
      const tournaments = snap.docs.map(d => d.data());
      let content: string; let filename: string; let mimeType: string;

      if (format === 'json') {
        content = JSON.stringify(tournaments, null, 2);
        filename = `tournois_${new Date().toISOString().slice(0, 10)}.json`;
        mimeType = 'application/json';
      } else {
        const headers = ['name', 'status', 'gameMode', 'startDate', 'endDate', 'maxParticipants', 'currentParticipants'];
        const csvRows = [headers.join(',')];
        tournaments.forEach(t => { csvRows.push(headers.map(h => `"${String(t[h] ?? '').replace(/"/g, '""')}"`).join(',')); });
        content = csvRows.join('\n');
        filename = `tournois_${new Date().toISOString().slice(0, 10)}.csv`;
        mimeType = 'text/csv';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) { alert(`Erreur: ${err.message}`); }
    setExporting(false);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="page-title studio-subpage-title"><ArrowDownUp className="template-section-icon" size={24} aria-hidden="true" /> Import / Export
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Importez et exportez les tournois</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.1) }}>
          <div className="studio-subpage-glow" style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Importer</h3>
          <div style={{ border: '2px dashed #1e293b', borderRadius: 12, padding: 32, textAlign: 'center', cursor: 'pointer', marginBottom: 16 }} onClick={() => fileInputRef.current?.click()}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#475569" style={{ marginBottom: 8 }}><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>JSON ou CSV</div>
          </div>
          <input ref={fileInputRef} type="file" accept=".json,.csv" style={{ display: 'none' }} onChange={handleImport} />
          {importing && <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Importation...</div>}
          {importResult && (
            <div style={{ padding: 12, background: importResult.errors.length === 0 ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)', borderRadius: 8, border: `1px solid ${importResult.errors.length === 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}` }}>
              <div style={{ color: importResult.errors.length === 0 ? '#10b981' : '#ef4444', fontSize: 13, fontWeight: 600 }}>{importResult.success} tournois importés</div>
              {importResult.errors.map((e, i) => <div key={i} style={{ color: '#ef4444', fontSize: 11, marginTop: 4 }}>{e}</div>)}
            </div>
          )}
        </div>

        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.2) }}>
          <div className="studio-subpage-glow" style={glass.glow('#10b981')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Exporter</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>Exportez tous les tournois</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button className="btn btn-primary" onClick={() => handleExport('json')} disabled={exporting} style={{ justifyContent: 'center' }}>
              {exporting ? '...' : 'Exporter en JSON'}
            </button>
            <button className="btn btn-secondary" onClick={() => handleExport('csv')} disabled={exporting} style={{ justifyContent: 'center' }}>
              {exporting ? '...' : 'Exporter en CSV'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
