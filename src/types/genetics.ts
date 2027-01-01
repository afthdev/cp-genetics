export type SubjectMode = 'human' | 'animal';

export type AnimalSpeciesId = 'cat' | 'dog' | 'rabbit' | 'horse';

export type SpeciesId = 'human' | AnimalSpeciesId;

export type Sex = 'male' | 'female';

export type InheritancePattern =
  | 'autosomal-dominant'
  | 'autosomal-recessive'
  | 'x-linked-recessive'
  | 'x-linked-codominant'
  | 'codominant'
  | 'incomplete-dominant'
  | 'polygenic'
  | 'epistatic';

export type RiskLevel = 'none' | 'carrier' | 'mild' | 'moderate' | 'high' | 'critical';

export type MyopiaStatus = 'none' | 'mild' | 'high';

export type MultifactorialStatus = 'none' | 'affected';

export type AllelePair = [string, string];

export interface PunnettCell {
  paternalGamete: string;
  maternalGamete: string;
  genotype: string;
  phenotype: string;
  swatch?: string;
  sex?: Sex;
  risk?: RiskLevel;
}

export interface PunnettMatrix {
  id: string;
  title: string;
  geneSymbol: string;
  chromosome: string;
  pattern: InheritancePattern;
  paternalLabel: string;
  maternalLabel: string;
  paternalGametes: string[];
  maternalGametes: string[];
  cells: PunnettCell[][];
  summaryNote: string;
}

export interface TraitOutcome {
  label: string;
  probability: number; // 0..1
  swatch?: string;
  secondarySwatch?: string;
  genotypes: string[];
  description: string;
}

export interface TraitPrediction {
  id: string;
  category: 'physical' | 'blood' | 'anatomy';
  name: string;
  geneSymbol: string;
  chromosome: string;
  pattern: InheritancePattern;
  outcomes: TraitOutcome[];
  punnett: PunnettMatrix;
  bioNote: string;
}

export interface SexStratifiedRisk {
  affected: number;
  carrier: number;
  unaffected: number;
}

export interface ConditionPrediction {
  id: string;
  name: string;
  geneSymbol: string;
  chromosome: string;
  pattern: InheritancePattern;
  affectedProbability: number;
  carrierProbability: number;
  unaffectedProbability: number;
  lethalProbability?: number;
  maleRisk?: SexStratifiedRisk;
  femaleRisk?: SexStratifiedRisk;
  severity: RiskLevel;
  symptoms: string[];
  mechanism: string;
  clinicalGuidance: string;
  punnett: PunnettMatrix;
}

export interface ClinicalAlert {
  id: string;
  level: 'info' | 'warning' | 'critical';
  title: string;
  probability?: number;
  summary: string;
  recommendation: string;
}

export interface HeightPrediction {
  sonCm: number;
  sonRange: [number, number];
  daughterCm: number;
  daughterRange: [number, number];
  formulaNote: string;
}

export interface HumanAppearance {
  sex: Sex;
  skinHex: string;
  skinLevel: number; // 0..6
  eyeHex: string;
  eyeLabel: string;
  hairHex: string;
  hairLabel: string;
  hairTexture: 'straight' | 'wavy' | 'curly';
  freckles: boolean;
  dimples: boolean;
  cleftChin: boolean;
  heightCm: number;
  isAlbino: boolean;
  isMarfan: boolean;
  bloodLabel: string;
}

export type AnimalCoatPattern =
  | 'solid'
  | 'tabby'
  | 'tortie'
  | 'calico'
  | 'bicolor'
  | 'colorpoint'
  | 'merle'
  | 'double-merle'
  | 'tan-points'
  | 'brindle'
  | 'sable'
  | 'agouti'
  | 'otter'
  | 'himalayan'
  | 'broken'
  | 'charlie'
  | 'bay'
  | 'tobiano'
  | 'overo'
  | 'albino'
  | 'lethal-white';

export interface AnimalAppearance {
  species: AnimalSpeciesId;
  sex: Sex;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  pattern: AnimalCoatPattern;
  eyeHex: string;
  secondEyeHex?: string;
  coatLength: 'short' | 'long' | 'rex';
  earStyle: 'upright' | 'folded' | 'floppy' | 'lop';
  bodyScale: number;
  polydactyl?: boolean;
  label: string;
}

export interface OffspringTraitSummary {
  label: string;
  value: string;
  genotype: string;
  swatch?: string;
}

export interface OffspringHealthFinding {
  name: string;
  status: 'Affected' | 'Carrier' | 'Unaffected' | 'Severe / Lethal';
  risk: RiskLevel;
  genotype: string;
  symptoms: string[];
}

export interface SimulatedOffspring {
  id: string;
  name: string;
  sex: Sex;
  karyotype: string;
  physicalSummary: OffspringTraitSummary[];
  healthFindings: OffspringHealthFinding[];
  predictedHeightCm?: number;
  bloodType?: string;
  coatSummary?: string;
  humanAppearance?: HumanAppearance;
  animalAppearance?: AnimalAppearance;
}

export interface CrossSimulationResult {
  mode: SubjectMode;
  speciesId: SpeciesId;
  speciesTitle: string;
  scientificName: string;
  chromosomeInfo: string;
  gestationPeriod: string;
  typicalOffspringCount: string;
  traits: TraitPrediction[];
  conditions: ConditionPrediction[];
  alerts: ClinicalAlert[];
  heightPrediction?: HeightPrediction;
  mostLikelyOffspring: SimulatedOffspring;
  allPunnetts: PunnettMatrix[];
}

