use axum::{Router, Json, extract::{State, Query}, routing::{get, post}};
use serde::{Deserialize, Serialize};
use tower_http::cors::{Any, CorsLayer};
use ndarray::Array1;
use std::sync::Arc;
use crate::containers::models::models::{InMemoryStore, DocumentChunk};

// 1. ADDED BACK: The struct to parse the incoming frontend query
#[derive(Deserialize)]
pub struct SearchQuery {
    keyword: String,
    limit: Option<i32>
}

#[derive(Deserialize)]
pub struct PythonEmbeddingResponse {
    pub status: String,
    pub vector: Vec<f32>,
}

#[derive(Serialize)]
pub struct SearchResult {
    pub id: String,
    pub text: String,
    pub score: f32,
}

#[derive(Serialize)]
pub struct SearchResponse {
    pub results: Vec<SearchResult>,
}

/// Pre-seed the database with interesting tech facts by vectorising each
/// one through the Python embedding bridge so cosine similarity works
/// correctly from the very first query.
pub async fn seed_database(store: &InMemoryStore) {
    let facts: Vec<(&str, &str)> = vec![
        ("fact_1",  "Rust is a systems programming language focused on safety, speed, and concurrency. It achieves memory safety without a garbage collector through its ownership model."),
        ("fact_2",  "React is a JavaScript library for building user interfaces. It uses a virtual DOM to efficiently update only the parts of the page that change."),
        ("fact_3",  "Python is the most popular language for Artificial Intelligence and Machine Learning thanks to libraries like TensorFlow, PyTorch, and scikit-learn."),
        ("fact_4",  "WebAssembly (WASM) allows languages like C, C++, and Rust to run in the browser at near-native speed, opening up new possibilities for web applications."),
        ("fact_5",  "Transformer models, introduced in the 2017 paper Attention Is All You Need, are the foundation of modern large language models like GPT and Gemini."),
        ("fact_6",  "Docker containers package an application with all of its dependencies into a standardised unit, making it easy to deploy consistently across environments."),
        ("fact_7",  "TypeScript is a typed superset of JavaScript developed by Microsoft. It catches errors at compile time and improves developer experience in large codebases."),
        ("fact_8",  "Vector databases store data as high-dimensional embeddings, enabling semantic search that understands meaning rather than just matching keywords."),
        ("fact_9",  "Retrieval-Augmented Generation (RAG) combines a retrieval system with a generative AI model so answers are grounded in real documents instead of relying only on training data."),
        ("fact_10", "The Rust Axum web framework is built on top of Tokio and Tower, providing a type-safe and ergonomic API for building async HTTP services."),
    ];

    let client = reqwest::Client::new();
    println!("⏳ Seeding database with {} facts via Python embedding bridge...", facts.len());

    for (id, text) in &facts {
        let payload = MessagePayLoad {
            text: text.to_string(),
        };

        let py_response = client
            .post("http://python-bridge:8000/process")
            .json(&payload)
            .send()
            .await
            .expect("Failed to reach Python embedding bridge – is it running on :8000?")
            .json::<PythonEmbeddingResponse>()
            .await
            .expect("Failed to parse embedding response from Python bridge");

        let dense_vector = Array1::from_vec(py_response.vector);

        store.add_chunk(DocumentChunk {
            id: id.to_string(),
            text: text.to_string(),
            dense_vector,
        });

        println!("   ✅ Seeded {}", id);
    }

    println!("🎉 Database seeded with {} real-vector facts!", facts.len());
}

pub async fn start_server() {
    let cors = CorsLayer::new().allow_origin(Any).allow_methods(Any).allow_headers(Any);

    let store = InMemoryStore::new();
    seed_database(&store).await;

    let shared_store = Arc::new(store);

    let app = Router::new()
        .route("/search", get(search_handler))
        .route("/trigger-send", post(trigger_send_handler))
        .layer(cors)
        .with_state(shared_store);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await.unwrap();
    println!("🚀 Rust Core Server running on http://0.0.0.0:3000");
    axum::serve(listener, app).await.unwrap();
}

pub async fn search_handler(
    State(store): State<Arc<InMemoryStore>>, 
    Query(params): Query<SearchQuery>
) -> Json<SearchResponse> {
    
    let limit = params.limit.unwrap_or(10) as usize;
  
    println!("Received query from frontend -> keyword: '{}'", params.keyword);

    let client = reqwest::Client::new();
    
    // 2. FIXED: Capitalized MessagePayLoad
    let payload = MessagePayLoad {
        text: params.keyword.clone(),
    };

    // 3. FIXED: Removed the semicolon that was breaking the chain
    let py_response = client
        .post("http://python-bridge:8000/process")
        .json(&payload)
        .send()
        .await
        .expect("Failed to send request to Python server")
        .json::<PythonEmbeddingResponse>()
        .await
        .expect("Failed to parse response from Python server");

    // 4. FIXED: Using Array1::from_vec and matching the variable name correctly
    let real_query_vector = Array1::from_vec(py_response.vector);

    let top_results = store.search(&real_query_vector, limit);

    // 5. FIXED: Corrected the tuple order to (score, chunk)
    let mapped_results: Vec<SearchResult> = top_results.into_iter().map(|(chunk, score)| {
        SearchResult {
            id: chunk.id,
            text: chunk.text,
            score,
        }
    }).collect();

    Json(SearchResponse {
        results: mapped_results,
    })
}

#[derive(Serialize)]
pub struct MessagePayLoad{
    pub text : String,
}

pub async fn trigger_send_handler(Query(params): Query<SearchQuery>) -> Result<String, String> {
    let client = reqwest::Client::new();

    let payload = MessagePayLoad {
        text: params.keyword,
    };
    
    let response = client
        .post("http://python-bridge:8000/process") 
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("Request to FastAPI failed: {}", e))?;

    let response_text = response
        .text()
        .await
        .map_err(|e| format!("Failed to read FastAPI response: {}", e))?;

    Ok(response_text)
}