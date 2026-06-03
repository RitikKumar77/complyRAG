import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('App Component', () => {
  beforeEach(() => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          status: "success",
          matches: 1,
          documents: ["TestDoc"],
          compliance_status: "MATCH",
          action_required: "None"
        }),
      })
    ) as any;
  });

  it('renders the initial UI correctly', () => {
    render(<App />);
    expect(screen.getByText(/ComplyRAG/i)).toBeInTheDocument();
  });

  it('allows text query input', () => {
    render(<App />);
    const tabButton = screen.getByText(/Raw Text/i);
    fireEvent.click(tabButton);
    
    const textarea = screen.getByPlaceholderText(/Enter query.../i);
    expect(textarea).toBeInTheDocument();
    
    fireEvent.change(textarea, { target: { value: 'New Test Query' } });
    expect(textarea).toHaveValue('New Test Query');
  });

  it('runs analysis and shows the report', async () => {
    render(<App />);
    
    const tabButton = screen.getByText(/Raw Text/i);
    fireEvent.click(tabButton);
    
    const textarea = screen.getByPlaceholderText(/Enter query.../i);
    fireEvent.change(textarea, { target: { value: 'Test Query' } });
    
    const runBtn = screen.getByRole('button', { name: /Run ChromaDB Query/i });
    fireEvent.click(runBtn);
    
    expect(screen.getByText(/Running RAG Pipeline.../i)).toBeInTheDocument();
    
    await waitFor(() => {
      expect(screen.getByText(/Analysis Complete/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  });
});
