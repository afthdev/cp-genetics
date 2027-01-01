import type {
  AllelePair,
  AnimalAppearance,
  AnimalCoatPattern,
  AnimalParentProfileMap,
  AnimalSpeciesId,
  CatParentProfile,
  ClinicalAlert,
  ConditionPrediction,
  CrossSimulationResult,
  DogParentProfile,
  HorseParentProfile,
  OffspringHealthFinding,
  OffspringTraitSummary,
  PunnettCell,
  RabbitParentProfile,
  RiskLevel,
  Sex,
  SimulatedOffspring,
  TraitOutcome,
  TraitPrediction,
} from '../types/genetics';
import {
  buildPunnettMatrix,
  canonicalPair,
  createSeededRng,
  crossAutosomal,
  crossTwoLocus,
  crossXLinked,
  formatPercent,
  sampleAutosomalPair,
  sampleXLinkedPair,
} from './mendelian';

export interface AnimalSpeciesMeta {
  id: AnimalSpeciesId;
  title: string;
  scientificName: string;
  chromosomeInfo: string;
  gestationPeriod: string;
  typicalOffspringCount: string;
  offspringTerm: string;
  defaultLitterSize: number;
  maleTitle: string;
  femaleTitle: string;
}

export const ANIMAL_SPECIES_META: Record<AnimalSpeciesId, AnimalSpeciesMeta> = {
  cat: {
    id: 'cat',
    title: 'Domestic Cat',
    scientificName: 'Felis catus',
    chromosomeInfo: '38 Chromosomes (18 Autosome Pairs + XX / XY)',
    gestationPeriod: '63–65 days (~9 weeks)',
    typicalOffspringCount: '3–5 kittens per litter',
    offspringTerm: 'Kitten',
    defaultLitterSize: 4,
    maleTitle: 'Sire / Tom (♂ XY)',
    femaleTitle: 'Dam / Queen (♀ XX)',
  },
  dog: {
    id: 'dog',
    title: 'Domestic Dog',
    scientificName: 'Canis lupus familiaris',
    chromosomeInfo: '78 Chromosomes (38 Autosome Pairs + XX / XY)',
    gestationPeriod: '61–65 days (~9 weeks)',
    typicalOffspringCount: '4–8 puppies per litter',
    offspringTerm: 'Puppy',
    defaultLitterSize: 4,
    maleTitle: 'Sire (♂ XY)',
    femaleTitle: 'Dam (♀ XX)',
  },
  rabbit: {
    id: 'rabbit',
    title: 'Domestic Rabbit',
    scientificName: 'Oryctolagus cuniculus',
    chromosomeInfo: '44 Chromosomes (21 Autosome Pairs + XX / XY)',
    gestationPeriod: '30–32 days (~4.5 weeks)',
    typicalOffspringCount: '4–8 kits per litter',
    offspringTerm: 'Kit',
    defaultLitterSize: 4,
    maleTitle: 'Buck (♂ XY)',
    femaleTitle: 'Doe (♀ XX)',
  },
  horse: {
    id: 'horse',
    title: 'Domestic Horse',
    scientificName: 'Equus caballus',
    chromosomeInfo: '64 Chromosomes (31 Autosome Pairs + XX / XY)',
    gestationPeriod: '~340 days (~11 months)',
    typicalOffspringCount: '1 foal (twins rare & high-risk)',
    offspringTerm: 'Foal',
    defaultLitterSize: 3,
    maleTitle: 'Stallion (♂ XY)',
    femaleTitle: 'Mare (♀ XX)',
  },
};

export interface AnimalPreset<T> {
  id: string;
  label: string;
  subtitle: string;
  profile: Omit<T, 'sex' | 'name'>;
}

// =============================================================================
// PRESETS PER SPECIES
// =============================================================================

export const CAT_PRESETS: AnimalPreset<CatParentProfile>[] = [
  {
    id: 'ginger-tabby',
    label: 'Ginger Mackerel Tabby',
    subtitle: 'X-linked Orange (O) · Classic warm stripes',
    profile: {
      orange: ['O', 'O'],
      baseColor: ['B', 'b'],
      dilute: ['D', 'd'],
      agouti: ['A', 'a'],
      colorpoint: ['C', 'cs'],
      whiteSpotting: ['S', 's'],
      dominantWhite: ['w', 'w'],
      coatLength: ['L', 'l'],
      scottishFold: ['fd', 'fd'],
      pkd1: ['p', 'p'],
      polydactyly: ['pd', 'pd'],
    },
  },
  {
    id: 'calico-queen',
    label: 'Calico Mosaic (Oo · Ss)',
    subtitle: 'X-inactivation Orange + Black + White spots',
    profile: {
      orange: ['O', 'o'],
      baseColor: ['B', 'B'],
      dilute: ['D', 'd'],
      agouti: ['a', 'a'],
      colorpoint: ['C', 'C'],
      whiteSpotting: ['S', 's'],
      dominantWhite: ['w', 'w'],
      coatLength: ['L', 'l'],
      scottishFold: ['fd', 'fd'],
      pkd1: ['p', 'p'],
      polydactyly: ['pd', 'pd'],
    },
  },
  {
    id: 'siamese-point',
    label: 'Seal Siamese Colorpoint',
    subtitle: 'Temperature-sensitive cs/cs · Sapphire blue eyes',
    profile: {
      orange: ['o', 'o'],
      baseColor: ['B', 'b'],
      dilute: ['D', 'd'],
      agouti: ['a', 'a'],
      colorpoint: ['cs', 'cs'],
      whiteSpotting: ['s', 's'],
      dominantWhite: ['w', 'w'],
      coatLength: ['L', 'L'],
      scottishFold: ['fd', 'fd'],
      pkd1: ['p', 'p'],
      polydactyly: ['pd', 'pd'],
    },
  },
  {
    id: 'scottish-fold-blue',
    label: 'Blue Scottish Fold',
    subtitle: 'Dilute (dd) · Folded ears (Fd/fd) · OCD alert',
    profile: {
      orange: ['o', 'o'],
      baseColor: ['B', 'B'],
      dilute: ['d', 'd'],
      agouti: ['a', 'a'],
      colorpoint: ['C', 'C'],
      whiteSpotting: ['s', 's'],
      dominantWhite: ['w', 'w'],
      coatLength: ['l', 'l'],
      scottishFold: ['Fd', 'fd'],
      pkd1: ['P', 'p'],
      polydactyly: ['pd', 'pd'],
    },
  },
  {
    id: 'dominant-white',
    label: 'Pure White Odd-Eyed (W)',
    subtitle: 'Epistatic Dominant White · Deafness screening',
    profile: {
      orange: ['o', 'o'],
      baseColor: ['B', 'B'],
      dilute: ['D', 'D'],
      agouti: ['A', 'a'],
      colorpoint: ['C', 'C'],
      whiteSpotting: ['s', 's'],
      dominantWhite: ['W', 'w'],
      coatLength: ['l', 'l'],
      scottishFold: ['fd', 'fd'],
      pkd1: ['p', 'p'],
      polydactyly: ['Pd', 'pd'],
    },
  },
];

export const DOG_PRESETS: AnimalPreset<DogParentProfile>[] = [
  {
    id: 'blue-merle-aussie',
    label: 'Blue Merle Shepherd',
    subtitle: 'Merle (Mm) · Tan points · MDR1 carrier',
    profile: {
      extension: ['E', 'E'],
      kLocus: ['ky', 'ky'],
      agouti: ['at', 'at'],
      brown: ['B', 'b'],
      dilute: ['D', 'd'],
      merle: ['M', 'm'],
      coatLength: ['l', 'l'],
      earCarriage: ['er', 'er'],
      mdr1: ['N', 'm'],
      dm: ['N', 'N'],
    },
  },
  {
    id: 'red-merle-border',
    label: 'Red Merle Collie',
    subtitle: 'Chocolate (bb) + Merle (Mm) · Heterochromia',
    profile: {
      extension: ['E', 'e'],
      kLocus: ['ky', 'ky'],
      agouti: ['at', 'a'],
      brown: ['b', 'b'],
      dilute: ['D', 'D'],
      merle: ['M', 'm'],
      coatLength: ['l', 'l'],
      earCarriage: ['Er', 'er'],
      mdr1: ['N', 'm'],
      dm: ['N', 'd'],
    },
  },
  {
    id: 'golden-retriever',
    label: 'Golden Recessive Red',
    subtitle: 'MC1R (ee) masks black · Long feathered coat',
    profile: {
      extension: ['e', 'e'],
      kLocus: ['KB', 'ky'],
      agouti: ['Ay', 'at'],
      brown: ['B', 'b'],
      dilute: ['D', 'D'],
      merle: ['m', 'm'],
      coatLength: ['l', 'l'],
      earCarriage: ['er', 'er'],
      mdr1: ['N', 'N'],
      dm: ['N', 'N'],
    },
  },
  {
    id: 'black-tan-doberman',
    label: 'Black & Tan Guardian',
    subtitle: 'ky/ky + at/at tan points · Upright ears',
    profile: {
      extension: ['E', 'E'],
      kLocus: ['ky', 'ky'],
      agouti: ['at', 'at'],
      brown: ['B', 'b'],
      dilute: ['D', 'd'],
      merle: ['m', 'm'],
      coatLength: ['L', 'L'],
      earCarriage: ['Er', 'Er'],
      mdr1: ['N', 'N'],
      dm: ['N', 'd'],
    },
  },
  {
    id: 'blue-brindle',
    label: 'Blue Dilute Brindle',
    subtitle: 'kbr brindle + dd dilute (CDA screening)',
    profile: {
      extension: ['E', 'e'],
      kLocus: ['kbr', 'ky'],
      agouti: ['Ay', 'at'],
      brown: ['B', 'B'],
      dilute: ['d', 'd'],
      merle: ['m', 'm'],
      coatLength: ['L', 'l'],
      earCarriage: ['Er', 'er'],
      mdr1: ['N', 'N'],
      dm: ['N', 'N'],
    },
  },
];

export const RABBIT_PRESETS: AnimalPreset<RabbitParentProfile>[] = [
  {
    id: 'netherland-dwarf',
    label: 'Chestnut True Dwarf',
    subtitle: 'Agouti · True Dwarf (Dw/dw) · Compact ears',
    profile: {
      agouti: ['A', 'a'],
      brown: ['B', 'b'],
      cLocus: ['C', 'ch'],
      dilute: ['D', 'd'],
      dwarf: ['Dw', 'dw'],
      englishSpot: ['en', 'en'],
      rexFur: ['R', 'r'],
      earType: ['Lp', 'lp'],
    },
  },
  {
    id: 'broken-holland-lop',
    label: 'Broken Spotted Lop',
    subtitle: 'English Spot (En/en) · True Dwarf · Lop ears',
    profile: {
      agouti: ['at', 'a'],
      brown: ['B', 'b'],
      cLocus: ['C', 'C'],
      dilute: ['D', 'd'],
      dwarf: ['Dw', 'dw'],
      englishSpot: ['En', 'en'],
      rexFur: ['R', 'R'],
      earType: ['lp', 'lp'],
    },
  },
  {
    id: 'himalayan-rex',
    label: 'Himalayan Velvet Rex',
    subtitle: 'Pointed ch/c · Plush Rex fur (rr) · Ruby eyes',
    profile: {
      agouti: ['a', 'a'],
      brown: ['B', 'b'],
      cLocus: ['ch', 'c'],
      dilute: ['D', 'D'],
      dwarf: ['dw', 'dw'],
      englishSpot: ['en', 'en'],
      rexFur: ['r', 'r'],
      earType: ['Lp', 'Lp'],
    },
  },
  {
    id: 'blue-otter-standard',
    label: 'Blue Otter Standard',
    subtitle: 'Dilute (dd) · Tan-belly Otter (at) · Healthy',
    profile: {
      agouti: ['at', 'a'],
      brown: ['B', 'B'],
      cLocus: ['C', 'cchd'],
      dilute: ['d', 'd'],
      dwarf: ['dw', 'dw'],
      englishSpot: ['En', 'en'],
      rexFur: ['R', 'r'],
      earType: ['Lp', 'lp'],
    },
  },
];

export const HORSE_PRESETS: AnimalPreset<HorseParentProfile>[] = [
  {
    id: 'buckskin-overo',
    label: 'Buckskin Frame Overo',
    subtitle: 'Bay + Single Cream (Cr) · Frame Overo (On)',
    profile: {
      extension: ['E', 'e'],
      agouti: ['A', 'a'],
      cream: ['Cr', 'cr'],
      gray: ['g', 'g'],
      tobiano: ['to', 'to'],
      frameOvero: ['O', 'n'],
      hypp: ['n', 'n'],
    },
  },
  {
    id: 'palomino-overo',
    label: 'Palomino Frame Overo',
    subtitle: 'Chestnut (ee) + Cream (Cr) · Frame Overo (On)',
    profile: {
      extension: ['e', 'e'],
      agouti: ['A', 'a'],
      cream: ['Cr', 'cr'],
      gray: ['g', 'g'],
      tobiano: ['To', 'to'],
      frameOvero: ['O', 'n'],
      hypp: ['n', 'n'],
    },
  },
  {
    id: 'bay-tobiano',
    label: 'Bay Tobiano Pinto',
    subtitle: 'Classic Bay (E/e A/a) · Bold Tobiano white patches',
    profile: {
      extension: ['E', 'e'],
      agouti: ['A', 'a'],
      cream: ['cr', 'cr'],
      gray: ['g', 'g'],
      tobiano: ['To', 'to'],
      frameOvero: ['n', 'n'],
      hypp: ['H', 'n'],
    },
  },
  {
    id: 'dapple-gray',
    label: 'Silver Dapple Gray',
    subtitle: 'Dominant Gray (Gg) · Progressive graying & melanoma note',
    profile: {
      extension: ['E', 'E'],
      agouti: ['a', 'a'],
      cream: ['cr', 'cr'],
      gray: ['G', 'g'],
      tobiano: ['to', 'to'],
      frameOvero: ['n', 'n'],
      hypp: ['n', 'n'],
    },
  },
  {
    id: 'cremello',
    label: 'Double-Cream Cremello',
    subtitle: 'Homozygous Cr/Cr · Ivory coat & blue eyes',
    profile: {
      extension: ['e', 'e'],
      agouti: ['A', 'A'],
      cream: ['Cr', 'Cr'],
      gray: ['g', 'g'],
      tobiano: ['to', 'to'],
      frameOvero: ['n', 'n'],
      hypp: ['n', 'n'],
    },
  },
];

export function createAnimalFromPreset<S extends AnimalSpeciesId>(
  species: S,
  presetId: string,
  sex: Sex
): AnimalParentProfileMap[S] {
  const meta = ANIMAL_SPECIES_META[species];
  const defaultName = sex === 'male' ? meta.maleTitle.split(' ')[0]! : meta.femaleTitle.split(' ')[0]!;
  if (species === 'cat') {
    const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0]!;
    const raw = preset.profile;
    const orange: AllelePair = sex === 'male' ? [raw.orange[0], 'Y'] : [raw.orange[0], raw.orange[1] === 'Y' ? raw.orange[0] : raw.orange[1]];
    return { ...raw, orange, sex, name: `${defaultName} (${preset.label})` } as AnimalParentProfileMap[S];
  }
  if (species === 'dog') {
    const preset = DOG_PRESETS.find((p) => p.id === presetId) ?? DOG_PRESETS[0]!;
    return { ...preset.profile, sex, name: `${defaultName} (${preset.label})` } as AnimalParentProfileMap[S];
  }
  if (species === 'rabbit') {
    const preset = RABBIT_PRESETS.find((p) => p.id === presetId) ?? RABBIT_PRESETS[0]!;
    return { ...preset.profile, sex, name: `${defaultName} (${preset.label})` } as AnimalParentProfileMap[S];
  }
  const preset = HORSE_PRESETS.find((p) => p.id === presetId) ?? HORSE_PRESETS[0]!;
  return { ...preset.profile, sex, name: `${defaultName} (${preset.label})` } as AnimalParentProfileMap[S];
}