export interface HumanParentProfile {
  name: string;
  sex: Sex;
  heightCm: number;
  // Physical loci
  herc2: AllelePair; // H (brown switch on) / h (blue switch off)
  oca2: AllelePair; // G (green/melanin modifier) / g (blue)
  hairEumelanin: AllelePair; // B (dark eumelanin) / b (light blonde)
  mc1r: AllelePair; // R (normal) / r (red pheomelanin)
  hairCurl: AllelePair; // C (curly) / c (straight) — incomplete dom -> Cc wavy
  skinMelanin: number; // 0..6 active melanin alleles across 3 additive loci (SLC24A5, SLC45A2, TYR)
  dimples: AllelePair; // D / d
  freckles: AllelePair; // F / f
  cleftChin: AllelePair; // K / k
  earlobes: AllelePair; // E (free) / e (attached)
  ptcTaster: AllelePair; // T / t
  // Blood & Immunology
  abo: AllelePair; // IA, IB, i
  rh: AllelePair; // D (+), d (-)
  // Clinical & Health loci (Mendelian + Polygenic/Multifactorial)
  myopia: MyopiaStatus; // Polygenic PAX6 / GJD2 (Nearsightedness / Rabun Jauh)
  asthma: MultifactorialStatus; // Multifactorial ORMDL3 / IL4R
  type2Diabetes: MultifactorialStatus; // Multifactorial TCF7L2 / PPARG
  migraine: MultifactorialStatus; // Multifactorial TRPM8 / LRP1
  fhCholesterol: AllelePair; // LDLR (L mutant AD / l normal)
  hearingLoss: AllelePair; // GJB2 Connexin 26 (G normal / g mutant AR)
  brcaRisk: AllelePair; // BRCA1/2 (B pathogenic variant AD / b normal)
  baldness: AllelePair; // X-linked AR susceptibility: Male [A|a, Y], Female [A|a, A|a]
  sickleCell: AllelePair; // A (normal) / S (HbS)
  cysticFibrosis: AllelePair; // N (normal) / f (CFTR mutation)
  thalassemia: AllelePair; // T (normal) / t (beta-thal)
  albinism: AllelePair; // A (pigment) / a (OCA1 TYR)
  colorBlindness: AllelePair; // X-linked: Male [C|c, Y], Female [C|c, C|c]
  g6pd: AllelePair; // X-linked: Male [G|g, Y], Female [G|g, G|g]
  hemophiliaA: AllelePair; // X-linked: Male [H|h, Y], Female [H|h, H|h]
  marfan: AllelePair; // M (FBN1 mutation - AD) / m (normal)
  lactase: AllelePair; // L (persistent) / l (non-persistent)
}

export interface CatParentProfile {
  name: string;
  sex: Sex;
  orange: AllelePair; // X-linked: Male [O|o, Y], Female [O|o, O|o]
  baseColor: AllelePair; // B (black), b (chocolate), b1 (cinnamon)
  dilute: AllelePair; // D (dense), d (dilute)
  agouti: AllelePair; // A (tabby), a (solid)
  colorpoint: AllelePair; // C (full), cb (burmese), cs (siamese)
  whiteSpotting: AllelePair; // S (white spots), s (no white)
  dominantWhite: AllelePair; // W (epistatic white + deafness risk), w (normal)
  coatLength: AllelePair; // L (short), l (long)
  scottishFold: AllelePair; // Fd (folded ears / OCD), fd (straight)
  pkd1: AllelePair; // P (PKD1 - AD, PP lethal), p (clear)
  polydactyly: AllelePair; // Pd (extra toes), pd (normal)
}

export interface DogParentProfile {
  name: string;
  sex: Sex;
  extension: AllelePair; // E (normal eumelanin), e (recessive red/golden)
  kLocus: AllelePair; // KB (dominant black), kbr (brindle), ky (wild-type permits A)
  agouti: AllelePair; // Ay (sable/fawn), at (tan points), a (recessive black)
  brown: AllelePair; // B (black), b (chocolate/liver)
  dilute: AllelePair; // D (dense), d (dilute blue/isabella + CDA risk)
  merle: AllelePair; // M (merle - MM double merle critical!), m (non-merle)
  coatLength: AllelePair; // L (short), l (long)
  earCarriage: AllelePair; // Er (upright), er (floppy)
  mdr1: AllelePair; // N (normal), m (ABCB1 mutant - AR)
  dm: AllelePair; // N (normal), d (SOD1 mutant - AR)
}

export interface RabbitParentProfile {
  name: string;
  sex: Sex;
  agouti: AllelePair; // A (agouti), at (otter/tan), a (self solid)
  brown: AllelePair; // B (black), b (chocolate)
  cLocus: AllelePair; // C (full), cchd (chinchilla), ch (himalayan), c (albino)
  dilute: AllelePair; // D (dense), d (dilute blue/lilac)
  dwarf: AllelePair; // Dw (true dwarf - DwDw lethal peanut!), dw (standard)
  englishSpot: AllelePair; // En (broken spot - EnEn Charlie megacolon!), en (solid)
  rexFur: AllelePair; // R (standard), r (plush rex)
  earType: AllelePair; // Lp (upright), lp (lop)
}

export interface HorseParentProfile {
  name: string;
  sex: Sex;
  extension: AllelePair; // E (black base), e (chestnut)
  agouti: AllelePair; // A (bay), a (black)
  cream: AllelePair; // Cr (cream dilution), cr (none)
  gray: AllelePair; // G (gray + melanoma risk), g (non-gray)
  tobiano: AllelePair; // To (tobiano pinto), to (solid)
  frameOvero: AllelePair; // O (frame overo - OO lethal OLWS!), n (non-frame)
  hypp: AllelePair; // H (HYPP affected - AD), n (clear)
}

export type AnimalParentProfileMap = {
  cat: CatParentProfile;
  dog: DogParentProfile;
  rabbit: RabbitParentProfile;
  horse: HorseParentProfile;
};
