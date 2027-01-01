import { useEffect, useRef, useState } from 'react';
import { Dna, Eye, RefreshCw, Sparkles, Users } from 'lucide-react';
import type { AnimalAppearance, HumanAppearance, SimulatedOffspring, SubjectMode } from '../types/genetics';
import { GeneticsSceneController, type StageCameraMode } from '../scene/GeneticsSceneController';
import { type Language, UI_TEXT } from '../i18n/ui';

interface Stage3DProps {
  lang: Language;
  mode: SubjectMode;
  speciesTitle: string;
  scientificName: string;
  chromosomeInfo: string;
  gestationPeriod: string;
  maleLabel: string;
  femaleLabel: string;
  maleHuman?: HumanAppearance;
  femaleHuman?: HumanAppearance;
  maleAnimal?: AnimalAppearance;
  femaleAnimal?: AnimalAppearance;
  activeOffspring: SimulatedOffspring;
  darkMode: boolean;
  crossSignal: number;
  onSimulateCross: () => void;
  onRollOffspring: () => void;
}

export function Stage3D({
  lang,
  mode,
  speciesTitle,
  scientificName,
  chromosomeInfo,
  gestationPeriod,
  maleLabel,
  femaleLabel,
  maleHuman,
  femaleHuman,
  maleAnimal,
  femaleAnimal,
  activeOffspring,
  darkMode,
  crossSignal,
  onSimulateCross,
  onRollOffspring,
}: Stage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GeneticsSceneController | null>(null);
  const [cameraMode, setCameraMode] = useState<StageCameraMode>('trio');
  const [webglError, setWebglError] = useState(false);
  const t = UI_TEXT[lang];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      const controller = new GeneticsSceneController(el, darkMode);
      controllerRef.current = controller;
      setWebglError(false);
      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglError(true);
      return undefined;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(darkMode);
  }, [darkMode]);

  useEffect(() => {
    controllerRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    controllerRef.current?.updateSpecimens({
      mode,
      maleHuman,
      femaleHuman,
      offspringHuman: activeOffspring.humanAppearance,
      maleAnimal,
      femaleAnimal,
      offspringAnimal: activeOffspring.animalAppearance,
    });
  }, [mode, maleHuman, femaleHuman, maleAnimal, femaleAnimal, activeOffspring]);

  useEffect(() => {
    if (crossSignal > 0) {
      setCameraMode('trio');
      controllerRef.current?.triggerCrossAnimation();
    }
  }, [crossSignal]);

  const maleDesc =
    mode === 'human' && maleHuman
      ? `${maleHuman.heightCm} cm · ${maleHuman.bloodLabel}`
      : maleAnimal?.label.split(' · ')[0] ?? '';
  const femaleDesc =
    mode === 'human' && femaleHuman
      ? `${femaleHuman.heightCm} cm · ${femaleHuman.bloodLabel}`
      : femaleAnimal?.label.split(' · ')[0] ?? '';

  return (
    <section className="stage-panel" aria-label="Interactive 3D Genetics Stage">
      <div className="stage-overlay-top">
        <div className="species-badge">
          <Dna size={15} aria-hidden="true" className="icon-teal" />
          <div className="species-badge-text">
            <strong>{speciesTitle}</strong>
            <span>
              <em>{scientificName}</em> · {chromosomeInfo.split(' (')[0]} · {gestationPeriod}
            </span>
          </div>
        </div>

        <div className="camera-pills" role="group" aria-label="3D View">
          <button
            type="button"
            className={`cam-pill ${cameraMode === 'parents' ? 'active' : ''}`}
            onClick={() => setCameraMode('parents')}
          >
            <Users size={14} aria-hidden="true" />
            <span>{t.camParents}</span>
          </button>
          <button
            type="button"
            className={`cam-pill ${cameraMode === 'trio' ? 'active' : ''}`}
            onClick={() => setCameraMode('trio')}
          >
            <Dna size={14} aria-hidden="true" />
            <span>{t.camTrio}</span>
          </button>
          <button
            type="button"
            className={`cam-pill ${cameraMode === 'offspring' ? 'active' : ''}`}
            onClick={() => setCameraMode('offspring')}
          >
            <Eye size={14} aria-hidden="true" />
            <span>{t.camOffspring}</span>
          </button>
        </div>
      </div>

      <div className="stage-canvas-wrap" ref={containerRef}>
        {webglError ? (
          <div className="webgl-fallback" role="status">
            <Dna size={32} aria-hidden="true" />
            <p>{t.webglUnavailable}</p>
          </div>
        ) : null}
      </div>

      <div className="stage-overlay-bottom">
        <div className="specimen-strip">
          <div className="specimen-tag male">
            <span className="sex-dot male" aria-hidden="true" />
            <div className="specimen-tag-body">
              <span className="specimen-role">{maleLabel}</span>
              <span className="specimen-sub">{maleDesc}</span>
            </div>
          </div>

          <div className="specimen-tag offspring">
            <span className="sex-dot offspring" aria-hidden="true" />
            <div className="specimen-tag-body">
              <span className="specimen-role">{activeOffspring.name}</span>
              <span className="specimen-sub">
                {activeOffspring.bloodType
                  ? `${activeOffspring.bloodType} · ${activeOffspring.predictedHeightCm ?? ''} cm`
                  : activeOffspring.coatSummary ?? ''}
              </span>
            </div>
          </div>

          <div className="specimen-tag female">
            <span className="sex-dot female" aria-hidden="true" />
            <div className="specimen-tag-body">
              <span className="specimen-role">{femaleLabel}</span>
              <span className="specimen-sub">{femaleDesc}</span>
            </div>
          </div>
        </div>

        <div className="stage-actions">
          <button type="button" className="btn-primary" onClick={onSimulateCross}>
            <Sparkles size={16} aria-hidden="true" />
            <span>{t.simulateCross}</span>
          </button>
          <button type="button" className="btn-secondary" onClick={onRollOffspring}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>{mode === 'human' ? t.tryAnotherChild : t.tryAnotherOffspring}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
