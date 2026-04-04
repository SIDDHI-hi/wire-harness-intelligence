import React, { useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const FloatingSearchBar: React.FC = () => {
  const { executeNaturalQuery, clearHighlights, highlightedNodes } = useStore();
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
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-lg z-40">
      <form 
        onSubmit={handleSearch}
        className="relative flex items-center bg-[#0a0f1e]/80 backdrop-blur-xl border border-white/20 rounded-full shadow-[0_0_20px_rgba(0,212,255,0.15)] overflow-hidden transition-all focus-within:border-[#00f0ff] focus-within:shadow-[0_0_25px_rgba(0,240,255,0.3)]"
      >
        <div className="pl-4 pr-2 text-[#00f0ff]">
          {isSearching ? <Sparkles size={18} className="animate-pulse" /> : <Search size={18} />}
        </div>
        
        <input 
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          placeholder="Ask AETHER (e.g. 'Highlight all ground connections')"
          className="flex-1 bg-transparent border-none outline-none text-sm text-gray-200 placeholder:text-gray-500 py-3.5 px-2 font-mono"
        />

        {/* Clear button appears if there is text or highlighted nodes */}
        {(localQuery || highlightedNodes.length > 0) && (
          <button 
            type="button" 
            onClick={handleClear}
            className="p-2 mr-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        )}
        
        <button 
          type="submit"
          disabled={isSearching || !localQuery.trim()}
          className="hidden" // Hidden submit to allow 'Enter' key submission
        />
      </form>

      {/* Optional: Small status text below */}
      {highlightedNodes.length > 0 && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#00f0ff]/20 text-[#00f0ff] text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full backdrop-blur-sm border border-[#00f0ff]/30">
          Identified {highlightedNodes.length} Targets
        </div>
      )}
    </div>
  );
};