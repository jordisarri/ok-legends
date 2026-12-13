import React, { useMemo, useState } from 'react';
import {
  Character, Cycle, CycleFrame, FrameLetter, FrameVersion, KeyPose, UsageEntry,
} from '../types/studio';
import {
  ALL_PARTS, bodySideWarnings, buildEditPrompt, CYCLE_TEMPLATES, frameFileName, getTemplate, PART_LABELS, PartId, sideSnippet,
} from '../lib/cycles';
import { Settings, isWorkerConfigured } from '../lib/settings';
import { generateImage } from '../lib/gemini';
import { callCost, formatCost, summarizeUsage } from '../lib/usage';
import { makeBaseWhite, mirrorFrame, processBaseFrame, processDerivedFrame } from '../lib/cycleEngine';
import { copyText, readImageFileAsDataUrl } from '../lib/mobile';

interface Props {
  character: Character | null;
  poses: KeyPose[];
  cycles: Cycle[];
  usage: UsageEntry[];
  settings: Settings;
  onSaveCycle: (c: Cycle) => Promise<void>;
  onDeleteCycle: (id: string) => Promise<void>;
  onUsage: (e: UsageEntry) => Promise<void>;
  onNotify: (msg: string) => void;
}

const uid = () => crypto.randomUUID();
const MAX_DERIVED = 2;

function activeVersion(f: CycleFrame): FrameVersion | undefined {
  return f.versions.find((v) => v.id === f.activeVersionId) ?? f.versions[f.versions.length - 1];
}

function promptFor(f: CycleFrame): string {
  return f.promptOverride ?? buildEditPrompt({ fixedParts: f.fixedParts, changeParts: f.changeParts, newState: f.newState });
}

