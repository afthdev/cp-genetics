import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Dna,
  Grid2x2,
  HeartPulse,
  Info,
  Ruler,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  ConditionPrediction,
  CrossSimulationResult,
  RiskLevel,
  SimulatedOffspring,
} from '../types/genetics';
import { formatPercent } from '../genetics/mendelian';
import { PunnettGrid } from './PunnettGrid';

type ResultTab = 'outcomes' | 'symptoms' | 'punnett';

interface ResultsPanelProps {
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

function RiskBadge({ level, label }: { level: RiskLevel; label: string }) {
  return <span className={`risk-pill risk-${level}`}>{label}</span>;
}

export function ResultsPanel({
  simulation,
  sampledOffspring,
  selectedOffspringId,
  onSelectOffspring,
}: ResultsPanelProps) {
  const [tab, setTab] = useState<ResultTab>('outcomes');
  const [selectedPunnettId, setSelectedPunnettId] = useState<string>('');

  const allOffspring = useMemo(
    () => [simulation.mostLikelyOffspring, ...sampledOffspring],
    [simulation.mostLikelyOffspring, sampledOffspring]
  );

  const activeOffspring =
    allOffspring.find((o) => o.id === selectedOffspringId) ?? simulation.mostLikelyOffspring;

  const sortedConditions = useMemo(() => {
    return [...simulation.conditions].sort((a, b) => {
      const rankDiff = RISK_RANK[b.severity] - RISK_RANK[a.severity];
      if (rankDiff !== 0) return rankDiff;
      return b.affectedProbability + b.carrierProbability * 0.25 - (a.affectedProbability + a.carrierProbability * 0.25);
    });
  }, [simulation.conditions]);

  const elevatedConditionCount = useMemo(
    () => simulation.conditions.filter((c) => c.affectedProbability > 0 || (c.lethalProbability ?? 0) > 0).length,
    [simulation.conditions]
  );

  const activePunnett = useMemo(() => {
    return simulation.allPunnetts.find((p) => p.id === selectedPunnettId) ?? simulation.allPunnetts[0];
  }, [simulation.allPunnetts, selectedPunnettId]);

  const openPunnett = (punnettId: string) => {
    setSelectedPunnettId(punnettId);
    setTab('punnett');
  };

  const renderConditionCard = (cond: ConditionPrediction) => {
    const hasRisk = cond.affectedProbability > 0 || (cond.lethalProbability ?? 0) > 0;
    const severityLabel =
      cond.severity === 'critical'
        ? 'Critical / Lethal'
        : cond.severity === 'high'
          ? 'High Clinical Risk'
          : cond.severity === 'moderate'
            ? 'Moderate Risk'
            : cond.severity === 'mild'
              ? 'Mild Trait / Risk'
              : cond.severity === 'carrier'
                ? 'Carrier Only'
                : 'Clear';

    return (
      <article key={cond.id} className={`condition-card severity-${cond.severity}`}>
        <div className="condition-head">
          <div>
            <h4>{cond.name}</h4>
            <p className="condition-locus">
              {cond.geneSymbol} · {cond.chromosome}
            </p>
          </div>
          <RiskBadge level={cond.severity} label={severityLabel} />
        </div>

        <div className="prob-trio">
          <div className="prob-stat">
            <span className="prob-stat-label">Affected</span>
            <strong className={cond.affectedProbability > 0 ? 'text-danger' : ''}>
              {formatPercent(cond.affectedProbability)}
            </strong>
          </div>
          <div className="prob-stat">
            <span className="prob-stat-label">Carrier</span>
            <strong className={cond.carrierProbability > 0 ? 'text-warn' : ''}>
              {formatPercent(cond.carrierProbability)}
            </strong>
          </div>
          <div className="prob-stat">
            <span className="prob-stat-label">Unaffected</span>
            <strong className="text-safe">{formatPercent(cond.unaffectedProbability)}</strong>
          </div>
        </div>

        {cond.lethalProbability && cond.lethalProbability > 0 ? (
          <div className="lethal-strip">
            <AlertOctagon size={14} aria-hidden="true" />
            <span>
              Homozygous Severe / Lethal Outcome: <strong>{formatPercent(cond.lethalProbability)}</strong>
            </span>
          </div>
        ) : null}

        {cond.maleRisk && cond.femaleRisk ? (
          <div className="sex-split-box">
            <div className="sex-split-col">
              <span className="sex-split-title male">Sons (♂ XY)</span>
              <span>
                Affected <strong>{formatPercent(cond.maleRisk.affected)}</strong> · Clear{' '}
                <strong>{formatPercent(cond.maleRisk.unaffected)}</strong>
              </span>
            </div>
            <div className="sex-split-col">
              <span className="sex-split-title female">Daughters (♀ XX)</span>
              <span>
                Affected <strong>{formatPercent(cond.femaleRisk.affected)}</strong> · Carrier{' '}
                <strong>{formatPercent(cond.femaleRisk.carrier)}</strong> · Clear{' '}
                <strong>{formatPercent(cond.femaleRisk.unaffected)}</strong>
              </span>
            </div>
          </div>
        ) : null}

        <div className="symptom-section">
          <h5>Symptoms & Clinical Presentation</h5>
          <ul className="symptom-list">
            {cond.symptoms.map((sym, idx) => (
              <li key={idx}>{sym}</li>
            ))}
          </ul>
        </div>

        <p className="bio-mechanism">
          <strong>Mechanism:</strong> {cond.mechanism}
        </p>
        <p className="bio-guidance">
          <strong>{hasRisk ? 'Guidance:' : 'Reference:'}</strong> {cond.clinicalGuidance}
        </p>

        <button type="button" className="inline-link-btn" onClick={() => openPunnett(cond.punnett.id)}>
          <Grid2x2 size={13} aria-hidden="true" />
          <span>Inspect Punnett Square</span>
        </button>
      </article>
    );
  };

  return (
    <aside className="side-panel right-panel" aria-label="Offspring Predictions and Clinical Report">
      <div className="panel-header">
        <div className="panel-title-row">
          <Activity size={16} aria-hidden="true" className="icon-teal" />
          <h2>Offspring Analysis</h2>
        </div>

        <div className="result-tabs" role="tablist" aria-label="Analysis Views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outcomes'}
            className={`result-tab ${tab === 'outcomes' ? 'active' : ''}`}
            onClick={() => setTab('outcomes')}
          >
            <Dna size={14} aria-hidden="true" />
            <span>Traits</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'symptoms'}
            className={`result-tab ${tab === 'symptoms' ? 'active' : ''}`}
            onClick={() => setTab('symptoms')}
          >
            <HeartPulse size={14} aria-hidden="true" />
            <span>Symptoms</span>
            {elevatedConditionCount > 0 ? <span className="tab-count">{elevatedConditionCount}</span> : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'punnett'}
            className={`result-tab ${tab === 'punnett' ? 'active' : ''}`}
            onClick={() => setTab('punnett')}
          >
            <Grid2x2 size={14} aria-hidden="true" />
            <span>Punnett</span>
          </button>
        </div>
      </div>

      <div className="panel-scroll">
        {tab === 'outcomes' ? (
          <div className="stack-md">
            {/* Reproductive & Clinical Alerts */}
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

            {/* Sampled Offspring / Litter Selector */}
            <section className="card-block">
              <div className="block-title-row">
                <h3>
                  <Sparkles size={14} aria-hidden="true" className="icon-teal" /> Simulated Offspring (Click to View 3D)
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
                      <span className="offspring-chip-meta">{child.karyotype}</span>
                      {topRisk ? (
                        <span className="offspring-chip-flag">{topRisk.name}</span>
                      ) : (
                        <span className="offspring-chip-ok">
                          {child.bloodType ?? child.coatSummary?.split(' · ')[0] ?? 'Healthy'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Offspring Detailed Profile */}
              <div className="selected-offspring-card">
                <div className="selected-offspring-head">
                  <div>
                    <strong>{activeOffspring.name}</strong>
                    <span>{activeOffspring.karyotype}</span>
                  </div>
                  {activeOffspring.predictedHeightCm ? (
                    <span className="height-pill">{activeOffspring.predictedHeightCm} cm est.</span>
                  ) : null}
                </div>

                <div className="mini-spec-grid">
                  {activeOffspring.physicalSummary.map((item) => (
                    <div key={item.label} className="mini-spec-item">
                      <span className="mini-spec-label">{item.label}</span>
                      <span className="mini-spec-val">
                        {item.swatch ? (
                          <span className="mini-swatch" style={{ backgroundColor: item.swatch }} aria-hidden="true" />
                        ) : null}
                        {item.value}
                      </span>
                      <code className="mini-spec-gt">{item.genotype}</code>
                    </div>
                  ))}
                </div>

                {activeOffspring.healthFindings.length > 0 ? (
                  <div className="mini-findings">
                    <span className="mini-findings-title">
                      <ShieldAlert size={13} aria-hidden="true" /> Individual Genotype Findings
                    </span>
                    {activeOffspring.healthFindings.map((f) => (
                      <div key={f.name} className={`mini-finding-row risk-${f.risk}`}>
                        <div>
                          <strong>{f.name}</strong> (<code>{f.genotype}</code>) — {f.status}
                          <div className="mini-finding-sym">{f.symptoms.join(' · ')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mini-clear-note">
                    <CheckCircle2 size={13} aria-hidden="true" /> Clear of modeled genetic disorder phenotypes in this draw.
                  </p>
                )}
              </div>
            </section>

            {/* Human Mid-Parental Height Prediction */}
            {simulation.heightPrediction ? (
              <section className="card-block">
                <div className="block-title-row">
                  <h3>
                    <Ruler size={14} aria-hidden="true" className="icon-teal" /> Mid-Parental Target Height
                  </h3>
                </div>
                <div className="height-grid">
                  <div className="height-box male">
                    <span>Expected Son (♂)</span>
                    <strong>{simulation.heightPrediction.sonCm} cm</strong>
                    <small>
                      Range: {simulation.heightPrediction.sonRange[0]}–{simulation.heightPrediction.sonRange[1]} cm
                    </small>
                  </div>
                  <div className="height-box female">
                    <span>Expected Daughter (♀)</span>
                    <strong>{simulation.heightPrediction.daughterCm} cm</strong>
                    <small>
                      Range: {simulation.heightPrediction.daughterRange[0]}–{simulation.heightPrediction.daughterRange[1]} cm
                    </small>
                  </div>
                </div>
                <p className="bio-note-sm">{simulation.heightPrediction.formulaNote}</p>
              </section>
            ) : null}

            {/* All Physical & Blood Trait Probabilities */}
            <section className="stack-sm">
              <h3 className="list-section-title">All Inheritance Outcome Probabilities</h3>
              {simulation.traits.map((trait) => (
                <article key={trait.id} className="trait-card">
                  <div className="trait-head">
                    <div>
                      <h4>{trait.name}</h4>
                      <span className="trait-locus">
                        {trait.geneSymbol} · {trait.chromosome}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="punnett-jump-btn"
                      onClick={() => openPunnett(trait.punnett.id)}
                      aria-label={`View Punnett square for ${trait.name}`}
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
                              <span
                                className="outcome-swatch"
                                style={{ backgroundColor: out.swatch }}
                                aria-hidden="true"
                              />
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
                        <div className="outcome-sub">
                          <span className="outcome-desc">{out.description}</span>
                          <span className="outcome-gt">{out.genotypes.slice(0, 4).join(', ')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </section>
          </div>
        ) : null}

        {tab === 'symptoms' ? (
          <div className="stack-md">
            <div className="info-banner">
              <Info size={15} aria-hidden="true" />
              <p>
                Calculated using exact Mendelian autosomal, incomplete-dominant, and sex-stratified X-linked segregation for{' '}
                <strong>{simulation.speciesTitle}</strong> (<em>{simulation.scientificName}</em>).
              </p>
            </div>
            {sortedConditions.map(renderConditionCard)}
          </div>
        ) : null}

        {tab === 'punnett' ? (
          <div className="stack-md">
            <div className="punnett-selector">
              <span className="section-kicker">Select Locus ({simulation.allPunnetts.length} Available)</span>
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

            {activePunnett ? <PunnettGrid matrix={activePunnett} /> : null}

            <div className="bio-footer-note">
              <strong>Reproduction Reference ({simulation.speciesTitle}):</strong> {simulation.chromosomeInfo}. Typical
              gestation: {simulation.gestationPeriod}. Typical offspring count: {simulation.typicalOffspringCount}.
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
