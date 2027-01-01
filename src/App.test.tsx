import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('Cross Piece Genetics App UI', () => {
  it('renders Human mode by default and switches smoothly to Animal species, Symptoms, and Punnett tabs', () => {
    render(<App />);

    expect(screen.getByText('Cross Piece Genetics')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Simulate Genetic Cross/i })).toBeInTheDocument();

    // Switch to Symptoms tab in Human mode
    fireEvent.click(screen.getByRole('tab', { name: /Symptoms/i }));
    expect(screen.getByRole('heading', { name: /Sickle Cell Disease/i })).toBeInTheDocument();

    // Switch to Punnett Lab tab
    fireEvent.click(screen.getByRole('tab', { name: /Punnett/i }));
    expect(screen.getByText(/Select Locus/i)).toBeInTheDocument();

    // Switch to Animal mode -> Dog
    fireEvent.click(screen.getByRole('button', { name: /^Animal$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Dog$/i }));
    expect(screen.getByText(/Canis lupus familiaris/i)).toBeInTheDocument();

    // Open & close Biology modal
    fireEvent.click(screen.getByRole('button', { name: /Biology/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close biology guide/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
