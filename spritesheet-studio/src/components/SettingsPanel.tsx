import React, { useState } from 'react';
import { IMAGE_MODELS, imageModelLabel } from '../types/studio';
import { Settings, cleanWorkerUrl, isWorkerConfigured, missingWorkerFields } from '../lib/settings';
import { listModels } from '../lib/gemini';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onNotify: (msg: string) => void;
}

export const SettingsPanel: React.FC<Props> = ({ settings, onChange, onNotify }) => {
  const [checking, setChecking] = useState(false);
  const [report, setReport] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v });

  const check = async () => {
    const missing = missingWorkerFields(settings);
    if (missing.length) {
      setReport({ ok: false, text: `Falta ${missing.join(' i ')}.` });
      onNotify(`Falta ${missing.join(' i ')}.`);
      return;
    }
    setChecking(true);
    setReport({ ok: true, text: `Connectant amb ${cleanWorkerUrl(settings.workerUrl)}/models …` });
    try {
      const models = await listModels(settings);
      const found = models.find((m) => m.name === settings.model.trim());
      const similar = models.filter((m) => /image|banana/i.test(m.name)).map((m) => m.name);
      setReport({
        ok: !!found,
        text:
          `${found ? '✓ Connexió correcta. El model existeix' : '✓ Connexió correcta, però el model NO apareix a la llista'} (${models.length} models visibles).` +
          (similar.length ? ` Models d'imatge disponibles: ${similar.join(', ')}.` : ''),
      });
      onNotify(found ? 'Connexió i model correctes.' : 'Connexió correcta, però el model no existeix.');
    } catch (e) {
      setReport({ ok: false, text: `✗ ${(e as Error).message}` });
      onNotify('No s\'ha pogut comprovar la connexió.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <details className="card settings">
      <summary>
        Ajustos · {imageModelLabel(settings.model.trim() || '—')} · {isWorkerConfigured(settings) ? 'Worker configurat' : 'Worker sense configurar'}
      </summary>
      <div className="form-grid" style={{ marginTop: 10 }}>
        <label>
          Model d'imatge (Gemini)
          <input
            list="image-models"
            value={settings.model}
            onChange={(e) => set('model', e.target.value)}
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
        <label>
          Adreça del Worker
          <input
            type="url"
            placeholder="https://studio-gemini.….workers.dev"
            value={settings.workerUrl}
            onChange={(e) => set('workerUrl', e.target.value)}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <label>
          Contrasenya del Worker (STUDIO_TOKEN)
          <input type="password" autoComplete="off" value={settings.workerToken} onChange={(e) => set('workerToken', e.target.value)} />
        </label>
        <p className="hint">La clau de Gemini viu només al Worker. Aquí només hi ha l'adreça i la contrasenya del Worker, desades en aquest navegador.</p>
        <div className="row-gap">
          <button type="button" className="btn btn-secondary" disabled={checking} onClick={check}>
            {checking ? 'Comprovant…' : 'Comprovar connexió i model'}
          </button>
        </div>
        {report && (
          <div role="status" className={`badge ${report.ok ? 'badge-ok' : 'badge-warn'}`} style={{ display: 'block', borderRadius: 10, whiteSpace: 'normal', wordBreak: 'break-word' }}>
            {report.text}
          </div>
        )}
        <div className="two-col">
          <label>
            Preu estimat per imatge ($)
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.001"
              placeholder="buit = sense cost"
              value={settings.pricePerImage ?? ''}
              onChange={(e) => set('pricePerImage', e.target.value === '' ? null : Math.max(0, Number(e.target.value)))}
            />
          </label>
          <label>
            Avís si canvia la zona fixa (%)
            <input type="number" inputMode="decimal" min="0.1" step="0.1" value={settings.changedWarnPct} onChange={(e) => set('changedWarnPct', Number(e.target.value) || 2)} />
          </label>
        </div>
        <p className="hint">El preu l'has de posar tu amb la tarifa vigent de Google: l'app no se l'inventa. Sense preu només compta crides.</p>
        <label className="checkbox-row">
          <input type="checkbox" checked={settings.enclosedHoles} onChange={(e) => set('enclosedHoles', e.target.checked)} />
          Treure també els forats blancs tancats grans (pot menjar-se equipacions blanques)
        </label>
        <label>
          Paràmetres extra de la petició (JSON, avançat)
          <textarea
            rows={3}
            placeholder='{"generationConfig": {…}}'
            value={settings.extraJson}
            onChange={(e) => set('extraJson', e.target.value)}
            spellCheck={false}
            style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '0.8rem' }}
          />
        </label>
      </div>
    </details>
  );
};
