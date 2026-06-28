import { useEffect, useRef } from 'react';

interface PanelTerminalProps {
  output: string;
  status: string;
}

export function PanelTerminal({ output, status }: PanelTerminalProps) {
  const endRef = useRef<HTMLDivElement>(null);
  
  const isGenerating = status === 'generating';
  const isDone = status === 'done';

  useEffect(() => {
    // Auto-scroll to bottom as tokens arrive
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [output, status]);

  return (
    <div className="flex flex-col h-full bg-slate-950 p-4 relative min-h-0">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <h2 className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isGenerating ? 'bg-cyber-500 animate-pulse' : 'bg-slate-600'}`} />
          3. Streaming Output Terminal
        </h2>
        {isDone && (
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded">
            COMPLETED
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto font-mono text-sm leading-relaxed text-slate-200 bg-slate-950 p-2 rounded border border-transparent focus-within:border-slate-800 transition-colors">
        {!output && status !== 'generating' && status !== 'done' ? (
          <div className="h-full flex items-center justify-center text-slate-600">
            Awaiting stream...
          </div>
        ) : (
          <div className="whitespace-pre-wrap break-words">
            <span className="text-cyber-400 mr-2">{`>`}</span>
            {output}
            {/* Blinking Cursor */}
            {(isGenerating || status === 'idle' || status === 'assembling') && (
              <span className={`inline-block w-2 h-4 ml-0.5 bg-cyber-500 align-middle ${isGenerating ? '' : 'animate-pulse'}`} />
            )}
          </div>
        )}
        <div ref={endRef} className="h-4" />
      </div>
    </div>
  );
}
