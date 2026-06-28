import { useState } from 'react';
import { Database, Search, Loader2 } from 'lucide-react';
import { PanelIndexing } from './components/PanelIndexing';
import { PanelPrompt } from './components/PanelPrompt';
import { PanelTerminal } from './components/PanelTerminal';
import type { PromptContext } from './types'; 

function App() {
    // 1. Core input state
    const [query, setQuery] = useState('');
    
    // 2. Results for Panel 1 (Indexing)
    const [results, setResults] = useState<any[]>([]);
    
    // 3. Prompt for Panel 2 (Prompt Assembly)
    const [prompt, setPrompt] = useState<PromptContext | null>(null);
    
    // 4. Output for Panel 3 (Terminal)
    const [output, setOutput] = useState('');

    // 5. UI States - Added 'generating' to the allowed types here
    const [isStreaming, setIsStreaming] = useState(false);
    const [status, setStatus] = useState<'idle' | 'searching' | 'assembling' | 'generating' | 'done'>('idle');

    // 6. Reset function to clear the screen
    const reset = () => {
        setQuery('');
        setResults([]);
        setPrompt(null);
        setOutput('');
        setStatus('idle');
    };

    // 7. The local LLM streaming generation handler
    const handleAnswer = async (userQuery: string, documentChunks: any[]) => {
      setOutput("");
      setStatus("generating");

      const contextText = documentChunks.map(chunk => chunk.text).join("\n\n");
      const fullPrompt = `You are PRISM, an expert AI assistant. Answer the query using ONLY the context below.\n\n// CONTEXT:\n${contextText}\n\n// USER QUERY:\n${userQuery}`;

      try {
        const response = await fetch('http://127.0.0.1:11434/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model: "gemma4:12b", prompt: fullPrompt, stream: true }),
        });

        if (!response.ok || !response.body) throw new Error("No response body available!");

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            // Ollama streams JSON lines, so split and parse them
            const lines = chunk.split('\n').filter(line => line.trim() !== '');
            
            for (const line of lines) {
                const parsed = JSON.parse(line);
                // Append each token to the output panel terminal
                setOutput(prev => prev + parsed.response);
            }
        }
        setStatus('done');
      } catch (error) {
          console.error("Ollama streaming failed:", error);
          setOutput(">_ ERROR: Could not connect to local AI engine. Did you enable CORS via OLLAMA_ORIGINS='*’?");
          setStatus('idle');
      }
    };
    

    // 8. The master search engine handler
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault(); 
        if (!query.trim()) return; 

        setIsStreaming(true);
        setStatus('searching');

        try {
            // Hit your Rust backend
            const response = await fetch(`http://127.0.0.1:3000/search?keyword=${encodeURIComponent(query)}&limit=10`);
            const data = await response.json();
            
            console.log("Found chunks from Rust! :", data.results);
            
            // Step 1: Save the math results so Panel 1 can render them
            setResults(data.results); 
            
            // Step 2: Instantly build the AI context matrix for Panel 2!
            setPrompt({
                injectedChunks: data.results, 
                userQuery: query              
            });
            
            // Step 3: Trigger local Gemma stream to populate Panel 3!
            await handleAnswer(query, data.results);
            
        } catch (error) {
            console.error("Search failed:", error);
            setStatus('idle');
        } finally {
            setIsStreaming(false);
        }
    };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950 text-slate-200 font-sans">
      
      {/* Header */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center px-6 shrink-0">
        <div className="flex items-center gap-3">
          <Database className="w-6 h-6 text-cyber-500" />
          <h1 className="text-xl font-mono font-bold tracking-tight">
            PRISM <span className="text-slate-500">RAG ENGINE</span>
          </h1>
        </div>
        
        <form onSubmit={handleSearch} className="ml-auto flex items-center gap-4 w-full max-w-lg">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter search query..." 
              className="w-full bg-slate-950 border border-slate-700 rounded-md py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-cyber-500 focus:ring-1 focus:ring-cyber-500 transition-all font-mono"
              disabled={isStreaming}
            />
          </div>
          <button 
            type="submit"
            disabled={isStreaming || !query.trim()}
            className="px-4 py-2 bg-cyber-500 hover:bg-cyber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm rounded-md transition-colors flex items-center justify-center min-w-[120px]"
          >
            {isStreaming ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                SEARCHING
              </>
            ) : 'EXECUTE'}
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={isStreaming}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-semibold text-sm rounded-md transition-colors"
          >
            RESET
          </button>
        </form>
      </header>

      {/* Main 3-Panel Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-3 min-h-0 overflow-y-auto lg:overflow-hidden">
        <PanelIndexing chunks={results} status={status} />
        <PanelPrompt prompt={prompt} status={status} />
        <PanelTerminal output={output} status={status} />
      </main>

    </div>
  );
}

export default App;