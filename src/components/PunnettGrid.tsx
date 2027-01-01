import type { PunnettMatrix } from '../types/genetics';
import { type Language, UI_TEXT } from '../i18n/ui';

interface PunnettGridProps {
  matrix: PunnettMatrix;
  lang: Language;
  compact?: boolean;
}

export function PunnettGrid({ matrix, lang, compact = false }: PunnettGridProps) {
  const isDihybrid = matrix.maternalGametes.length > 2;
  const t = UI_TEXT[lang];

  return (
    <div className={`punnett-card ${compact ? 'compact' : ''}`}>
      <div className="punnett-header">
        <div>
          <h4 className="punnett-title">{matrix.title}</h4>
          <p className="punnett-meta">
            <span>{matrix.geneSymbol}</span>
            <span aria-hidden="true">·</span>
            <span>{matrix.chromosome}</span>
          </p>
        </div>
        <span className="pattern-badge">{t.patternLabels[matrix.pattern]}</span>
      </div>

      <div className="punnett-scroll">
        <table className={`punnett-table ${isDihybrid ? 'dihybrid' : ''}`}>
          <thead>
            <tr>
              <th scope="col" className="punnett-corner">
                <span className="axis-male">♂</span> / <span className="axis-female">♀</span>
              </th>
              {matrix.maternalGametes.map((g, idx) => (
                <th key={`m-${idx}-${g}`} scope="col" className="punnett-gamete female">
                  {g}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.cells.map((row, rIdx) => (
              <tr key={`row-${rIdx}`}>
                <th scope="row" className="punnett-gamete male">
                  {matrix.paternalGametes[rIdx]}
                </th>
                {row.map((cell, cIdx) => (
                  <td
                    key={`cell-${rIdx}-${cIdx}`}
                    className={`punnett-cell ${cell.risk && cell.risk !== 'none' ? `risk-${cell.risk}` : ''}`}
                  >
                    <div className="cell-top">
                      {cell.swatch ? (
                        <span className="cell-swatch" style={{ backgroundColor: cell.swatch }} aria-hidden="true" />
                      ) : null}
                      <code className="cell-genotype">{cell.genotype}</code>
                    </div>
                    <span className="cell-pheno">{cell.phenotype}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="punnett-summary">{matrix.summaryNote}</p>
    </div>
  );
}
