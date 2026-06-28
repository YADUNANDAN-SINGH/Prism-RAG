// cosine similarity
use ndarray::Array1;

pub fn cosine_similarity(a: &Array1<f32>, b: &Array1<f32>) -> f32 {
    let dot_product = a.dot(b); // <------- This calculates the dot product of the two vectors.
    // Calculate the mandnitudes of ||A|| and ||B|| using the dot product of each vector with itself, followed by taking the square root.
    let norm_a = a.dot(a).sqrt(); 
    let norm_b = b.dot(b).sqrt();

    // Prevents division by zero.
    if norm_a == 0.0 || norm_b == 0.0 {
        return 0.0; 
    }

    dot_product / (norm_a * norm_b) // <------- calculates the cosin similaritiy.
}
