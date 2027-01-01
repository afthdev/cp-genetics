import { useState } from 'react';
import { ChevronDown, ChevronUp, Dna, ShieldAlert, SlidersHorizontal, Sparkles } from 'lucide-react';
import type {
  AllelePair,
  AnimalParentProfileMap,
  AnimalSpeciesId,
  CatParentProfile,
  DogParentProfile,
  HorseParentProfile,
  HumanParentProfile,
  RabbitParentProfile,
  Sex,
  SubjectMode,
} from '../types/genetics';
import { HUMAN_PRESETS, SKIN_MELANIN_SCALE } from '../genetics/humanGenetics';
import { CAT_PRESETS, DOG_PRESETS, HORSE_PRESETS, RABBIT_PRESETS } from '../genetics/animalGenetics';
import { type Language, UI_TEXT } from '../i18n/ui';

type ControlComplexity = 'simple' | 'lab';

interface ParentCustomizerProps {
  lang: Language;
  mode: SubjectMode;
  species: AnimalSpeciesId;
  humanFather: HumanParentProfile;
  humanMother: HumanParentProfile;
  consanguineous: boolean;
  onChangeHumanParent: (sex: Sex, next: HumanParentProfile) => void;
  onApplyHumanPreset: (sex: Sex, presetId: string) => void;
  onToggleConsanguineous: (value: boolean) => void;
  animalSire: AnimalParentProfileMap[AnimalSpeciesId];
  animalDam: AnimalParentProfileMap[AnimalSpeciesId];
  onChangeAnimalParent: <S extends AnimalSpeciesId>(species: S, sex: Sex, next: AnimalParentProfileMap[S]) => void;
  onApplyAnimalPreset: (species: AnimalSpeciesId, sex: Sex, presetId: string) => void;
}

interface AlleleOption {
  label: string;
  value: AllelePair;
}

function pairKey(pair: AllelePair): string {
  return `${pair[0]}|${pair[1]}`;
}

