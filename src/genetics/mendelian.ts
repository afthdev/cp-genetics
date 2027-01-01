import type { AllelePair, InheritancePattern, PunnettCell, PunnettMatrix, RiskLevel, Sex } from '../types/genetics';

/**
 * Sorts an autosomal diploid genotype according to a biological dominance hierarchy.
 * Example: canonicalPair('b', 'B', ['B', 'b']) -> 'Bb'
 */
export function canonicalPair(a: string, b: string, dominanceOrder: readonly string[]): string {
  const ia = dominanceOrder.indexOf(a);
  const ib = dominanceOrder.indexOf(b);
  const rankA = ia === -1 ? 999 : ia;
  const rankB = ib === -1 ? 999 : ib;
  const separator = a.length > 1 || b.length > 1 ? '/' : '';
  return rankA <= rankB ? `${a}${separator}${b}` : `${b}${separator}${a}`;
}

export interface AutosomalOutcomeRow {
  genotype: string;
  probability: number;
  alleles: AllelePair;
}

/**
 * Exact 2x2 Mendelian cross for a single autosomal locus.
 */
export function crossAutosomal(
  paternal: AllelePair,
  maternal: AllelePair,
  dominanceOrder: readonly string[]
): {
  distribution: AutosomalOutcomeRow[];
  grid: { paternalGamete: string; maternalGamete: string; genotype: string; alleles: AllelePair }[][];
} {
  const map = new Map<string, { count: number; alleles: AllelePair }>();
  const grid: { paternalGamete: string; maternalGamete: string; genotype: string; alleles: AllelePair }[][] = [];

  for (const pGamete of paternal) {
    const row: { paternalGamete: string; maternalGamete: string; genotype: string; alleles: AllelePair }[] = [];
    for (const mGamete of maternal) {
      const genotype = canonicalPair(pGamete, mGamete, dominanceOrder);
      const ia = dominanceOrder.indexOf(pGamete);
      const ib = dominanceOrder.indexOf(mGamete);
      const ordered: AllelePair = (ia === -1 ? 999 : ia) <= (ib === -1 ? 999 : ib) ? [pGamete, mGamete] : [mGamete, pGamete];
      row.push({ paternalGamete: pGamete, maternalGamete: mGamete, genotype, alleles: ordered });
      const existing = map.get(genotype);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(genotype, { count: 1, alleles: ordered });
      }
    }
    grid.push(row);
  }

  const distribution: AutosomalOutcomeRow[] = Array.from(map.entries()).map(([genotype, info]) => ({
    genotype,
    probability: info.count / 4,
    alleles: info.alleles,
  }));

  return { distribution, grid };
}

export interface XLinkedOutcomeRow {
  sex: Sex;
  genotype: string;
  alleles: AllelePair;
  probabilityOverall: number;
  probabilityWithinSex: number;
}

/**
 * Exact 2x2 X-linked cross.
 * Father passes [X_allele, 'Y']; Mother passes [X_m1, X_m2].
 */
