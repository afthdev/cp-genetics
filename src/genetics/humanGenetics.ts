import type {
  AllelePair,
  ClinicalAlert,
  ConditionPrediction,
  CrossSimulationResult,
  HeightPrediction,
  HumanAppearance,
  HumanParentProfile,
  MultifactorialStatus,
  MyopiaStatus,
  OffspringHealthFinding,
  OffspringTraitSummary,
  PunnettCell,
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
  crossPolygenicAdditive,
  crossTwoLocus,
  crossXLinked,
  dosageToAdditiveLoci,
  formatPercent,
  sampleAutosomalPair,
  sampleGamete,
  sampleXLinkedPair,
} from './mendelian';

export interface HumanPreset {
  id: string;
  label: string;
  subtitle: string;
  profile: Omit<HumanParentProfile, 'sex' | 'name'>;
}

export const SKIN_MELANIN_SCALE: { level: number; label: string; hex: string; fitzpatrick: string }[] = [
  { level: 0, label: 'Very Fair Ivory', hex: '#F7DFD0', fitzpatrick: 'Type I' },
  { level: 1, label: 'Fair Porcelain', hex: '#EFCCB6', fitzpatrick: 'Type II' },
  { level: 2, label: 'Light Warm', hex: '#E1B493', fitzpatrick: 'Type II–III' },
  { level: 3, label: 'Medium Olive', hex: '#C9936B', fitzpatrick: 'Type III–IV' },
  { level: 4, label: 'Tan Golden Brown', hex: '#A96F49', fitzpatrick: 'Type IV' },
  { level: 5, label: 'Rich Deep Brown', hex: '#7D4B2D', fitzpatrick: 'Type V' },
  { level: 6, label: 'Deep Ebony', hex: '#54301D', fitzpatrick: 'Type VI' },
];

export const HUMAN_PRESETS: HumanPreset[] = [
  {
    id: 'nusantara',
    label: 'Indonesian / Nusantara',
    subtitle: 'Warm olive · Dark brown eyes · Straight black · Type O+',
    profile: {
      heightCm: 168,
      herc2: ['H', 'H'],
      oca2: ['G', 'g'],
      hairEumelanin: ['B', 'B'],
      mc1r: ['R', 'R'],
      hairCurl: ['C', 'c'],
      skinMelanin: 3,
      dimples: ['D', 'd'],
      freckles: ['f', 'f'],
      cleftChin: ['k', 'k'],
      earlobes: ['E', 'e'],
      ptcTaster: ['T', 't'],
      abo: ['i', 'i'],
      rh: ['D', 'D'],
      myopia: 'none',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'none',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'G'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'A'],
      sickleCell: ['A', 'A'],
      cysticFibrosis: ['N', 'N'],
      thalassemia: ['T', 't'],
      albinism: ['A', 'A'],
      colorBlindness: ['C', 'C'],
      g6pd: ['G', 'G'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['l', 'l'],
    },
  },
  {
    id: 'mediterranean',
    label: 'Mediterranean',
    subtitle: 'Hazel carrier · Wavy dark brown · Type A+',
    profile: {
      heightCm: 175,
      herc2: ['H', 'h'],
      oca2: ['G', 'g'],
      hairEumelanin: ['B', 'b'],
      mc1r: ['R', 'R'],
      hairCurl: ['C', 'c'],
      skinMelanin: 3,
      dimples: ['D', 'd'],
      freckles: ['f', 'f'],
      cleftChin: ['k', 'k'],
      earlobes: ['E', 'e'],
      ptcTaster: ['T', 't'],
      abo: ['IA', 'i'],
      rh: ['D', 'd'],
      myopia: 'none',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'none',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'G'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'a'],
      sickleCell: ['A', 'A'],
      cysticFibrosis: ['N', 'N'],
      thalassemia: ['T', 't'],
      albinism: ['A', 'A'],
      colorBlindness: ['C', 'C'],
      g6pd: ['G', 'G'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['L', 'l'],
    },
  },
  {
    id: 'nordic',
    label: 'Nordic Light',
    subtitle: 'Blue eyes · Blonde straight · Type O-',
    profile: {
      heightCm: 178,
      herc2: ['h', 'h'],
      oca2: ['g', 'g'],
      hairEumelanin: ['b', 'b'],
      mc1r: ['R', 'r'],
      hairCurl: ['c', 'c'],
      skinMelanin: 1,
      dimples: ['d', 'd'],
      freckles: ['F', 'f'],
      cleftChin: ['K', 'k'],
      earlobes: ['E', 'E'],
      ptcTaster: ['T', 'T'],
      abo: ['i', 'i'],
      rh: ['d', 'd'],
      myopia: 'none',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'none',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'G'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'A'],
      sickleCell: ['A', 'A'],
      cysticFibrosis: ['N', 'f'],
      thalassemia: ['T', 'T'],
      albinism: ['A', 'A'],
      colorBlindness: ['C', 'c'],
      g6pd: ['G', 'G'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['L', 'L'],
    },
  },
  {
    id: 'west-african',
    label: 'West African',
    subtitle: 'Deep brown · Curly jet black · Sickle Trait (AS)',
    profile: {
      heightCm: 176,
      herc2: ['H', 'H'],
      oca2: ['G', 'G'],
      hairEumelanin: ['B', 'B'],
      mc1r: ['R', 'R'],
      hairCurl: ['C', 'C'],
      skinMelanin: 5,
      dimples: ['D', 'd'],
      freckles: ['f', 'f'],
      cleftChin: ['k', 'k'],
      earlobes: ['E', 'e'],
      ptcTaster: ['T', 't'],
      abo: ['IB', 'i'],
      rh: ['D', 'D'],
      myopia: 'none',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'none',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'G'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'A'],
      sickleCell: ['A', 'S'],
      cysticFibrosis: ['N', 'N'],
      thalassemia: ['T', 'T'],
      albinism: ['A', 'A'],
      colorBlindness: ['C', 'C'],
      g6pd: ['G', 'g'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['l', 'l'],
    },
  },
  {
    id: 'east-asian',
    label: 'East Asian',
    subtitle: 'Dark brown · Straight black · Type AB+',
    profile: {
      heightCm: 168,
      herc2: ['H', 'H'],
      oca2: ['G', 'g'],
      hairEumelanin: ['B', 'B'],
      mc1r: ['R', 'R'],
      hairCurl: ['c', 'c'],
      skinMelanin: 2,
      dimples: ['d', 'd'],
      freckles: ['f', 'f'],
      cleftChin: ['k', 'k'],
      earlobes: ['e', 'e'],
      ptcTaster: ['T', 'T'],
      abo: ['IA', 'IB'],
      rh: ['D', 'D'],
      myopia: 'mild',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'none',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'g'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'A'],
      sickleCell: ['A', 'A'],
      cysticFibrosis: ['N', 'N'],
      thalassemia: ['T', 'T'],
      albinism: ['A', 'A'],
      colorBlindness: ['C', 'C'],
      g6pd: ['G', 'G'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['l', 'l'],
    },
  },
  {
    id: 'celtic-red',
    label: 'Celtic Copper',
    subtitle: 'Emerald green · Wavy copper red · Freckles',
    profile: {
      heightCm: 171,
      herc2: ['h', 'h'],
      oca2: ['G', 'g'],
      hairEumelanin: ['b', 'b'],
      mc1r: ['r', 'r'],
      hairCurl: ['C', 'c'],
      skinMelanin: 0,
      dimples: ['D', 'd'],
      freckles: ['F', 'F'],
      cleftChin: ['k', 'k'],
      earlobes: ['E', 'e'],
      ptcTaster: ['t', 't'],
      abo: ['IA', 'i'],
      rh: ['d', 'd'],
      myopia: 'none',
      asthma: 'none',
      type2Diabetes: 'none',
      migraine: 'affected',
      fhCholesterol: ['l', 'l'],
      hearingLoss: ['G', 'G'],
      brcaRisk: ['b', 'b'],
      baldness: ['A', 'A'],
      sickleCell: ['A', 'A'],
      cysticFibrosis: ['N', 'f'],
      thalassemia: ['T', 'T'],
      albinism: ['A', 'a'],
      colorBlindness: ['C', 'C'],
      g6pd: ['G', 'G'],
      hemophiliaA: ['H', 'H'],
      marfan: ['m', 'm'],
      lactase: ['L', 'l'],
    },
  },
];

export function createHumanFromPreset(presetId: string, sex: Sex, customName?: string): HumanParentProfile {
  const preset = HUMAN_PRESETS.find((p) => p.id === presetId) ?? HUMAN_PRESETS[0]!;
  const p = preset.profile;
  const defaultHeight = sex === 'male' ? Math.max(166, p.heightCm + 4) : Math.max(155, p.heightCm - 9);
  const fixX = (pair: AllelePair): AllelePair => (sex === 'male' ? [pair[0], 'Y'] : [pair[0], pair[1] === 'Y' ? pair[0] : pair[1]]);
  return sanitizeHumanParent({
    ...p,
    name: customName ?? (sex === 'male' ? 'Father (XY)' : 'Mother (XX)'),
    sex,
    heightCm: defaultHeight,
    colorBlindness: fixX(p.colorBlindness),
    g6pd: fixX(p.g6pd),
    hemophiliaA: fixX(p.hemophiliaA),
    baldness: fixX(p.baldness),
  });
}

function clampAllelePair(pair: AllelePair, allowed: readonly string[], isMaleXLinked = false): AllelePair {
  const fallback = allowed[0] ?? 'A';
  const a0 = allowed.includes(pair[0]) ? pair[0] : fallback;
  if (isMaleXLinked) {
    return [a0, 'Y'];
  }
  const a1 = allowed.includes(pair[1]) ? pair[1] : fallback;
  return [a0, a1];
}

export function sanitizeHumanParent(raw: HumanParentProfile): HumanParentProfile {
  const isMale = raw.sex === 'male';
  return {
    ...raw,
    name: raw.name.trim().slice(0, 40) || (isMale ? 'Father (XY)' : 'Mother (XX)'),
    heightCm: Math.max(135, Math.min(220, Math.round(Number.isFinite(raw.heightCm) ? raw.heightCm : 170))),
    skinMelanin: Math.max(0, Math.min(6, Math.round(Number.isFinite(raw.skinMelanin) ? raw.skinMelanin : 3))),
    herc2: clampAllelePair(raw.herc2, ['H', 'h']),
    oca2: clampAllelePair(raw.oca2, ['G', 'g']),
    hairEumelanin: clampAllelePair(raw.hairEumelanin, ['B', 'b']),
    mc1r: clampAllelePair(raw.mc1r, ['R', 'r']),
    hairCurl: clampAllelePair(raw.hairCurl, ['C', 'c']),
    dimples: clampAllelePair(raw.dimples, ['D', 'd']),
    freckles: clampAllelePair(raw.freckles, ['F', 'f']),
    cleftChin: clampAllelePair(raw.cleftChin, ['K', 'k']),
    earlobes: clampAllelePair(raw.earlobes, ['E', 'e']),
    ptcTaster: clampAllelePair(raw.ptcTaster, ['T', 't']),
    abo: clampAllelePair(raw.abo, ['IA', 'IB', 'i']),
    rh: clampAllelePair(raw.rh, ['D', 'd']),
    myopia: (['none', 'mild', 'high'] as const).includes(raw.myopia) ? raw.myopia : 'none',
    asthma: (['none', 'affected'] as const).includes(raw.asthma) ? raw.asthma : 'none',
    type2Diabetes: (['none', 'affected'] as const).includes(raw.type2Diabetes) ? raw.type2Diabetes : 'none',
    migraine: (['none', 'affected'] as const).includes(raw.migraine) ? raw.migraine : 'none',
    fhCholesterol: clampAllelePair(raw.fhCholesterol ?? ['l', 'l'], ['L', 'l']),
    hearingLoss: clampAllelePair(raw.hearingLoss ?? ['G', 'G'], ['G', 'g']),
    brcaRisk: clampAllelePair(raw.brcaRisk ?? ['b', 'b'], ['B', 'b']),
    baldness: clampAllelePair(raw.baldness ?? ['A', 'A'], ['A', 'a'], isMale),
    sickleCell: clampAllelePair(raw.sickleCell, ['A', 'S']),
    cysticFibrosis: clampAllelePair(raw.cysticFibrosis, ['N', 'f']),
    thalassemia: clampAllelePair(raw.thalassemia, ['T', 't']),
    albinism: clampAllelePair(raw.albinism, ['A', 'a']),
    colorBlindness: clampAllelePair(raw.colorBlindness, ['C', 'c'], isMale),
    g6pd: clampAllelePair(raw.g6pd, ['G', 'g'], isMale),
    hemophiliaA: clampAllelePair(raw.hemophiliaA, ['H', 'h'], isMale),
    marfan: clampAllelePair(raw.marfan, ['M', 'm']),
    lactase: clampAllelePair(raw.lactase, ['L', 'l']),
  };
}

