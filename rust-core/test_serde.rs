use std::sync::{Arc, RwLock};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone)]
pub struct DocumentChunk {
    pub id: String,
    pub text: String,
}

#[derive(Clone, Default, Serialize, Deserialize)]
pub struct InMemoryStore {
    pub chunks: Arc<RwLock<Vec<DocumentChunk>>>,
}

fn main() {}