export function crossXLinked(
  fatherPair: AllelePair,
  motherPair: AllelePair,
  dominanceOrder: readonly string[]
): {
  distribution: XLinkedOutcomeRow[];
  grid: { paternalGamete: string; maternalGamete: string; genotype: string; sex: Sex; alleles: AllelePair }[][];
} {
  const paternalGametes: [string, string] = [fatherPair[0], 'Y'];
  const maternalGametes: [string, string] = [motherPair[0], motherPair[1]];
  const map = new Map<string, { count: number; sex: Sex; alleles: AllelePair }>();
  const grid: { paternalGamete: string; maternalGamete: string; genotype: string; sex: Sex; alleles: AllelePair }[][] = [];

  for (const pGamete of paternalGametes) {
    const row: { paternalGamete: string; maternalGamete: string; genotype: string; sex: Sex; alleles: AllelePair }[] = [];
    for (const mGamete of maternalGametes) {
      const sex: Sex = pGamete === 'Y' ? 'male' : 'female';
      let genotype: string;
      let alleles: AllelePair;
      if (sex === 'male') {
        genotype = `X^${mGamete}Y`;
        alleles = [mGamete, 'Y'];
      } else {
        const ordered = canonicalPair(pGamete, mGamete, dominanceOrder);
        const ia = dominanceOrder.indexOf(pGamete);
        const ib = dominanceOrder.indexOf(mGamete);
        alleles = (ia === -1 ? 999 : ia) <= (ib === -1 ? 999 : ib) ? [pGamete, mGamete] : [mGamete, pGamete];
        genotype = `X^${alleles[0]}X^${alleles[1]}`;
        // Ensure canonical formatting matches alleles
        void ordered;
      }

      row.push({
        paternalGamete: pGamete === 'Y' ? 'Y' : `X^${pGamete}`,
        maternalGamete: `X^${mGamete}`,
        genotype,
        sex,
        alleles,
      });

      const key = `${sex}:${genotype}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { count: 1, sex, alleles });
      }
    }
    grid.push(row);
  }

  const distribution: XLinkedOutcomeRow[] = Array.from(map.values()).map((info) => ({
    sex: info.sex,
    genotype: info.sex === 'male' ? `X^${info.alleles[0]}Y` : `X^${info.alleles[0]}X^${info.alleles[1]}`,
    alleles: info.alleles,
    probabilityOverall: info.count / 4,
    probabilityWithinSex: info.count / 2,
  }));

  return { distribution, grid };
}

export interface DihybridCellRaw {
  paternalGamete: string;
  maternalGamete: string;
  locus1: AllelePair;
  locus2: AllelePair;
  genotype: string;
}

/**
 * Exact 4x4 dihybrid cross for two unlinked autosomal loci (Mendel's Law of Independent Assortment).
 */
export function crossTwoLocus(
  p1L1: AllelePair,
  p1L2: AllelePair,
  p2L1: AllelePair,
  p2L2: AllelePair,
  dom1: readonly string[],
  dom2: readonly string[]
): {
  paternalGametes: string[];
  maternalGametes: string[];
  cells: DihybridCellRaw[][];
} {
  const pGametes: [string, string][] = [
    [p1L1[0], p1L2[0]],
    [p1L1[0], p1L2[1]],
    [p1L1[1], p1L2[0]],
    [p1L1[1], p1L2[1]],
  ];
  const mGametes: [string, string][] = [
    [p2L1[0], p2L2[0]],
    [p2L1[0], p2L2[1]],
    [p2L1[1], p2L2[0]],
    [p2L1[1], p2L2[1]],
  ];

  const formatGamete = (g: [string, string]) => (g[0].length > 1 || g[1].length > 1 ? `${g[0]}·${g[1]}` : `${g[0]}${g[1]}`);

  const cells: DihybridCellRaw[][] = pGametes.map(([pa1, pa2]) =>
    mGametes.map(([ma1, ma2]) => {
      const g1 = canonicalPair(pa1, ma1, dom1);
      const g2 = canonicalPair(pa2, ma2, dom2);
      const i1a = dom1.indexOf(pa1);
      const i1b = dom1.indexOf(ma1);
      const l1: AllelePair = (i1a === -1 ? 999 : i1a) <= (i1b === -1 ? 999 : i1b) ? [pa1, ma1] : [ma1, pa1];
      const i2a = dom2.indexOf(pa2);
      const i2b = dom2.indexOf(ma2);
      const l2: AllelePair = (i2a === -1 ? 999 : i2a) <= (i2b === -1 ? 999 : i2b) ? [pa2, ma2] : [ma2, pa2];
      return {
        paternalGamete: formatGamete([pa1, pa2]),
        maternalGamete: formatGamete([ma1, ma2]),
        locus1: l1,
        locus2: l2,
        genotype: `${g1} ${g2}`,
      };
    })
  );

  return {
    paternalGametes: pGametes.map(formatGamete),
    maternalGametes: mGametes.map(formatGamete),
    cells,
  };
}

/**
 * Splits a total additive allele dosage (0..2*numLoci) into canonical diploid loci
 * (e.g., for 3 loci: dosage 3 -> [Aa, Bb, Cc], dosage 4 -> [AA, Bb, Cc], dosage 6 -> [AA, BB, CC]).
 */
export function dosageToAdditiveLoci(dosage: number, numLoci = 3): AllelePair[] {
  const clamped = Math.max(0, Math.min(numLoci * 2, Math.round(dosage)));
  const loci: AllelePair[] = [];
  let remaining = clamped;
  for (let i = 0; i < numLoci; i++) {
    const slotsLeft = numLoci - i - 1;
    // Spread alleles evenly first (heterozygotes) then fill homozygotes to match typical population heterozygosity
    if (remaining >= slotsLeft + 2) {
      loci.push(['M', 'M']);
      remaining -= 2;
    } else if (remaining >= 1) {
      loci.push(['M', 'm']);
      remaining -= 1;
    } else {
      loci.push(['m', 'm']);
    }
  }
  return loci;
}

/**
 * Exact discrete probability distribution for an N-locus additive polygenic trait
 * (such as human 3-locus melanin pigmentation: 0..6 active melanin alleles).
 */
export function crossPolygenicAdditive(
  paternalDosage: number,
  maternalDosage: number,
  numLoci = 3
): { dosage: number; probability: number }[] {
  const pLoci = dosageToAdditiveLoci(paternalDosage, numLoci);
  const mLoci = dosageToAdditiveLoci(maternalDosage, numLoci);

  let dist = new Map<number, number>([[0, 1]]);

  for (let i = 0; i < numLoci; i++) {
    const pPair = pLoci[i] ?? ['m', 'm'];
    const mPair = mLoci[i] ?? ['m', 'm'];
    const locusProbs = new Map<number, number>();
    for (const pg of pPair) {
      for (const mg of mPair) {
        const contrib = (pg === 'M' ? 1 : 0) + (mg === 'M' ? 1 : 0);
        locusProbs.set(contrib, (locusProbs.get(contrib) ?? 0) + 0.25);
      }
    }

    const next = new Map<number, number>();
    for (const [sumSoFar, probSoFar] of dist.entries()) {
      for (const [addVal, addProb] of locusProbs.entries()) {
        const total = sumSoFar + addVal;
        next.set(total, (next.get(total) ?? 0) + probSoFar * addProb);
      }
    }
    dist = next;
  }

  return Array.from(dist.entries())
    .filter(([, prob]) => prob > 1e-9)
    .sort((a, b) => a[0] - b[0])
    .map(([dosage, probability]) => ({ dosage, probability }));
}

export function buildPunnettMatrix(params: {
  id: string;
  title: string;
  geneSymbol: string;
  chromosome: string;
  pattern: InheritancePattern;
  paternalLabel?: string;
  maternalLabel?: string;
  paternalGametes: string[];
  maternalGametes: string[];
  cells: PunnettCell[][];
  summaryNote: string;
}): PunnettMatrix {
  return {
    id: params.id,
    title: params.title,
    geneSymbol: params.geneSymbol,
    chromosome: params.chromosome,
    pattern: params.pattern,
    paternalLabel: params.paternalLabel ?? 'Male (♂) Gametes',
    maternalLabel: params.maternalLabel ?? 'Female (♀) Gametes',
    paternalGametes: params.paternalGametes,
    maternalGametes: params.maternalGametes,
    cells: params.cells,
    summaryNote: params.summaryNote,
  };
}

/**
 * Deterministic Mulberry32 PRNG for reproducible tests and seeded sibling generation.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cryptographically strong random uint32 seed using Web Crypto API (with safe fallback).
 */
export function secureRandomSeed(): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] ?? 1337;
  }
  return Math.floor(Date.now() % 0xffffffff);
}

/**
 * Mendel's Law of Segregation: each gamete receives one of the two alleles with equal 50% probability.
 */
export function sampleGamete(pair: AllelePair, rng: () => number): string {
  return rng() < 0.5 ? pair[0] : pair[1];
}

export function sampleAutosomalPair(
  paternal: AllelePair,
  maternal: AllelePair,
  dominanceOrder: readonly string[],
  rng: () => number
): AllelePair {
  const a = sampleGamete(paternal, rng);
  const b = sampleGamete(maternal, rng);
  const ia = dominanceOrder.indexOf(a);
  const ib = dominanceOrder.indexOf(b);
  return (ia === -1 ? 999 : ia) <= (ib === -1 ? 999 : ib) ? [a, b] : [b, a];
}

export function sampleXLinkedPair(
  fatherPair: AllelePair,
  motherPair: AllelePair,
  childSex: Sex,
  dominanceOrder: readonly string[],
  rng: () => number
): AllelePair {
  const maternalX = sampleGamete(motherPair, rng);
  if (childSex === 'male') {
    return [maternalX, 'Y'];
  }
  const paternalX = fatherPair[0];
  const ia = dominanceOrder.indexOf(paternalX);
  const ib = dominanceOrder.indexOf(maternalX);
  return (ia === -1 ? 999 : ia) <= (ib === -1 ? 999 : ib) ? [paternalX, maternalX] : [maternalX, paternalX];
}

export function formatPercent(prob: number): string {
  const pct = prob * 100;
  if (pct === 0) return '0%';
  if (pct === 100) return '100%';
  if (Math.abs(pct - Math.round(pct)) < 0.05) return `${Math.round(pct)}%`;
  return `${pct.toFixed(1)}%`;
}

export function highestRiskLevel(levels: RiskLevel[]): RiskLevel {
  const order: RiskLevel[] = ['none', 'carrier', 'mild', 'moderate', 'high', 'critical'];
  let maxIdx = 0;
  for (const level of levels) {
    const idx = order.indexOf(level);
    if (idx > maxIdx) maxIdx = idx;
  }
  return order[maxIdx] ?? 'none';
}
