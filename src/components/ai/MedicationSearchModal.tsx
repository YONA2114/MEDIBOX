import React, { useState } from 'react';
import {
  Search,
  X,
  ExternalLink,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Loader2,
  Check,
} from 'lucide-react';

interface MedicationSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export const MedicationSearchModal: React.FC<MedicationSearchModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery || 'Atorvastatin drug interactions and food precautions');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [groundingMetadata, setGroundingMetadata] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setGroundingMetadata(null);

    try {
      const res = await fetch('/api/ai/medication-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery }),
      });
      const data = await res.json();
      if (data.success) {
        setResult(data.text);
        setGroundingMetadata(data.groundingMetadata);
      } else {
        setError(data.error || 'Failed to search medication information.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error while contacting search grounding API.');
    } finally {
      setLoading(false);
    }
  };

  const sampleQueries = [
    'Atorvastatin interaction with grapefruit juice',
    'Paracetamol max daily safe dosage for adults',
    'Metformin extended release vs regular instructions',
    'Lisinopril common side effects and hydration rules',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-[calc(100%-24px)] sm:w-full max-w-2xl max-h-[calc(100vh-32px)] overflow-y-auto bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-6 relative text-slate-100 space-y-4">
        <button
          onClick={onClose}
          className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
            <Search className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Google Search-Grounded Clinical Intelligence</h2>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800/80">
                gemini-3.5-flash
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Up-to-date medication guidance, drug interactions, and FDA warnings verified with real-time web search.
            </p>
          </div>
        </div>

        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch(query);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search drug interactions, dosages, precautions..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="touch-target px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-xl transition-colors whitespace-nowrap shadow-sm flex items-center gap-1.5"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Search</span>
          </button>
        </form>

        {/* Quick Query Pills */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-slate-400 font-medium">Quick Medical Queries:</span>
          <div className="flex flex-wrap gap-1.5">
            {sampleQueries.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuery(q);
                  handleSearch(q);
                }}
                className="text-[11px] bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 px-2.5 py-1 rounded-lg transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Results Container */}
        {result && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
              {result}
            </div>

            {/* Grounding Web Sources */}
            {groundingMetadata?.groundingChunks && groundingMetadata.groundingChunks.length > 0 && (
              <div className="space-y-1.5 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Grounding Sources & Web Citations:
                </span>
                <div className="flex flex-wrap gap-2">
                  {groundingMetadata.groundingChunks.map((chunk: any, i: number) => {
                    const uri = chunk.web?.uri;
                    const title = chunk.web?.title || uri;
                    if (!uri) return null;
                    return (
                      <a
                        key={i}
                        href={uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline bg-slate-900 px-2 py-0.5 rounded border border-slate-800"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[200px]">{title}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <span>MediBox Clinical Knowledge Base</span>
          <span>Google Search Grounded</span>
        </div>
      </div>
    </div>
  );
};
