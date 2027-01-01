import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cat,
  Dna,
  Dog,
  Globe,
  Moon,
  PawPrint,
  Rabbit,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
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
import { type Language, UI_TEXT } from './i18n/ui';
import { localizeOffspring, localizeSimulation } from './i18n/localizeSimulation';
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
  // Default to Humanitor's crisp warm alabaster light studio theme
  return false;
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('cp-genetics-lang');
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Ignore storage restriction
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialTheme);
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [mode, setMode] = useState<SubjectMode>('human');
  const [species, setSpecies] = useState<AnimalSpeciesId>('cat');
  const [mobilePane, setMobilePane] = useState<MobilePane>('stage');
  const [bioModalOpen, setBioModalOpen] = useState(false);

  const t = UI_TEXT[lang];

  // Human Parents (default to Nusantara × Mediterranean for relatable, rich traits!)
  const [humanFather, setHumanFather] = useState<HumanParentProfile>(() =>
    createHumanFromPreset('nusantara', 'male', 'Father')
  );
  const [humanMother, setHumanMother] = useState<HumanParentProfile>(() =>
    createHumanFromPreset('nordic', 'female', 'Mother')
  );
  const [consanguineous, setConsanguineous] = useState(false);

  // Animal Parents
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

  const [rollSeed, setRollSeed] = useState<number>(() => 202701);
  const [crossSignal, setCrossSignal] = useState<number>(0);
  const [selectedOffspringId, setSelectedOffspringId] = useState<string>('');

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try {
      window.localStorage.setItem('cp-genetics-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage restriction
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('cp-genetics-lang', lang);
    } catch {
      // Ignore storage restriction
    }
  }, [lang]);

  // Exact genetic simulation + localization
  const rawSimulation = useMemo(() => {
    if (mode === 'human') {
      return simulateHumanCross(humanFather, humanMother, { consanguineous });
    }
    const pair = animals[species];
    return simulateAnimalCross(species, pair.sire, pair.dam);
  }, [mode, species, humanFather, humanMother, consanguineous, animals]);

  const simulation = useMemo(() => localizeSimulation(rawSimulation, lang), [rawSimulation, lang]);

  const sampledOffspring = useMemo<SimulatedOffspring[]>(() => {
    const rawList =
      mode === 'human'
        ? [1, 2, 3, 4].map((idx) => sampleHumanChild(humanFather, humanMother, rollSeed + idx * 7919, idx))
        : Array.from({ length: ANIMAL_SPECIES_META[species].defaultLitterSize }, (_, idx) =>
            sampleAnimalOffspring(species, animals[species].sire, animals[species].dam, rollSeed + (idx + 1) * 7919, idx + 1, false)
          );
    return rawList.map((child) => localizeOffspring(child, lang));
  }, [mode, species, humanFather, humanMother, animals, rollSeed, lang]);

  const activeOffspring = useMemo(() => {
    if (selectedOffspringId === simulation.mostLikelyOffspring.id) {
      return simulation.mostLikelyOffspring;
    }
    return sampledOffspring.find((o) => o.id === selectedOffspringId) ?? sampledOffspring[0] ?? simulation.mostLikelyOffspring;
  }, [selectedOffspringId, simulation.mostLikelyOffspring, sampledOffspring]);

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

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        {t.skipToContent}
      </a>

      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Dna size={18} />
            </div>
            <div className="brand-copy">
              <h1>{t.brandName}</h1>
              <span>{t.brandSubtitle}</span>
            </div>
          </div>
        </div>

        <nav className="mode-nav" aria-label="Simulation Mode">
          <div className="mode-segment" role="group" aria-label="Human or Animal">
            <button
              type="button"
              className={`mode-btn ${mode === 'human' ? 'active' : ''}`}
              onClick={() => {
                setMode('human');
                setSelectedOffspringId('');
              }}
            >
              <User size={15} aria-hidden="true" />
              <span>{t.human}</span>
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
              <span>{t.animal}</span>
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
                <span>{t.speciesNames.cat}</span>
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
                <span>{t.speciesNames.dog}</span>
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
                <span>{t.speciesNames.rabbit}</span>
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
                <span>{t.speciesNames.horse}</span>
              </button>
            </div>
          ) : null}
        </nav>

        <div className="topbar-right">
          {/* Bahasa Indonesia / English Toggle */}
          <div className="lang-switch" role="group" aria-label={t.languageAria}>
            <Globe size={13} aria-hidden="true" className="lang-globe" />
            <button
              type="button"
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'id' ? 'active' : ''}`}
              onClick={() => setLang('id')}
              aria-pressed={lang === 'id'}
            >
              ID
            </button>
          </div>

          <button type="button" className="toolbar-btn" onClick={handleRandomizeParents} title={t.randomize}>
            <Shuffle size={15} aria-hidden="true" />
            <span className="hide-sm">{t.randomize}</span>
          </button>
          <button type="button" className="toolbar-btn" onClick={() => setBioModalOpen(true)} title={t.guide}>
            <BookOpen size={15} aria-hidden="true" />
            <span className="hide-sm">{t.guide}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? t.lightThemeAria : t.darkThemeAria}
          >
            {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main id="main-workspace" className={`workspace mobile-pane-${mobilePane}`}>
        <ParentCustomizer
          lang={lang}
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
          lang={lang}
          mode={mode}
          speciesTitle={simulation.speciesTitle}
          scientificName={simulation.scientificName}
          chromosomeInfo={simulation.chromosomeInfo}
          gestationPeriod={simulation.gestationPeriod}
          maleLabel={mode === 'human' ? t.fatherTab : t.animalMaleTab[species]}
          femaleLabel={mode === 'human' ? t.motherTab : t.animalFemaleTab[species]}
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
          lang={lang}
          simulation={simulation}
          sampledOffspring={sampledOffspring}
          selectedOffspringId={activeOffspring.id}
          onSelectOffspring={setSelectedOffspringId}
        />
      </main>

      <nav className="mobile-bottom-nav" aria-label="Workspace Sections">
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'parents' ? 'active' : ''}`}
          onClick={() => setMobilePane('parents')}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>{t.mobileParents}</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'stage' ? 'active' : ''}`}
          onClick={() => setMobilePane('stage')}
        >
          <Dna size={18} aria-hidden="true" />
          <span>{t.mobileStage}</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${mobilePane === 'results' ? 'active' : ''}`}
          onClick={() => setMobilePane('results')}
        >
          <Activity size={18} aria-hidden="true" />
          <span>{t.mobileResults}</span>
        </button>
      </nav>

      <BiologyModal lang={lang} open={bioModalOpen} onClose={() => setBioModalOpen(false)} />
    </div>
  );
}

export default App;
