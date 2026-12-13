import React, { useEffect, useState } from 'react';
import { Character, DEFAULT_IMAGE_MODEL, IMAGE_MODELS, KeyPose, imageModelLabel } from './types/studio';
import {
  exportBackup,
  importBackup,
  listCharacters,
  listPoses,
  removeCharacter,
  removePose,
  saveCharacter,
  savePose,
} from './lib/db';
import { CharactersTab } from './components/CharactersTab';
import { PosesTab } from './components/PosesTab';

type Tab = 'characters' | 'poses' | 'cycles' | 'review' | 'export';

const MODEL_STORAGE_KEY = 'spritesheet-studio:image-model';

export const App: React.FC = () => {
  const [tab, setTab] = useState<Tab>('characters');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [poses, setPoses] = useState<KeyPose[]>([]);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [imageModel, setImageModel] = useState<string>(
    () => localStorage.getItem(MODEL_STORAGE_KEY) || DEFAULT_IMAGE_MODEL
  );

  const handleModelChange = (value: string) => {
    setImageModel(value);
    const trimmed = value.trim();
    if (trimmed) localStorage.setItem(MODEL_STORAGE_KEY, trimmed);
    else localStorage.removeItem(MODEL_STORAGE_KEY);
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  useEffect(() => {
    (async () => {
      const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
      setCharacters(chars);
      setPoses(allPoses);
      if (chars.length > 0) setSelectedCharId(chars[0].id);
    })();
  }, []);

  const selectedCharacter = characters.find((c) => c.id === selectedCharId) || null;

  const handleSaveCharacter = async (c: Character) => {
    await saveCharacter(c);
    setCharacters(await listCharacters());
  };

  const handleDeleteCharacter = async (id: string) => {
    await removeCharacter(id);
    const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
    setCharacters(chars);
    setPoses(allPoses);
    setSelectedCharId(chars[0]?.id ?? null);
  };

  const handleSavePose = async (p: KeyPose) => {
    await savePose(p);
    setPoses(await listPoses());
  };

  const handleDeletePose = async (id: string) => {
    await removePose(id);
    setPoses(await listPoses());
  };

  const handleExportJson = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsubasa-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Còpia local exportada.');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(JSON.parse(text));
      const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
      setCharacters(chars);
      setPoses(allPoses);
      if (!selectedCharId && chars.length > 0) setSelectedCharId(chars[0].id);
      notify('Còpia restaurada correctament!');
    } catch {
      notify("No s'ha pogut llegir el fitxer de còpia.");
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>Tsubasa SpriteStudio</h1>
          <span className="sub">{imageModelLabel(imageModel.trim() || DEFAULT_IMAGE_MODEL)} · 512×512 · Phaser 4</span>
        </div>
        <div className="row-gap">
          <button type="button" className="btn-mini" onClick={handleExportJson}>
            Backup
          </button>
          <label className="btn-mini file-btn">
            Restaurar
            <input type="file" accept="application/json" hidden onChange={(e) => handleImportJson(e.target.files?.[0])} />
          </label>
        </div>
      </header>

      <div className="model-bar">
        <label>
          Model d'imatge (Gemini)
          <input
            list="image-models"
            value={imageModel}
            onChange={(e) => handleModelChange(e.target.value)}
            placeholder={DEFAULT_IMAGE_MODEL}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <datalist id="image-models">
          {IMAGE_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </datalist>
      </div>

      {toast && <div className="toast">{toast}</div>}

      <main className="main-content">
        {tab === 'characters' && (
          <CharactersTab
            characters={characters}
            selectedId={selectedCharId}
            onSelect={setSelectedCharId}
            onSave={handleSaveCharacter}
            onDelete={handleDeleteCharacter}
            onNotify={notify}
          />
        )}

        {tab === 'poses' && (
          <PosesTab
            character={selectedCharacter}
            poses={poses}
            onSavePose={handleSavePose}
            onDeletePose={handleDeletePose}
            onNotify={notify}
          />
        )}

        {(tab === 'cycles' || tab === 'review' || tab === 'export') && (
          <section className="card muted">
            <h3>Pròxima fase</h3>
            <p>
              {tab === 'cycles' && "Fase (b): Cicles d'animació, prompt d'edició estricta, alineació OpenCV ORB+RANSAC i neteja de fons."}
              {tab === 'review' && 'Fase (c): Previsualització 5-8 fps, pell de ceba, mida 60 px vs cinemàtica, silueta i mapa de diferències.'}
              {tab === 'export' && 'Fase (d): Full de sprites 512×512 PNG + atles JSON per a Phaser 4 + GIF.'}
            </p>
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button type="button" className={tab === 'characters' ? 'active' : ''} onClick={() => setTab('characters')}>
          Personatges
        </button>
        <button type="button" className={tab === 'poses' ? 'active' : ''} onClick={() => setTab('poses')}>
          Poses clau
        </button>
        <button type="button" className={tab === 'cycles' ? 'active' : ''} onClick={() => setTab('cycles')}>
          Cicles (b)
        </button>
        <button type="button" className={tab === 'review' ? 'active' : ''} onClick={() => setTab('review')}>
          Revisió (c)
        </button>
        <button type="button" className={tab === 'export' ? 'active' : ''} onClick={() => setTab('export')}>
          Export (d)
        </button>
      </nav>
    </div>
  );
};

export default App;
