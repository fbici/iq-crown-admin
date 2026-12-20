import { useEditorDialog } from '../../hooks/useEditorDialog';
import { HelpCircle, Gamepad2, CircleDollarSign, CalendarDays, Globe2, ImagePlus, X } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { logger } from '../../utils/logger';
import { sanitizeText, stripHtml, validateForm, validateRequired, validateLength } from '../../utils/validation';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../config/firebase';
import { IQuestion } from '../../interfaces';
import { CONTINENTS, STANDARD_CATS, CONTINENTAL_CATS } from '../../config/continentalData';

interface Props {
  question: IQuestion | null;
  onClose: () => void;
  onSaved: () => void;
}

export const QuestionFormDialog: React.FC<Props> = ({ question, onClose, onSaved }) => {
  const dialogRef = useEditorDialog(onClose);
  const isEditing = !!question;
  const [mode, setMode] = useState<string>(question?.continentId ? 'continental' : 'quiz');
  const [continent, setContinent] = useState(question?.continentId || '');
  const [country, setCountry] = useState(question?.countryId || '');
  const [category, setCategory] = useState(question?.category || '');
  const [text, setText] = useState(question?.text || '');
  const [options, setOptions] = useState<string[]>(question?.options || ['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(question?.correctIndex ?? 0);
  const [difficulty, setDifficulty] = useState(question?.difficulty || 2);
  const [timeLimit, setTimeLimit] = useState(question?.timeLimitSeconds || 30);
  const [explanation, setExplanation] = useState(question?.explanation || '');
  const [saving, setSaving] = useState(false);
  // Image illustrative: soit une URL existante (édition), soit un fichier
  // local à téléverser à l'enregistrement.
  const [imageUrl, setImageUrl] = useState(question?.imageUrl || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const isContinental = mode === 'continental';
  const countries = continent ? (CONTINENTS.find(c => c.id === continent)?.countries || []) : [];
  const cats = isContinental ? CONTINENTAL_CATS : STANDARD_CATS;

  const [errors, setErrors] = useState<string[]>([]);

  const handleSave = async () => {
    const validationErrors = validateForm([
      { value: text, field: 'Question', validator: (v) => validateRequired(v, 'Question') },
      { value: text, field: 'Question', validator: (v) => validateLength(v, 'text') },
      ...options.map((opt, i) => ({
        value: opt, field: `Réponse ${String.fromCharCode(65 + i)}`,
        validator: (v: string) => validateRequired(v, `Réponse ${String.fromCharCode(65 + i)}`),
      })),
    ]);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      let cat = category;
      if (isContinental && country && category) cat = `${country}_${category}`;

      // Téléversement de l'image (best-effort: une erreur d'upload ne
      // doit pas faire échouer l'enregistrement de la question).
      let finalImageUrl = imageUrl || '';
      if (imageFile) {
        try {
          const ext = (imageFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
          const path = `questions/${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
          const up = await uploadBytes(ref(storage, path), imageFile);
          finalImageUrl = await getDownloadURL(up.ref);
        } catch (uploadErr) {
          logger.error('[QuestionForm] upload image', uploadErr);
        }
      }

      const data = {
        text: stripHtml(text.trim()),
        options: options.map(o => stripHtml(o.trim())),
        correctIndex,
        category: cat,
        difficulty,
        timeLimitSeconds: timeLimit,
        explanation: explanation ? stripHtml(explanation.trim()) : '',
        continentId: isContinental ? continent : null,
        countryId: isContinental ? country : null,
        imageUrl: finalImageUrl || null,
        updatedAt: new Date().toISOString(),
      };

      if (isEditing && question) {
        await updateDoc(doc(db, 'questions', question.id), data);
      } else {
        await addDoc(collection(db, 'questions'), { ...data, createdAt: new Date().toISOString() });
      }
      onSaved();
    } catch (e) { logger.error(e); }
    setSaving(false);
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog studio-editor studio-editor-question" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="question-editor-title" onClick={e => e.stopPropagation()}>
        <div className="dialog-header">
          <span className="studio-editor-icon"><HelpCircle size={21} aria-hidden="true" /></span>
          <div className="studio-editor-heading"><h3 id="question-editor-title">{isEditing ? 'Modifier la question' : 'Nouvelle question'}</h3><p>Choisissez le mode, rédigez la question et indiquez la bonne réponse.</p></div>
          <button type="button" className="btn btn-ghost" aria-label="Fermer" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dialog-body">
          {errors.length > 0 && (
            <div className="studio-editor-errors" role="alert">
              {errors.map((err, i) => (
                <div key={i}>
                  {err}
                </div>
              ))}
            </div>
          )}
          {/* Mode */}
          <div className="form-group">
            <p className="form-label">Mode de jeu</p>
            <div className="studio-editor-choices">
              {[
                { id: 'quiz', label: 'Quiz', icon: Gamepad2 },
                { id: 'millionaire', label: 'Millionnaire', icon: CircleDollarSign },
                { id: 'daily', label: 'Défi du jour', icon: CalendarDays },
                { id: 'continental', label: 'Continental', icon: Globe2 },
              ].map(m => (
                <button
                  key={m.id}
                  aria-pressed={mode === m.id}
                  className="btn"
                  onClick={() => { setMode(m.id); setCategory(''); setContinent(''); setCountry(''); }}
                  style={{
                    background: mode === m.id ? 'rgba(65,105,225,0.15)' : 'var(--bg-input)',
                    border: `1px solid ${mode === m.id ? '#4169e1' : 'var(--border)'}`,
                    color: mode === m.id ? '#4169e1' : 'var(--text-secondary)',
                    flex: 1,
                  }}
                >
                  <m.icon size={15} aria-hidden="true" /> {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Continental sub-selections */}
          {isContinental && (
            <div className="form-group" style={{ background: 'rgba(6,182,212,0.05)', padding: 16, borderRadius: 12, border: '1px solid rgba(6,182,212,0.2)' }}>
              <label className="form-label" style={{ color: '#06b6d4' }}>Sélection Continental</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label className="form-label" htmlFor="question-continent">Continent</label>
                  <select id="question-continent" className="form-select" value={continent} onChange={e => { setContinent(e.target.value); setCountry(''); setCategory(''); }}>
                    <option value="">Choisir</option>
                    {CONTINENTS.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label className="form-label" htmlFor="question-country">Pays</label>
                  <select id="question-country" className="form-select" value={country} onChange={e => { setCountry(e.target.value); setCategory(''); }} disabled={!continent}>
                    <option value="">Choisir</option>
                    {countries.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              {country && (
                <div style={{ marginTop: 10 }}>
                  <label className="form-label" htmlFor="question-category">Catégorie</label>
                  <select id="question-category" className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                    <option value="">Choisir</option>
                    {CONTINENTAL_CATS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Standard category */}
          {!isContinental && (
            <div className="form-group">
              <label className="form-label" htmlFor="question-category">Catégorie</label>
              <select id="question-category" className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                <option value="">Sélectionner</option>
                {STANDARD_CATS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          )}

          {/* Question */}
          <div className="form-group">
            <label className="form-label" htmlFor="question-text">Question</label>
            <textarea id="question-text" className="form-textarea" value={text} onChange={e => setText(e.target.value)} placeholder="Tapez votre question..." rows={3} />
          </div>

          {/* Options */}
          <div className="form-group">
            <p className="form-label">Réponses <small>· Sélectionnez la bonne réponse</small></p>
            {options.map((opt, i) => (
              <div className="studio-answer-row" key={i} style={{
                display: 'flex', gap: 10, marginBottom: 8, padding: '10px 12px', borderRadius: 12,
                background: correctIndex === i ? 'rgba(16,185,129,0.08)' : 'var(--bg-input)',
                border: `1px solid ${correctIndex === i ? '#10b981' : 'var(--border)'}`,
              }}>
                <button
                  aria-pressed={correctIndex === i} aria-label={`Bonne réponse : ${String.fromCharCode(65 + i)}`}
                  onClick={() => setCorrectIndex(i)}
                  style={{
                    width: 32, height: 32, borderRadius: 8, border: `1px solid ${correctIndex === i ? '#10b981' : 'var(--border)'}`,
                    background: correctIndex === i ? 'rgba(16,185,129,0.15)' : 'var(--bg-card)',
                    color: correctIndex === i ? '#10b981' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600,
                  }}
                >
                  {correctIndex === i ? '✓' : String.fromCharCode(65 + i)}
                </button>
                <input
                  className="form-input" aria-label={`Réponse ${String.fromCharCode(65 + i)}`} value={opt} onChange={e => {
                    const newOpts = [...options]; newOpts[i] = e.target.value; setOptions(newOpts);
                  }}
                  placeholder={`Réponse ${String.fromCharCode(65 + i)}`}
                  style={{ flex: 1 }}
                />
              </div>
            ))}
          </div>

          {/* Difficulty + Time */}
          <div className="studio-editor-field-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Difficulté</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { v: 1, l: 'Facile', c: '#10b981' },
                  { v: 2, l: 'Moyen', c: '#ffd700' },
                  { v: 3, l: 'Difficile', c: '#ef4444' },
                ].map(d => (
                  <button key={d.v} aria-pressed={difficulty === d.v} className="btn" onClick={() => setDifficulty(d.v)} style={{
                    flex: 1, background: difficulty === d.v ? `${d.c}18` : 'var(--bg-input)',
                    border: `1px solid ${difficulty === d.v ? d.c : 'var(--border)'}`,
                    color: difficulty === d.v ? d.c : 'var(--text-secondary)',
                  }}>
                    {d.l}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group" style={{ width: 120 }}>
              <label className="form-label" htmlFor="question-timeLimit">Temps (sec)</label>
              <input id="question-timeLimit" className="form-input" type="number" value={timeLimit} onChange={e => setTimeLimit(parseInt(e.target.value) || 30)} min={5} max={300} />
            </div>
          </div>

          {/* Explanation */}
          <div className="form-group">
            <label className="form-label" htmlFor="question-explanation">Explication (optionnel)</label>
            <textarea id="question-explanation" className="form-textarea" value={explanation} onChange={e => setExplanation(e.target.value)} placeholder="Pourquoi cette réponse est correcte..." rows={2} />
          </div>

          {/* Image illustrative */}
          <div className="form-group">
            <label className="form-label">Image illustrative (optionnel)</label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {(imagePreview || imageUrl) && (
                <img
                  src={imagePreview || imageUrl}
                  alt=""
                  style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }}
                />
              )}
              <div style={{ display: 'flex', gap: 6, flex: 1, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
                  <ImagePlus size={16} /> {imageFile || imageUrl ? "Changer l’image" : "Choisir une image"}
                </button>
                {(imageUrl || imageFile) && (
                  <button
                    type="button" className="btn btn-ghost"
                    style={{ color: '#ef4444', fontSize: 12 }}
                    onClick={() => { setImageUrl(''); setImageFile(null); setImagePreview(''); }}
                  >
                    <X size={15} /> Retirer
                  </button>
                )}
              </div>
            </div>
            <input
              ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={e => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 5 * 1024 * 1024) {
                  setErrors(['Image trop lourde: 5 Mo maximum']);
                  return;
                }
                setErrors([]);
                setImageFile(f);
                setImagePreview(URL.createObjectURL(f));
              }}
            />
            <div style={{ fontSize: 11, color: '#475569', marginTop: 6 }}>
              JPG / PNG / WebP — 5 Mo max. Affichée dans les écrans de quiz.
            </div>
          </div>
        </div>

        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !text.trim()}>
            {saving ? 'Enregistrement...' : isEditing ? 'Enregistrer' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Question Detail Dialog ──────────────────────────

export const QuestionDetailDialog: React.FC<{
  question: IQuestion;
  onClose: () => void;
  onEdit: () => void;
}> = ({ question, onClose, onEdit }) => {
  const diffLabel = (d: number) => d === 1 ? 'Facile' : d === 2 ? 'Moyen' : d === 3 ? 'Difficile' : '—';
  const diffColor = (d: number) => d === 1 ? '#10b981' : d === 2 ? '#ffd700' : '#ef4444';

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <div className="dialog-header">
          <h3 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>Détail de la question</h3>
          <button className="btn btn-ghost" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#64748b"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
        <div className="dialog-body">
          {/* Image */}
          {question.imageUrl && (
            <div style={{ marginBottom: 16 }}>
              <img
                src={question.imageUrl}
                alt=""
                style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }}
              />
            </div>
          )}
          {/* Question text */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Question</div>
            <div style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{question.text}</div>
          </div>

          {/* Tags */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            <span className="tag tag-blue">{(question.category || '—').replace(/_/g, ' ')}</span>
            <span className="tag" style={{ background: `${diffColor(question.difficulty)}18`, color: diffColor(question.difficulty) }}>
              {diffLabel(question.difficulty)}
            </span>
            <span className="tag tag-cyan">{question.timeLimitSeconds || 30}s</span>
            {question.continentId ? (
              <span className="tag tag-violet">
                {question.continentId.replace(/_/g, ' ')} → {question.countryId?.replace(/_/g, ' ')}
              </span>
            ) : (
              <span className="tag tag-cyan">Quiz</span>
            )}
          </div>

          {/* Options */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>Réponses</div>
            {(question.options || []).map((opt, i) => {
              const isCorrect = i === (question as any).correctIndex;
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                  marginBottom: 6, borderRadius: 10,
                  background: isCorrect ? 'rgba(16,185,129,0.08)' : 'var(--bg-input)',
                  border: `1px solid ${isCorrect ? '#10b981' : 'var(--border)'}`,
                }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 6,
                    background: isCorrect ? 'rgba(16,185,129,0.15)' : 'var(--bg-card)',
                    border: `1px solid ${isCorrect ? '#10b981' : 'var(--border)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 600,
                    color: isCorrect ? '#10b981' : 'var(--text-muted)',
                  }}>
                    {isCorrect ? '✓' : String.fromCharCode(65 + i)}
                  </div>
                  <span style={{ color: isCorrect ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: 14 }}>
                    {opt}
                  </span>
                  {isCorrect && <span style={{ marginLeft: 'auto', color: '#10b981', fontSize: 12, fontWeight: 600 }}>Correcte</span>}
                </div>
              );
            })}
          </div>

          {/* Explanation */}
          {question.explanation && (
            <div style={{
              background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)',
              borderRadius: 10, padding: 14,
            }}>
              <div style={{ color: '#3b82f6', fontSize: 11, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Explication</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5 }}>{question.explanation}</div>
            </div>
          )}
        </div>

        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
          <button className="btn btn-primary" onClick={onEdit}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
            Modifier
          </button>
        </div>
      </div>
    </div>
  );
};
