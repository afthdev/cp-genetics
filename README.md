# Cross Piece Genetics (`CPGenetics` / `cp-genetics`)

Interactive 3D **Human & Animal Genetics and Reproductive Inheritance Simulator** built with React 19, TypeScript, Vite, and Three.js.

## Features

- **Human Mode (`Homo sapiens` — 46 Chromosomes, XX / XY)**
  - **Physical & Polygenic Traits**: 2-locus `HERC2 + OCA2` iris eye color, `Eumelanin + MC1R` hair pigmentation, `TCHH` incomplete-dominant hair curl, 3-locus additive polygenic skin melanin distribution (`SLC24A5 · SLC45A2 · TYR`), cheek dimples, freckles, cleft chin, earlobe attachment, PTC bitter taste sensitivity, and pediatric Tanner **Mid-Parental Target Height** prediction.
  - **Blood & Immunology**: Multiple-allele codominant `ABO` + `RHD` Rh factor, including automatic **Rh Maternal–Fetal Incompatibility (HDN)** clinical alerting when Mother is `Rh−` and Father carries `Rh+`.
  - **Genetic Conditions & Clinical Symptoms**: Exact autosomal recessive, autosomal dominant, and sex-stratified X-linked probabilities for Sickle Cell Disease (`HBB`), Cystic Fibrosis (`CFTR`), Beta-Thalassemia (`HBB`), Oculocutaneous Albinism (`TYR`), Red-Green Color Vision Deficiency (`OPN1LW/MW`), G6PD Deficiency (`G6PD`), Hemophilia A (`F8`), Marfan Syndrome (`FBN1`), and Adult Lactose Intolerance (`MCM6/LCT`).
- **Animal Mode (4 Biologically Distinct Species)**
  - **Domestic Cat (`Felis catus`)**: X-linked Orange/Tortoiseshell/Calico mosaicism (Lyonization), Base × Dilution, Tabby/Agouti, Siamese Colorpoint, White Spotting, Coat Length, Scottish Fold `TRPV4` Osteochondrodysplasia (`FdFd` critical alert), Dominant White `KIT` sensorineural deafness, `PKD1` embryonic lethality, and Polydactyly.
  - **Domestic Dog (`Canis lupus familiaris`)**: Canine `E × K × A` epistasis, `B × D` pigment & dilution (Color Dilution Alopecia), `PMEL` Merle & **Double Merle (`MM`)** critical deafness/blindness alert, `ABCB1` MDR1 drug neurotoxicity, and `SOD1` Degenerative Myelopathy.
  - **Domestic Rabbit (`Oryctolagus cuniculus`)**: `C`-series (`C > cchd > ch > c`), `A`-series, `B × D`, Rex velvet fur, Lop vs Upright ears, `HMGA2` **Lethal Peanut (`DwDw`)** dwarfism alert, and `KIT` **Rabbit Megacolon (`EnEn` Charlie)** alert.
  - **Domestic Horse (`Equus caballus`)**: Extension × Agouti (Bay/Black/Chestnut), `SLC45A2` Cream Dilution (Palomino, Buckskin, Cremello, Perlino), Tobiano, `EDNRB` **Lethal White Overo Syndrome (`OO` OLWS)** critical alert, `STX17` Graying & melanoma susceptibility, and `SCN4A` HYPP.
- **Interactive Animated 3D Stage**
  - Procedural sculpted 3D characters for Male (♂), Female (♀), and Offspring that reflect genetic traits live (skin tone, eye color/heterochromia, hair texture/color, height, animal coat patterns, ears, coat length, dwarfism scale).
  - Animated **3D DNA Double-Helix Bridge** and **Genetic Cross Recombination Animation** plus interactive Mendelian meiosis offspring/litter sampling.
  - Complete interactive **2×2 & 4×4 Punnett Square Lab**.

## Development

```bash
npm install
npm run dev      # runs on http://127.0.0.1:5176
npm run test     # runs Vitest genetics verification suite
npm run build    # TypeScript check + production bundle
```

> **Educational Note:** Cross Piece Genetics models validated textbook and veterinary inheritance mechanisms for education and visualization. It does not replace clinical genetic counseling or laboratory DNA testing.
