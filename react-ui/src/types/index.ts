export interface DocumentChunk {
  id: string;
  text: string;
  similarityScore: number;
  type?: 'dense' | 'sparse';
  metadata?: Record<string, any>;
  isWinning?: boolean;
}

export interface PromptContext {
  injectedChunks: DocumentChunk[];
  userQuery: string;
}

export interface StreamState {
  status: 'idle' | 'scanning' | 'indexing' | 'assembling' | 'generating' | 'done' | 'error';
  query: string;
  chunks: DocumentChunk[];
  prompt: PromptContext | null;
  output: string;
  error?: string;
}
