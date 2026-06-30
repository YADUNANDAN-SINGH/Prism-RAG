use crate::containers::math::math::cosine_similarity;
use ndarray::Array1;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, RwLock};

#[derive(Serialize, Deserialize, Clone)]
#[allow(dead_code)]
pub struct DocumentChunk {
    pub id: String,
    pub text: String,
    pub dense_vector: Array1<f32>,
}

#[derive(Clone, Default)]
#[allow(dead_code)]
pub struct InMemoryStore {
    pub chunks: Arc<RwLock<Vec<DocumentChunk>>>,
}

#[allow(dead_code)]
impl InMemoryStore {
    pub fn new() -> Self {
        Self {
            chunks: Arc::new(RwLock::new(Vec::new())),
        }
    }
    // safely looks for pool to inser the document.
    pub fn add_chunk(&self, chunk: DocumentChunk) {
        let mut chunks = self.chunks.write().unwrap();
        chunks.push(chunk);
    }

    pub fn search(&self, query_vector: &Array1<f32>, top_k: usize) -> Vec<(DocumentChunk, f32)> {
        let chunks = self.chunks.read().unwrap();
        let mut results: Vec<(DocumentChunk, f32)> = chunks
            .iter()
            .map(|chunk| {
                let score = cosine_similarity(query_vector, &chunk.dense_vector);
                (chunk.clone(), score) // <------- Pair the chunk with its cosine similarity score.
            })
            .collect();

        results.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
        results.truncate(top_k); // <------- Keep only the top_k results based on cosine similarity scores.
        results
    }

    pub fn clear(&self) {
        let mut chunks = self.chunks.write().unwrap();
        chunks.clear();
    }

    pub fn len(&self) -> usize {
        let chunks = self.chunks.read().unwrap();
        chunks.len()
    }
}