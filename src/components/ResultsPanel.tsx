import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Dna,
  Grid2x2,
  HeartPulse,
  Ruler,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { ConditionPrediction, CrossSimulationResult, RiskLevel, SimulatedOffspring } from '../types/genetics';
import { formatPercent } from '../genetics/mendelian';
import { type Language, UI_TEXT } from '../i18n/ui';
import { buildPlainLanguageTakeaway } from '../i18n/localizeSimulation';
import { PunnettGrid } from './PunnettGrid';

type ResultTab = 'summary' | 'details' | 'punnett';

interface ResultsPanelProps {
  lang: Language;
  simulation: CrossSimulationResult;
  sampledOffspring: SimulatedOffspring[];
  selectedOffspringId: string;
  onSelectOffspring: (id: string) => void;
}

const RISK_RANK: Record<RiskLevel, number> = {
  critical: 5,
  high: 4,
  moderate: 3,
  mild: 2,
  carrier: 1,
  none: 0,
};

export function ResultsPanel({
  lang,
  simulation,
  sampledOffspring,
  selectedOffspringId,
  onSelectOffspring,
}: ResultsPanelProps) {
  const [tab, setTab] = useState<ResultTab>('summary');
  const [selectedPunnettId, setSelectedPunnettId] = useState<string>('');
  const t = UI_TEXT[lang];

  const allOffspring = useMemo(
    () => [simulation.mostLikelyOffspring, ...sampledOffspring],
    [simulation.mostLikelyOffspring, sampledOffspring]
  );

  const activeOffspring = allOffspring.find((o) => o.id === selectedOffspringId) ?? simulation.mostLikelyOffspring;

  const sortedConditions = useMemo(() => {
    return [...simulation.conditions].sort((a, b) => {
      const rankDiff = RISK_RANK[b.severity] - RISK_RANK[a.severity];
      if (rankDiff !== 0) return rankDiff;
      return b.affectedProbability + b.carrierProbability * 0.25 - (a.affectedProbability + a.carrierProbability * 0.25);
    });
  }, [simulation.conditions]);

  const elevatedCount = useMemo(
    () =>
      simulation.conditions.filter(
        (c) => (c.severity !== 'none' && c.severity !== 'carrier' && c.affectedProbability > 0) || (c.lethalProbability ?? 0) > 0
      ).length,
    [simulation.conditions]
  );

  const topAlertLevel = simulation.alerts[0]?.level ?? 'info';
  const plainTakeaway = useMemo(() => buildPlainLanguageTakeaway(simulation, lang), [simulation, lang]);

  const activePunnett = useMemo(() => {
    return simulation.allPunnetts.find((p) => p.id === selectedPunnettId) ?? simulation.allPunnetts[0];
  }, [simulation.allPunnetts, selectedPunnettId]);

  const openPunnett = (punnettId: string) => {
    setSelectedPunnettId(punnettId);
    setTab('punnett');
  };

  // Top At-a-Glance Highlights for everyday users
  const highlights = useMemo(() => {
    const healthStatus =
      topAlertLevel === 'critical'
        ? { label: t.healthCriticalShort, swatch: '#DC2626' }
        : topAlertLevel === 'warning'
          ? { label: t.healthWatchShort, swatch: '#D97706' }
          : { label: t.healthClearShort, swatch: '#0F766E' };

    if (simulation.mode === 'human') {
      const eye = simulation.traits.find((tr) => tr.id === 'human-eye-color')?.outcomes[0];
      const hair = simulation.traits.find((tr) => tr.id === 'human-hair-color')?.outcomes[0];
      const abo = simulation.traits.find((tr) => tr.id === 'human-abo')?.outcomes[0];
      const rh = simulation.traits.find((tr) => tr.id === 'human-rh')?.outcomes[0];
      const bloodText =
        abo && rh
          ? `${abo.label.replace(/Type |Golongan /g, '')}${rh.label.includes('+') ? '+' : '−'} (${formatPercent(abo.probability * rh.probability)})`
          : '—';

      return [
        { k: t.highlightEye, v: eye ? `${eye.label} (${formatPercent(eye.probability)})` : '—', swatch: eye?.swatch },
        { k: t.highlightHair, v: hair ? `${hair.label} (${formatPercent(hair.probability)})` : '—', swatch: hair?.swatch },
        { k: t.highlightBlood, v: bloodText, swatch: abo?.swatch },
        { k: t.highlightHealth, v: healthStatus.label, swatch: healthStatus.swatch },
      ];
    }

    const first = simulation.traits[0]?.outcomes[0];
    const second = simulation.traits[1]?.outcomes[0];
    return [
      { k: t.highlightCoat, v: first ? `${first.label} (${formatPercent(first.probability)})` : '—', swatch: first?.swatch },
      { k: simulation.traits[1]?.name ?? t.coatPattern, v: second ? `${second.label} (${formatPercent(second.probability)})` : '—', swatch: second?.swatch },
      { k: t.highlightHealth, v: healthStatus.label, swatch: healthStatus.swatch },
    ];
  }, [simulation, topAlertLevel, t]);

  const renderConditionCard = (cond: ConditionPrediction) => {
    return (
      <article key={cond.id} className={`condition-card severity-${cond.severity}`}>
        <div className="condition-head">
          <div>
            <h4>{cond.name}</h4>
            <p className="condition-locus">
              {cond.geneSymbol} · {cond.chromosome}
            </p>
          </div>
          <span className={`risk-pill risk-${cond.severity}`}>{t.severityLabels[cond.severity]}</span>
        </div>

        <div className="prob-trio">
          <div className="prob-stat">
            <span className="prob-stat-label">{t.affectedLabel}</span>
            <strong className={cond.affectedProbability > 0 ? 'text-danger' : ''}>{formatPercent(cond.affectedProbability)}</strong>
          </div>
          <div className="prob-stat">
            <span className="prob-stat-label">{t.carrierLabel}</span>
            <strong className={cond.carrierProbability > 0 ? 'text-warn' : ''}>{formatPercent(cond.carrierProbability)}</strong>
          </div>
          <div className="prob-stat">
            <span className="prob-stat-label">{t.unaffectedLabel}</span>
            <strong className="text-safe">{formatPercent(cond.unaffectedProbability)}</strong>
          </div>
        </div>

        {cond.lethalProbability && cond.lethalProbability > 0 ? (
          <div className="lethal-strip">
            <AlertOctagon size={14} aria-hidden="true" />
            <span>
              {t.lethalNoticePrefix} <strong>{formatPercent(cond.lethalProbability)}</strong>
            </span>
          </div>
        ) : null}

        {cond.maleRisk && cond.femaleRisk ? (
          <div className="sex-split-box">
            <div className="sex-split-col">
              <span className="sex-split-title male">{t.sonsLabel}</span>
              <span>
                {t.affectedLabel} <strong>{formatPercent(cond.maleRisk.affected)}</strong> · {t.unaffectedLabel}{' '}
                <strong>{formatPercent(cond.maleRisk.unaffected)}</strong>
              </span>
            </div>
            <div className="sex-split-col">
              <span className="sex-split-title female">{t.daughtersLabel}</span>
              <span>
                {t.affectedLabel} <strong>{formatPercent(cond.femaleRisk.affected)}</strong> · {t.carrierLabel}{' '}
                <strong>{formatPercent(cond.femaleRisk.carrier)}</strong>
              </span>
            </div>
          </div>
        ) : null}

        <div className="symptom-section">
          <h5>{t.symptomsHeading}</h5>
          <ul className="symptom-list">
            {cond.symptoms.map((sym, idx) => (
              <li key={idx}>{sym}</li>
            ))}
          </ul>
        </div>

        <p className="bio-mechanism">
          <strong>{t.mechanismHeading}:</strong> {cond.mechanism}
        </p>
        <p className="bio-guidance">
          <strong>{t.guidanceHeading}:</strong> {cond.clinicalGuidance}
        </p>

        <button type="button" className="inline-link-btn" onClick={() => openPunnett(cond.punnett.id)}>
          <Grid2x2 size={13} aria-hidden="true" />
          <span>{t.inspectPunnett}</span>
        </button>
      </article>
    );
  };

  return (
    <aside className="side-panel right-panel" aria-label={t.resultsTitle}>
      <div className="panel-header">
        <div className="panel-title-row">
          <Activity size={16} aria-hidden="true" className="icon-teal" />
          <h2>{t.resultsTitle}</h2>
        </div>

        <div className="result-tabs" role="tablist" aria-label={t.resultsTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'summary'}
            className={`result-tab ${tab === 'summary' ? 'active' : ''}`}
            onClick={() => setTab('summary')}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{t.tabSummary}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'details'}
            className={`result-tab ${tab === 'details' ? 'active' : ''}`}
            onClick={() => setTab('details')}
          >
            <HeartPulse size={14} aria-hidden="true" />
            <span>{t.tabDetails}</span>
            {elevatedCount > 0 ? <span className="tab-count">{elevatedCount}</span> : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'punnett'}
            className={`result-tab ${tab === 'punnett' ? 'active' : ''}`}
            onClick={() => setTab('punnett')}
          >
            <Grid2x2 size={14} aria-hidden="true" />
            <span>{t.tabDnaLab}</span>
          </button>
        </div>
      </div>

      <div className="panel-scroll">
        {tab === 'summary' ? (
          <div className="stack-md">
            {/* Friendly Plain-Language Takeaway Hero */}
            <section className="takeaway-card">
              <div className="takeaway-kicker">
                <Dna size={14} aria-hidden="true" className="icon-teal" />
                <span>{simulation.mode === 'human' ? t.summaryHeadlineHuman : t.summaryHeadlineAnimal}</span>
              </div>
              <p className="takeaway-text">{plainTakeaway}</p>

              <div className="highlights-grid">
                {highlights.map((h) => (
                  <div key={h.k} className="highlight-tile">
                    <span className="highlight-k">{h.k}</span>
                    <span className="highlight-v">
                      {h.swatch ? <span className="mini-swatch" style={{ backgroundColor: h.swatch }} aria-hidden="true" /> : null}
                      <span>{h.v}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Important Health / Breeding Alerts */}
            <div className="alert-stack" aria-live="polite">
              {simulation.alerts.map((alert) => (
                <div key={alert.id} className={`alert-card alert-${alert.level}`}>
                  <div className="alert-icon" aria-hidden="true">
                    {alert.level === 'critical' ? (
                      <AlertOctagon size={17} />
                    ) : alert.level === 'warning' ? (
                      <AlertTriangle size={17} />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                  </div>
                  <div className="alert-body">
                    <div className="alert-head-line">
                      <strong>{alert.title}</strong>
                      {typeof alert.probability === 'number' ? (
                        <span className="alert-prob">{formatPercent(alert.probability)}</span>
                      ) : null}
                    </div>
                    <p>{alert.summary}</p>
                    <p className="alert-rec">{alert.recommendation}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Predicted Adult Height (Human) */}
            {simulation.heightPrediction ? (
              <section className="card-block">
                <div className="block-title-row">
                  <h3>
                    <Ruler size={14} aria-hidden="true" className="icon-teal" /> {t.predictedHeightTitle}
                  </h3>
                </div>
                <div className="height-grid">
                  <div className="height-box male">
                    <span>{t.expectedSon}</span>
                    <strong>{simulation.heightPrediction.sonCm} cm</strong>
                    <small>
                      {t.rangeLabel}: {simulation.heightPrediction.sonRange[0]}–{simulation.heightPrediction.sonRange[1]} cm
                    </small>
                  </div>
                  <div className="height-box female">
                    <span>{t.expectedDaughter}</span>
                    <strong>{simulation.heightPrediction.daughterCm} cm</strong>
                    <small>
                      {t.rangeLabel}: {simulation.heightPrediction.daughterRange[0]}–{simulation.heightPrediction.daughterRange[1]} cm
                    </small>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Interactive Offspring Strip (Click to preview in realistic 3D!) */}
            <section className="card-block">
              <div className="block-title-row">
                <h3>
                  <Sparkles size={14} aria-hidden="true" className="icon-teal" />{' '}
                  {simulation.mode === 'human' ? t.simulatedFamilyTitle : t.simulatedLitterTitle}
                </h3>
              </div>

              <div className="offspring-strip">
                {allOffspring.map((child) => {
                  const isActive = child.id === activeOffspring.id;
                  const topRisk = child.healthFindings.find((f) => f.risk === 'critical' || f.risk === 'high');
                  return (
                    <button
                      key={child.id}
                      type="button"
                      className={`offspring-chip ${isActive ? 'active' : ''}`}
                      onClick={() => onSelectOffspring(child.id)}
                    >
                      <span className="offspring-chip-top">
                        <span className={`sex-dot ${child.sex}`} aria-hidden="true" />
                        <strong>{child.name}</strong>
                      </span>
                      {topRisk ? (
                        <span className="offspring-chip-flag">{topRisk.name}</span>
                      ) : (
                        <span className="offspring-chip-ok">
                          {child.bloodType ?? child.coatSummary?.split(' · ')[0] ?? t.healthClearShort}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="selected-offspring-card">
                <div className="selected-offspring-head">
                  <div>
                    <strong>{activeOffspring.name}</strong>
                    <span>{activeOffspring.karyotype}</span>
                  </div>
                  {activeOffspring.predictedHeightCm ? (
                    <span className="height-pill">
                      {activeOffspring.predictedHeightCm} cm {t.estLabel}
                    </span>
                  ) : null}
                </div>

                <div className="mini-spec-grid">
                  {activeOffspring.physicalSummary.map((item) => (
                    <div key={item.label} className="mini-spec-item">
                      <span className="mini-spec-label">{item.label}</span>
                      <span className="mini-spec-val">
                        {item.swatch ? <span className="mini-swatch" style={{ backgroundColor: item.swatch }} aria-hidden="true" /> : null}
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>

                {activeOffspring.healthFindings.length > 0 ? (
                  <div className="mini-findings">
                    <span className="mini-findings-title">
                      <ShieldAlert size={13} aria-hidden="true" /> {t.individualFindingsTitle}
                    </span>
                    {activeOffspring.healthFindings.map((f) => (
                      <div key={f.name} className={`mini-finding-row risk-${f.risk}`}>
                        <strong>{f.name}</strong>
                        <div className="mini-finding-sym">{f.symptoms.join(' · ')}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mini-clear-note">
                    <CheckCircle2 size={13} aria-hidden="true" /> {t.clearIndividualNote}
                  </p>
                )}
              </div>
            </section>
          </div>
        ) : null}

        {tab === 'details' ? (
          <div className="stack-md">
            <section className="stack-sm">
              <h3 className="list-section-title">{t.allPhysicalOutcomes}</h3>
              {simulation.traits.map((trait) => (
                <article key={trait.id} className="trait-card">
                  <div className="trait-head">
                    <div>
                      <h4>{trait.name}</h4>
                      <span className="trait-locus">
                        {t.patternLabels[trait.pattern]} · {trait.geneSymbol}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="punnett-jump-btn"
                      onClick={() => openPunnett(trait.punnett.id)}
                      aria-label={`${t.inspectPunnett}: ${trait.name}`}
                    >
                      <Grid2x2 size={13} aria-hidden="true" />
                      <span>Punnett</span>
                    </button>
                  </div>

                  <div className="outcome-bars">
                    {trait.outcomes.map((out) => (
                      <div key={out.label} className="outcome-row">
                        <div className="outcome-top">
                          <span className="outcome-label">
                            {out.swatch ? (
                              <span className="outcome-swatch" style={{ backgroundColor: out.swatch }} aria-hidden="true" />
                            ) : null}
                            <span>{out.label}</span>
                          </span>
                          <strong className="outcome-pct">{formatPercent(out.probability)}</strong>
                        </div>
                        <div className="bar-track" aria-hidden="true">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${Math.max(2, Math.round(out.probability * 100))}%`,
                              backgroundColor: out.swatch ?? 'var(--accent)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </section>

            <section className="stack-sm">
              <h3 className="list-section-title">{t.allHealthSymptoms}</h3>
              {sortedConditions.map(renderConditionCard)}
            </section>
          </div>
        ) : null}

        {tab === 'punnett' ? (
          <div className="stack-md">
            <div className="punnett-selector">
              <span className="section-kicker">
                {t.selectLocus} ({simulation.allPunnetts.length})
              </span>
              <div className="preset-chips">
                {simulation.allPunnetts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`preset-chip ${activePunnett?.id === p.id ? 'active' : ''}`}
                    onClick={() => setSelectedPunnettId(p.id)}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>

            {activePunnett ? <PunnettGrid matrix={activePunnett} lang={lang} /> : null}

            <div className="bio-footer-note">
              <strong>
                {t.reproductionRef} ({simulation.speciesTitle}):
              </strong>{' '}
              {simulation.chromosomeInfo}. {simulation.gestationPeriod} · {simulation.typicalOffspringCount}.
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