/**
 * Resolves eye color from the HERC2 (rs12913832 enhancer switch) + OCA2 two-locus model.
 */
export function resolveHumanEyeColor(
  herc2: AllelePair,
  oca2: AllelePair,
  isAlbino = false
): { label: string; hex: string; description: string } {
  if (isAlbino) {
    return {
      label: 'Translucent Pale Blue / Violet (OCA1)',
      hex: '#A7B8E8',
      description: 'Absence of iris melanin allows retinal blood reflection and light scattering.',
    };
  }
  const hasH = herc2.includes('H');
  const homH = herc2[0] === 'H' && herc2[1] === 'H';
  const hasG = oca2.includes('G');
  const homG = oca2[0] === 'G' && oca2[1] === 'G';

  if (homH && hasG) {
    return {
      label: 'Deep Brown',
      hex: '#4A2B18',
      description: 'High stromal melanin driven by active HERC2 enhancer + OCA2 expression.',
    };
  }
  if (homH && !hasG) {
    return {
      label: 'Warm Amber Brown',
      hex: '#7A4A21',
      description: 'Active HERC2 switch with lower OCA2 melanin density produces warm chestnut-brown irises.',
    };
  }
  if (hasH && homG) {
    return {
      label: 'Light Brown',
      hex: '#6B4226',
      description: 'Heterozygous HERC2 with strong OCA2 maintains brown iris pigmentation.',
    };
  }
  if (hasH && hasG) {
    return {
      label: 'Hazel',
      hex: '#8C7A3B',
      description: 'Moderate melanin plus Rayleigh scattering yields golden-green hazel irises.',
    };
  }
  if (hasH && !hasG) {
    return {
      label: 'Light Hazel / Amber',
      hex: '#9B7B3C',
      description: 'Heterozygous HERC2 with low OCA2 shifts brown toward light golden hazel.',
    };
  }
  if (!hasH && hasG) {
    return {
      label: 'Green',
      hex: '#3E8A63',
      description: 'HERC2 switch off with active OCA2 lipochrome pigment creates green irises.',
    };
  }
  return {
    label: 'Blue',
    hex: '#3E7CB8',
    description: 'Low anterior iris melanin scatters short-wavelength blue light (Tyndall effect).',
  };
}

/**
 * Resolves hair color from Eumelanin intensity (B/b) + MC1R Pheomelanin (R/r).
 */
export function resolveHumanHairColor(
  eum: AllelePair,
  mc1r: AllelePair,
  isAlbino = false
): { label: string; hex: string; description: string } {
  if (isAlbino) {
    return {
      label: 'Albinism White-Platinum',
      hex: '#F3EFEA',
      description: 'Loss-of-function TYR enzyme prevents melanin synthesis in hair follicles.',
    };
  }
  const bCount = (eum[0] === 'B' ? 1 : 0) + (eum[1] === 'B' ? 1 : 0);
  const redHom = mc1r[0] === 'r' && mc1r[1] === 'r';
  const redCar = !redHom && mc1r.includes('r');

  if (redHom) {
    if (bCount === 2) {
      return {
        label: 'Deep Auburn Red',
        hex: '#6E261A',
        description: 'Homozygous MC1R (rr) shifts melanogenesis toward pheomelanin over dark eumelanin.',
      };
    }
    if (bCount === 1) {
      return {
        label: 'Copper Red',
        hex: '#B84A24',
        description: 'Classic MC1R (rr) high pheomelanin with moderate eumelanin creates vivid copper hair.',
      };
    }
    return {
      label: 'Strawberry Blonde',
      hex: '#D48A5A',
      description: 'MC1R (rr) on a low-eumelanin (bb) background yields pale golden-red hair.',
    };
  }

  if (bCount === 2) {
    return {
      label: redCar ? 'Espresso Brown' : 'Jet Black',
      hex: redCar ? '#2A1D18' : '#191718',
      description: 'High eumelanin (BB) produces dark brown to jet-black hair shafts.',
    };
  }
  if (bCount === 1) {
    return {
      label: redCar ? 'Warm Chestnut Brown' : 'Medium Brown',
      hex: redCar ? '#6B3E26' : '#583A27',
      description: 'Heterozygous eumelanin (Bb) produces medium brown; MC1R carrier adds subtle warm highlights.',
    };
  }
  return {
    label: redCar ? 'Golden Honey Blonde' : 'Light Blonde',
    hex: redCar ? '#CFA45A' : '#DEC381',
    description: 'Low eumelanin (bb) leaves hair shaft lightly pigmented in blonde shades.',
  };
}

export function resolveHairTexture(pair: AllelePair): { label: string; texture: 'straight' | 'wavy' | 'curly'; description: string } {
  const cCount = (pair[0] === 'C' ? 1 : 0) + (pair[1] === 'C' ? 1 : 0);
  if (cCount === 2) {
    return { label: 'Curly', texture: 'curly', description: 'Elliptical follicle cross-section driven by homozygous TCHH curly alleles (CC).' };
  }
  if (cCount === 1) {
    return { label: 'Wavy', texture: 'wavy', description: 'Incomplete dominance (Cc) yields intermediate oval hair follicles and soft waves.' };
  }
  return { label: 'Straight', texture: 'straight', description: 'Symmetrical round hair follicles (cc) grow straight hair strands.' };
}

export function resolveABO(pair: AllelePair): { label: string; hex: string; description: string } {
  const hasA = pair.includes('IA');
  const hasB = pair.includes('IB');
  if (hasA && hasB) {
    return { label: 'Type AB', hex: '#7C3AED', description: 'Codominant expression of both A and B glycosyltransferase antigens.' };
  }
  if (hasA) {
    return { label: 'Type A', hex: '#DC2626', description: 'Expresses A-antigens on erythrocyte membranes; produces anti-B antibodies.' };
  }
  if (hasB) {
    return { label: 'Type B', hex: '#2563EB', description: 'Expresses B-antigens on erythrocyte membranes; produces anti-A antibodies.' };
  }
  return { label: 'Type O', hex: '#0F766E', description: 'Homozygous recessive (ii); lacks A/B surface antigens (universal RBC donor base).' };
}

export function resolveRh(pair: AllelePair): { label: string; positive: boolean; hex: string } {
  const positive = pair.includes('D');
  return positive
    ? { label: 'Rh+ (Positive)', positive: true, hex: '#EA580C' }
    : { label: 'Rh− (Negative)', positive: false, hex: '#0284C7' };
}

export function humanProfileToAppearance(profile: HumanParentProfile): HumanAppearance {
  const p = sanitizeHumanParent(profile);
  const isAlbino = p.albinism[0] === 'a' && p.albinism[1] === 'a';
  const isMarfan = p.marfan.includes('M');
  const skinEntry = SKIN_MELANIN_SCALE[p.skinMelanin] ?? SKIN_MELANIN_SCALE[3]!;
  const eye = resolveHumanEyeColor(p.herc2, p.oca2, isAlbino);
  const hair = resolveHumanHairColor(p.hairEumelanin, p.mc1r, isAlbino);
  const texture = resolveHairTexture(p.hairCurl);
  const abo = resolveABO(p.abo);
  const rh = resolveRh(p.rh);

  return {
    sex: p.sex,
    skinHex: isAlbino ? '#FAF2EE' : skinEntry.hex,
    skinLevel: isAlbino ? 0 : p.skinMelanin,
    eyeHex: eye.hex,
    eyeLabel: eye.label,
    hairHex: hair.hex,
    hairLabel: hair.label,
    hairTexture: texture.texture,
    freckles: !isAlbino && p.freckles.includes('F'),
    dimples: p.dimples.includes('D'),
    cleftChin: p.cleftChin.includes('K'),
    heightCm: p.heightCm,
    isAlbino,
    isMarfan,
    bloodLabel: `${abo.label.replace('Type ', '')}${rh.positive ? '+' : '−'}`,
  };
}

function buildSimpleAutosomalTrait(params: {
  id: string;
  category: 'physical' | 'blood' | 'anatomy';
  name: string;
  geneSymbol: string;
  chromosome: string;
  pattern: TraitPrediction['pattern'];
  paternal: AllelePair;
  maternal: AllelePair;
  dominanceOrder: readonly string[];
  bioNote: string;
  classify: (alleles: AllelePair) => { label: string; swatch?: string; description: string; risk?: RiskLevel };
}): TraitPrediction {
  const { distribution, grid } = crossAutosomal(params.paternal, params.maternal, params.dominanceOrder);
  const agg = new Map<string, TraitOutcome>();
  for (const row of distribution) {
    const info = params.classify(row.alleles);
    const existing = agg.get(info.label);
    if (existing) {
      existing.probability += row.probability;
      existing.genotypes.push(row.genotype);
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

  const outcomes = Array.from(agg.values()).sort((a, b) => b.probability - a.probability);
  const punnett = buildPunnettMatrix({
    id: params.id,
    title: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: params.pattern,
    paternalGametes: [...params.paternal],
    maternalGametes: [...params.maternal],
    cells,
    summaryNote: outcomes.map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
  });

  return {
    id: params.id,
    category: params.category,
    name: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: params.pattern,
    outcomes,
    punnett,
    bioNote: params.bioNote,
  };
}

function buildAutosomalRecessiveCondition(params: {
  id: string;
  name: string;
  geneSymbol: string;
  chromosome: string;
  paternal: AllelePair;
  maternal: AllelePair;
  normalAllele: string;
  mutantAllele: string;
  carrierLabel?: string;
  carrierIsMildTrait?: boolean;
  severityIfAffected: RiskLevel;
  symptoms: string[];
  mechanism: string;
  clinicalGuidance: string;
}): ConditionPrediction {
  const dom = [params.normalAllele, params.mutantAllele];
  const { distribution, grid } = crossAutosomal(params.paternal, params.maternal, dom);
  let affected = 0;
  let carrier = 0;
  let unaffected = 0;

  const classify = (alleles: AllelePair): { label: string; risk: RiskLevel; swatch: string } => {
    const mutCount = (alleles[0] === params.mutantAllele ? 1 : 0) + (alleles[1] === params.mutantAllele ? 1 : 0);
    if (mutCount === 2) return { label: 'Affected', risk: params.severityIfAffected, swatch: '#DC2626' };
    if (mutCount === 1) return { label: params.carrierLabel ?? 'Carrier', risk: params.carrierIsMildTrait ? 'mild' : 'carrier', swatch: '#D97706' };
    return { label: 'Unaffected', risk: 'none', swatch: '#0F766E' };
  };

  for (const row of distribution) {
    const mutCount = (row.alleles[0] === params.mutantAllele ? 1 : 0) + (row.alleles[1] === params.mutantAllele ? 1 : 0);
    if (mutCount === 2) affected += row.probability;
    else if (mutCount === 1) carrier += row.probability;
    else unaffected += row.probability;
  }

  const cells: PunnettCell[][] = grid.map((r) =>
    r.map((cell) => {
      const c = classify(cell.alleles);
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: c.label,
        swatch: c.swatch,
        risk: c.risk,
      };
    })
  );

  const severity: RiskLevel =
    affected > 0 ? params.severityIfAffected : carrier > 0 ? (params.carrierIsMildTrait ? 'mild' : 'carrier') : 'none';

  return {
    id: params.id,
    name: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: 'autosomal-recessive',
    affectedProbability: affected,
    carrierProbability: carrier,
    unaffectedProbability: unaffected,
    severity,
    symptoms: params.symptoms,
    mechanism: params.mechanism,
    clinicalGuidance: params.clinicalGuidance,
    punnett: buildPunnettMatrix({
      id: params.id,
      title: params.name,
      geneSymbol: params.geneSymbol,
      chromosome: params.chromosome,
      pattern: 'autosomal-recessive',
      paternalGametes: [...params.paternal],
      maternalGametes: [...params.maternal],
      cells,
      summaryNote: `Affected ${formatPercent(affected)} · ${params.carrierLabel ?? 'Carrier'} ${formatPercent(carrier)} · Unaffected ${formatPercent(unaffected)}`,
    }),
  };
}

function buildXLinkedRecessiveCondition(params: {
  id: string;
  name: string;
  geneSymbol: string;
  chromosome: string;
  fatherPair: AllelePair;
  motherPair: AllelePair;
  normalAllele: string;
  mutantAllele: string;
  severityIfAffected: RiskLevel;
  symptoms: string[];
  mechanism: string;
  clinicalGuidance: string;
}): ConditionPrediction {
  const dom = [params.normalAllele, params.mutantAllele];
  const { distribution, grid } = crossXLinked(params.fatherPair, params.motherPair, dom);

  let affected = 0;
  let carrier = 0;
  let unaffected = 0;
  const maleRisk = { affected: 0, carrier: 0, unaffected: 0 };
  const femaleRisk = { affected: 0, carrier: 0, unaffected: 0 };

  for (const row of distribution) {
    if (row.sex === 'male') {
      if (row.alleles[0] === params.mutantAllele) {
        affected += row.probabilityOverall;
        maleRisk.affected += row.probabilityWithinSex;
      } else {
        unaffected += row.probabilityOverall;
        maleRisk.unaffected += row.probabilityWithinSex;
      }
    } else {
      const mutCount = (row.alleles[0] === params.mutantAllele ? 1 : 0) + (row.alleles[1] === params.mutantAllele ? 1 : 0);
      if (mutCount === 2) {
        affected += row.probabilityOverall;
        femaleRisk.affected += row.probabilityWithinSex;
      } else if (mutCount === 1) {
        carrier += row.probabilityOverall;
        femaleRisk.carrier += row.probabilityWithinSex;
      } else {
        unaffected += row.probabilityOverall;
        femaleRisk.unaffected += row.probabilityWithinSex;
      }
    }
  }

  const cells: PunnettCell[][] = grid.map((r) =>
    r.map((cell) => {
      if (cell.sex === 'male') {
        const isAff = cell.alleles[0] === params.mutantAllele;
        return {
          paternalGamete: cell.paternalGamete,
          maternalGamete: cell.maternalGamete,
          genotype: cell.genotype,
          phenotype: isAff ? 'Affected Son (♂)' : 'Unaffected Son (♂)',
          swatch: isAff ? '#DC2626' : '#0F766E',
          sex: 'male',
          risk: isAff ? params.severityIfAffected : 'none',
        };
      }
      const mutCount = (cell.alleles[0] === params.mutantAllele ? 1 : 0) + (cell.alleles[1] === params.mutantAllele ? 1 : 0);
      const label = mutCount === 2 ? 'Affected Daughter (♀)' : mutCount === 1 ? 'Carrier Daughter (♀)' : 'Unaffected Daughter (♀)';
      const swatch = mutCount === 2 ? '#DC2626' : mutCount === 1 ? '#D97706' : '#0F766E';
      const risk: RiskLevel = mutCount === 2 ? params.severityIfAffected : mutCount === 1 ? 'carrier' : 'none';
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: label,
        swatch,
        sex: 'female',
        risk,
      };
    })
  );

  const severity: RiskLevel = affected > 0 ? params.severityIfAffected : carrier > 0 ? 'carrier' : 'none';

  return {
    id: params.id,
    name: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: 'x-linked-recessive',
    affectedProbability: affected,
    carrierProbability: carrier,
    unaffectedProbability: unaffected,
    maleRisk,
    femaleRisk,
    severity,
    symptoms: params.symptoms,
    mechanism: params.mechanism,
    clinicalGuidance: params.clinicalGuidance,
    punnett: buildPunnettMatrix({
      id: params.id,
      title: params.name,
      geneSymbol: params.geneSymbol,
      chromosome: params.chromosome,
      pattern: 'x-linked-recessive',
      paternalGametes: [`X^${params.fatherPair[0]}`, 'Y'],
      maternalGametes: [`X^${params.motherPair[0]}`, `X^${params.motherPair[1]}`],
      cells,
      summaryNote: `Sons affected: ${formatPercent(maleRisk.affected)} · Daughters affected: ${formatPercent(femaleRisk.affected)}, carrier: ${formatPercent(femaleRisk.carrier)}`,
    }),
  };
}

