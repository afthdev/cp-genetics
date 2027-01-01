import { describe, expect, it } from 'vitest';
import { crossAutosomal, crossPolygenicAdditive, crossXLinked } from './mendelian';
import { createHumanFromPreset, sampleHumanChild, simulateHumanCross } from './humanGenetics';
import { createAnimalFromPreset, sampleAnimalOffspring, simulateAnimalCross } from './animalGenetics';

describe('Mendelian core combinatorics', () => {
  it('computes exact 1:2:1 heterozygous autosomal cross', () => {
    const res = crossAutosomal(['A', 'a'], ['A', 'a'], ['A', 'a']);
    const byGt = Object.fromEntries(res.distribution.map((r) => [r.genotype, r.probability]));
    expect(byGt['AA']).toBeCloseTo(0.25);
    expect(byGt['Aa']).toBeCloseTo(0.5);
    expect(byGt['aa']).toBeCloseTo(0.25);
  });

  it('computes exact sex-stratified X-linked recessive inheritance', () => {
    // Unaffected father (X^H Y) x Carrier mother (X^H X^h)
    const res = crossXLinked(['H', 'Y'], ['H', 'h'], ['H', 'h']);
    const sonsAffected = res.distribution.find((r) => r.sex === 'male' && r.alleles[0] === 'h');
    const daughtersCarrier = res.distribution.find((r) => r.sex === 'female' && r.genotype === 'X^HX^h');
    const daughtersAffected = res.distribution.find((r) => r.sex === 'female' && r.genotype === 'X^hX^h');

    expect(sonsAffected?.probabilityWithinSex).toBeCloseTo(0.5);
    expect(daughtersCarrier?.probabilityWithinSex).toBeCloseTo(0.5);
    expect(daughtersAffected).toBeUndefined();
  });

  it('conserves probability strictly to 1.0 in 3-locus additive polygenic skin model', () => {
    for (let p = 0; p <= 6; p++) {
      for (let m = 0; m <= 6; m++) {
        const dist = crossPolygenicAdditive(p, m, 3);
        const total = dist.reduce((acc, row) => acc + row.probability, 0);
        expect(total).toBeCloseTo(1.0, 8);
      }
    }
  });
});