// =============================================================================
// APPEARANCE RESOLVERS (BIOLOGICALLY EPISTATIC)
// =============================================================================

export function resolveCatAppearance(cat: CatParentProfile): AnimalAppearance {
  const isWhite = cat.dominantWhite.includes('W');
  const isMale = cat.sex === 'male';
  const hasO = isMale ? cat.orange[0] === 'O' : cat.orange.includes('O');
  const hasNonO = isMale ? cat.orange[0] === 'o' : cat.orange.includes('o');
  const isTortieBase = !isMale && hasO && hasNonO;
  const isDilute = cat.dilute[0] === 'd' && cat.dilute[1] === 'd';
  const isTabby = cat.agouti.includes('A') || (hasO && !hasNonO); // Orange epistatically shows tabby stripes
  const hasWhiteSpot = cat.whiteSpotting.includes('S');
  const isSiamese = cat.colorpoint[0] === 'cs' && cat.colorpoint[1] === 'cs';
  const isBurmese = cat.colorpoint[0] === 'cb' && cat.colorpoint[1] === 'cb';
  const isMink = !isSiamese && !isBurmese && cat.colorpoint.includes('cb') && cat.colorpoint.includes('cs');
  const isFolded = cat.scottishFold.includes('Fd');
  const isLong = cat.coatLength[0] === 'l' && cat.coatLength[1] === 'l';
  const isPolydactyl = cat.polydactyly.includes('Pd');

  // Base eumelanin hex
  let eumHex = '#232429'; // Black
  let eumName = 'Black';
  if (cat.baseColor.includes('B')) {
    eumHex = isDilute ? '#6D7A8A' : '#232429';
    eumName = isDilute ? 'Blue (Gray)' : 'Black';
  } else if (cat.baseColor.includes('b')) {
    eumHex = isDilute ? '#A89BA8' : '#5E3B28';
    eumName = isDilute ? 'Lilac' : 'Chocolate';
  } else {
    eumHex = isDilute ? '#BFA792' : '#8D5233';
    eumName = isDilute ? 'Fawn' : 'Cinnamon';
  }

  const orangeHex = isDilute ? '#E8C594' : '#D97B30';
  const orangeName = isDilute ? 'Cream' : 'Orange';

  let primaryHex = eumHex;
  let secondaryHex = '#F6F4EF';
  let accentHex = orangeHex;
  let pattern: AnimalCoatPattern = 'solid';
  let eyeHex = '#D99B29';
  let secondEyeHex: string | undefined;
  let label = '';

  if (isWhite) {
    primaryHex = '#F7F7F5';
    secondaryHex = '#EAEAE6';
    accentHex = '#F7F7F5';
    pattern = 'solid';
    eyeHex = '#3E8EDE';
    secondEyeHex = '#D99B29'; // Iconic odd-eyed dominant white
    label = 'Dominant White (W)';
  } else if (isSiamese || isMink) {
    primaryHex = isMink ? '#CFC1AE' : '#EFE7D8';
    secondaryHex = hasO && !hasNonO ? orangeHex : eumHex;
    accentHex = secondaryHex;
    pattern = 'colorpoint';
    eyeHex = isMink ? '#38A3A5' : '#3282D8';
    const baseLabel = hasO && !hasNonO ? `${orangeName} Flame` : isTortieBase ? 'Tortie' : eumName;
    label = `${baseLabel} ${isSiamese ? 'Siamese Point' : 'Mink Point'}`;
  } else if (isTortieBase) {
    primaryHex = eumHex;
    secondaryHex = '#F7F5F0';
    accentHex = orangeHex;
    pattern = hasWhiteSpot ? 'calico' : 'tortie';
    eyeHex = '#4E9A5A';
    label = `${isDilute ? 'Dilute ' : ''}${hasWhiteSpot ? 'Calico' : 'Tortoiseshell'}${isTabby ? ' (Torbie)' : ''}`;
  } else if (hasO) {
    primaryHex = orangeHex;
    secondaryHex = hasWhiteSpot ? '#F7F5F0' : isDilute ? '#CFA46D' : '#9E4B14';
    accentHex = isDilute ? '#CFA46D' : '#9E4B14';
    pattern = hasWhiteSpot ? 'bicolor' : 'tabby';
    eyeHex = '#D99528';
    label = `${orangeName} ${hasWhiteSpot ? 'Bicolor ' : ''}Tabby`;
  } else {
    primaryHex = isBurmese ? '#5D4A3D' : eumHex;
    secondaryHex = hasWhiteSpot ? '#F7F5F0' : isDilute ? '#4B5563' : '#121316';
    accentHex = isDilute ? '#9CA3AF' : '#3F3A36';
    pattern = hasWhiteSpot ? 'bicolor' : isTabby ? 'tabby' : 'solid';
    eyeHex = isDilute ? '#D69A32' : '#58A65C';
    label = `${eumName} ${isTabby ? 'Tabby' : 'Solid'}${hasWhiteSpot ? ' & White' : ''}`;
  }

  return {
    species: 'cat',
    sex: cat.sex,
    primaryHex,
    secondaryHex,
    accentHex,
    pattern,
    eyeHex,
    secondEyeHex,
    coatLength: isLong ? 'long' : 'short',
    earStyle: isFolded ? 'folded' : 'upright',
    bodyScale: 1,
    polydactyl: isPolydactyl,
    label: `${label}${isFolded ? ' · Folded Ears' : ''}${isLong ? ' · Longhair' : ''}`,
  };
}

export function resolveDogAppearance(dog: DogParentProfile): AnimalAppearance {
  const isRecRed = dog.extension[0] === 'e' && dog.extension[1] === 'e';
  const isKB = dog.kLocus.includes('KB');
  const isBrindle = !isKB && dog.kLocus.includes('kbr');
  const isBrown = dog.brown[0] === 'b' && dog.brown[1] === 'b';
  const isDilute = dog.dilute[0] === 'd' && dog.dilute[1] === 'd';
  const merleCount = (dog.merle[0] === 'M' ? 1 : 0) + (dog.merle[1] === 'M' ? 1 : 0);
  const isLong = dog.coatLength[0] === 'l' && dog.coatLength[1] === 'l';
  const isFloppy = dog.earCarriage[0] === 'er' && dog.earCarriage[1] === 'er';

  let eumHex = '#232428';
  let eumName = 'Black';
  if (isBrown && isDilute) {
    eumHex = '#A5938A';
    eumName = 'Isabella (Lilac)';
  } else if (isBrown) {
    eumHex = '#663B24';
    eumName = 'Chocolate / Red';
  } else if (isDilute) {
    eumHex = '#6D7A8C';
    eumName = 'Blue (Dilute)';
  }

  const tanHex = isDilute ? '#DFC197' : '#CC8B45';
  let primaryHex = eumHex;
  let secondaryHex = tanHex;
  let accentHex = '#F6F4EF';
  let pattern: AnimalCoatPattern = 'solid';
  let eyeHex = isBrown ? '#B07B32' : '#5E3A20';
  let secondEyeHex: string | undefined;
  let label = '';

  if (merleCount === 2 && !isRecRed) {
    primaryHex = '#F4F3F0';
    secondaryHex = eumHex;
    accentHex = '#C8CFD8';
    pattern = 'double-merle';
    eyeHex = '#72B7EE';
    secondEyeHex = '#9BD0F8';
    label = `Double Merle (${eumName} base) — High White`;
  } else if (isRecRed) {
    primaryHex = isDilute ? '#EEDBB7' : '#D9A152';
    secondaryHex = '#F6E8C8';
    accentHex = '#BA7D32';
    pattern = 'solid';
    label = isDilute ? 'Cream Recessive Red (ee)' : 'Golden / Yellow (ee)';
    if (merleCount > 0) label += ' · Cryptic Merle Carrier';
  } else if (merleCount === 1) {
    primaryHex = isBrown ? '#C4A693' : '#9AA4B2';
    secondaryHex = eumHex;
    accentHex = tanHex;
    pattern = 'merle';
    eyeHex = '#3E8EDE';
    secondEyeHex = isBrown ? '#B07B32' : '#5A3A20';
    label = `${isBrown ? 'Red' : 'Blue'} Merle${dog.agouti.includes('at') && !isKB ? ' & Tan' : ''}`;
  } else if (isKB) {
    primaryHex = eumHex;
    secondaryHex = eumHex;
    accentHex = '#3A3A40';
    pattern = 'solid';
    label = `Solid ${eumName}`;
  } else if (isBrindle) {
    primaryHex = tanHex;
    secondaryHex = eumHex;
    accentHex = eumHex;
    pattern = 'brindle';
    label = `${eumName} Brindle`;
  } else if (dog.agouti.includes('Ay')) {
    primaryHex = isDilute ? '#D5B282' : '#C98540';
    secondaryHex = eumHex;
    accentHex = '#F1DFC2';
    pattern = 'sable';
    label = `${eumName}-Tipped Sable / Fawn`;
  } else if (dog.agouti.includes('at')) {
    primaryHex = eumHex;
    secondaryHex = tanHex;
    accentHex = '#F4EFE6';
    pattern = 'tan-points';
    label = `${eumName} & Tan Points`;
  } else {
    primaryHex = eumHex;
    secondaryHex = eumHex;
    accentHex = '#36363C';
    pattern = 'solid';
    label = `Recessive Solid ${eumName}`;
  }

  return {
    species: 'dog',
    sex: dog.sex,
    primaryHex,
    secondaryHex,
    accentHex,
    pattern,
    eyeHex,
    secondEyeHex,
    coatLength: isLong ? 'long' : 'short',
    earStyle: isFloppy ? 'floppy' : 'upright',
    bodyScale: 1,
    label,
  };
}

export function resolveRabbitAppearance(rabbit: RabbitParentProfile): AnimalAppearance {
  const isAlbino = rabbit.cLocus[0] === 'c' && rabbit.cLocus[1] === 'c';
  const isHimi = !isAlbino && !rabbit.cLocus.includes('C') && !rabbit.cLocus.includes('cchd') && rabbit.cLocus.includes('ch');
  const isChin = !isAlbino && !rabbit.cLocus.includes('C') && rabbit.cLocus.includes('cchd');
  const isBrown = rabbit.brown[0] === 'b' && rabbit.brown[1] === 'b';
  const isDilute = rabbit.dilute[0] === 'd' && rabbit.dilute[1] === 'd';
  const enCount = (rabbit.englishSpot[0] === 'En' ? 1 : 0) + (rabbit.englishSpot[1] === 'En' ? 1 : 0);
  const dwCount = (rabbit.dwarf[0] === 'Dw' ? 1 : 0) + (rabbit.dwarf[1] === 'Dw' ? 1 : 0);
  const isRex = rabbit.rexFur[0] === 'r' && rabbit.rexFur[1] === 'r';
  const isLop = rabbit.earType[0] === 'lp' && rabbit.earType[1] === 'lp';

  let baseHex = '#2B2B30';
  let baseName = 'Black';
  if (isBrown && isDilute) {
    baseHex = '#A597A5';
    baseName = 'Lilac';
  } else if (isBrown) {
    baseHex = '#66402B';
    baseName = 'Chocolate';
  } else if (isDilute) {
    baseHex = '#6E7C8F';
    baseName = 'Blue';
  }

  let primaryHex = baseHex;
  let secondaryHex = '#F7F5F0';
  let accentHex = '#C69E6B';
  let pattern: AnimalCoatPattern = 'solid';
  let eyeHex = '#4E3422';
  let label = '';

  if (isAlbino) {
    primaryHex = '#FAF8F5';
    secondaryHex = '#F2EFEA';
    accentHex = '#FADAD8';
    pattern = 'albino';
    eyeHex = '#D94B63';
    label = 'Ruby-Eyed White (Albino cc)';
  } else if (isHimi) {
    primaryHex = '#F8F6F2';
    secondaryHex = baseHex;
    accentHex = baseHex;
    pattern = 'himalayan';
    eyeHex = '#D94B63';
    label = `${baseName} Himalayan Pointed`;
  } else {
    const isAgouti = rabbit.agouti.includes('A');
    const isOtter = !isAgouti && rabbit.agouti.includes('at');
    if (isAgouti) {
      primaryHex = isChin ? '#969AA2' : isBrown ? '#8C6749' : isDilute ? '#7E8794' : '#856B4E';
      secondaryHex = '#E9E2D4';
      accentHex = baseHex;
      pattern = 'agouti';
      label = isChin ? `${baseName} Chinchilla` : `${baseName} Chestnut Agouti`;
    } else if (isOtter) {
      primaryHex = baseHex;
      secondaryHex = isChin ? '#ECEAE6' : '#E2BE8D';
      accentHex = secondaryHex;
      pattern = 'otter';
      label = `${baseName} ${isChin ? 'Silver Marten' : 'Otter'}`;
    } else {
      primaryHex = baseHex;
      secondaryHex = '#F5F3EE';
      accentHex = baseHex;
      pattern = 'solid';
      label = `Self ${baseName}`;
    }

    if (enCount === 2) {
      secondaryHex = primaryHex;
      primaryHex = '#FAF9F6';
      pattern = 'charlie';
      label = `Charlie High-White (${label}) — Megacolon Risk`;
    } else if (enCount === 1) {
      secondaryHex = '#FAF9F6';
      pattern = 'broken';
      label = `Broken Spotted ${label}`;
    }
  }

  const bodyScale = dwCount === 2 ? 0.56 : dwCount === 1 ? 0.8 : 1.0;
  if (dwCount === 2) label += ' · Lethal Peanut (DwDw)';
  else if (dwCount === 1) label += ' · True Dwarf';

  return {
    species: 'rabbit',
    sex: rabbit.sex,
    primaryHex,
    secondaryHex,
    accentHex,
    pattern,
    eyeHex,
    coatLength: isRex ? 'rex' : 'short',
    earStyle: isLop ? 'lop' : 'upright',
    bodyScale,
    label,
  };
}

export function resolveHorseAppearance(horse: HorseParentProfile): AnimalAppearance {
  const isChestnutBase = horse.extension[0] === 'e' && horse.extension[1] === 'e';
  const isBayBase = !isChestnutBase && horse.agouti.includes('A');
  const creamCount = (horse.cream[0] === 'Cr' ? 1 : 0) + (horse.cream[1] === 'Cr' ? 1 : 0);
  const isGray = horse.gray.includes('G');
  const isTobiano = horse.tobiano.includes('To');
  const overoCount = (horse.frameOvero[0] === 'O' ? 1 : 0) + (horse.frameOvero[1] === 'O' ? 1 : 0);

  let bodyHex = '#8A4824';
  let pointHex = '#1F1E22'; // mane/tail/lower legs
  let eyeHex = '#402614';
  let baseLabel = 'Bay';

  if (isChestnutBase) {
    if (creamCount === 2) {
      bodyHex = '#F6EFE0';
      pointHex = '#EFE5CE';
      eyeHex = '#62A8E5';
      baseLabel = 'Cremello';
    } else if (creamCount === 1) {
      bodyHex = '#D9AA5B';
      pointHex = '#F5EFE2';
      baseLabel = 'Palomino';
    } else {
      bodyHex = '#9E4C24';
      pointHex = '#7C3819';
      baseLabel = 'Chestnut / Sorrel';
    }
  } else if (isBayBase) {
    if (creamCount === 2) {
      bodyHex = '#F1E8D5';
      pointHex = '#CBB69A';
      eyeHex = '#62A8E5';
      baseLabel = 'Perlino';
    } else if (creamCount === 1) {
      bodyHex = '#C99B58';
      pointHex = '#1F1E22';
      baseLabel = 'Buckskin';
    } else {
      bodyHex = '#844222';
      pointHex = '#1C1B1F';
      baseLabel = 'Bay';
    }
  } else {
    if (creamCount === 2) {
      bodyHex = '#EDE4D3';
      pointHex = '#B8A895';
      eyeHex = '#62A8E5';
      baseLabel = 'Smoky Cream';
    } else if (creamCount === 1) {
      bodyHex = '#38302B';
      pointHex = '#231F1D';
      baseLabel = 'Smoky Black';
    } else {
      bodyHex = '#222226';
      pointHex = '#141418';
      baseLabel = 'True Black';
    }
  }

  let pattern: AnimalCoatPattern = isBayBase || (creamCount === 1 && !isChestnutBase) ? 'bay' : 'solid';
  let secondaryHex = pointHex;
  let accentHex = '#F8F7F4';
  let label = baseLabel;

  if (overoCount === 2) {
    bodyHex = '#F9F8F5';
    secondaryHex = '#EFECE5';
    accentHex = '#F9F8F5';
    eyeHex = '#6AB3EE';
    pattern = 'lethal-white';
    label = 'Lethal White Overo (OLWS — OO)';
  } else {
    if (isGray) {
      bodyHex = '#D2D6DC';
      secondaryHex = '#8F96A1';
      label = `Gray (born ${baseLabel})`;
    }
    if (isTobiano) {
      pattern = 'tobiano';
      accentHex = '#F8F7F4';
      label += ' Tobiano';
    } else if (overoCount === 1) {
      pattern = 'overo';
      accentHex = '#F8F7F4';
      eyeHex = '#5CA0DE';
      label += ' Frame Overo';
    }
  }

  return {
    species: 'horse',
    sex: horse.sex,
    primaryHex: bodyHex,
    secondaryHex,
    accentHex,
    pattern,
    eyeHex,
    coatLength: 'short',
    earStyle: 'upright',
    bodyScale: 1,
    label,
  };
}