export function computeMyopiaRisk(father: MyopiaStatus, mother: MyopiaStatus): {
  probability: number;
  highRiskShare: number;
  severity: RiskLevel;
} {
  const rank = (s: MyopiaStatus) => (s === 'high' ? 2 : s === 'mild' ? 1 : 0);
  const a = rank(father);
  const b = rank(mother);
  const sum = a + b;
  if (sum === 0) return { probability: 0.12, highRiskShare: 0.01, severity: 'none' };
  if (a === 2 && b === 2) return { probability: 0.78, highRiskShare: 0.36, severity: 'high' };
  if ((a === 2 && b === 1) || (a === 1 && b === 2)) return { probability: 0.68, highRiskShare: 0.24, severity: 'high' };
  if (a === 1 && b === 1) return { probability: 0.58, highRiskShare: 0.12, severity: 'moderate' };
  if (a === 2 || b === 2) return { probability: 0.45, highRiskShare: 0.14, severity: 'moderate' };
  return { probability: 0.35, highRiskShare: 0.05, severity: 'mild' };
}

function buildMultifactorialCondition(params: {
  id: string;
  name: string;
  geneSymbol: string;
  chromosome: string;
  fatherAffected: boolean;
  motherAffected: boolean;
  fatherLabel: string;
  motherLabel: string;
  p0: number;
  p1: number;
  p2: number;
  sev1: RiskLevel;
  sev2: RiskLevel;
  symptoms: string[];
  mechanism: string;
  clinicalGuidance: string;
}): ConditionPrediction {
  const count = (params.fatherAffected ? 1 : 0) + (params.motherAffected ? 1 : 0);
  const prob = count === 2 ? params.p2 : count === 1 ? params.p1 : params.p0;
  const severity: RiskLevel = count === 2 ? params.sev2 : count === 1 ? params.sev1 : 'none';
  const fAlleles: AllelePair = params.fatherAffected ? ['R', 'r'] : ['r', 'r'];
  const mAlleles: AllelePair = params.motherAffected ? ['R', 'r'] : ['r', 'r'];
  const cross = crossAutosomal(fAlleles, mAlleles, ['R', 'r']);

  return {
    id: params.id,
    name: params.name,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: 'polygenic',
    affectedProbability: prob,
    carrierProbability: 0,
    unaffectedProbability: Math.max(0, 1 - prob),
    severity,
    symptoms: params.symptoms,
    mechanism: params.mechanism,
    clinicalGuidance: params.clinicalGuidance,
    punnett: buildPunnettMatrix({
      id: params.id,
      title: `${params.name} (Polygenic Liability)`,
      geneSymbol: params.geneSymbol,
      chromosome: params.chromosome,
      pattern: 'polygenic',
      paternalGametes: [params.fatherLabel, 'Polygenic'],
      maternalGametes: [params.motherLabel, 'Polygenic'],
      cells: cross.grid.map((r) =>
        r.map((cell) => {
          const rCnt = (cell.alleles[0] === 'R' ? 1 : 0) + (cell.alleles[1] === 'R' ? 1 : 0);
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: rCnt === 2 ? 'High Liability' : rCnt === 1 ? 'Moderate Liability' : 'Baseline Liability',
            phenotype: rCnt === 2 ? 'Elevated Risk' : rCnt === 1 ? 'Moderate Risk' : 'Baseline Risk',
            swatch: rCnt === 2 ? '#DC2626' : rCnt === 1 ? '#D97706' : '#0F766E',
            risk: rCnt === 2 ? params.sev2 : rCnt === 1 ? params.sev1 : 'none',
          };
        })
      ),
      summaryNote: `Empirical offspring risk: ${formatPercent(prob)} (polygenic + environmental interaction)`,
    }),
  };
}

