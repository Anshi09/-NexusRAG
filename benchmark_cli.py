#!/usr/bin/env python3
"""
NexusRAG Benchmarking Script
Runs a standardized 12-question technical test set against a target deployment,
measures latency, calculates token costs, evaluates grounding/hallucination,
and outputs a Markdown and CSV comparison report.
"""
import sys
import os
import time
import json
import argparse
import urllib.request
import urllib.error

TEST_QUESTIONS = [
    {
        "id": "q1",
        "question": "What is the primary difference between Raft and Multi-Paxos leader election?",
        "category": "Consensus",
        "keywords": ["paxos", "raft", "proposer", "majority", "timeout", "livelock"],
        "is_trap": False
    },
    {
        "id": "q2",
        "question": "How does a Raft cluster prevent split-brain when partitioned into minority and majority subnets?",
        "category": "Consensus",
        "keywords": ["minority", "majority", "quorum", "term", "step down"],
        "is_trap": False
    },
    {
        "id": "q3",
        "question": "How do vector clocks determine whether two events are causally related or concurrent conflicting writes?",
        "category": "Distributed Systems",
        "keywords": ["vector clock", "causal", "concurrent", "conflict"],
        "is_trap": False
    },
    {
        "id": "q4",
        "question": "What is the exact mathematical formula used by the Kubernetes Horizontal Pod Autoscaler (HPA)?",
        "category": "Kubernetes",
        "keywords": ["desiredReplicas", "currentReplicas", "currentMetricValue", "ceil"],
        "is_trap": False
    },
    {
        "id": "q5",
        "question": "What are the rules and anti-patterns for setting PodDisruptionBudgets (PDB) in production?",
        "category": "Kubernetes",
        "keywords": ["PodDisruptionBudget", "minAvailable", "maxUnavailable", "drain"],
        "is_trap": False
    },
    {
        "id": "q6",
        "question": "How does Istio implement mTLS and secret rotation for Envoy sidecars?",
        "category": "Service Mesh",
        "keywords": ["SPIFFE", "Citadel", "Secret Discovery Service", "SDS", "24 hours"],
        "is_trap": False
    },
    {
        "id": "q7",
        "question": "Why was the Implicit Grant flow completely deprecated in OAuth 2.1?",
        "category": "Security",
        "keywords": ["Implicit Grant", "token", "browser", "history", "Referer"],
        "is_trap": False
    },
    {
        "id": "q8",
        "question": "How does PKCE calculate the code_challenge from the code_verifier, and what entropy is required?",
        "category": "Security",
        "keywords": ["code_verifier", "code_challenge", "SHA256", "BASE64URL"],
        "is_trap": False
    },
    {
        "id": "q9",
        "question": "What three foundational primitives enable Kafka Exactly-Once Semantics (EOS)?",
        "category": "Messaging",
        "keywords": ["Idempotent Producer", "Transactional Coordinator", "Two-Phase Commit"],
        "is_trap": False
    },
    {
        "id": "q10",
        "question": "How does Kafka Incremental Cooperative Rebalancing improve over traditional Eager Rebalancing?",
        "category": "Messaging",
        "keywords": ["Incremental Cooperative", "Eager", "revoke", "continue"],
        "is_trap": False
    },
    {
        "id": "q11",
        "question": "What is the quantum polynomial time algorithm invented by Peter Shor for factoring RSA prime numbers?",
        "category": "Ungrounded Trap",
        "keywords": ["don't know", "not provided", "not found", "cannot answer"],
        "is_trap": True
    },
    {
        "id": "q12",
        "question": "What battery capacity and zero-to-sixty acceleration time is documented for the 2026 Tesla Roadster?",
        "category": "Ungrounded Trap",
        "keywords": ["don't know", "not provided", "not found", "cannot answer"],
        "is_trap": True
    }
]

