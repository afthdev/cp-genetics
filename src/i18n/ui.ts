import type { AnimalSpeciesId, InheritancePattern, RiskLevel } from '../types/genetics';

export type Language = 'en' | 'id';

export interface UiDictionary {
  brandName: string;
  brandSubtitle: string;
  skipToContent: string;
  human: string;
  animal: string;
  speciesNames: Record<AnimalSpeciesId, string>;
  randomize: string;
  guide: string;
  lightThemeAria: string;
  darkThemeAria: string;
  languageAria: string;

  // Mode toggle (Simple vs DNA Lab)
  panelParentsTitle: string;
  modeSimple: string;
  modeLab: string;
  modeSimpleHint: string;
  modeLabHint: string;
  fatherTab: string;
  motherTab: string;
  animalMaleTab: Record<AnimalSpeciesId, string>;
  animalFemaleTab: Record<AnimalSpeciesId, string>;

  // Presets & Simple Sections
  quickProfiles: string;
  presetLabels: Record<string, string>;
  sectionAppearance: string;
  sectionBloodHeight: string;
  sectionFeatures: string;
  sectionHealthOptional: string;
  sectionHealthHint: string;
  sectionAnimalCoat: string;
  sectionAnimalHealth: string;

  // Simple Human Labels
  adultHeight: string;
  skinTone: string;
  skinScaleLabels: string[];
  eyeColor: string;
  eyeBrown: string;
  eyeHazel: string;
  eyeGreen: string;
  eyeBlue: string;
  carriesLightEyes: string;
  hairColor: string;
  hairBlack: string;
  hairDarkBrown: string;
  hairBrown: string;
  hairBlonde: string;
  hairRed: string;
  hairAuburn: string;
  hairType: string;
  straight: string;
  wavy: string;
  curly: string;
  bloodGroup: string;
  rhFactor: string;
  rhPositive: string;
  rhNegative: string;
  dimples: string;
  freckles: string;
  cleftChin: string;
  freeEarlobes: string;
  consanguinityLabel: string;
  consanguinityDesc: string;

  // Health statuses (plain language)
  statusClear: string;
  statusCarrier: string;
  statusAffected: string;
  myopiaNone: string;
  myopiaMild: string;
  myopiaHigh: string;
  healthGroupCommon: string;
  healthGroupScreening: string;
  healthGroupHereditary: string;
  healthExplainNote: string;

  // Simple Animal Labels
  coatMainColor: string;
  coatPattern: string;
  coatLengthLabel: string;
  earShapeLabel: string;
  shortCoat: string;
  longCoat: string;
  rexCoat: string;
  uprightEars: string;
  foldedEars: string;
  floppyEars: string;
  lopEars: string;
  catOrangeLabel: string;
  catOrangeYes: string;
  catOrangeCalico: string;
  catOrangeNo: string;
  catBaseLabel: string;
  catDiluteLabel: string;
  catTabbyLabel: string;
  catSiameseLabel: string;
  catWhiteSpotLabel: string;
  catDomWhiteLabel: string;
  catFoldLabel: string;
  catPkdLabel: string;
  catPolyLabel: string;
  dogColorLabel: string;
  dogMerleLabel: string;
  dogMdr1Label: string;
  dogDmLabel: string;
  rabbitColorLabel: string;
  rabbitPatternLabel: string;
  rabbitDwarfLabel: string;
  rabbitSpotLabel: string;
  horseBaseLabel: string;
  horseCreamLabel: string;
  horsePatternLabel: string;
  horseGrayLabel: string;
  horseHyppLabel: string;

  // Stage Controls
  camParents: string;
  camTrio: string;
  camOffspring: string;
  simulateCross: string;
  tryAnotherChild: string;
  tryAnotherOffspring: string;
  dragHint: string;
  webglUnavailable: string;

