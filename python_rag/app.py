"""
FastAPI Server for NexusRAG
Exposes REST endpoints for document ingestion, query retrieval, and benchmarking.
"""
from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel
from typing import List, Optional
import os
import uvicorn
from rag_engine import RAGEngine

app = FastAPI(title="NexusRAG API", version="1.0.0")
engine = RAGEngine(api_key=os.getenv("GEMINI_API_KEY", ""))

class QueryRequest(BaseModel):
    question: str
    model: str = "gemini-3.8-flash"
    prompt_variant: str = "variant-a"
    top_k: int = 4

class QueryResponse(BaseModel):
    question: str
    answer: str
    citations: List[Any] = []
    latency_ms: int
    model: str
    variant: str

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "chunks_indexed": len(engine.chunks),
        "engine": "NexusRAG FastAPI"
    }

@app.post("/api/query", response_model=QueryResponse)
def query_rag(req: QueryRequest):
    if not req.question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    result = engine.query(
        question=req.question,
        model=req.model,
        variant=req.prompt_variant,
        top_k=req.top_k
    )
    return result

@app.post("/api/ingest")
async def ingest_file(file: UploadFile = File(...)):
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")
    chunk_count = engine.add_document(file.filename, text)
    return {
        "filename": file.filename,
        "chunks_created": chunk_count,
        "total_chunks": len(engine.chunks)
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
