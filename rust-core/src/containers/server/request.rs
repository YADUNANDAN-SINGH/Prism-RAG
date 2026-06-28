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

pub fn seed_database(store: &InMemoryStore) {
    let mut vec1 = Array1::zeros(384); vec1[0] = 0.9; vec1[1] = 0.1;
    let mut vec2 = Array1::zeros(384); vec2[100] = 0.9; vec2[101] = 0.1;
    let mut vec3 = Array1::zeros(384); vec3[200] = 0.9; vec3[201] = 0.1;

    store.add_chunk(DocumentChunk {
        id: "doc_1".to_string(),
        text: "Rust is a blazingly fast and memory-safe systems language.".to_string(),
        dense_vector: vec1, 
    });
    store.add_chunk(DocumentChunk {
        id: "doc_2".to_string(),
        text: "React is a JavaScript library for building user interfaces.".to_string(),
        dense_vector: vec2, 
    });
    store.add_chunk(DocumentChunk {
        id: "doc_3".to_string(),
        text: "Python is highly popular for Artificial Intelligence and Machine Learning.".to_string(),
        dense_vector: vec3, 
    });
    println!("✅ Database successfully seeded with 384-Dimensional chunks!");
}

pub async fn start_server() {
    let cors = CorsLayer::new().allow_origin(Any).allow_methods(Any).allow_headers(Any);

    let store = InMemoryStore::new();
    seed_database(&store);

    let shared_store = Arc::new(store);

    let app = Router::new()
        .route("/search", get(search_handler))
        .route("/trigger-send", post(trigger_send_handler))
        .layer(cors)
        .with_state(shared_store); 

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    println!("🚀 Rust Core Server running on http://127.0.0.1:3000");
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
        .post("http://127.0.0.1:8000/process")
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
        .post("http://127.0.0.1:8000/process") 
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