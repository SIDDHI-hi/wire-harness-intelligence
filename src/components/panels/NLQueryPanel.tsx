import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const NLQueryPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { setPulsingIds, data } = useStore();

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setPulsingIds([]);
      return;
    }
    
    setIsProcessing(true);
    
    // Simulate backend NLP delay
    setTimeout(() => {
      const lowerQuery = query.toLowerCase();
      let matchedIds: string[] = [];
      
      if (lowerQuery.includes('12v')) {
        matchedIds = data.wires.filter(w => w.voltage === '12V').map(w => w.id);
      } else if (lowerQuery.includes('5v')) {
        matchedIds = data.wires.filter(w => w.voltage === '5V').map(w => w.id);
      } else if (lowerQuery.includes('sensor')) {
        matchedIds = data.connectors.filter(c => c.label.toLowerCase().includes('sensor')).map(c => c.id);
      } else if (lowerQuery.includes('ecu')) {
        matchedIds = data.connectors.filter(c => c.label.toLowerCase().includes('ecu')).map(c => c.id);
      } else {
        // Fallback or random match for demo, but clear if totally unknown
        matchedIds = [];
      }
      
      setPulsingIds(matchedIds);
      setIsProcessing(false);
    }, 600);
  };

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-40 pointer-events-none">
      <motion.form 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 20 }}
        onSubmit={handleQuery}
        className="glass-panel rounded-full p-2 flex items-center shadow-[0_10px_40px_rgba(0,0,0,0.5)] border-white/10 pointer-events-auto bg-dark-800/80 hover:bg-dark-800 transition-colors focus-within:glow-amber focus-within:border-neon-amber/50"
      >
        <div className="pl-4 pr-2 text-neon-amber">
          <Search size={20} />
        </div>
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. 'Which wires carry 12V?' or 'Show me all sensors'" 
          className="flex-1 bg-transparent border-none outline-none text-gray-200 placeholder-gray-500 text-sm tracking-wide font-medium py-2"
        />
        <button 
          type="submit"
          className="bg-neon-amber/10 text-neon-amber px-6 py-2 rounded-full font-medium hover:bg-neon-amber/20 transition-colors flex items-center justify-center min-w-[100px]"
          disabled={isProcessing}
        >
          {isProcessing ? <Loader2 size={18} className="animate-spin" /> : 'Execute'}
        </button>
      </motion.form>
    </div>
  );
};