export function simulateHumanCross(
  rawFather: HumanParentProfile,
  rawMother: HumanParentProfile,
  options?: { consanguineous?: boolean }
): CrossSimulationResult {
  const father = sanitizeHumanParent({ ...rawFather, sex: 'male' });
  const mother = sanitizeHumanParent({ ...rawMother, sex: 'female' });
  const consanguineous = Boolean(options?.consanguineous);

  // 1. Eye Color (HERC2 + OCA2 4x4 dihybrid)
  const eyeDihybrid = crossTwoLocus(father.herc2, father.oca2, mother.herc2, mother.oca2, ['H', 'h'], ['G', 'g']);
  const eyeMap = new Map<string, TraitOutcome>();
  const eyeCells: PunnettCell[][] = eyeDihybrid.cells.map((row) =>
    row.map((cell) => {
      const resolved = resolveHumanEyeColor(cell.locus1, cell.locus2, false);
      const ex = eyeMap.get(resolved.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(cell.genotype)) ex.genotypes.push(cell.genotype);
      } else {
        eyeMap.set(resolved.label, {
          label: resolved.label,
          probability: 1 / 16,
          swatch: resolved.hex,
          genotypes: [cell.genotype],
          description: resolved.description,
        });
      }
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: resolved.label,
        swatch: resolved.hex,
      };
    })
  );
  const eyeOutcomes = Array.from(eyeMap.values()).sort((a, b) => b.probability - a.probability);
  const eyeTrait: TraitPrediction = {
    id: 'human-eye-color',
    category: 'physical',
    name: 'Iris Eye Color',
    geneSymbol: 'HERC2 + OCA2',
    chromosome: 'Chr 15q12–q13',
    pattern: 'epistatic',
    outcomes: eyeOutcomes,
    punnett: buildPunnettMatrix({
      id: 'human-eye-color',
      title: 'Eye Color (HERC2 × OCA2)',
      geneSymbol: 'HERC2 + OCA2',
      chromosome: 'Chr 15',
      pattern: 'epistatic',
      paternalGametes: eyeDihybrid.paternalGametes,
      maternalGametes: eyeDihybrid.maternalGametes,
      cells: eyeCells,
      summaryNote: eyeOutcomes.map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote:
      'HERC2 (rs12913832) acts as an enhancer switch regulating OCA2 melanin expression in the iris stroma; minor polygenic modifiers refine exact hue.',
  };

  // 2. Hair Color (Eumelanin + MC1R 4x4 dihybrid)
  const hairDihybrid = crossTwoLocus(
    father.hairEumelanin,
    father.mc1r,
    mother.hairEumelanin,
    mother.mc1r,
    ['B', 'b'],
    ['R', 'r']
  );
  const hairMap = new Map<string, TraitOutcome>();
  const hairCells: PunnettCell[][] = hairDihybrid.cells.map((row) =>
    row.map((cell) => {
      const resolved = resolveHumanHairColor(cell.locus1, cell.locus2, false);
      const ex = hairMap.get(resolved.label);
      if (ex) {
        ex.probability += 1 / 16;
        if (!ex.genotypes.includes(cell.genotype)) ex.genotypes.push(cell.genotype);
      } else {
        hairMap.set(resolved.label, {
          label: resolved.label,
          probability: 1 / 16,
          swatch: resolved.hex,
          genotypes: [cell.genotype],
          description: resolved.description,
        });
      }
      return {
        paternalGamete: cell.paternalGamete,
        maternalGamete: cell.maternalGamete,
        genotype: cell.genotype,
        phenotype: resolved.label,
        swatch: resolved.hex,
      };
    })
  );
  const hairOutcomes = Array.from(hairMap.values()).sort((a, b) => b.probability - a.probability);
  const hairTrait: TraitPrediction = {
    id: 'human-hair-color',
    category: 'physical',
    name: 'Hair Pigmentation',
    geneSymbol: 'TYRP1/KITLG + MC1R',
    chromosome: 'Chr 12 & Chr 16q24',
    pattern: 'epistatic',
    outcomes: hairOutcomes,
    punnett: buildPunnettMatrix({
      id: 'human-hair-color',
      title: 'Hair Color (Eumelanin × MC1R)',
      geneSymbol: 'EUM + MC1R',
      chromosome: 'Chr 12 & 16',
      pattern: 'epistatic',
      paternalGametes: hairDihybrid.paternalGametes,
      maternalGametes: hairDihybrid.maternalGametes,
      cells: hairCells,
      summaryNote: hairOutcomes.map((o) => `${o.label}: ${formatPercent(o.probability)}`).join(' · '),
    }),
    bioNote:
      'Dark eumelanin combines additively with recessive MC1R (rr) pheomelanin variants that produce copper, auburn, and strawberry blonde hair.',
  };

  // 3. Hair Texture (TCHH incomplete dominance)
  const hairTextureTrait = buildSimpleAutosomalTrait({
    id: 'human-hair-texture',
    category: 'physical',
    name: 'Hair Texture & Curl',
    geneSymbol: 'TCHH',
    chromosome: 'Chr 1q21',
    pattern: 'incomplete-dominant',
    paternal: father.hairCurl,
    maternal: mother.hairCurl,
    dominanceOrder: ['C', 'c'],
    bioNote: 'Trichohyalin (TCHH) exhibits incomplete dominance: CC produces curly hair, Cc wavy, and cc straight.',
    classify: (alleles) => {
      const r = resolveHairTexture(alleles);
      return {
        label: r.label,
        swatch: r.texture === 'curly' ? '#6366F1' : r.texture === 'wavy' ? '#0EA5E9' : '#64748B',
        description: r.description,
      };
    },
  });

  // 4. Skin Melanin (3-locus additive polygenic model)
  const skinDist = crossPolygenicAdditive(father.skinMelanin, mother.skinMelanin, 3);
  const skinOutcomes: TraitOutcome[] = skinDist
    .map(({ dosage, probability }) => {
      const entry = SKIN_MELANIN_SCALE[dosage] ?? SKIN_MELANIN_SCALE[3]!;
      return {
        label: `${entry.label} (${entry.fitzpatrick})`,
        probability,
        swatch: entry.hex,
        genotypes: [`${dosage}/6 Melanin Alleles`],
        description: `Additive inheritance across 3 primary pigmentation loci yielding ${dosage} active melanin alleles.`,
      };
    })
    .sort((a, b) => b.probability - a.probability);

  // Representative primary pigmentation locus (SLC24A5) Punnett slice for visualization
  const pSkinLoci = dosageToAdditiveLoci(father.skinMelanin, 3);
  const mSkinLoci = dosageToAdditiveLoci(mother.skinMelanin, 3);
  const skinPrimary = crossAutosomal(pSkinLoci[0]!, mSkinLoci[0]!, ['M', 'm']);
  const skinTrait: TraitPrediction = {
    id: 'human-skin-tone',
    category: 'physical',
    name: 'Skin Pigmentation',
    geneSymbol: 'SLC24A5 · SLC45A2 · TYR',
    chromosome: 'Polygenic (Chr 15, 5, 11)',
    pattern: 'polygenic',
    outcomes: skinOutcomes,
    punnett: buildPunnettMatrix({
      id: 'human-skin-tone',
      title: 'Primary Melanin Locus (3-Gene Polygenic Model)',
      geneSymbol: 'SLC24A5 (Locus 1 of 3)',
      chromosome: 'Chr 15q21',
      pattern: 'polygenic',
      paternalGametes: [...pSkinLoci[0]!],
      maternalGametes: [...mSkinLoci[0]!],
      cells: skinPrimary.grid.map((r) =>
        r.map((cell) => {
          const mCount = (cell.alleles[0] === 'M' ? 1 : 0) + (cell.alleles[1] === 'M' ? 1 : 0);
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: cell.genotype,
            phenotype: mCount === 2 ? '+2 Melanin' : mCount === 1 ? '+1 Melanin' : '+0 Melanin',
            swatch: mCount === 2 ? '#7D4B2D' : mCount === 1 ? '#C9936B' : '#EFCCB6',
          };
        })
      ),
      summaryNote: `Full 3-locus bell distribution across ${skinOutcomes.length} possible melanin shades.`,
    }),
    bioNote:
      'Human skin tone follows polygenic additive inheritance; here modeled across 3 major independent melanin loci (64 gamete combinations).',
  };

  // 5. ABO Blood Group
  const aboTrait = buildSimpleAutosomalTrait({
    id: 'human-abo',
    category: 'blood',
    name: 'ABO Blood Type',
    geneSymbol: 'ABO',
    chromosome: 'Chr 9q34',
    pattern: 'codominant',
    paternal: father.abo,
    maternal: mother.abo,
    dominanceOrder: ['IA', 'IB', 'i'],
    bioNote: 'IA and IB alleles are codominant; both are completely dominant over the recessive i (Type O) allele.',
    classify: (alleles) => {
      const r = resolveABO(alleles);
      return { label: r.label, swatch: r.hex, description: r.description };
    },
  });

  // 6. Rh Blood Factor
  const rhTrait = buildSimpleAutosomalTrait({
    id: 'human-rh',
    category: 'blood',
    name: 'Rh (Rhesus) Factor',
    geneSymbol: 'RHD',
    chromosome: 'Chr 1p36',
    pattern: 'autosomal-dominant',
    paternal: father.rh,
    maternal: mother.rh,
    dominanceOrder: ['D', 'd'],
    bioNote: 'Presence of the RHD surface antigen (D) is dominant over Rh-negative (dd).',
    classify: (alleles) => {
      const r = resolveRh(alleles);
      return {
        label: r.label,
        swatch: r.hex,
        description: r.positive ? 'Expresses Rh(D) surface antigen.' : 'Lacks Rh(D) antigen (homozygous recessive dd).',
      };
    },
  });

  // 7. Classic Facial & Sensory Traits
  const dimplesTrait = buildSimpleAutosomalTrait({
    id: 'human-dimples',
    category: 'anatomy',
    name: 'Cheek Dimples',
    geneSymbol: 'Zygomaticus Major',
    chromosome: 'Autosomal',
    pattern: 'autosomal-dominant',
    paternal: father.dimples,
    maternal: mother.dimples,
    dominanceOrder: ['D', 'd'],
    bioNote: 'Bifid zygomaticus major muscle variation follows an irregular autosomal dominant inheritance pattern.',
    classify: (a) =>
      a.includes('D')
        ? { label: 'Dimples Present', swatch: '#0F766E', description: 'Dominant D allele causes cheek indentation when smiling.' }
        : { label: 'No Dimples', swatch: '#64748B', description: 'Continuous zygomaticus major muscle (dd).' },
  });

  const frecklesTrait = buildSimpleAutosomalTrait({
    id: 'human-freckles',
    category: 'anatomy',
    name: 'Facial Freckles (Ephelides)',
    geneSymbol: 'MC1R / BNC2',
    chromosome: 'Chr 16 & Chr 9',
    pattern: 'autosomal-dominant',
    paternal: father.freckles,
    maternal: mother.freckles,
    dominanceOrder: ['F', 'f'],
    bioNote: 'Predisposition to UV-induced localized melanin clusters (ephelides) inherits predominantly dominantly.',
    classify: (a) =>
      a.includes('F')
        ? { label: 'Freckles Likely', swatch: '#C27442', description: 'Localized melanocyte clustering produces facial freckles with sun exposure.' }
        : { label: 'No Freckles', swatch: '#94A3B8', description: 'Uniform melanin distribution across facial epidermis (ff).' },
  });

  const cleftChinTrait = buildSimpleAutosomalTrait({
    id: 'human-cleft-chin',
    category: 'anatomy',
    name: 'Cleft Chin',
    geneSymbol: 'Mandibular Symphysis',
    chromosome: 'Autosomal',
    pattern: 'autosomal-dominant',
    paternal: father.cleftChin,
    maternal: mother.cleftChin,
    dominanceOrder: ['K', 'k'],
    bioNote: 'Incomplete fusion of left and right mandibular halves in utero yields a chin dimple (variable penetrance).',
    classify: (a) =>
      a.includes('K')
        ? { label: 'Cleft Chin', swatch: '#0284C7', description: 'Visible midline mandibular cleft (K_).' }
        : { label: 'Smooth Chin', swatch: '#64748B', description: 'Fully fused smooth mandibular symphysis (kk).' },
  });

  const earlobeTrait = buildSimpleAutosomalTrait({
    id: 'human-earlobes',
    category: 'anatomy',
    name: 'Earlobe Attachment',
    geneSymbol: 'EDAR / SP5',
    chromosome: 'Autosomal',
    pattern: 'autosomal-dominant',
    paternal: father.earlobes,
    maternal: mother.earlobes,
    dominanceOrder: ['E', 'e'],
    bioNote: 'Detached (free-hanging) earlobes are classically dominant over directly attached lobes.',
    classify: (a) =>
      a.includes('E')
        ? { label: 'Free / Detached', swatch: '#14B8A6', description: 'Lower auricular lobe hangs below attachment point (E_).' }
        : { label: 'Attached', swatch: '#64748B', description: 'Lobe connects smoothly directly into jawline (ee).' },
  });

  const ptcTrait = buildSimpleAutosomalTrait({
    id: 'human-ptc',
    category: 'anatomy',
    name: 'Bitter Taste Sensitivity (PTC)',
    geneSymbol: 'TAS2R38',
    chromosome: 'Chr 7q34',
    pattern: 'autosomal-dominant',
    paternal: father.ptcTaster,
    maternal: mother.ptcTaster,
    dominanceOrder: ['T', 't'],
    bioNote: 'TAS2R38 encodes bitter-taste receptors detecting thiourea compounds in brassica vegetables.',
    classify: (a) =>
      a.includes('T')
        ? { label: 'Bitter Taster', swatch: '#8B5CF6', description: 'Strong perception of PTC/PROP bitterness (cruciferous greens taste sharp).' }
        : { label: 'Non-Taster', swatch: '#64748B', description: 'Homozygous AVI variant (tt) does not perceive PTC bitterness.' },
  });

  // 8. Mid-Parental Target Height (Quantitative Polygenic)
  const sonCm = Math.round(((father.heightCm + (mother.heightCm + 13)) / 2) * 10) / 10;
  const daughterCm = Math.round(((father.heightCm - 13 + mother.heightCm) / 2) * 10) / 10;
  const heightPrediction: HeightPrediction = {
    sonCm,
    sonRange: [Math.round((sonCm - 8.5) * 10) / 10, Math.round((sonCm + 8.5) * 10) / 10],
    daughterCm,
    daughterRange: [Math.round((daughterCm - 8.5) * 10) / 10, Math.round((daughterCm + 8.5) * 10) / 10],
    formulaNote:
      'Pediatric Tanner Mid-Parental Formula: Boys = (Father + Mother + 13 cm) / 2; Girls = (Father − 13 cm + Mother) / 2. Genetic target range spans ±8.5 cm (~2 SD).',
  };

  // 9. Clinical Conditions & Genetic Symptoms
  // 9a. Myopia / Nearsightedness (Miopia / Rabun Jauh — Polygenic PAX6 / GJD2)
  const myopiaCalc = computeMyopiaRisk(father.myopia, mother.myopia);
  const myopiaStatusLabel = (s: MyopiaStatus) =>
    s === 'high' ? 'High Myopia (≤−6D)' : s === 'mild' ? 'Mild–Mod Myopia' : 'Emmetropic (Clear)';
  const myopiaFAlleles: AllelePair =
    father.myopia === 'high' ? ['M', 'M'] : father.myopia === 'mild' ? ['M', 'm'] : ['m', 'm'];
  const myopiaMAlleles: AllelePair =
    mother.myopia === 'high' ? ['M', 'M'] : mother.myopia === 'mild' ? ['M', 'm'] : ['m', 'm'];
  const myopiaCross = crossAutosomal(myopiaFAlleles, myopiaMAlleles, ['M', 'm']);
  const myopiaCond: ConditionPrediction = {
    id: 'cond-myopia',
    name: 'Myopia (Nearsightedness / Miopia)',
    geneSymbol: 'PAX6 · GJD2 · ZNF644',
    chromosome: 'Polygenic (500+ Loci)',
    pattern: 'polygenic',
    affectedProbability: myopiaCalc.probability,
    carrierProbability: 0,
    unaffectedProbability: Math.max(0, 1 - myopiaCalc.probability),
    severity: myopiaCalc.severity,
    symptoms: [
      'Blurry distance vision (whiteboards, road signs), squinting, and eye strain or headaches during school years',
      'Progressive axial eyeball elongation typically accelerating between ages 6 and 16',
      'High Myopia (≤ −6.00 D) elevates adult risk of retinal detachment, myopic maculopathy, glaucoma, and early cataracts',
      'Strongly modifiable by environment: ≥2 hours/day of outdoor natural daylight significantly lowers onset risk',
    ],
    mechanism:
      'Polygenic inheritance across refractive-development loci (including GJD2, PAX6, and ZNF644) regulates axial eye growth and scleral remodeling, interacting closely with childhood outdoor light exposure and sustained near-work.',
    clinicalGuidance:
      'Schedule a pediatric eye exam by age 3–5 (earlier if a parent has High Myopia), encourage ≥2 hours/day outdoors, apply 20-20-20 screen breaks, and discuss myopia-control options (low-dose atropine, orthokeratology, or DIMS lenses) if progression begins.',
    punnett: buildPunnettMatrix({
      id: 'cond-myopia',
      title: 'Myopia / Miopia (Polygenic Risk Model)',
      geneSymbol: 'PAX6 · GJD2',
      chromosome: 'Polygenic',
      pattern: 'polygenic',
      paternalGametes: [myopiaStatusLabel(father.myopia), `Allele ${myopiaFAlleles[1]}`],
      maternalGametes: [myopiaStatusLabel(mother.myopia), `Allele ${myopiaMAlleles[1]}`],
      cells: myopiaCross.grid.map((r) =>
        r.map((cell) => {
          const mCnt = (cell.alleles[0] === 'M' ? 1 : 0) + (cell.alleles[1] === 'M' ? 1 : 0);
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: mCnt === 2 ? 'High Polygenic Load' : mCnt === 1 ? 'Moderate Load' : 'Low Load',
            phenotype: mCnt === 2 ? 'High Myopia Risk' : mCnt === 1 ? 'Myopia Susceptible' : 'Baseline Risk',
            swatch: mCnt === 2 ? '#DC2626' : mCnt === 1 ? '#D97706' : '#0F766E',
            risk: mCnt === 2 ? 'high' : mCnt === 1 ? 'moderate' : 'none',
          };
        })
      ),
      summaryNote: `Childhood myopia risk: ${formatPercent(myopiaCalc.probability)} · Severe/High Myopia sub-risk: ${formatPercent(myopiaCalc.highRiskShare)}`,
    }),
  };

  // 9b. Asthma & Atopic Allergies (ORMDL3 / IL4R — Multifactorial)
  const asthmaCond = buildMultifactorialCondition({
    id: 'cond-asthma',
    name: 'Asthma & Atopic Allergies',
    geneSymbol: 'ORMDL3 · IL4R · FLG',
    chromosome: 'Polygenic (Chr 17q21, 16p)',
    fatherAffected: father.asthma === 'affected',
    motherAffected: mother.asthma === 'affected',
    fatherLabel: father.asthma === 'affected' ? 'Asthma/Atopy' : 'Clear',
    motherLabel: mother.asthma === 'affected' ? 'Asthma/Atopy' : 'Clear',
    p0: 0.10,
    p1: 0.28,
    p2: 0.55,
    sev1: 'moderate',
    sev2: 'high',
    symptoms: [
      'Recurrent wheezing, chest tightness, nighttime cough, or shortness of breath',
      'Often co-occurs with allergic rhinitis (hay fever) or childhood atopic eczema (the "atopic march")',
      'Triggered by dust mites, viral colds, smoke, pollen, or cold air',
    ],
    mechanism:
      'Polygenic variants in airway remodeling (ORMDL3/GSDMB) and Th2 immune signaling (IL4R/IL13) heighten bronchial hyperresponsiveness and IgE sensitization.',
    clinicalGuidance:
      'Maintain a smoke-free indoor environment, control dust mites/mold, and consult a pediatrician early if persistent wheezing or eczema appears.',
  });

  // 9c. Type 2 Diabetes Predisposition (TCF7L2 — Multifactorial)
  const diabetesCond = buildMultifactorialCondition({
    id: 'cond-t2d',
    name: 'Type 2 Diabetes Predisposition',
    geneSymbol: 'TCF7L2 · PPARG · KCNJ11',
    chromosome: 'Polygenic (Chr 10q25)',
    fatherAffected: father.type2Diabetes === 'affected',
    motherAffected: mother.type2Diabetes === 'affected',
    fatherLabel: father.type2Diabetes === 'affected' ? 'T2D History' : 'Clear',
    motherLabel: mother.type2Diabetes === 'affected' ? 'T2D History' : 'Clear',
    p0: 0.10,
    p1: 0.40,
    p2: 0.70,
    sev1: 'moderate',
    sev2: 'high',
    symptoms: [
      'Adult-onset insulin resistance and gradual elevation of fasting blood glucose / HbA1c',
      'Often silent for years; later signs include increased thirst, fatigue, frequent urination, and slow healing',
      'Lifestyle factors (physical activity, balanced fiber-rich nutrition, healthy body weight) can cut inherited risk by >50%',
    ],
    mechanism:
      'Polygenic susceptibility variants (notably TCF7L2) reduce pancreatic beta-cell insulin secretion reserve and heighten peripheral insulin resistance over adulthood.',
    clinicalGuidance:
      'Build active daily habits from childhood, limit sugary beverages, and perform routine fasting glucose / HbA1c checks in adulthood.',
  });

  // 9d. Familial Migraine (TRPM8 / LRP1 — Multifactorial)
  const migraineCond = buildMultifactorialCondition({
    id: 'cond-migraine',
    name: 'Familial Migraine Susceptibility',
    geneSymbol: 'TRPM8 · LRP1 · PRDM16',
    chromosome: 'Polygenic (Chr 2, 12)',
    fatherAffected: father.migraine === 'affected',
    motherAffected: mother.migraine === 'affected',
    fatherLabel: father.migraine === 'affected' ? 'Migraine' : 'Clear',
    motherLabel: mother.migraine === 'affected' ? 'Migraine' : 'Clear',
    p0: 0.12,
    p1: 0.40,
    p2: 0.70,
    sev1: 'mild',
    sev2: 'moderate',
    symptoms: [
      'Recurrent throbbing unilateral headaches lasting 4–72 hours, often beginning in adolescence',
      'Sensitivity to bright light (photophobia), sound (phonophobia), and nausea',
      'About 25–30% experience temporary visual aura (shimmering zig-zags) prior to headache onset',
    ],
    mechanism:
      'Heritable excitability of trigeminovascular pain pathways and ion-channel regulation lowers the threshold for cortical spreading depression.',
    clinicalGuidance:
      'Track sleep regularity, hydration, and personal triggers; modern acute and preventive migraine therapies are highly effective.',
  });

  // 9e. Familial Hypercholesterolemia (LDLR — Autosomal Dominant)
  const fhCross = crossAutosomal(father.fhCholesterol, mother.fhCholesterol, ['L', 'l']);
  let fhAff = 0;
  let fhSev = 0;
  let fhUnaff = 0;
  for (const row of fhCross.distribution) {
    const cnt = (row.alleles[0] === 'L' ? 1 : 0) + (row.alleles[1] === 'L' ? 1 : 0);
    if (cnt === 2) {
      fhAff += row.probability;
      fhSev += row.probability;
    } else if (cnt === 1) {
      fhAff += row.probability;
    } else {
      fhUnaff += row.probability;
    }
  }
  const fhCond: ConditionPrediction = {
    id: 'cond-fh',
    name: 'Familial Hypercholesterolemia (LDLR)',
    geneSymbol: 'LDLR / APOB / PCSK9',
    chromosome: 'Chr 19p13.2',
    pattern: 'autosomal-dominant',
    affectedProbability: fhAff,
    carrierProbability: 0,
    unaffectedProbability: fhUnaff,
    lethalProbability: fhSev > 0 ? fhSev : undefined,
    severity: fhSev > 0 ? 'critical' : fhAff > 0 ? 'high' : 'none',
    symptoms: [
      'Lifelong severely elevated LDL ("bad") cholesterol from birth (typically >190 mg/dL in heterozygotes)',
      'Tendon xanthomas (cholesterol nodules over Achilles/knuckles) and corneal arcus at a young age',
      'Untreated heterozygous FH raises early coronary artery disease risk; homozygous LL causes extreme cholesterol (>500 mg/dL) in childhood',
    ],
    mechanism:
      'Autosomal dominant loss-of-function mutations in hepatic LDL receptors (LDLR) impair bloodstream clearance of LDL particles.',
    clinicalGuidance:
      'Early pediatric fasting lipid panel (ages 2–8 if a parent is affected) and early lipid-lowering therapy normalize long-term cardiovascular prognosis.',
    punnett: buildPunnettMatrix({
      id: 'cond-fh',
      title: 'Familial Hypercholesterolemia (LDLR)',
      geneSymbol: 'LDLR',
      chromosome: 'Chr 19',
      pattern: 'autosomal-dominant',
      paternalGametes: [...father.fhCholesterol],
      maternalGametes: [...mother.fhCholesterol],
      cells: fhCross.grid.map((r) =>
        r.map((cell) => {
          const cnt = (cell.alleles[0] === 'L' ? 1 : 0) + (cell.alleles[1] === 'L' ? 1 : 0);
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: cell.genotype,
            phenotype: cnt === 2 ? 'Severe Homozygous FH (LL)' : cnt === 1 ? 'Heterozygous FH (Ll)' : 'Normal LDL (ll)',
            swatch: cnt === 2 ? '#991B1B' : cnt === 1 ? '#DC2626' : '#0F766E',
            risk: cnt === 2 ? 'critical' : cnt === 1 ? 'high' : 'none',
          };
        })
      ),
      summaryNote: `Affected: ${formatPercent(fhAff)} · Clear: ${formatPercent(fhUnaff)}`,
    }),
  };

  // 9f. Congenital Hearing Loss (GJB2 Connexin 26 — Autosomal Recessive)
  const hearingCond = buildAutosomalRecessiveCondition({
    id: 'cond-hearing-loss',
    name: 'Congenital Hearing Loss (Connexin 26)',
    geneSymbol: 'GJB2 (DFNB1)',
    chromosome: 'Chr 13q12.11',
    paternal: father.hearingLoss,
    maternal: mother.hearingLoss,
    normalAllele: 'G',
    mutantAllele: 'g',
    severityIfAffected: 'high',
    symptoms: [
      'Mild-to-profound bilateral sensorineural hearing loss present at birth or early infancy',
      'Nonsyndromic — intelligence, balance, and other organ systems are completely normal',
      'Heterozygous carriers (Gg) have completely normal hearing',
    ],
    mechanism:
      'Biallelic mutations in GJB2 disrupt Connexin 26 gap-junction potassium recycling in the inner-ear cochlea.',
    clinicalGuidance:
      'Universal newborn otoacoustic emission (OAE/ABR) hearing screening; early hearing aids, speech therapy, or cochlear implants support full language development.',
  });

  // 9g. Hereditary Breast & Ovarian Cancer Susceptibility (BRCA1/2 — Autosomal Dominant)
  const brcaCross = crossAutosomal(father.brcaRisk, mother.brcaRisk, ['B', 'b']);
  let brcaAff = 0;
  let brcaUnaff = 0;
  for (const row of brcaCross.distribution) {
    if (row.alleles.includes('B')) brcaAff += row.probability;
    else brcaUnaff += row.probability;
  }
  const brcaCond: ConditionPrediction = {
    id: 'cond-brca',
    name: 'Hereditary Cancer Susceptibility (BRCA1/2)',
    geneSymbol: 'BRCA1 / BRCA2',
    chromosome: 'Chr 17q21 / 13q13',
    pattern: 'autosomal-dominant',
    affectedProbability: brcaAff,
    carrierProbability: 0,
    unaffectedProbability: brcaUnaff,
    severity: brcaAff > 0 ? 'high' : 'none',
    symptoms: [
      'Does NOT cause childhood illness — increases adult lifetime risk of breast (45–72%) and ovarian (17–44%) cancer in females',
      'In adult males, elevates lifetime risk of prostate, male breast, and pancreatic cancer',
      'Both fathers and mothers transmit the variant equally (50% per child)',
    ],
    mechanism:
      'Pathogenic variants in BRCA1 or BRCA2 impair homologous-recombination DNA double-strand break repair in adult somatic cells.',
    clinicalGuidance:
      'Adult genetic counseling (typically age 25+), enhanced breast MRI/mammography screening protocols, and personalized oncology prevention planning.',
    punnett: buildPunnettMatrix({
      id: 'cond-brca',
      title: 'BRCA1/2 Hereditary Susceptibility',
      geneSymbol: 'BRCA1 / BRCA2',
      chromosome: 'Chr 17 / 13',
      pattern: 'autosomal-dominant',
      paternalGametes: [...father.brcaRisk],
      maternalGametes: [...mother.brcaRisk],
      cells: brcaCross.grid.map((r) =>
        r.map((cell) => {
          const hasB = cell.alleles.includes('B');
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: cell.genotype,
            phenotype: hasB ? 'Variant Inherited (B_)' : 'Negative (bb)',
            swatch: hasB ? '#DC2626' : '#0F766E',
            risk: hasB ? 'high' : 'none',
          };
        })
      ),
      summaryNote: `Variant inherited: ${formatPercent(brcaAff)} · Negative: ${formatPercent(brcaUnaff)}`,
    }),
  };

  // 9h. Male-Pattern Hair Loss / Androgenetic Alopecia (AR — X-Linked Susceptibility)
  const baldnessCond = buildXLinkedRecessiveCondition({
    id: 'cond-baldness',
    name: 'Male-Pattern Hair Loss (Androgenetic Alopecia)',
    geneSymbol: 'AR (Androgen Receptor)',
    chromosome: 'Chr Xq12 (X-Linked)',
    fatherPair: father.baldness,
    motherPair: mother.baldness,
    normalAllele: 'A',
    mutantAllele: 'a',
    severityIfAffected: 'mild',
    symptoms: [
      'Gradual adult receding hairline (bitemporal) and crown thinning in men starting in their 20s–40s',
      'Sons inherit the key AR locus directly from their mother\'s X chromosome (though autosomal genes from father also contribute)',
      'Daughters carrying X^a rarely experience classic baldness; may see mild diffuse thinning post-menopause',
    ],
    mechanism:
      'High-sensitivity variants near the X-linked Androgen Receptor (AR) gene heighten scalp follicle miniaturization in response to dihydrotestosterone (DHT).',
    clinicalGuidance:
      'Cosmetic/benign adult trait; dermatology options (topical minoxidil, finasteride in adult men) slow follicular miniaturization if desired.',
  });

  const sickleCellCond = buildAutosomalRecessiveCondition({
    id: 'cond-sickle-cell',
    name: 'Sickle Cell Disease (HbS)',
    geneSymbol: 'HBB (Glu6Val)',
    chromosome: 'Chr 11p15.4',
    paternal: father.sickleCell,
    maternal: mother.sickleCell,
    normalAllele: 'A',
    mutantAllele: 'S',
    carrierLabel: 'Sickle Cell Trait (AS)',
    carrierIsMildTrait: true,
    severityIfAffected: 'high',
    symptoms: [
      'Recurrent vaso-occlusive pain crises under hypoxia/dehydration',
      'Chronic hemolytic anemia, fatigue, and jaundice',
      'Functional asplenia & elevated risk of encapsulated infections',
      'Heterozygous AS carriers are largely asymptomatic and have partial protection against severe P. falciparum malaria',
    ],
    mechanism:
      'Single point mutation (GAG→GTG) in beta-globin causes HbS polymerization under low oxygen, deforming red blood cells into rigid crescents.',
    clinicalGuidance:
      'Newborn hemoglobin electrophoresis screening, folic acid supplementation, pneumococcal vaccination, and genetic counseling if both parents carry HbS.',
  });

  const cfCond = buildAutosomalRecessiveCondition({
    id: 'cond-cf',
    name: 'Cystic Fibrosis',
    geneSymbol: 'CFTR',
    chromosome: 'Chr 7q31.2',
    paternal: father.cysticFibrosis,
    maternal: mother.cysticFibrosis,
    normalAllele: 'N',
    mutantAllele: 'f',
    severityIfAffected: 'high',
    symptoms: [
      'Thick, viscous airway mucus leading to chronic bronchial infections',
      'Exocrine pancreatic insufficiency and nutrient malabsorption',
      'Elevated sweat chloride concentration',
      'Congenital bilateral absence of the vas deferens (CBAVD) in >95% of affected males',
    ],
    mechanism:
      'Loss of CFTR epithelial chloride/bicarbonate channel function dehydrates airway and ductal secretions.',
    clinicalGuidance:
      'Carrier panel testing prior to conception, newborn immunoreactive trypsinogen (IRT) screening, and modern CFTR modulator therapy evaluation.',
  });

  const thalCond = buildAutosomalRecessiveCondition({
    id: 'cond-thalassemia',
    name: 'Beta-Thalassemia',
    geneSymbol: 'HBB',
    chromosome: 'Chr 11p15.4',
    paternal: father.thalassemia,
    maternal: mother.thalassemia,
    normalAllele: 'T',
    mutantAllele: 't',
    carrierLabel: 'Thalassemia Minor (Carrier)',
    carrierIsMildTrait: true,
    severityIfAffected: 'high',
    symptoms: [
      'Thalassemia Major (tt): severe microcytic hypochromic anemia appearing in infancy, hepatosplenomegaly, marrow expansion',
      'Thalassemia Minor (Tt): mild microcytic anemia, usually asymptomatic or mild fatigue',
      'Risk of secondary iron overload if transfusion-dependent',
    ],
    mechanism:
      'Reduced or absent beta-globin chain synthesis leads to excess unpaired alpha-globin precipitation and ineffective erythropoiesis.',
    clinicalGuidance:
      'Pre-marital CBC (MCV/MCH) and HbA2 electrophoresis screening in both parents; avoid unnecessary iron supplementation in carriers without confirmed deficiency.',
  });

  const albinoCond = buildAutosomalRecessiveCondition({
    id: 'cond-albinism',
    name: 'Oculocutaneous Albinism Type 1 (OCA1)',
    geneSymbol: 'TYR',
    chromosome: 'Chr 11q14.3',
    paternal: father.albinism,
    maternal: mother.albinism,
    normalAllele: 'A',
    mutantAllele: 'a',
    severityIfAffected: 'moderate',
    symptoms: [
      'Markedly reduced or absent melanin in skin, hair, and iris stroma',
      'Photophobia (light sensitivity), involuntary nystagmus, and foveal hypoplasia',
      'Reduced stereoscopic depth perception & elevated UV skin burn/carcinoma sensitivity',
    ],
    mechanism:
      'Biallelic tyrosinase (TYR) deficiency halts conversion of tyrosine to melanin pigment across melanocytes and retinal pigment epithelium.',
    clinicalGuidance:
      'Early pediatric ophthalmology follow-up, UV-filtering tinted eyewear, and broad-spectrum SPF 50+ sun protection.',
  });

  const colorBlindCond = buildXLinkedRecessiveCondition({
    id: 'cond-colorblind',
    name: 'Red-Green Color Vision Deficiency',
    geneSymbol: 'OPN1LW / OPN1MW',
    chromosome: 'Chr Xq28 (X-Linked)',
    fatherPair: father.colorBlindness,
    motherPair: mother.colorBlindness,
    normalAllele: 'C',
    mutantAllele: 'c',
    severityIfAffected: 'mild',
    symptoms: [
      'Reduced discrimination between red, orange, yellow, and green wavelengths (deuteranomaly/protanopia)',
      'Males (XY) express trait from a single maternal X^c allele; daughters require both parents to pass X^c',
      'Visual acuity and night vision remain completely normal',
    ],
    mechanism:
      'Altered or absent L-cone (long wavelength) or M-cone (medium wavelength) photopigment opsin genes on the X chromosome.',
    clinicalGuidance:
      'Simple Ishihara color plate screening in early school years; benign condition with no medical intervention required.',
  });

  const g6pdCond = buildXLinkedRecessiveCondition({
    id: 'cond-g6pd',
    name: 'G6PD Enzyme Deficiency',
    geneSymbol: 'G6PD',
    chromosome: 'Chr Xq28 (X-Linked)',
    fatherPair: father.g6pd,
    motherPair: mother.g6pd,
    normalAllele: 'G',
    mutantAllele: 'g',
    severityIfAffected: 'moderate',
    symptoms: [
      'Episodic acute hemolytic anemia triggered by oxidative stress (fava beans, sulfonamides, primaquine, infections)',
      'Prolonged neonatal hyperbilirubinemia (jaundice) shortly after birth',
      'Dark urine, pallor, and fatigue during acute hemolytic triggers; asymptomatic at baseline',
    ],
    mechanism:
      'Glucose-6-phosphate dehydrogenase deficiency impairs NADPH regeneration in red blood cells, leaving hemoglobin vulnerable to oxidative denaturation (Heinz bodies).',
    clinicalGuidance:
      'Newborn G6PD enzyme assay; carry an official avoidance list of oxidative medications and fava beans.',
  });

  const hemophiliaCond = buildXLinkedRecessiveCondition({
    id: 'cond-hemophilia',
    name: 'Hemophilia A (Factor VIII Deficiency)',
    geneSymbol: 'F8',
    chromosome: 'Chr Xq28 (X-Linked)',
    fatherPair: father.hemophiliaA,
    motherPair: mother.hemophiliaA,
    normalAllele: 'H',
    mutantAllele: 'h',
    severityIfAffected: 'high',
    symptoms: [
      'Prolonged bleeding after minor trauma, dental procedures, or surgery',
      'Spontaneous joint bleeding (hemarthrosis) and deep muscle hematomas in severe deficiency',
      'Carrier females (X^H X^h) may exhibit mild bleeding tendencies if skewed X-inactivation lowers Factor VIII',
    ],
    mechanism:
      'Mutations in the X-linked F8 gene reduce circulating Coagulation Factor VIII needed for the intrinsic clotting cascade.',
    clinicalGuidance:
      'Hematology consultation before delivery; factor VIII prophylaxis or bispecific antibody therapies dramatically improve outcomes.',
  });

  // Autosomal Dominant: Marfan Syndrome (FBN1)
  const marfanCross = crossAutosomal(father.marfan, mother.marfan, ['M', 'm']);
  let marfanAff = 0;
  let marfanSev = 0;
  let marfanUnaff = 0;
  for (const row of marfanCross.distribution) {
    const mCount = (row.alleles[0] === 'M' ? 1 : 0) + (row.alleles[1] === 'M' ? 1 : 0);
    if (mCount === 2) {
      marfanAff += row.probability;
      marfanSev += row.probability;
    } else if (mCount === 1) {
      marfanAff += row.probability;
    } else {
      marfanUnaff += row.probability;
    }
  }
  const marfanCond: ConditionPrediction = {
    id: 'cond-marfan',
    name: 'Marfan Syndrome',
    geneSymbol: 'FBN1',
    chromosome: 'Chr 15q21.1',
    pattern: 'autosomal-dominant',
    affectedProbability: marfanAff,
    carrierProbability: 0,
    unaffectedProbability: marfanUnaff,
    lethalProbability: marfanSev > 0 ? marfanSev : undefined,
    severity: marfanSev > 0 ? 'critical' : marfanAff > 0 ? 'high' : 'none',
    symptoms: [
      'Tall, slender habitus with long limbs and arachnodactyly (elongated fingers)',
      'Progressive aortic root dilation with risk of aortic dissection',
      'Ocular ectopia lentis (dislocated lens) and severe myopia; pectus excavatum or scoliosis',
      'Homozygous MM (if both parents affected) causes severe neonatal presentation',
    ],
    mechanism:
      'Dominant mutations in Fibrillin-1 (FBN1) weaken connective-tissue microfibrils and dysregulate TGF-beta signaling.',
    clinicalGuidance:
      'Serial echocardiography for aortic root surveillance, beta-blocker/ARB cardioprotection, and ophthalmologic monitoring.',
    punnett: buildPunnettMatrix({
      id: 'cond-marfan',
      title: 'Marfan Syndrome (FBN1)',
      geneSymbol: 'FBN1',
      chromosome: 'Chr 15',
      pattern: 'autosomal-dominant',
      paternalGametes: [...father.marfan],
      maternalGametes: [...mother.marfan],
      cells: marfanCross.grid.map((r) =>
        r.map((cell) => {
          const mCount = (cell.alleles[0] === 'M' ? 1 : 0) + (cell.alleles[1] === 'M' ? 1 : 0);
          return {
            paternalGamete: cell.paternalGamete,
            maternalGamete: cell.maternalGamete,
            genotype: cell.genotype,
            phenotype: mCount === 2 ? 'Severe Homozygous (MM)' : mCount === 1 ? 'Affected (Mm)' : 'Unaffected (mm)',
            swatch: mCount === 2 ? '#991B1B' : mCount === 1 ? '#DC2626' : '#0F766E',
            risk: mCount === 2 ? 'critical' : mCount === 1 ? 'high' : 'none',
          };
        })
      ),
      summaryNote: `Affected: ${formatPercent(marfanAff)} · Unaffected: ${formatPercent(marfanUnaff)}`,
    }),
  };

  // Lactose Intolerance (adult lactase non-persistence ll)
  const lactaseCond = buildAutosomalRecessiveCondition({
    id: 'cond-lactase',
    name: 'Adult Lactose Intolerance (Lactase Non-Persistence)',
    geneSymbol: 'MCM6 / LCT',
    chromosome: 'Chr 2q21',
    paternal: father.lactase,
    maternal: mother.lactase,
    normalAllele: 'L',
    mutantAllele: 'l',
    carrierLabel: 'Lactose Persistent (Ll)',
    severityIfAffected: 'mild',
    symptoms: [
      'Post-dairy bloating, abdominal cramping, and osmotic diarrhea after weaning/adolescence',
      'Normal infant milk digestion (lactase declines naturally only later in childhood/adulthood)',
      'Benign metabolic trait — globally the ancestral human phenotype',
    ],
    mechanism:
      'Homozygous ancestral MCM6 regulatory variant (ll) allows normal developmental downregulation of intestinal LCT transcription after early childhood.',
    clinicalGuidance:
      'Easily managed via fermented dairy (yogurt/aged cheese), lactase enzyme drops, or lactose-free calcium sources.',
  });

  const conditions: ConditionPrediction[] = [
    myopiaCond,
    asthmaCond,
    diabetesCond,
    migraineCond,
    fhCond,
    hearingCond,
    brcaCond,
    baldnessCond,
    sickleCellCond,
    cfCond,
    thalCond,
    hemophiliaCond,
    g6pdCond,
    marfanCond,
    albinoCond,
    colorBlindCond,
    lactaseCond,
  ];

  // 10. Reproductive & Clinical Alerts
  const alerts: ClinicalAlert[] = [];

  // Rh Incompatibility Alert (Mother Rh- AND Father Rh+)
  const motherIsRhNeg = !mother.rh.includes('D');
  const rhPosOutcome = rhTrait.outcomes.find((o) => o.label.includes('Rh+'));
  const fetusRhPosProb = rhPosOutcome?.probability ?? 0;
  if (motherIsRhNeg && fetusRhPosProb > 0) {
    alerts.push({
      id: 'alert-rh-incompatibility',
      level: 'warning',
      title: 'Rh Maternal–Fetal Incompatibility Risk (HDN)',
      probability: fetusRhPosProb,
      summary: `Mother is Rh− (dd) while Father carries Rh+ (${canonicalPair(father.rh[0], father.rh[1], ['D', 'd'])}). There is a ${formatPercent(fetusRhPosProb)} probability each pregnancy carries an Rh+ fetus, which can trigger maternal anti-D alloimmunization.`,
      recommendation:
        'Standard obstetric prophylaxis with Rho(D) immune globulin (RhoGAM) at 28 weeks gestation and within 72 hours postpartum prevents Hemolytic Disease of the Newborn.',
    });
  }

  for (const cond of conditions) {
    if (
      cond.severity === 'critical' ||
      (cond.severity === 'high' && cond.affectedProbability > 0) ||
      (cond.id === 'cond-myopia' && cond.affectedProbability >= 0.45)
    ) {
      alerts.push({
        id: `alert-${cond.id}`,
        level: cond.severity === 'critical' ? 'critical' : 'warning',
        title: `${cond.name} Inheritance Risk`,
        probability: cond.affectedProbability,
        summary: cond.maleRisk
          ? `X-linked transmission gives sons a ${formatPercent(cond.maleRisk.affected)} chance of being affected and daughters a ${formatPercent(cond.femaleRisk?.affected ?? 0)} chance affected (${formatPercent(cond.femaleRisk?.carrier ?? 0)} carrier).`
          : cond.pattern === 'polygenic'
            ? `Parental history raises estimated offspring risk to ${formatPercent(cond.affectedProbability)} (modifiable with early preventive habits).`
            : `Each pregnancy carries a ${formatPercent(cond.affectedProbability)} probability of an affected child${cond.carrierProbability > 0 ? ` and ${formatPercent(cond.carrierProbability)} probability of a carrier` : ''}.`,
        recommendation: cond.clinicalGuidance,
      });
    }
  }

  if (consanguineous) {
    alerts.push({
      id: 'alert-consanguinity',
      level: 'warning',
      title: 'Consanguinity / Inbreeding Coefficient (F = 0.0625)',
      summary:
        'First-cousin biological unions share ~12.5% identical-by-descent (IBD) DNA (F = 1/16), raising the baseline population risk of unscreened rare autosomal recessive congenital disorders from ~2–3% to ~4–6%.',
      recommendation:
        'Expanded pan-ethnic carrier screening (hundreds of autosomal recessive loci) is recommended by clinical genetics guidelines prior to conception.',
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-clear',
      level: 'info',
      title: 'Low High-Severity Mendelian Risk Profile',
      summary:
        'No high-severity single-gene disorder expression or Rh incompatibility is predicted from the currently selected parental genotypes.',
      recommendation:
        'Standard prenatal care applies. Note that multifactorial traits and de novo mutations cannot be excluded by single-gene modeling.',
    });
  }

  const traits: TraitPrediction[] = [
    eyeTrait,
    hairTrait,
    hairTextureTrait,
    skinTrait,
    aboTrait,
    rhTrait,
    dimplesTrait,
    frecklesTrait,
    cleftChinTrait,
    earlobeTrait,
    ptcTrait,
  ];

  // Build deterministic "Most Likely Child" specimen using modal outcomes
  const mostLikelyOffspring = buildModalHumanChild(father, mother, heightPrediction);

  return {
    mode: 'human',
    speciesId: 'human',
    speciesTitle: 'Human',
    scientificName: 'Homo sapiens',
    chromosomeInfo: '46 Chromosomes (22 Autosome Pairs + XX / XY)',
    gestationPeriod: '~40 weeks (280 days)',
    typicalOffspringCount: '1 child (singleton ~98%; dizygotic twins ~1.2%)',
    traits,
    conditions,
    alerts,
    heightPrediction,
    mostLikelyOffspring,
    allPunnetts: [...traits.map((t) => t.punnett), ...conditions.map((c) => c.punnett)],
  };
}

