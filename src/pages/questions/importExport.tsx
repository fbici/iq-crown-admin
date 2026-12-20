import { ArrowDownUp } from 'lucide-react';
import React, { useState, useRef } from 'react';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { stripHtml, parseCsv } from '../../utils/validation';
import { logAudit } from '../../utils/audit';
import { glass } from '../../styles/glass';

interface ImportPreview {
  questions: any[];
  errors: string[];
  valid: number;
  invalid: number;
}

/** Import/Export des questions STANDARD (quiz / millionnaire / défi).
 *  Les questions continentales (continentId/countryId) sont exclues —
 *  gérées par la page Continental. */
export const QuestionsImportExportPage: React.FC = () => {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const content = ev.target?.result as string;
        let data: any[];

        if (file.name.endsWith('.json')) {
          data = JSON.parse(content);
        } else if (file.name.endsWith('.csv')) {
          data = parseCsv(content);
        } else {
          setPreview({ questions: [], errors: ['Format non supporté. Utilisez JSON ou CSV.'], valid: 0, invalid: 0 });
          return;
        }

        const errors: string[] = [];
        let valid = 0;
        let invalid = 0;

        data.forEach((q, i) => {
          if (q.continentId || q.countryId) {
            errors.push(`Ligne ${i + 1}: question continentale → utiliser la page Continental`); invalid++; return;
          }
          if (!q.text) { errors.push(`Ligne ${i + 1}: texte manquant`); invalid++; return; }
          if (!q.options || (Array.isArray(q.options) && q.options.length !== 4)) {
            if (!q.option1 || !q.option2 || !q.option3 || !q.option4) {
              errors.push(`Ligne ${i + 1}: exactement 4 options requises`); invalid++; return;
            }
            q.options = [q.option1, q.option2, q.option3, q.option4];
          }
          const ci = q.correctIndex !== undefined ? parseInt(q.correctIndex, 10) : NaN;
          if (Number.isNaN(ci) || ci < 0 || ci > 3) {
            errors.push(`Ligne ${i + 1}: correctIndex invalide (0-3)`); invalid++; return;
          }
          if (!q.category) { errors.push(`Ligne ${i + 1}: catégorie manquante`); invalid++; return; }
          const diff = parseInt(q.difficulty, 10);
          if (!Number.isNaN(diff) && (diff < 1 || diff > 3)) {
            errors.push(`Ligne ${i + 1}: difficulté invalide (1-3)`); invalid++; return;
          }
          q.correctIndex = ci;
          valid++;
        });

        setPreview({ questions: data, errors, valid, invalid });
      } catch (err: any) {
        setPreview({ questions: [], errors: [`Erreur de parsing: ${err.message}`], valid: 0, invalid: 1 });
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!preview) return;
    setImporting(true);
    const errors: string[] = [];
    let success = 0;

    try {
      const validQuestions = preview.questions.filter(
        q => q.text && q.options?.length === 4 && q.category && !q.continentId && !q.countryId,
      );

      for (let i = 0; i < validQuestions.length; i += 500) {
        const chunk = validQuestions.slice(i, i + 500);
        const promises = chunk.map(q => {
          const data = {
            text: stripHtml(String(q.text).substring(0, 5000)),
            options: q.options.map((o: string) => stripHtml(String(o).substring(0, 500))),
            correctIndex: q.correctIndex,
            category: String(q.category).substring(0, 100),
            difficulty: parseInt(q.difficulty, 10) || 2,
            timeLimitSeconds: parseInt(q.timeLimitSeconds, 10) || 30,
            explanation: q.explanation ? stripHtml(String(q.explanation).substring(0, 2000)) : '',
            createdAt: new Date().toISOString(),
          };
          return addDoc(collection(db, 'questions'), data).then(() => success++).catch((e: any) => errors.push(e.message));
        });
        await Promise.all(promises);
      }

      await logAudit('create', 'question', 'bulk-import', {
        details: `import de ${success} questions standard`,
        newValue: { count: success },
      });
      setImportResult({ success, errors });
    } catch (err: any) {
      errors.push(err.message);
      setImportResult({ success, errors });
    }
    setImporting(false);
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setExporting(true);
    try {
      const snap = await getDocs(collection(db, 'questions'));
      const questions = snap.docs.map(d => d.data()).filter(q => !q.continentId && !q.countryId);

      let content: string;
      let filename: string;
      let mimeType: string;

      if (format === 'json') {
        content = JSON.stringify(questions, null, 2);
        filename = `questions_standard_${new Date().toISOString().slice(0, 10)}.json`;
        mimeType = 'application/json';
      } else {
        const headers = ['text', 'options', 'correctIndex', 'category', 'difficulty', 'timeLimitSeconds', 'explanation'];
        const csvRows = [headers.join(',')];
        questions.forEach(q => {
          csvRows.push(headers.map(h => {
            const val = h === 'options' ? JSON.stringify(q[h]) : (q[h] ?? '');
            return `"${String(val).replace(/"/g, '""')}"`;
          }).join(','));
        });
        content = csvRows.join('\n');
        filename = `questions_standard_${new Date().toISOString().slice(0, 10)}.csv`;
        mimeType = 'text/csv';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) { alert(`Erreur: ${err.message}`); }
    setExporting(false);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      <div style={{ marginBottom: 28 }}>
        <h2 className="page-title studio-subpage-title"><ArrowDownUp className="template-section-icon" size={24} aria-hidden="true" /> Import / Export — Questions standard
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
          Quiz, Millionnaire, Défi du jour (les questions continentales gérées ailleurs)
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Import */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.1) }}>
          <div className="studio-subpage-glow" style={glass.glow('#4169e1')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Importer</h3>
          <div style={{ border: '2px dashed #1e293b', borderRadius: 12, padding: 32, textAlign: 'center', cursor: 'pointer', marginBottom: 16 }} onClick={() => fileInputRef.current?.click()}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#475569" style={{ marginBottom: 8 }}><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Glissez un fichier JSON ou CSV</div>
            <div style={{ color: '#475569', fontSize: 11, marginTop: 4 }}>ou cliquez pour sélectionner</div>
          </div>
          <input ref={fileInputRef} type="file" accept=".json,.csv" style={{ display: 'none' }} onChange={handleFileSelect} />

          {preview && (
            <div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <span className="tag tag-green">{preview.valid} valides</span>
                <span className="tag tag-red">{preview.invalid} invalides</span>
              </div>
              {preview.errors.length > 0 && (
                <div style={{ maxHeight: 150, overflowY: 'auto', background: 'var(--bg-input)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
                  {preview.errors.map((e, i) => <div key={i} style={{ color: '#ef4444', fontSize: 11, marginBottom: 4 }}>{e}</div>)}
                </div>
              )}
              <button className="btn btn-primary" onClick={handleImport} disabled={importing || preview.valid === 0}>
                {importing ? 'Importation...' : `Importer ${preview.valid} questions`}
              </button>
            </div>
          )}

          {importResult && (
            <div style={{ marginTop: 12, padding: 12, background: importResult.errors.length === 0 ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)', borderRadius: 8, border: `1px solid ${importResult.errors.length === 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}` }}>
              <div style={{ color: importResult.errors.length === 0 ? '#10b981' : '#ef4444', fontSize: 13, fontWeight: 600 }}>
                {importResult.success} questions importées
              </div>
            </div>
          )}
        </div>

        {/* Export */}
        <div className="studio-subpage-panel" style={{ ...glass.card, ...glass.slideIn(0.2) }}>
          <div className="studio-subpage-glow" style={glass.glow('#10b981')} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>Exporter</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>
            Exporte toutes les questions <b>sans</b> continentId/countryId (standard)
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button className="btn btn-primary" onClick={() => handleExport('json')} disabled={exporting} style={{ justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              {exporting ? 'Exportation...' : 'Exporter en JSON'}
            </button>
            <button className="btn btn-secondary" onClick={() => handleExport('csv')} disabled={exporting} style={{ justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              {exporting ? 'Exportation...' : 'Exporter en CSV'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
