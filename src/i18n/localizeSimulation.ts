import type {
  ClinicalAlert,
  ConditionPrediction,
  CrossSimulationResult,
  PunnettMatrix,
  SimulatedOffspring,
  TraitPrediction,
} from '../types/genetics';
import { formatPercent } from '../genetics/mendelian';
import type { Language } from './ui';

const PHRASE_MAP_ID: Record<string, string> = {
  // Human species & traits
  Human: 'Manusia',
  'Domestic Cat': 'Kucing Domestik',
  'Domestic Dog': 'Anjing Domestik',
  'Domestic Rabbit': 'Kelinci Domestik',
  'Domestic Horse': 'Kuda Domestik',
  'Iris Eye Color': 'Warna Mata (Iris)',
  'Hair Pigmentation': 'Warna Rambut',
  'Hair Texture & Curl': 'Bentuk & Tekstur Rambut',
  'Skin Pigmentation': 'Warna Kulit (Melanin)',
  'ABO Blood Type': 'Golongan Darah ABO',
  'Rh (Rhesus) Factor': 'Faktor Rhesus (Rh)',
  'Cheek Dimples': 'Lesung Pipi',
  'Facial Freckles (Ephelides)': 'Bintik Wajah (Freckles)',
  'Cleft Chin': 'Dagu Belah',
  'Earlobe Attachment': 'Bentuk Cuping Telinga',
  'Bitter Taste Sensitivity (PTC)': 'Kepekaan Rasa Pahit (PTC)',

  // Eye & Hair & Skin outcomes
  'Deep Brown': 'Cokelat Tua',
  'Warm Amber Brown': 'Cokelat Amber Hangat',
  'Light Brown': 'Cokelat Muda',
  Hazel: 'Hazel (Cokelat Kehijauan)',
  'Light Hazel / Amber': 'Hazel Terang / Amber',
  Green: 'Hijau',
  Blue: 'Biru',
  'Translucent Pale Blue / Violet (OCA1)': 'Biru Pucat Transparan (Albino OCA1)',
  'Jet Black': 'Hitam Pekat',
  'Espresso Brown': 'Cokelat Espresso',
  'Medium Brown': 'Cokelat Sedang',
  'Warm Chestnut Brown': 'Cokelat Kastanye Hangat',
  'Golden Honey Blonde': 'Pirang Madu Keemasan',
  'Light Blonde': 'Pirang Cerah',
  'Deep Auburn Red': 'Merah Gelap (Auburn)',
  'Copper Red': 'Merah Tembaga',
  'Strawberry Blonde': 'Pirang Stroberi',
  'Albinism White-Platinum': 'Putih Platinum (Albinisme)',
  Curly: 'Keriting',
  Wavy: 'Bergelombang',
  Straight: 'Lurus',
  'Type A': 'Golongan A',
  'Type B': 'Golongan B',
  'Type AB': 'Golongan AB',
  'Type O': 'Golongan O',
  'Rh+ (Positive)': 'Rh+ (Positif)',
  'Rh− (Negative)': 'Rh− (Negatif)',
  'Dimples Present': 'Berlesung Pipi',
  'No Dimples': 'Tanpa Lesung Pipi',
  'Freckles Likely': 'Cenderung Berbintik Wajah',
  'No Freckles': 'Tanpa Bintik Wajah',
  'Cleft Chin ': 'Dagu Belah',
  'Smooth Chin': 'Dagu Halus',
  'Free / Detached': 'Cuping Lepas',
  Attached: 'Cuping Menempel',
  'Bitter Taster': 'Peka Rasa Pahit',
  'Non-Taster': 'Tidak Peka Rasa Pahit',

  // Animal Traits
  'X-Linked Orange & Calico Mosaic': 'Gen Oren & Belang Tiga (Kromosom X)',
  'Eumelanin Base & Dilution': 'Warna Dasar Gelap & Dilusi',
  'Tabby Pattern (Agouti)': 'Corak Belang (Tabby)',
  'Colorpoint Restriction (Siamese)': 'Pola Siamese Point',
  'White Spotting (Tuxedo / Calico)': 'Bercak Putih (Tuksedo / Calico)',
  'Coat Length': 'Panjang Bulu',
  'Extension & Dominant Black (Epistasis)': 'Warna Dasar & Hitam Dominan (Epistasis)',
  'Pigment Shade & Dilution': 'Kepekatan Warna & Dilusi',
  'Agouti Pattern': 'Pola Agouti',
  'Ear Carriage & Coat Length': 'Bentuk Telinga',
  'Color Depth / Himalayan / Albino': 'Kedalaman Warna / Himalayan / Albino',
  'Agouti / Otter / Self Pattern': 'Pola Agouti / Otter / Polos',
  'Base Color & Dilution': 'Warna Dasar & Dilusi',
  'Ear Carriage & Fur Texture': 'Bentuk Telinga',
  'Rex Plush Fur': 'Bulu Beludru Rex',
  'Base Coat (Bay / Black / Chestnut)': 'Warna Dasar (Bay / Hitam / Chestnut)',
  'Cream Dilution (Palomino / Buckskin / Cremello)': 'Dilusi Krim (Palomino / Buckskin / Cremello)',
  'Tobiano Pinto Spotting': 'Corak Belang Tobiano',
};

const CONDITION_ID_TRANSLATIONS: Record<
  string,
  { name: string; symptoms: string[]; mechanism: string; guidance: string }
