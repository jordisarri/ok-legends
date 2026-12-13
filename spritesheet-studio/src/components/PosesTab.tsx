import React, { useEffect, useRef, useState } from 'react';
import {
  Character,
  KeyPose,
  NORMALIZED_SIZE,
  UsageEntry,
  POSE_VIEW_LABELS,
  PoseView,
} from '../types/studio';
import { buildKeyPosePrompt } from '../lib/prompts';
import { Settings, isWorkerConfigured } from '../lib/settings';
import { generateImage } from '../lib/gemini';
import { callCost } from '../lib/usage';
import {
  copyText,
  detectImageTransparency,
  loadImage,
  readImageFileAsDataUrl,
  renderFramed512,
  shareImages,
} from '../lib/mobile';

interface Props {
  character: Character | null;
  poses: KeyPose[];
  onSavePose: (pose: KeyPose) => Promise<void>;
  onDeletePose: (id: string) => Promise<void>;
  settings: Settings;
  onUsage: (e: UsageEntry) => Promise<void>;
  onNotify: (msg: string) => void;
}

const ACTION_PRESETS = [
  "Conduint la pilota de cara, ajupit, pilota a la pala de l'estic",
  'Aturat en posició base de patinatge, genolls flexionats, estic a dues mans',
  "Preparant un xut fort amb l'estic aixecat enrere",
  'Porter en guàrdia baixa amb estic i guardes de porter',
];

