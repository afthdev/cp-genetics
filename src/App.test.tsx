import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('Cross Piece Genetics App UI (EN + Bahasa Indonesia + Simple/Lab)', () => {
  it('renders Simple mode by default, switches to Bahasa Indonesia (ID), and navigates Animal & DNA Lab tabs', () => {
    render(<App />);

    expect(screen.getByText('Cross Piece Genetics')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Simulate Cross/i })).toBeInTheDocument();

    // Switch to Bahasa Indonesia (ID)
    fireEvent.click(screen.getByRole('button', { name: /^ID$/i }));
    expect(screen.getByRole('button', { name: /Simulasikan Persilangan/i })).toBeInTheDocument();
    expect(screen.getByText(/Hasil Kemungkinan Anak/i)).toBeInTheDocument();

    // Open Health & Inherited Risks accordion and toggle Miopia -> Tinggi (High)
    fireEvent.click(screen.getByRole('button', { name: /Kesehatan & Risiko Turunan/i }));
    expect(screen.getByText(/Miopia \(Rabun Jauh \/ Minus\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Asma & Alergi Atopik/i)).toBeInTheDocument();
    expect(screen.getByText(/Diabetes Tipe 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Kolesterol Genetik \(LDLR\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tinggi \(≤−6D\)/i }));

    // Open Traits & Health tab in Bahasa Indonesia and confirm Miopia appears
    fireEvent.click(screen.getByRole('tab', { name: /Detail & Gejala/i }));
    expect(screen.getByRole('heading', { name: /Miopia \(Rabun Jauh/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Anemia Sel Sabit/i })).toBeInTheDocument();

    // Open Lab DNA (Punnett) tab
    fireEvent.click(screen.getByRole('tab', { name: /Lab DNA/i }));
    expect(screen.getByText(/Pilih Gen/i)).toBeInTheDocument();

    // Switch to Animal (Hewan) -> Dog (Anjing)
    fireEvent.click(screen.getByRole('button', { name: /^Hewan$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Anjing$/i }));
    expect(screen.getByText(/Canis lupus familiaris/i)).toBeInTheDocument();

    // Open & close Guide modal in Bahasa Indonesia
    fireEvent.click(screen.getByRole('button', { name: /Panduan/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Cara Kerja Cross Piece Genetics/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tutup panduan/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