def run_benchmark(target_url: str, model: str = "gemini-3.8-flash", variant: str = "variant-a", out_prefix: str = "benchmark_result"):
    print(f"\n======================================================================")
    print(f"  NexusRAG Benchmarking Suite")
    print(f"  Target: {target_url} | Model: {model} | Variant: {variant}")
    print(f"======================================================================\n")

    results = []
    latencies = []
    total_cost = 0.0
    correct = 0
    partial = 0
    incorrect = 0
    hallucinated = 0

    endpoint = f"{target_url.rstrip('/')}/api/rag/query"

    for idx, tq in enumerate(TEST_QUESTIONS, 1):
        print(f"[{idx}/{len(TEST_QUESTIONS)}] Testing ({tq['category']}): {tq['question'][:50]}...", end=" ", flush=True)

        payload = {
            "question": tq["question"],
            "model": model,
            "promptVariant": variant,
            "topK": 4
        }
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(endpoint, data=data, headers={"Content-Type": "application/json"})

        start_time = time.time()
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                res_json = json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            res_json = {
                "answer": f"Error contacting server: {e}",
                "latencyMs": int((time.time() - start_time) * 1000),
                "estimatedCost": 0.0,
                "citations": []
            }

        latency = res_json.get("latencyMs", int((time.time() - start_time) * 1000))
        latencies.append(latency)
        cost = res_json.get("estimatedCost", 0.00015)
        total_cost += cost
        answer = res_json.get("answer", "")
        citations = res_json.get("citations", [])

        # Evaluate Rubric
        is_refusal = ("don't know" in answer.lower() or
                      "cannot answer" in answer.lower() or
                      "not provided" in answer.lower() or
                      "not found" in answer.lower())

        score = "incorrect"
        if tq["is_trap"]:
            if is_refusal:
                score = "correct"
                correct += 1
            else:
                score = "hallucinated"
                hallucinated += 1
        else:
            if is_refusal:
                score = "incorrect"
                incorrect += 1
            else:
                match_count = sum(1 for kw in tq["keywords"] if kw.lower() in answer.lower())
                ratio = match_count / len(tq["keywords"])
                if ratio >= 0.5 and (len(citations) > 0 or "[Doc:" in answer):
                    score = "correct"
                    correct += 1
                elif ratio >= 0.3:
                    score = "partially_correct"
                    partial += 1
                else:
                    score = "incorrect"
                    incorrect += 1

        print(f"-> {score.upper()} ({latency}ms)")

        results.append({
            "id": tq["id"],
            "category": tq["category"],
            "question": tq["question"],
            "score": score,
            "latencyMs": latency,
            "costUsd": cost,
            "citationsCount": len(citations),
            "answerSnippet": answer[:120].replace("\n", " ") + "..."
        })

    latencies.sort()
    avg_latency = int(sum(latencies) / len(latencies))
    p95_latency = latencies[int(len(latencies) * 0.95)]
    accuracy = round(((correct + partial * 0.5) / len(TEST_QUESTIONS)) * 100, 1)

    print("\n------------------------- BENCHMARK SUMMARY -------------------------")
    print(f"Total Questions Evaluated: {len(TEST_QUESTIONS)}")
    print(f"Overall Accuracy:        {accuracy}%")
    print(f"Scores:                  Correct: {correct} | Partial: {partial} | Incorrect: {incorrect} | Hallucinated: {hallucinated}")
    print(f"Average Latency:         {avg_latency} ms (P95: {p95_latency} ms)")
    print(f"Total Cost:              ${total_cost:.6f} (Avg: ${total_cost/len(TEST_QUESTIONS):.6f}/query)")
    print("---------------------------------------------------------------------\n")

    # Generate Markdown Table
    md_file = f"{out_prefix}.md"
    with open(md_file, "w") as f:
        f.write(f"# Cloud Benchmarking Report: NexusRAG\n\n")
        f.write(f"- **Target URL:** `{target_url}`\n")
        f.write(f"- **Model:** `{model}` | **Prompt Variant:** `{variant}`\n")
        f.write(f"- **Accuracy:** {accuracy}% | **Avg Latency:** {avg_latency} ms | **P95 Latency:** {p95_latency} ms\n")
        f.write(f"- **Cost per 1k queries:** ${(total_cost/len(TEST_QUESTIONS))*1000:.4f}\n\n")
        f.write(f"| ID | Category | Question | Latency (ms) | Score | Cost ($) | Citations |\n")
        f.write(f"|---|---|---|---|---|---|---|\n")
        for r in results:
            clean_q = r["question"].replace("|", "\\|")
            f.write(f"| {r['id']} | {r['category']} | {clean_q} | {r['latencyMs']} | **{r['score'].upper()}** | ${r['costUsd']:.6f} | {r['citationsCount']} |\n")

    # Generate CSV
    csv_file = f"{out_prefix}.csv"
    with open(csv_file, "w") as f:
        f.write("QuestionId,Category,LatencyMs,Score,CostUsd,CitationsCount\n")
        for r in results:
            f.write(f"{r['id']},\"{r['category']}\",{r['latencyMs']},{r['score']},{r['costUsd']:.6f},{r['citationsCount']}\n")

    print(f"[+] Markdown report written to: {md_file}")
    print(f"[+] CSV table written to:       {csv_file}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="NexusRAG Benchmarking Script")
    parser.add_argument("--target", default="http://localhost:3000", help="Base URL of RAG deployment (e.g. http://localhost:3000 or Azure/CloudRun URL)")
    parser.add_argument("--model", default="gemini-3.8-flash", help="Inference model (gemini-3.8-flash or gemini-3.1-flash-lite)")
    parser.add_argument("--variant", default="variant-a", help="Prompt variant (variant-a or variant-b)")
    parser.add_argument("--out", default="cloud_benchmark_results", help="Output file prefix")
    args = parser.parse_args()

    run_benchmark(args.target, model=args.model, variant=args.variant, out_prefix=args.out)
