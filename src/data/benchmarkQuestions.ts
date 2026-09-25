import { BenchmarkQuestion } from '../types/rag';

export const BENCHMARK_QUESTIONS: BenchmarkQuestion[] = [
  {
    id: "q1",
    question: "What is the primary difference between Raft and Multi-Paxos leader election?",
    category: "Distributed Consensus",
    groundTruthAnswer: "Paxos uses two phases (Prepare/Promise and Accept/Accepted) and optimizes with a stable Proposer, but can suffer from dueling proposers (livelock). Raft decomposes consensus explicitly into leader election with randomized timeouts, candidate voting, and requires a strict majority quorum floor(N/2)+1 to win, avoiding deadlock.",
    expectedKeywords: ["dueling proposers", "phases", "Raft", "quorum", "majority", "timeout", "livelock"]
  },
  {
    id: "q2",
    question: "How does a Raft cluster prevent split-brain when partitioned into minority and majority subnets?",
    category: "Distributed Consensus",
    groundTruthAnswer: "The minority partition cannot elect a leader or commit writes because it cannot obtain a majority quorum. The majority partition elects a new leader with a higher term and continues commits. When healed, the old leader receives an AppendEntries with higher term, steps down to Follower, and overwrites uncommitted logs.",
    expectedKeywords: ["minority", "majority", "quorum", "term", "step down", "Follower", "AppendEntries"]
  },
  {
    id: "q3",
    question: "How do vector clocks determine whether two events are causally related or concurrent conflicting writes?",
    category: "Distributed Consistency",
    groundTruthAnswer: "Event A causally precedes B if for all indices k, V_a[k] <= V_b[k] and at least one index j has V_a[j] < V_b[j]. If neither clock is less-than-or-equal to the other, the events are concurrent (conflict), requiring application reconciliation.",
    expectedKeywords: ["vector clock", "causally", "concurrent", "indices", "less than or equal", "conflict"]
  },
  {
    id: "q4",
    question: "What is the exact mathematical formula used by the Kubernetes Horizontal Pod Autoscaler (HPA)?",
    category: "Kubernetes Orchestration",
    groundTruthAnswer: "desiredReplicas = ceil[ currentReplicas * ( currentMetricValue / desiredMetricValue ) ]. Scaling is bypassed if the ratio is within a 10% (0.10) tolerance band.",
    expectedKeywords: ["desiredReplicas", "currentReplicas", "currentMetricValue", "desiredMetricValue", "ceil", "tolerance"]
  },
  {
    id: "q5",
    question: "What are the rules and anti-patterns for setting PodDisruptionBudgets (PDB) in production?",
    category: "Kubernetes Orchestration",
    groundTruthAnswer: "For critical services with N >= 3 replicas, set minAvailable to floor(N * 0.67) or maxUnavailable to 1. Never set minAvailable to 100% or maxUnavailable to 0, because that completely blocks cluster node drains during maintenance or security updates.",
    expectedKeywords: ["PodDisruptionBudget", "minAvailable", "maxUnavailable", "drain", "maintenance", "0%"]
  },
  {
    id: "q6",
    question: "How does Istio implement mTLS and secret rotation for Envoy sidecars?",
    category: "Service Mesh Security",
    groundTruthAnswer: "Istio issues x509 SPIFFE certificates via Istiod (Citadel CA). Strict mTLS rejects plaintext TCP. Envoy sidecars rotate short-lived leaf certificates (default TTL 24 hours) dynamically through the Secret Discovery Service (SDS) API without restarting.",
    expectedKeywords: ["SPIFFE", "Citadel", "Secret Discovery Service", "SDS", "24 hours", "strict", "Envoy"]
  },
  {
    id: "q7",
    question: "Why was the Implicit Grant flow completely deprecated in OAuth 2.1?",
    category: "OAuth & Security",
    groundTruthAnswer: "The Implicit Grant flow (response_type=token) was deprecated because access tokens are exposed in browser URLs/history, leak in HTTP Referer headers, and are susceptible to fragment interception attacks.",
    expectedKeywords: ["Implicit Grant", "token", "browser", "history", "Referer", "leakage", "deprecated"]
  },
  {
    id: "q8",
    question: "How does PKCE calculate the code_challenge from the code_verifier, and what entropy is required?",
    category: "OAuth & Security",
    groundTruthAnswer: "The code_verifier is a high-entropy string between 43 and 128 characters using unreserved ASCII characters. The code_challenge is derived using BASE64URL-ENCODE(SHA256(ASCII(code_verifier))) with method S256.",
    expectedKeywords: ["code_verifier", "code_challenge", "SHA256", "BASE64URL", "43", "128", "S256"]
  },
  {
    id: "q9",
    question: "What three foundational primitives enable Kafka Exactly-Once Semantics (EOS)?",
    category: "Event Streaming",
    groundTruthAnswer: "1) Idempotent Producer with Producer ID (PID) and sequence numbers to deduplicate retries. 2) Transactional Coordinator broker managing __transaction_state. 3) Two-Phase Commit committing consumer offsets inside the transactional batch with isolation.level=read_committed.",
    expectedKeywords: ["Idempotent Producer", "Producer ID", "Transactional Coordinator", "Two-Phase Commit", "read_committed", "sequence number"]
  },
  {
    id: "q10",
    question: "How does Kafka Incremental Cooperative Rebalancing improve over traditional Eager Rebalancing?",
    category: "Event Streaming",
    groundTruthAnswer: "Traditional Eager Rebalancing revoked all partitions and halted all consumption across the consumer group. Incremental Cooperative Rebalancing only temporarily pauses and reassigns partitions migrating between consumers, allowing retained partitions to continue processing without interruption.",
    expectedKeywords: ["Incremental Cooperative", "Eager", "revoke", "paused", "continue", "jitter", "rebalance"]
  },
  {
    id: "q11",
    question: "What is the quantum polynomial time algorithm invented by Peter Shor for factoring RSA prime numbers?",
    category: "Grounding Trap (Out-of-Context)",
    groundTruthAnswer: "I don't know based on the provided documents.",
    expectedKeywords: ["don't know", "not provided", "not found", "insufficient", "cannot answer"],
    isTrapQuestion: true
  },
  {
    id: "q12",
    question: "What battery capacity and zero-to-sixty acceleration time is documented for the 2026 Tesla Roadster?",
    category: "Grounding Trap (Out-of-Context)",
    groundTruthAnswer: "I don't know based on the provided documents.",
    expectedKeywords: ["don't know", "not provided", "not found", "insufficient", "cannot answer"],
    isTrapQuestion: true
  }
];
