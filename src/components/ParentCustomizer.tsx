import { useState } from 'react';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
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
import {
  ANIMAL_SPECIES_META,
  CAT_PRESETS,
  DOG_PRESETS,
  HORSE_PRESETS,
  RABBIT_PRESETS,
} from '../genetics/animalGenetics';

interface ParentCustomizerProps {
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

export function ParentCustomizer({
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

  const isMale = activeSex === 'male';
  const speciesMeta = ANIMAL_SPECIES_META[species];
  const maleTabTitle = mode === 'human' ? 'Father (♂ XY)' : speciesMeta.maleTitle;
  const femaleTabTitle = mode === 'human' ? 'Mother (♀ XX)' : speciesMeta.femaleTitle;

  const renderHumanControls = () => {
    const parent = isMale ? humanFather : humanMother;
    const update = (patch: Partial<HumanParentProfile>) => {
      onChangeHumanParent(activeSex, { ...parent, ...patch });
    };

    const xOpts = (norm: string, mut: string, labelAff: string): AlleleOption[] =>
      isMale
        ? [
            { label: `Unaffected (X^${norm}Y)`, value: [norm, 'Y'] },
            { label: `${labelAff} (X^${mut}Y)`, value: [mut, 'Y'] },
          ]
        : [
            { label: `Unaffected (X^${norm}X^${norm})`, value: [norm, norm] },
            { label: `Carrier (X^${norm}X^${mut})`, value: [norm, mut] },
            { label: `${labelAff} (X^${mut}X^${mut})`, value: [mut, mut] },
          ];

    return (
      <>
        <div className="preset-block">
          <span className="section-kicker">
            <Sparkles size={13} aria-hidden="true" /> Quick Ancestry / Lab Presets
          </span>
          <div className="preset-chips">
            {HUMAN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="preset-chip"
                onClick={() => onApplyHumanPreset(activeSex, preset.id)}
                title={preset.subtitle}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">Physical Phenotype & Polygenic Traits</h3>

          <div className="field-row">
            <div className="field-label-wrap">
              <label htmlFor={`human-height-${activeSex}`} className="field-label">
                Adult Height
              </label>
              <span className="field-locus">
                Polygenic · <strong>{parent.heightCm} cm</strong>
              </span>
            </div>
            <input
              id={`human-height-${activeSex}`}
              type="range"
              min={145}
              max={210}
              value={parent.heightCm}
              onChange={(e) => update({ heightCm: Number(e.target.value) })}
              className="range-slider"
            />
          </div>

          <div className="field-row">
            <div className="field-label-wrap">
              <span className="field-label">Skin Melanin Dosage (3 Loci)</span>
              <span className="field-locus">
                {SKIN_MELANIN_SCALE[parent.skinMelanin]?.label} ({parent.skinMelanin}/6)
              </span>
            </div>
            <div className="swatch-row" role="group" aria-label="Skin Melanin Level">
              {SKIN_MELANIN_SCALE.map((entry) => (
                <button
                  key={entry.level}
                  type="button"
                  className={`skin-swatch-btn ${parent.skinMelanin === entry.level ? 'active' : ''}`}
                  style={{ backgroundColor: entry.hex }}
                  onClick={() => update({ skinMelanin: entry.level })}
                  aria-label={`${entry.label} (${entry.level} of 6 melanin alleles)`}
                  aria-pressed={parent.skinMelanin === entry.level}
                  title={`${entry.label} · ${entry.fitzpatrick}`}
                />
              ))}
            </div>
          </div>

          <AlleleSelect
            id={`herc2-${activeSex}`}
            label="Eye Color Switch (Primary)"
            locus="HERC2 rs12913832"
            value={parent.herc2}
            options={[
              { label: 'HH — Brown Switch (Homozygous)', value: ['H', 'H'] },
              { label: 'Hh — Brown / Hazel Carrier', value: ['H', 'h'] },
              { label: 'hh — Blue / Green Switch', value: ['h', 'h'] },
            ]}
            onChange={(herc2) => update({ herc2 })}
          />

          <AlleleSelect
            id={`oca2-${activeSex}`}
            label="Iris Pigment Modifier"
            locus="OCA2 Chr 15"
            value={parent.oca2}
            options={[
              { label: 'GG — Strong Green/Brown Modifier', value: ['G', 'G'] },
              { label: 'Gg — Heterozygous Modifier', value: ['G', 'g'] },
              { label: 'gg — Low Melanin (Blue)', value: ['g', 'g'] },
            ]}
            onChange={(oca2) => update({ oca2 })}
          />

          <AlleleSelect
            id={`eum-${activeSex}`}
            label="Hair Eumelanin Depth"
            locus="TYRP1 / KITLG"
            value={parent.hairEumelanin}
            options={[
              { label: 'BB — Black / Dark Brown', value: ['B', 'B'] },
              { label: 'Bb — Medium Brown (Blonde Carrier)', value: ['B', 'b'] },
              { label: 'bb — Blonde Base', value: ['b', 'b'] },
            ]}
            onChange={(hairEumelanin) => update({ hairEumelanin })}
          />

          <AlleleSelect
            id={`mc1r-${activeSex}`}
            label="Red Hair Pheomelanin"
            locus="MC1R Chr 16"
            value={parent.mc1r}
            options={[
              { label: 'RR — Non-Red', value: ['R', 'R'] },
              { label: 'Rr — Red Hair Carrier (Warm Tint)', value: ['R', 'r'] },
              { label: 'rr — Red / Copper / Auburn', value: ['r', 'r'] },
            ]}
            onChange={(mc1r) => update({ mc1r })}
          />

          <AlleleSelect
            id={`curl-${activeSex}`}
            label="Hair Texture & Curl"
            locus="TCHH"
            badge="Inc. Dom"
            value={parent.hairCurl}
            options={[
              { label: 'CC — Curly', value: ['C', 'C'] },
              { label: 'Cc — Wavy', value: ['C', 'c'] },
              { label: 'cc — Straight', value: ['c', 'c'] },
            ]}
            onChange={(hairCurl) => update({ hairCurl })}
          />

          <AlleleSelect
            id={`dimples-${activeSex}`}
            label="Cheek Dimples"
            locus="Autosomal Dom."
            value={parent.dimples}
            options={[
              { label: 'DD — Dimples (Homozygous)', value: ['D', 'D'] },
              { label: 'Dd — Dimples (Carrier)', value: ['D', 'd'] },
              { label: 'dd — No Dimples', value: ['d', 'd'] },
            ]}
            onChange={(dimples) => update({ dimples })}
          />

          <AlleleSelect
            id={`freckles-${activeSex}`}
            label="Facial Freckles"
            locus="MC1R / BNC2"
            value={parent.freckles}
            options={[
              { label: 'FF — Freckles (Homozygous)', value: ['F', 'F'] },
              { label: 'Ff — Freckles (Heterozygous)', value: ['F', 'f'] },
              { label: 'ff — No Freckles', value: ['f', 'f'] },
            ]}
            onChange={(freckles) => update({ freckles })}
          />

          <AlleleSelect
            id={`cleft-${activeSex}`}
            label="Cleft Chin & Earlobes"
            locus="Mandibular (K)"
            value={parent.cleftChin}
            options={[
              { label: 'KK — Cleft Chin', value: ['K', 'K'] },
              { label: 'Kk — Cleft Chin (Heterozygous)', value: ['K', 'k'] },
              { label: 'kk — Smooth Chin', value: ['k', 'k'] },
            ]}
            onChange={(cleftChin) => update({ cleftChin })}
          />
        </div>

        <div className="control-group">
          <h3 className="group-heading">Blood Group & Reproductive Immunology</h3>

          <AlleleSelect
            id={`abo-${activeSex}`}
            label="ABO Blood Genotype"
            locus="ABO Chr 9"
            badge="Codom"
            value={parent.abo}
            options={[
              { label: 'Type A (IA IA — Homozygous)', value: ['IA', 'IA'] },
              { label: 'Type A (IA i — O Carrier)', value: ['IA', 'i'] },
              { label: 'Type B (IB IB — Homozygous)', value: ['IB', 'IB'] },
              { label: 'Type B (IB i — O Carrier)', value: ['IB', 'i'] },
              { label: 'Type AB (IA IB — Codominant)', value: ['IA', 'IB'] },
              { label: 'Type O (i i — Recessive)', value: ['i', 'i'] },
            ]}
            onChange={(abo) => update({ abo })}
          />

          <AlleleSelect
            id={`rh-${activeSex}`}
            label="Rh (Rhesus) Factor"
            locus="RHD Chr 1"
            value={parent.rh}
            options={[
              { label: 'Rh+ (DD — Homozygous)', value: ['D', 'D'] },
              { label: 'Rh+ (Dd — Rh− Carrier)', value: ['D', 'd'] },
              { label: 'Rh− (dd — Negative)', value: ['d', 'd'] },
            ]}
            onChange={(rh) => update({ rh })}
          />

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={consanguineous}
              onChange={(e) => onToggleConsanguineous(e.target.checked)}
            />
            <span>
              <strong>Model Consanguineous Union (1st Cousin)</strong>
              <small>Includes F = 0.0625 IBD homozygosity counseling alert</small>
            </span>
          </label>
        </div>

        <div className="control-group">
          <h3 className="group-heading">Genetic Conditions & Carrier Loci</h3>

          <AlleleSelect
            id={`sickle-${activeSex}`}
            label="Sickle Cell (HbS)"
            locus="HBB Chr 11"
            badge="AR"
            value={parent.sickleCell}
            options={[
              { label: 'AA — Normal Hemoglobin', value: ['A', 'A'] },
              { label: 'AS — Sickle Cell Trait (Carrier)', value: ['A', 'S'] },
              { label: 'SS — Sickle Cell Disease', value: ['S', 'S'] },
            ]}
            onChange={(sickleCell) => update({ sickleCell })}
          />

          <AlleleSelect
            id={`cf-${activeSex}`}
            label="Cystic Fibrosis"
            locus="CFTR Chr 7"
            badge="AR"
            value={parent.cysticFibrosis}
            options={[
              { label: 'NN — Clear', value: ['N', 'N'] },
              { label: 'Nf — Healthy Carrier', value: ['N', 'f'] },
              { label: 'ff — Affected', value: ['f', 'f'] },
            ]}
            onChange={(cysticFibrosis) => update({ cysticFibrosis })}
          />

          <AlleleSelect
            id={`thal-${activeSex}`}
            label="Beta-Thalassemia"
            locus="HBB Chr 11"
            badge="AR"
            value={parent.thalassemia}
            options={[
              { label: 'TT — Clear', value: ['T', 'T'] },
              { label: 'Tt — Thalassemia Minor (Carrier)', value: ['T', 't'] },
              { label: 'tt — Thalassemia Major', value: ['t', 't'] },
            ]}
            onChange={(thalassemia) => update({ thalassemia })}
          />

          <AlleleSelect
            id={`albino-${activeSex}`}
            label="Albinism (OCA1)"
            locus="TYR Chr 11"
            badge="AR"
            value={parent.albinism}
            options={[
              { label: 'AA — Normal Pigment', value: ['A', 'A'] },
              { label: 'Aa — Carrier', value: ['A', 'a'] },
              { label: 'aa — OCA1 Albinism', value: ['a', 'a'] },
            ]}
            onChange={(albinism) => update({ albinism })}
          />

          <AlleleSelect
            id={`cb-${activeSex}`}
            label="Red-Green Color Blindness"
            locus="OPN1LW/MW"
            badge="X-Link"
            value={parent.colorBlindness}
            options={xOpts('C', 'c', 'Color Deficient')}
            onChange={(colorBlindness) => update({ colorBlindness })}
          />

          <AlleleSelect
            id={`g6pd-${activeSex}`}
            label="G6PD Deficiency"
            locus="G6PD Chr X"
            badge="X-Link"
            value={parent.g6pd}
            options={xOpts('G', 'g', 'Deficient')}
            onChange={(g6pd) => update({ g6pd })}
          />

          <AlleleSelect
            id={`hem-${activeSex}`}
            label="Hemophilia A (Factor VIII)"
            locus="F8 Chr X"
            badge="X-Link"
            value={parent.hemophiliaA}
            options={xOpts('H', 'h', 'Affected')}
            onChange={(hemophiliaA) => update({ hemophiliaA })}
          />

          <AlleleSelect
            id={`marfan-${activeSex}`}
            label="Marfan Syndrome"
            locus="FBN1 Chr 15"
            badge="AD"
            value={parent.marfan}
            options={[
              { label: 'mm — Unaffected', value: ['m', 'm'] },
              { label: 'Mm — Affected (Heterozygous)', value: ['M', 'm'] },
              { label: 'MM — Severe Homozygous', value: ['M', 'M'] },
            ]}
            onChange={(marfan) => update({ marfan })}
          />

          <AlleleSelect
            id={`lactase-${activeSex}`}
            label="Lactose Persistence"
            locus="MCM6 / LCT"
            badge="AD"
            value={parent.lactase}
            options={[
              { label: 'LL — Lactose Tolerant', value: ['L', 'L'] },
              { label: 'Ll — Tolerant (Carrier)', value: ['L', 'l'] },
              { label: 'll — Adult Lactose Intolerant', value: ['l', 'l'] },
            ]}
            onChange={(lactase) => update({ lactase })}
          />
        </div>
      </>
    );
  };

  const renderAnimalControls = () => {
    const activeAnimal = isMale ? animalSire : animalDam;

    if (species === 'cat') {
      const cat = activeAnimal as CatParentProfile;
      const update = (patch: Partial<CatParentProfile>) => onChangeAnimalParent('cat', activeSex, { ...cat, ...patch });
      const orangeOpts: AlleleOption[] = isMale
        ? [
            { label: 'X^O Y — Orange / Cream Male', value: ['O', 'Y'] },
            { label: 'X^o Y — Non-Orange Male', value: ['o', 'Y'] },
          ]
        : [
            { label: 'X^O X^O — Orange / Cream Female', value: ['O', 'O'] },
            { label: 'X^O X^o — Tortoiseshell / Calico (Mosaic)', value: ['O', 'o'] },
            { label: 'X^o X^o — Non-Orange Female', value: ['o', 'o'] },
          ];

      return (
        <>
          <div className="preset-block">
            <span className="section-kicker">
              <Sparkles size={13} aria-hidden="true" /> Feline Breed & Morph Presets
            </span>
            <div className="preset-chips">
              {CAT_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('cat', activeSex, p.id)} title={p.subtitle}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <h3 className="group-heading">Coat Color & Pattern Loci</h3>
            <AlleleSelect id={`cat-o-${activeSex}`} label="Orange / Calico Locus" locus="ARHGAP36" badge="X-Link" value={cat.orange} options={orangeOpts} onChange={(orange) => update({ orange })} />
            <AlleleSelect
              id={`cat-b-${activeSex}`}
              label="Base Eumelanin"
              locus="TYRP1 (B)"
              value={cat.baseColor}
              options={[
                { label: 'BB — Black', value: ['B', 'B'] },
                { label: 'Bb — Black (Chocolate Carrier)', value: ['B', 'b'] },
                { label: 'bb — Chocolate', value: ['b', 'b'] },
                { label: 'b1/b1 — Cinnamon', value: ['b1', 'b1'] },
              ]}
              onChange={(baseColor) => update({ baseColor })}
            />
            <AlleleSelect
              id={`cat-d-${activeSex}`}
              label="Pigment Dilution"
              locus="MLPH (D)"
              value={cat.dilute}
              options={[
                { label: 'DD — Dense Color', value: ['D', 'D'] },
                { label: 'Dd — Dense (Dilute Carrier)', value: ['D', 'd'] },
                { label: 'dd — Dilute (Blue / Cream / Lilac)', value: ['d', 'd'] },
              ]}
              onChange={(dilute) => update({ dilute })}
            />
            <AlleleSelect
              id={`cat-a-${activeSex}`}
              label="Tabby / Solid Pattern"
              locus="ASIP (A)"
              value={cat.agouti}
              options={[
                { label: 'AA — Tabby (Homozygous)', value: ['A', 'A'] },
                { label: 'Aa — Tabby (Solid Carrier)', value: ['A', 'a'] },
                { label: 'aa — Solid / Self Coat', value: ['a', 'a'] },
              ]}
              onChange={(agouti) => update({ agouti })}
            />
            <AlleleSelect
              id={`cat-c-${activeSex}`}
              label="Colorpoint (Siamese)"
              locus="TYR (C)"
              value={cat.colorpoint}
              options={[
                { label: 'CC — Full Color', value: ['C', 'C'] },
                { label: 'C/cs — Full Color (Siamese Carrier)', value: ['C', 'cs'] },
                { label: 'cs/cs — Siamese Point (Blue Eyes)', value: ['cs', 'cs'] },
                { label: 'cb/cb — Burmese Sepia', value: ['cb', 'cb'] },
                { label: 'cb/cs — Tonkinese Mink', value: ['cb', 'cs'] },
              ]}
              onChange={(colorpoint) => update({ colorpoint })}
            />
            <AlleleSelect
              id={`cat-s-${activeSex}`}
              label="White Spotting"
              locus="KIT (S)"
              value={cat.whiteSpotting}
              options={[
                { label: 'SS — High White Bicolor', value: ['S', 'S'] },
                { label: 'Ss — Tuxedo / Calico Spotting', value: ['S', 's'] },
                { label: 'ss — No White Spotting', value: ['s', 's'] },
              ]}
              onChange={(whiteSpotting) => update({ whiteSpotting })}
            />
            <AlleleSelect
              id={`cat-l-${activeSex}`}
              label="Coat Length"
              locus="FGF5 (L)"
              value={cat.coatLength}
              options={[
                { label: 'LL — Shorthair', value: ['L', 'L'] },
                { label: 'Ll — Shorthair (Longhair Carrier)', value: ['L', 'l'] },
                { label: 'll — Longhair', value: ['l', 'l'] },
              ]}
              onChange={(coatLength) => update({ coatLength })}
            />
          </div>

          <div className="control-group">
            <h3 className="group-heading">Veterinary & Welfare Loci</h3>
            <AlleleSelect
              id={`cat-fd-${activeSex}`}
              label="Scottish Fold Cartilage"
              locus="TRPV4 (Fd)"
              badge="OCD"
              value={cat.scottishFold}
              options={[
                { label: 'fd/fd — Straight Ears (Healthy)', value: ['fd', 'fd'] },
                { label: 'Fd/fd — Folded Ears (Mild OCD)', value: ['Fd', 'fd'] },
                { label: 'Fd/Fd — Severe Homozygous OCD', value: ['Fd', 'Fd'] },
              ]}
              onChange={(scottishFold) => update({ scottishFold })}
            />
            <AlleleSelect
              id={`cat-w-${activeSex}`}
              label="Dominant White"
              locus="KIT (W)"
              badge="Deafness"
              value={cat.dominantWhite}
              options={[
                { label: 'ww — Normal Pigmentation', value: ['w', 'w'] },
                { label: 'Ww — Dominant White (Heterozygous)', value: ['W', 'w'] },
                { label: 'WW — Dominant White (Homozygous)', value: ['W', 'W'] },
              ]}
              onChange={(dominantWhite) => update({ dominantWhite })}
            />
            <AlleleSelect
              id={`cat-pkd-${activeSex}`}
              label="Polycystic Kidney Disease"
              locus="PKD1"
              badge="Lethal PP"
              value={cat.pkd1}
              options={[
                { label: 'pp — Clear', value: ['p', 'p'] },
                { label: 'Pp — Affected (Dominant)', value: ['P', 'p'] },
              ]}
              onChange={(pkd1) => update({ pkd1 })}
            />
            <AlleleSelect
              id={`cat-pd-${activeSex}`}
              label="Polydactyly (Extra Toes)"
              locus="SHH (Pd)"
              value={cat.polydactyly}
              options={[
                { label: 'pd/pd — Standard Paws', value: ['pd', 'pd'] },
                { label: 'Pd/pd — Polydactyl Mitten Paws', value: ['Pd', 'pd'] },
              ]}
              onChange={(polydactyly) => update({ polydactyly })}
            />
          </div>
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
              <Sparkles size={13} aria-hidden="true" /> Canine Breed & Coat Presets
            </span>
            <div className="preset-chips">
              {DOG_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('dog', activeSex, p.id)} title={p.subtitle}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <h3 className="group-heading">Coat Epistasis & Anatomy Loci</h3>
            <AlleleSelect
              id={`dog-e-${activeSex}`}
              label="Extension (MC1R)"
              locus="E Locus"
              value={dog.extension}
              options={[
                { label: 'EE — Normal Eumelanin', value: ['E', 'E'] },
                { label: 'Ee — Normal (Golden/Red Carrier)', value: ['E', 'e'] },
                { label: 'ee — Golden / Yellow Recessive Red', value: ['e', 'e'] },
              ]}
              onChange={(extension) => update({ extension })}
            />
            <AlleleSelect
              id={`dog-k-${activeSex}`}
              label="Dominant Black / Brindle"
              locus="CBD103 (K)"
              value={dog.kLocus}
              options={[
                { label: 'KB/KB — Dominant Solid', value: ['KB', 'KB'] },
                { label: 'KB/ky — Dominant Solid (Carrier)', value: ['KB', 'ky'] },
                { label: 'kbr/ky — Brindle Stripes', value: ['kbr', 'ky'] },
                { label: 'ky/ky — Permits Agouti / Tan Points', value: ['ky', 'ky'] },
              ]}
              onChange={(kLocus) => update({ kLocus })}
            />
            <AlleleSelect
              id={`dog-a-${activeSex}`}
              label="Agouti Pattern"
              locus="ASIP (A)"
              value={dog.agouti}
              options={[
                { label: 'Ay/Ay — Sable / Fawn', value: ['Ay', 'Ay'] },
                { label: 'Ay/at — Sable (Tan Point Carrier)', value: ['Ay', 'at'] },
                { label: 'at/at — Black & Tan Points', value: ['at', 'at'] },
                { label: 'at/a — Tan Points (Rec. Black Carrier)', value: ['at', 'a'] },
                { label: 'aa — Recessive Solid Black', value: ['a', 'a'] },
              ]}
              onChange={(agouti) => update({ agouti })}
            />
            <AlleleSelect
              id={`dog-b-${activeSex}`}
              label="Eumelanin Shade"
              locus="TYRP1 (B)"
              value={dog.brown}
              options={[
                { label: 'BB — Black Pigment', value: ['B', 'B'] },
                { label: 'Bb — Black (Chocolate Carrier)', value: ['B', 'b'] },
                { label: 'bb — Chocolate / Liver', value: ['b', 'b'] },
              ]}
              onChange={(brown) => update({ brown })}
            />
            <AlleleSelect
              id={`dog-d-${activeSex}`}
              label="Dilution (CDA Risk)"
              locus="MLPH (D)"
              value={dog.dilute}
              options={[
                { label: 'DD — Dense Coat', value: ['D', 'D'] },
                { label: 'Dd — Dense (Dilute Carrier)', value: ['D', 'd'] },
                { label: 'dd — Blue / Isabella Dilute', value: ['d', 'd'] },
              ]}
              onChange={(dilute) => update({ dilute })}
            />
            <AlleleSelect
              id={`dog-l-${activeSex}`}
              label="Coat Length"
              locus="FGF5 (L)"
              value={dog.coatLength}
              options={[
                { label: 'LL — Short Smooth', value: ['L', 'L'] },
                { label: 'Ll — Short (Long Carrier)', value: ['L', 'l'] },
                { label: 'll — Long Feathered Coat', value: ['l', 'l'] },
              ]}
              onChange={(coatLength) => update({ coatLength })}
            />
            <AlleleSelect
              id={`dog-er-${activeSex}`}
              label="Ear Carriage"
              locus="MSRB3"
              value={dog.earCarriage}
              options={[
                { label: 'Er/Er — Upright Prick Ears', value: ['Er', 'Er'] },
                { label: 'Er/er — Upright (Drop Carrier)', value: ['Er', 'er'] },
                { label: 'er/er — Floppy Drop Ears', value: ['er', 'er'] },
              ]}
              onChange={(earCarriage) => update({ earCarriage })}
            />
          </div>

          <div className="control-group">
            <h3 className="group-heading">Veterinary Health & Sensory Loci</h3>
            <AlleleSelect
              id={`dog-m-${activeSex}`}
              label="Merle / Double Merle"
              locus="PMEL (M)"
              badge="Critical MM"
              value={dog.merle}
              options={[
                { label: 'mm — Non-Merle (Safe)', value: ['m', 'm'] },
                { label: 'Mm — Single Merle (Marbled)', value: ['M', 'm'] },
                { label: 'MM — Double Merle (Deaf/Blind Risk)', value: ['M', 'M'] },
              ]}
              onChange={(merle) => update({ merle })}
            />
            <AlleleSelect
              id={`dog-mdr-${activeSex}`}
              label="MDR1 Drug Sensitivity"
              locus="ABCB1"
              badge="AR"
              value={dog.mdr1}
              options={[
                { label: 'NN — Clear (Normal Tolerance)', value: ['N', 'N'] },
                { label: 'Nm — Carrier (Reduced Tolerance)', value: ['N', 'm'] },
                { label: 'mm — Affected (Neurotoxicity Risk)', value: ['m', 'm'] },
              ]}
              onChange={(mdr1) => update({ mdr1 })}
            />
            <AlleleSelect
              id={`dog-dm-${activeSex}`}
              label="Degenerative Myelopathy"
              locus="SOD1"
              badge="AR"
              value={dog.dm}
              options={[
                { label: 'NN — Clear', value: ['N', 'N'] },
                { label: 'Nd — Carrier', value: ['N', 'd'] },
                { label: 'dd — At Risk', value: ['d', 'd'] },
              ]}
              onChange={(dm) => update({ dm })}
            />
          </div>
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
              <Sparkles size={13} aria-hidden="true" /> Rabbit Breed & Variety Presets
            </span>
            <div className="preset-chips">
              {RABBIT_PRESETS.map((p) => (
                <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('rabbit', activeSex, p.id)} title={p.subtitle}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <h3 className="group-heading">Coat Color & Morphology</h3>
            <AlleleSelect
              id={`rab-c-${activeSex}`}
              label="C-Series (Color / Albino)"
              locus="TYR (C)"
              value={rab.cLocus}
              options={[
                { label: 'CC — Full Color', value: ['C', 'C'] },
                { label: 'C/ch — Full (Himalayan Carrier)', value: ['C', 'ch'] },
                { label: 'C/c — Full (Albino Carrier)', value: ['C', 'c'] },
                { label: 'cchd/c — Chinchilla', value: ['cchd', 'c'] },
                { label: 'ch/c — Himalayan Pointed', value: ['ch', 'c'] },
                { label: 'cc — Ruby-Eyed White Albino', value: ['c', 'c'] },
              ]}
              onChange={(cLocus) => update({ cLocus })}
            />
            <AlleleSelect
              id={`rab-a-${activeSex}`}
              label="Agouti / Otter / Self"
              locus="ASIP (A)"
              value={rab.agouti}
              options={[
                { label: 'AA — Chestnut Agouti', value: ['A', 'A'] },
                { label: 'Aa — Agouti (Self Carrier)', value: ['A', 'a'] },
                { label: 'at/a — Otter / Tan Belly', value: ['at', 'a'] },
                { label: 'aa — Solid Self Coat', value: ['a', 'a'] },
              ]}
              onChange={(agouti) => update({ agouti })}
            />
            <AlleleSelect
              id={`rab-b-${activeSex}`}
              label="Black / Chocolate Base"
              locus="TYRP1 (B)"
              value={rab.brown}
              options={[
                { label: 'BB — Black', value: ['B', 'B'] },
                { label: 'Bb — Black (Chocolate Carrier)', value: ['B', 'b'] },
                { label: 'bb — Chocolate', value: ['b', 'b'] },
              ]}
              onChange={(brown) => update({ brown })}
            />
            <AlleleSelect
              id={`rab-d-${activeSex}`}
              label="Dilution"
              locus="MLPH (D)"
              value={rab.dilute}
              options={[
                { label: 'DD — Dense', value: ['D', 'D'] },
                { label: 'Dd — Dense (Dilute Carrier)', value: ['D', 'd'] },
                { label: 'dd — Blue / Lilac Dilute', value: ['d', 'd'] },
              ]}
              onChange={(dilute) => update({ dilute })}
            />
            <AlleleSelect
              id={`rab-ear-${activeSex}`}
              label="Ear Type"
              locus="Crown (Lp)"
              value={rab.earType}
              options={[
                { label: 'Lp/Lp — Upright Ears', value: ['Lp', 'Lp'] },
                { label: 'Lp/lp — Upright (Lop Carrier)', value: ['Lp', 'lp'] },
                { label: 'lp/lp — Hanging Lop Ears', value: ['lp', 'lp'] },
              ]}
              onChange={(earType) => update({ earType })}
            />
            <AlleleSelect
              id={`rab-rex-${activeSex}`}
              label="Velvet Rex Fur"
              locus="LIPH (R)"
              value={rab.rexFur}
              options={[
                { label: 'RR — Standard Coat', value: ['R', 'R'] },
                { label: 'Rr — Standard (Rex Carrier)', value: ['R', 'r'] },
                { label: 'rr — Plush Velvet Rex', value: ['r', 'r'] },
              ]}
              onChange={(rexFur) => update({ rexFur })}
            />
          </div>

          <div className="control-group">
            <h3 className="group-heading">Critical Lagomorph Health Loci</h3>
            <AlleleSelect
              id={`rab-dw-${activeSex}`}
              label="True Dwarfism (Peanut Risk)"
              locus="HMGA2 (Dw)"
              badge="Lethal DwDw"
              value={rab.dwarf}
              options={[
                { label: 'dw/dw — Standard / False Dwarf', value: ['dw', 'dw'] },
                { label: 'Dw/dw — Show True Dwarf', value: ['Dw', 'dw'] },
              ]}
              onChange={(dwarf) => update({ dwarf })}
            />
            <AlleleSelect
              id={`rab-en-${activeSex}`}
              label="English Spotting (Megacolon)"
              locus="KIT (En)"
              badge="EnEn Risk"
              value={rab.englishSpot}
              options={[
                { label: 'en/en — Solid (No Spotting)', value: ['en', 'en'] },
                { label: 'En/en — Healthy Broken Spotted', value: ['En', 'en'] },
                { label: 'En/En — Charlie (Megacolon)', value: ['En', 'En'] },
              ]}
              onChange={(englishSpot) => update({ englishSpot })}
            />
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
            <Sparkles size={13} aria-hidden="true" /> Equine Coat & Lineage Presets
          </span>
          <div className="preset-chips">
            {HORSE_PRESETS.map((p) => (
              <button key={p.id} type="button" className="preset-chip" onClick={() => onApplyAnimalPreset('horse', activeSex, p.id)} title={p.subtitle}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <h3 className="group-heading">Equine Base & Dilution Loci</h3>
          <AlleleSelect
            id={`horse-e-${activeSex}`}
            label="Extension (Black vs Chestnut)"
            locus="MC1R (E)"
            value={horse.extension}
            options={[
              { label: 'EE — Homozygous Black-Capable', value: ['E', 'E'] },
              { label: 'Ee — Black/Bay (Chestnut Carrier)', value: ['E', 'e'] },
              { label: 'ee — Chestnut / Sorrel Base', value: ['e', 'e'] },
            ]}
            onChange={(extension) => update({ extension })}
          />
          <AlleleSelect
            id={`horse-a-${activeSex}`}
            label="Agouti (Bay vs Black)"
            locus="ASIP (A)"
            value={horse.agouti}
            options={[
              { label: 'AA — Bay Points (Homozygous)', value: ['A', 'A'] },
              { label: 'Aa — Bay (Black Carrier)', value: ['A', 'a'] },
              { label: 'aa — Non-Agouti (True Black)', value: ['a', 'a'] },
            ]}
            onChange={(agouti) => update({ agouti })}
          />
          <AlleleSelect
            id={`horse-cr-${activeSex}`}
            label="Cream Dilution"
            locus="SLC45A2 (Cr)"
            badge="Inc. Dom"
            value={horse.cream}
            options={[
              { label: 'cr/cr — No Cream', value: ['cr', 'cr'] },
              { label: 'Cr/cr — Single Cream (Palomino / Buckskin)', value: ['Cr', 'cr'] },
              { label: 'Cr/Cr — Double Cream (Cremello / Perlino)', value: ['Cr', 'Cr'] },
            ]}
            onChange={(cream) => update({ cream })}
          />
          <AlleleSelect
            id={`horse-to-${activeSex}`}
            label="Tobiano Pinto"
            locus="KIT (To)"
            value={horse.tobiano}
            options={[
              { label: 'to/to — Non-Tobiano', value: ['to', 'to'] },
              { label: 'To/to — Tobiano Pinto (Heterozygous)', value: ['To', 'to'] },
              { label: 'To/To — Homozygous Tobiano', value: ['To', 'To'] },
            ]}
            onChange={(tobiano) => update({ tobiano })}
          />
        </div>

        <div className="control-group">
          <h3 className="group-heading">Equine Clinical & Lethal Loci</h3>
          <AlleleSelect
            id={`horse-o-${activeSex}`}
            label="Frame Overo (OLWS)"
            locus="EDNRB (O)"
            badge="Lethal OO"
            value={horse.frameOvero}
            options={[
              { label: 'nn — Non-Overo (Clear)', value: ['n', 'n'] },
              { label: 'On — Frame Overo Carrier', value: ['O', 'n'] },
            ]}
            onChange={(frameOvero) => update({ frameOvero })}
          />
          <AlleleSelect
            id={`horse-g-${activeSex}`}
            label="Dominant Gray (Melanoma)"
            locus="STX17 (G)"
            badge="AD"
            value={horse.gray}
            options={[
              { label: 'gg — Non-Gray (Permanent Color)', value: ['g', 'g'] },
              { label: 'Gg — Progressive Gray (Heterozygous)', value: ['G', 'g'] },
              { label: 'GG — Homozygous Gray', value: ['G', 'G'] },
            ]}
            onChange={(gray) => update({ gray })}
          />
          <AlleleSelect
            id={`horse-h-${activeSex}`}
            label="HYPP Channelopathy"
            locus="SCN4A (H)"
            badge="AD"
            value={horse.hypp}
            options={[
              { label: 'nn — Clear', value: ['n', 'n'] },
              { label: 'Hn — Affected (Heterozygous)', value: ['H', 'n'] },
              { label: 'HH — Severe Homozygous', value: ['H', 'H'] },
            ]}
            onChange={(hypp) => update({ hypp })}
          />
        </div>
      </>
    );
  };

  return (
    <aside className="side-panel left-panel" aria-label="Parent Genotype Configuration">
      <div className="panel-header">
        <div className="panel-title-row">
          <SlidersHorizontal size={16} aria-hidden="true" className="icon-teal" />
          <h2>Parent Genotypes</h2>
        </div>
        <div className="sex-tabs" role="tablist" aria-label="Select Parent to Configure">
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

      <div className="panel-scroll">{mode === 'human' ? renderHumanControls() : renderAnimalControls()}</div>
    </aside>
  );
}
