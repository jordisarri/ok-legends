import React, { useEffect, useState } from 'react';
import { Character, Cycle, KeyPose, UsageEntry, imageModelLabel } from './types/studio';
import {
  addUsage,
  exportBackup,
  importBackup,
  listCharacters,
  listCycles,
  listPoses,
  listUsage,
  removeCharacter,
  removeCycle,
  removePose,
  saveCharacter,
  saveCycle,
  savePose,
} from './lib/db';
import { Settings, loadSettings, saveSettings } from './lib/settings';
import { CharactersTab } from './components/CharactersTab';
import { PosesTab } from './components/PosesTab';
import { CyclesTab } from './components/CyclesTab';
import { SettingsPanel } from './components/SettingsPanel';

type Tab = 'characters' | 'poses' | 'cycles' | 'review' | 'export';


export const App: React.FC = () => {
  const [tab, setTab] = useState<Tab>('characters');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [poses, setPoses] = useState<KeyPose[]>([]);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [usage, setUsage] = useState<UsageEntry[]>([]);

  const handleSettings = (next: Settings) => {
    setSettings(next);
    saveSettings(next);
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  useEffect(() => {
    (async () => {
      const [chars, allPoses, allCycles, allUsage] = await Promise.all([listCharacters(), listPoses(), listCycles(), listUsage()]);
      setCharacters(chars);
      setPoses(allPoses);
      setCycles(allCycles);
      setUsage(allUsage);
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
    const [chars, allPoses, allCycles] = await Promise.all([listCharacters(), listPoses(), listCycles()]);
    setCharacters(chars);
    setPoses(allPoses);
    setCycles(allCycles);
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

  const handleSaveCycle = async (c: Cycle) => {
    await saveCycle(c);
    setCycles(await listCycles());
  };

  const handleDeleteCycle = async (id: string) => {
    await removeCycle(id);
    setCycles(await listCycles());
  };

  const handleUsage = async (e: UsageEntry) => {
    await addUsage(e);
    setUsage(await listUsage());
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
      const [chars, allPoses, allCycles, allUsage] = await Promise.all([listCharacters(), listPoses(), listCycles(), listUsage()]);
      setCharacters(chars);
      setPoses(allPoses);
      setCycles(allCycles);
      setUsage(allUsage);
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
          <span className="sub">{imageModelLabel(settings.model.trim())} · 512×512 · Phaser 4</span>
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
        <SettingsPanel settings={settings} onChange={handleSettings} onNotify={notify} />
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
            settings={settings}
            onUsage={handleUsage}
            onNotify={notify}
          />
        )}

        {tab === 'poses' && (
          <PosesTab
            character={selectedCharacter}
            poses={poses}
            onSavePose={handleSavePose}
            onDeletePose={handleDeletePose}
            settings={settings}
            onUsage={handleUsage}
            onNotify={notify}
          />
        )}

        {tab === 'cycles' && (
          <CyclesTab
            character={selectedCharacter}
            poses={poses}
            cycles={cycles}
            usage={usage}
            settings={settings}
            onSaveCycle={handleSaveCycle}
            onDeleteCycle={handleDeleteCycle}
            onUsage={handleUsage}
            onNotify={notify}
          />
        )}

        {(tab === 'review' || tab === 'export') && (
          <section className="card muted">
            <h3>Pròxima fase</h3>
            <p>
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
          Cicles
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