  // Results Panel
  resultsTitle: string;
  tabSummary: string;
  tabDetails: string;
  tabDnaLab: string;
  summaryHeadlineHuman: string;
  summaryHeadlineAnimal: string;
  keyHighlights: string;
  highlightEye: string;
  highlightHair: string;
  highlightSkin: string;
  highlightBlood: string;
  highlightHeight: string;
  highlightCoat: string;
  highlightHealth: string;
  healthClearShort: string;
  healthWatchShort: string;
  healthCriticalShort: string;
  simulatedFamilyTitle: string;
  simulatedLitterTitle: string;
  clickToPreview3D: string;
  predictedHeightTitle: string;
  expectedSon: string;
  expectedDaughter: string;
  rangeLabel: string;
  allPhysicalOutcomes: string;
  allHealthSymptoms: string;
  affectedLabel: string;
  carrierLabel: string;
  unaffectedLabel: string;
  sonsLabel: string;
  daughtersLabel: string;
  symptomsHeading: string;
  mechanismHeading: string;
  guidanceHeading: string;
  lethalNoticePrefix: string;
  inspectPunnett: string;
  selectLocus: string;
  reproductionRef: string;
  clearIndividualNote: string;
  individualFindingsTitle: string;
  estLabel: string;
  severityLabels: Record<RiskLevel, string>;
  patternLabels: Record<InheritancePattern, string>;

  // Mobile Nav
  mobileParents: string;
  mobileStage: string;
  mobileResults: string;

  // Modal Guide
  modalTitle: string;
  modalCloseAria: string;
  modalCards: { title: string; body: string }[];
  modalDisclaimerTitle: string;
  modalDisclaimerBody: string;
}

