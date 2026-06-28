import { motion } from 'framer-motion';
import type { DocumentChunk } from '../types';

export interface PanelIndexingProps {
  chunks: DocumentChunk[];
  status: string;
  // (Removed 'score: number' from here!)
}

export function PanelIndexing({ chunks, status }: PanelIndexingProps) {
  const isScanning = status === 'scanning';
  const isIndexing = status === 'indexing';
  
  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 p-4 min-h-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isScanning || isIndexing ? 'bg-cyber-500 animate-pulse' : 'bg-slate-600'}`} />
          1. Indexing & Vector Search
        </h2>
        <span className="text-xs font-mono text-slate-500">{chunks.length} chunks</span>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-3 relative">
        {isScanning && (
          <motion.div 
            initial={{ top: '-10%' }}
            animate={{ top: '110%' }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            className="absolute left-0 right-0 h-16 bg-gradient-to-b from-transparent via-cyber-500/20 to-transparent pointer-events-none z-10"
          />
        )}
        
        {chunks.map((chunk) => (
          <motion.div
            key={chunk.id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              layout: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 }
            }}
            className={`border rounded-md p-3 transition-colors ${
              chunk.isWinning 
                ? 'bg-cyber-500/10 border-cyber-500 shadow-glow' 
                : 'bg-slate-850 border-slate-700/50 hover:border-slate-500'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400 font-bold">{chunk.id}</span>
                {chunk.type && (
                  <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded-sm font-mono ${
                    chunk.type === 'dense' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {chunk.type}
                  </span>
                )}
              </div>
              <span className={`text-xs font-mono px-2 py-1 rounded-sm transition-colors ${
                chunk.score > 0.7 ? 'bg-cyber-500/20 text-cyber-400' : 'bg-slate-800 text-slate-400'
              }`}>
                {chunk.score.toFixed(4)}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-sans line-clamp-3">
              {chunk.text}
            </p>
          </motion.div>
        ))}
        {chunks.length === 0 && (
          <div className="h-full flex items-center justify-center text-slate-600 text-sm font-mono">
            Waiting for documents...
          </div>
        )}
      </div>
    </div>
  );
}