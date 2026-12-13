import React, { useState } from 'react';
import { Character, RefImage, RefImageKind, UsageEntry } from '../types/studio';
import { Settings, isWorkerConfigured } from '../lib/settings';
import { generateImage } from '../lib/gemini';
import { callCost } from '../lib/usage';
import { buildModelSheetPrompt } from '../lib/prompts';
import { copyText, readImageFileAsDataUrl, shareImages } from '../lib/mobile';

interface Props {
  characters: Character[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSave: (char: Character) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  settings: Settings;
  onUsage: (e: UsageEntry) => Promise<void>;
  onNotify: (msg: string) => void;
}

function createEmptyCharacter(): Character {
  return {
    id: crypto.randomUUID(),
    name: '',
    age: '15',
    physique: 'Atlètic alt, proporcions Tsubasa (8,5 caps), cames llarguíssimes',
    hairStyle: 'Cabell curt esbullat amb serrell lateral',
    hairHex: '#1b1d24',
    eyeColor: 'Negre / Marró fosc',
    eyeHex: '#1f1612',
    skinHex: '#f1c6a8',
    kitPrimaryHex: '#1453b8',
    kitSecondaryHex: '#facc15',
    kitDetails: 'Samarreta màniga curta amb coll i ribets grocs, pantaló curt blau, mitgetes altes, patins quad clàssics blancs amb rodes fosques',
    dorsalNumber: '10',
    dorsalPlacement: 'Esquena centrada i cama dreta del pantaló',
    extraImmutableNotes: 'Guants esportius blancs i blaus, canyelleres sota les mitgetes',
    referenceImages: [],
    updatedAt: Date.now(),
  };
}

export const CharactersTab: React.FC<Props> = ({
  characters,
  selectedId,
  onSelect,
  onSave,
  onDelete,
  settings,
  onUsage,
  onNotify,
}) => {
  const active = characters.find((c) => c.id === selectedId) || null;
  const [draft, setDraft] = useState<Character | null>(null);
  const [generating, setGenerating] = useState(false);
  const [refKind, setRefKind] = useState<RefImageKind>('model_sheet');

  const current = draft ?? active;

  const startNew = () => {
    setDraft(createEmptyCharacter());
  };

  const editSelected = () => {
    if (active) setDraft({ ...active, referenceImages: [...active.referenceImages] });
  };

  const handleField = <K extends keyof Character>(key: K, val: Character[K]) => {
    if (!current) return;
    setDraft({ ...current, [key]: val });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) {
      onNotify('Posa un nom al jugador.');
      return;
    }
    const saved: Character = { ...draft, updatedAt: Date.now() };
    await onSave(saved);
    onSelect(saved.id);
    setDraft(null);
    onNotify(`Personatge "${saved.name}" desat.`);
  };

  const handleAddRefFiles = async (files: FileList | null) => {
    if (!files || !current) return;
    const added: RefImage[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readImageFileAsDataUrl(file);
      added.push({
        id: crypto.randomUUID(),
        kind: refKind,
        label: file.name,
        dataUrl,
        createdAt: Date.now(),
      });
    }
    if (added.length === 0) return;
    const updated: Character = {
      ...current,
      referenceImages: [...current.referenceImages, ...added],
      updatedAt: Date.now(),
    };
    if (draft) setDraft(updated);
    else await onSave(updated);
    onNotify(`${added.length} imatge(s) de referència afegida(es).`);
  };

  const handleRemoveRef = async (refId: string) => {
    if (!current) return;
    const updated: Character = {
      ...current,
      referenceImages: current.referenceImages.filter((r) => r.id !== refId),
      updatedAt: Date.now(),
    };
    if (draft) setDraft(updated);
    else await onSave(updated);
  };

  const modelSheetPrompt = current ? buildModelSheetPrompt(current) : '';

