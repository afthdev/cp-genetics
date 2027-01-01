import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Cat,
  Dna,
  Dog,
  Moon,
  PawPrint,
  Rabbit,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  Activity,
} from 'lucide-react';
import type {
  AnimalParentProfileMap,
  AnimalSpeciesId,
  HumanParentProfile,
  Sex,
  SimulatedOffspring,
  SubjectMode,
} from './types/genetics';
import {
  createHumanFromPreset,
  HUMAN_PRESETS,
  humanProfileToAppearance,
  sampleHumanChild,
  simulateHumanCross,
} from './genetics/humanGenetics';
import {
  ANIMAL_SPECIES_META,
  animalProfileToAppearance,
  CAT_PRESETS,
  createAnimalFromPreset,
  DOG_PRESETS,
  HORSE_PRESETS,
  RABBIT_PRESETS,
  sampleAnimalOffspring,
  simulateAnimalCross,
} from './genetics/animalGenetics';
import { secureRandomSeed } from './genetics/mendelian';
import { Stage3D } from './components/Stage3D';
import { ParentCustomizer } from './components/ParentCustomizer';
import { ResultsPanel } from './components/ResultsPanel';
import { BiologyModal } from './components/BiologyModal';

type MobilePane = 'stage' | 'parents' | 'results';

interface AnimalStateStore {
  cat: { sire: AnimalParentProfileMap['cat']; dam: AnimalParentProfileMap['cat'] };
  dog: { sire: AnimalParentProfileMap['dog']; dam: AnimalParentProfileMap['dog'] };
  rabbit: { sire: AnimalParentProfileMap['rabbit']; dam: AnimalParentProfileMap['rabbit'] };
  horse: { sire: AnimalParentProfileMap['horse']; dam: AnimalParentProfileMap['horse'] };
}

function getInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem('cp-genetics-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage restriction
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialTheme);
  const [mode, setMode] = useState<SubjectMode>('human');
  const [species, setSpecies] = useState<AnimalSpeciesId>('cat');
  const [mobilePane, setMobilePane] = useState<MobilePane>('stage');
  const [bioModalOpen, setBioModalOpen] = useState(false);

  // Human Parents
  const [humanFather, setHumanFather] = useState<HumanParentProfile>(() =>
    createHumanFromPreset('mediterranean', 'male', 'Father (♂ XY)')
  );
  const [humanMother, setHumanMother] = useState<HumanParentProfile>(() =>
    createHumanFromPreset('nordic', 'female', 'Mother (♀ XX)')
  );
  const [consanguineous, setConsanguineous] = useState(false);

  // Animal Parents (state preserved independently across all 4 species)
  const [animals, setAnimals] = useState<AnimalStateStore>(() => ({
    cat: {
      sire: createAnimalFromPreset('cat', 'ginger-tabby', 'male'),
      dam: createAnimalFromPreset('cat', 'calico-queen', 'female'),
    },
    dog: {
      sire: createAnimalFromPreset('dog', 'blue-merle-aussie', 'male'),
      dam: createAnimalFromPreset('dog', 'black-tan-doberman', 'female'),
    },
    rabbit: {
      sire: createAnimalFromPreset('rabbit', 'netherland-dwarf', 'male'),
      dam: createAnimalFromPreset('rabbit', 'broken-holland-lop', 'female'),
    },
    horse: {
      sire: createAnimalFromPreset('horse', 'buckskin-overo', 'male'),
      dam: createAnimalFromPreset('horse', 'bay-tobiano', 'female'),
    },
  }));

  // Offspring sampling seed & mating cross animation counter
  const [rollSeed, setRollSeed] = useState<number>(() => 202701);
  const [crossSignal, setCrossSignal] = useState<number>(0);
  const [selectedOffspringId, setSelectedOffspringId] = useState<string>('');

  // Sync HTML theme attribute safely
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try {
      window.localStorage.setItem('cp-genetics-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage restriction
    }
  }, [darkMode]);

  // Exact genetic simulation
  const simulation = useMemo(() => {
    if (mode === 'human') {
      return simulateHumanCross(humanFather, humanMother, { consanguineous });
    }
    const pair = animals[species];
    return simulateAnimalCross(species, pair.sire, pair.dam);
  }, [mode, species, humanFather, humanMother, consanguineous, animals]);

  // Sampled Mendelian offspring / litter
  const sampledOffspring = useMemo<SimulatedOffspring[]>(() => {
    if (mode === 'human') {
      return [1, 2, 3, 4].map((idx) => sampleHumanChild(humanFather, humanMother, rollSeed + idx * 7919, idx));
    }
    const count = ANIMAL_SPECIES_META[species].defaultLitterSize;
    const pair = animals[species];
    return Array.from({ length: count }, (_, idx) =>
      sampleAnimalOffspring(species, pair.sire, pair.dam, rollSeed + (idx + 1) * 7919, idx + 1, false)
    );
  }, [mode, species, humanFather, humanMother, animals, rollSeed]);

  const activeOffspring = useMemo(() => {
    if (selectedOffspringId === simulation.mostLikelyOffspring.id) {
      return simulation.mostLikelyOffspring;
    }
    return sampledOffspring.find((o) => o.id === selectedOffspringId) ?? sampledOffspring[0] ?? simulation.mostLikelyOffspring;
  }, [selectedOffspringId, simulation.mostLikelyOffspring, sampledOffspring]);

  // Parent 3D visual descriptors
  const maleHumanApp = useMemo(() => (mode === 'human' ? humanProfileToAppearance(humanFather) : undefined), [mode, humanFather]);
  const femaleHumanApp = useMemo(() => (mode === 'human' ? humanProfileToAppearance(humanMother) : undefined), [mode, humanMother]);

  const maleAnimalApp = useMemo(
    () => (mode === 'animal' ? animalProfileToAppearance(species, animals[species].sire) : undefined),
    [mode, species, animals]
  );
  const femaleAnimalApp = useMemo(
    () => (mode === 'animal' ? animalProfileToAppearance(species, animals[species].dam) : undefined),
    [mode, species, animals]
  );

  // Handlers
  const handleHumanChange = useCallback((sex: Sex, next: HumanParentProfile) => {
    if (sex === 'male') setHumanFather(next);
    else setHumanMother(next);
  }, []);

  const handleApplyHumanPreset = useCallback((sex: Sex, presetId: string) => {
    const profile = createHumanFromPreset(presetId, sex);
    if (sex === 'male') setHumanFather(profile);
    else setHumanMother(profile);
  }, []);

  const handleAnimalChange = useCallback(
    <S extends AnimalSpeciesId>(sp: S, sex: Sex, next: AnimalParentProfileMap[S]) => {
      setAnimals((prev) => ({
        ...prev,
        [sp]: {
          ...prev[sp],
          [sex === 'male' ? 'sire' : 'dam']: next,
        },
      }));
    },
    []
  );

  const handleApplyAnimalPreset = useCallback((sp: AnimalSpeciesId, sex: Sex, presetId: string) => {
    const profile = createAnimalFromPreset(sp, presetId, sex);
    setAnimals((prev) => ({
      ...prev,
      [sp]: {
        ...prev[sp],
        [sex === 'male' ? 'sire' : 'dam']: profile,
      },
    }));
  }, []);

  const handleSimulateCross = useCallback(() => {
    const nextSeed = secureRandomSeed();
    setRollSeed(nextSeed);
    setSelectedOffspringId('');
    setCrossSignal((n) => n + 1);
  }, []);

  const handleRollOffspring = useCallback(() => {
    const nextSeed = secureRandomSeed();
    setRollSeed(nextSeed);
    setSelectedOffspringId('');
  }, []);

  const handleRandomizeParents = useCallback(() => {
    const seed = secureRandomSeed();
    if (mode === 'human') {
      const mIdx = seed % HUMAN_PRESETS.length;
      const fIdx = (Math.floor(seed / 7) + 1) % HUMAN_PRESETS.length;
      setHumanFather(createHumanFromPreset(HUMAN_PRESETS[mIdx]!.id, 'male'));
      setHumanMother(createHumanFromPreset(HUMAN_PRESETS[fIdx]!.id, 'female'));
    } else {
      const list =
        species === 'cat'
          ? CAT_PRESETS
          : species === 'dog'
            ? DOG_PRESETS
            : species === 'rabbit'
              ? RABBIT_PRESETS
              : HORSE_PRESETS;
      const sIdx = seed % list.length;
      const dIdx = (Math.floor(seed / 5) + 1) % list.length;
      handleApplyAnimalPreset(species, 'male', list[sIdx]!.id);
      handleApplyAnimalPreset(species, 'female', list[dIdx]!.id);
    }
    setRollSeed(seed);
    setSelectedOffspringId('');
    setCrossSignal((n) => n + 1);
  }, [mode, species, handleApplyAnimalPreset]);

  const currentSpeciesMeta = ANIMAL_SPECIES_META[species];

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to genetics simulator
      </a>

      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Dna size={18} />
            </div>
            <div className="brand-copy">
              <h1>Cross Piece Genetics</h1>
              <span>CPGenetics · 3D Inheritance Lab</span>
            </div>
          </div>
        </div>

        <nav className="mode-nav" aria-label="Simulation Subject Mode">
          <div className="mode-segment" role="group" aria-label="Choose Human or Animal">
            <button
              type="button"
              className={`mode-btn ${mode === 'human' ? 'active' : ''}`}
              onClick={() => {
                setMode('human');
                setSelectedOffspringId('');
              }}
            >
              <User size={15} aria-hidden="true" />
              <span>Human</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'animal' ? 'active' : ''}`}
              onClick={() => {
                setMode('animal');
                setSelectedOffspringId('');
              }}
            >
              <PawPrint size={15} aria-hidden="true" />
              <span>Animal</span>
            </button>
          </div>

          {mode === 'animal' ? (
            <div className="species-pills" role="group" aria-label="Animal Species">
              <button
                type="button"
                className={`species-pill ${species === 'cat' ? 'active' : ''}`}
                onClick={() => {
                  setSpecies('cat');
                  setSelectedOffspringId('');
                }}
              >
                <Cat size={14} aria-hidden="true" />
                <span>Cat</span>
              </button>
              <button
                type="button"
                className={`species-pill ${species === 'dog' ? 'active' : ''}`}
                onClick={() => {
                  setSpecies('dog');
                  setSelectedOffspringId('');
                }}
              >
                <Dog size={14} aria-hidden="true" />
                <span>Dog</span>
              </button>
              <button
                type="button"
                className={`species-pill ${species === 'rabbit' ? 'active' : ''}`}
                onClick={() => {
                  setSpecies('rabbit');
                  setSelectedOffspringId('');
                }}
              >
                <Rabbit size={14} aria-hidden="true" />
                <span>Rabbit</span>
              </button>
              <button
                type="button"
                className={`species-pill ${species === 'horse' ? 'active' : ''}`}
                onClick={() => {
                  setSpecies('horse');
                  setSelectedOffspringId('');
                }}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Horse</span>
              </button>
            </div>
          ) : null}
        </nav>

        <div className="topbar-right">
          <button
            type="button"
            className="toolbar-btn"
            onClick={handleRandomizeParents}
            title="Randomize parent presets and simulate cross"
          >
            <Shuffle size={15} aria-hidden="true" />
            <span className="hide-sm">Randomize</span>
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setBioModalOpen(true)}
            title="Biology & Genetics Methodology"
          >
            <BookOpen size={15} aria-hidden="true" />
            <span className="hide-sm">Biology</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to light studio theme' : 'Switch to dark studio theme'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main id="main-workspace" className={`workspace mobile-pane-${mobilePane}`}>
        <ParentCustomizer
          mode={mode}
          species={species}
          humanFather={humanFather}
          humanMother={humanMother}
          consanguineous={consanguineous}
          onChangeHumanParent={handleHumanChange}
          onApplyHumanPreset={handleApplyHumanPreset}
          onToggleConsanguineous={setConsanguineous}
          animalSire={animals[species].sire}
          animalDam={animals[species].dam}
          onChangeAnimalParent={handleAnimalChange}
          onApplyAnimalPreset={handleApplyAnimalPreset}
        />

        <Stage3D
          mode={mode}
          speciesTitle={simulation.speciesTitle}
          scientificName={simulation.scientificName}
          chromosomeInfo={simulation.chromosomeInfo}
          gestationPeriod={simulation.gestationPeriod}
          maleLabel={mode === 'human' ? 'Father (♂ XY)' : currentSpeciesMeta.maleTitle}
          femaleLabel={mode === 'human' ? 'Mother (♀ XX)' : currentSpeciesMeta.femaleTitle}
          maleHuman={maleHumanApp}
          femaleHuman={femaleHumanApp}
          maleAnimal={maleAnimalApp}
          femaleAnimal={femaleAnimalApp}
          activeOffspring={activeOffspring}
          darkMode={darkMode}
          crossSignal={crossSignal}
          onSimulateCross={handleSimulateCross}
          onRollOffspring={handleRollOffspring}
        />

        <ResultsPanel
          simulation={simulation}
          sampledOffspring={sampledOffspring}
          selectedOffspringId={activeOffspring.id}
          onSelectOffspring={setSelectedOffspringId}
        />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Workspace Sections">
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'parents' ? 'active' : ''}`}
          onClick={() => setMobilePane('parents')}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>Parents</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'stage' ? 'active' : ''}`}
          onClick={() => setMobilePane('stage')}
        >
          <Dna size={18} aria-hidden="true" />
          <span>3D Stage</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'results' ? 'active' : ''}`}
          onClick={() => setMobilePane('results')}
        >
          <Activity size={18} aria-hidden="true" />
          <span>Outcomes</span>
        </button>
      </nav>

      <BiologyModal open={bioModalOpen} onClose={() => setBioModalOpen(false)} />
    </div>
  );
}

export default App;