export function animalProfileToAppearance<S extends AnimalSpeciesId>(
  species: S,
  profile: AnimalParentProfileMap[S]
): AnimalAppearance {
  if (species === 'cat') return resolveCatAppearance(profile as CatParentProfile);
  if (species === 'dog') return resolveDogAppearance(profile as DogParentProfile);
  if (species === 'rabbit') return resolveRabbitAppearance(profile as RabbitParentProfile);
  return resolveHorseAppearance(profile as HorseParentProfile);
}

// =============================================================================
// SPECIES SIMULATION ENGINE
// =============================================================================

function makeSimpleTrait(params: {
  id: string;
  category?: 'physical' | 'anatomy';
  name: string;
  geneSymbol: string;
  chromosome: string;
  pattern: TraitPrediction['pattern'];
  paternal: AllelePair;
  maternal: AllelePair;
  dom: readonly string[];
  bioNote: string;
  classify: (alleles: AllelePair) => { label: string; swatch?: string; description: string; risk?: RiskLevel };
}): TraitPrediction {
  const { distribution, grid } = crossAutosomal(params.paternal, params.maternal, params.dom);
  const agg = new Map<string, TraitOutcome>();
  for (const row of distribution) {
    const info = params.classify(row.alleles);
    const ex = agg.get(info.label);
    if (ex) {
      ex.probability += row.probability;
      ex.genotypes.push(row.genotype);
    } else {
      agg.set(info.label, {
        label: info.label,
        probability: row.probability,
        swatch: info.swatch,
        genotypes: [row.genotype],
        description: info.description,
      });
    }
  }
  const outcomes = Array.from(agg.values()).sort((a, b) => b.probability - a.probability);
  const cells: PunnettCell[][] = grid.map((r) =>
    r.map((cell) => {
      const info = params.classify(cell.alleles);
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: info.label,
        swatch: info.swatch,
        risk: info.risk,
      };
    })
  );
  return {
    id: params.id,
    category: params.category ?? 'physical',
    name: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: params.pattern,
    outcomes,
    punnett: buildPunnettMatrix({
      id: params.id,
      title: params.name,
      geneSymbol: params.geneSymbol,
      chromosome: params.chromosome,
      pattern: params.pattern,
      paternalGametes: [...params.paternal],
      maternalGametes: [...params.maternal],
      cells,
      summaryNote: outcomes.map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: params.bioNote,
  };
}

function simulateCatCross(sire: CatParentProfile, dam: CatParentProfile): CrossSimulationResult {
  const meta = ANIMAL_SPECIES_META.cat;
  const sireFixed: CatParentProfile = { ...sire, sex: 'male', orange: [sire.orange[0], 'Y'] };
  const damFixed: CatParentProfile = { ...dam, sex: 'female' };

  // 1. X-linked Orange / Tortoiseshell / Calico Locus
  const orangeCross = crossXLinked(sireFixed.orange, damFixed.orange, ['O', 'o']);
  const orangeMap = new Map<string, TraitOutcome>();
  for (const row of orangeCross.distribution) {
    let label: string;
    let swatch: string;
    let desc: string;
    if (row.sex === 'male') {
      if (row.alleles[0] === 'O') {
        label = 'Orange / Cream Male (♂ X^O Y)';
        swatch = '#D97B30';
        desc = 'Hemizygous X^O male displays full orange/cream phaeomelanin tabby coat.';
      } else {
        label = 'Non-Orange Male (♂ X^o Y)';
        swatch = '#2B2E36';
        desc = 'Hemizygous X^o male expresses base eumelanin coat (Black/Blue/Chocolate/Lilac).';
      }
    } else {
      const oCount = (row.alleles[0] === 'O' ? 1 : 0) + (row.alleles[1] === 'O' ? 1 : 0);
      if (oCount === 2) {
        label = 'Orange / Cream Female (♀ X^O X^O)';
        swatch = '#D97B30';
        desc = 'Homozygous orange female expressing phaeomelanin coat.';
      } else if (oCount === 1) {
        label = 'Tortoiseshell / Calico Female (♀ X^O X^o)';
        swatch = '#B85B27';
        desc = 'Random embryonic X-inactivation (Lyonization) creates mosaic orange + black/blue patches (Calico when White Spotting S is present).';
      } else {
        label = 'Non-Orange Female (♀ X^o X^o)';
        swatch = '#2B2E36';
        desc = 'Homozygous non-orange female expressing base eumelanin coat.';
      }
    }
    const ex = orangeMap.get(label);
    if (ex) {
      ex.probability += row.probabilityOverall;
      ex.genotypes.push(row.genotype);
    } else {
      orangeMap.set(label, { label, probability: row.probabilityOverall, swatch, genotypes: [row.genotype], description: desc });
    }
  }
  const orangeOutcomes = Array.from(orangeMap.values()).sort((a, b) => b.probability - a.probability);
  const orangeTrait: TraitPrediction = {
    id: 'cat-orange',
    category: 'physical',
    name: 'X-Linked Orange & Calico Mosaic',
    geneSymbol: 'O / ARHGAP36',
    chromosome: 'Chr X (Sex-Linked)',
    pattern: 'x-linked-codominant',
    outcomes: orangeOutcomes,
    punnett: buildPunnettMatrix({
      id: 'cat-orange',
      title: 'Feline X-Linked Orange / Calico',
      geneSymbol: 'O Locus',
      chromosome: 'Chr X',
      pattern: 'x-linked-codominant',
      paternalGametes: [`X^${sireFixed.orange[0]}`, 'Y'],
      maternalGametes: [`X^${damFixed.orange[0]}`, `X^${damFixed.orange[1]}`],
      cells: orangeCross.grid.map((r) =>
        r.map((cell) => {
          const isOrange = cell.alleles[0] === 'O' && (cell.sex === 'male' || cell.alleles[1] === 'O');
          const isTortie = cell.sex === 'female' && cell.alleles.includes('O') && cell.alleles.includes('o');
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: cell.genotype,
            phenotype: isTortie
              ? 'Tortie / Calico (♀)'
              : isOrange
                ? `Orange (${cell.sex === 'male' ? '♂' : '♀'})`
                : `Non-Orange (${cell.sex === 'male' ? '♂' : '♀'})`,
            swatch: isTortie ? '#B85B27' : isOrange ? '#D97B30' : '#2B2E36',
            sex: cell.sex,
          };
        })
      ),
      summaryNote: orangeOutcomes.map((o) => `${o.label.split(' (')[0]}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote:
      'Because the Orange locus resides on the X chromosome, normal XY males cannot be tortoiseshell/calico; heterozygous XX females express mosaic patches via Lyonization.',
  };

  // 2. Base Color × Dilute Dihybrid (B/b/b1 × D/d)
  const baseDilute = crossTwoLocus(
    sireFixed.baseColor,
    sireFixed.dilute,
    damFixed.baseColor,
    damFixed.dilute,
    ['B', 'b', 'b1'],
    ['D', 'd']
  );
  const bdMap = new Map<string, TraitOutcome>();
  const classifyBD = (bPair: AllelePair, dPair: AllelePair) => {
    const dil = dPair[0] === 'd' && dPair[1] === 'd';
    if (bPair.includes('B')) return dil ? { label: 'Blue (Dilute Black)', swatch: '#6D7A8A', desc: 'Diluted black eumelanin (B_ dd).' } : { label: 'Dense Black', swatch: '#232429', desc: 'Full-density black eumelanin (B_ D_).' };
    if (bPair.includes('b')) return dil ? { label: 'Lilac (Dilute Chocolate)', swatch: '#A89BA8', desc: 'Diluted chocolate eumelanin (bb/bb1 dd).' } : { label: 'Chocolate', swatch: '#5E3B28', desc: 'Warm brown eumelanin (bb/bb1 D_).' };
    return dil ? { label: 'Fawn (Dilute Cinnamon)', swatch: '#BFA792', desc: 'Diluted cinnamon eumelanin (b1b1 dd).' } : { label: 'Cinnamon', swatch: '#8D5233', desc: 'Reddish-brown eumelanin (b1b1 D_).' };
  };
  const bdCells: PunnettCell[][] = baseDilute.cells.map((r) =>
    r.map((cell) => {
      const info = classifyBD(cell.locus1, cell.locus2);
      const ex = bdMap.get(info.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(cell.genotype)) ex.genotypes.push(cell.genotype);
      } else {
        bdMap.set(info.label, { label: info.label, probability: 1 / 16, swatch: info.swatch, genotypes: [cell.genotype], description: info.desc });
      }
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: info.label,
        swatch: info.swatch,
      };
    })
  );
  const baseDiluteTrait: TraitPrediction = {
    id: 'cat-base-dilute',
    category: 'physical',
    name: 'Eumelanin Base & Dilution',
    geneSymbol: 'TYRP1 (B) + MLPH (D)',
    chromosome: 'Chr D4 & Chr C1',
    pattern: 'epistatic',
    outcomes: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability),
    punnett: buildPunnettMatrix({
      id: 'cat-base-dilute',
      title: 'Base Color × Dilution (B × D)',
      geneSymbol: 'B + D',
      chromosome: 'Autosomal',
      pattern: 'epistatic',
      paternalGametes: baseDilute.paternalGametes,
      maternalGametes: baseDilute.maternalGametes,
      cells: bdCells,
      summaryNote: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability).map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: 'MLPH dilution (dd) clumps pigment granules, transforming Black→Blue, Chocolate→Lilac, Cinnamon→Fawn, and Orange→Cream.',
  };

  const agoutiTrait = makeSimpleTrait({
    id: 'cat-agouti',
    name: 'Tabby Pattern (Agouti)',
    geneSymbol: 'ASIP (A)',
    chromosome: 'Chr A3',
    pattern: 'autosomal-dominant',
    paternal: sireFixed.agouti,
    maternal: damFixed.agouti,
    dom: ['A', 'a'],
    bioNote: 'Agouti (A_) produces banded tabby coats; non-agouti (aa) yields solid eumelanin coats (note: Orange O always displays tabby striping).',
    classify: (a) =>
      a.includes('A')
        ? { label: 'Tabby (Agouti Striped)', swatch: '#A67C52', description: 'Alternating hair pigment bands reveal classic tabby markings.' }
        : { label: 'Solid / Self Coat', swatch: '#374151', description: 'Uniform pigment from root to tip on non-orange kittens (aa).' },
  });

  const colorpointTrait = makeSimpleTrait({
    id: 'cat-colorpoint',
    name: 'Colorpoint Restriction (Siamese)',
    geneSymbol: 'TYR (C)',
    chromosome: 'Chr D1',
    pattern: 'incomplete-dominant',
    paternal: sireFixed.colorpoint,
    maternal: damFixed.colorpoint,
    dom: ['C', 'cb', 'cs'],
    bioNote: 'Temperature-sensitive tyrosinase restricts melanin to cooler extremities (ears, face mask, paws, tail) in cs/cs Siamese kittens.',
    classify: (a) => {
      if (a.includes('C')) return { label: 'Full Color (Non-Pointed)', swatch: '#4B5563', description: 'Normal tyrosinase produces full body color.' };
      if (a[0] === 'cs' && a[1] === 'cs') return { label: 'Siamese Point (Blue Eyes)', swatch: '#E7DCC8', description: 'Sharp contrast dark points with pale body and bright blue eyes (cs/cs).' };
      if (a[0] === 'cb' && a[1] === 'cb') return { label: 'Burmese Sepia', swatch: '#6B5546', description: 'Warm rich sepia coat with subtle point darkening (cb/cb).' };
      return { label: 'Tonkinese Mink', swatch: '#BFA992', description: 'Codominant cb/cs intermediate contrast with aqua eyes.' };
    },
  });

  const whiteSpotTrait = makeSimpleTrait({
    id: 'cat-white-spot',
    name: 'White Spotting (Tuxedo / Calico)',
    geneSymbol: 'KIT (S)',
    chromosome: 'Chr B1',
    pattern: 'incomplete-dominant',
    paternal: sireFixed.whiteSpotting,
    maternal: damFixed.whiteSpotting,
    dom: ['S', 's'],
    bioNote: 'White Spotting (S) adds white paws/chest/belly and converts Tortoiseshell females (Oo) into distinct patched Calicos.',
    classify: (a) => {
      const sCount = (a[0] === 'S' ? 1 : 0) + (a[1] === 'S' ? 1 : 0);
      if (sCount === 2) return { label: 'High White / Van Bicolor (SS)', swatch: '#F5F5F4', description: '>50% white coat with colored patches on head and tail.' };
      if (sCount === 1) return { label: 'Tuxedo / Bicolor / Calico (Ss)', swatch: '#CBD5E1', description: 'Moderate white markings on paws, bib, and belly.' };
      return { label: 'No White Spotting (ss)', swatch: '#475569', description: 'Full colored coat without white spotting.' };
    },
  });

  const coatLenTrait = makeSimpleTrait({
    id: 'cat-length',
    category: 'anatomy',
    name: 'Coat Length',
    geneSymbol: 'FGF5 (L)',
    chromosome: 'Chr B1',
    pattern: 'autosomal-recessive',
    paternal: sireFixed.coatLength,
    maternal: damFixed.coatLength,
    dom: ['L', 'l'],
    bioNote: 'Longhair is autosomal recessive (ll); shorthair carriers (Ll) pass longhair alleles to 50% of gametes.',
    classify: (a) =>
      a.includes('L')
        ? { label: 'Shorthair', swatch: '#64748B', description: 'Standard sleek short coat (LL or Ll).' }
        : { label: 'Longhair (Plush)', swatch: '#0EA5E9', description: 'Extended hair growth cycle yielding fluffy coat & plumed tail (ll).' },
  });

  // Conditions
  // A. Scottish Fold OCD
  const fdCross = crossAutosomal(sireFixed.scottishFold, damFixed.scottishFold, ['Fd', 'fd']);
  let fdHet = 0;
  let fdHom = 0;
  let fdClear = 0;
  for (const r of fdCross.distribution) {
    const cnt = (r.alleles[0] === 'Fd' ? 1 : 0) + (r.alleles[1] === 'Fd' ? 1 : 0);
    if (cnt === 2) fdHom += r.probability;
    else if (cnt === 1) fdHet += r.probability;
    else fdClear += r.probability;
  }
  const foldCond: ConditionPrediction = {
    id: 'cat-cond-fold',
    name: 'Scottish Fold Osteochondrodysplasia (OCD)',
    geneSymbol: 'TRPV4 (Fd)',
    chromosome: 'Chr D3',
    pattern: 'incomplete-dominant',
    affectedProbability: fdHet + fdHom,
    carrierProbability: 0,
    unaffectedProbability: fdClear,
    lethalProbability: fdHom > 0 ? fdHom : undefined,
    severity: fdHom > 0 ? 'critical' : fdHet > 0 ? 'moderate' : 'none',
    symptoms: [
      'Homozygous Fd/Fd: crippling progressive skeletal deformities, fused tail & ankle joints, severe chronic pain',
      'Heterozygous Fd/fd: folded ear cartilage plus variable mild-to-moderate degenerative joint arthritis',
      'Straight-eared fd/fd kittens are completely free of TRPV4 cartilage pathology',
    ],
    mechanism: 'Dominant gain-of-function mutation in TRPV4 disrupts chondrocyte maturation and systemic cartilage mineralization.',
    clinicalGuidance:
      'Veterinary ethics strictly prohibit Fold × Fold (Fd/fd × Fd/fd) mating due to 25% severe homozygous Fd/Fd crippling disease.',
    punnett: buildPunnettMatrix({
      id: 'cat-cond-fold',
      title: 'Scottish Fold OCD (TRPV4)',
      geneSymbol: 'Fd / fd',
      chromosome: 'Chr D3',
      pattern: 'incomplete-dominant',
      paternalGametes: [...sireFixed.scottishFold],
      maternalGametes: [...damFixed.scottishFold],
      cells: fdCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'Fd' ? 1 : 0) + (c.alleles[1] === 'Fd' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'Severe OCD (FdFd)' : cnt === 1 ? 'Folded Ears (Fdfd)' : 'Straight Healthy (fdfd)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#D97706' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'moderate' : 'none',
          };
        })
      ),
      summaryNote: `Severe FdFd: ${formatPercent(fdHom)} · Folded Fdfd: ${formatPercent(fdHet)} · Clear fdfd: ${formatPercent(fdClear)}`,
    }),
  };

  // B. Dominant White Deafness (W)
  const wCross = crossAutosomal(sireFixed.dominantWhite, damFixed.dominantWhite, ['W', 'w']);
  const wAff = wCross.distribution.filter((r) => r.alleles.includes('W')).reduce((s, r) => s + r.probability, 0);
  const whiteCond: ConditionPrediction = {
    id: 'cat-cond-white',
    name: 'Dominant White Congenital Sensorineural Deafness',
    geneSymbol: 'KIT (W)',
    chromosome: 'Chr B1',
    pattern: 'autosomal-dominant',
    affectedProbability: wAff,
    carrierProbability: 0,
    unaffectedProbability: 1 - wAff,
    severity: wAff > 0 ? 'moderate' : 'none',
    symptoms: [
      'Epistatic solid white coat masking all underlying colors',
      'Elevated congenital unilateral or bilateral deafness (up to 65–85% in W_ cats with two blue eyes; ~40% in odd-eyed)',
      'Degeneration of cochlear stria vascularis shortly after birth due to absent inner-ear melanocytes',
    ],
    mechanism: 'KIT retroviral insertion blocks neural crest melanoblast migration to both skin and the inner-ear cochlea.',
    clinicalGuidance: 'Perform BAER (Brainstem Auditory Evoked Response) hearing test on white kittens; keep deaf cats strictly indoors.',
    punnett: buildPunnettMatrix({
      id: 'cat-cond-white',
      title: 'Dominant White & Deafness (KIT)',
      geneSymbol: 'W / w',
      chromosome: 'Chr B1',
      pattern: 'autosomal-dominant',
      paternalGametes: [...sireFixed.dominantWhite],
      maternalGametes: [...damFixed.dominantWhite],
      cells: wCross.grid.map((r) =>
        r.map((c) => {
          const hasW = c.alleles.includes('W');
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: hasW ? 'Dominant White (Deafness Risk)' : 'Normal Pigment (ww)',
            swatch: hasW ? '#E2E8F0' : '#0F766E',
            risk: hasW ? 'moderate' : 'none',
          };
        })
      ),
      summaryNote: `Dominant White (Deafness Risk): ${formatPercent(wAff)} · Normal: ${formatPercent(1 - wAff)}`,
    }),
  };

  // C. Polycystic Kidney Disease (PKD1 — Dominant, Homozygous Embryonic Lethal)
  const pkdCross = crossAutosomal(sireFixed.pkd1, damFixed.pkd1, ['P', 'p']);
  let pkdLethal = 0;
  let pkdAff = 0;
  let pkdClear = 0;
  for (const r of pkdCross.distribution) {
    const cnt = (r.alleles[0] === 'P' ? 1 : 0) + (r.alleles[1] === 'P' ? 1 : 0);
    if (cnt === 2) pkdLethal += r.probability;
    else if (cnt === 1) pkdAff += r.probability;
    else pkdClear += r.probability;
  }
  const pkdCond: ConditionPrediction = {
    id: 'cat-cond-pkd1',
    name: 'Polycystic Kidney Disease (PKD1)',
    geneSymbol: 'PKD1',
    chromosome: 'Chr E3',
    pattern: 'autosomal-dominant',
    affectedProbability: pkdAff + pkdLethal,
    carrierProbability: 0,
    unaffectedProbability: pkdClear,
    lethalProbability: pkdLethal > 0 ? pkdLethal : undefined,
    severity: pkdLethal > 0 ? 'critical' : pkdAff > 0 ? 'high' : 'none',
    symptoms: [
      'Progressive bilateral fluid-filled renal cysts developing from early adulthood',
      'Chronic kidney disease (polydipsia, polyuria, weight loss, azotemia)',
      'Homozygous PP embryos are non-viable in utero (yielding a 2:1 live-birth ratio for Pp × Pp)',
    ],
    mechanism: 'Nonsense mutation in Polycystin-1 disrupts renal tubular epithelial polarity.',
    clinicalGuidance: 'DNA test breeding stock (especially Persians/Exotics/Scottish Folds); never breed PKD1-positive cats.',
    punnett: buildPunnettMatrix({
      id: 'cat-cond-pkd1',
      title: 'Polycystic Kidney Disease (PKD1)',
      geneSymbol: 'PKD1',
      chromosome: 'Chr E3',
      pattern: 'autosomal-dominant',
      paternalGametes: [...sireFixed.pkd1],
      maternalGametes: [...damFixed.pkd1],
      cells: pkdCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'P' ? 1 : 0) + (c.alleles[1] === 'P' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'Embryonic Lethal (PP)' : cnt === 1 ? 'PKD Affected (Pp)' : 'Clear (pp)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#DC2626' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'high' : 'none',
          };
        })
      ),
      summaryNote: `Embryonic Lethal PP: ${formatPercent(pkdLethal)} · Affected Pp: ${formatPercent(pkdAff)} · Clear pp: ${formatPercent(pkdClear)}`,
    }),
  };

  // D. Polydactyly
  const pdCross = crossAutosomal(sireFixed.polydactyly, damFixed.polydactyly, ['Pd', 'pd']);
  const pdAff = pdCross.distribution.filter((r) => r.alleles.includes('Pd')).reduce((s, r) => s + r.probability, 0);
  const pdCond: ConditionPrediction = {
    id: 'cat-cond-pd',
    name: 'Polydactyly (Hemingway Extra Toes)',
    geneSymbol: 'SHH ZRS Enhancer (Pd)',
    chromosome: 'Chr A2',
    pattern: 'autosomal-dominant',
    affectedProbability: pdAff,
    carrierProbability: 0,
    unaffectedProbability: 1 - pdAff,
    severity: pdAff > 0 ? 'mild' : 'none',
    symptoms: [
      'One or more extra preaxial digits ("mitten paws"), typically benign',
      'Extra dewclaws require routine nail trimming to prevent ingrown claws',
    ],
    mechanism: 'Point mutation in the ZRS limb-bud enhancer of Sonic Hedgehog (SHH) expands anterior digit patterning.',
    clinicalGuidance: 'Benign anatomical variant; monitor extra claw growth during grooming.',
    punnett: buildPunnettMatrix({
      id: 'cat-cond-pd',
      title: 'Polydactyly (SHH)',
      geneSymbol: 'Pd / pd',
      chromosome: 'Chr A2',
      pattern: 'autosomal-dominant',
      paternalGametes: [...sireFixed.polydactyly],
      maternalGametes: [...damFixed.polydactyly],
      cells: pdCross.grid.map((r) =>
        r.map((c) => {
          const has = c.alleles.includes('Pd');
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: has ? 'Polydactyl' : 'Standard 5/4 Toes',
            swatch: has ? '#0EA5E9' : '#0F766E',
            risk: has ? 'mild' : 'none',
          };
        })
      ),
      summaryNote: `Polydactyl: ${formatPercent(pdAff)} · Standard: ${formatPercent(1 - pdAff)}`,
    }),
  };

  const alerts: ClinicalAlert[] = [];
  if (fdHom > 0) {
    alerts.push({
      id: 'alert-cat-fdfd',
      level: 'critical',
      title: 'Critical Welfare Alert: Homozygous Scottish Fold (Fd/Fd)',
      probability: fdHom,
      summary: `Mating two folded-ear cats produces a ${formatPercent(fdHom)} chance of homozygous Fd/Fd kittens who suffer crippling osteochondrodysplasia and bone fusion.`,
      recommendation: 'Outcross folded-ear cats exclusively with straight-eared (fd/fd) partners, or avoid breeding the TRPV4 mutation.',
    });
  }
  if (pkdLethal > 0 || pkdAff > 0) {
    alerts.push({
      id: 'alert-cat-pkd',
      level: pkdLethal > 0 ? 'critical' : 'warning',
      title: 'Polycystic Kidney Disease (PKD1) Transmission Risk',
      probability: pkdAff + pkdLethal,
      summary: `${pkdLethal > 0 ? `${formatPercent(pkdLethal)} embryonic lethality (PP) plus ` : ''}${formatPercent(pkdAff)} live kittens affected with progressive renal cysts.`,
      recommendation: 'Screen both parents via veterinary DNA test and exclude PKD1 carriers from breeding.',
    });
  }
  if (wAff > 0) {
    alerts.push({
      id: 'alert-cat-white',
      level: 'warning',
      title: 'Dominant White (W) Sensorineural Deafness Risk',
      probability: wAff,
      summary: `${formatPercent(wAff)} of kittens will inherit epistatic Dominant White (W), carrying substantial risk of congenital deafness—especially with blue irises.`,
      recommendation: 'Schedule BAER hearing assessment at 6–8 weeks of age.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-cat-clear',
      level: 'info',
      title: 'Healthy Feline Breeding Profile',
      summary: 'No lethal homozygotes, Fold × Fold OCD, or PKD1 risks detected in this feline cross.',
      recommendation: 'Standard kitten vaccination, deworming, and veterinary checkups apply.',
    });
  }

  const traits = [orangeTrait, baseDiluteTrait, agoutiTrait, colorpointTrait, whiteSpotTrait, coatLenTrait];
  const conditions = [foldCond, pkdCond, whiteCond, pdCond];
  const mostLikelyOffspring = sampleAnimalOffspring('cat', sireFixed, damFixed, 4242, 1, true);

  return {
    mode: 'animal',
    speciesId: 'cat',
    speciesTitle: meta.title,
    scientificName: meta.scientificName,
    chromosomeInfo: meta.chromosomeInfo,
    gestationPeriod: meta.gestationPeriod,
    typicalOffspringCount: meta.typicalOffspringCount,
    traits,
    conditions,
    alerts,
    mostLikelyOffspring,
    allPunnetts: [...traits.map((t) => t.punnett), ...conditions.map((c) => c.punnett)],
  };
}

function simulateDogCross(sire: DogParentProfile, dam: DogParentProfile): CrossSimulationResult {
  const meta = ANIMAL_SPECIES_META.dog;

  // 1. E × K epistatic coat base
  const ekCross = crossTwoLocus(sire.extension, sire.kLocus, dam.extension, dam.kLocus, ['E', 'e'], ['KB', 'kbr', 'ky']);
  const ekMap = new Map<string, TraitOutcome>();
  const classifyEK = (ePair: AllelePair, kPair: AllelePair) => {
    if (ePair[0] === 'e' && ePair[1] === 'e') {
      return { label: 'Recessive Red / Golden (ee)', swatch: '#D9A152', desc: 'Homozygous ee blocks eumelanin in fur, masking K and A loci completely.' };
    }
    if (kPair.includes('KB')) {
      return { label: 'Dominant Solid Eumelanin (KB)', swatch: '#232428', desc: 'Solid black/chocolate/blue coat overriding A-locus patterns.' };
    }
    if (kPair.includes('kbr')) {
      return { label: 'Brindle Striped (kbr)', swatch: '#8C6239', desc: 'Dark eumelanin tiger stripes laid over tan/red background.' };
    }
    return { label: 'A-Locus Patterned (ky/ky)', swatch: '#A6723B', desc: 'Permits Sable/Fawn, Tan Points, or Recessive Black from the A-locus.' };
  };
  const ekCells: PunnettCell[][] = ekCross.cells.map((r) =>
    r.map((cell) => {
      const info = classifyEK(cell.locus1, cell.locus2);
      const ex = ekMap.get(info.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(cell.genotype)) ex.genotypes.push(cell.genotype);
      } else {
        ekMap.set(info.label, { label: info.label, probability: 1 / 16, swatch: info.swatch, genotypes: [cell.genotype], description: info.desc });
      }
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: info.label,
        swatch: info.swatch,
      };
    })
  );
  const ekTrait: TraitPrediction = {
    id: 'dog-ek',
    category: 'physical',
    name: 'Extension & Dominant Black (Epistasis)',
    geneSymbol: 'MC1R (E) + CBD103 (K)',
    chromosome: 'Chr 5 & Chr 16',
    pattern: 'epistatic',
    outcomes: Array.from(ekMap.values()).sort((a, b) => b.probability - a.probability),
    punnett: buildPunnettMatrix({
      id: 'dog-ek',
      title: 'Canine E × K Epistasis',
      geneSymbol: 'E + K',
      chromosome: 'Chr 5 & 16',
      pattern: 'epistatic',
      paternalGametes: ekCross.paternalGametes,
      maternalGametes: ekCross.maternalGametes,
      cells: ekCells,
      summaryNote: Array.from(ekMap.values()).sort((a, b) => b.probability - a.probability).map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: 'Canine epistasis hierarchy: ee (Golden/Red) masks K and A; KB masks A; ky/ky allows A-locus patterns (Sable, Tan Points) to appear.',
  };

  // 2. B × D Eumelanin shade
  const bdCross = crossTwoLocus(sire.brown, sire.dilute, dam.brown, dam.dilute, ['B', 'b'], ['D', 'd']);
  const bdMap = new Map<string, TraitOutcome>();
  const classifyBD = (bPair: AllelePair, dPair: AllelePair) => {
    const isB = bPair.includes('B');
    const isD = dPair.includes('D');
    if (isB && isD) return { label: 'Black Pigment', swatch: '#232428', desc: 'Dense black eumelanin (B_ D_).' };
    if (isB && !isD) return { label: 'Blue / Slate Dilute', swatch: '#6D7A8C', desc: 'Diluted black (B_ dd); monitor for Color Dilution Alopecia.' };
    if (!isB && isD) return { label: 'Chocolate / Liver', swatch: '#663B24', desc: 'Brown eumelanin and brown nose leather (bb D_).' };
    return { label: 'Isabella / Lilac Dilute', swatch: '#A5938A', desc: 'Double recessive brown + dilute (bb dd).' };
  };
  const bdCells: PunnettCell[][] = bdCross.cells.map((r) =>
    r.map((cell) => {
      const info = classifyBD(cell.locus1, cell.locus2);
      const ex = bdMap.get(info.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(cell.genotype)) ex.genotypes.push(cell.genotype);
      } else {
        bdMap.set(info.label, { label: info.label, probability: 1 / 16, swatch: info.swatch, genotypes: [cell.genotype], description: info.desc });
      }
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: info.label,
        swatch: info.swatch,
      };
    })
  );
  const bdTrait: TraitPrediction = {
    id: 'dog-bd',
    category: 'physical',
    name: 'Pigment Shade & Dilution',
    geneSymbol: 'TYRP1 (B) + MLPH (D)',
    chromosome: 'Chr 11 & Chr 25',
    pattern: 'epistatic',
    outcomes: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability),
    punnett: buildPunnettMatrix({
      id: 'dog-bd',
      title: 'Pigment Base × Dilution (B × D)',
      geneSymbol: 'B + D',
      chromosome: 'Chr 11 & 25',
      pattern: 'epistatic',
      paternalGametes: bdCross.paternalGametes,
      maternalGametes: bdCross.maternalGametes,
      cells: bdCells,
      summaryNote: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability).map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: 'TYRP1 converts black to chocolate (bb), while MLPH dilution (dd) softens Black→Blue and Chocolate→Isabella.',
  };

  const agoutiTrait = makeSimpleTrait({
    id: 'dog-agouti',
    name: 'Agouti Pattern',
    geneSymbol: 'ASIP (A)',
    chromosome: 'Chr 24',
    pattern: 'autosomal-dominant',
    paternal: sire.agouti,
    maternal: dam.agouti,
    dom: ['Ay', 'at', 'a'],
    bioNote: 'Expressed when puppy is E_ and ky/ky: Ay (Sable/Fawn) > at (Tan Points) > a (Recessive Black).',
    classify: (a) => {
      if (a.includes('Ay')) return { label: 'Sable / Fawn (Ay)', swatch: '#C98540', description: 'Warm red-gold coat with dark-tipped guard hairs.' };
      if (a.includes('at')) return { label: 'Tan Points (at)', swatch: '#4E3929', description: 'Dark body with tan eyebrows, muzzle, chest, and paws.' };
      return { label: 'Recessive Black (aa)', swatch: '#1F2024', description: 'Uniform dark coat caused by recessive ASIP.' };
    },
  });

  const earTrait = makeSimpleTrait({
    id: 'dog-ears',
    category: 'anatomy',
    name: 'Ear Carriage & Coat Length',
    geneSymbol: 'MSRB3 (Er)',
    chromosome: 'Chr 10',
    pattern: 'autosomal-dominant',
    paternal: sire.earCarriage,
    maternal: dam.earCarriage,
    dom: ['Er', 'er'],
    bioNote: 'Ear cartilage carriage is influenced heavily by the MSRB3 locus alongside breed polygenic modifiers.',
    classify: (a) =>
      a.includes('Er')
        ? { label: 'Upright / Prick Ears', swatch: '#0F766E', description: 'Firm auricular cartilage holds ears erect (Er_).' }
        : { label: 'Drop / Floppy Ears', swatch: '#64748B', description: 'Folded pendant ear carriage (er/er).' },
  });

  const coatTrait = makeSimpleTrait({
    id: 'dog-coat',
    category: 'anatomy',
    name: 'Coat Length',
    geneSymbol: 'FGF5 (L)',
    chromosome: 'Chr 32',
    pattern: 'autosomal-recessive',
    paternal: sire.coatLength,
    maternal: dam.coatLength,
    dom: ['L', 'l'],
    bioNote: 'Recessive FGF5 variants (ll) extend the anagen hair growth phase, producing long feathered coats.',
    classify: (a) =>
      a.includes('L')
        ? { label: 'Short Coat', swatch: '#64748B', description: 'Standard smooth short coat (LL or Ll).' }
        : { label: 'Long Feathered Coat', swatch: '#0284C7', description: 'Long plush coat with feathered legs and tail (ll).' },
  });

  // Conditions: Merle / Double Merle, MDR1, DM, CDA
  const mCross = crossAutosomal(sire.merle, dam.merle, ['M', 'm']);
  let mmDouble = 0;
  let mmSingle = 0;
  let mmNone = 0;
  for (const r of mCross.distribution) {
    const cnt = (r.alleles[0] === 'M' ? 1 : 0) + (r.alleles[1] === 'M' ? 1 : 0);
    if (cnt === 2) mmDouble += r.probability;
    else if (cnt === 1) mmSingle += r.probability;
    else mmNone += r.probability;
  }
  const merleCond: ConditionPrediction = {
    id: 'dog-cond-merle',
    name: 'Double Merle Sensory Syndrome (Deafness & Blindness)',
    geneSymbol: 'PMEL / SILV (M)',
    chromosome: 'Chr 10',
    pattern: 'incomplete-dominant',
    affectedProbability: mmDouble,
    carrierProbability: mmSingle,
    unaffectedProbability: mmNone,
    lethalProbability: mmDouble > 0 ? mmDouble : undefined,
    severity: mmDouble > 0 ? 'critical' : mmSingle > 0 ? 'carrier' : 'none',
    symptoms: [
      'Double Merle (MM): severe melanocyte deficiency causing congenital sensorineural deafness (unilateral or bilateral)',
      'Ocular malformations: microphthalmia (small eyes), iris colobomas, starburst pupils, and partial or complete blindness',
      'Single Merle (Mm): mottled silver/marbled coat & heterochromia, generally healthy; note ee dogs can be hidden cryptic merles!',
    ],
    mechanism: 'Homozygous SINE insertion in PMEL disrupts embryonic melanocyte survival in the cochlea, eye, and skin.',
    clinicalGuidance:
      'NEVER breed Merle × Merle (Mm × Mm). Always DNA-test for cryptic merle before breeding herding or dappled breeds.',
    punnett: buildPunnettMatrix({
      id: 'dog-cond-merle',
      title: 'Merle / Double Merle (PMEL)',
      geneSymbol: 'M / m',
      chromosome: 'Chr 10',
      pattern: 'incomplete-dominant',
      paternalGametes: [...sire.merle],
      maternalGametes: [...dam.merle],
      cells: mCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'M' ? 1 : 0) + (c.alleles[1] === 'M' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'DOUBLE MERLE (MM)' : cnt === 1 ? 'Single Merle (Mm)' : 'Non-Merle (mm)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#0284C7' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'carrier' : 'none',
          };
        })
      ),
      summaryNote: `Double Merle MM (Critical): ${formatPercent(mmDouble)} · Single Merle Mm: ${formatPercent(mmSingle)} · Non-Merle mm: ${formatPercent(mmNone)}`,
    }),
  };

  const mdrCross = crossAutosomal(sire.mdr1, dam.mdr1, ['N', 'm']);
  let mdrAff = 0;
  let mdrCar = 0;
  let mdrClr = 0;
  for (const r of mdrCross.distribution) {
    const cnt = (r.alleles[0] === 'm' ? 1 : 0) + (r.alleles[1] === 'm' ? 1 : 0);
    if (cnt === 2) mdrAff += r.probability;
    else if (cnt === 1) mdrCar += r.probability;
    else mdrClr += r.probability;
  }
  const mdrCond: ConditionPrediction = {
    id: 'dog-cond-mdr1',
    name: 'MDR1 Multi-Drug Neurotoxicity',
    geneSymbol: 'ABCB1 (mdr1-1Δ)',
    chromosome: 'Chr 14',
    pattern: 'autosomal-recessive',
    affectedProbability: mdrAff,
    carrierProbability: mdrCar,
    unaffectedProbability: mdrClr,
    severity: mdrAff > 0 ? 'high' : mdrCar > 0 ? 'mild' : 'none',
    symptoms: [
      'Severe acute neurotoxicity (tremors, ataxia, blindness, seizures, coma) from standard doses of ivermectin, loperamide, acepromazine, or vincristine',
      'Heterozygous carriers (N/m) also exhibit reduced drug clearance and require veterinary dose adjustments',
    ],
    mechanism: '4-bp deletion in ABCB1 eliminates P-glycoprotein efflux pump function at the blood–brain barrier.',
    clinicalGuidance: 'Place an MDR1 medical alert on veterinary records; use MDR1-safe parasite preventatives.',
    punnett: buildPunnettMatrix({
      id: 'dog-cond-mdr1',
      title: 'MDR1 Drug Sensitivity (ABCB1)',
      geneSymbol: 'ABCB1',
      chromosome: 'Chr 14',
      pattern: 'autosomal-recessive',
      paternalGametes: [...sire.mdr1],
      maternalGametes: [...dam.mdr1],
      cells: mdrCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'm' ? 1 : 0) + (c.alleles[1] === 'm' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'Affected (mm)' : cnt === 1 ? 'Carrier (Nm)' : 'Clear (NN)',
            swatch: cnt === 2 ? '#DC2626' : cnt === 1 ? '#D97706' : '#0F766E',
            risk: cnt === 2 ? 'high' : cnt === 1 ? 'mild' : 'none',
          };
        })
      ),
      summaryNote: `Affected mm: ${formatPercent(mdrAff)} · Carrier Nm: ${formatPercent(mdrCar)} · Clear NN: ${formatPercent(mdrClr)}`,
    }),
  };

  const dmCross = crossAutosomal(sire.dm, dam.dm, ['N', 'd']);
  let dmAff = 0;
  let dmCar = 0;
  let dmClr = 0;
  for (const r of dmCross.distribution) {
    const cnt = (r.alleles[0] === 'd' ? 1 : 0) + (r.alleles[1] === 'd' ? 1 : 0);
    if (cnt === 2) dmAff += r.probability;
    else if (cnt === 1) dmCar += r.probability;
    else dmClr += r.probability;
  }
  const dmCond: ConditionPrediction = {
    id: 'dog-cond-dm',
    name: 'Degenerative Myelopathy (SOD1)',
    geneSymbol: 'SOD1',
    chromosome: 'Chr 31',
    pattern: 'autosomal-recessive',
    affectedProbability: dmAff,
    carrierProbability: dmCar,
    unaffectedProbability: dmClr,
    severity: dmAff > 0 ? 'high' : dmCar > 0 ? 'carrier' : 'none',
    symptoms: [
      'Adult-onset (typically 8+ years) progressive painless hind-limb ataxia and paw knuckling',
      'Gradual progression to paraplegia due to spinal cord white-matter axonal degeneration',
    ],
    mechanism: 'Recessive SOD1 missense mutation promotes misfolded protein toxicity in thoracolumbar spinal tracts.',
    clinicalGuidance: 'Pair carriers (N/d) only with DNA-clear (N/N) partners so no puppy is at risk of dd homozygosity.',
    punnett: buildPunnettMatrix({
      id: 'dog-cond-dm',
      title: 'Degenerative Myelopathy (SOD1)',
      geneSymbol: 'SOD1',
      chromosome: 'Chr 31',
      pattern: 'autosomal-recessive',
      paternalGametes: [...sire.dm],
      maternalGametes: [...dam.dm],
      cells: dmCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'd' ? 1 : 0) + (c.alleles[1] === 'd' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'At Risk (dd)' : cnt === 1 ? 'Carrier (Nd)' : 'Clear (NN)',
            swatch: cnt === 2 ? '#DC2626' : cnt === 1 ? '#D97706' : '#0F766E',
            risk: cnt === 2 ? 'high' : cnt === 1 ? 'carrier' : 'none',
          };
        })
      ),
      summaryNote: `At Risk dd: ${formatPercent(dmAff)} · Carrier Nd: ${formatPercent(dmCar)} · Clear NN: ${formatPercent(dmClr)}`,
    }),
  };

  // Color Dilution Alopecia from dd
  const dCross = crossAutosomal(sire.dilute, dam.dilute, ['D', 'd']);
  const cdaRisk = dCross.distribution.filter((r) => r.alleles[0] === 'd' && r.alleles[1] === 'd').reduce((s, r) => s + r.probability, 0);
  const cdaCond: ConditionPrediction = {
    id: 'dog-cond-cda',
    name: 'Color Dilution Alopecia (CDA) Susceptibility',
    geneSymbol: 'MLPH (dd)',
    chromosome: 'Chr 25',
    pattern: 'autosomal-recessive',
    affectedProbability: cdaRisk,
    carrierProbability: dCross.distribution.filter((r) => r.alleles.includes('D') && r.alleles.includes('d')).reduce((s, r) => s + r.probability, 0),
    unaffectedProbability: dCross.distribution.filter((r) => r.alleles[0] === 'D' && r.alleles[1] === 'D').reduce((s, r) => s + r.probability, 0),
    severity: cdaRisk > 0 ? 'mild' : 'none',
    symptoms: [
      'Progressive coat thinning, brittle hair shafts, and flaky dry skin in dilute blue/isabella coats',
      'Secondary bacterial folliculitis in susceptible breeds (e.g., Blue Dobermans)',
    ],
    mechanism: 'Macro-melanosome clumping in dd hair shafts weakens cuticle integrity, causing shaft fracture.',
    clinicalGuidance: 'Gentle moisturizing shampoos, omega-3 fatty acids, and dermatologic care if coat thinning develops.',
    punnett: buildPunnettMatrix({
      id: 'dog-cond-cda',
      title: 'Dilute Locus / CDA Risk (MLPH)',
      geneSymbol: 'D / d',
      chromosome: 'Chr 25',
      pattern: 'autosomal-recessive',
      paternalGametes: [...sire.dilute],
      maternalGametes: [...dam.dilute],
      cells: dCross.grid.map((r) =>
        r.map((c) => {
          const isDD = c.alleles[0] === 'd' && c.alleles[1] === 'd';
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: isDD ? 'Dilute (CDA Risk)' : 'Dense Coat',
            swatch: isDD ? '#6D7A8C' : '#0F766E',
            risk: isDD ? 'mild' : 'none',
          };
        })
      ),
      summaryNote: `Dilute dd (CDA Risk): ${formatPercent(cdaRisk)} · Dense D_: ${formatPercent(1 - cdaRisk)}`,
    }),
  };

  const alerts: ClinicalAlert[] = [];
  if (mmDouble > 0) {
    alerts.push({
      id: 'alert-dog-mm',
      level: 'critical',
      title: 'CRITICAL: Double Merle (MM) Deafness & Blindness Risk',
      probability: mmDouble,
      summary: `Breeding two Merle parents yields a ${formatPercent(mmDouble)} chance of Double Merle (MM) puppies with severe congenital deafness, microphthalmia, and blindness.`,
      recommendation: 'Do not pair two Merle dogs. Mate a Merle (Mm) exclusively with a DNA-confirmed non-merle (mm) partner.',
    });
  }
  if (mdrAff > 0) {
    alerts.push({
      id: 'alert-dog-mdr1',
      level: 'warning',
      title: 'MDR1 Drug Sensitivity (ABCB1) Affected Offspring',
      probability: mdrAff,
      summary: `${formatPercent(mdrAff)} of puppies will be homozygous mutant (mm) for ABCB1, causing life-threatening neurotoxicity to ivermectin and several veterinary drugs.`,
      recommendation: 'Perform cheek-swab MDR1 DNA screening on all puppies before first deworming.',
    });
  }
  if (dmAff > 0) {
    alerts.push({
      id: 'alert-dog-dm',
      level: 'warning',
      title: 'Degenerative Myelopathy (SOD1) Risk',
      probability: dmAff,
      summary: `${formatPercent(dmAff)} of puppies inherit homozygous SOD1 (dd), elevating adult-onset spinal degeneration risk.`,
      recommendation: 'Avoid Carrier × Carrier crosses for SOD1.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-dog-clear',
      level: 'info',
      title: 'Low High-Severity Canine Genetic Risk',
      summary: 'No Double Merle (MM), homozygous MDR1, or Degenerative Myelopathy risks predicted for this pairing.',
      recommendation: 'Standard hip/elbow orthopedic scoring and routine veterinary care apply.',
    });
  }

  const traits = [ekTrait, bdTrait, agoutiTrait, earTrait, coatTrait];
  const conditions = [merleCond, mdrCond, dmCond, cdaCond];
  const mostLikelyOffspring = sampleAnimalOffspring('dog', sire, dam, 7771, 1, true);

  return {
    mode: 'animal',
    speciesId: 'dog',
    speciesTitle: meta.title,
    scientificName: meta.scientificName,
    chromosomeInfo: meta.chromosomeInfo,
    gestationPeriod: meta.gestationPeriod,
    typicalOffspringCount: meta.typicalOffspringCount,
    traits,
    conditions,
    alerts,
    mostLikelyOffspring,
    allPunnetts: [...traits.map((t) => t.punnett), ...conditions.map((c) => c.punnett)],
  };
}

function simulateRabbitCross(sire: RabbitParentProfile, dam: RabbitParentProfile): CrossSimulationResult {
  const meta = ANIMAL_SPECIES_META.rabbit;

  const cTrait = makeSimpleTrait({
    id: 'rabbit-c',
    name: 'Color Depth / Himalayan / Albino',
    geneSymbol: 'TYR (C Series)',
    chromosome: 'Chr 1',
    pattern: 'epistatic',
    paternal: sire.cLocus,
    maternal: dam.cLocus,
    dom: ['C', 'cchd', 'ch', 'c'],
    bioNote: 'Dominance hierarchy: C (Full Color) > cchd (Chinchilla) > ch (Himalayan Pointed) > c (Ruby-Eyed White Albino).',
    classify: (a) => {
      if (a.includes('C')) return { label: 'Full Color (C_)', swatch: '#7C5A3C', description: 'Complete eumelanin and pheomelanin pigment synthesis.' };
      if (a.includes('cchd')) return { label: 'Chinchilla (cchd_)', swatch: '#969AA2', description: 'Removes yellow pheomelanin bands, leaving silver-pearl fur.' };
      if (a.includes('ch')) return { label: 'Himalayan Pointed (ch_)', swatch: '#EFECE6', description: 'Temperature-sensitive pigment on ears, nose, feet, and tail with ruby eyes.' };
      return { label: 'Ruby-Eyed White Albino (cc)', swatch: '#FAF8F5', description: 'Complete tyrosinase absence; masks all other color loci.' };
    },
  });

  const agoutiTrait = makeSimpleTrait({
    id: 'rabbit-agouti',
    name: 'Agouti / Otter / Self Pattern',
    geneSymbol: 'ASIP (A)',
    chromosome: 'Chr 4',
    pattern: 'autosomal-dominant',
    paternal: sire.agouti,
    maternal: dam.agouti,
    dom: ['A', 'at', 'a'],
    bioNote: 'A (banded Chestnut Agouti) > at (Otter/Tan belly) > a (solid Self coat).',
    classify: (a) => {
      if (a.includes('A')) return { label: 'Agouti (Banded)', swatch: '#856B4E', description: 'Wild-type banded hair shafts with pale underside and eye rings.' };
      if (a.includes('at')) return { label: 'Otter / Tan Pattern', swatch: '#594230', description: 'Solid dorsal coat with cream/tan belly, nape, and nostrils.' };
      return { label: 'Self / Solid Coat', swatch: '#2B2B30', description: 'Uniform single-tone pigment across entire body (aa).' };
    },
  });

  const bdCross = crossTwoLocus(sire.brown, sire.dilute, dam.brown, dam.dilute, ['B', 'b'], ['D', 'd']);
  const bdMap = new Map<string, TraitOutcome>();
  const classifyBD = (b: AllelePair, d: AllelePair) => {
    const hasB = b.includes('B');
    const hasD = d.includes('D');
    if (hasB && hasD) return { label: 'Black', swatch: '#2B2B30', desc: 'Dense black base (B_ D_).' };
    if (hasB && !hasD) return { label: 'Blue', swatch: '#6E7C8F', desc: 'Diluted slate-blue base (B_ dd).' };
    if (!hasB && hasD) return { label: 'Chocolate', swatch: '#66402B', desc: 'Warm rich brown base (bb D_).' };
    return { label: 'Lilac', swatch: '#A597A5', desc: 'Soft dove-gray pink-tinted dilute brown (bb dd).' };
  };
  const bdCells: PunnettCell[][] = bdCross.cells.map((r) =>
    r.map((c) => {
      const info = classifyBD(c.locus1, c.locus2);
      const ex = bdMap.get(info.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(c.genotype)) ex.genotypes.push(c.genotype);
      } else {
        bdMap.set(info.label, { label: info.label, probability: 1 / 16, swatch: info.swatch, genotypes: [c.genotype], description: info.desc });
      }
      return { paternalGamete: c.paternalGamete, maternalGamete: c.maternalGamete, genotype: c.genotype, phenotype: info.label, swatch: info.swatch };
    })
  );
  const bdTrait: TraitPrediction = {
    id: 'rabbit-bd',
    category: 'physical',
    name: 'Base Color & Dilution',
    geneSymbol: 'TYRP1 (B) + MLPH (D)',
    chromosome: 'Autosomal',
    pattern: 'epistatic',
    outcomes: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability),
    punnett: buildPunnettMatrix({
      id: 'rabbit-bd',
      title: 'Rabbit Base × Dilution (B × D)',
      geneSymbol: 'B + D',
      chromosome: 'Autosomal',
      pattern: 'epistatic',
      paternalGametes: bdCross.paternalGametes,
      maternalGametes: bdCross.maternalGametes,
      cells: bdCells,
      summaryNote: Array.from(bdMap.values()).sort((a, b) => b.probability - a.probability).map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: 'Classic dihybrid coat shading yielding Black, Blue, Chocolate, and Lilac.',
  };

  const earTrait = makeSimpleTrait({
    id: 'rabbit-ears',
    category: 'anatomy',
    name: 'Ear Carriage & Fur Texture',
    geneSymbol: 'Ear Crown (Lp)',
    chromosome: 'Autosomal',
    pattern: 'autosomal-recessive',
    paternal: sire.earType,
    maternal: dam.earType,
    dom: ['Lp', 'lp'],
    bioNote: 'Lop-eared crown morphology behaves recessively in crosses with upright-eared rabbits.',
    classify: (a) =>
      a.includes('Lp')
        ? { label: 'Upright Ears', swatch: '#0F766E', description: 'Vertical erect rabbit ears (Lp_).' }
        : { label: 'Lop Ears', swatch: '#0284C7', description: 'Pendant hanging lop ears (lp/lp).' },
  });

  const rexTrait = makeSimpleTrait({
    id: 'rabbit-rex',
    category: 'anatomy',
    name: 'Rex Plush Fur',
    geneSymbol: 'LIPH (R)',
    chromosome: 'Chr 14',
    pattern: 'autosomal-recessive',
    paternal: sire.rexFur,
    maternal: dam.rexFur,
    dom: ['R', 'r'],
    bioNote: 'Homozygous LIPH mutation (rr) shortens guard hairs to undercoat height, creating plush velvet Rex fur.',
    classify: (a) =>
      a.includes('R')
        ? { label: 'Standard Flyback Coat', swatch: '#64748B', description: 'Normal guard hair + undercoat structure (R_).' }
        : { label: 'Velvet Plush Rex Coat', swatch: '#8B5CF6', description: 'Dense vertical plush velvet coat (rr).' },
  });

  // Conditions: Dwarf Peanut (DwDw) & English Spot Megacolon (EnEn)
  const dwCross = crossAutosomal(sire.dwarf, dam.dwarf, ['Dw', 'dw']);
  let peanutProb = 0;
  let trueDwarfProb = 0;
  let stdProb = 0;
  for (const r of dwCross.distribution) {
    const cnt = (r.alleles[0] === 'Dw' ? 1 : 0) + (r.alleles[1] === 'Dw' ? 1 : 0);
    if (cnt === 2) peanutProb += r.probability;
    else if (cnt === 1) trueDwarfProb += r.probability;
    else stdProb += r.probability;
  }
  const dwarfCond: ConditionPrediction = {
    id: 'rabbit-cond-peanut',
    name: 'Homozygous Dwarf "Peanut" Lethal Syndrome',
    geneSymbol: 'HMGA2 (Dw)',
    chromosome: 'Chr 4',
    pattern: 'incomplete-dominant',
    affectedProbability: peanutProb,
    carrierProbability: trueDwarfProb,
    unaffectedProbability: stdProb,
    lethalProbability: peanutProb > 0 ? peanutProb : undefined,
    severity: peanutProb > 0 ? 'critical' : trueDwarfProb > 0 ? 'carrier' : 'none',
    symptoms: [
      'Homozygous Dw/Dw ("Peanut"): severe intrauterine growth restriction, tiny pinched hindquarters, domed skull, inability to nurse',
      'Fatal within 1–5 days post-birth (100% lethal homozygote)',
      'Heterozygous Dw/dw: healthy compact True Dwarf; dw/dw: larger False Dwarf',
    ],
    mechanism: 'Homozygous deletion of HMGA2 halts essential embryonic somatic growth pathways.',
    clinicalGuidance:
      'Pairing True Dwarf (Dw/dw) × False Dwarf (dw/dw) yields 50% True Dwarfs with ZERO lethal peanuts!',
    punnett: buildPunnettMatrix({
      id: 'rabbit-cond-peanut',
      title: 'True Dwarfing & Peanut Lethality (HMGA2)',
      geneSymbol: 'Dw / dw',
      chromosome: 'Chr 4',
      pattern: 'incomplete-dominant',
      paternalGametes: [...sire.dwarf],
      maternalGametes: [...dam.dwarf],
      cells: dwCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'Dw' ? 1 : 0) + (c.alleles[1] === 'Dw' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'LETHAL PEANUT (DwDw)' : cnt === 1 ? 'True Dwarf (Dwdw)' : 'Standard (dwdw)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#0284C7' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'carrier' : 'none',
          };
        })
      ),
      summaryNote: `Lethal Peanut DwDw: ${formatPercent(peanutProb)} · True Dwarf Dwdw: ${formatPercent(trueDwarfProb)} · Standard dwdw: ${formatPercent(stdProb)}`,
    }),
  };

  const enCross = crossAutosomal(sire.englishSpot, dam.englishSpot, ['En', 'en']);
  let charlieProb = 0;
  let brokenProb = 0;
  let solidProb = 0;
  for (const r of enCross.distribution) {
    const cnt = (r.alleles[0] === 'En' ? 1 : 0) + (r.alleles[1] === 'En' ? 1 : 0);
    if (cnt === 2) charlieProb += r.probability;
    else if (cnt === 1) brokenProb += r.probability;
    else solidProb += r.probability;
  }
  const megacolonCond: ConditionPrediction = {
    id: 'rabbit-cond-megacolon',
    name: 'Rabbit Megacolon Syndrome ("Charlie" En/En)',
    geneSymbol: 'KIT (En)',
    chromosome: 'Chr 15',
    pattern: 'incomplete-dominant',
    affectedProbability: charlieProb,
    carrierProbability: brokenProb,
    unaffectedProbability: solidProb,
    severity: charlieProb > 0 ? 'critical' : brokenProb > 0 ? 'carrier' : 'none',
    symptoms: [
      'Homozygous En/En ("Charlie"): predominantly white coat with minimal markings + congenital colonic agangliosis',
      'Chronic abnormal giant oval fecal pellets, alternating diarrhea/constipation, recurrent life-threatening GI stasis',
      'Heterozygous En/en produces healthy, attractive Broken-Spotted rabbits without megacolon',
    ],
    mechanism: 'Homozygous KIT mutation impairs neural crest ganglion innervation of the cecum and ascending colon.',
    clinicalGuidance: 'Pair Broken (En/en) × Solid (en/en) to obtain 50% Broken kits with ZERO Megacolon risk.',
    punnett: buildPunnettMatrix({
      id: 'rabbit-cond-megacolon',
      title: 'English Spotting & Megacolon (KIT)',
      geneSymbol: 'En / en',
      chromosome: 'Chr 15',
      pattern: 'incomplete-dominant',
      paternalGametes: [...sire.englishSpot],
      maternalGametes: [...dam.englishSpot],
      cells: enCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'En' ? 1 : 0) + (c.alleles[1] === 'En' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'MEGACOLON CHARLIE (EnEn)' : cnt === 1 ? 'Healthy Broken (Enen)' : 'Solid (enen)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#0284C7' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'carrier' : 'none',
          };
        })
      ),
      summaryNote: `Megacolon EnEn: ${formatPercent(charlieProb)} · Healthy Broken Enen: ${formatPercent(brokenProb)} · Solid enen: ${formatPercent(solidProb)}`,
    }),
  };

  const alerts: ClinicalAlert[] = [];
  if (peanutProb > 0) {
    alerts.push({
      id: 'alert-rabbit-peanut',
      level: 'critical',
      title: 'Lethal "Peanut" Dwarfism Alert (Dw/Dw)',
      probability: peanutProb,
      summary: `Mating two True Dwarfs (Dw/dw × Dw/dw) produces a ${formatPercent(peanutProb)} chance of homozygous Dw/Dw lethal kits that cannot survive beyond days.`,
      recommendation: 'Breed True Dwarf (Dw/dw) to False Dwarf (dw/dw) instead to eliminate neonatal mortality.',
    });
  }
  if (charlieProb > 0) {
    alerts.push({
      id: 'alert-rabbit-megacolon',
      level: 'critical',
      title: 'Rabbit Megacolon Syndrome Alert (En/En Charlie)',
      probability: charlieProb,
      summary: `Pairing two Broken-Spotted rabbits gives a ${formatPercent(charlieProb)} risk of homozygous En/En kits with congenital enteric agangliosis (Megacolon).`,
      recommendation: 'Breed Broken (En/en) exclusively with Solid (en/en) rabbits.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-rabbit-clear',
      level: 'info',
      title: 'Healthy Lagomorph Cross Profile',
      summary: 'No lethal Peanut (Dw/Dw) or Megacolon (En/En) homozygote risks predicted in this pairing.',
      recommendation: 'Provide unlimited timothy hay, fresh water, and safe nesting material.',
    });
  }

  const traits = [cTrait, agoutiTrait, bdTrait, earTrait, rexTrait];
  const conditions = [dwarfCond, megacolonCond];
  const mostLikelyOffspring = sampleAnimalOffspring('rabbit', sire, dam, 3319, 1, true);

  return {
    mode: 'animal',
    speciesId: 'rabbit',
    speciesTitle: meta.title,
    scientificName: meta.scientificName,
    chromosomeInfo: meta.chromosomeInfo,
    gestationPeriod: meta.gestationPeriod,
    typicalOffspringCount: meta.typicalOffspringCount,
    traits,
    conditions,
    alerts,
    mostLikelyOffspring,
    allPunnetts: [...traits.map((t) => t.punnett), ...conditions.map((c) => c.punnett)],
  };
}

function simulateHorseCross(sire: HorseParentProfile, dam: HorseParentProfile): CrossSimulationResult {
  const meta = ANIMAL_SPECIES_META.horse;

  // 1. Extension × Agouti base coat
  const eaCross = crossTwoLocus(sire.extension, sire.agouti, dam.extension, dam.agouti, ['E', 'e'], ['A', 'a']);
  const eaMap = new Map<string, TraitOutcome>();
  const classifyEA = (e: AllelePair, a: AllelePair) => {
    if (e[0] === 'e' && e[1] === 'e') return { label: 'Chestnut / Sorrel Base (ee)', swatch: '#9E4C24', desc: 'Red pheomelanin base coat (masks Agouti).' };
    if (a.includes('A')) return { label: 'Bay Base (E_ A_)', swatch: '#844222', desc: 'Reddish-brown body with black mane, tail, ear tips, and lower legs.' };
    return { label: 'True Black Base (E_ aa)', swatch: '#222226', desc: 'Uniform black eumelanin across coat and points.' };
  };
  const eaCells: PunnettCell[][] = eaCross.cells.map((r) =>
    r.map((c) => {
      const info = classifyEA(c.locus1, c.locus2);
      const ex = eaMap.get(info.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(c.genotype)) ex.genotypes.push(c.genotype);
      } else {
        eaMap.set(info.label, { label: info.label, probability: 1 / 16, swatch: info.swatch, genotypes: [c.genotype], description: info.desc });
      }
      return { paternalGamete: c.paternalGamete, maternalGamete: c.maternalGamete, genotype: c.genotype, phenotype: info.label, swatch: info.swatch };
    })
  );
  const eaTrait: TraitPrediction = {
    id: 'horse-ea',
    category: 'physical',
    name: 'Base Coat (Bay / Black / Chestnut)',
    geneSymbol: 'MC1R (E) + ASIP (A)',
    chromosome: 'Chr 3 & Chr 22',
    pattern: 'epistatic',
    outcomes: Array.from(eaMap.values()).sort((a, b) => b.probability - a.probability),
    punnett: buildPunnettMatrix({
      id: 'horse-ea',
      title: 'Equine Extension × Agouti (E × A)',
      geneSymbol: 'E + A',
      chromosome: 'Chr 3 & 22',
      pattern: 'epistatic',
      paternalGametes: eaCross.paternalGametes,
      maternalGametes: eaCross.maternalGametes,
      cells: eaCells,
      summaryNote: Array.from(eaMap.values()).sort((a, b) => b.probability - a.probability).map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote: 'Extension (E) enables black pigment; Agouti (A) restricts black to points (Bay), while ee creates Chestnut regardless of A.',
  };

  // 2. Cream Dilution (Cr/cr)
  const creamTrait = makeSimpleTrait({
    id: 'horse-cream',
    name: 'Cream Dilution (Palomino / Buckskin / Cremello)',
    geneSymbol: 'SLC45A2 (Cr)',
    chromosome: 'Chr 21',
    pattern: 'incomplete-dominant',
    paternal: sire.cream,
    maternal: dam.cream,
    dom: ['Cr', 'cr'],
    bioNote: 'Incomplete dominant dose effect: 1 copy turns Chestnut→Palomino and Bay→Buckskin; 2 copies produce blue-eyed Cremello/Perlino.',
    classify: (a) => {
      const cnt = (a[0] === 'Cr' ? 1 : 0) + (a[1] === 'Cr' ? 1 : 0);
      if (cnt === 2) return { label: 'Double Cream (Cremello / Perlino)', swatch: '#F6EFE0', description: 'Ivory/cream coat, pink skin, and bright blue eyes (Cr/Cr).' };
      if (cnt === 1) return { label: 'Single Cream (Palomino / Buckskin / Smoky)', swatch: '#D9AA5B', description: 'Golden coat dilution preserving dark points on bay base (Cr/cr).' };
      return { label: 'No Cream Dilution', swatch: '#844222', description: 'Unmodified base coat intensity (cr/cr).' };
    },
  });

  const tobianoTrait = makeSimpleTrait({
    id: 'horse-tobiano',
    name: 'Tobiano Pinto Spotting',
    geneSymbol: 'KIT Inversion (To)',
    chromosome: 'Chr 3',
    pattern: 'autosomal-dominant',
    paternal: sire.tobiano,
    maternal: dam.tobiano,
    dom: ['To', 'to'],
    bioNote: 'Dominant KIT regulatory inversion produces crisp white stockings and dorsal white patches without lethal homozygosity.',
    classify: (a) =>
      a.includes('To')
        ? { label: 'Tobiano Pinto (To_)', swatch: '#E2E8F0', description: 'Smooth-edged white patches crossing the back and white lower legs.' }
        : { label: 'Non-Tobiano (to/to)', swatch: '#64748B', description: 'No Tobiano pinto spotting.' },
  });

  // Conditions: OLWS (OO), Gray Melanoma (G), HYPP (H)
  const overoCross = crossAutosomal(sire.frameOvero, dam.frameOvero, ['O', 'n']);
  let olwsProb = 0;
  let frameProb = 0;
  let nonOveroProb = 0;
  for (const r of overoCross.distribution) {
    const cnt = (r.alleles[0] === 'O' ? 1 : 0) + (r.alleles[1] === 'O' ? 1 : 0);
    if (cnt === 2) olwsProb += r.probability;
    else if (cnt === 1) frameProb += r.probability;
    else nonOveroProb += r.probability;
  }
  const olwsCond: ConditionPrediction = {
    id: 'horse-cond-olws',
    name: 'Lethal White Overo Syndrome (OLWS)',
    geneSymbol: 'EDNRB (O)',
    chromosome: 'Chr 17',
    pattern: 'incomplete-dominant',
    affectedProbability: olwsProb,
    carrierProbability: frameProb,
    unaffectedProbability: nonOveroProb,
    lethalProbability: olwsProb > 0 ? olwsProb : undefined,
    severity: olwsProb > 0 ? 'critical' : frameProb > 0 ? 'carrier' : 'none',
    symptoms: [
      'Homozygous O/O foal: born completely white with blue eyes and congenital intestinal agangliosis (missing enteric nerves)',
      'Severe, untreatable impaction colic develops within 12–24 hours of birth; 100% fatal without humane euthanasia',
      'Heterozygous O/n horses are healthy Frame Overos (though some solid-looking horses can be cryptic carriers)',
    ],
    mechanism: 'Dinucleotide Ile118Lys mutation in Endothelin Receptor Type B blocks enteric neuron & melanoblast migration.',
    clinicalGuidance:
      'NEVER breed two Frame Overo carriers (O/n × O/n). Always run EDNRB DNA testing on Paint/Quarter Horse stock before mating.',
    punnett: buildPunnettMatrix({
      id: 'horse-cond-olws',
      title: 'Frame Overo & OLWS (EDNRB)',
      geneSymbol: 'O / n',
      chromosome: 'Chr 17',
      pattern: 'incomplete-dominant',
      paternalGametes: [...sire.frameOvero],
      maternalGametes: [...dam.frameOvero],
      cells: overoCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'O' ? 1 : 0) + (c.alleles[1] === 'O' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'LETHAL WHITE (OO)' : cnt === 1 ? 'Frame Overo (On)' : 'Non-Frame (nn)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#0284C7' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'carrier' : 'none',
          };
        })
      ),
      summaryNote: `Lethal White OO: ${formatPercent(olwsProb)} · Healthy Frame Overo On: ${formatPercent(frameProb)} · Non-Frame nn: ${formatPercent(nonOveroProb)}`,
    }),
  };

  const grayCross = crossAutosomal(sire.gray, dam.gray, ['G', 'g']);
  const grayProb = grayCross.distribution.filter((r) => r.alleles.includes('G')).reduce((s, r) => s + r.probability, 0);
  const grayCond: ConditionPrediction = {
    id: 'horse-cond-gray',
    name: 'Equine Graying & Dermal Melanoma Susceptibility',
    geneSymbol: 'STX17 (G)',
    chromosome: 'Chr 25',
    pattern: 'autosomal-dominant',
    affectedProbability: grayProb,
    carrierProbability: 0,
    unaffectedProbability: 1 - grayProb,
    severity: grayProb > 0 ? 'moderate' : 'none',
    symptoms: [
      'Foal born fully colored, progressively graying to silver-white by age 6–10',
      '70–80% of gray horses over age 15 develop dermal melanomas (commonly beneath tail dock, perineum, parotid region)',
      'Homozygous GG grays faster and carries higher melanoma burden than heterozygous Gg',
    ],
    mechanism: '4.6-kb duplication in STX17 upregulates melanocyte proliferation, exhausting follicular stem cells while predisposing to benign/malignant dermal melanomas.',
    clinicalGuidance: 'Routine veterinary inspection beneath the tail dock and throatlatch from age 6 onward.',
    punnett: buildPunnettMatrix({
      id: 'horse-cond-gray',
      title: 'Dominant Gray / Melanoma Risk (STX17)',
      geneSymbol: 'G / g',
      chromosome: 'Chr 25',
      pattern: 'autosomal-dominant',
      paternalGametes: [...sire.gray],
      maternalGametes: [...dam.gray],
      cells: grayCross.grid.map((r) =>
        r.map((c) => {
          const hasG = c.alleles.includes('G');
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: hasG ? 'Gray (Melanoma Risk)' : 'Non-Gray (gg)',
            swatch: hasG ? '#CBD5E1' : '#0F766E',
            risk: hasG ? 'moderate' : 'none',
          };
        })
      ),
      summaryNote: `Gray (Melanoma Risk): ${formatPercent(grayProb)} · Non-Gray: ${formatPercent(1 - grayProb)}`,
    }),
  };

  const hyppCross = crossAutosomal(sire.hypp, dam.hypp, ['H', 'n']);
  let hyppHom = 0;
  let hyppHet = 0;
  let hyppClr = 0;
  for (const r of hyppCross.distribution) {
    const cnt = (r.alleles[0] === 'H' ? 1 : 0) + (r.alleles[1] === 'H' ? 1 : 0);
    if (cnt === 2) hyppHom += r.probability;
    else if (cnt === 1) hyppHet += r.probability;
    else hyppClr += r.probability;
  }
  const hyppCond: ConditionPrediction = {
    id: 'horse-cond-hypp',
    name: 'Hyperkalemic Periodic Paralysis (HYPP)',
    geneSymbol: 'SCN4A (H)',
    chromosome: 'Chr 11',
    pattern: 'autosomal-dominant',
    affectedProbability: hyppHet + hyppHom,
    carrierProbability: 0,
    unaffectedProbability: hyppClr,
    severity: hyppHom > 0 ? 'critical' : hyppHet > 0 ? 'high' : 'none',
    symptoms: [
      'Episodic skeletal muscle trembling, fasciculations, weakness, and involuntary collapse',
      'Laryngeal stridor / airway obstruction in severe hyperkalemic attacks (especially homozygous H/H)',
      'Triggered by high-potassium feeds (alfalfa, molasses) or sudden fasting/stress',
    ],
    mechanism: 'Dominant point mutation in skeletal-muscle voltage-gated sodium channel SCN4A causes leaky sodium influx and hyperkalemia.',
    clinicalGuidance: 'Low-potassium forage management (timothy/oat hay), regular turnout, and avoiding H/H breedings.',
    punnett: buildPunnettMatrix({
      id: 'horse-cond-hypp',
      title: 'HYPP Sodium Channelopathy (SCN4A)',
      geneSymbol: 'H / n',
      chromosome: 'Chr 11',
      pattern: 'autosomal-dominant',
      paternalGametes: [...sire.hypp],
      maternalGametes: [...dam.hypp],
      cells: hyppCross.grid.map((r) =>
        r.map((c) => {
          const cnt = (c.alleles[0] === 'H' ? 1 : 0) + (c.alleles[1] === 'H' ? 1 : 0);
          return {
            paternalGamete: c.paternalGamete,
            maternalGamete: c.maternalGamete,
            genotype: c.genotype,
            phenotype: cnt === 2 ? 'Severe HYPP (HH)' : cnt === 1 ? 'HYPP Affected (Hn)' : 'Clear (nn)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#DC2626' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'high' : 'none',
          };
        })
      ),
      summaryNote: `Severe HH: ${formatPercent(hyppHom)} · Affected Hn: ${formatPercent(hyppHet)} · Clear nn: ${formatPercent(hyppClr)}`,
    }),
  };

  const alerts: ClinicalAlert[] = [];
  if (olwsProb > 0) {
    alerts.push({
      id: 'alert-horse-olws',
      level: 'critical',
      title: 'CRITICAL: Lethal White Overo Syndrome (OLWS — O/O)',
      probability: olwsProb,
      summary: `Breeding two Frame Overo carriers (O/n × O/n) produces a ${formatPercent(olwsProb)} chance of an O/O foal with fatal congenital intestinal agangliosis.`,
      recommendation: 'Never cross O/n × O/n. Pair Frame Overo horses only with DNA-tested n/n partners.',
    });
  }
  if (hyppHom > 0 || hyppHet > 0) {
    alerts.push({
      id: 'alert-horse-hypp',
      level: hyppHom > 0 ? 'critical' : 'warning',
      title: 'HYPP Muscle Disorder Risk (SCN4A)',
      probability: hyppHom + hyppHet,
      summary: `${formatPercent(hyppHom + hyppHet)} probability of inheriting dominant HYPP sodium channel dysfunction.`,
      recommendation: 'Manage diet strictly for low potassium and test foal DNA prior to training.',
    });
  }
  if (grayProb > 0) {
    alerts.push({
      id: 'alert-horse-gray',
      level: 'info',
      title: 'Dominant Gray (STX17) Progressive Graying & Melanoma Note',
      probability: grayProb,
      summary: `${formatPercent(grayProb)} chance foal inherits Gray (G), gradually lightening to white with elevated senior melanoma risk.`,
      recommendation: 'Schedule periodic veterinary skin checks as the horse matures.',
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-horse-clear',
      level: 'info',
      title: 'Low-Risk Equine Genetic Cross',
      summary: 'No OLWS lethal white or HYPP channelopathy risks detected in this stallion × mare pairing.',
      recommendation: 'Standard equine prenatal nutrition and veterinary care apply.',
    });
  }

  const traits = [eaTrait, creamTrait, tobianoTrait];
  const conditions = [olwsCond, hyppCond, grayCond];
  const mostLikelyOffspring = sampleAnimalOffspring('horse', sire, dam, 9912, 1, true);

  return {
    mode: 'animal',
    speciesId: 'horse',
    speciesTitle: meta.title,
    scientificName: meta.scientificName,
    chromosomeInfo: meta.chromosomeInfo,
    gestationPeriod: meta.gestationPeriod,
    typicalOffspringCount: meta.typicalOffspringCount,
    traits,
    conditions,
    alerts,
    mostLikelyOffspring,
    allPunnetts: [...traits.map((t) => t.punnett), ...conditions.map((c) => c.punnett)],
  };
}

export function simulateAnimalCross<S extends AnimalSpeciesId>(
  species: S,
  sire: AnimalParentProfileMap[S],
  dam: AnimalParentProfileMap[S]
): CrossSimulationResult {
  if (species === 'cat') return simulateCatCross(sire as CatParentProfile, dam as CatParentProfile);
  if (species === 'dog') return simulateDogCross(sire as DogParentProfile, dam as DogParentProfile);
  if (species === 'rabbit') return simulateRabbitCross(sire as RabbitParentProfile, dam as RabbitParentProfile);
  return simulateHorseCross(sire as HorseParentProfile, dam as HorseParentProfile);
}

// =============================================================================
// MONTE CARLO MEIOSIS OFFSPRING SAMPLER FOR ANIMALS
// =============================================================================

export function sampleAnimalOffspring<S extends AnimalSpeciesId>(
  species: S,
  sire: AnimalParentProfileMap[S],
  dam: AnimalParentProfileMap[S],
  seed: number,
  indexLabel = 1,
  preferModal = false
): SimulatedOffspring {
  const rng = createSeededRng(seed);
  const sex: Sex = preferModal ? 'female' : rng() < 0.5 ? 'male' : 'female';
  const meta = ANIMAL_SPECIES_META[species];
  const labelPrefix = preferModal ? `Representative ${meta.offspringTerm}` : `${meta.offspringTerm} #${indexLabel} (${sex === 'male' ? '♂' : '♀'})`;

  const pickPair = (p: AllelePair, m: AllelePair, dom: readonly string[]): AllelePair => {
    if (preferModal) {
      return crossAutosomal(p, m, dom).distribution.sort((a, b) => b.probability - a.probability)[0]?.alleles ?? [dom[0]!, dom[0]!];
    }
    return sampleAutosomalPair(p, m, dom, rng);
  };

  if (species === 'cat') {
    const s = sire as CatParentProfile;
    const d = dam as CatParentProfile;
    const child: CatParentProfile = {
      name: labelPrefix,
      sex,
      orange: preferModal
        ? [s.orange[0], d.orange[0]]
        : sampleXLinkedPair([s.orange[0], 'Y'], d.orange, sex, ['O', 'o'], rng),
      baseColor: pickPair(s.baseColor, d.baseColor, ['B', 'b', 'b1']),
      dilute: pickPair(s.dilute, d.dilute, ['D', 'd']),
      agouti: pickPair(s.agouti, d.agouti, ['A', 'a']),
      colorpoint: pickPair(s.colorpoint, d.colorpoint, ['C', 'cb', 'cs']),
      whiteSpotting: pickPair(s.whiteSpotting, d.whiteSpotting, ['S', 's']),
      dominantWhite: pickPair(s.dominantWhite, d.dominantWhite, ['W', 'w']),
      coatLength: pickPair(s.coatLength, d.coatLength, ['L', 'l']),
      scottishFold: pickPair(s.scottishFold, d.scottishFold, ['Fd', 'fd']),
      pkd1: pickPair(s.pkd1, d.pkd1, ['P', 'p']),
      polydactyly: pickPair(s.polydactyly, d.polydactyly, ['Pd', 'pd']),
    };
    const app = resolveCatAppearance(child);
    const findings: OffspringHealthFinding[] = [];
    const fdCount = (child.scottishFold[0] === 'Fd' ? 1 : 0) + (child.scottishFold[1] === 'Fd' ? 1 : 0);
    if (fdCount === 2) {
      findings.push({ name: 'Scottish Fold OCD', status: 'Severe / Lethal', risk: 'critical', genotype: 'Fd/Fd', symptoms: ['Severe crippling osteochondrodysplasia & bone fusion'] });
    } else if (fdCount === 1) {
      findings.push({ name: 'Scottish Fold OCD', status: 'Affected', risk: 'moderate', genotype: 'Fd/fd', symptoms: ['Folded ears with mild–moderate cartilage arthritis risk'] });
    }
    const pkdCount = (child.pkd1[0] === 'P' ? 1 : 0) + (child.pkd1[1] === 'P' ? 1 : 0);
    if (pkdCount === 2) {
      findings.push({ name: 'PKD1 Renal Disease', status: 'Severe / Lethal', risk: 'critical', genotype: 'P/P', symptoms: ['Embryonic lethal homozygote in utero'] });
    } else if (pkdCount === 1) {
      findings.push({ name: 'PKD1 Renal Disease', status: 'Affected', risk: 'high', genotype: 'P/p', symptoms: ['Progressive adult bilateral kidney cysts'] });
    }
    if (child.dominantWhite.includes('W')) {
      findings.push({ name: 'Dominant White Deafness', status: 'Affected', risk: 'moderate', genotype: canonicalPair(child.dominantWhite[0], child.dominantWhite[1], ['W', 'w']), symptoms: ['Elevated congenital sensorineural deafness risk'] });
    }
    if (child.polydactyly.includes('Pd')) {
      findings.push({ name: 'Polydactyly', status: 'Affected', risk: 'mild', genotype: canonicalPair(child.polydactyly[0], child.polydactyly[1], ['Pd', 'pd']), symptoms: ['Extra toes (benign variant)'] });
    }

    const summary: OffspringTraitSummary[] = [
      { label: 'Coat Phenotype', value: app.label, genotype: `${child.sex === 'male' ? `X^${child.orange[0]}Y` : `X^${child.orange[0]}X^${child.orange[1]}`} · ${canonicalPair(child.baseColor[0], child.baseColor[1], ['B', 'b', 'b1'])}`, swatch: app.primaryHex },
      { label: 'Dilution & Agouti', value: `${child.dilute.includes('D') ? 'Dense' : 'Dilute'} · ${child.agouti.includes('A') ? 'Tabby' : 'Solid'}`, genotype: `${canonicalPair(child.dilute[0], child.dilute[1], ['D', 'd'])} ${canonicalPair(child.agouti[0], child.agouti[1], ['A', 'a'])}` },
      { label: 'Coat & Ears', value: `${app.coatLength === 'long' ? 'Longhair' : 'Shorthair'} · ${app.earStyle === 'folded' ? 'Folded Ears' : 'Straight Ears'}`, genotype: `${canonicalPair(child.coatLength[0], child.coatLength[1], ['L', 'l'])} ${canonicalPair(child.scottishFold[0], child.scottishFold[1], ['Fd', 'fd'])}` },
    ];
    return { id: `cat-${seed}-${indexLabel}`, name: labelPrefix, sex, karyotype: sex === 'male' ? '38, XY' : '38, XX', physicalSummary: summary, healthFindings: findings, coatSummary: app.label, animalAppearance: app };
  }

  if (species === 'dog') {
    const s = sire as DogParentProfile;
    const d = dam as DogParentProfile;
    const child: DogParentProfile = {
      name: labelPrefix,
      sex,
      extension: pickPair(s.extension, d.extension, ['E', 'e']),
      kLocus: pickPair(s.kLocus, d.kLocus, ['KB', 'kbr', 'ky']),
      agouti: pickPair(s.agouti, d.agouti, ['Ay', 'at', 'a']),
      brown: pickPair(s.brown, d.brown, ['B', 'b']),
      dilute: pickPair(s.dilute, d.dilute, ['D', 'd']),
      merle: pickPair(s.merle, d.merle, ['M', 'm']),
      coatLength: pickPair(s.coatLength, d.coatLength, ['L', 'l']),
      earCarriage: pickPair(s.earCarriage, d.earCarriage, ['Er', 'er']),
      mdr1: pickPair(s.mdr1, d.mdr1, ['N', 'm']),
      dm: pickPair(s.dm, d.dm, ['N', 'd']),
    };
    const app = resolveDogAppearance(child);
    const findings: OffspringHealthFinding[] = [];
    const mCount = (child.merle[0] === 'M' ? 1 : 0) + (child.merle[1] === 'M' ? 1 : 0);
    if (mCount === 2) {
      findings.push({ name: 'Double Merle Sensory Syndrome', status: 'Severe / Lethal', risk: 'critical', genotype: 'M/M', symptoms: ['Congenital deafness', 'Microphthalmia / blindness'] });
    } else if (mCount === 1) {
      findings.push({ name: 'Single Merle (PMEL)', status: 'Carrier', risk: 'carrier', genotype: 'M/m', symptoms: ['Healthy dappled merle; do not breed to another merle'] });
    }
    const mdrCount = (child.mdr1[0] === 'm' ? 1 : 0) + (child.mdr1[1] === 'm' ? 1 : 0);
    if (mdrCount === 2) findings.push({ name: 'MDR1 Drug Neurotoxicity', status: 'Affected', risk: 'high', genotype: 'm/m', symptoms: ['Severe ivermectin / loperamide neurotoxicity'] });
    else if (mdrCount === 1) findings.push({ name: 'MDR1 Drug Sensitivity', status: 'Carrier', risk: 'mild', genotype: 'N/m', symptoms: ['Reduced P-glycoprotein drug tolerance'] });

    const dmCount = (child.dm[0] === 'd' ? 1 : 0) + (child.dm[1] === 'd' ? 1 : 0);
    if (dmCount === 2) findings.push({ name: 'Degenerative Myelopathy', status: 'Affected', risk: 'high', genotype: 'd/d', symptoms: ['Adult-onset progressive hind-limb ataxia'] });
    else if (dmCount === 1) findings.push({ name: 'Degenerative Myelopathy', status: 'Carrier', risk: 'carrier', genotype: 'N/d', symptoms: ['Asymptomatic carrier'] });

    if (child.dilute[0] === 'd' && child.dilute[1] === 'd') {
      findings.push({ name: 'Color Dilution Alopecia', status: 'Affected', risk: 'mild', genotype: 'd/d', symptoms: ['Coat thinning / dry skin susceptibility'] });
    }

    const summary: OffspringTraitSummary[] = [
      { label: 'Coat Phenotype', value: app.label, genotype: `${canonicalPair(child.extension[0], child.extension[1], ['E', 'e'])} ${canonicalPair(child.kLocus[0], child.kLocus[1], ['KB', 'kbr', 'ky'])} ${canonicalPair(child.merle[0], child.merle[1], ['M', 'm'])}`, swatch: app.primaryHex },
      { label: 'Pigment Loci', value: `${child.brown.includes('B') ? 'Black Eumelanin' : 'Chocolate/Liver'} · ${child.dilute.includes('D') ? 'Dense' : 'Dilute'}`, genotype: `${canonicalPair(child.brown[0], child.brown[1], ['B', 'b'])} ${canonicalPair(child.dilute[0], child.dilute[1], ['D', 'd'])}` },
      { label: 'Anatomy', value: `${app.coatLength === 'long' ? 'Long Coat' : 'Short Coat'} · ${app.earStyle === 'floppy' ? 'Floppy Ears' : 'Upright Ears'}`, genotype: `${canonicalPair(child.coatLength[0], child.coatLength[1], ['L', 'l'])} ${canonicalPair(child.earCarriage[0], child.earCarriage[1], ['Er', 'er'])}` },
    ];
    return { id: `dog-${seed}-${indexLabel}`, name: labelPrefix, sex, karyotype: sex === 'male' ? '78, XY' : '78, XX', physicalSummary: summary, healthFindings: findings, coatSummary: app.label, animalAppearance: app };
  }

  if (species === 'rabbit') {
    const s = sire as RabbitParentProfile;
    const d = dam as RabbitParentProfile;
    const child: RabbitParentProfile = {
      name: labelPrefix,
      sex,
      agouti: pickPair(s.agouti, d.agouti, ['A', 'at', 'a']),
      brown: pickPair(s.brown, d.brown, ['B', 'b']),
      cLocus: pickPair(s.cLocus, d.cLocus, ['C', 'cchd', 'ch', 'c']),
      dilute: pickPair(s.dilute, d.dilute, ['D', 'd']),
      dwarf: pickPair(s.dwarf, d.dwarf, ['Dw', 'dw']),
      englishSpot: pickPair(s.englishSpot, d.englishSpot, ['En', 'en']),
      rexFur: pickPair(s.rexFur, d.rexFur, ['R', 'r']),
      earType: pickPair(s.earType, d.earType, ['Lp', 'lp']),
    };
    const app = resolveRabbitAppearance(child);
    const findings: OffspringHealthFinding[] = [];
    const dwCount = (child.dwarf[0] === 'Dw' ? 1 : 0) + (child.dwarf[1] === 'Dw' ? 1 : 0);
    if (dwCount === 2) findings.push({ name: 'Lethal "Peanut" Dwarfism', status: 'Severe / Lethal', risk: 'critical', genotype: 'Dw/Dw', symptoms: ['Fatal neonatal growth failure (1–5 days survival)'] });
    else if (dwCount === 1) findings.push({ name: 'True Dwarf (HMGA2)', status: 'Carrier', risk: 'carrier', genotype: 'Dw/dw', symptoms: ['Healthy compact dwarf; pair only with dw/dw'] });

    const enCount = (child.englishSpot[0] === 'En' ? 1 : 0) + (child.englishSpot[1] === 'En' ? 1 : 0);
    if (enCount === 2) findings.push({ name: 'Rabbit Megacolon (Charlie)', status: 'Severe / Lethal', risk: 'critical', genotype: 'En/En', symptoms: ['Colonic agangliosis', 'Chronic GI stasis & misshapen stool'] });
    else if (enCount === 1) findings.push({ name: 'Broken Spotting (KIT)', status: 'Carrier', risk: 'carrier', genotype: 'En/en', symptoms: ['Healthy spotted coat; pair only with en/en'] });

    const summary: OffspringTraitSummary[] = [
      { label: 'Coat Phenotype', value: app.label, genotype: `${canonicalPair(child.cLocus[0], child.cLocus[1], ['C', 'cchd', 'ch', 'c'])} ${canonicalPair(child.agouti[0], child.agouti[1], ['A', 'at', 'a'])}`, swatch: app.primaryHex },
      { label: 'Size & Spotting', value: `${dwCount === 2 ? 'Peanut (Lethal)' : dwCount === 1 ? 'True Dwarf' : 'Standard'} · ${enCount === 2 ? 'Charlie' : enCount === 1 ? 'Broken' : 'Solid'}`, genotype: `${canonicalPair(child.dwarf[0], child.dwarf[1], ['Dw', 'dw'])} ${canonicalPair(child.englishSpot[0], child.englishSpot[1], ['En', 'en'])}` },
      { label: 'Fur & Ears', value: `${app.coatLength === 'rex' ? 'Plush Rex' : 'Standard Fur'} · ${app.earStyle === 'lop' ? 'Lop Ears' : 'Upright Ears'}`, genotype: `${canonicalPair(child.rexFur[0], child.rexFur[1], ['R', 'r'])} ${canonicalPair(child.earType[0], child.earType[1], ['Lp', 'lp'])}` },
    ];
    return { id: `rabbit-${seed}-${indexLabel}`, name: labelPrefix, sex, karyotype: sex === 'male' ? '44, XY' : '44, XX', physicalSummary: summary, healthFindings: findings, coatSummary: app.label, animalAppearance: app };
  }

  // Horse
  const s = sire as HorseParentProfile;
  const d = dam as HorseParentProfile;
  const child: HorseParentProfile = {
    name: labelPrefix,
    sex,
    extension: pickPair(s.extension, d.extension, ['E', 'e']),
    agouti: pickPair(s.agouti, d.agouti, ['A', 'a']),
    cream: pickPair(s.cream, d.cream, ['Cr', 'cr']),
    gray: pickPair(s.gray, d.gray, ['G', 'g']),
    tobiano: pickPair(s.tobiano, d.tobiano, ['To', 'to']),
    frameOvero: pickPair(s.frameOvero, d.frameOvero, ['O', 'n']),
    hypp: pickPair(s.hypp, d.hypp, ['H', 'n']),
  };
  const app = resolveHorseAppearance(child);
  const findings: OffspringHealthFinding[] = [];
  const oCount = (child.frameOvero[0] === 'O' ? 1 : 0) + (child.frameOvero[1] === 'O' ? 1 : 0);
  if (oCount === 2) findings.push({ name: 'Lethal White Overo (OLWS)', status: 'Severe / Lethal', risk: 'critical', genotype: 'O/O', symptoms: ['Congenital intestinal agangliosis', 'Fatal colic within 24–72h'] });
  else if (oCount === 1) findings.push({ name: 'Frame Overo Carrier (EDNRB)', status: 'Carrier', risk: 'carrier', genotype: 'O/n', symptoms: ['Healthy Frame Overo; never breed to another O/n'] });

  const hCount = (child.hypp[0] === 'H' ? 1 : 0) + (child.hypp[1] === 'H' ? 1 : 0);
  if (hCount > 0) findings.push({ name: 'HYPP (SCN4A)', status: hCount === 2 ? 'Severe / Lethal' : 'Affected', risk: hCount === 2 ? 'critical' : 'high', genotype: canonicalPair(child.hypp[0], child.hypp[1], ['H', 'n']), symptoms: ['Hyperkalemic muscle tremors & paralysis episodes'] });

  if (child.gray.includes('G')) findings.push({ name: 'Gray Dermal Melanoma Risk', status: 'Affected', risk: 'moderate', genotype: canonicalPair(child.gray[0], child.gray[1], ['G', 'g']), symptoms: ['Progressive silver graying', '70–80% senior dermal melanoma incidence'] });

  const summary: OffspringTraitSummary[] = [
    { label: 'Coat Phenotype', value: app.label, genotype: `${canonicalPair(child.extension[0], child.extension[1], ['E', 'e'])} ${canonicalPair(child.agouti[0], child.agouti[1], ['A', 'a'])} ${canonicalPair(child.cream[0], child.cream[1], ['Cr', 'cr'])}`, swatch: app.primaryHex },
    { label: 'Patterns', value: `${child.tobiano.includes('To') ? 'Tobiano' : 'No Tobiano'} · ${oCount === 2 ? 'OLWS' : oCount === 1 ? 'Frame Overo' : 'Non-Overo'}`, genotype: `${canonicalPair(child.tobiano[0], child.tobiano[1], ['To', 'to'])} ${canonicalPair(child.frameOvero[0], child.frameOvero[1], ['O', 'n'])}` },
    { label: 'Graying & Channel', value: `${child.gray.includes('G') ? 'Progressive Gray' : 'Permanent Base'} · ${hCount > 0 ? 'HYPP+' : 'HYPP Clear'}`, genotype: `${canonicalPair(child.gray[0], child.gray[1], ['G', 'g'])} ${canonicalPair(child.hypp[0], child.hypp[1], ['H', 'n'])}` },
  ];
  return { id: `horse-${seed}-${indexLabel}`, name: labelPrefix, sex, karyotype: sex === 'male' ? '64, XY' : '64, XX', physicalSummary: summary, healthFindings: findings, coatSummary: app.label, animalAppearance: app };
}