describe('Human genetics & reproductive biology accuracy', () => {
  it('computes exact ABO blood type codominance (IAi x IBi -> 25% each)', () => {
    const father = { ...createHumanFromPreset('mediterranean', 'male'), abo: ['IA', 'i'] as [string, string] };
    const mother = { ...createHumanFromPreset('west-african', 'female'), abo: ['IB', 'i'] as [string, string] };
    const sim = simulateHumanCross(father, mother);
    const abo = sim.traits.find((t) => t.id === 'human-abo')!;

    expect(abo.outcomes).toHaveLength(4);
    for (const outcome of abo.outcomes) {
      expect(outcome.probability).toBeCloseTo(0.25);
    }
  });

  it('triggers Rh Maternal-Fetal Incompatibility alert ONLY when Mother is Rh- and Father carries Rh+', () => {
    const rhPosFather = { ...createHumanFromPreset('mediterranean', 'male'), rh: ['D', 'd'] as [string, string] };
    const rhNegMother = { ...createHumanFromPreset('nordic', 'female'), rh: ['d', 'd'] as [string, string] };
    const simRisk = simulateHumanCross(rhPosFather, rhNegMother);
    const rhAlert = simRisk.alerts.find((a) => a.id === 'alert-rh-incompatibility');
    expect(rhAlert).toBeDefined();
    expect(rhAlert?.probability).toBeCloseTo(0.5);

    const rhPosMother = { ...rhNegMother, rh: ['D', 'D'] as [string, string] };
    const rhNegFather = { ...rhPosFather, rh: ['d', 'd'] as [string, string] };
    const simSafe = simulateHumanCross(rhNegFather, rhPosMother);
    expect(simSafe.alerts.find((a) => a.id === 'alert-rh-incompatibility')).toBeUndefined();
  });

  it('calculates pediatric Tanner Mid-Parental Target Height accurately', () => {
    const father = { ...createHumanFromPreset('mediterranean', 'male'), heightCm: 180 };
    const mother = { ...createHumanFromPreset('nordic', 'female'), heightCm: 164 };
    const sim = simulateHumanCross(father, mother);

    // Son = (180 + (164 + 13)) / 2 = 178.5 cm
    // Daughter = ((180 - 13) + 164) / 2 = 165.5 cm
    expect(sim.heightPrediction?.sonCm).toBeCloseTo(178.5, 1);
    expect(sim.heightPrediction?.daughterCm).toBeCloseTo(165.5, 1);
  });

  it('computes exact X-linked Hemophilia A transmission and autosomal recessive Sickle Cell', () => {
    const father = {
      ...createHumanFromPreset('west-african', 'male'),
      sickleCell: ['A', 'S'] as [string, string],
      hemophiliaA: ['H', 'Y'] as [string, string],
    };
    const mother = {
      ...createHumanFromPreset('west-african', 'female'),
      sickleCell: ['A', 'S'] as [string, string],
      hemophiliaA: ['H', 'h'] as [string, string],
    };
    const sim = simulateHumanCross(father, mother);

    const sickle = sim.conditions.find((c) => c.id === 'cond-sickle-cell')!;
    expect(sickle.affectedProbability).toBeCloseTo(0.25);
    expect(sickle.carrierProbability).toBeCloseTo(0.5);
    expect(sickle.unaffectedProbability).toBeCloseTo(0.25);

    const hem = sim.conditions.find((c) => c.id === 'cond-hemophilia')!;
    expect(hem.maleRisk?.affected).toBeCloseTo(0.5);
    expect(hem.femaleRisk?.affected).toBeCloseTo(0);
    expect(hem.femaleRisk?.carrier).toBeCloseTo(0.5);

    // Verify all trait probabilities sum strictly to 1.0
    for (const trait of sim.traits) {
      const sum = trait.outcomes.reduce((acc, o) => acc + o.probability, 0);
      expect(sum).toBeCloseTo(1.0, 6);
    }

    const sampled = sampleHumanChild(father, mother, 12345, 1);
    expect(sampled.humanAppearance).toBeDefined();
    expect(['46, XY', '46, XX']).toContain(sampled.karyotype);
  });

  it('models Myopia (Miopia) polygenic risk accurately across None, Mild, and High parental states', () => {
    const baseF = createHumanFromPreset('nusantara', 'male');
    const baseM = createHumanFromPreset('nordic', 'female');

    // Neither parent myopic -> 12% baseline, severity 'none'
    const sim0 = simulateHumanCross({ ...baseF, myopia: 'none' }, { ...baseM, myopia: 'none' });
    const m0 = sim0.conditions.find((c) => c.id === 'cond-myopia')!;
    expect(m0.affectedProbability).toBeCloseTo(0.12);
    expect(m0.severity).toBe('none');

    // One parent mild myopic -> 35%
    const sim1 = simulateHumanCross({ ...baseF, myopia: 'mild' }, { ...baseM, myopia: 'none' });
    const m1 = sim1.conditions.find((c) => c.id === 'cond-myopia')!;
    expect(m1.affectedProbability).toBeCloseTo(0.35);
    expect(m1.severity).toBe('mild');

    // Both parents high myopia -> 78% + triggers alert
    const sim2 = simulateHumanCross({ ...baseF, myopia: 'high' }, { ...baseM, myopia: 'high' });
    const m2 = sim2.conditions.find((c) => c.id === 'cond-myopia')!;
    expect(m2.affectedProbability).toBeCloseTo(0.78);
    expect(m2.severity).toBe('high');
    expect(sim2.alerts.find((a) => a.id === 'alert-cond-myopia')).toBeDefined();
  });

  it('computes expanded health options: LDLR (AD), GJB2 Hearing Loss (AR), BRCA1/2 (AD), Asthma, T2D & X-linked AR Baldness', () => {
    const father = {
      ...createHumanFromPreset('nusantara', 'male'),
      asthma: 'affected' as const,
      type2Diabetes: 'affected' as const,
      fhCholesterol: ['L', 'l'] as [string, string],
      hearingLoss: ['G', 'g'] as [string, string],
      brcaRisk: ['B', 'b'] as [string, string],
      baldness: ['A', 'Y'] as [string, string],
    };
    const mother = {
      ...createHumanFromPreset('nordic', 'female'),
      asthma: 'affected' as const,
      type2Diabetes: 'none' as const,
      fhCholesterol: ['l', 'l'] as [string, string],
      hearingLoss: ['G', 'g'] as [string, string],
      brcaRisk: ['b', 'b'] as [string, string],
      baldness: ['A', 'a'] as [string, string],
    };
    const sim = simulateHumanCross(father, mother);

    expect(sim.conditions.find((c) => c.id === 'cond-asthma')?.affectedProbability).toBeCloseTo(0.55);
    expect(sim.conditions.find((c) => c.id === 'cond-t2d')?.affectedProbability).toBeCloseTo(0.4);
    expect(sim.conditions.find((c) => c.id === 'cond-fh')?.affectedProbability).toBeCloseTo(0.5);
    expect(sim.conditions.find((c) => c.id === 'cond-hearing-loss')?.affectedProbability).toBeCloseTo(0.25);
    expect(sim.conditions.find((c) => c.id === 'cond-hearing-loss')?.carrierProbability).toBeCloseTo(0.5);
    expect(sim.conditions.find((c) => c.id === 'cond-brca')?.affectedProbability).toBeCloseTo(0.5);
    expect(sim.conditions.find((c) => c.id === 'cond-baldness')?.maleRisk?.affected).toBeCloseTo(0.5);
  });
});