function buildModalHumanChild(
  father: HumanParentProfile,
  mother: HumanParentProfile,
  heightPred: HeightPrediction
): SimulatedOffspring {
  // Deterministic modal cross pick
  const pickTopPair = (p: AllelePair, m: AllelePair, dom: readonly string[]): AllelePair => {
    const res = crossAutosomal(p, m, dom).distribution.sort((a, b) => b.probability - a.probability);
    return res[0]?.alleles ?? [dom[0]!, dom[0]!];
  };

  const sex: Sex = 'female';
  const herc2 = pickTopPair(father.herc2, mother.herc2, ['H', 'h']);
  const oca2 = pickTopPair(father.oca2, mother.oca2, ['G', 'g']);
  const hairEum = pickTopPair(father.hairEumelanin, mother.hairEumelanin, ['B', 'b']);
  const mc1r = pickTopPair(father.mc1r, mother.mc1r, ['R', 'r']);
  const hairCurl = pickTopPair(father.hairCurl, mother.hairCurl, ['C', 'c']);
  const skinTop = crossPolygenicAdditive(father.skinMelanin, mother.skinMelanin, 3).sort((a, b) => b.probability - a.probability)[0]?.dosage ?? 3;
  const abo = pickTopPair(father.abo, mother.abo, ['IA', 'IB', 'i']);
  const rh = pickTopPair(father.rh, mother.rh, ['D', 'd']);
  const dimples = pickTopPair(father.dimples, mother.dimples, ['D', 'd']);
  const freckles = pickTopPair(father.freckles, mother.freckles, ['F', 'f']);
  const cleftChin = pickTopPair(father.cleftChin, mother.cleftChin, ['K', 'k']);
  const earlobes = pickTopPair(father.earlobes, mother.earlobes, ['E', 'e']);
  const ptc = pickTopPair(father.ptcTaster, mother.ptcTaster, ['T', 't']);
  const sickleCell = pickTopPair(father.sickleCell, mother.sickleCell, ['A', 'S']);
  const cf = pickTopPair(father.cysticFibrosis, mother.cysticFibrosis, ['N', 'f']);
  const thal = pickTopPair(father.thalassemia, mother.thalassemia, ['T', 't']);
  const albinism = pickTopPair(father.albinism, mother.albinism, ['A', 'a']);
  const marfan = pickTopPair(father.marfan, mother.marfan, ['M', 'm']);
  const lactase = pickTopPair(father.lactase, mother.lactase, ['L', 'l']);
  const fhCholesterol = pickTopPair(father.fhCholesterol, mother.fhCholesterol, ['L', 'l']);
  const hearingLoss = pickTopPair(father.hearingLoss, mother.hearingLoss, ['G', 'g']);
  const brcaRisk = pickTopPair(father.brcaRisk, mother.brcaRisk, ['B', 'b']);
  const cb: AllelePair = [father.colorBlindness[0], mother.colorBlindness[0]];
  const g6pd: AllelePair = [father.g6pd[0], mother.g6pd[0]];
  const hem: AllelePair = [father.hemophiliaA[0], mother.hemophiliaA[0]];
  const baldness: AllelePair = [father.baldness[0], mother.baldness[0]];
  const myopiaCalc = computeMyopiaRisk(father.myopia, mother.myopia);
  const modalMyopia: MyopiaStatus =
    myopiaCalc.probability >= 0.65 ? (myopiaCalc.highRiskShare >= 0.3 ? 'high' : 'mild') : myopiaCalc.probability >= 0.5 ? 'mild' : 'none';
  const modalAsthma: MultifactorialStatus = father.asthma === 'affected' && mother.asthma === 'affected' ? 'affected' : 'none';
  const modalDiabetes: MultifactorialStatus =
    father.type2Diabetes === 'affected' && mother.type2Diabetes === 'affected' ? 'affected' : 'none';
  const modalMigraine: MultifactorialStatus = father.migraine === 'affected' && mother.migraine === 'affected' ? 'affected' : 'none';

  return assembleHumanOffspring({
    id: 'modal-human',
    name: 'Most Probable Profile',
    sex,
    heightCm: heightPred.daughterCm,
    herc2,
    oca2,
    hairEumelanin: hairEum,
    mc1r,
    hairCurl,
    skinMelanin: skinTop,
    dimples,
    freckles,
    cleftChin,
    earlobes,
    ptcTaster: ptc,
    abo,
    rh,
    myopia: modalMyopia,
    asthma: modalAsthma,
    type2Diabetes: modalDiabetes,
    migraine: modalMigraine,
    fhCholesterol,
    hearingLoss,
    brcaRisk,
    baldness,
    sickleCell,
    cysticFibrosis: cf,
    thalassemia: thal,
    albinism,
    colorBlindness: cb,
    g6pd,
    hemophiliaA: hem,
    marfan,
    lactase,
  });
}

