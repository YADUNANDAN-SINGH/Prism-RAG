# Prism-RAG

Prism-RAG is a full-stack Retrieval-Augmented Generation (RAG) engine designed to provide AI-powered, context-aware answers to user queries using local machine learning models and a custom vector search pipeline.

## What it does
Prism-RAG allows users to ask questions through a sleek 3-panel UI. Instead of relying solely on an LLM's pre-trained knowledge, the system searches an internal knowledge base for relevant document chunks (context) based on the user's query. It then injects this context into the prompt, asking a local LLM to generate an accurate answer based strictly on the retrieved information.

## How it works

The project is built using a modern, multi-language architecture spanning three main components:

1. **React UI (Frontend)**:
   - Built with Vite, React, TailwindCSS, and Lucide React.
   - Features a 3-panel dashboard:
     - **Indexing Panel**: Displays the retrieved document chunks from the vector database.
     - **Prompt Panel**: Shows the constructed prompt, combining the user's query with the retrieved context.
     - **Terminal Panel**: Streams the generated response directly from the local LLM.
   - It communicates with the Rust backend to fetch context and then queries a local Ollama instance (running the `gemma4:12b` model) to stream the final response.

2. **Rust Core (Backend API & Vector Database)**:
   - A blazingly fast backend built with `axum` and `tokio`.
   - Hosts an **In-Memory Vector Database** that stores document chunks alongside their 384-dimensional dense vector embeddings.
   - When a search request comes from the UI, it asks the Python Bridge to convert the query string into a vector, and then performs a high-speed similarity search against its internal document store to find the most relevant chunks.

3. **Python Bridge (Embedding Service)**:
   - A lightweight FastAPI microservice.
   - Uses the `sentence-transformers` library (specifically the `all-MiniLM-L6-v2` model) to convert raw text into 384-dimensional vector embeddings.
   - Provides these embeddings back to the Rust Core on demand.

## Prerequisites

To run Prism-RAG locally, you will need:
- **Node.js** & **npm** (for the React UI)
- **Rust** & **Cargo** (for the Rust Core)
- **Python 3** (for the Python Bridge)
- **Ollama** running locally with the `gemma4:12b` model pulled (`ollama run gemma4:12b`). Make sure `OLLAMA_ORIGINS='*'` is set in your environment so the React UI can communicate with it via CORS.

## How to run

We provide a convenient bash script to start all services at once:

```bash
./run.sh
```

This script will:
1. Set up a Python virtual environment, install dependencies, and start the FastAPI embedding service on port `8000`.
2. Compile and run the Rust backend vector search engine on port `3000`.
3. Install frontend dependencies and start the Vite React development server.

Press `Ctrl+C` in the terminal to gracefully shut down all services.

---

i will add more features into the project
