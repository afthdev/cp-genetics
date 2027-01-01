import { useEffect } from 'react';
import { BookOpen, Dna, ShieldCheck, X } from 'lucide-react';

interface BiologyModalProps {
  open: boolean;
  onClose: () => void;
}

export function BiologyModal({ open, onClose }: BiologyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bio-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <BookOpen size={18} aria-hidden="true" className="icon-teal" />
            <h2 id="bio-modal-title">Reproductive Biology & Inheritance Model</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close biology guide">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-grid">
            <section className="modal-item">
              <h3>
                <Dna size={15} aria-hidden="true" /> 1. Mendelian Segregation & Independent Assortment
              </h3>
              <p>
                During meiosis, diploid parents split paired chromosomes equally (50% / 50%) into haploid gametes. Every
                2×2 and 4×4 Punnett square in Cross Piece Genetics computes exact gamete combinations across autosomal
                dominant, autosomal recessive, codominant, and incomplete-dominant loci.
              </p>
            </section>

            <section className="modal-item">
              <h3>2. X-Linked Inheritance & Lyonization</h3>
              <p>
                Genes on the X chromosome behave asymmetrically by sex: XY males are hemizygous (one maternal X copy
                determines expression—e.g., Red-Green Color Deficiency, G6PD, Hemophilia A, and orange male cats),
                whereas XX females can be unaffected carriers or express mosaic X-inactivation (Calico &amp;
                Tortoiseshell cats).
              </p>
            </section>

            <section className="modal-item">
              <h3>3. Epistasis & Lethal Homozygotes</h3>
              <p>
                Real animal and human traits interact across genes: Human <em>HERC2</em> regulates <em>OCA2</em> eye
                melanin; Dog <em>ee</em> masks K/A loci; Cat <em>W</em> masks all coat pigments while elevating
                sensorineural deafness. Homozygous lethal/severe alerts flag Double Merle (<em>MM</em>), Equine Lethal
                White Overo (<em>OO</em>), Rabbit Peanut (<em>DwDw</em>) &amp; Megacolon (<em>EnEn</em>), Scottish Fold
                OCD (<em>FdFd</em>), and Feline <em>PKD1</em>.
              </p>
            </section>

            <section className="modal-item">
              <h3>4. Polygenic Traits & Reproductive Immunology</h3>
              <p>
                Skin melanin is computed by exact 3-locus additive discrete convolution (64 gamete combinations). Adult
                height uses the clinical Tanner Mid-Parental Formula (±8.5 cm genetic band). Blood group simulation
                combines codominant <em>ABO</em> with <em>RHD</em> to flag Maternal Rh− / Fetal Rh+ alloimmunization
                (HDN).
              </p>
            </section>
          </div>

          <div className="modal-disclaimer">
            <ShieldCheck size={16} aria-hidden="true" />
            <p>
              <strong>Educational &amp; Research Simulation:</strong> Cross Piece Genetics models validated textbook and
              veterinary inheritance mechanisms for learning and visualization. It does not replace clinical genetic
              counseling, prenatal diagnostics, or laboratory DNA screening.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