/**
 * Generates a concrete biologically valid child by simulating true Mendelian meiosis
 * (independent gamete segregation + random X/Y sex determination + polygenic height noise).
 */
export function sampleHumanChild(
  rawFather: HumanParentProfile,
  rawMother: HumanParentProfile,
  seed: number,
  indexLabel = 1
): SimulatedOffspring {
  const father = sanitizeHumanParent({ ...rawFather, sex: 'male' });
  const mother = sanitizeHumanParent({ ...rawMother, sex: 'female' });
  const rng = createSeededRng(seed);

  const sex: Sex = rng() < 0.5 ? 'male' : 'female';
  const baseTarget =
    sex === 'male'
      ? (father.heightCm + (mother.heightCm + 13)) / 2
      : (father.heightCm - 13 + mother.heightCm) / 2;
  // Triangular approximation of normal polygenic variance (±7 cm)
  const heightVariance = (rng() + rng() - 1) * 7.5;
  const heightCm = Math.round((baseTarget + heightVariance) * 10) / 10;

  // Sample 3 additive skin loci via Mendelian segregation
  const pSkinLoci = dosageToAdditiveLoci(father.skinMelanin, 3);
  const mSkinLoci = dosageToAdditiveLoci(mother.skinMelanin, 3);
  let skinMelanin = 0;
  for (let i = 0; i < 3; i++) {
    const pg = sampleGamete(pSkinLoci[i]!, rng);
    const mg = sampleGamete(mSkinLoci[i]!, rng);
    if (pg === 'M') skinMelanin += 1;
    if (mg === 'M') skinMelanin += 1;
  }

  const myopiaCalc = computeMyopiaRisk(father.myopia, mother.myopia);
  const myopiaRoll = rng();
  const sampledMyopia: MyopiaStatus =
    myopiaRoll < myopiaCalc.highRiskShare
      ? 'high'
      : myopiaRoll < myopiaCalc.probability
        ? 'mild'
        : 'none';
  const asthmaProb =
    father.asthma === 'affected' && mother.asthma === 'affected'
      ? 0.55
      : father.asthma === 'affected' || mother.asthma === 'affected'
        ? 0.28
        : 0.1;
  const t2dProb =
    father.type2Diabetes === 'affected' && mother.type2Diabetes === 'affected'
      ? 0.7
      : father.type2Diabetes === 'affected' || mother.type2Diabetes === 'affected'
        ? 0.4
        : 0.1;
  const migProb =
    father.migraine === 'affected' && mother.migraine === 'affected'
      ? 0.7
      : father.migraine === 'affected' || mother.migraine === 'affected'
        ? 0.4
        : 0.12;

  const profile: HumanParentProfile = {
    name: sex === 'male' ? `Child #${indexLabel} (Boy)` : `Child #${indexLabel} (Girl)`,
    sex,
    heightCm,
    herc2: sampleAutosomalPair(father.herc2, mother.herc2, ['H', 'h'], rng),
    oca2: sampleAutosomalPair(father.oca2, mother.oca2, ['G', 'g'], rng),
    hairEumelanin: sampleAutosomalPair(father.hairEumelanin, mother.hairEumelanin, ['B', 'b'], rng),
    mc1r: sampleAutosomalPair(father.mc1r, mother.mc1r, ['R', 'r'], rng),
    hairCurl: sampleAutosomalPair(father.hairCurl, mother.hairCurl, ['C', 'c'], rng),
    skinMelanin,
    dimples: sampleAutosomalPair(father.dimples, mother.dimples, ['D', 'd'], rng),
    freckles: sampleAutosomalPair(father.freckles, mother.freckles, ['F', 'f'], rng),
    cleftChin: sampleAutosomalPair(father.cleftChin, mother.cleftChin, ['K', 'k'], rng),
    earlobes: sampleAutosomalPair(father.earlobes, mother.earlobes, ['E', 'e'], rng),
    ptcTaster: sampleAutosomalPair(father.ptcTaster, mother.ptcTaster, ['T', 't'], rng),
    abo: sampleAutosomalPair(father.abo, mother.abo, ['IA', 'IB', 'i'], rng),
    rh: sampleAutosomalPair(father.rh, mother.rh, ['D', 'd'], rng),
    myopia: sampledMyopia,
    asthma: rng() < asthmaProb ? 'affected' : 'none',
    type2Diabetes: rng() < t2dProb ? 'affected' : 'none',
    migraine: rng() < migProb ? 'affected' : 'none',
    fhCholesterol: sampleAutosomalPair(father.fhCholesterol, mother.fhCholesterol, ['L', 'l'], rng),
    hearingLoss: sampleAutosomalPair(father.hearingLoss, mother.hearingLoss, ['G', 'g'], rng),
    brcaRisk: sampleAutosomalPair(father.brcaRisk, mother.brcaRisk, ['B', 'b'], rng),
    baldness: sampleXLinkedPair(father.baldness, mother.baldness, sex, ['A', 'a'], rng),
    sickleCell: sampleAutosomalPair(father.sickleCell, mother.sickleCell, ['A', 'S'], rng),
    cysticFibrosis: sampleAutosomalPair(father.cysticFibrosis, mother.cysticFibrosis, ['N', 'f'], rng),
    thalassemia: sampleAutosomalPair(father.thalassemia, mother.thalassemia, ['T', 't'], rng),
    albinism: sampleAutosomalPair(father.albinism, mother.albinism, ['A', 'a'], rng),
    colorBlindness: sampleXLinkedPair(father.colorBlindness, mother.colorBlindness, sex, ['C', 'c'], rng),
    g6pd: sampleXLinkedPair(father.g6pd, mother.g6pd, sex, ['G', 'g'], rng),
    hemophiliaA: sampleXLinkedPair(father.hemophiliaA, mother.hemophiliaA, sex, ['H', 'h'], rng),
    marfan: sampleAutosomalPair(father.marfan, mother.marfan, ['M', 'm'], rng),
    lactase: sampleAutosomalPair(father.lactase, mother.lactase, ['L', 'l'], rng),
  };

  return assembleHumanOffspring({ ...profile, id: `child-${seed}-${indexLabel}` });
}

