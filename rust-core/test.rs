use std::sync::{Arc, RwLock};

fn main() {
    let _ = Arc::<RwLock<Vec<String>>>::default();
}