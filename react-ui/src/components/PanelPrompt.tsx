import type { PromptContext } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

interface PanelPromptProps {
  prompt: PromptContext | null;
  status: string;
}

export function PanelPrompt({ prompt, status }: PanelPromptProps) {
  const isAssembling = status === 'assembling' || status === 'generating' || status === 'done';
  
  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 p-4 min-h-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${status === 'assembling' ? 'bg-cyber-500 animate-pulse' : 'bg-slate-600'}`} />
          2. Prompt Assembly Matrix
        </h2>
      </div>

      <div className="flex-1 bg-slate-950/80 border border-slate-800 rounded-md p-4 overflow-y-auto relative shadow-inner">
        <AnimatePresence>
          {isAssembling && prompt ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="font-mono text-xs text-slate-300"
            >
              <div className="text-cyber-500 font-semibold mb-2">{`// SYSTEM INSTRUCTIONS`}</div>
              <div className="mb-4">You are an expert AI assistant. Answer the user's query using ONLY the context provided below.</div>
              
              <div className="text-cyber-500 font-semibold mb-2">{`// INJECTED CONTEXT (Top-K)`}</div>
              <div className="text-slate-500 mb-2">{`--------------------------------------------------`}</div>
              
              <div className="space-y-3 mb-2">
                {prompt.injectedChunks.map((chunk, i) => (
                  <motion.div 
                    key={chunk.id}
                    initial={{ opacity: 0, x: -20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: i * 0.3, type: 'spring' }}
                    className="p-3 border border-slate-700/50 bg-slate-900 rounded shadow-sm relative overflow-hidden"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyber-500" />
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-slate-400 font-bold">{chunk.id}</span>
                      <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                        {/* Fixed similarityScore -> score */}
                        score: {chunk.score.toFixed(3)}
                      </span>
                    </div>
                    <div className="text-slate-300 whitespace-pre-wrap font-sans">
                      {chunk.text}
                    </div>
                  </motion.div>
                ))}
              </div>
              
              <div className="text-slate-500 mb-4">{`--------------------------------------------------`}</div>
              <div className="text-cyber-500 font-semibold mb-2">{`// USER QUERY`}</div>
              {/* Now it actually prints what the user searched for! */}
              <div className="mb-2 text-white font-sans text-sm border-l-2 border-cyber-500 pl-2">
                "{prompt.userQuery}"
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="h-full flex flex-col items-center justify-center text-slate-600 text-sm font-mono gap-3"
            >
              <div className="w-8 h-8 border-2 border-slate-700 border-t-slate-500 rounded-full animate-spin" style={{ display: status === 'searching' ? 'block' : 'none' }} />
              Awaiting top chunks...
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}