function assembleHumanOffspring(profile: HumanParentProfile & { id: string }): SimulatedOffspring {
  const appearance = humanProfileToAppearance(profile);
  const skinEntry = SKIN_MELANIN_SCALE[profile.skinMelanin] ?? SKIN_MELANIN_SCALE[3]!;
  const abo = resolveABO(profile.abo);
  const rh = resolveRh(profile.rh);
  const bloodType = `${abo.label.replace('Type ', '')}${rh.positive ? '+' : '−'}`;

  const physicalSummary: OffspringTraitSummary[] = [
    {
      label: 'Eye Color',
      value: appearance.eyeLabel,
      genotype: `${canonicalPair(profile.herc2[0], profile.herc2[1], ['H', 'h'])} ${canonicalPair(profile.oca2[0], profile.oca2[1], ['G', 'g'])}`,
      swatch: appearance.eyeHex,
    },
    {
      label: 'Hair Color',
      value: appearance.hairLabel,
      genotype: `${canonicalPair(profile.hairEumelanin[0], profile.hairEumelanin[1], ['B', 'b'])} ${canonicalPair(profile.mc1r[0], profile.mc1r[1], ['R', 'r'])}`,
      swatch: appearance.hairHex,
    },
    {
      label: 'Hair Texture',
      value: resolveHairTexture(profile.hairCurl).label,
      genotype: canonicalPair(profile.hairCurl[0], profile.hairCurl[1], ['C', 'c']),
    },
    {
      label: 'Skin Tone',
      value: appearance.isAlbino ? 'OCA1 Hypopigmented' : `${skinEntry.label} (${skinEntry.fitzpatrick})`,
      genotype: appearance.isAlbino ? 'aa (TYR)' : `${profile.skinMelanin}/6 Melanin`,
      swatch: appearance.skinHex,
    },
    {
      label: 'Blood Type',
      value: bloodType,
      genotype: `${canonicalPair(profile.abo[0], profile.abo[1], ['IA', 'IB', 'i'])} · ${canonicalPair(profile.rh[0], profile.rh[1], ['D', 'd'])}`,
      swatch: abo.hex,
    },
    {
      label: 'Morphology',
      value: [
        profile.dimples.includes('D') ? 'Dimples' : 'No dimples',
        profile.freckles.includes('F') && !appearance.isAlbino ? 'Freckles' : null,
        profile.cleftChin.includes('K') ? 'Cleft chin' : null,
        profile.earlobes.includes('E') ? 'Free lobes' : 'Attached lobes',
      ]
        .filter(Boolean)
        .join(' · '),
      genotype: `${canonicalPair(profile.dimples[0], profile.dimples[1], ['D', 'd'])} ${canonicalPair(profile.freckles[0], profile.freckles[1], ['F', 'f'])}`,
    },
  ];

  const healthFindings: OffspringHealthFinding[] = [];

  if (profile.myopia !== 'none') {
    healthFindings.push({
      name: profile.myopia === 'high' ? 'High Myopia (Miopia Tinggi)' : 'Myopia (Nearsightedness / Miopia)',
      status: 'Affected',
      risk: profile.myopia === 'high' ? 'high' : 'moderate',
      genotype: 'Polygenic (PAX6 / GJD2)',
      symptoms:
        profile.myopia === 'high'
          ? ['Severe distance blur (≤ −6.00 D)', 'Elevated axial elongation & retinal detachment screening needed']
          : ['Blurry distant vision (corrective glasses/lenses)', 'Benefits from ≥2h/day outdoor daylight'],
    });
  }
  if (profile.asthma === 'affected') {
    healthFindings.push({
      name: 'Asthma & Atopic Allergies',
      status: 'Affected',
      risk: 'moderate',
      genotype: 'Polygenic (ORMDL3 / IL4R)',
      symptoms: ['Wheezing, airway sensitivity, or allergic rhinitis/eczema'],
    });
  }
  if (profile.type2Diabetes === 'affected') {
    healthFindings.push({
      name: 'Type 2 Diabetes Predisposition',
      status: 'Affected',
      risk: 'moderate',
      genotype: 'Polygenic (TCF7L2)',
      symptoms: ['Elevated adult insulin-resistance risk (strongly modifiable by lifestyle)'],
    });
  }
  if (profile.migraine === 'affected') {
    healthFindings.push({
      name: 'Familial Migraine',
      status: 'Affected',
      risk: 'mild',
      genotype: 'Polygenic (TRPM8 / LRP1)',
      symptoms: ['Recurrent throbbing headaches with light/sound sensitivity'],
    });
  }

  const evalAR = (
    name: string,
    pair: AllelePair,
    norm: string,
    mut: string,
    affRisk: RiskLevel,
    symptoms: string[],
    carrierMild = false
  ) => {
    const count = (pair[0] === mut ? 1 : 0) + (pair[1] === mut ? 1 : 0);
    const gt = canonicalPair(pair[0], pair[1], [norm, mut]);
    if (count === 2) {
      healthFindings.push({ name, status: 'Affected', risk: affRisk, genotype: gt, symptoms });
    } else if (count === 1) {
      healthFindings.push({
        name,
        status: 'Carrier',
        risk: carrierMild ? 'mild' : 'carrier',
        genotype: gt,
        symptoms: carrierMild ? [symptoms[symptoms.length - 1] ?? 'Mild carrier trait'] : ['Asymptomatic genetic carrier'],
      });
    }
  };

  evalAR('Sickle Cell Disease', profile.sickleCell, 'A', 'S', 'high', [
    'Vaso-occlusive pain crises',
    'Hemolytic anemia',
    'Sickle Cell Trait (AS): asymptomatic with partial malaria resistance',
  ], true);
  evalAR('Cystic Fibrosis', profile.cysticFibrosis, 'N', 'f', 'high', ['Thick airway mucus', 'Pancreatic insufficiency']);
  evalAR('Beta-Thalassemia', profile.thalassemia, 'T', 't', 'high', [
    'Severe microcytic anemia',
    'Thalassemia Minor: mild microcytosis',
  ], true);
  evalAR('Oculocutaneous Albinism (OCA1)', profile.albinism, 'A', 'a', 'moderate', ['Hypopigmentation', 'Photophobia & nystagmus']);
  evalAR('Congenital Hearing Loss (GJB2)', profile.hearingLoss, 'G', 'g', 'high', ['Bilateral congenital sensorineural hearing loss']);
  evalAR('Adult Lactose Intolerance', profile.lactase, 'L', 'l', 'mild', ['Post-dairy bloating/cramping in adulthood']);

  const evalXL = (name: string, pair: AllelePair, mut: string, affRisk: RiskLevel, symptoms: string[]) => {
    if (profile.sex === 'male') {
      if (pair[0] === mut) {
        healthFindings.push({ name, status: 'Affected', risk: affRisk, genotype: `X^${mut}Y`, symptoms });
      }
    } else {
      const count = (pair[0] === mut ? 1 : 0) + (pair[1] === mut ? 1 : 0);
      const gt = `X^${pair[0]}X^${pair[1]}`;
      if (count === 2) {
        healthFindings.push({ name, status: 'Affected', risk: affRisk, genotype: gt, symptoms });
      } else if (count === 1) {
        healthFindings.push({ name, status: 'Carrier', risk: 'carrier', genotype: gt, symptoms: ['X-linked female carrier (usually unaffected)'] });
      }
    }
  };

  evalXL('Red-Green Color Deficiency', profile.colorBlindness, 'c', 'mild', ['Altered red-green cone discrimination']);
  evalXL('G6PD Deficiency', profile.g6pd, 'g', 'moderate', ['Oxidative hemolytic episodes (fava beans / sulfa drugs)']);
  evalXL('Hemophilia A', profile.hemophiliaA, 'h', 'high', ['Factor VIII deficiency & prolonged bleeding']);
  evalXL('Male-Pattern Hair Loss (AR)', profile.baldness, 'a', 'mild', ['Elevated adult androgenetic alopecia susceptibility']);

  const fhCount = (profile.fhCholesterol[0] === 'L' ? 1 : 0) + (profile.fhCholesterol[1] === 'L' ? 1 : 0);
  if (fhCount > 0) {
    healthFindings.push({
      name: 'Familial Hypercholesterolemia (LDLR)',
      status: fhCount === 2 ? 'Severe / Lethal' : 'Affected',
      risk: fhCount === 2 ? 'critical' : 'high',
      genotype: canonicalPair(profile.fhCholesterol[0], profile.fhCholesterol[1], ['L', 'l']),
      symptoms: ['Lifelong severely elevated LDL cholesterol', 'Early cardiovascular prevention advised'],
    });
  }

  if (profile.brcaRisk.includes('B')) {
    healthFindings.push({
      name: 'Hereditary Cancer Susceptibility (BRCA1/2)',
      status: 'Affected',
      risk: 'high',
      genotype: canonicalPair(profile.brcaRisk[0], profile.brcaRisk[1], ['B', 'b']),
      symptoms: ['Elevated adult breast/ovarian/prostate cancer risk', 'Adult screening & genetic counseling advised'],
    });
  }

  const marfanCount = (profile.marfan[0] === 'M' ? 1 : 0) + (profile.marfan[1] === 'M' ? 1 : 0);
  if (marfanCount > 0) {
    healthFindings.push({
      name: 'Marfan Syndrome (FBN1)',
      status: marfanCount === 2 ? 'Severe / Lethal' : 'Affected',
      risk: marfanCount === 2 ? 'critical' : 'high',
      genotype: canonicalPair(profile.marfan[0], profile.marfan[1], ['M', 'm']),
      symptoms: ['Tall stature & arachnodactyly', 'Aortic root dilation risk', 'Ocular lens dislocation'],
    });
  }

  return {
    id: profile.id,
    name: profile.name,
    sex: profile.sex,
    karyotype: profile.sex === 'male' ? '46, XY' : '46, XX',
    physicalSummary,
    healthFindings,
    predictedHeightCm: profile.heightCm,
    bloodType,
    humanAppearance: appearance,
  };
}
