import React, { useState } from 'react';
import { Search, Sparkles, X, Terminal } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const FloatingSearchBar: React.FC = () => {
  const { executeNaturalQuery, clearHighlights, highlightedNodes, searchResponse } = useStore();
  const [localQuery, setLocalQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localQuery.trim()) return;
    
    setIsSearching(true);
    await executeNaturalQuery(localQuery);
    setIsSearching(false);
  };

  const handleClear = () => {
    setLocalQuery('');
    clearHighlights();
  };

  return (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl z-40 flex flex-col gap-3 pointer-events-auto">
      
      {/* 1. DETAILED READOUT PANEL */}
      {searchResponse && (
        <div className="w-full p-5 bg-[#050505]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-white/5">
            <Terminal size={14} className="text-[#00f0ff]" />
            <span className="text-[#00f0ff] font-mono text-[10px] tracking-[0.2em] uppercase font-bold">
              Aether Neural Analysis
            </span>
            <span className="ml-auto text-gray-500 font-mono text-[10px] tracking-widest">
              {highlightedNodes.length} NODES ISOLATED
            </span>
          </div>
          <p className="text-gray-300 text-sm leading-relaxed font-sans">
            {searchResponse}
          </p>
        </div>
      )}

      {/* 2. THE SEARCH BAR */}
      <form 
        onSubmit={handleSearch}
        className="relative flex items-center bg-[#0a0f1e]/90 backdrop-blur-xl border border-white/20 rounded-full shadow-2xl overflow-hidden transition-all focus-within:border-[#00f0ff] focus-within:shadow-[0_0_25px_rgba(0,240,255,0.2)]"
      >
        <div className="pl-5 pr-3 text-[#00f0ff]">
          {isSearching ? <Sparkles size={18} className="animate-pulse" /> : <Search size={18} />}
        </div>
        
        <input 
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          placeholder="Query the schematic (e.g. 'Isolate the ignition system')"
          className="flex-1 bg-transparent border-none outline-none text-sm text-gray-200 placeholder:text-gray-500 py-4 px-2 font-mono"
        />

        {(localQuery || highlightedNodes.length > 0) && (
          <button 
            type="button" 
            onClick={handleClear}
            aria-label="Clear search"
            title="Clear search"
            className="p-3 mr-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        )}
        
        <button 
          type="submit" 
          aria-label="Submit search"
          title="Submit search"
          className="hidden" 
        />
      </form>
    </div>
  );
};