> = {
  'cond-myopia': {
    name: 'Miopia (Rabun Jauh / Mata Minus)',
    symptoms: [
      'Penglihatan jarak jauh buram (papan tulis, rambu jalan), sering menyipitkan mata, dan mata cepat lelah atau sakit kepala',
      'Pemanjangan sumbu bola mata yang biasanya bertambah cepat di usia sekolah 6–16 tahun',
      'Miopia Tinggi (≤ −6,00 D) meningkatkan risiko dewasa berupa ablasi retina, makulopati miopia, glaukoma, dan katarak dini',
      'Sangat bisa ditekan dengan kebiasaan: aktivitas luar ruangan ≥2 jam/hari di cahaya alami secara signifikan menurunkan risiko munculnya minus',
    ],
    mechanism:
      'Pewarisan multi-gen (PAX6, GJD2, ZNF644) mengatur pertumbuhan panjang sumbu bola mata dan berinteraksi erat dengan paparan cahaya alami serta aktivitas jarak dekat/layar.',
    guidance:
      'Periksakan mata anak ke dokter mata sejak usia 3–5 tahun (lebih awal bila orang tua Miopia Tinggi), biasakan bermain di luar ruangan ≥2 jam/hari, terapkan aturan layar 20-20-20, dan konsultasikan terapi kontrol miopia (atropin dosis rendah, ortokeratologi, atau lensa khusus).',
  },
  'cond-asthma': {
    name: 'Asma & Alergi Atopik',
    symptoms: [
      'Napas berbunyi mengi (wheezing), dada terasa sesak, batuk malam hari, atau sesak napas berulang',
      'Sering muncul bersamaan dengan rinitis alergi (bersin pagi/debu) atau eksim kulit anak',
      'Dipicu debu tungau, infeksi flu/virus, asap rokok, bulu hewan, atau udara dingin',
    ],
    mechanism:
      'Variasi multi-gen saluran napas (ORMDL3/GSDMB) dan respon imun alergi (IL4R) meningkatkan kepekaan bronkus dan antibodi IgE.',
    guidance:
      'Jaga rumah bebas asap rokok, kendalikan debu tungau/jamur, dan periksakan ke dokter anak bila batuk/mengi berulang muncul.',
  },
  'cond-t2d': {
    name: 'Risiko Diabetes Tipe 2',
    symptoms: [
      'Resistensi insulin dan peningkatan kadar gula darah puasa / HbA1c bertahap di usia dewasa',
      'Sering tanpa gejala di awal; tanda lanjut meliputi mudah haus, sering buang air kecil, cepat lelah, dan luka lambat sembuh',
      'Pola hidup aktif, makanan tinggi serat, dan berat badan ideal dapat menurunkan risiko genetik hingga lebih dari 50%',
    ],
    mechanism:
      'Varian genetik (terutama TCF7L2) menurunkan cadangan sekresi insulin sel beta pankreas dan meningkatkan kecenderungan resistensi insulin.',
    guidance:
      'Bangun kebiasaan olahraga rutin sejak dini, batasi minuman manis, dan lakukan cek gula darah puasa / HbA1c berkala saat dewasa.',
  },
  'cond-migraine': {
    name: 'Migrain Genetik (Familial)',
    symptoms: [
      'Sakit kepala berdenyut sebelah (4–72 jam) yang sering mulai muncul sejak usia remaja',
      'Sensitif terhadap cahaya terang (fotofobia), suara bising, dan disertai mual',
      'Sekitar 25–30% penderita melihat kilatan cahaya/garis zig-zag (aura visual) sebelum nyeri muncul',
    ],
    mechanism:
      'Kepekaan jalur saraf trigeminovaskular dan kanal ion otak yang diturunkan membuat ambang pemicu serangan migrain lebih rendah.',
    guidance:
      'Jaga pola tidur teratur, hidrasi cukup, catat pemicu pribadi, dan konsultasikan terapi pereda maupun pencegahan migrain modern.',
  },
  'cond-fh': {
    name: 'Hiperkolesterolemia Familial (Kolesterol Genetik LDLR)',
    symptoms: [
      'Kadar kolesterol jahat (LDL) sangat tinggi sejak lahir (>190 mg/dL pada heterozigot meski tubuh kurus & pola makan sehat)',
      'Dapat muncul benjolan lemak (xantoma) di tendon tumit/buku jari atau cincin putih di kornea mata usia muda',
      'Jika tidak ditangani meningkatkan risiko penyempitan pembuluh jantung dini; homozigot LL menyebabkan LDL ekstrem (>500 mg/dL) sejak anak-anak',
    ],
    mechanism:
      'Mutasi dominan gen reseptor LDL (LDLR) menghambat pembersihan kolesterol LDL dari aliran darah oleh hati.',
    guidance:
      'Cek profil lipid darah sejak usia anak (2–8 tahun bila orang tua mengidap) dan terapi penurun kolesterol dini untuk melindungi jantung jangka panjang.',
  },
  'cond-hearing-loss': {
    name: 'Gangguan Pendengaran Bawaan (Connexin 26 / GJB2)',
    symptoms: [
      'Penurunan pendengaran sensorineural kedua telinga (ringan hingga berat) sejak lahir atau masa bayi',
      'Bersifat nonsindromik — kecerdasan, keseimbangan, dan organ tubuh lain sepenuhnya normal',
      'Orang tua pembawa (Gg) memiliki pendengaran 100% normal',
    ],
    mechanism:
      'Mutasi resesif kedua alel gen GJB2 mengganggu protein Connexin 26 yang menjaga keseimbangan ion kalium di rumah siput (koklea) telinga dalam.',
    guidance:
      'Skrining pendengaran bayi baru lahir (OAE/BERA); alat bantu dengar dini, terapi wicara, atau implan koklea mendukung perkembangan bahasa penuh.',
  },
  'cond-brca': {
    name: 'Risiko Kanker Herediter (BRCA1 / BRCA2)',
    symptoms: [
      'TIDAK menyebabkan penyakit di masa anak-anak — meningkatkan risiko dewasa kanker payudara (45–72%) dan ovarium (17–44%) pada perempuan',
      'Pada pria dewasa meningkatkan risiko kanker prostat, payudara pria, dan pankreas',
      'Ayah dan ibu sama-sama mewariskan varian ini sebesar 50% ke tiap anak',
    ],
    mechanism:
      'Varian patogenik pada gen perbaikan DNA BRCA1 atau BRCA2 mengurangi kemampuan sel memperbaiki kerusakan rantai ganda DNA.',
    guidance:
      'Konseling genetik saat usia dewasa (mulai ~25 tahun), skrining MRI/mamografi lebih awal, dan rencana pencegahan personal bersama dokter onkologi.',
  },
  'cond-baldness': {
    name: 'Kebotakan Pola Pria (Alopesia Androgenetik)',
    symptoms: [
      'Penipisan rambut bertahap di pelipis (garis rambut mundur) dan puncak kepala pada pria mulai usia 20–40 tahun',
      'Anak laki-laki mewarisi lokus AR utama langsung dari kromosom X ibu (walau gen autosom dari ayah juga ikut berperan)',
      'Anak perempuan pembawa jarang mengalami kebotakan pola pria; mungkin mengalami penipisan merata ringan setelah menopause',
    ],
    mechanism:
      'Varian reseptor androgen (AR) pada kromosom X meningkatkan kepekaan folikel rambut kulit kepala terhadap hormon DHT.',
    guidance:
      'Kondisi jinak/kosmetik dewasa; pilihan dermatologi seperti minoxidil topikal dapat memperlambat penipisan bila diinginkan.',
  },
  'cond-sickle-cell': {
    name: 'Anemia Sel Sabit (Sickle Cell Disease)',
    symptoms: [
      'Serangan nyeri hebat berulang (krisis vaso-oklusif) saat kurang oksigen atau dehidrasi',
      'Anemia hemolitik kronis, mudah lelah, dan kulit/mata menguning (ikterus)',
      'Kerentanan lebih tinggi terhadap infeksi bakteri tertentu akibat gangguan limpa',
      'Pembawa (AS / Sickle Cell Trait) umumnya sehat tanpa gejala dan memiliki perlindungan parsial terhadap malaria berat',
    ],
    mechanism:
      'Mutasi tunggal pada gen beta-globin (HBB) membuat hemoglobin HbS menggumpal saat oksigen rendah, mengubah sel darah merah menjadi bentuk sabit yang kaku.',
    guidance:
      'Skrining elektroforesis hemoglobin bayi baru lahir, suplemen asam folat, vaksinasi lengkap, dan konseling genetik bila kedua orang tua pembawa (AS).',
  },
  'cond-cf': {
    name: 'Fibrosis Kistik (Cystic Fibrosis)',
    symptoms: [
      'Lendir saluran napas sangat kental sehingga memicu batuk kronis dan infeksi paru berulang',
      'Gangguan enzim pankreas yang menyulitkan penyerapan nutrisi dan lemak',
      'Kadar garam dalam keringat meningkat drastis',
      'Pada >95% pria pengidap terjadi tidak terbentuknya saluran sperma (CBAVD)',
    ],
    mechanism:
      'Kerusakan saluran ion klorida CFTR membuat cairan lendir di paru-paru dan pankreas menjadi sangat kering dan lengket.',
    guidance:
      'Skrining panel pembawa sebelum kehamilan, skrining bayi baru lahir, serta terapi modulator CFTR modern di dokter spesialis.',
  },
  'cond-thalassemia': {
    name: 'Beta-Thalassemia',
    symptoms: [
      'Thalassemia Mayor (tt): anemia berat sejak usia bayi, butuh transfusi rutin, pembesaran hati/limpa',
      'Thalassemia Minor (Tt / pembawa): anemia ringan atau tanpa gejala sama sekali',
      'Risiko penumpukan zat besi jika memerlukan transfusi darah jangka panjang',
    ],
    mechanism:
      'Berkurangnya produksi rantai beta-globin (HBB) membuat sel darah merah rapuh dan mudah pecah.',
    guidance:
      'Pemeriksaan darah lengkap (MCV/MCH) dan HbA2 pranikah sangat dianjurkan di Indonesia; hindari suplemen zat besi berlebih pada pembawa tanpa anjuran dokter.',
  },
  'cond-albinism': {
    name: 'Albinisme Okulokutan Tipe 1 (OCA1)',
    symptoms: [
      'Kulit, rambut, dan iris mata sangat cerah karena tidak terbentuknya pigmen melanin',
      'Mata sensitif cahaya terang (fotofobia), gerakan mata cepat tak sadar (nistagmus), dan ketajaman penglihatan berkurang',
      'Kulit sangat mudah terbakar sinar UV matahari',
    ],
    mechanism:
      'Kekurangan enzim tirosinase (TYR) pada kedua alel menghentikan produksi melanin di kulit, rambut, dan retina.',
    guidance:
      'Kontrol dokter mata anak sejak dini, kacamata pelindung UV, dan tabir surya SPF 50+ setiap hari.',
  },
  'cond-colorblind': {
    name: 'Buta Warna Merah-Hijau',
    symptoms: [
      'Sulit membedakan nuansa warna merah, oranye, kuning, dan hijau',
      'Anak laki-laki (XY) langsung mengalaminya jika mewarisi 1 gen X dari ibu; anak perempuan butuh dari ayah dan ibu',
      'Ketajaman penglihatan dan penglihatan malam tetap normal sepenuhnya',
    ],
    mechanism:
      'Perubahan gen reseptor cahaya kerucut (opsin) warna merah atau hijau pada kromosom X.',
    guidance:
      'Tes sederhana buku Ishihara di usia sekolah; kondisi jinak yang tidak memerlukan pengobatan medis.',
  },
  'cond-g6pd': {
    name: 'Defisiensi Enzim G6PD',
    symptoms: [
      'Pecahnya sel darah merah mendadak saat terpapar pemicu oksidatif (kacang fava, obat sulfa, obat malaria tertentu, atau infeksi)',
      'Penyakit kuning (ikterus) berkepanjangan pada bayi baru lahir',
      'Urine gelap, pucat, dan lemas saat kambuh; sehari-hari benar-benar sehat bila menghindari pemicu',
    ],
    mechanism:
      'Kekurangan enzim G6PD pada kromosom X membuat sel darah merah tidak terlindungi dari stres oksidatif.',
    guidance:
      'Tes enzim G6PD bayi baru lahir dan simpan daftar resmi obat/makanan yang harus dihindari.',
  },
  'cond-hemophilia': {
    name: 'Hemofilia A (Kekurangan Faktor VIII)',
    symptoms: [
      'Perdarahan sulit berhenti setelah luka ringan, cabut gigi, atau tindakan medis',
      'Memar dalam dan perdarahan spontan pada sendi (hemartrosis) pada kasus berat',
      'Perempuan pembawa (carrier) umumnya normal meski sebagian kecil bisa mengalami perdarahan ringan',
    ],
    mechanism:
      'Mutasi gen F8 pada kromosom X menurunkan kadar protein pembeku darah Faktor VIII.',
    guidance:
      'Konsultasi hematologi sebelum persalinan; terapi profilaksis Faktor VIII modern memungkinkan hidup aktif dan normal.',
  },
  'cond-marfan': {
    name: 'Sindrom Marfan',
    symptoms: [
      'Tubuh tinggi ramping dengan lengan, tungkai, dan jari yang panjang',
      'Pelebaran pangkal pembuluh darah utama jantung (aorta) yang perlu dipantau rutin',
      'Pergeseran lensa mata, rabun jauh berat, atau skoliosis tulang belakang',
    ],
    mechanism:
      'Mutasi dominan pada gen Fibrillin-1 (FBN1) melemahkan kekuatan jaringan ikat tubuh.',
    guidance:
      'Pemantauan rutin jantung (ekokardiografi), pemeriksaan mata, dan perlindungan obat sesuai dokter jantung.',
  },
  'cond-lactase': {
    name: 'Intoleransi Laktosa Dewasa',
    symptoms: [
      'Perut kembung, mulas, atau diare ringan setelah minum susu sapi segar di usia remaja/dewasa',
      'Saat bayi tetap bisa mencerna ASI/susu dengan normal sepenuhnya',
      'Sifat alami yang sangat umum di Asia Tenggara dan Indonesia',
    ],
    mechanism:
      'Aktivitas enzim laktase di usus halus menurun alami setelah masa kanak-kanak pada genotipe homozigot (ll).',
    guidance:
      'Gunakan susu bebas laktosa, yogurt/keju fermentasi, atau suplemen enzim laktase.',
  },
  // Animal conditions
  'cat-cond-fold': {
    name: 'Osteochondrodysplasia Scottish Fold (Kelainan Sendi OCD)',
    symptoms: [
      'Homozigot Fd/Fd: kelainan tulang dan sendi parah, ekor kaku menyatu, nyeri kronis berat',
      'Heterozigot Fd/fd: telinga terlipat dengan risiko radang sendi ringan hingga sedang seiring usia',
      'Kucing bertelinga lurus (fd/fd) bebas sepenuhnya dari kelainan tulang rawan ini',
    ],
    mechanism: 'Mutasi dominan TRPV4 mengganggu pembentukan tulang rawan di telinga dan seluruh persendian.',
    guidance: 'Dilarang keras mengawinkan sesama kucing telinga lipat (Fd/fd × Fd/fd) karena 25% anak akan cacat tulang berat.',
  },
  'cat-cond-white': {
    name: 'Risiko Tuli Bawaan Kucing Putih Dominan (Gen W)',
    symptoms: [
      'Bulu putih polos yang menutupi semua warna dasar genetiknya',
      'Risiko tuli sebelah atau kedua telinga sangat tinggi (65–85% jika bermata biru ganda; ~40% jika mata belang/odd-eye)',
      'Degenerasi saraf pendengaran telinga dalam sejak usia minggu pertama',
    ],
    mechanism: 'Gen KIT (W) menghambat migrasi sel melanosit yang penting bagi warna bulu sekaligus cairan koklea telinga dalam.',
    guidance: 'Lakukan tes pendengaran BAER pada anak kucing putih dan pelihara kucing tuli secara khusus di dalam ruangan.',
  },
  'cat-cond-pkd1': {
    name: 'Penyakit Ginjal Polikistik Kucing (PKD1)',
    symptoms: [
      'Munculnya kista cairan progresif di kedua ginjal sejak usia dewasa muda',
      'Gagal ginjal kronis (sering minum, sering kencing, berat badan turun)',
      'Embrio homozigot PP tidak dapat bertahan di dalam kandungan (mematikan embrio)',
    ],
    mechanism: 'Mutasi dominan gen PKD1 merusak struktur saluran ginjal kucing.',
    guidance: 'Lakukan tes DNA PKD1 sebelum membiakkan ras Persia/Exotic/Scottish Fold; jangan kawinkan kucing positif PKD1.',
  },
  'cat-cond-pd': {
    name: 'Polidaktili (Jari Kaki Tambahan)',
    symptoms: [
      'Memiliki jari ekstra ("cakar sarung tangan"), umumnya tidak berbahaya',
      'Kuku jari tambahan perlu dipotong rutin agar tidak tumbuh melengkung ke kulit',
    ],
    mechanism: 'Variasi dominan pada pengatur gen SHH saat pembentukan cakar embrio.',
    guidance: 'Ciri anatomi jinak; cukup cek pertumbuhan kuku tambahan saat grooming.',
  },
  'dog-cond-merle': {
    name: 'Sindrom Double Merle (Tuli & Kebutaan Bawaan)',
    symptoms: [
      'Double Merle (MM): kekurangan sel pigmen berat yang memicu tuli bawaan sebelah atau total',
      'Cacat mata: bola mata terlalu kecil (mikroftalmia), cacat iris, sensitif cahaya, hingga kebutaan',
      'Single Merle (Mm): corak belang perak indah & umumnya sehat (waspada merle tersembunyi pada anjing kuning/golden!)',
    ],
    mechanism: 'Dua salinan mutasi gen PMEL merusak migrasi melanosit penting pada koklea telinga dan struktur mata.',
    guidance: 'JANGAN PERNAH mengawinkan sesama anjing Merle (Mm × Mm). Selalu pasangkan Merle hanya dengan non-Merle (mm).',
  },
  'dog-cond-mdr1': {
    name: 'Keracunan Obat Multi-Drug (MDR1 / ABCB1)',
    symptoms: [
      'Keracunan saraf fatal (gemetar, sempoyongan, kebutaan, kejang) dari dosis normal ivermectin, loperamide, atau obat kemoterapi tertentu',
      'Anjing pembawa (Nm) juga memiliki toleransi obat lebih rendah sehingga perlu penyesuaian dosis dokter hewan',
    ],
    mechanism: 'Delesi gen ABCB1 menghilangkan pompa pelindung sawar darah-otak (P-glikoprotein).',
    guidance: 'Catat status MDR1 di buku vaksin dokter hewan dan gunakan obat antiparasit khusus yang aman untuk MDR1.',
  },
  'dog-cond-dm': {
    name: 'Mielopati Degeneratif Anjing (SOD1)',
    symptoms: [
      'Kelemahan kaki belakang bertahap tanpa nyeri yang muncul di usia senior (8+ tahun)',
      'Dapat berlanjut menjadi kelumpuhan kaki belakang akibat degenerasi saraf tulang belakang',
    ],
    mechanism: 'Mutasi resesif gen SOD1 menyebabkan penumpukan protein merusak pada serabut saraf tulang belakang.',
    guidance: 'Pasangkan anjing pembawa (Nd) hanya dengan pasangan bebas gen (NN).',
  },
  'dog-cond-cda': {
    name: 'Kerontokan Bulu Warna Dilusi (CDA)',
    symptoms: [
      'Penipisan bulu bertahap, helaian rambut rapuh, dan kulit kering bersisik pada anjing warna biru/isabella',
      'Mudah terjadi iritasi folikel kulit pada sebagian ras rentan',
    ],
    mechanism: 'Gumpalan pigmen besar pada genotipe dd melemahkan struktur batang bulu.',
    guidance: 'Gunakan sampo lembut pelembap, suplemen omega-3, dan perawatan kulit ke dokter hewan bila bulu menipis.',
  },
  'rabbit-cond-peanut': {
    name: 'Sindrom Kerdil Mematikan "Peanut" (Dw/Dw)',
    symptoms: [
      'Homozigot Dw/Dw ("Peanut"): tubuh sangat mungil abnormal, kaki belakang lemah, kepala membesar, tidak mampu menyusu',
      'Mematikan dalam 1–5 hari setelah lahir (100% fatal)',
      'Heterozigot Dw/dw adalah kelinci kerdil sehat; dw/dw ukuran normal',
    ],
    mechanism: 'Kehilangan kedua salinan gen pertumbuhan HMGA2 menghentikan perkembangan tubuh embrio.',
    guidance: 'Kawinkan True Dwarf (Dw/dw) dengan False Dwarf (dw/dw) untuk mendapat 50% anak kerdil sehat dengan 0% risiko Peanut!',
  },
  'rabbit-cond-megacolon': {
    name: 'Sindrom Megakolon Kelinci ("Charlie" En/En)',
    symptoms: [
      'Homozigot En/En ("Charlie"): bulu hampir putih penuh dengan sedikit bercak + kelainan saraf usus besar',
      'Kotoran berukuran besar lonjong tak normal, diare/sembelit bergantian, dan rentan kembung fatal (GI stasis)',
      'Heterozigot En/en menghasilkan kelinci totol Broken yang sehat tanpa megakolon',
    ],
    mechanism: 'Dua salinan gen KIT (En) mengganggu perkembangan saraf penggerak usus besar kelinci.',
    guidance: 'Kawinkan kelinci Broken (En/en) hanya dengan kelinci warna polos (en/en) agar 0% risiko Megakolon.',
  },
  'horse-cond-olws': {
    name: 'Sindrom Anak Kuda Putih Mematikan (OLWS — O/O)',
    symptoms: [
      'Homozigot O/O: lahir putih polos bermata biru namun usus besar tidak memiliki sel saraf penggerak',
      'Kolik berat tak terobati muncul dalam 12–24 jam pertama; 100% fatal',
      'Heterozigot O/n sehat sebagai kuda Frame Overo',
    ],
    mechanism: 'Mutasi homozigot EDNRB menghentikan migrasi sel saraf usus dan sel pigmen saat embrio.',
    guidance: 'JANGAN PERNAH mengawinkan dua kuda pembawa Frame Overo (O/n × O/n). Selalu tes DNA EDNRB sebelum kawin.',
  },
  'horse-cond-gray': {
    name: 'Kuda Abu Progresif & Risiko Melanoma Kulit',
    symptoms: [
      'Anak kuda lahir berwarna gelap/cokelat, lalu memutih bertahap menjadi abu-perak hingga usia 6–10 tahun',
      '70–80% kuda abu berusia di atas 15 tahun mengalami benjolan melanoma kulit (umumnya di bawah pangkal ekor)',
    ],
    mechanism: 'Duplikasi gen STX17 mempercepat proliferasi sel pigmen sehingga folikel memutih sekaligus meningkatkan risiko tumor pigmen.',
    guidance: 'Lakukan pemeriksaan kulit rutin di bawah pangkal ekor dan leher sejak usia 6 tahun.',
  },
  'horse-cond-hypp': {
    name: 'Paralisis Periodik Hiperkalemik (HYPP)',
    symptoms: [
      'Otot gemetar, kedutan mendadak, lemas, hingga jatuh sementara',
      'Dapat memicu penyempitan saluran napas saat serangan kalium tinggi berat (terutama homozigot H/H)',
    ],
    mechanism: 'Mutasi dominan saluran natrium otot (SCN4A) membuat otot terlalu sensitif terhadap kenaikan kalium darah.',
    guidance: 'Berikan pakan rendah kalium (hindari alfalfa/molase tinggi) dan hindari perkawinan H/H.',
  },
};

