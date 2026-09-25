#!/usr/bin/env python3
"""
NexusRAG CLI: End-to-end command line RAG runner.
Allows loading files, asking questions, testing prompt variants, and viewing citations.
"""
import sys
import os
from rag_engine import RAGEngine

SAMPLE_DOC = """# Distributed Consensus Architecture: Raft and Paxos

Consensus algorithms allow a distributed collection of machines to work as a coherent group that can survive failures of some of its members.
In Paxos, consensus uses two phases: Prepare/Promise and Accept/Accepted. If multiple nodes propose at the same time, dueling proposers can cause livelock.
In Raft, consensus is decomposed into Leader Election, Log Replication, and Safety.
Leader election uses randomized heartbeat timers (150ms-300ms). When a follower times out, it increments its term and becomes a candidate.
A candidate wins the election if it receives votes from a strict quorum (majority: floor(N/2) + 1).
When a network partition occurs, a minority partition cannot elect a leader or commit entries because it cannot form a quorum.
When the partition heals, the minority leader steps down to follower upon receiving an AppendEntries RPC with a higher term."""

def main():
    print("=================================================================")
    print("   NexusRAG: Interactive Command-Line Technical Assistant        ")
    print("=================================================================")

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("[WARNING] GEMINI_API_KEY environment variable is not set.")
        print("          Falling back to local term-frequency vectorizer.\n")

    engine = RAGEngine(api_key=api_key)
    count = engine.add_document("raft_spec.md", SAMPLE_DOC)
    print(f"[*] Initialized knowledge base with {count} chunks from raft_spec.md.\n")

    print("Options:")
    print("  Type your question and press Enter.")
    print("  Type ':variant-b' to switch to few-shot prompt.")
    print("  Type ':variant-a' to switch to strict zero-shot prompt.")
    print("  Type ':exit' to quit.\n")

    current_variant = "variant-a"
    current_model = "gemini-3.8-flash"

    while True:
        try:
            prompt_input = input(f"[{current_model} | {current_variant}] > ").strip()
            if not prompt_input:
                continue
            if prompt_input in [":exit", "exit", "quit", ":q"]:
                print("Exiting NexusRAG CLI. Goodbye!")
                break
            if prompt_input == ":variant-b":
                current_variant = "variant-b"
                print("Switched to Variant B (Few-Shot Exemplar).")
                continue
            if prompt_input == ":variant-a":
                current_variant = "variant-a"
                print("Switched to Variant A (Strict Zero-Shot).")
                continue

            print("\n[Retrieving chunks & generating grounded response...]")
            res = engine.query(prompt_input, model=current_model, variant=current_variant)

            print("\n--- ANSWER ---")
            print(res["answer"])
            print("--------------")
            print(f"Latency: {res['latency_ms']} ms | Citations Found: {len(res['citations'])}")
            if res["citations"]:
                for c in res["citations"]:
                    print(f"  • Source: {c[0]} (Chunk #{c[1]})")
            print()

        except KeyboardInterrupt:
            print("\nInterrupt received. Exiting.")
            break
        except Exception as e:
            print(f"[Error]: {e}\n")

if __name__ == "__main__":
    main()
