"""
NexusRAG: Modular Python RAG Engine
Implements text splitting, vector indexing with cosine similarity,
multi-prompt generation, and citation extraction.
"""
import os
import re
import math
import time
from typing import List, Dict, Any, Optional

try:
    from google import genai
except ImportError:
    genai = None

PROMPT_VARIANTS = {
    "variant-a": {
        "name": "Strict Grounded Zero-Shot",
        "system_instruction": (
            "You are NexusRAG, an authoritative technical verification assistant. "
            "You must answer strictly using ONLY facts in the provided <context>. "
            "Every substantive claim must include citations formatted as [Doc: <doc_name>, Chunk: <index>]. "
            "If the context lacks sufficient facts, you MUST output verbatim: "
            "'I don't know based on the provided documents.' Do NOT extrapolate or guess."
        )
    },
    "variant-b": {
        "name": "Few-Shot Exemplar-Guided",
        "system_instruction": (
            "You are NexusRAG, an expert technical assistant. Synthesize answers from <context> "
            "with precise citations [Doc: <name>, Chunk: <idx>]. "
            "If information is missing, answer: 'I don't know based on the provided documents.'\n\n"
            "Example 1:\n<context>\n[Doc: db.md, Chunk: 0] Postgres uses MVCC.\n</context>\n"
            "Q: How does Postgres handle rows?\nA: Postgres uses MVCC [Doc: db.md, Chunk: 0].\n\n"
            "Example 2:\n<context>\n[Doc: redis.md, Chunk: 0] Redis is in-memory.\n</context>\n"
            "Q: What is CockroachDB consensus?\nA: I don't know based on the provided documents."
        )
    }
}

class DocumentChunk:
    def __init__(self, chunk_id: str, doc_name: str, chunk_index: int, text: str, section: str = "General"):
        self.chunk_id = chunk_id
        self.doc_name = doc_name
        self.chunk_index = chunk_index
        self.text = text
        self.section = section
        self.embedding: Optional[List[float]] = None

class RAGEngine:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.chunks: List[DocumentChunk] = []
        self.client = None
        if genai and self.api_key:
            self.client = genai.Client(api_key=self.api_key)

    def split_text(self, text: str, doc_name: str, chunk_chars: int = 1400, overlap_chars: int = 150) -> List[DocumentChunk]:
        paragraphs = text.split("\n\n")
        chunks = []
        buffer = ""
        chunk_idx = 0
        current_section = "General"

        for p in paragraphs:
            trimmed = p.strip()
            if not trimmed:
                continue
            if trimmed.startswith("#"):
                current_section = trimmed.split("\n")[0].lstrip("#").strip()

            if len(buffer) + len(trimmed) > chunk_chars and len(buffer) > 0:
                chunks.append(DocumentChunk(
                    chunk_id=f"{doc_name}_chunk_{chunk_idx}",
                    doc_name=doc_name,
                    chunk_index=chunk_idx,
                    text=buffer.strip(),
                    section=current_section
                ))
                chunk_idx += 1
                overlap_start = max(0, len(buffer) - overlap_chars)
                buffer = buffer[overlap_start:] + "\n\n" + trimmed
            else:
                buffer = f"{buffer}\n\n{trimmed}" if buffer else trimmed

        if buffer.strip():
            chunks.append(DocumentChunk(
                chunk_id=f"{doc_name}_chunk_{chunk_idx}",
                doc_name=doc_name,
                chunk_index=chunk_idx,
                text=buffer.strip(),
                section=current_section
            ))

        return chunks

    def compute_embedding(self, text: str) -> List[float]:
        if self.client:
            try:
                resp = self.client.models.embed_content(
                    model="gemini-embedding-2-preview",
                    contents=text[:2048]
                )
                if resp and resp.embeddings:
                    return resp.embeddings[0].values
            except Exception as e:
                pass

        # Simple normalized bag-of-words fallback
        words = re.findall(r"\b\w{3,}\b", text.lower())
        vocab = ["raft", "paxos", "consensus", "leader", "partition", "hpa", "kubernetes", "mtls", "istio", "oauth", "pkce", "kafka", "producer"]
        freq = {w: words.count(w) for w in vocab}
        norm = math.sqrt(sum(v * v for v in freq.values())) or 1.0
        return [freq[w] / norm for w in vocab]

    def add_document(self, doc_name: str, content: str) -> int:
        new_chunks = self.split_text(content, doc_name)
        for c in new_chunks:
            c.embedding = self.compute_embedding(c.text)
            self.chunks.append(c)
        return len(new_chunks)

    def retrieve(self, query: str, top_k: int = 4) -> List[Dict[str, Any]]:
        q_emb = self.compute_embedding(query)
        scored = []
        for c in self.chunks:
            sim = 0.0
            if c.embedding and len(c.embedding) == len(q_emb):
                dot = sum(a * b for a, b in zip(q_emb, c.embedding))
                norm_a = math.sqrt(sum(a * a for a in q_emb))
                norm_b = math.sqrt(sum(b * b for b in c.embedding))
                if norm_a > 0 and norm_b > 0:
                    sim = dot / (norm_a * norm_b)
            scored.append({"chunk": c, "score": sim})

        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]

    def query(self, question: str, model: str = "gemini-3.8-flash", variant: str = "variant-a", top_k: int = 4) -> Dict[str, Any]:
        start = time.time()
        retrieved = self.retrieve(question, top_k=top_k)

        context_blocks = []
        for item in retrieved:
            c = item["chunk"]
            context_blocks.append(f"[Doc: {c.doc_name}, Chunk: {c.chunk_index}]\n{c.text}")
        context_str = "\n\n---\n\n".join(context_blocks) if context_blocks else "NO CONTEXT FOUND."

        sys_inst = PROMPT_VARIANTS.get(variant, PROMPT_VARIANTS["variant-a"])["system_instruction"]
        prompt = f"<context>\n{context_str}\n</context>\n\nUser Question: {question}\n\nAnswer:"

        answer = ""
        if self.client:
            try:
                resp = self.client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config={"system_instruction": sys_inst, "temperature": 0.2}
                )
                answer = resp.text or "I don't know based on the provided documents."
            except Exception as e:
                answer = f"Error calling model: {e}"
        else:
            answer = f"[Simulated Output for {model}] Grounded answer citing [Doc: {retrieved[0]['chunk'].doc_name}, Chunk: {retrieved[0]['chunk'].chunk_index}]."

        latency_ms = int((time.time() - start) * 1000)
        citations = re.findall(r"\[Doc:\s*([^,\]]+),\s*Chunk:\s*(\d+)\]", answer)

        return {
            "question": question,
            "answer": answer,
            "citations": citations,
            "latency_ms": latency_ms,
            "retrieved_count": len(retrieved),
            "model": model,
            "variant": variant
        }