function translateText(text: string): string {
  if (PHRASE_MAP_ID[text]) return PHRASE_MAP_ID[text]!;
  return text
    .replace(/^Most Probable Profile$/i, 'Profil Paling Mungkin')
    .replace(/^Representative Kitten$/i, 'Kucing Paling Mungkin')
    .replace(/^Representative Puppy$/i, 'Anjing Paling Mungkin')
    .replace(/^Representative Kit$/i, 'Kelinci Paling Mungkin')
    .replace(/^Representative Foal$/i, 'Kuda Paling Mungkin')
    .replace(/Child #(\d+) \(Boy\)/g, 'Anak #$1 (Laki-laki)')
    .replace(/Child #(\d+) \(Girl\)/g, 'Anak #$1 (Perempuan)')
    .replace(/Kitten #(\d+)/g, 'Anak Kucing #$1')
    .replace(/Puppy #(\d+)/g, 'Anak Anjing #$1')
    .replace(/Kit #(\d+)/g, 'Anak Kelinci #$1')
    .replace(/Foal #(\d+)/g, 'Anak Kuda #$1')
    .replace(/Very Fair Ivory/g, 'Sangat Cerah Gading')
    .replace(/Fair Porcelain/g, 'Cerah Porselen')
    .replace(/Light Warm/g, 'Kuning Langsat')
    .replace(/Medium Olive/g, 'Sawo Matang Cerah')
    .replace(/Tan Golden Brown/g, 'Sawo Matang')
    .replace(/Rich Deep Brown/g, 'Cokelat Gelap')
    .replace(/Deep Ebony/g, 'Hitam Manis')
    .replace(/Orange \/ Cream Male/g, 'Jantan Oren / Krem')
    .replace(/Non-Orange Male/g, 'Jantan Bukan Oren')
    .replace(/Orange \/ Cream Female/g, 'Betina Oren / Krem')
    .replace(/Tortoiseshell \/ Calico Female/g, 'Betina Belang Tiga / Tortie')
    .replace(/Non-Orange Female/g, 'Betina Bukan Oren')
    .replace(/Dense Black/g, 'Hitam Pekat')
    .replace(/Blue \(Dilute Black\)/g, 'Abu-Abu Biru (Dilusi Hitam)')
    .replace(/Lilac \(Dilute Chocolate\)/g, 'Lilac (Dilusi Cokelat)')
    .replace(/Fawn \(Dilute Cinnamon\)/g, 'Fawn (Dilusi Kayu Manis)')
    .replace(/Chocolate/g, 'Cokelat')
    .replace(/Cinnamon/g, 'Kayu Manis')
    .replace(/Tabby \(Agouti Striped\)/g, 'Belang Tabby')
    .replace(/Solid \/ Self Coat/g, 'Polos Satu Warna')
    .replace(/Full Color \(Non-Pointed\)/g, 'Warna Penuh (Bukan Point)')
    .replace(/Siamese Point \(Blue Eyes\)/g, 'Siamese Point (Mata Biru)')
    .replace(/Burmese Sepia/g, 'Burmese Sepia')
    .replace(/Tonkinese Mink/g, 'Tonkinese Mink')
    .replace(/High White \/ Van Bicolor/g, 'Putih Dominan / Bicolor')
    .replace(/Tuxedo \/ Bicolor \/ Calico/g, 'Tuksedo / Bercak Putih')
    .replace(/No White Spotting/g, 'Tanpa Bercak Putih')
    .replace(/Shorthair/g, 'Bulu Pendek')
    .replace(/Longhair \(Plush\)/g, 'Bulu Panjang Lebat')
    .replace(/Longhair/g, 'Bulu Panjang')
    .replace(/Recessive Red \/ Golden/g, 'Keemasan / Golden')
    .replace(/Dominant Solid Eumelanin/g, 'Polos Gelap Dominan')
    .replace(/Brindle Striped/g, 'Belang Brindle')
    .replace(/A-Locus Patterned/g, 'Pola Agouti / Tan Points')
    .replace(/Black Pigment/g, 'Pigmen Hitam')
    .replace(/Blue \/ Slate Dilute/g, 'Abu-Abu Biru (Dilusi)')
    .replace(/Chocolate \/ Liver/g, 'Cokelat / Liver')
    .replace(/Isabella \/ Lilac Dilute/g, 'Isabella / Lilac')
    .replace(/Sable \/ Fawn/g, 'Cokelat Keemasan (Sable)')
    .replace(/Tan Points/g, 'Corak Tan Points')
    .replace(/Recessive Black/g, 'Hitam Polos Resesif')
    .replace(/Upright \/ Prick Ears/g, 'Telinga Tegak')
    .replace(/Drop \/ Floppy Ears/g, 'Telinga Jatuh / Turun')
    .replace(/Short Coat/g, 'Bulu Pendek')
    .replace(/Long Feathered Coat/g, 'Bulu Panjang Berumbai')
    .replace(/Full Color/g, 'Warna Penuh')
    .replace(/Chinchilla/g, 'Perak Chinchilla')
    .replace(/Himalayan Pointed/g, 'Himalayan Point (Mata Merah)')
    .replace(/Ruby-Eyed White Albino/g, 'Albino Putih Mata Merah')
    .replace(/Agouti \(Banded\)/g, 'Agouti (Berpita)')
    .replace(/Otter \/ Tan Pattern/g, 'Pola Otter (Perut Cerah)')
    .replace(/Self \/ Solid Coat/g, 'Polos Satu Warna')
    .replace(/Upright Ears/g, 'Telinga Tegak')
    .replace(/Lop Ears/g, 'Telinga Juntai (Lop)')
    .replace(/Standard Flyback Coat/g, 'Bulu Standar')
    .replace(/Velvet Plush Rex Coat/g, 'Bulu Beludru Rex')
    .replace(/Chestnut \/ Sorrel Base/g, 'Dasar Merah Chestnut')
    .replace(/Bay Base/g, 'Dasar Bay (Cokelat Surai Hitam)')
    .replace(/True Black Base/g, 'Dasar Hitam Pekat')
    .replace(/Double Cream \(Cremello \/ Perlino\)/g, 'Krim Ganda (Cremello / Perlino — Mata Biru)')
    .replace(/Single Cream \(Palomino \/ Buckskin \/ Smoky\)/g, 'Krim Tunggal (Palomino / Buckskin)')
    .replace(/No Cream Dilution/g, 'Tanpa Dilusi Krim')
    .replace(/Tobiano Pinto/g, 'Belang Tobiano')
    .replace(/Non-Tobiano/g, 'Tanpa Belang Tobiano')
    .replace(/Affected Son/g, 'Anak Laki-laki Mengidap')
    .replace(/Unaffected Son/g, 'Anak Laki-laki Normal')
    .replace(/Affected Daughter/g, 'Anak Perempuan Mengidap')
    .replace(/Carrier Daughter/g, 'Anak Perempuan Pembawa')
    .replace(/Unaffected Daughter/g, 'Anak Perempuan Normal')
    .replace(/Straight Ears/g, 'Telinga Lurus')
    .replace(/Folded Ears/g, 'Telinga Lipat')
    .replace(/Floppy Ears/g, 'Telinga Jatuh')
    .replace(/Standard Fur/g, 'Bulu Standar')
    .replace(/Plush Rex/g, 'Bulu Beludru Rex')
    .replace(/Black Eumelanin/g, 'Pigmen Hitam')
    .replace(/Progressive Gray/g, 'Abu Progresif')
    .replace(/Permanent Base/g, 'Warna Tetap')
    .replace(/True Dwarf/g, 'Kerdil Asli')
    .replace(/No Tobiano/g, 'Tanpa Tobiano')
    .replace(/Non-Overo/g, 'Bukan Overo')
    .replace(/\bDense\b/g, 'Pekat')
    .replace(/\bDilute\b/g, 'Dilusi')
    .replace(/(?<!Belang )\bTabby\b/g, 'Belang Tabby')
    .replace(/\bSolid\b/g, 'Polos')
    .replace(/\bBroken\b/g, 'Totol Broken')
    .replace(/\bAffected\b/g, 'Mengidap')
    .replace(/\bCarrier\b/g, 'Pembawa')
    .replace(/\bUnaffected\b/g, 'Normal')
    .replace(/\bClear\b/g, 'Aman')
    .replace(/High Myopia \(Miopia Tinggi\)/g, 'Miopia Tinggi (≤ −6,00 D)')
    .replace(/Myopia \(Nearsightedness \/ Miopia\)/g, 'Miopia (Rabun Jauh / Mata Minus)')
    .replace(/Asthma & Atopic Allergies/g, 'Asma & Alergi Atopik')
    .replace(/Type 2 Diabetes Predisposition/g, 'Risiko Diabetes Tipe 2')
    .replace(/Familial Migraine/g, 'Migrain Genetik')
    .replace(/Familial Hypercholesterolemia \(LDLR\)/g, 'Hiperkolesterolemia Familial (LDLR)')
    .replace(/Congenital Hearing Loss \(GJB2\)/g, 'Gangguan Pendengaran Bawaan (GJB2)')
    .replace(/Hereditary Cancer Susceptibility \(BRCA1\/2\)/g, 'Risiko Kanker Herediter (BRCA1/2)')
    .replace(/Male-Pattern Hair Loss \(AR\)/g, 'Kebotakan Pola Pria (AR)')
    .replace(/High Myopia Risk/g, 'Risiko Miopia Tinggi')
    .replace(/Myopia Susceptible/g, 'Rentan Miopia')
    .replace(/Elevated Risk/g, 'Risiko Meningkat')
    .replace(/Moderate Risk/g, 'Risiko Sedang')
    .replace(/Baseline Risk/g, 'Risiko Dasar')
    .replace(/Severe Homozygous FH \(LL\)/g, 'FH Homozigot Berat (LL)')
    .replace(/Heterozygous FH \(Ll\)/g, 'FH Heterozigot (Ll)')
    .replace(/Normal LDL \(ll\)/g, 'LDL Normal (ll)')
    .replace(/Variant Inherited \(B_\)/g, 'Mewarisi Varian (B_)')
    .replace(/Negative \(bb\)/g, 'Negatif (bb)')
    .replace(/Childhood myopia risk:/g, 'Risiko miopia anak:')
    .replace(/Severe\/High Myopia sub-risk:/g, 'Sub-risiko Miopia Tinggi:')
    .replace(/Empirical offspring risk:/g, 'Estimasi risiko keturunan:')
    .replace(/\(polygenic \+ environmental interaction\)/g, '(interaksi multi-gen & lingkungan)')
    .replace(/Variant inherited:/g, 'Mewarisi varian:')
    .replace(/Negative:/g, 'Negatif:')
    .replace(/Melanin Alleles/g, 'Alel Melanin');
}

function localizeAlert(alert: ClinicalAlert): ClinicalAlert {
  const pct = typeof alert.probability === 'number' ? formatPercent(alert.probability) : '';
  if (alert.id === 'alert-rh-incompatibility') {
    return {
      ...alert,
      title: 'Risiko Ketidakcocokan Rhesus Ibu & Janin (HDN)',
      summary: `Ibu bergolongan Rh− (dd) sedangkan Ayah membawa Rh+. Terdapat peluang ${pct} setiap kehamilan membawa janin Rh+ yang dapat memicu antibodi anti-D pada ibu.`,
      recommendation:
        'Suntikan pencegahan standar Rho(D) immune globulin (RhoGAM) pada usia kehamilan 28 minggu dan maksimal 72 jam pascapersalinan mencegah gangguan ini secara efektif.',
    };
  }
  if (alert.id === 'alert-consanguinity') {
    return {
      ...alert,
      title: 'Catatan Kekerabatan Dekat (Koefisien F = 6,25%)',
      summary:
        'Pernikahan sepupu pertama berbagi sekitar 12,5% DNA identik dari leluhur yang sama, meningkatkan risiko dasar kelainan resesif langka dari ~2–3% menjadi ~4–6%.',
      recommendation: 'Disarankan melakukan skrining pembawa (carrier screening) yang lebih luas bersama dokter sebelum kehamilan.',
    };
  }
  if (alert.id.startsWith('alert-clear') || alert.id.endsWith('-clear')) {
    return {
      ...alert,
      title: 'Profil Risiko Genetik Rendah',
      summary: 'Tidak terdeteksi kelainan genetik berat atau ketidakcocokan berbahaya dari kombinasi orang tua/induk yang dipilih saat ini.',
      recommendation: 'Tetap jalani perawatan kehamilan atau pemeriksaan kesehatan rutin sesuai anjuran medis.',
    };
  }
  if (alert.id === 'alert-cat-fdfd') {
    return {
      ...alert,
      title: 'Peringatan Penting: Risiko Scottish Fold Homozigot (Fd/Fd)',
      summary: `Mengawinkan dua kucing bertelinga lipat berisiko ${pct} melahirkan anak Fd/Fd dengan kelainan tulang & sendi berat yang sangat menyakitkan.`,
      recommendation: 'Kawinkan kucing telinga lipat hanya dengan kucing bertelinga lurus (fd/fd).',
    };
  }
  if (alert.id === 'alert-cat-pkd') {
    return {
      ...alert,
      title: 'Risiko Penyakit Ginjal Polikistik (PKD1)',
      summary: `Terdapat peluang ${pct} anak kucing mewarisi mutasi ginjal PKD1 (homozigot PP mematikan sejak embrio).`,
      recommendation: 'Lakukan tes DNA PKD1 dan hindari membiakkan kucing positif PKD1.',
    };
  }
  if (alert.id === 'alert-cat-white') {
    return {
      ...alert,
      title: 'Risiko Tuli Bawaan Kucing Putih Dominan (W)',
      summary: `${pct} anak kucing akan mewarisi bulu putih dominan (W) yang berkaitan erat dengan risiko tuli bawaan, terutama jika bermata biru.`,
      recommendation: 'Lakukan tes pendengaran BAER pada usia 6–8 minggu.',
    };
  }
  if (alert.id === 'alert-dog-mm') {
    return {
      ...alert,
      title: 'BAHAYA KRITIS: Risiko Double Merle (MM) Tuli & Buta',
      summary: `Mengawinkan dua anjing Merle memberi peluang ${pct} melahirkan anak Double Merle (MM) yang rentan tuli bawaan dan kebutaan parah.`,
      recommendation: 'Jangan pernah kawinkan Merle × Merle. Pasangkan Merle hanya dengan anjing non-Merle (mm).',
    };
  }
  if (alert.id === 'alert-dog-mdr1') {
    return {
      ...alert,
      title: 'Risiko Keracunan Obat MDR1 (ABCB1)',
      summary: `${pct} anak anjing berisiko mengidap mutasi MDR1 homozigot (mm) yang sangat sensitif terhadap ivermectin dan beberapa obat hewan.`,
      recommendation: 'Lakukan tes DNA MDR1 sebelum pemberian obat cacing pertama.',
    };
  }
  if (alert.id === 'alert-dog-dm') {
    return {
      ...alert,
      title: 'Risiko Mielopati Degeneratif (SOD1)',
      summary: `${pct} anak anjing mewarisi genotipe SOD1 (dd) yang meningkatkan risiko kelemahan saraf belakang di usia tua.`,
      recommendation: 'Hindari mengawinkan sesama anjing pembawa SOD1.',
    };
  }
  if (alert.id === 'alert-rabbit-peanut') {
    return {
      ...alert,
      title: 'BAHAYA: Risiko Sindrom Kerdil Mematikan "Peanut" (Dw/Dw)',
      summary: `Mengawinkan sesama kelinci True Dwarf memberi peluang ${pct} melahirkan anak Dw/Dw yang gagal bertahan hidup lebih dari beberapa hari.`,
      recommendation: 'Kawinkan True Dwarf (Dw/dw) dengan False Dwarf (dw/dw) untuk menghilangkan risiko kematian.',
    };
  }
  if (alert.id === 'alert-rabbit-megacolon') {
    return {
      ...alert,
      title: 'BAHAYA: Risiko Sindrom Megakolon "Charlie" (En/En)',
      summary: `Mengawinkan sesama kelinci totol Broken memberi peluang ${pct} melahirkan anak En/En dengan gangguan saraf usus besar kronis.`,
      recommendation: 'Kawinkan kelinci Broken (En/en) hanya dengan kelinci warna polos (en/en).',
    };
  }
  if (alert.id === 'alert-horse-olws') {
    return {
      ...alert,
      title: 'BAHAYA KRITIS: Sindrom Anak Kuda Putih Mematikan (OLWS)',
      summary: `Mengawinkan sesama kuda Frame Overo berisiko ${pct} melahirkan anak O/O yang mengalami kelainan usus fatal dalam 24–72 jam.`,
      recommendation: 'Jangan pernah kawinkan O/n × O/n. Selalu cek DNA EDNRB sebelum mengawinkan kuda Paint/Overo.',
    };
  }
  if (alert.id === 'alert-horse-hypp') {
    return {
      ...alert,
      title: 'Risiko Gangguan Otot HYPP (SCN4A)',
      summary: `${pct} peluang anak kuda mewarisi gangguan saluran natrium otot HYPP.`,
      recommendation: 'Kelola pakan rendah kalium dan hindari perkawinan sesama positif HYPP.',
    };
  }
  if (alert.id === 'alert-horse-gray') {
    return {
      ...alert,
      title: 'Catatan Gen Abu Progresif & Melanoma Kuda',
      summary: `${pct} peluang anak kuda mewarisi gen Abu (G) yang memutih seiring usia dengan risiko melanoma kulit di usia senior.`,
      recommendation: 'Lakukan pemeriksaan kulit rutin oleh dokter hewan saat kuda dewasa.',
    };
  }

  // Generic human condition alert fallback
  const condId = alert.id.replace('alert-', '');
  const translatedCond = CONDITION_ID_TRANSLATIONS[condId];
  if (translatedCond) {
    return {
      ...alert,
      title: `Risiko Pewarisan ${translatedCond.name}`,
      summary: `Setiap kehamilan memiliki peluang sekitar ${pct} anak mengidap kondisi ini.`,
      recommendation: translatedCond.guidance,
    };
  }
  return alert;
}

function localizeCondition(cond: ConditionPrediction): ConditionPrediction {
  const tr = CONDITION_ID_TRANSLATIONS[cond.id];
  return {
    ...cond,
    name: tr?.name ?? cond.name,
    symptoms: tr?.symptoms ?? cond.symptoms,
    mechanism: tr?.mechanism ?? cond.mechanism,
    clinicalGuidance: tr?.guidance ?? cond.clinicalGuidance,
    punnett: localizePunnett(cond.punnett, tr?.name),
  };
}

function localizePunnett(matrix: PunnettMatrix, overrideTitle?: string): PunnettMatrix {
  return {
    ...matrix,
    title: overrideTitle ?? translateText(matrix.title),
    paternalLabel: 'Gamet Jantan / Ayah (♂)',
    maternalLabel: 'Gamet Betina / Ibu (♀)',
    cells: matrix.cells.map((row) =>
      row.map((cell) => ({
        ...cell,
        phenotype: translateText(cell.phenotype),
      }))
    ),
    summaryNote: translateText(matrix.summaryNote),
  };
}

function localizeTrait(trait: TraitPrediction): TraitPrediction {
  return {
    ...trait,
    name: translateText(trait.name),
    outcomes: trait.outcomes.map((o) => ({
      ...o,
      label: translateText(o.label),
      description: translateOutcomeDesc(trait.id, o.label),
    })),
    punnett: localizePunnett(trait.punnett),
  };
}

function translateOutcomeDesc(traitId: string, label: string): string {
  if (traitId === 'human-eye-color') return `Kombinasi gen HERC2 & OCA2 menghasilkan warna iris ${translateText(label).toLowerCase()}.`;
  if (traitId === 'human-hair-color') return `Tingkat pigmen melanin dan MC1R membentuk warna rambut ${translateText(label).toLowerCase()}.`;
  if (traitId === 'human-hair-texture') return `Bentuk folikel rambut (gen TCHH) menentukan tekstur ${translateText(label).toLowerCase()}.`;
  if (traitId === 'human-skin-tone') return `Kombinasi aditif 3 gen melanin menghasilkan rona kulit ${translateText(label).toLowerCase()}.`;
  if (traitId === 'human-abo') return `Pewarisan kodominan antigen sel darah merah ${translateText(label)}.`;
  if (traitId === 'human-rh') return `Penentu antigen Rhesus D (${translateText(label)}).`;
  return `Hasil pewarisan genetik: ${translateText(label)}.`;
}

export function localizeOffspring(child: SimulatedOffspring, lang: Language): SimulatedOffspring {
  if (lang === 'en') return child;
  return {
    ...child,
    name: translateText(child.name),
    coatSummary: child.coatSummary ? translateText(child.coatSummary) : undefined,
    physicalSummary: child.physicalSummary.map((item) => ({
      ...item,
      label:
        item.label === 'Eye Color'
          ? 'Warna Mata'
          : item.label === 'Hair Color'
            ? 'Warna Rambut'
            : item.label === 'Hair Texture'
              ? 'Tekstur Rambut'
              : item.label === 'Skin Tone'
                ? 'Warna Kulit'
                : item.label === 'Blood Type'
                  ? 'Golongan Darah'
                  : item.label === 'Morphology'
                    ? 'Ciri Wajah'
                    : item.label === 'Coat Phenotype'
                      ? 'Warna & Pola Bulu'
                      : item.label === 'Coat & Ears'
                        ? 'Bulu & Telinga'
                        : item.label === 'Anatomy'
                          ? 'Bulu & Telinga'
                          : item.label === 'Fur & Ears'
                            ? 'Bulu & Telinga'
                            : translateText(item.label),
      value: translateText(item.value),
    })),
    healthFindings: child.healthFindings.map((f) => ({
      ...f,
      name: translateText(f.name),
      status: f.status,
      symptoms: f.symptoms.map((s) => translateText(s)),
    })),
  };
}

export function localizeSimulation(sim: CrossSimulationResult, lang: Language): CrossSimulationResult {
  if (lang === 'en') return sim;

  const gestationId = sim.gestationPeriod
    .replace('weeks', 'minggu')
    .replace('days', 'hari')
    .replace('months', 'bulan');
  const chromId = sim.chromosomeInfo
    .replace('Chromosomes', 'Kromosom')
    .replace('Autosome Pairs', 'Pasang Autosom');
  const countId = sim.typicalOffspringCount
    .replace('1 child (singleton ~98%; dizygotic twins ~1.2%)', '1 anak (tunggal ~98%; kembar dizigotik ~1,2%)')
    .replace('kittens per litter', 'anak kucing per kelahiran')
    .replace('puppies per litter', 'anak anjing per kelahiran')
    .replace('kits per litter', 'anak kelinci per kelahiran')
    .replace('1 foal (twins rare & high-risk)', '1 anak kuda (kembar sangat jarang & berisiko)');

  return {
    ...sim,
    speciesTitle: translateText(sim.speciesTitle),
    chromosomeInfo: chromId,
    gestationPeriod: gestationId,
    typicalOffspringCount: countId,
    traits: sim.traits.map(localizeTrait),
    conditions: sim.conditions.map(localizeCondition),
    alerts: sim.alerts.map(localizeAlert),
    heightPrediction: sim.heightPrediction
      ? {
          ...sim.heightPrediction,
          formulaNote:
            'Rumus Pediatrik Tanner: Anak Laki-laki = (Tinggi Ayah + Tinggi Ibu + 13 cm) / 2; Anak Perempuan = (Tinggi Ayah − 13 cm + Tinggi Ibu) / 2. Rentang genetik alami ±8,5 cm.',
        }
      : undefined,
    mostLikelyOffspring: localizeOffspring(sim.mostLikelyOffspring, 'id'),
    allPunnetts: sim.allPunnetts.map((p) => localizePunnett(p)),
  };
}

/**
 * Generates a warm, plain-language 1–2 sentence takeaway that EVERY user immediately understands!
 */
export function buildPlainLanguageTakeaway(sim: CrossSimulationResult, lang: Language): string {
  const topAlert = sim.alerts[0];
  if (sim.mode === 'human') {
    const topEye = sim.traits.find((t) => t.id === 'human-eye-color')?.outcomes[0];
    const topHair = sim.traits.find((t) => t.id === 'human-hair-color')?.outcomes[0];
    const topAbo = sim.traits.find((t) => t.id === 'human-abo')?.outcomes[0];
    const topRh = sim.traits.find((t) => t.id === 'human-rh')?.outcomes[0];
    const bloodSummary = topAbo && topRh ? `${topAbo.label.replace(/Type |Golongan /g, '')}${topRh.label.includes('+') ? '+' : '−'}` : '';

    if (lang === 'id') {
      const base = `Kemungkinan terbesar anak akan memiliki mata ${topEye?.label ?? ''} (${formatPercent(topEye?.probability ?? 0)}), rambut ${topHair?.label ?? ''} (${formatPercent(topHair?.probability ?? 0)}), serta golongan darah ${bloodSummary}.`;
      if (topAlert && topAlert.level !== 'info') {
        return `${base} Perhatian kesehatan: ${topAlert.title}.`;
      }
      return `${base} Secara keseluruhan profil risiko kelainan genetik berat tergolong rendah.`;
    }

    const base = `Your child is most likely to have ${topEye?.label ?? ''} eyes (${formatPercent(topEye?.probability ?? 0)}), ${topHair?.label ?? ''} hair (${formatPercent(topHair?.probability ?? 0)}), and blood type ${bloodSummary}.`;
    if (topAlert && topAlert.level !== 'info') {
      return `${base} Health note: ${topAlert.title}.`;
    }
    return `${base} Overall severe inherited risk looks low based on the chosen parent profiles.`;
  }

  // Animal mode
  const topTrait = sim.traits[0]?.outcomes[0];
  if (lang === 'id') {
    const base = `Keturunan ${sim.speciesTitle} ini paling berpeluang menampilkan ${topTrait?.label ?? 'corak campuran'} (${formatPercent(topTrait?.probability ?? 0)}).`;
    if (topAlert && topAlert.level === 'critical') {
      return `${base} Peringatan penting: ${topAlert.title} — cek tab Detail & Gejala sebelum mengawinkan.`;
    }
    if (topAlert && topAlert.level === 'warning') {
      return `${base} Catatan kesehatan: ${topAlert.title}.`;
    }
    return `${base} Pasangan ini memiliki profil keamanan kawin yang baik.`;
  }

  const base = `Offspring from this ${sim.speciesTitle} pairing are most likely to show ${topTrait?.label ?? 'mixed traits'} (${formatPercent(topTrait?.probability ?? 0)}).`;
  if (topAlert && topAlert.level === 'critical') {
    return `${base} Important breeding warning: ${topAlert.title}.`;
  }
  if (topAlert && topAlert.level === 'warning') {
    return `${base} Health note: ${topAlert.title}.`;
  }
  return `${base} This pairing shows a healthy low-risk genetic breeding profile.`;
}
