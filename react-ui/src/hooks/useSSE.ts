import { useState, useCallback, useRef, useEffect } from 'react';
import type { StreamState, DocumentChunk, PromptContext } from '../types';

const INITIAL_STATE: StreamState = {
  status: 'idle',
  query: '',
  chunks: [],
  prompt: null,
  output: '',
};

export function useSSE(endpoint: string) {
  const [state, setState] = useState<StreamState>(INITIAL_STATE);
  const [isStreaming, setIsStreaming] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const cleanup = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  const startStream = useCallback((query: string) => {
    if (isStreaming) return;
    cleanup();
    setIsStreaming(true);
    
    setState({
      ...INITIAL_STATE,
      status: 'scanning',
      query
    });

    // Connect to the Rust Axum server
    // e.g. http://127.0.0.1:3000/search?keyword=your_query
    const url = `${endpoint}?keyword=${encodeURIComponent(query)}`;
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.addEventListener('status', (e) => {
      const newStatus = JSON.parse(e.data) as StreamState['status'];
      setState(prev => ({ ...prev, status: newStatus }));
    });

    eventSource.addEventListener('chunks', (e) => {
      const chunks = JSON.parse(e.data) as DocumentChunk[];
      setState(prev => ({ ...prev, chunks }));
    });

    eventSource.addEventListener('prompt', (e) => {
      const prompt = JSON.parse(e.data) as PromptContext;
      setState(prev => ({ ...prev, prompt }));
    });

    eventSource.addEventListener('token', (e) => {
      const token = JSON.parse(e.data) as string;
      setState(prev => ({ ...prev, output: prev.output + token }));
    });

    eventSource.addEventListener('done', () => {
      setState(prev => ({ ...prev, status: 'done' }));
      setIsStreaming(false);
      cleanup();
    });

    eventSource.onerror = (err) => {
      console.error("SSE connection error:", err);
      setState(prev => ({ ...prev, status: 'error', error: 'Connection to server failed.' }));
      setIsStreaming(false);
      cleanup();
    };

  }, [isStreaming, endpoint, cleanup]);

  const reset = useCallback(() => {
    cleanup();
    setState(INITIAL_STATE);
    setIsStreaming(false);
  }, [cleanup]);

  return { state, isStreaming, startStream, reset };
}
