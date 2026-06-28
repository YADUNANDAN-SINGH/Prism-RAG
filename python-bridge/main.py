from fastapi import FastAPI
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer

app = FastAPI()

print("Loading SentenceTransformer model...")
model = SentenceTransformer('all-MiniLM-L6-v2')
print("Model loaded successfully.")

class MessageData(BaseModel):
    text: str

@app.post("/process")
async def receive_text(Data: MessageData):
    print(f"Received from Rust: {Data.text}")

    vector_array = model.encode(Data.text).tolist()
    print(f"Vector representation: {vector_array}")

    return {"status": "success", "vector": vector_array}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)