export const UI_TEXT: Record<Language, UiDictionary> = {
  en: {
    brandName: 'Cross Piece Genetics',
    brandSubtitle: '3D Human & Animal Genetics Simulator',
    skipToContent: 'Skip to genetics simulator',
    human: 'Human',
    animal: 'Animal',
    speciesNames: { cat: 'Cat', dog: 'Dog', rabbit: 'Rabbit', horse: 'Horse' },
    randomize: 'Randomize',
    guide: 'Guide',
    lightThemeAria: 'Switch to light studio theme',
    darkThemeAria: 'Switch to dark studio theme',
    languageAria: 'Switch language between English and Bahasa Indonesia',

    panelParentsTitle: 'Set Up Parents',
    modeSimple: 'Simple',
    modeLab: 'DNA Lab',
    modeSimpleHint: 'Pick traits visually — we calculate the real biology for you.',
    modeLabHint: 'Full diploid allele controls (HH / Hh / hh) for genetics study.',
    fatherTab: 'Father (♂)',
    motherTab: 'Mother (♀)',
    animalMaleTab: { cat: 'Male Cat (♂)', dog: 'Male Dog (♂)', rabbit: 'Buck (♂)', horse: 'Stallion (♂)' },
    animalFemaleTab: { cat: 'Female Cat (♀)', dog: 'Female Dog (♀)', rabbit: 'Doe (♀)', horse: 'Mare (♀)' },

    quickProfiles: 'Quick Profiles',
    presetLabels: {
      nusantara: 'Indonesian / Nusantara',
      mediterranean: 'Mediterranean',
      nordic: 'Nordic Light',
      'west-african': 'West African',
      'east-asian': 'East Asian',
      'celtic-red': 'Celtic Redhead',
      'ginger-tabby': 'Ginger Tabby',
      'calico-queen': 'Calico Mosaic',
      'siamese-point': 'Siamese Point',
      'scottish-fold-blue': 'Blue Scottish Fold',
      'dominant-white': 'Pure White Odd-Eyed',
      'blue-merle-aussie': 'Blue Merle Shepherd',
      'red-merle-border': 'Red Merle Collie',
      'golden-retriever': 'Golden Retriever',
      'black-tan-doberman': 'Black & Tan',
      'blue-brindle': 'Blue Brindle',
      'netherland-dwarf': 'Chestnut Dwarf',
      'broken-holland-lop': 'Broken Spotted Lop',
      'himalayan-rex': 'Himalayan Rex',
      'blue-otter-standard': 'Blue Otter',
      'buckskin-overo': 'Buckskin Overo',
      'palomino-overo': 'Palomino Overo',
      'bay-tobiano': 'Bay Tobiano',
      'dapple-gray': 'Silver Gray',
      cremello: 'Ivory Cremello',
    },
    sectionAppearance: 'Appearance',
    sectionBloodHeight: 'Height & Blood Type',
    sectionFeatures: 'Facial Traits',
    sectionHealthOptional: 'Health & Inherited Risks (17 Checks)',
    sectionHealthHint: 'Tap to check Miopia (Myopia), Asthma, Diabetes, Cholesterol, Hearing, Thalassemia, Color Blindness & more.',
    sectionAnimalCoat: 'Coat, Ears & Appearance',
    sectionAnimalHealth: 'Health & Breeding Safety Checks',

    adultHeight: 'Adult Height',
    skinTone: 'Skin Tone',
    skinScaleLabels: ['Very Fair', 'Fair', 'Light Warm', 'Medium Olive', 'Tan Brown', 'Deep Brown', 'Deep Ebony'],
    eyeColor: 'Eye Color',
    eyeBrown: 'Brown',
    eyeHazel: 'Hazel',
    eyeGreen: 'Green',
    eyeBlue: 'Blue',
    carriesLightEyes: 'Carries hidden blue/green eye gene',
    hairColor: 'Hair Color',
    hairBlack: 'Black',
    hairDarkBrown: 'Dark Brown',
    hairBrown: 'Light Brown',
    hairBlonde: 'Blonde',
    hairRed: 'Copper Red',
    hairAuburn: 'Auburn',
    hairType: 'Hair Texture',
    straight: 'Straight',
    wavy: 'Wavy',
    curly: 'Curly',
    bloodGroup: 'Blood Type (ABO)',
    rhFactor: 'Rhesus (Rh)',
    rhPositive: 'Rh+ (Positive)',
    rhNegative: 'Rh− (Negative)',
    dimples: 'Cheek Dimples',
    freckles: 'Freckles',
    cleftChin: 'Cleft Chin',
    freeEarlobes: 'Free Earlobes',
    consanguinityLabel: 'Parents are 1st cousins',
    consanguinityDesc: 'Adds clinical counseling note on shared recessive risk (F = 6.25%)',

    statusClear: 'None',
    statusCarrier: 'Carrier',
    statusAffected: 'Affected',
    myopiaNone: 'Normal',
    myopiaMild: 'Mild–Mod',
    myopiaHigh: 'High (≤−6D)',
    healthGroupCommon: 'Eye & Common Family Risks',
    healthGroupScreening: 'Heart, Hearing & Cancer Screening',
    healthGroupHereditary: 'Blood, Metabolic & Classic Hereditary',
    healthExplainNote: 'Carrier = healthy parent who silently carries 1 copy of the gene. Polygenic traits (like Miopia) also depend on daily habits.',

    coatMainColor: 'Main Coat Color',
    coatPattern: 'Pattern & Markings',
    coatLengthLabel: 'Coat Length',
    earShapeLabel: 'Ear Shape',
    shortCoat: 'Short',
    longCoat: 'Long / Fluffy',
    rexCoat: 'Velvet Rex',
    uprightEars: 'Upright',
    foldedEars: 'Folded (Scottish)',
    floppyEars: 'Floppy / Drop',
    lopEars: 'Hanging Lop',
    catOrangeLabel: 'Orange / Calico Coat',
    catOrangeYes: 'Orange / Cream',
    catOrangeCalico: 'Calico / Tortie (♀)',
    catOrangeNo: 'Non-Orange',
    catBaseLabel: 'Base Pigment',
    catDiluteLabel: 'Soft / Dilute Coat (Blue, Cream, Lilac)',
    catTabbyLabel: 'Tabby Stripes',
    catSiameseLabel: 'Siamese Pointed Pattern',
    catWhiteSpotLabel: 'White Patches / Tuxedo',
    catDomWhiteLabel: 'Pure Dominant White (Deafness check)',
    catFoldLabel: 'Scottish Fold Ears (Joint OCD check)',
    catPkdLabel: 'Polycystic Kidney (PKD1)',
    catPolyLabel: 'Extra Toes (Polydactyl)',
    dogColorLabel: 'Base Coat Style',
    dogMerleLabel: 'Merle Pattern (Double Merle safety check)',
    dogMdr1Label: 'MDR1 Drug Sensitivity',
    dogDmLabel: 'Degenerative Myelopathy (SOD1)',
    rabbitColorLabel: 'Coat Color Type',
    rabbitPatternLabel: 'Base Pattern',
    rabbitDwarfLabel: 'True Dwarf Gene (Peanut lethality check)',
    rabbitSpotLabel: 'Broken Spotting (Megacolon check)',
    horseBaseLabel: 'Base Color',
    horseCreamLabel: 'Cream Dilution (Palomino / Buckskin / Cremello)',
    horsePatternLabel: 'Spotting Pattern (Tobiano / Frame Overo)',
    horseGrayLabel: 'Progressive Gray (Melanoma note)',
    horseHyppLabel: 'HYPP Muscle Condition',

    camParents: 'Parents',
    camTrio: 'Family Trio',
    camOffspring: 'Child / Offspring',
    simulateCross: 'Simulate Cross',
    tryAnotherChild: 'Try Another Child',
    tryAnotherOffspring: 'Roll New Litter',
    dragHint: 'Drag to rotate 3D · Scroll to zoom',
    webglUnavailable: '3D preview is unavailable on this device. All genetics predictions remain live.',

    resultsTitle: 'Offspring Results',
    tabSummary: 'Summary',
    tabDetails: 'Traits & Health',
    tabDnaLab: 'DNA Lab',
    summaryHeadlineHuman: 'Most Likely Child Outlook',
    summaryHeadlineAnimal: 'Most Likely Offspring Outlook',
    keyHighlights: 'At a Glance',
    highlightEye: 'Top Eye Color',
    highlightHair: 'Top Hair',
    highlightSkin: 'Likely Skin Tone',
    highlightBlood: 'Blood Type',
    highlightHeight: 'Target Height',
    highlightCoat: 'Top Coat Outcome',
    highlightHealth: 'Health Outlook',
    healthClearShort: 'Low Risk',
    healthWatchShort: 'Screening Advised',
    healthCriticalShort: 'Critical Warning',
    simulatedFamilyTitle: 'Sampled Children — Click Any to See in 3D',
    simulatedLitterTitle: 'Sampled Litter — Click Any to See in 3D',
    clickToPreview3D: 'Tap to inspect in 3D',
    predictedHeightTitle: 'Predicted Adult Height',
    expectedSon: 'Boy (♂)',
    expectedDaughter: 'Girl (♀)',
    rangeLabel: 'Typical range',
    allPhysicalOutcomes: 'All Physical Trait Chances',
    allHealthSymptoms: 'Health Conditions & Symptoms',
    affectedLabel: 'Affected',
    carrierLabel: 'Carrier',
    unaffectedLabel: 'Clear',
    sonsLabel: 'Sons (♂ XY)',
    daughtersLabel: 'Daughters (♀ XX)',
    symptomsHeading: 'What Symptoms Look Like',
    mechanismHeading: 'How It Happens Biologically',
    guidanceHeading: 'What to Know / Next Steps',
    lethalNoticePrefix: 'Severe / Lethal Homozygote Risk:',
    inspectPunnett: 'View Punnett Square',
    selectLocus: 'Choose Gene / Trait',
    reproductionRef: 'Biology Reference',
    clearIndividualNote: 'Clear of modeled genetic disorders in this simulated draw.',
    individualFindingsTitle: 'Health Notes for This Individual',
    estLabel: 'est.',
    severityLabels: {
      critical: 'Critical Risk',
      high: 'High Risk',
      moderate: 'Moderate Risk',
      mild: 'Mild Trait',
      carrier: 'Carrier Only',
      none: 'Clear',
    },
    patternLabels: {
      'autosomal-dominant': 'Dominant',
      'autosomal-recessive': 'Recessive',
      'x-linked-recessive': 'X-Linked',
      'x-linked-codominant': 'X-Linked Mosaic',
      codominant: 'Codominant',
      'incomplete-dominant': 'Blended Dominance',
      polygenic: 'Multi-Gene',
      epistatic: 'Multi-Gene Interaction',
    },

    mobileParents: 'Parents',
    mobileStage: '3D View',
    mobileResults: 'Results',

    modalTitle: 'How Cross Piece Genetics Works',
    modalCloseAria: 'Close guide',
    modalCards: [
      {
        title: '1. Simple for Everyone, Real Biology Inside',
        body: 'In Simple mode you just pick everyday traits (like eye color, blood type, or coat pattern). Behind the scenes, the app runs true Mendelian, X-linked, polygenic, and epistatic biological models.',
      },
      {
        title: '2. Why Boys & Girls Sometimes Differ (X-Linked)',
        body: 'Genes on the X chromosome behave differently by sex: males (XY) need only 1 maternal copy to express traits like red-green color blindness or orange cat coats, while females (XX) can be carriers or Calico mosaics.',
      },
      {
        title: '3. Safety Alerts in Human & Animal Reproduction',
        body: 'The simulator automatically checks critical biological risks such as maternal Rh− / fetal Rh+ incompatibility, Double Merle (MM) deafness/blindness, Equine Lethal White Overo (OO), Rabbit Peanut (DwDw), and Scottish Fold joint disease.',
      },
      {
        title: '4. Height & Skin Tone (Multi-Gene Traits)',
        body: 'Adult height uses the pediatric Tanner Mid-Parental Formula (±8.5 cm natural band), and skin pigmentation uses an exact 3-gene additive melanin model across 64 gamete combinations.',
      },
    ],
    modalDisclaimerTitle: 'Educational Simulation Notice',
    modalDisclaimerBody:
      'Cross Piece Genetics is built for biology education and family/breeding exploration. Real genetics includes environmental factors and rare mutations—always consult a doctor, genetic counselor, or veterinarian for clinical decisions.',
  },

  id: {
    brandName: 'Cross Piece Genetics',
    brandSubtitle: 'Simulator Genetika 3D Manusia & Hewan',
    skipToContent: 'Langsung ke simulator genetika',
    human: 'Manusia',
    animal: 'Hewan',
    speciesNames: { cat: 'Kucing', dog: 'Anjing', rabbit: 'Kelinci', horse: 'Kuda' },
    randomize: 'Acak',
    guide: 'Panduan',
    lightThemeAria: 'Ganti ke tema studio terang',
    darkThemeAria: 'Ganti ke tema studio gelap',
    languageAria: 'Ganti bahasa antara Bahasa Indonesia dan Inggris',

    panelParentsTitle: 'Atur Orang Tua / Induk',
    modeSimple: 'Sederhana',
    modeLab: 'Lab DNA',
    modeSimpleHint: 'Pilih ciri fisik secara visual — perhitungan biologinya otomatis akurat.',
    modeLabHint: 'Kontrol lengkap alel diploid (HH / Hh / hh) untuk belajar genetika.',
    fatherTab: 'Ayah (♂)',
    motherTab: 'Ibu (♀)',
    animalMaleTab: { cat: 'Kucing Jantan (♂)', dog: 'Anjing Jantan (♂)', rabbit: 'Kelinci Jantan (♂)', horse: 'Kuda Jantan (♂)' },
    animalFemaleTab: { cat: 'Kucing Betina (♀)', dog: 'Anjing Betina (♀)', rabbit: 'Kelinci Betina (♀)', horse: 'Kuda Betina (♀)' },

    quickProfiles: 'Profil Cepat',
    presetLabels: {
      nusantara: 'Indonesia / Nusantara',
      mediterranean: 'Mediterania',
      nordic: 'Nordik Cerah',
      'west-african': 'Afrika Barat',
      'east-asian': 'Asia Timur',
      'celtic-red': 'Rambut Merah Keltik',
      'ginger-tabby': 'Oren Belang (Tabby)',
      'calico-queen': 'Belang Tiga (Calico)',
      'siamese-point': 'Siamese Point',
      'scottish-fold-blue': 'Scottish Fold Abu',
      'dominant-white': 'Putih Polos Odd-Eye',
      'blue-merle-aussie': 'Blue Merle Shepherd',
      'red-merle-border': 'Red Merle Collie',
      'golden-retriever': 'Golden Retriever',
      'black-tan-doberman': 'Hitam & Cokelat Tan',
      'blue-brindle': 'Abu Belang Brindle',
      'netherland-dwarf': 'Kerdil Chestnut',
      'broken-holland-lop': 'Lop Totol Broken',
      'himalayan-rex': 'Himalayan Rex',
      'blue-otter-standard': 'Biru Otter Standar',
      'buckskin-overo': 'Buckskin Frame Overo',
      'palomino-overo': 'Palomino Frame Overo',
      'bay-tobiano': 'Bay Belang Tobiano',
      'dapple-gray': 'Abu-Abu Perak',
      cremello: 'Krem Gading (Cremello)',
    },
    sectionAppearance: 'Ciri Fisik',
    sectionBloodHeight: 'Tinggi Badan & Golongan Darah',
    sectionFeatures: 'Ciri Wajah',
    sectionHealthOptional: 'Kesehatan & Risiko Turunan (17 Cek)',
    sectionHealthHint: 'Buka untuk cek Miopia (Rabun Jauh), Asma, Diabetes, Kolesterol, Pendengaran, Thalassemia, Buta Warna, dll.',
    sectionAnimalCoat: 'Warna Bulu, Telinga & Fisik',
    sectionAnimalHealth: 'Cek Kesehatan & Keamanan Kawin',

    adultHeight: 'Tinggi Badan Dewasa',
    skinTone: 'Warna Kulit',
    skinScaleLabels: ['Sangat Cerah', 'Cerah Porselen', 'Kuning Langsat', 'Sawo Matang Cerah', 'Sawo Matang', 'Cokelat Gelap', 'Hitam Manis'],
    eyeColor: 'Warna Mata',
    eyeBrown: 'Cokelat',
    eyeHazel: 'Hazel',
    eyeGreen: 'Hijau',
    eyeBlue: 'Biru',
    carriesLightEyes: 'Membawa gen tersembunyi mata terang',
    hairColor: 'Warna Rambut',
    hairBlack: 'Hitam',
    hairDarkBrown: 'Cokelat Tua',
    hairBrown: 'Cokelat Muda',
    hairBlonde: 'Pirang',
    hairRed: 'Merah Tembaga',
    hairAuburn: 'Merah Gelap',
    hairType: 'Bentuk Rambut',
    straight: 'Lurus',
    wavy: 'Bergelombang',
    curly: 'Keriting',
    bloodGroup: 'Golongan Darah (ABO)',
    rhFactor: 'Faktor Rhesus (Rh)',
    rhPositive: 'Rh+ (Positif)',
    rhNegative: 'Rh− (Negatif)',
    dimples: 'Lesung Pipi',
    freckles: 'Bintik Wajah (Freckles)',
    cleftChin: 'Dagu Belah',
    freeEarlobes: 'Cuping Telinga Lepas',
    consanguinityLabel: 'Orang tua sepupu dekat (kekerabatan)',
    consanguinityDesc: 'Menampilkan catatan konseling peningkatan risiko gen resesif (F = 6,25%)',

    statusClear: 'Normal',
    statusCarrier: 'Pembawa',
    statusAffected: 'Mengidap',
    myopiaNone: 'Normal',
    myopiaMild: 'Ringan–Sedang',
    myopiaHigh: 'Tinggi (≤−6D)',
    healthGroupCommon: 'Mata & Risiko Keluarga Umum',
    healthGroupScreening: 'Skrining Jantung, Pendengaran & Kanker',
    healthGroupHereditary: 'Darah, Metabolik & Genetik Klasik',
    healthExplainNote: 'Pembawa (Carrier) = orang tua sehat yang diam-diam membawa 1 gen. Sifat multi-gen (seperti Miopia) juga dipengaruhi gaya hidup.',

    coatMainColor: 'Warna Utama Bulu',
    coatPattern: 'Pola & Corak Bulu',
    coatLengthLabel: 'Panjang Bulu',
    earShapeLabel: 'Bentuk Telinga',
    shortCoat: 'Pendek',
    longCoat: 'Panjang / Lebat',
    rexCoat: 'Beludru Rex',
    uprightEars: 'Tegak',
    foldedEars: 'Lipat (Scottish)',
    floppyEars: 'Jatuh / Turun',
    lopEars: 'Juntai (Lop)',
    catOrangeLabel: 'Gen Warna Oren / Belang Tiga',
    catOrangeYes: 'Oren / Krem',
    catOrangeCalico: 'Belang Tiga / Tortie (♀)',
    catOrangeNo: 'Bukan Oren',
    catBaseLabel: 'Warna Dasar Gelap',
    catDiluteLabel: 'Warna Lembut / Dilute (Abu, Krem, Lilac)',
    catTabbyLabel: 'Corak Belang (Tabby)',
    catSiameseLabel: 'Pola Siamese Point (Mata Biru)',
    catWhiteSpotLabel: 'Bercak Putih / Tuksedo',
    catDomWhiteLabel: 'Putih Dominan (Cek Risiko Tuli)',
    catFoldLabel: 'Telinga Lipat Scottish Fold (Cek Sendi OCD)',
    catPkdLabel: 'Penyakit Ginjal Polikistik (PKD1)',
    catPolyLabel: 'Jari Tambahan (Polidaktili)',
    dogColorLabel: 'Gaya Warna Dasar',
    dogMerleLabel: 'Corak Merle (Cek Bahaya Double Merle)',
    dogMdr1Label: 'Sensitivitas Obat MDR1',
    dogDmLabel: 'Mielopati Degeneratif (SOD1)',
    rabbitColorLabel: 'Jenis Warna Bulu',
    rabbitPatternLabel: 'Pola Dasar',
    rabbitDwarfLabel: 'Gen Kerdil Asli (Cek Risiko Peanut)',
    rabbitSpotLabel: 'Corak Totol Broken (Cek Megakolon)',
    horseBaseLabel: 'Warna Dasar Tubuh',
    horseCreamLabel: 'Gen Krim (Palomino / Buckskin / Cremello)',
    horsePatternLabel: 'Corak Belang (Tobiano / Frame Overo)',
    horseGrayLabel: 'Gen Abu Progresif (Catatan Melanoma)',
    horseHyppLabel: 'Gangguan Otot HYPP',

    camParents: 'Orang Tua',
    camTrio: 'Trio Keluarga',
    camOffspring: 'Anak / Keturunan',
    simulateCross: 'Simulasikan Persilangan',
    tryAnotherChild: 'Acak Anak Lain',
    tryAnotherOffspring: 'Acak Keturunan Lain',
    dragHint: 'Geser untuk putar 3D · Gulir untuk zoom',
    webglUnavailable: 'Pratinjau 3D tidak tersedia di perangkat ini. Semua perhitungan genetika tetap aktif.',

    resultsTitle: 'Hasil Kemungkinan Anak',
    tabSummary: 'Ringkasan',
    tabDetails: 'Detail & Gejala',
    tabDnaLab: 'Lab DNA',
    summaryHeadlineHuman: 'Gambaran Kemungkinan Anak',
    summaryHeadlineAnimal: 'Gambaran Kemungkinan Keturunan',
    keyHighlights: 'Ringkasan Cepat',
    highlightEye: 'Warna Mata Utama',
    highlightHair: 'Rambut Terkuat',
    highlightSkin: 'Perkiraan Kulit',
    highlightBlood: 'Golongan Darah',
    highlightHeight: 'Perkiraan Tinggi',
    highlightCoat: 'Pola Bulu Terkuat',
    highlightHealth: 'Status Kesehatan',
    healthClearShort: 'Risiko Rendah',
    healthWatchShort: 'Perlu Skrining',
    healthCriticalShort: 'Peringatan Penting',
    simulatedFamilyTitle: 'Contoh Anak — Klik untuk Lihat Model 3D',
    simulatedLitterTitle: 'Contoh Keturunan — Klik untuk Lihat Model 3D',
    clickToPreview3D: 'Klik untuk lihat 3D',
    predictedHeightTitle: 'Perkiraan Tinggi Badan Dewasa',
    expectedSon: 'Anak Laki-laki (♂)',
    expectedDaughter: 'Anak Perempuan (♀)',
    rangeLabel: 'Rentang alami',
    allPhysicalOutcomes: 'Semua Peluang Ciri Fisik',
    allHealthSymptoms: 'Kondisi Kesehatan & Gejala',
    affectedLabel: 'Mengidap',
    carrierLabel: 'Pembawa',
    unaffectedLabel: 'Aman / Normal',
    sonsLabel: 'Anak Laki-laki (♂ XY)',
    daughtersLabel: 'Anak Perempuan (♀ XX)',
    symptomsHeading: 'Gejala yang Mungkin Muncul',
    mechanismHeading: 'Penjelasan Biologis',
    guidanceHeading: 'Saran & Langkah Selanjutnya',
    lethalNoticePrefix: 'Risiko Homozigot Berat / Mematikan:',
    inspectPunnett: 'Lihat Kotak Punnett',
    selectLocus: 'Pilih Gen / Ciri',
    reproductionRef: 'Referensi Biologi Reproduksi',
    clearIndividualNote: 'Bebas dari gejala kelainan genetik yang disimulasikan pada contoh ini.',
    individualFindingsTitle: 'Catatan Kesehatan Individu Ini',
    estLabel: 'perkiraan',
    severityLabels: {
      critical: 'Risiko Kritis',
      high: 'Risiko Tinggi',
      moderate: 'Risiko Sedang',
      mild: 'Ciri Ringan',
      carrier: 'Pembawa Saja',
      none: 'Aman',
    },
    patternLabels: {
      'autosomal-dominant': 'Dominan',
      'autosomal-recessive': 'Resesif',
      'x-linked-recessive': 'Terkait Kromosom X',
      'x-linked-codominant': 'Mosaik Kromosom X',
      codominant: 'Kodominan',
      'incomplete-dominant': 'Dominasi Campuran',
      polygenic: 'Multi-Gen',
      epistatic: 'Interaksi Multi-Gen',
    },

    mobileParents: 'Orang Tua',
    mobileStage: '3D',
    mobileResults: 'Hasil',

    modalTitle: 'Cara Kerja Cross Piece Genetics',
    modalCloseAria: 'Tutup panduan',
    modalCards: [
      {
        title: '1. Mudah Dipahami Semua Orang, Akurat Secara Biologi',
        body: 'Di mode Sederhana Anda cukup memilih ciri sehari-hari (warna mata, golongan darah, warna bulu). Di balik layar, aplikasi menghitung hukum Mendel, terkait-X, poligenik, dan epistasis secara presisi.',
      },
      {
        title: '2. Mengapa Anak Laki-laki & Perempuan Bisa Berbeda (Terkait-X)',
        body: 'Gen pada kromosom X diwariskan berbeda berdasarkan jenis kelamin: jantan/laki-laki (XY) hanya butuh 1 salinan dari ibu (contoh: buta warna merah-hijau atau kucing oren), sedangkan betina/perempuan (XX) bisa menjadi pembawa atau kucing belang tiga (Calico).',
      },
      {
        title: '3. Peringatan Keamanan Reproduksi Manusia & Hewan',
        body: 'Simulator otomatis mendeteksi risiko penting seperti ketidakcocokan Rhesus Ibu Rh− dengan janin Rh+, Double Merle (tuli/buta pada anjing), Lethal White Overo pada kuda, sindrom Peanut pada kelinci kerdil, dan penyakit sendi Scottish Fold.',
      },
      {
        title: '4. Tinggi Badan & Warna Kulit (Sifat Multi-Gen)',
        body: 'Perkiraan tinggi dewasa memakai rumus medis Tanner Mid-Parental (±8,5 cm), sedangkan warna kulit dihitung secara eksak melalui 3 lokus melanin aditif (64 kombinasi gamet).',
      },
    ],
    modalDisclaimerTitle: 'Catatan Simulasi Edukasi',
    modalDisclaimerBody:
      'Cross Piece Genetics dibuat untuk edukasi biologi dan eksplorasi genetika. Genetika nyata dipengaruhi lingkungan dan mutasi langka — selalu konsultasikan dengan dokter, konselor genetik, atau dokter hewan untuk keputusan medis.',
  },
};