export const CyclesTab: React.FC<Props> = ({ character, poses, cycles, usage, settings, onSaveCycle, onDeleteCycle, onUsage, onNotify }) => {
  const [templateId, setTemplateId] = useState('patinar');
  const [basePoseId, setBasePoseId] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState<Record<string, boolean>>({});

  const charPoses = useMemo(() => (character ? poses.filter((p) => p.characterId === character.id && (p.framedImageDataUrl || p.rawImageDataUrl)) : []), [character, poses]);
  const charCycles = useMemo(() => (character ? cycles.filter((c) => c.characterId === character.id) : []), [character, cycles]);
  const cycle = charCycles.find((c) => c.id === selectedId) ?? null;

  if (!character) {
    return (
      <section className="card muted">
        Primer crea o selecciona un jugador a la pestanya <strong>Personatges</strong>.
      </section>
    );
  }

  const priceOn = settings.pricePerImage !== null && settings.pricePerImage > 0;
  const template = getTemplate(templateId)!;
  const poseForNew = charPoses.find((p) => p.id === basePoseId) ?? charPoses[0];

  const save = async (c: Cycle) => onSaveCycle({ ...c, updatedAt: Date.now() });
  const patchFrame = async (c: Cycle, frameId: string, patch: Partial<CycleFrame>) =>
    save({ ...c, frames: c.frames.map((f) => (f.id === frameId ? { ...f, ...patch } : f)) });

  const createCycle = async () => {
    if (!poseForNew) {
      onNotify('Cal una pose base: desa-n\'hi una a la pestanya Poses clau.');
      return;
    }
    setBusy('create');
    try {
      const baseWhite = await makeBaseWhite((poseForNew.framedImageDataUrl || poseForNew.rawImageDataUrl)!);
      const base = await processBaseFrame(baseWhite, settings);
      const baseVersion: FrameVersion = { id: uid(), createdAt: Date.now(), source: 'base', rawDataUrl: baseWhite, processedDataUrl: base.processedDataUrl };
      const frames: CycleFrame[] = [
        { id: uid(), letter: 'A', label: template.baseLabel, fixedParts: [], changeParts: [], newState: '', versions: [baseVersion], activeVersionId: baseVersion.id },
        ...template.frames.map((t): CycleFrame => ({
          id: uid(), letter: t.letter, label: t.label, fixedParts: [...t.fixedParts], changeParts: [...t.changeParts], newState: t.newState, versions: [],
        })),
      ];
      const c: Cycle = {
        id: uid(), characterId: character.id, templateId: template.id, action: template.action, basePoseId: poseForNew.id,
        baseWhiteDataUrl: baseWhite, footBaselineRatio: poseForNew.footBaselineRatio, fps: template.fps, loop: template.loop,
        frames, createdAt: Date.now(), updatedAt: Date.now(),
      };
      await onSaveCycle(c);
      setSelectedId(c.id);
      onNotify(`Cicle "${template.name}" creat.`);
    } catch (e) {
      onNotify(`No s'ha pogut crear el cicle: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const addFrame = async (c: Cycle) => {
    const used = c.frames.map((f) => f.letter);
    const letter = (['B', 'C'] as FrameLetter[]).find((l) => !used.includes(l));
    if (!letter) return;
    const frame: CycleFrame = {
      id: uid(), letter, label: `Fotograma ${letter}`, fixedParts: ['head', 'torso', 'arms'], changeParts: ['legs', 'stick', 'ball'], newState: '', versions: [],
    };
    await save({ ...c, frames: [...c.frames, frame] });
  };

  const addVersion = async (c: Cycle, f: CycleFrame, v: FrameVersion) =>
    patchFrame(c, f.id, { versions: [...f.versions, v], activeVersionId: v.id });

  const runGenerate = async (c: Cycle, f: CycleFrame) => {
    const prompt = promptFor(f);
    setBusy(f.id);
    try {
      let result;
      try {
        result = await generateImage(settings, { prompt, images: [c.baseWhiteDataUrl], aspectRatio: '1:1' });
      } catch (e) {
        await onUsage({ id: uid(), ts: Date.now(), characterId: c.characterId, cycleId: c.id, kind: 'frame', model: settings.model.trim(), ok: false, costUsd: 0 });
        throw e;
      }
      await onUsage({ id: uid(), ts: Date.now(), characterId: c.characterId, cycleId: c.id, kind: 'frame', model: settings.model.trim(), ok: true, costUsd: callCost(settings, true) });
      const processed = await processDerivedFrame(c.baseWhiteDataUrl, result.dataUrl, f.fixedParts, settings);
      await addVersion(c, f, { id: uid(), createdAt: Date.now(), source: 'gemini', model: settings.model.trim(), prompt, rawDataUrl: result.dataUrl, ...processed });
      onNotify(`Fotograma ${f.letter} generat.`);
    } catch (e) {
      onNotify((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const runUpload = async (c: Cycle, f: CycleFrame, file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setBusy(f.id);
    try {
      const raw = await readImageFileAsDataUrl(file);
      const processed = await processDerivedFrame(c.baseWhiteDataUrl, raw, f.fixedParts, settings);
      await addVersion(c, f, { id: uid(), createdAt: Date.now(), source: 'upload', rawDataUrl: raw, ...processed });
      onNotify(`Fotograma ${f.letter} carregat i processat.`);
    } catch (e) {
      onNotify(`No s'ha pogut processar: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const runReprocess = async (c: Cycle, f: CycleFrame) => {
    const v = activeVersion(f);
    if (!v || v.source === 'base' || v.source === 'mirror') return;
    setBusy(f.id);
    try {
      const processed = await processDerivedFrame(c.baseWhiteDataUrl, v.rawDataUrl, f.fixedParts, settings);
      await patchFrame(c, f.id, { versions: f.versions.map((x) => (x.id === v.id ? { ...x, ...processed } : x)) });
      onNotify('Fotograma reprocessat (sense cap crida a Gemini).');
    } catch (e) {
      onNotify(`No s'ha pogut reprocessar: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const runMirror = async (c: Cycle, f: CycleFrame) => {
    const ok = window.confirm(
      "Atenció: el mirall horitzontal inverteix els números del dorsal i fa que l'estic canviï de mà. " +
        "Només té sentit si el disseny ho tolera (sense número visible i estic simètric).\n\nVols fer-ne servir un mirall de la base?",
    );
    if (!ok) return;
    setBusy(f.id);
    try {
      const m = await mirrorFrame(c.baseWhiteDataUrl, settings);
      await addVersion(c, f, { id: uid(), createdAt: Date.now(), source: 'mirror', rawDataUrl: m.rawDataUrl, processedDataUrl: m.processedDataUrl, metrics: m.metrics });
      onNotify('Mirall afegit amb avís: revisa el dorsal i l\'estic.');
    } catch (e) {
      onNotify(`No s'ha pogut fer el mirall: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const togglePart = (c: Cycle, f: CycleFrame, part: PartId) => {
    const isFixed = f.fixedParts.includes(part);
    return patchFrame(c, f.id, {
      fixedParts: isFixed ? f.fixedParts.filter((p) => p !== part) : [...f.fixedParts, part],
      changeParts: isFixed ? [...f.changeParts, part] : f.changeParts.filter((p) => p !== part),
      promptOverride: undefined,
    });
  };

  const cycleUsage = cycle ? summarizeUsage(usage, { cycleId: cycle.id }) : null;
  const charUsage = summarizeUsage(usage, { characterId: character.id });

  return (
    <div className="stack">
      <section className="card">
        <h2>3. Cicles — {character.name}</h2>
        <p className="hint">Cost del personatge: {formatCost(charUsage, priceOn)}</p>

        {charCycles.length > 0 && (
          <div className="chip-scroll">
            {charCycles.map((c) => (
              <button key={c.id} type="button" className={`chip ${c.id === selectedId ? 'chip-active' : ''}`} onClick={() => setSelectedId(c.id)}>
                {c.action} ({c.frames.length})
              </button>
            ))}
          </div>
        )}

        <h3 style={{ marginTop: 12 }}>Nou cicle</h3>
        <div className="chip-scroll">
          {CYCLE_TEMPLATES.map((t) => (
            <button key={t.id} type="button" className={`chip ${t.id === templateId ? 'chip-active' : ''}`} onClick={() => setTemplateId(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
        <p className="hint">{template.description}</p>
        {charPoses.length === 0 ? (
          <p className="hint">Aquest personatge no té cap pose amb imatge. Desa'n una a <strong>Poses clau</strong>.</p>
        ) : (
          <div className="form-grid">
            <label>
              Pose base (fotograma A)
              <select value={poseForNew?.id ?? ''} onChange={(e) => setBasePoseId(e.target.value)}>
                {charPoses.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-primary" disabled={busy === 'create'} onClick={createCycle}>
              {busy === 'create' ? 'Preparant OpenCV i la base…' : `Crear cicle «${template.name}»`}
            </button>
          </div>
        )}
      </section>

      {cycle && (
        <>
          <section className="card">
            <div className="row-between">
              <h3>
                {cycle.action} · {cycle.frames.length} fotogrames
              </h3>
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  if (window.confirm(`Eliminar el cicle «${cycle.action}» i totes les seves versions?`)) {
                    await onDeleteCycle(cycle.id);
                    setSelectedId(null);
                  }
                }}
              >
                Eliminar
              </button>
            </div>
            <div className="two-col">
              <label>
                Acció (nom de fitxer)
                <input value={cycle.action} onChange={(e) => save({ ...cycle, action: e.target.value })} />
              </label>
              <label>
                Velocitat (fps)
                <input type="number" min="1" max="24" value={cycle.fps} onChange={(e) => save({ ...cycle, fps: Math.max(1, Math.min(24, Number(e.target.value) || 6)) })} />
              </label>
            </div>
            <label className="checkbox-row" style={{ marginTop: 8 }}>
              <input type="checkbox" checked={cycle.loop} onChange={(e) => save({ ...cycle, loop: e.target.checked })} />
              Bucle
            </label>
            <p className="hint">Cost del cicle: {cycleUsage ? formatCost(cycleUsage, priceOn) : ''}</p>
          </section>

          {cycle.frames.map((f) => (
            <FrameCard
              key={f.id}
              cycle={cycle}
              frame={f}
              character={character}
              settings={settings}
              busy={busy === f.id}
              diffOn={!!showDiff[f.id]}
              onToggleDiff={() => setShowDiff({ ...showDiff, [f.id]: !showDiff[f.id] })}
              onPatch={(patch) => patchFrame(cycle, f.id, patch)}
              onTogglePart={(p) => togglePart(cycle, f, p)}
              onGenerate={() => runGenerate(cycle, f)}
              onUpload={(file) => runUpload(cycle, f, file)}
              onReprocess={() => runReprocess(cycle, f)}
              onMirror={() => runMirror(cycle, f)}
              onRemove={() => save({ ...cycle, frames: cycle.frames.filter((x) => x.id !== f.id) })}
              onNotify={onNotify}
            />
          ))}

          {cycle.frames.length - 1 < MAX_DERIVED && (
            <button type="button" className="btn btn-secondary" onClick={() => addFrame(cycle)}>
              + Afegir fotograma derivat
            </button>
          )}
        </>
      )}
    </div>
  );
};

interface FrameCardProps {
  cycle: Cycle;
  frame: CycleFrame;
  character: Character;
  settings: Settings;
  busy: boolean;
  diffOn: boolean;
  onToggleDiff: () => void;
  onPatch: (patch: Partial<CycleFrame>) => Promise<void>;
  onTogglePart: (p: PartId) => Promise<void>;
  onGenerate: () => void;
  onUpload: (f: File | undefined) => void;
  onReprocess: () => void;
  onMirror: () => void;
  onRemove: () => void;
  onNotify: (msg: string) => void;
}

const FrameCard: React.FC<FrameCardProps> = ({
  cycle, frame, character, settings, busy, diffOn, onToggleDiff, onPatch, onTogglePart, onGenerate, onUpload, onReprocess, onMirror, onRemove, onNotify,
}) => {
  const isBase = frame.letter === 'A';
  const version = activeVersion(frame);
  const prompt = promptFor(frame);
  const sideWarnings = bodySideWarnings(frame.newState);
  const configured = isWorkerConfigured(settings);
  const setState = (s: string) => onPatch({ newState: s, promptOverride: undefined });
  const addSnippet = (text: string) => setState(`${frame.newState.trim()}${frame.newState.trim() ? ', ' : ''}${text}`);
  const setAllChange = () => onPatch({ fixedParts: [], changeParts: [...ALL_PARTS], promptOverride: undefined });

  return (
    <section className="card" data-testid={`frame-${frame.letter}`}>
      <div className="row-between">
        <h3>
          {frame.letter} · {frame.label}
        </h3>
        <span className="hint" style={{ margin: 0 }}>{frameFileName(character.name, cycle.action, frame.letter)}</span>
      </div>

      {!isBase && (
        <>
          <p className="hint">Toca una part per alternar entre FIXA (no es toca) i CANVIA.</p>
          <div className="chip-scroll" style={{ flexWrap: 'wrap' }}>
            {ALL_PARTS.map((p) => {
              const fixed = frame.fixedParts.includes(p);
              return (
                <button key={p} type="button" className={`chip ${fixed ? 'chip-fixed' : 'chip-change'}`} onClick={() => onTogglePart(p)}>
                  {PART_LABELS[p]}: {fixed ? 'FIXA' : 'CANVIA'}
                </button>
              );
            })}
            <button type="button" className="chip" onClick={setAllChange}>
              Tot el cos
            </button>
          </div>
          <label>
            Nou estat (en anglès; esquerra/dreta sempre com a costat de la IMATGE)
            <textarea rows={3} value={frame.newState} onChange={(e) => setState(e.target.value)} placeholder="the leg on the LEFT side of the picture pushing back…" />
          </label>
          <div className="chip-scroll">
            <button type="button" className="chip" onClick={() => addSnippet(sideSnippet('leg', 'LEFT'))}>+ cama ESQ. imatge</button>
            <button type="button" className="chip" onClick={() => addSnippet(sideSnippet('leg', 'RIGHT'))}>+ cama DRETA imatge</button>
            <button type="button" className="chip" onClick={() => addSnippet(sideSnippet('arm', 'LEFT'))}>+ braç ESQ. imatge</button>
            <button type="button" className="chip" onClick={() => addSnippet(sideSnippet('arm', 'RIGHT'))}>+ braç DRETA imatge</button>
          </div>
          {sideWarnings.map((w, i) => (
            <div key={i} className="badge badge-warn" style={{ display: 'block', marginTop: 6, borderRadius: 10 }}>{w}</div>
          ))}
          <label style={{ marginTop: 8 }}>
            Prompt d'edició {frame.promptOverride !== undefined && <strong style={{ color: 'var(--gold)' }}>(editat a mà)</strong>}
            <textarea rows={6} value={prompt} onChange={(e) => onPatch({ promptOverride: e.target.value })} spellCheck={false} style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '0.78rem' }} />
          </label>
          <div className="row-gap" style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-primary" disabled={busy || !configured || !frame.newState.trim()} onClick={onGenerate}>
              {busy ? 'Treballant…' : 'Generar amb Gemini'}
            </button>
            <label className="btn btn-secondary file-btn">
              Pujar fotograma
              <input type="file" accept="image/*" hidden onChange={(e) => { onUpload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <button type="button" className="btn btn-secondary" onClick={async () => onNotify((await copyText(prompt)) ? 'Prompt copiat.' : 'No s\'ha pogut copiar.')}>
              Copiar prompt
            </button>
            {frame.promptOverride !== undefined && (
              <button type="button" className="btn btn-secondary" onClick={() => onPatch({ promptOverride: undefined })}>
                Restaurar plantilla
              </button>
            )}
          </div>
          {!configured && <p className="hint">Per generar cal configurar el Worker a Ajustos. Mentrestant pots copiar el prompt i pujar el resultat.</p>}
          <div className="row-gap" style={{ marginTop: 6 }}>
            <button type="button" className="btn-mini" disabled={busy} onClick={onMirror}>Mirall de la base (opcional, amb avís)</button>
            <button type="button" className="btn-mini" disabled={busy || !version || version.source === 'base' || version.source === 'mirror'} onClick={onReprocess}>Reprocessar</button>
            <button type="button" className="btn-mini" onClick={onRemove}>Treure fotograma</button>
          </div>
        </>
      )}

      {version ? (
        <div style={{ marginTop: 10 }}>
          <div className="canvas-wrap">
            <div className="checker-frame">
              <img
                src={diffOn && version.diffDataUrl ? version.diffDataUrl : version.processedDataUrl}
                alt={`Fotograma ${frame.letter}`}
                className="frame-img"
                data-testid={`img-${frame.letter}`}
              />
            </div>
          </div>
          {version.diffDataUrl && (
            <label className="checkbox-row">
              <input type="checkbox" checked={diffOn} onChange={onToggleDiff} />
              Mapa de diferències (vermell = s'ha mogut a la zona fixa)
            </label>
          )}
          {version.metrics && <MetricsView version={version} />}
          {frame.versions.length > 1 && (
            <div className="chip-scroll" style={{ marginTop: 8 }}>
              {frame.versions.map((v, i) => (
                <button key={v.id} type="button" className={`chip ${v.id === version.id ? 'chip-active' : ''}`} onClick={() => onPatch({ activeVersionId: v.id })}>
                  v{i + 1} · {v.source === 'gemini' ? 'Gemini' : v.source === 'mirror' ? 'mirall' : v.source === 'upload' ? 'pujat' : 'base'}
                </button>
              ))}
            </div>
          )}
          {version.prompt && (
            <details style={{ marginTop: 6 }}>
              <summary className="hint">Prompt i model d'aquesta versió</summary>
              <p className="hint">Model: <code>{version.model}</code></p>
              <pre className="prompt-box">{version.prompt}</pre>
            </details>
          )}
        </div>
      ) : (
        !isBase && <p className="hint" style={{ marginTop: 10 }}>Encara no hi ha cap imatge d'aquest fotograma.</p>
      )}
    </section>
  );
};

const MetricsView: React.FC<{ version: FrameVersion }> = ({ version }) => {
  const m = version.metrics!;
  return (
    <div className="metrics" data-testid="metrics">
      {m.aligned && (
        <div>
          Alineació: {m.alignOk ? `✓ ${m.inliers} punts coincidents` : '✗ no alineat'}
          {m.alignOk && ` · escala ${(m.scale * 100).toFixed(1)}% · gir ${m.rotationDeg.toFixed(1)}° · desplaçament (${m.shiftX.toFixed(1)}, ${m.shiftY.toFixed(1)}) px`}
        </div>
      )}
      {m.changedRatio !== null && <div>Zona fixa canviada: {(m.changedRatio * 100).toFixed(2)}% de la tinta</div>}
      {m.footY !== null && <div>Peus: {m.footY} px {m.baseFootY !== null && `(base ${m.baseFootY} px)`}</div>}
      {m.warnings.map((w, i) => (
        <div key={i} className="badge badge-warn" style={{ display: 'block', marginTop: 6, borderRadius: 10 }}>{w}</div>
      ))}
      {m.warnings.length === 0 && <div className="badge badge-ok" style={{ marginTop: 6 }}>Sense avisos</div>}
    </div>
  );
};
