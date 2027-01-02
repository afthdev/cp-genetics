import { useEffect } from 'react';
import { BookOpen, ShieldCheck, X } from 'lucide-react';
import { ANIMAL_MODEL_ATTRIBUTION_EN, ANIMAL_MODEL_ATTRIBUTION_ID } from '../scene/animalGlbLoader';
import { HUMAN_MODEL_ATTRIBUTION_EN, HUMAN_MODEL_ATTRIBUTION_ID } from '../scene/humanGlbLoader';
import { type Language, UI_TEXT } from '../i18n/ui';

interface BiologyModalProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
}

export function BiologyModal({ lang, open, onClose }: BiologyModalProps) {
  const t = UI_TEXT[lang];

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
            <h2 id="bio-modal-title">{t.modalTitle}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.modalCloseAria}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-grid">
            {t.modalCards.map((card) => (
              <section key={card.title} className="modal-item">
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </section>
            ))}
          </div>

          <div className="modal-disclaimer">
            <ShieldCheck size={16} aria-hidden="true" />
            <p>
              <strong>{t.modalDisclaimerTitle}:</strong> {t.modalDisclaimerBody}
            </p>
          </div>
          <p className="modal-attribution">
            {lang === 'id' ? HUMAN_MODEL_ATTRIBUTION_ID : HUMAN_MODEL_ATTRIBUTION_EN}{' '}
            {lang === 'id' ? ANIMAL_MODEL_ATTRIBUTION_ID : ANIMAL_MODEL_ATTRIBUTION_EN}
          </p>
        </div>
      </div>
    </div>
  );
}