export const PosesTab: React.FC<Props> = ({
  character,
  poses,
  onSavePose,
  onDeletePose,
  settings,
  onUsage,
  onNotify,
}) => {
  const [poseName, setPoseName] = useState('conduir_pilota');
  const [actionDesc, setActionDesc] = useState(ACTION_PRESETS[0]);
  const [view, setView] = useState<PoseView>('3/4_front');
  const [preferTransparent, setPreferTransparent] = useState(false);

  const [activePoseId, setActivePoseId] = useState<string | null>(null);
  const [rawDataUrl, setRawDataUrl] = useState<string | undefined>(undefined);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [baselineRatio, setBaselineRatio] = useState(0.88);
  const [hasAlpha, setHasAlpha] = useState<boolean | undefined>(undefined);

  const [generating, setGenerating] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const charPoses = character ? poses.filter((p) => p.characterId === character.id) : [];

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, NORMALIZED_SIZE, NORMALIZED_SIZE);

      const tile = 32;
      for (let y = 0; y < NORMALIZED_SIZE; y += tile) {
        for (let x = 0; x < NORMALIZED_SIZE; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#1e293b' : '#263449';
          ctx.fillRect(x, y, tile, tile);
        }
      }

      if (rawDataUrl) {
        try {
          const img = await loadImage(rawDataUrl);
          if (cancelled) return;
          const fitRatio = Math.min(NORMALIZED_SIZE / img.width, NORMALIZED_SIZE / img.height);
          const drawW = img.width * fitRatio * scale;
          const drawH = img.height * fitRatio * scale;
          const dx = (NORMALIZED_SIZE - drawW) / 2 + offsetX;
          const dy = (NORMALIZED_SIZE - drawH) / 2 + offsetY;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        } catch {
          // Ignorar
        }
      }

      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(NORMALIZED_SIZE / 2, 0);
      ctx.lineTo(NORMALIZED_SIZE / 2, NORMALIZED_SIZE);
      ctx.stroke();

      const footY = Math.round(NORMALIZED_SIZE * baselineRatio);
      ctx.strokeStyle = '#facc15';
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, footY);
      ctx.lineTo(NORMALIZED_SIZE - 24, footY);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`PEUS FIXOS (${footY} px / 512)`, 28, footY - 8);
      ctx.restore();
    };

    draw();
    return () => {
      cancelled = true;
    };
  }, [rawDataUrl, scale, offsetX, offsetY, baselineRatio]);

  if (!character) {
    return (
      <section className="card muted">
        Primer crea o selecciona un jugador a la pestanya <strong>Personatges</strong>.
      </section>
    );
  }

  const prompt = buildKeyPosePrompt(character, view, actionDesc, preferTransparent);

  const handleLoadImageFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const dataUrl = await readImageFileAsDataUrl(file);
    const alpha = await detectImageTransparency(dataUrl);
    setRawDataUrl(dataUrl);
    setHasAlpha(alpha);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
    onNotify(alpha ? 'Imatge carregada (amb transparència alfa detectada).' : 'Imatge carregada (fons sòlid; es netejarà a la Fase b).');
  };

  const handleGenerate = async () => {
    setGenerating(true);
    const entry = { id: crypto.randomUUID(), ts: Date.now(), characterId: character.id, kind: 'pose' as const, model: settings.model.trim() };
    try {
      const result = await generateImage(settings, {
        prompt,
        images: character.referenceImages.map((r) => r.dataUrl),
        aspectRatio: '1:1',
      });
      await onUsage({ ...entry, ok: true, costUsd: callCost(settings, true) });
      const alpha = await detectImageTransparency(result.dataUrl);
      setRawDataUrl(result.dataUrl);
      setHasAlpha(alpha);
      setScale(1);
      setOffsetX(0);
      setOffsetY(0);
      onNotify(alpha ? 'Pose generada (amb transparència alfa).' : 'Pose generada. Ajusta els peus a la línia groga i desa-la.');
    } catch (e) {
      await onUsage({ ...entry, ok: false, costUsd: 0 });
      onNotify((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) await handleLoadImageFile(f);
        break;
      }
    }
  };

  const handleSaveCurrentPose = async () => {
    if (!poseName.trim()) {
      onNotify('Posa un nom curt a la pose (ex: conduir_pilota).');
      return;
    }
    let framed: string | undefined;
    if (rawDataUrl) {
      framed = await renderFramed512(rawDataUrl, { scale, offsetX, offsetY });
    }
    const pose: KeyPose = {
      id: activePoseId || crypto.randomUUID(),
      characterId: character.id,
      name: poseName.trim().toLowerCase().replace(/\s+/g, '_'),
      actionDescription: actionDesc,
      view,
      preferTransparentBg: preferTransparent,
      footBaselineRatio: baselineRatio,
      promptUsed: prompt,
      rawImageDataUrl: rawDataUrl,
      framedImageDataUrl: framed,
      hasAlphaTransparency: hasAlpha,
      createdAt: Date.now(),
    };
    await onSavePose(pose);
    setActivePoseId(pose.id);
    onNotify(`Pose clau "${pose.name}" desada en 512×512.`);
  };

  const loadSavedPose = (p: KeyPose) => {
    setActivePoseId(p.id);
    setPoseName(p.name);
    setActionDesc(p.actionDescription);
    setView(p.view);
    setPreferTransparent(p.preferTransparentBg);
    setBaselineRatio(p.footBaselineRatio);
    setRawDataUrl(p.framedImageDataUrl || p.rawImageDataUrl);
    setHasAlpha(p.hasAlphaTransparency);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  return (
    <div className="stack" onPaste={handlePaste}>
      <section className="card">
        <div className="row-between">
          <h2>2. Poses clau — {character.name}</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setActivePoseId(null);
              setRawDataUrl(undefined);
              setHasAlpha(undefined);
            }}
          >
            + Nova pose
          </button>
        </div>

        <div className="form-grid">
          <div className="two-col">
            <label>
              Identificador pose
              <input value={poseName} onChange={(e) => setPoseName(e.target.value)} placeholder="conduir_pilota" />
            </label>
            <label>
              Vista
              <select value={view} onChange={(e) => setView(e.target.value as PoseView)}>
                {(Object.keys(POSE_VIEW_LABELS) as PoseView[]).map((v) => (
                  <option key={v} value={v}>
                    {POSE_VIEW_LABELS[v].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Descripció de l'acció
            <textarea rows={2} value={actionDesc} onChange={(e) => setActionDesc(e.target.value)} />
          </label>

          <div className="chip-scroll">
            {ACTION_PRESETS.map((preset, i) => (
              <button key={i} type="button" className="chip" onClick={() => setActionDesc(preset)}>
                {preset.slice(0, 34)}…
              </button>
            ))}
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={preferTransparent}
              onChange={(e) => setPreferTransparent(e.target.checked)}
            />
            Demanar fons transparent natiu a Nano Banana (desmarcat = fons blanc #FFFFFF)
          </label>
        </div>
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Prompt Pose Base (Nano Banana)</h3>
          <div className="row-gap">
            {character.referenceImages.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  const res = await shareImages(
                    character.referenceImages.map((r, i) => ({ dataUrl: r.dataUrl, filename: `${character.name}_ref_${i + 1}.png` })),
                    `Referència ${character.name}`
                  );
                  if (res === 'unsupported') onNotify('Aquest navegador no suporta compartir arxius.');
                }}
              >
                Compartir ref.
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating || !isWorkerConfigured(settings)}
              onClick={handleGenerate}
            >
              {generating ? 'Generant…' : 'Generar amb Gemini'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={async () => {
                const ok = await copyText(prompt);
                onNotify(ok ? 'Prompt de pose base copiat!' : "No s'ha pogut copiar.");
              }}
            >
              Copiar prompt
            </button>
          </div>
        </div>
        <pre className="prompt-box">{prompt}</pre>
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Enquadrament 512×512 i línia de peus</h3>
          <label className="btn btn-primary file-btn">
            Pujar pose generada
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleLoadImageFile(e.target.files?.[0])}
            />
          </label>
        </div>
        <p className="hint">
          Pots pujar una pose feta a Gemini o enganxar-la directament (<code>Ctrl+V</code>). Alinea les rodes dels patins sobre la línia groga perquè totes les poses comparteixin escala i pivot.
        </p>

        {hasAlpha !== undefined && (
          <div className={`badge ${hasAlpha ? 'badge-ok' : 'badge-warn'}`}>
            {hasAlpha ? 'Transparència alfa nativa detectada' : 'Fons sòlid detectat (es netejarà automàticament a la Fase b)'}
          </div>
        )}

        <div className="canvas-wrap">
          <canvas ref={previewCanvasRef} width={NORMALIZED_SIZE} height={NORMALIZED_SIZE} className="preview-canvas" />
        </div>

        <div className="sliders-grid">
          <label>
            Escala ({Math.round(scale * 100)}%)
            <input type="range" min="0.5" max="1.6" step="0.01" value={scale} onChange={(e) => setScale(Number(e.target.value))} />
          </label>
          <label>
            Posició Y ({offsetY} px)
            <input type="range" min="-150" max="150" step="1" value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} />
          </label>
          <label>
            Posició X ({offsetX} px)
            <input type="range" min="-150" max="150" step="1" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} />
          </label>
          <label>
            Línia de peus ({Math.round(baselineRatio * 100)}%)
            <input type="range" min="0.75" max="0.95" step="0.01" value={baselineRatio} onChange={(e) => setBaselineRatio(Number(e.target.value))} />
          </label>
        </div>

        <div className="row-gap">
          <button type="button" className="btn btn-primary" onClick={handleSaveCurrentPose}>
            Desar pose clau 512×512
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setScale(1);
              setOffsetX(0);
              setOffsetY(0);
            }}
          >
            Centrar
          </button>
        </div>
      </section>

      {charPoses.length > 0 && (
        <section className="card">
          <h3>Poses clau desades ({charPoses.length})</h3>
          <div className="thumb-grid">
            {charPoses.map((p) => (
              <div key={p.id} className="thumb-card">
                {p.framedImageDataUrl ? (
                  <img src={p.framedImageDataUrl} alt={p.name} onClick={() => loadSavedPose(p)} />
                ) : (
                  <div className="no-img" onClick={() => loadSavedPose(p)}>Sense imatge</div>
                )}
                <div className="thumb-meta">
                  <button type="button" className="link-plain" onClick={() => loadSavedPose(p)}>
                    {p.name}
                  </button>
                  <button
                    type="button"
                    className="link-danger"
                    onClick={async () => {
                      await onDeletePose(p.id);
                      onNotify('Pose eliminada.');
                    }}
                  >
                    Treure
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