  const handleGenerateSheet = async () => {
    if (!current || draft) return;
    setGenerating(true);
    const entry = { id: crypto.randomUUID(), ts: Date.now(), characterId: current.id, kind: 'sheet' as const, model: settings.model.trim() };
    try {
      const result = await generateImage(settings, {
        prompt: modelSheetPrompt,
        images: current.referenceImages.map((r) => r.dataUrl),
        aspectRatio: '16:9',
      });
      await onUsage({ ...entry, ok: true, costUsd: callCost(settings, true) });
      const ref: RefImage = { id: crypto.randomUUID(), kind: 'model_sheet', label: 'Full de model generat', dataUrl: result.dataUrl, createdAt: Date.now() };
      await onSave({ ...current, referenceImages: [...current.referenceImages, ref], updatedAt: Date.now() });
      onNotify('Full de model generat i afegit a les referències.');
    } catch (e) {
      await onUsage({ ...entry, ok: false, costUsd: 0 });
      onNotify((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stack">
      <section className="card">
        <div className="row-between">
          <h2>1. Personatges ({characters.length})</h2>
          <button type="button" className="btn btn-primary" onClick={startNew}>
            + Nou jugador
          </button>
        </div>

        {characters.length > 0 && (
          <div className="chip-scroll">
            {characters.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${c.id === selectedId && !draft ? 'chip-active' : ''}`}
                onClick={() => {
                  setDraft(null);
                  onSelect(c.id);
                }}
              >
                <span className="dot" style={{ background: c.kitPrimaryHex }} />
                #{c.dorsalNumber} {c.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {!current && (
        <section className="card muted">
          Crea el teu primer jugador d'hoquei patins o tria'n un de la llista per generar el seu full de model amb Nano Banana.
        </section>
      )}

      {current && (
        <>
          <section className="card">
            <div className="row-between">
              <h3>{draft ? 'Editant fitxa immutable' : `Fitxa: ${current.name} (#${current.dorsalNumber})`}</h3>
              {!draft && (
                <div className="row-gap">
                  <button type="button" className="btn btn-secondary" onClick={editSelected}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={async () => {
                      if (confirm(`Eliminar "${current.name}" i totes les seves poses?`)) {
                        await onDelete(current.id);
                        onNotify('Personatge eliminat.');
                      }
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </div>

            {draft ? (
              <form className="form-grid" onSubmit={handleSave}>
                <label>
                  Nom del jugador
                  <input value={draft.name} onChange={(e) => handleField('name', e.target.value)} placeholder="Ex: Marc Valls" required />
                </label>

                <div className="two-col">
                  <label>
                    Edat
                    <input value={draft.age} onChange={(e) => handleField('age', e.target.value)} />
                  </label>
                  <label>
                    Dorsal (número)
                    <input value={draft.dorsalNumber} onChange={(e) => handleField('dorsalNumber', e.target.value)} />
                  </label>
                </div>

                <label>
                  Físic i proporcions
                  <input value={draft.physique} onChange={(e) => handleField('physique', e.target.value)} />
                </label>

                <label>
                  Pentinat
                  <input value={draft.hairStyle} onChange={(e) => handleField('hairStyle', e.target.value)} />
                </label>

                <div className="color-grid">
                  <label>
                    Cabell ({draft.hairHex})
                    <input type="color" value={draft.hairHex} onChange={(e) => handleField('hairHex', e.target.value)} />
                  </label>
                  <label>
                    Ulls ({draft.eyeHex})
                    <input type="color" value={draft.eyeHex} onChange={(e) => handleField('eyeHex', e.target.value)} />
                  </label>
                  <label>
                    Pell ({draft.skinHex})
                    <input type="color" value={draft.skinHex} onChange={(e) => handleField('skinHex', e.target.value)} />
                  </label>
                  <label>
                    Equipació 1 ({draft.kitPrimaryHex})
                    <input type="color" value={draft.kitPrimaryHex} onChange={(e) => handleField('kitPrimaryHex', e.target.value)} />
                  </label>
                  <label>
                    Equipació 2 ({draft.kitSecondaryHex})
                    <input type="color" value={draft.kitSecondaryHex} onChange={(e) => handleField('kitSecondaryHex', e.target.value)} />
                  </label>
                </div>

                <label>
                  Color d'ulls (descripció)
                  <input value={draft.eyeColor} onChange={(e) => handleField('eyeColor', e.target.value)} />
                </label>

                <label>
                  Equipació i patins
                  <textarea rows={2} value={draft.kitDetails} onChange={(e) => handleField('kitDetails', e.target.value)} />
                </label>

                <label>
                  On va el número del dorsal
                  <input value={draft.dorsalPlacement} onChange={(e) => handleField('dorsalPlacement', e.target.value)} />
                </label>

                <label>
                  Detalls que mai canvien
                  <textarea rows={2} value={draft.extraImmutableNotes} onChange={(e) => handleField('extraImmutableNotes', e.target.value)} />
                </label>

                <div className="row-gap">
                  <button type="submit" className="btn btn-primary">
                    Desar fitxa
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setDraft(null)}>
                    Cancel·lar
                  </button>
                </div>
              </form>
            ) : (
              <div className="summary-box">
                <p><strong>Físic:</strong> {current.physique}</p>
                <p><strong>Cabell:</strong> {current.hairStyle} (<code>{current.hairHex}</code>) · <strong>Ulls:</strong> {current.eyeColor} (<code>{current.eyeHex}</code>)</p>
                <p><strong>Equipació:</strong> <code>{current.kitPrimaryHex}</code> / <code>{current.kitSecondaryHex}</code> — {current.kitDetails}</p>
                <p><strong>Dorsal:</strong> #{current.dorsalNumber} ({current.dorsalPlacement})</p>
                {current.extraImmutableNotes && <p><strong>Fixos:</strong> {current.extraImmutableNotes}</p>}
              </div>
            )}
          </section>

          <section className="card">
            <h3>Imatges de referència ({current.referenceImages.length})</h3>
            <p className="hint">Puja aquí el full de model generat a Gemini (Nano Banana) o fulls d'expressions. S'adjuntaran com a guia a totes les poses.</p>

            <div className="row-wrap">
              <select value={refKind} onChange={(e) => setRefKind(e.target.value as RefImageKind)}>
                <option value="model_sheet">Full de model (turnaround)</option>
                <option value="expression">Expressions / cara</option>
                <option value="other">Altra referència</option>
              </select>
              <label className="btn btn-secondary file-btn">
                + Pujar imatge(s)
                <input type="file" accept="image/*" multiple hidden onChange={(e) => handleAddRefFiles(e.target.files)} />
              </label>
              {current.referenceImages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const res = await shareImages(
                      current.referenceImages.map((r, i) => ({ dataUrl: r.dataUrl, filename: `${current.name}_ref_${i + 1}.png` })),
                      `Referències ${current.name}`
                    );
                    if (res === 'unsupported') onNotify('Compartir arxius no suportat en aquest navegador; desa la imatge manualment.');
                  }}
                >
                  Compartir refs al mòbil
                </button>
              )}
            </div>

            {current.referenceImages.length > 0 && (
              <div className="thumb-grid">
                {current.referenceImages.map((ref) => (
                  <div key={ref.id} className="thumb-card">
                    <img src={ref.dataUrl} alt={ref.label} />
                    <div className="thumb-meta">
                      <span>{ref.kind === 'model_sheet' ? 'Model Sheet' : ref.kind === 'expression' ? 'Expressió' : 'Ref'}</span>
                      <button type="button" className="link-danger" onClick={() => handleRemoveRef(ref.id)}>
                        Treure
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="row-between">
              <h3>Prompt Full de Model (Nano Banana)</h3>
              <div className="row-gap">
                <button type="button" className="btn btn-primary" disabled={generating || !!draft || !isWorkerConfigured(settings)} onClick={handleGenerateSheet}>
                  {generating ? 'Generant…' : 'Generar amb Gemini'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const ok = await copyText(modelSheetPrompt);
                    onNotify(ok ? 'Prompt del full de model copiat!' : "No s'ha pogut copiar automàticament.");
                  }}
                >
                  Copiar prompt
                </button>
              </div>
            </div>
            <pre className="prompt-box">{modelSheetPrompt}</pre>
          </section>
        </>
      )}
    </div>
  );
};