describe('Animal genetics & veterinary clinical alert accuracy', () => {
  it('models Feline X-linked Orange/Calico inheritance (Orange Tom x Black Queen)', () => {
    const sire = { ...createAnimalFromPreset('cat', 'ginger-tabby', 'male'), orange: ['O', 'Y'] as [string, string] };
    const dam = { ...createAnimalFromPreset('cat', 'siamese-point', 'female'), orange: ['o', 'o'] as [string, string] };
    const sim = simulateAnimalCross('cat', sire, dam);
    const orangeTrait = sim.traits.find((t) => t.id === 'cat-orange')!;

    // 50% of all kittens (100% of females) must be Tortoiseshell/Calico (X^O X^o)
    // 50% of all kittens (100% of males) must be Non-Orange (X^o Y)
    const tortie = orangeTrait.outcomes.find((o) => o.label.includes('Tortoiseshell / Calico'));
    const nonOrangeMale = orangeTrait.outcomes.find((o) => o.label.includes('Non-Orange Male'));
    expect(tortie?.probability).toBeCloseTo(0.5);
    expect(nonOrangeMale?.probability).toBeCloseTo(0.5);
  });

  it('flags critical Scottish Fold Fd/Fd OCD alert when both cats carry Fd', () => {
    const sire = createAnimalFromPreset('cat', 'scottish-fold-blue', 'male');
    const dam = createAnimalFromPreset('cat', 'scottish-fold-blue', 'female');
    const sim = simulateAnimalCross('cat', sire, dam);
    const alert = sim.alerts.find((a) => a.id === 'alert-cat-fdfd');
    expect(alert?.level).toBe('critical');
    expect(alert?.probability).toBeCloseTo(0.25);
  });

  it('flags CRITICAL Double Merle (MM) sensory deafness/blindness alert in Dogs', () => {
    const sire = createAnimalFromPreset('dog', 'blue-merle-aussie', 'male');
    const dam = createAnimalFromPreset('dog', 'red-merle-border', 'female');
    const sim = simulateAnimalCross('dog', sire, dam);
    const mmAlert = sim.alerts.find((a) => a.id === 'alert-dog-mm');
    expect(mmAlert?.level).toBe('critical');
    expect(mmAlert?.probability).toBeCloseTo(0.25);

    const puppy = sampleAnimalOffspring('dog', sire, dam, 404, 1);
    expect(puppy.animalAppearance?.species).toBe('dog');
  });

  it('flags Rabbit Lethal Peanut (Dw/Dw) and Megacolon Charlie (En/En) critical alerts', () => {
    const sire = createAnimalFromPreset('rabbit', 'broken-holland-lop', 'male');
    const dam = createAnimalFromPreset('rabbit', 'broken-holland-lop', 'female');
    const sim = simulateAnimalCross('rabbit', sire, dam);

    expect(sim.alerts.find((a) => a.id === 'alert-rabbit-peanut')?.probability).toBeCloseTo(0.25);
    expect(sim.alerts.find((a) => a.id === 'alert-rabbit-megacolon')?.probability).toBeCloseTo(0.25);
  });

  it('models Equine Cream Dilution (Palomino x Palomino) and OLWS Lethal White (O/n x O/n)', () => {
    const sire = createAnimalFromPreset('horse', 'palomino-overo', 'male');
    const dam = createAnimalFromPreset('horse', 'palomino-overo', 'female');
    const sim = simulateAnimalCross('horse', sire, dam);

    const cream = sim.traits.find((t) => t.id === 'horse-cream')!;
    const singleCream = cream.outcomes.find((o) => o.label.includes('Single Cream'));
    const doubleCream = cream.outcomes.find((o) => o.label.includes('Double Cream'));
    expect(singleCream?.probability).toBeCloseTo(0.5);
    expect(doubleCream?.probability).toBeCloseTo(0.25);

    const olws = sim.alerts.find((a) => a.id === 'alert-horse-olws');
    expect(olws?.level).toBe('critical');
    expect(olws?.probability).toBeCloseTo(0.25);
  });
});