function AlleleSelect({
  id,
  label,
  locus,
  badge,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  locus: string;
  badge?: string;
  value: AllelePair;
  options: AlleleOption[];
  onChange: (next: AllelePair) => void;
}) {
  const current = pairKey(value);
  const matched = options.find((o) => pairKey(o.value) === current || pairKey([o.value[1], o.value[0]]) === current);
  const selectedKey = matched ? pairKey(matched.value) : pairKey(options[0]!.value);

  return (
    <div className="field-row">
      <div className="field-label-wrap">
        <label htmlFor={id} className="field-label">
          {label}
        </label>
        <span className="field-locus">
          {locus}
          {badge ? <span className="field-badge">{badge}</span> : null}
        </span>
      </div>
      <select
        id={id}
        className="field-select"
        value={selectedKey}
        onChange={(e) => {
          const picked = options.find((o) => pairKey(o.value) === e.target.value);
          if (picked) onChange([picked.value[0], picked.value[1]]);
        }}
      >
        {options.map((opt) => (
          <option key={pairKey(opt.value)} value={pairKey(opt.value)}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function StatusTriToggle({
  label,
  value,
  allowCarrier,
  clearLabel,
  carrierLabel,
  affectedLabel,
  onChange,
}: {
  label: string;
  value: 'clear' | 'carrier' | 'affected';
  allowCarrier: boolean;
  clearLabel: string;
  carrierLabel: string;
  affectedLabel: string;
  onChange: (next: 'clear' | 'carrier' | 'affected') => void;
}) {
  return (
    <div className="tri-row">
      <span className="tri-label">{label}</span>
      <div className="tri-pills" role="group" aria-label={label}>
        <button
          type="button"
          className={`tri-btn ${value === 'clear' ? 'active clear' : ''}`}
          onClick={() => onChange('clear')}
        >
          {clearLabel}
        </button>
        {allowCarrier ? (
          <button
            type="button"
            className={`tri-btn ${value === 'carrier' ? 'active carrier' : ''}`}
            onClick={() => onChange('carrier')}
          >
            {carrierLabel}
          </button>
        ) : null}
        <button
          type="button"
          className={`tri-btn ${value === 'affected' ? 'active affected' : ''}`}
          onClick={() => onChange('affected')}
        >
          {affectedLabel}
        </button>
      </div>
    </div>
  );
}

export function ParentCustomizer({
  lang,
  mode,
  species,
  humanFather,
  humanMother,
  consanguineous,
  onChangeHumanParent,
  onApplyHumanPreset,
  onToggleConsanguineous,
  animalSire,
  animalDam,
  onChangeAnimalParent,
  onApplyAnimalPreset,
}: ParentCustomizerProps) {
  const [activeSex, setActiveSex] = useState<Sex>('male');
  const [complexity, setComplexity] = useState<ControlComplexity>('simple');
  const [healthOpen, setHealthOpen] = useState(false);

  const t = UI_TEXT[lang];
  const isMale = activeSex === 'male';
  const maleTabTitle = mode === 'human' ? t.fatherTab : t.animalMaleTab[species];
  const femaleTabTitle = mode === 'human' ? t.motherTab : t.animalFemaleTab[species];

  // =========================================================================
  // SIMPLE HUMAN CONTROLS (VISUAL, PLAIN LANGUAGE, ZERO INTIMIDATION)
  // =========================================================================
  const renderHumanSimple = () => {
    const parent = isMale ? humanFather : humanMother;
    const update = (patch: Partial<HumanParentProfile>) => onChangeHumanParent(activeSex, { ...parent, ...patch });

    // Derive simple eye selection
    const currentEye: 'brown' | 'hazel' | 'green' | 'blue' =
      parent.herc2[0] === 'H' && parent.herc2[1] === 'H'
        ? 'brown'
        : parent.herc2.includes('H')
          ? 'hazel'
          : parent.oca2.includes('G')
            ? 'green'
            : 'blue';

    const setSimpleEye = (eye: 'brown' | 'hazel' | 'green' | 'blue') => {
      if (eye === 'brown') update({ herc2: ['H', 'H'], oca2: ['G', 'g'] });
      else if (eye === 'hazel') update({ herc2: ['H', 'h'], oca2: ['G', 'g'] });
      else if (eye === 'green') update({ herc2: ['h', 'h'], oca2: ['G', 'g'] });
      else update({ herc2: ['h', 'h'], oca2: ['g', 'g'] });
    };

    const currentHair: 'black' | 'dark-brown' | 'brown' | 'blonde' | 'red' | 'auburn' =
      parent.mc1r[0] === 'r' && parent.mc1r[1] === 'r'
        ? parent.hairEumelanin.includes('B')
          ? 'auburn'
          : 'red'
        : parent.hairEumelanin[0] === 'B' && parent.hairEumelanin[1] === 'B'
          ? 'black'
          : parent.hairEumelanin.includes('B')
            ? parent.mc1r.includes('r')
              ? 'dark-brown'
              : 'brown'
            : 'blonde';

    const setSimpleHair = (h: typeof currentHair) => {
      if (h === 'black') update({ hairEumelanin: ['B', 'B'], mc1r: ['R', 'R'] });
      else if (h === 'dark-brown') update({ hairEumelanin: ['B', 'b'], mc1r: ['R', 'r'] });
      else if (h === 'brown') update({ hairEumelanin: ['B', 'b'], mc1r: ['R', 'R'] });
      else if (h === 'blonde') update({ hairEumelanin: ['b', 'b'], mc1r: ['R', 'R'] });
      else if (h === 'red') update({ hairEumelanin: ['b', 'b'], mc1r: ['r', 'r'] });
      else update({ hairEumelanin: ['B', 'b'], mc1r: ['r', 'r'] });
    };

    const currentCurl = parent.hairCurl[0] === 'C' && parent.hairCurl[1] === 'C' ? 'curly' : parent.hairCurl.includes('C') ? 'wavy' : 'straight';
    const currentAbo =
      parent.abo.includes('IA') && parent.abo.includes('IB')
        ? 'AB'
        : parent.abo.includes('IA')
          ? 'A'
          : parent.abo.includes('IB')
            ? 'B'
            : 'O';
    const currentRhPos = parent.rh.includes('D');

    const arStatus = (pair: AllelePair, mut: string): 'clear' | 'carrier' | 'affected' => {
      const cnt = (pair[0] === mut ? 1 : 0) + (pair[1] === mut ? 1 : 0);
      return cnt === 2 ? 'affected' : cnt === 1 ? 'carrier' : 'clear';
    };
    const xlStatus = (pair: AllelePair, mut: string): 'clear' | 'carrier' | 'affected' => {
      if (isMale) return pair[0] === mut ? 'affected' : 'clear';
      const cnt = (pair[0] === mut ? 1 : 0) + (pair[1] === mut ? 1 : 0);
      return cnt === 2 ? 'affected' : cnt === 1 ? 'carrier' : 'clear';
    };

    const activeHealthCount = [
      parent.myopia !== 'none' ? 'affected' : 'clear',
      parent.asthma,
      parent.type2Diabetes,
      parent.migraine,
      parent.fhCholesterol.includes('L') ? 'affected' : 'clear',
      arStatus(parent.hearingLoss, 'g'),
      parent.brcaRisk.includes('B') ? 'affected' : 'clear',
      xlStatus(parent.baldness, 'a'),
      arStatus(parent.thalassemia, 't'),
      arStatus(parent.sickleCell, 'S'),
      arStatus(parent.cysticFibrosis, 'f'),
      arStatus(parent.albinism, 'a'),
      xlStatus(parent.colorBlindness, 'c'),
      xlStatus(parent.g6pd, 'g'),
      xlStatus(parent.hemophiliaA, 'h'),
      parent.marfan.includes('M') ? 'affected' : 'clear',
      arStatus(parent.lactase, 'l') === 'affected' ? 'affected' : 'clear',
    ].filter((s) => s !== 'clear' && s !== 'none').length;

    return (
      <>
        <div className="preset-block">
          <span className="section-kicker">
            <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
          </span>
          <div className="preset-chips">
            {HUMAN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="preset-chip"
                onClick={() => onApplyHumanPreset(activeSex, preset.id)}
              >
                {t.presetLabels[preset.id] ?? preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionAppearance}</h3>

          {/* Skin tone */}
          <div className="field-row">
            <div className="field-label-wrap">
              <span className="field-label">{t.skinTone}</span>
              <span className="field-locus">{t.skinScaleLabels[parent.skinMelanin] ?? ''}</span>
            </div>
            <div className="swatch-row" role="group" aria-label={t.skinTone}>
              {SKIN_MELANIN_SCALE.map((entry) => (
                <button
                  key={entry.level}
                  type="button"
                  className={`skin-swatch-btn ${parent.skinMelanin === entry.level ? 'active' : ''}`}
                  style={{ backgroundColor: entry.hex }}
                  onClick={() => update({ skinMelanin: entry.level })}
                  aria-label={t.skinScaleLabels[entry.level] ?? entry.label}
                  aria-pressed={parent.skinMelanin === entry.level}
                />
              ))}
            </div>
          </div>

          {/* Eye color visual pills */}
          <div className="field-row">
            <span className="field-label">{t.eyeColor}</span>
            <div className="visual-pill-grid cols-4">
              {(
                [
                  { id: 'brown', label: t.eyeBrown, hex: '#4A2B18' },
                  { id: 'hazel', label: t.eyeHazel, hex: '#8C7A3B' },
                  { id: 'green', label: t.eyeGreen, hex: '#3E8A63' },
                  { id: 'blue', label: t.eyeBlue, hex: '#3E7CB8' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`visual-pill ${currentEye === opt.id ? 'active' : ''}`}
                  onClick={() => setSimpleEye(opt.id)}
                >
                  <span className="pill-dot" style={{ backgroundColor: opt.hex }} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Hair color visual pills */}
          <div className="field-row">
            <span className="field-label">{t.hairColor}</span>
            <div className="visual-pill-grid cols-3">
              {(
                [
                  { id: 'black', label: t.hairBlack, hex: '#191718' },
                  { id: 'dark-brown', label: t.hairDarkBrown, hex: '#3D261C' },
                  { id: 'brown', label: t.hairBrown, hex: '#6B442A' },
                  { id: 'blonde', label: t.hairBlonde, hex: '#DEC381' },
                  { id: 'red', label: t.hairRed, hex: '#B84A24' },
                  { id: 'auburn', label: t.hairAuburn, hex: '#6E261A' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`visual-pill ${currentHair === opt.id ? 'active' : ''}`}
                  onClick={() => setSimpleHair(opt.id)}
                >
                  <span className="pill-dot" style={{ backgroundColor: opt.hex }} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Hair texture */}
          <div className="field-row">
            <span className="field-label">{t.hairType}</span>
            <div className="visual-pill-grid cols-3">
              {(
                [
                  { id: 'straight', label: t.straight, pair: ['c', 'c'] as AllelePair },
                  { id: 'wavy', label: t.wavy, pair: ['C', 'c'] as AllelePair },
                  { id: 'curly', label: t.curly, pair: ['C', 'C'] as AllelePair },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`visual-pill ${currentCurl === opt.id ? 'active' : ''}`}
                  onClick={() => update({ hairCurl: opt.pair })}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionBloodHeight}</h3>

          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`simple-height-${activeSex}`} className="field-label">
                {t.adultHeight}
              </label>
              <strong className="height-readout">{parent.heightCm} cm</strong>
            </div>
            <input
              id={`simple-height-${activeSex}`}
              type="range"
              min={145}
              max={210}
              value={parent.heightCm}
              onChange={(e) => update({ heightCm: Number(e.target.value) })}
              className="range-slider"
            />
          </div>

          <div className="field-row">
            <span className="field-label">{t.bloodGroup}</span>
            <div className="visual-pill-grid cols-4">
              {(
                [
                  { id: 'A', pair: ['IA', 'i'] as AllelePair },
                  { id: 'B', pair: ['IB', 'i'] as AllelePair },
                  { id: 'AB', pair: ['IA', 'IB'] as AllelePair },
                  { id: 'O', pair: ['i', 'i'] as AllelePair },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`visual-pill strong ${currentAbo === opt.id ? 'active' : ''}`}
                  onClick={() => update({ abo: opt.pair })}
                >
                  <span>{opt.id}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <span className="field-label">{t.rhFactor}</span>
            <div className="visual-pill-grid cols-2">
              <button
                type="button"
                className={`visual-pill ${currentRhPos ? 'active' : ''}`}
                onClick={() => update({ rh: ['D', 'd'] })}
              >
                <span>{t.rhPositive}</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${!currentRhPos ? 'active' : ''}`}
                onClick={() => update({ rh: ['d', 'd'] })}
              >
                <span>{t.rhNegative}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionFeatures}</h3>
          <div className="toggle-chip-grid">
            <button
              type="button"
              className={`toggle-chip ${parent.dimples.includes('D') ? 'active' : ''}`}
              onClick={() => update({ dimples: parent.dimples.includes('D') ? ['d', 'd'] : ['D', 'd'] })}
            >
              {t.dimples}
            </button>
            <button
              type="button"
              className={`toggle-chip ${parent.freckles.includes('F') ? 'active' : ''}`}
              onClick={() => update({ freckles: parent.freckles.includes('F') ? ['f', 'f'] : ['F', 'f'] })}
            >
              {t.freckles}
            </button>
            <button
              type="button"
              className={`toggle-chip ${parent.cleftChin.includes('K') ? 'active' : ''}`}
              onClick={() => update({ cleftChin: parent.cleftChin.includes('K') ? ['k', 'k'] : ['K', 'k'] })}
            >
              {t.cleftChin}
            </button>
            <button
              type="button"
              className={`toggle-chip ${parent.earlobes.includes('E') ? 'active' : ''}`}
              onClick={() => update({ earlobes: parent.earlobes.includes('E') ? ['e', 'e'] : ['E', 'e'] })}
            >
              {t.freeEarlobes}
            </button>
          </div>
        </div>

        {/* Optional Collapsible Health Screening Accordion */}
        <div className="control-group">
          <button
            type="button"
            className="accordion-trigger"
            onClick={() => setHealthOpen((o) => !o)}
            aria-expanded={healthOpen}
          >
            <span className="accordion-title">
              <ShieldAlert size={14} aria-hidden="true" className="icon-teal" />
              <span>{t.sectionHealthOptional}</span>
              {activeHealthCount > 0 ? <span className="mini-count">{activeHealthCount}</span> : null}
            </span>
            {healthOpen ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          </button>

          {!healthOpen ? (
            <p className="helper-note">{t.sectionHealthHint}</p>
          ) : (
            <div className="health-accordion-body">
              <p className="helper-note">{t.healthExplainNote}</p>

              {/* Group 1: Eye & Common Family Risks (Miopia prominently #1!) */}
              <span className="health-subhead">{t.healthGroupCommon}</span>

              <div className="tri-row">
                <span className="tri-label">
                  {lang === 'id' ? 'Miopia (Rabun Jauh / Minus)' : 'Miopia / Myopia (Nearsighted)'}
                </span>
                <div className="tri-pills" role="group" aria-label="Miopia">
                  <button
                    type="button"
                    className={`tri-btn ${parent.myopia === 'none' ? 'active clear' : ''}`}
                    onClick={() => update({ myopia: 'none' })}
                  >
                    {t.myopiaNone}
                  </button>
                  <button
                    type="button"
                    className={`tri-btn ${parent.myopia === 'mild' ? 'active carrier' : ''}`}
                    onClick={() => update({ myopia: 'mild' })}
                  >
                    {t.myopiaMild}
                  </button>
                  <button
                    type="button"
                    className={`tri-btn ${parent.myopia === 'high' ? 'active affected' : ''}`}
                    onClick={() => update({ myopia: 'high' })}
                  >
                    {t.myopiaHigh}
                  </button>
                </div>
              </div>

              <StatusTriToggle
                label={lang === 'id' ? 'Asma & Alergi Atopik' : 'Asthma & Allergies'}
                value={parent.asthma === 'affected' ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ asthma: v === 'affected' ? 'affected' : 'none' })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Diabetes Tipe 2' : 'Type 2 Diabetes'}
                value={parent.type2Diabetes === 'affected' ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ type2Diabetes: v === 'affected' ? 'affected' : 'none' })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Migrain Genetik' : 'Familial Migraine'}
                value={parent.migraine === 'affected' ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ migraine: v === 'affected' ? 'affected' : 'none' })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Kebotakan Pola Pria (AR)' : 'Male-Pattern Hair Loss (AR)'}
                value={xlStatus(parent.baldness, 'a')}
                allowCarrier={!isMale}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) =>
                  update({
                    baldness: isMale
                      ? [v === 'affected' ? 'a' : 'A', 'Y']
                      : v === 'clear'
                        ? ['A', 'A']
                        : v === 'carrier'
                          ? ['A', 'a']
                          : ['a', 'a'],
                  })
                }
              />

              {/* Group 2: Heart, Hearing & Hereditary Screening */}
              <span className="health-subhead">{t.healthGroupScreening}</span>

              <StatusTriToggle
                label={lang === 'id' ? 'Kolesterol Genetik (LDLR)' : 'Familial Cholesterol (LDLR)'}
                value={parent.fhCholesterol.includes('L') ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ fhCholesterol: v === 'affected' ? ['L', 'l'] : ['l', 'l'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Pendengaran Bawaan (GJB2)' : 'Congenital Hearing Loss (GJB2)'}
                value={arStatus(parent.hearingLoss, 'g')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ hearingLoss: v === 'clear' ? ['G', 'G'] : v === 'carrier' ? ['G', 'g'] : ['g', 'g'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Risiko Kanker BRCA1/2' : 'BRCA1/2 Cancer Risk'}
                value={parent.brcaRisk.includes('B') ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ brcaRisk: v === 'affected' ? ['B', 'b'] : ['b', 'b'] })}
              />

              {/* Group 3: Blood, Metabolic & Classic Hereditary */}
              <span className="health-subhead">{t.healthGroupHereditary}</span>

              <StatusTriToggle
                label={lang === 'id' ? 'Beta-Thalassemia' : 'Beta-Thalassemia'}
                value={arStatus(parent.thalassemia, 't')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ thalassemia: v === 'clear' ? ['T', 'T'] : v === 'carrier' ? ['T', 't'] : ['t', 't'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Anemia Sel Sabit' : 'Sickle Cell (HbS)'}
                value={arStatus(parent.sickleCell, 'S')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ sickleCell: v === 'clear' ? ['A', 'A'] : v === 'carrier' ? ['A', 'S'] : ['S', 'S'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Fibrosis Kistik (CF)' : 'Cystic Fibrosis'}
                value={arStatus(parent.cysticFibrosis, 'f')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ cysticFibrosis: v === 'clear' ? ['N', 'N'] : v === 'carrier' ? ['N', 'f'] : ['f', 'f'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Albinisme (OCA1)' : 'Albinism (OCA1)'}
                value={arStatus(parent.albinism, 'a')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ albinism: v === 'clear' ? ['A', 'A'] : v === 'carrier' ? ['A', 'a'] : ['a', 'a'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Buta Warna Merah-Hijau' : 'Red-Green Color Blindness'}
                value={xlStatus(parent.colorBlindness, 'c')}
                allowCarrier={!isMale}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) =>
                  update({
                    colorBlindness: isMale
                      ? [v === 'affected' ? 'c' : 'C', 'Y']
                      : v === 'clear'
                        ? ['C', 'C']
                        : v === 'carrier'
                          ? ['C', 'c']
                          : ['c', 'c'],
                  })
                }
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Defisiensi G6PD' : 'G6PD Deficiency'}
                value={xlStatus(parent.g6pd, 'g')}
                allowCarrier={!isMale}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) =>
                  update({
                    g6pd: isMale
                      ? [v === 'affected' ? 'g' : 'G', 'Y']
                      : v === 'clear'
                        ? ['G', 'G']
                        : v === 'carrier'
                          ? ['G', 'g']
                          : ['g', 'g'],
                  })
                }
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Hemofilia A' : 'Hemophilia A'}
                value={xlStatus(parent.hemophiliaA, 'h')}
                allowCarrier={!isMale}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) =>
                  update({
                    hemophiliaA: isMale
                      ? [v === 'affected' ? 'h' : 'H', 'Y']
                      : v === 'clear'
                        ? ['H', 'H']
                        : v === 'carrier'
                          ? ['H', 'h']
                          : ['h', 'h'],
                  })
                }
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Sindrom Marfan' : 'Marfan Syndrome'}
                value={parent.marfan.includes('M') ? 'affected' : 'clear'}
                allowCarrier={false}
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ marfan: v === 'affected' ? ['M', 'm'] : ['m', 'm'] })}
              />
              <StatusTriToggle
                label={lang === 'id' ? 'Intoleransi Laktosa Dewasa' : 'Adult Lactose Intolerance'}
                value={arStatus(parent.lactase, 'l')}
                allowCarrier
                clearLabel={t.statusClear}
                carrierLabel={t.statusCarrier}
                affectedLabel={t.statusAffected}
                onChange={(v) => update({ lactase: v === 'clear' ? ['L', 'L'] : v === 'carrier' ? ['L', 'l'] : ['l', 'l'] })}
              />

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={consanguineous}
                  onChange={(e) => onToggleConsanguineous(e.target.checked)}
                />
                <span>
                  <strong>{t.consanguinityLabel}</strong>
                  <small>{t.consanguinityDesc}</small>
                </span>
              </label>
            </div>
          )}
        </div>
      </>
    );
  };

  // =========================================================================
  // DNA LAB HUMAN CONTROLS (FULL DIPLOID ALLELE DROPDOWNS)
  // =========================================================================
  const renderHumanLab = () => {
    const parent = isMale ? humanFather : humanMother;
    const update = (patch: Partial<HumanParentProfile>) => onChangeHumanParent(activeSex, { ...parent, ...patch });

    const xOpts = (norm: string, mut: string, labelAff: string): AlleleOption[] =>
      isMale
        ? [
            { label: `${t.statusClear} (X^${norm}Y)`, value: [norm, 'Y'] },
            { label: `${labelAff} (X^${mut}Y)`, value: [mut, 'Y'] },
          ]
        : [
            { label: `${t.statusClear} (X^${norm}X^${norm})`, value: [norm, norm] },
            { label: `${t.statusCarrier} (X^${norm}X^${mut})`, value: [norm, mut] },
            { label: `${labelAff} (X^${mut}X^${mut})`, value: [mut, mut] },
          ];

    return (
      <>
        <div className="preset-block">
          <span className="section-kicker">
            <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
          </span>
          <div className="preset-chips">
            {HUMAN_PRESETS.map((preset) => (
              <button key={preset.id} type="button" className="preset-chip" onClick={() => onApplyHumanPreset(activeSex, preset.id)}>
                {t.presetLabels[preset.id] ?? preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionAppearance}</h3>
          <AlleleSelect
            id={`herc2-${activeSex}`}
            label={t.eyeColor}
            locus="HERC2 rs12913832"
            value={parent.herc2}
            options={[
              { label: 'HH — Brown (Homozygous)', value: ['H', 'H'] },
              { label: 'Hh — Brown / Hazel (Carrier)', value: ['H', 'h'] },
              { label: 'hh — Blue / Green', value: ['h', 'h'] },
            ]}
            onChange={(herc2) => update({ herc2 })}
          />
          <AlleleSelect
            id={`oca2-${activeSex}`}
            label="OCA2 Modifier"
            locus="OCA2 Chr 15"
            value={parent.oca2}
            options={[
              { label: 'GG — High Melanin/Green', value: ['G', 'G'] },
              { label: 'Gg — Heterozygous', value: ['G', 'g'] },
              { label: 'gg — Low Melanin (Blue)', value: ['g', 'g'] },
            ]}
            onChange={(oca2) => update({ oca2 })}
          />
          <AlleleSelect
            id={`eum-${activeSex}`}
            label={t.hairColor}
            locus="TYRP1 / KITLG"
            value={parent.hairEumelanin}
            options={[
              { label: 'BB — Black / Dark Brown', value: ['B', 'B'] },
              { label: 'Bb — Medium Brown (Carrier)', value: ['B', 'b'] },
              { label: 'bb — Blonde Base', value: ['b', 'b'] },
            ]}
            onChange={(hairEumelanin) => update({ hairEumelanin })}
          />
          <AlleleSelect
            id={`mc1r-${activeSex}`}
            label="MC1R Pheomelanin"
            locus="MC1R Chr 16"
            value={parent.mc1r}
            options={[
              { label: 'RR — Non-Red', value: ['R', 'R'] },
              { label: 'Rr — Red Carrier', value: ['R', 'r'] },
              { label: 'rr — Red / Copper / Auburn', value: ['r', 'r'] },
            ]}
            onChange={(mc1r) => update({ mc1r })}
          />
          <AlleleSelect
            id={`curl-${activeSex}`}
            label={t.hairType}
            locus="TCHH"
            badge="Inc. Dom"
            value={parent.hairCurl}
            options={[
              { label: `CC — ${t.curly}`, value: ['C', 'C'] },
              { label: `Cc — ${t.wavy}`, value: ['C', 'c'] },
              { label: `cc — ${t.straight}`, value: ['c', 'c'] },
            ]}
            onChange={(hairCurl) => update({ hairCurl })}
          />
          <AlleleSelect
            id={`abo-${activeSex}`}
            label={t.bloodGroup}
            locus="ABO Chr 9"
            badge="Codom"
            value={parent.abo}
            options={[
              { label: 'A (IA IA)', value: ['IA', 'IA'] },
              { label: 'A (IA i — O Carrier)', value: ['IA', 'i'] },
              { label: 'B (IB IB)', value: ['IB', 'IB'] },
              { label: 'B (IB i — O Carrier)', value: ['IB', 'i'] },
              { label: 'AB (IA IB)', value: ['IA', 'IB'] },
              { label: 'O (i i)', value: ['i', 'i'] },
            ]}
            onChange={(abo) => update({ abo })}
          />
          <AlleleSelect
            id={`rh-${activeSex}`}
            label={t.rhFactor}
            locus="RHD Chr 1"
            value={parent.rh}
            options={[
              { label: 'Rh+ (DD)', value: ['D', 'D'] },
              { label: 'Rh+ (Dd — Rh− Carrier)', value: ['D', 'd'] },
              { label: 'Rh− (dd)', value: ['d', 'd'] },
            ]}
            onChange={(rh) => update({ rh })}
          />
          <AlleleSelect
            id={`sickle-${activeSex}`}
            label="Sickle Cell (HbS)"
            locus="HBB Chr 11"
            badge="AR"
            value={parent.sickleCell}
            options={[
              { label: 'AA — Normal', value: ['A', 'A'] },
              { label: 'AS — Carrier (Trait)', value: ['A', 'S'] },
              { label: 'SS — Affected', value: ['S', 'S'] },
            ]}
            onChange={(sickleCell) => update({ sickleCell })}
          />
          <AlleleSelect
            id={`thal-${activeSex}`}
            label="Beta-Thalassemia"
            locus="HBB Chr 11"
            badge="AR"
            value={parent.thalassemia}
            options={[
              { label: 'TT — Clear', value: ['T', 'T'] },
              { label: 'Tt — Minor (Carrier)', value: ['T', 't'] },
              { label: 'tt — Major', value: ['t', 't'] },
            ]}
            onChange={(thalassemia) => update({ thalassemia })}
          />
          <AlleleSelect
            id={`cf-${activeSex}`}
            label="Cystic Fibrosis"
            locus="CFTR Chr 7"
            badge="AR"
            value={parent.cysticFibrosis}
            options={[
              { label: 'NN — Clear', value: ['N', 'N'] },
              { label: 'Nf — Carrier', value: ['N', 'f'] },
              { label: 'ff — Affected', value: ['f', 'f'] },
            ]}
            onChange={(cysticFibrosis) => update({ cysticFibrosis })}
          />
          <AlleleSelect
            id={`cb-${activeSex}`}
            label="Color Blindness"
            locus="OPN1LW/MW"
            badge="X-Link"
            value={parent.colorBlindness}
            options={xOpts('C', 'c', t.statusAffected)}
            onChange={(colorBlindness) => update({ colorBlindness })}
          />
          <AlleleSelect
            id={`g6pd-${activeSex}`}
            label="G6PD"
            locus="G6PD Chr X"
            badge="X-Link"
            value={parent.g6pd}
            options={xOpts('G', 'g', t.statusAffected)}
            onChange={(g6pd) => update({ g6pd })}
          />
          <AlleleSelect
            id={`hem-${activeSex}`}
            label="Hemophilia A"
            locus="F8 Chr X"
            badge="X-Link"
            value={parent.hemophiliaA}
            options={xOpts('H', 'h', t.statusAffected)}
            onChange={(hemophiliaA) => update({ hemophiliaA })}
          />
          <AlleleSelect
            id={`marfan-${activeSex}`}
            label="Marfan Syndrome"
            locus="FBN1"
            badge="AD"
            value={parent.marfan}
            options={[
              { label: 'mm — Clear', value: ['m', 'm'] },
              { label: 'Mm — Affected', value: ['M', 'm'] },
              { label: 'MM — Severe', value: ['M', 'M'] },
            ]}
            onChange={(marfan) => update({ marfan })}
          />
          <AlleleSelect
            id={`albino-${activeSex}`}
            label="Albinism (OCA1)"
            locus="TYR"
            badge="AR"
            value={parent.albinism}
            options={[
              { label: 'AA — Normal', value: ['A', 'A'] },
              { label: 'Aa — Carrier', value: ['A', 'a'] },
              { label: 'aa — OCA1', value: ['a', 'a'] },
            ]}
            onChange={(albinism) => update({ albinism })}
          />
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.healthGroupCommon} &amp; {t.healthGroupScreening}</h3>
          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`myopia-lab-${activeSex}`} className="field-label">
                Miopia / Myopia
              </label>
              <span className="field-locus">
                PAX6 · GJD2 <span className="field-badge">Polygenic</span>
              </span>
            </div>
            <select
              id={`myopia-lab-${activeSex}`}
              className="field-select"
              value={parent.myopia}
              onChange={(e) => update({ myopia: e.target.value as HumanParentProfile['myopia'] })}
            >
              <option value="none">{t.myopiaNone} (Emmetropic)</option>
              <option value="mild">{t.myopiaMild} (−0.50 to −5.75 D)</option>
              <option value="high">{t.myopiaHigh} (≤ −6.00 D)</option>
            </select>
          </div>
          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`asthma-lab-${activeSex}`} className="field-label">
                {lang === 'id' ? 'Asma & Alergi' : 'Asthma & Atopy'}
              </label>
              <span className="field-locus">
                ORMDL3 · IL4R <span className="field-badge">Polygenic</span>
              </span>
            </div>
            <select
              id={`asthma-lab-${activeSex}`}
              className="field-select"
              value={parent.asthma}
              onChange={(e) => update({ asthma: e.target.value as HumanParentProfile['asthma'] })}
            >
              <option value="none">{t.statusClear}</option>
              <option value="affected">{t.statusAffected}</option>
            </select>
          </div>
          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`t2d-lab-${activeSex}`} className="field-label">
                {lang === 'id' ? 'Diabetes Tipe 2' : 'Type 2 Diabetes'}
              </label>
              <span className="field-locus">
                TCF7L2 <span className="field-badge">Polygenic</span>
              </span>
            </div>
            <select
              id={`t2d-lab-${activeSex}`}
              className="field-select"
              value={parent.type2Diabetes}
              onChange={(e) => update({ type2Diabetes: e.target.value as HumanParentProfile['type2Diabetes'] })}
            >
              <option value="none">{t.statusClear}</option>
              <option value="affected">{t.statusAffected}</option>
            </select>
          </div>
          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`migraine-lab-${activeSex}`} className="field-label">
                {lang === 'id' ? 'Migrain Genetik' : 'Familial Migraine'}
              </label>
              <span className="field-locus">
                TRPM8 · LRP1 <span className="field-badge">Polygenic</span>
              </span>
            </div>
            <select
              id={`migraine-lab-${activeSex}`}
              className="field-select"
              value={parent.migraine}
              onChange={(e) => update({ migraine: e.target.value as HumanParentProfile['migraine'] })}
            >
              <option value="none">{t.statusClear}</option>
              <option value="affected">{t.statusAffected}</option>
            </select>
          </div>
          <AlleleSelect
            id={`fh-${activeSex}`}
            label={lang === 'id' ? 'Kolesterol Genetik' : 'Familial Cholesterol'}
            locus="LDLR Chr 19"
            badge="AD"
            value={parent.fhCholesterol}
            options={[
              { label: 'll — Clear', value: ['l', 'l'] },
              { label: 'Ll — Heterozygous FH', value: ['L', 'l'] },
              { label: 'LL — Homozygous Severe', value: ['L', 'L'] },
            ]}
            onChange={(fhCholesterol) => update({ fhCholesterol })}
          />
          <AlleleSelect
            id={`hearing-${activeSex}`}
            label={lang === 'id' ? 'Pendengaran Bawaan' : 'Congenital Hearing Loss'}
            locus="GJB2 Chr 13"
            badge="AR"
            value={parent.hearingLoss}
            options={[
              { label: 'GG — Clear', value: ['G', 'G'] },
              { label: 'Gg — Carrier', value: ['G', 'g'] },
              { label: 'gg — Affected', value: ['g', 'g'] },
            ]}
            onChange={(hearingLoss) => update({ hearingLoss })}
          />
          <AlleleSelect
            id={`brca-${activeSex}`}
            label="BRCA1/2 Risk"
            locus="BRCA1/2"
            badge="AD"
            value={parent.brcaRisk}
            options={[
              { label: 'bb — Negative', value: ['b', 'b'] },
              { label: 'Bb — Pathogenic Variant', value: ['B', 'b'] },
            ]}
            onChange={(brcaRisk) => update({ brcaRisk })}
          />
          <AlleleSelect
            id={`bald-${activeSex}`}
            label={lang === 'id' ? 'Kebotakan Pola Pria' : 'Androgenetic Alopecia'}
            locus="AR Chr X"
            badge="X-Link"
            value={parent.baldness}
            options={xOpts('A', 'a', t.statusAffected)}
            onChange={(baldness) => update({ baldness })}
          />
          <AlleleSelect
            id={`lactase-${activeSex}`}
            label={lang === 'id' ? 'Intoleransi Laktosa' : 'Lactase Persistence'}
            locus="MCM6 / LCT"
            badge="AR"
            value={parent.lactase}
            options={[
              { label: 'LL — Persistent', value: ['L', 'L'] },
              { label: 'Ll — Persistent (Carrier)', value: ['L', 'l'] },
              { label: 'll — Adult Intolerant', value: ['l', 'l'] },
            ]}
            onChange={(lactase) => update({ lactase })}
          />
        </div>
      </>
    );
  };

  // =========================================================================
  // SIMPLE & LAB ANIMAL CONTROLS (CAT · DOG · RABBIT · HORSE)
  // =========================================================================
  const renderAnimalControls = () => {
    const activeAnimal = isMale ? animalSire : animalDam;
    const isSimple = complexity === 'simple';

    if (species === 'cat') {
      const cat = activeAnimal as CatParentProfile;
      const update = (patch: Partial<CatParentProfile>) => onChangeAnimalParent('cat', activeSex, { ...cat, ...patch });

      return (
        <>
          <div className="preset-block">
            <span className="section-kicker">
              <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
            </span>
            <div className="preset-chips">
              {CAT_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('cat', activeSex, p.id)}>
                  {t.presetLabels[p.id] ?? p.label}
                </button>
              ))}
            </div>
          </div>

          {isSimple ? (
            <>
              <div className="control-group">
                <h3 className="group-heading">{t.sectionAnimalCoat}</h3>
                <div className="field-row">
                  <span className="field-label">{t.catOrangeLabel}</span>
                  <div className={`visual-pill-grid ${isMale ? 'cols-2' : 'cols-3'}`}>
                    <button
                      type="button"
                      className={`visual-pill ${cat.orange[0] === 'O' && (isMale || cat.orange[1] === 'O') ? 'active' : ''}`}
                      onClick={() => update({ orange: isMale ? ['O', 'Y'] : ['O', 'O'] })}
                    >
                      <span className="pill-dot" style={{ backgroundColor: '#D97B30' }} aria-hidden="true" />
                      <span>{t.catOrangeYes}</span>
                    </button>
                    {!isMale ? (
                      <button
                        type="button"
                        className={`visual-pill ${cat.orange.includes('O') && cat.orange.includes('o') ? 'active' : ''}`}
                        onClick={() => update({ orange: ['O', 'o'] })}
                      >
                        <span className="pill-dot" style={{ backgroundColor: '#B85B27' }} aria-hidden="true" />
                        <span>{t.catOrangeCalico}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={`visual-pill ${cat.orange[0] === 'o' && (isMale || cat.orange[1] === 'o') ? 'active' : ''}`}
                      onClick={() => update({ orange: isMale ? ['o', 'Y'] : ['o', 'o'] })}
                    >
                      <span className="pill-dot" style={{ backgroundColor: '#232429' }} aria-hidden="true" />
                      <span>{t.catOrangeNo}</span>
                    </button>
                  </div>
                </div>

                <div className="toggle-chip-grid">
                  <button
                    type="button"
                    className={`toggle-chip ${cat.agouti.includes('A') ? 'active' : ''}`}
                    onClick={() => update({ agouti: cat.agouti.includes('A') ? ['a', 'a'] : ['A', 'a'] })}
                  >
                    {t.catTabbyLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${cat.dilute[0] === 'd' && cat.dilute[1] === 'd' ? 'active' : ''}`}
                    onClick={() => update({ dilute: cat.dilute[0] === 'd' && cat.dilute[1] === 'd' ? ['D', 'd'] : ['d', 'd'] })}
                  >
                    {t.catDiluteLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${cat.colorpoint[0] === 'cs' && cat.colorpoint[1] === 'cs' ? 'active' : ''}`}
                    onClick={() => update({ colorpoint: cat.colorpoint[0] === 'cs' && cat.colorpoint[1] === 'cs' ? ['C', 'C'] : ['cs', 'cs'] })}
                  >
                    {t.catSiameseLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${cat.whiteSpotting.includes('S') ? 'active' : ''}`}
                    onClick={() => update({ whiteSpotting: cat.whiteSpotting.includes('S') ? ['s', 's'] : ['S', 's'] })}
                  >
                    {t.catWhiteSpotLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${cat.coatLength[0] === 'l' && cat.coatLength[1] === 'l' ? 'active' : ''}`}
                    onClick={() => update({ coatLength: cat.coatLength[0] === 'l' && cat.coatLength[1] === 'l' ? ['L', 'l'] : ['l', 'l'] })}
                  >
                    {t.longCoat}
                  </button>
                </div>
              </div>

              <div className="control-group">
                <h3 className="group-heading">{t.sectionAnimalHealth}</h3>
                <div className="toggle-chip-grid">
                  <button
                    type="button"
                    className={`toggle-chip warn ${cat.scottishFold.includes('Fd') ? 'active' : ''}`}
                    onClick={() => update({ scottishFold: cat.scottishFold.includes('Fd') ? ['fd', 'fd'] : ['Fd', 'fd'] })}
                  >
                    {t.catFoldLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip warn ${cat.dominantWhite.includes('W') ? 'active' : ''}`}
                    onClick={() => update({ dominantWhite: cat.dominantWhite.includes('W') ? ['w', 'w'] : ['W', 'w'] })}
                  >
                    {t.catDomWhiteLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip warn ${cat.pkd1.includes('P') ? 'active' : ''}`}
                    onClick={() => update({ pkd1: cat.pkd1.includes('P') ? ['p', 'p'] : ['P', 'p'] })}
                  >
                    {t.catPkdLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${cat.polydactyly.includes('Pd') ? 'active' : ''}`}
                    onClick={() => update({ polydactyly: cat.polydactyly.includes('Pd') ? ['pd', 'pd'] : ['Pd', 'pd'] })}
                  >
                    {t.catPolyLabel}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="control-group">
              <h3 className="group-heading">Feline DNA Loci</h3>
              <AlleleSelect
                id={`cat-o-${activeSex}`}
                label="Orange / Calico"
                locus="ARHGAP36"
                badge="X-Link"
                value={cat.orange}
                options={
                  isMale
                    ? [
                        { label: 'X^O Y — Orange Male', value: ['O', 'Y'] },
                        { label: 'X^o Y — Non-Orange Male', value: ['o', 'Y'] },
                      ]
                    : [
                        { label: 'X^O X^O — Orange Female', value: ['O', 'O'] },
                        { label: 'X^O X^o — Tortie / Calico', value: ['O', 'o'] },
                        { label: 'X^o X^o — Non-Orange Female', value: ['o', 'o'] },
                      ]
                }
                onChange={(orange) => update({ orange })}
              />
              <AlleleSelect
                id={`cat-b-${activeSex}`}
                label="Base Color"
                locus="TYRP1 (B)"
                value={cat.baseColor}
                options={[
                  { label: 'BB — Black', value: ['B', 'B'] },
                  { label: 'Bb — Black (Choc. Carrier)', value: ['B', 'b'] },
                  { label: 'bb — Chocolate', value: ['b', 'b'] },
                  { label: 'b1/b1 — Cinnamon', value: ['b1', 'b1'] },
                ]}
                onChange={(baseColor) => update({ baseColor })}
              />
              <AlleleSelect
                id={`cat-d-${activeSex}`}
                label="Dilution"
                locus="MLPH (D)"
                value={cat.dilute}
                options={[
                  { label: 'DD — Dense', value: ['D', 'D'] },
                  { label: 'Dd — Dense Carrier', value: ['D', 'd'] },
                  { label: 'dd — Dilute (Blue/Cream)', value: ['d', 'd'] },
                ]}
                onChange={(dilute) => update({ dilute })}
              />
              <AlleleSelect
                id={`cat-c-${activeSex}`}
                label="Colorpoint"
                locus="TYR (C)"
                value={cat.colorpoint}
                options={[
                  { label: 'CC — Full Color', value: ['C', 'C'] },
                  { label: 'C/cs — Siamese Carrier', value: ['C', 'cs'] },
                  { label: 'cs/cs — Siamese Point', value: ['cs', 'cs'] },
                  { label: 'cb/cb — Burmese Sepia', value: ['cb', 'cb'] },
                ]}
                onChange={(colorpoint) => update({ colorpoint })}
              />
              <AlleleSelect
                id={`cat-fd-${activeSex}`}
                label="Scottish Fold"
                locus="TRPV4 (Fd)"
                badge="OCD"
                value={cat.scottishFold}
                options={[
                  { label: 'fd/fd — Straight', value: ['fd', 'fd'] },
                  { label: 'Fd/fd — Folded (Mild OCD)', value: ['Fd', 'fd'] },
                  { label: 'Fd/Fd — Severe OCD', value: ['Fd', 'Fd'] },
                ]}
                onChange={(scottishFold) => update({ scottishFold })}
              />
              <AlleleSelect
                id={`cat-w-${activeSex}`}
                label="Dominant White"
                locus="KIT (W)"
                value={cat.dominantWhite}
                options={[
                  { label: 'ww — Normal', value: ['w', 'w'] },
                  { label: 'Ww — White', value: ['W', 'w'] },
                ]}
                onChange={(dominantWhite) => update({ dominantWhite })}
              />
              <AlleleSelect
                id={`cat-pkd-${activeSex}`}
                label="PKD1"
                locus="PKD1"
                value={cat.pkd1}
                options={[
                  { label: 'pp — Clear', value: ['p', 'p'] },
                  { label: 'Pp — Affected', value: ['P', 'p'] },
                ]}
                onChange={(pkd1) => update({ pkd1 })}
              />
            </div>
          )}
        </>
      );
    }

    if (species === 'dog') {
      const dog = activeAnimal as DogParentProfile;
      const update = (patch: Partial<DogParentProfile>) => onChangeAnimalParent('dog', activeSex, { ...dog, ...patch });

      return (
        <>
          <div className="preset-block">
            <span className="section-kicker">
              <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
            </span>
            <div className="preset-chips">
              {DOG_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('dog', activeSex, p.id)}>
                  {t.presetLabels[p.id] ?? p.label}
                </button>
              ))}
            </div>
          </div>

          {isSimple ? (
            <>
              <div className="control-group">
                <h3 className="group-heading">{t.sectionAnimalCoat}</h3>
                <div className="visual-pill-grid cols-2">
                  <button
                    type="button"
                    className={`visual-pill ${dog.extension[0] === 'e' && dog.extension[1] === 'e' ? 'active' : ''}`}
                    onClick={() => update({ extension: ['e', 'e'] })}
                  >
                    <span className="pill-dot" style={{ backgroundColor: '#D9A152' }} aria-hidden="true" />
                    <span>{lang === 'id' ? 'Golden / Emas' : 'Golden / Yellow'}</span>
                  </button>
                  <button
                    type="button"
                    className={`visual-pill ${dog.extension.includes('E') && dog.brown.includes('B') && dog.agouti.includes('at') ? 'active' : ''}`}
                    onClick={() => update({ extension: ['E', 'E'], kLocus: ['ky', 'ky'], agouti: ['at', 'at'], brown: ['B', 'b'] })}
                  >
                    <span className="pill-dot" style={{ backgroundColor: '#232428' }} aria-hidden="true" />
                    <span>{lang === 'id' ? 'Hitam & Tan' : 'Black & Tan'}</span>
                  </button>
                  <button
                    type="button"
                    className={`visual-pill ${dog.extension.includes('E') && dog.brown[0] === 'b' && dog.brown[1] === 'b' ? 'active' : ''}`}
                    onClick={() => update({ extension: ['E', 'E'], kLocus: ['ky', 'ky'], brown: ['b', 'b'] })}
                  >
                    <span className="pill-dot" style={{ backgroundColor: '#663B24' }} aria-hidden="true" />
                    <span>{lang === 'id' ? 'Cokelat / Liver' : 'Chocolate / Red'}</span>
                  </button>
                  <button
                    type="button"
                    className={`visual-pill ${dog.extension.includes('E') && dog.kLocus.includes('kbr') ? 'active' : ''}`}
                    onClick={() => update({ extension: ['E', 'E'], kLocus: ['kbr', 'ky'] })}
                  >
                    <span className="pill-dot" style={{ backgroundColor: '#8C6239' }} aria-hidden="true" />
                    <span>{lang === 'id' ? 'Belang Brindle' : 'Brindle'}</span>
                  </button>
                </div>

                <div className="toggle-chip-grid">
                  <button
                    type="button"
                    className={`toggle-chip ${dog.coatLength[0] === 'l' && dog.coatLength[1] === 'l' ? 'active' : ''}`}
                    onClick={() => update({ coatLength: dog.coatLength[0] === 'l' && dog.coatLength[1] === 'l' ? ['L', 'l'] : ['l', 'l'] })}
                  >
                    {t.longCoat}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${dog.earCarriage[0] === 'er' && dog.earCarriage[1] === 'er' ? 'active' : ''}`}
                    onClick={() => update({ earCarriage: dog.earCarriage[0] === 'er' && dog.earCarriage[1] === 'er' ? ['Er', 'Er'] : ['er', 'er'] })}
                  >
                    {t.floppyEars}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip ${dog.dilute[0] === 'd' && dog.dilute[1] === 'd' ? 'active' : ''}`}
                    onClick={() => update({ dilute: dog.dilute[0] === 'd' && dog.dilute[1] === 'd' ? ['D', 'd'] : ['d', 'd'] })}
                  >
                    {lang === 'id' ? 'Warna Abu Dilusi' : 'Blue / Dilute Coat'}
                  </button>
                </div>
              </div>

              <div className="control-group">
                <h3 className="group-heading">{t.sectionAnimalHealth}</h3>
                <div className="toggle-chip-grid">
                  <button
                    type="button"
                    className={`toggle-chip warn ${dog.merle.includes('M') ? 'active' : ''}`}
                    onClick={() => update({ merle: dog.merle.includes('M') ? ['m', 'm'] : ['M', 'm'] })}
                  >
                    {t.dogMerleLabel}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip warn ${dog.mdr1.includes('m') ? 'active' : ''}`}
                    onClick={() => update({ mdr1: dog.mdr1.includes('m') ? ['N', 'N'] : ['N', 'm'] })}
                  >
                    {t.dogMdr1Label}
                  </button>
                  <button
                    type="button"
                    className={`toggle-chip warn ${dog.dm.includes('d') ? 'active' : ''}`}
                    onClick={() => update({ dm: dog.dm.includes('d') ? ['N', 'N'] : ['N', 'd'] })}
                  >
                    {t.dogDmLabel}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="control-group">
              <h3 className="group-heading">Canine DNA Loci</h3>
              <AlleleSelect
                id={`dog-e-${activeSex}`}
                label="Extension (MC1R)"
                locus="E Locus"
                value={dog.extension}
                options={[
                  { label: 'EE — Normal', value: ['E', 'E'] },
                  { label: 'Ee — Golden Carrier', value: ['E', 'e'] },
                  { label: 'ee — Golden / Recessive Red', value: ['e', 'e'] },
                ]}
                onChange={(extension) => update({ extension })}
              />
              <AlleleSelect
                id={`dog-k-${activeSex}`}
                label="K Locus"
                locus="CBD103"
                value={dog.kLocus}
                options={[
                  { label: 'KB/ky — Dominant Solid', value: ['KB', 'ky'] },
                  { label: 'kbr/ky — Brindle', value: ['kbr', 'ky'] },
                  { label: 'ky/ky — Permits A-Locus', value: ['ky', 'ky'] },
                ]}
                onChange={(kLocus) => update({ kLocus })}
              />
              <AlleleSelect
                id={`dog-m-${activeSex}`}
                label="Merle (PMEL)"
                locus="M Locus"
                badge="Critical MM"
                value={dog.merle}
                options={[
                  { label: 'mm — Non-Merle', value: ['m', 'm'] },
                  { label: 'Mm — Single Merle', value: ['M', 'm'] },
                  { label: 'MM — Double Merle', value: ['M', 'M'] },
                ]}
                onChange={(merle) => update({ merle })}
              />
              <AlleleSelect
                id={`dog-mdr-${activeSex}`}
                label="MDR1 (ABCB1)"
                locus="ABCB1"
                value={dog.mdr1}
                options={[
                  { label: 'NN — Clear', value: ['N', 'N'] },
                  { label: 'Nm — Carrier', value: ['N', 'm'] },
                  { label: 'mm — Affected', value: ['m', 'm'] },
                ]}
                onChange={(mdr1) => update({ mdr1 })}
              />
              <AlleleSelect
                id={`dog-dm-${activeSex}`}
                label="SOD1 (DM)"
                locus="SOD1"
                value={dog.dm}
                options={[
                  { label: 'NN — Clear', value: ['N', 'N'] },
                  { label: 'Nd — Carrier', value: ['N', 'd'] },
                  { label: 'dd — At Risk', value: ['d', 'd'] },
                ]}
                onChange={(dm) => update({ dm })}
              />
            </div>
          )}
        </>
      );
    }

    if (species === 'rabbit') {
      const rab = activeAnimal as RabbitParentProfile;
      const update = (patch: Partial<RabbitParentProfile>) => onChangeAnimalParent('rabbit', activeSex, { ...rab, ...patch });
      return (
        <>
          <div className="preset-block">
            <span className="section-kicker">
              <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
            </span>
            <div className="preset-chips">
              {RABBIT_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('rabbit', activeSex, p.id)}>
                  {t.presetLabels[p.id] ?? p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <h3 className="group-heading">{t.sectionAnimalCoat}</h3>
            <div className="visual-pill-grid cols-2">
              <button
                type="button"
                className={`visual-pill ${rab.cLocus.includes('C') ? 'active' : ''}`}
                onClick={() => update({ cLocus: ['C', 'C'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#7C5A3C' }} aria-hidden="true" />
                <span>{lang === 'id' ? 'Warna Penuh' : 'Full Color'}</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${!rab.cLocus.includes('C') && rab.cLocus.includes('ch') ? 'active' : ''}`}
                onClick={() => update({ cLocus: ['ch', 'c'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#EFECE6' }} aria-hidden="true" />
                <span>Himalayan</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${rab.cLocus[0] === 'c' && rab.cLocus[1] === 'c' ? 'active' : ''}`}
                onClick={() => update({ cLocus: ['c', 'c'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#FAF8F5' }} aria-hidden="true" />
                <span>{lang === 'id' ? 'Albino Mata Merah' : 'Ruby Albino'}</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${rab.dilute[0] === 'd' && rab.dilute[1] === 'd' ? 'active' : ''}`}
                onClick={() => update({ dilute: rab.dilute[0] === 'd' && rab.dilute[1] === 'd' ? ['D', 'd'] : ['d', 'd'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#6E7C8F' }} aria-hidden="true" />
                <span>{lang === 'id' ? 'Abu-Biru Dilusi' : 'Blue / Lilac'}</span>
              </button>
            </div>
            <div className="toggle-chip-grid">
              <button
                type="button"
                className={`toggle-chip ${rab.earType[0] === 'lp' && rab.earType[1] === 'lp' ? 'active' : ''}`}
                onClick={() => update({ earType: rab.earType[0] === 'lp' && rab.earType[1] === 'lp' ? ['Lp', 'lp'] : ['lp', 'lp'] })}
              >
                {t.lopEars}
              </button>
              <button
                type="button"
                className={`toggle-chip ${rab.rexFur[0] === 'r' && rab.rexFur[1] === 'r' ? 'active' : ''}`}
                onClick={() => update({ rexFur: rab.rexFur[0] === 'r' && rab.rexFur[1] === 'r' ? ['R', 'r'] : ['r', 'r'] })}
              >
                {t.rexCoat}
              </button>
            </div>
          </div>

          <div className="control-group">
            <h3 className="group-heading">{t.sectionAnimalHealth}</h3>
            <div className="toggle-chip-grid">
              <button
                type="button"
                className={`toggle-chip warn ${rab.dwarf.includes('Dw') ? 'active' : ''}`}
                onClick={() => update({ dwarf: rab.dwarf.includes('Dw') ? ['dw', 'dw'] : ['Dw', 'dw'] })}
              >
                {t.rabbitDwarfLabel}
              </button>
              <button
                type="button"
                className={`toggle-chip warn ${rab.englishSpot.includes('En') ? 'active' : ''}`}
                onClick={() => update({ englishSpot: rab.englishSpot.includes('En') ? ['en', 'en'] : ['En', 'en'] })}
              >
                {t.rabbitSpotLabel}
              </button>
            </div>
          </div>
        </>
      );
    }

    // Horse
    const horse = activeAnimal as HorseParentProfile;
    const update = (patch: Partial<HorseParentProfile>) => onChangeAnimalParent('horse', activeSex, { ...horse, ...patch });

    return (
      <>
        <div className="preset-block">
          <span className="section-kicker">
            <Sparkles size={13} aria-hidden="true" /> {t.quickProfiles}
          </span>
          <div className="preset-chips">
            {HORSE_PRESETS.map((p) => (
              <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('horse', activeSex, p.id)}>
                {t.presetLabels[p.id] ?? p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionAnimalCoat}</h3>
          <div className="visual-pill-grid cols-3">
            <button
              type="button"
              className={`visual-pill ${horse.extension.includes('E') && horse.agouti.includes('A') ? 'active' : ''}`}
              onClick={() => update({ extension: ['E', 'e'], agouti: ['A', 'a'] })}
            >
              <span className="pill-dot" style={{ backgroundColor: '#844222' }} aria-hidden="true" />
              <span>Bay</span>
            </button>
            <button
              type="button"
              className={`visual-pill ${horse.extension[0] === 'e' && horse.extension[1] === 'e' ? 'active' : ''}`}
              onClick={() => update({ extension: ['e', 'e'] })}
            >
              <span className="pill-dot" style={{ backgroundColor: '#9E4C24' }} aria-hidden="true" />
              <span>Chestnut</span>
            </button>
            <button
              type="button"
              className={`visual-pill ${horse.extension.includes('E') && !horse.agouti.includes('A') ? 'active' : ''}`}
              onClick={() => update({ extension: ['E', 'E'], agouti: ['a', 'a'] })}
            >
              <span className="pill-dot" style={{ backgroundColor: '#222226' }} aria-hidden="true" />
              <span>{lang === 'id' ? 'Hitam' : 'Black'}</span>
            </button>
          </div>

          <div className="field-row">
            <span className="field-label">{t.horseCreamLabel}</span>
            <div className="visual-pill-grid cols-3">
              <button
                type="button"
                className={`visual-pill ${!horse.cream.includes('Cr') ? 'active' : ''}`}
                onClick={() => update({ cream: ['cr', 'cr'] })}
              >
                <span>{t.statusClear}</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${horse.cream.includes('Cr') && horse.cream.includes('cr') ? 'active' : ''}`}
                onClick={() => update({ cream: ['Cr', 'cr'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#D9AA5B' }} aria-hidden="true" />
                <span>Palomino / Buckskin</span>
              </button>
              <button
                type="button"
                className={`visual-pill ${horse.cream[0] === 'Cr' && horse.cream[1] === 'Cr' ? 'active' : ''}`}
                onClick={() => update({ cream: ['Cr', 'Cr'] })}
              >
                <span className="pill-dot" style={{ backgroundColor: '#F6EFE0' }} aria-hidden="true" />
                <span>Cremello</span>
              </button>
            </div>
          </div>

          <div className="toggle-chip-grid">
            <button
              type="button"
              className={`toggle-chip ${horse.tobiano.includes('To') ? 'active' : ''}`}
              onClick={() => update({ tobiano: horse.tobiano.includes('To') ? ['to', 'to'] : ['To', 'to'] })}
            >
              {lang === 'id' ? 'Belang Tobiano' : 'Tobiano Pinto'}
            </button>
            <button
              type="button"
              className={`toggle-chip ${horse.gray.includes('G') ? 'active' : ''}`}
              onClick={() => update({ gray: horse.gray.includes('G') ? ['g', 'g'] : ['G', 'g'] })}
            >
              {t.horseGrayLabel}
            </button>
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">{t.sectionAnimalHealth}</h3>
          <div className="toggle-chip-grid">
            <button
              type="button"
              className={`toggle-chip warn ${horse.frameOvero.includes('O') ? 'active' : ''}`}
              onClick={() => update({ frameOvero: horse.frameOvero.includes('O') ? ['n', 'n'] : ['O', 'n'] })}
            >
              {lang === 'id' ? 'Frame Overo (Cek OLWS Mematikan)' : 'Frame Overo (OLWS safety check)'}
            </button>
            <button
              type="button"
              className={`toggle-chip warn ${horse.hypp.includes('H') ? 'active' : ''}`}
              onClick={() => update({ hypp: horse.hypp.includes('H') ? ['n', 'n'] : ['H', 'n'] })}
            >
              {t.horseHyppLabel}
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <aside className="side-panel left-panel" aria-label={t.panelParentsTitle}>
      <div className="panel-header">
        <div className="panel-title-between">
          <div className="panel-title-row">
            <SlidersHorizontal size={16} aria-hidden="true" className="icon-teal" />
            <h2>{t.panelParentsTitle}</h2>
          </div>

          <div className="complexity-switch" role="group" aria-label="Control complexity">
            <button
              type="button"
              className={`comp-btn ${complexity === 'simple' ? 'active' : ''}`}
              onClick={() => setComplexity('simple')}
            >
              {t.modeSimple}
            </button>
            <button
              type="button"
              className={`comp-btn ${complexity === 'lab' ? 'active' : ''}`}
              onClick={() => setComplexity('lab')}
            >
              <Dna size={12} aria-hidden="true" />
              <span>{t.modeLab}</span>
            </button>
          </div>
        </div>

        <p className="panel-subtitle">{complexity === 'simple' ? t.modeSimpleHint : t.modeLabHint}</p>

        <div className="sex-tabs" role="tablist" aria-label={t.panelParentsTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={isMale}
            className={`sex-tab male ${isMale ? 'active' : ''}`}
            onClick={() => setActiveSex('male')}
          >
            <span className="sex-dot male" aria-hidden="true" />
            <span>{maleTabTitle}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isMale}
            className={`sex-tab female ${!isMale ? 'active' : ''}`}
            onClick={() => setActiveSex('female')}
          >
            <span className="sex-dot female" aria-hidden="true" />
            <span>{femaleTabTitle}</span>
          </button>
        </div>
      </div>

      <div className="panel-scroll">
        {mode === 'human' ? (complexity === 'simple' ? renderHumanSimple() : renderHumanLab()) : renderAnimalControls()}
      </div>
    </aside>
  );
}
