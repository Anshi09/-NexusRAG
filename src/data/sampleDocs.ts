export interface SampleDocumentDef {
  name: string;
  type: string;
  category: string;
  content: string;
}

export const SAMPLE_DOCUMENTS: SampleDocumentDef[] = [
  {
    name: "distributed_consensus_raft_paxos.md",
    type: "text/markdown",
    category: "Distributed Systems",
    content: `# Technical Specification: Distributed Consensus Architecture (Raft & Multi-Paxos)

## 1. Overview and Core Philosophy
Consensus protocols allow a collection of nodes (a distributed cluster) to agree on a state transition history despite node crashes and unreliable network networks. Two predominant consensus protocols in production systems are Multi-Paxos (used in Google Spanner/Chubby) and Raft (used in etcd, Consul, TiKV).

## 2. Leader Election Mechanisms
In Paxos, consensus is decomposed into two phases per log slot: Prepare/Promise and Accept/Accepted. Multi-Paxos optimizes this by electing a stable Proposer (master) who skips Phase 1 for subsequent log decisions once its leadership proposal number is accepted. If multiple nodes simultaneously issue Prepare requests, Paxos can suffer from dueling proposers (livelock), requiring randomized exponential backoff.

In contrast, Raft decomposes consensus explicitly into Leader Election, Log Replication, and Safety. Raft relies on strong, symmetric leader election with strict term epochs:
- Nodes transition between three states: Follower, Candidate, and Leader.
- When a follower's randomized heartbeat timeout (typically 150ms-300ms) expires without receiving AppendEntries RPCs from the current leader, it increments its currentTerm and transitions to Candidate.
- A candidate votes for itself and requests votes (RequestVote RPC) from all other peers.
- A candidate only wins if it receives votes from a strict quorum (majority: floor(N/2) + 1).
- Split-vote ties are resolved by randomized election timeouts, preventing symmetric deadlock.

## 3. Network Partitions and Split-Brain Prevention
When a network partition splits a 5-node cluster into a 2-node minority (A, B) and a 3-node majority (C, D, E):
- The minority partition cannot elect a new leader because it cannot gather the required quorum of 3 votes.
- If the old leader was in the minority partition (A), it can receive client write requests, but it cannot commit them because it cannot replicate to a majority.
- The majority partition will detect missing heartbeats, increment the term, elect a new leader (e.g., node C), and successfully commit new log entries.
- When the partition heals, node A receives an AppendEntries RPC from node C with a higher term. Node A immediately steps down to Follower, updates its term, and rolls back uncommitted speculative logs to match node C's authoritative log.

## 4. Vector Clocks and Causal Consistency
Vector clocks provide causal order tracking in distributed key-value stores (e.g., Amazon Dynamo style):
- Each node i maintains a vector clock V of size N, where V[i] is the number of local updates.
- A message with clock V_a causally precedes V_b (V_a < V_b) if and only if for all indices k, V_a[k] <= V_b[k] and there exists at least one index j where V_a[j] < V_b[j].
- If neither V_a <= V_b nor V_b <= V_a holds, the events are concurrent (conflict), and client-side reconciliation or Last-Write-Wins (LWW) is required.`
  },
  {
    name: "kubernetes_production_hardening.md",
    type: "text/markdown",
    category: "Cloud Native & Orchestration",
    content: `# Technical Specification: Kubernetes Production Hardening & Service Mesh

## 1. Horizontal Pod Autoscaler (HPA) Mathematical Formulation
The Kubernetes Horizontal Pod Autoscaler controller calculates the desired number of replicas dynamically using the following ratio formula:

\`\`\`
desiredReplicas = ceil[ currentReplicas * ( currentMetricValue / desiredMetricValue ) ]
\`\`\`

If currentMetricValue / desiredMetricValue is within a configurable tolerance band (default 0.10, or 10%), the HPA controller will not execute a scaling action to avoid thrashing (flapping). For custom metrics (e.g. Prometheus requests_per_second), the calculation computes the average utilization per active pod before evaluating the ratio.

## 2. Pod Disruption Budgets (PDB)
A PodDisruptionBudget limits the number of concurrent voluntary disruptions that can occur to a set of replicated pods (e.g. during cluster node upgrades, drain operations, or kernel patching):
- High-Availability production rule: For critical services with N replicas (e.g. N >= 3), set minAvailable to floor(N * 0.67) or maxUnavailable to 1.
- Never set minAvailable to 100% or maxUnavailable to 0 in production; doing so prevents cluster administrators from draining nodes during emergency maintenance or security patches.

## 3. Mutual TLS (mTLS) in Istio Service Mesh
Istio implements transparent zero-trust workload security using Envoy sidecar proxies:
- Strict mTLS Mode: Rejects all plaintext TCP traffic. Every pod-to-pod connection requires an authenticated x509 SPIFFE certificate issued by Istiod (Citadel CA).
- Permissive Mode: Allows both plaintext and mTLS traffic, used temporarily during staged migration.
- Secret Rotation: Envoy sidecars receive short-lived x509 leaf certificates (default TTL 24 hours) via the Secret Discovery Service (SDS) API without restarting the application container.`
  },
  {
    name: "oauth2_1_rfc_implementation.md",
    type: "text/markdown",
    category: "Security & Authentication",
    content: `# Technical Specification: OAuth 2.1 & OpenID Connect Architecture

## 1. Key Updates in OAuth 2.1 vs OAuth 2.0
OAuth 2.1 consolidates security best practices established across OAuth 2.0 RFC 6749, RFC 7636 (PKCE), and the OAuth 2.0 Security Best Current Practice:
1. Complete deprecation of the Implicit Grant flow (\`response_type=token\`) due to access token leakage in browser history, referer headers, and URL fragment interception.
2. Complete deprecation of the Resource Owner Password Credentials (ROPC) grant (\`grant_type=password\`) because it normalizes anti-pattern credential sharing and bypasses Multi-Factor Authentication.
3. Mandatory Proof Key for Code Exchange (PKCE) for ALL authorization code flows, including both confidential (server-side) and public (SPA/mobile) clients.
4. Exact redirect URI matching: Wildcard URI matching or partial path matching is strictly forbidden.

## 2. PKCE Cryptographic Exchange Flow
Proof Key for Code Exchange protects against authorization code interception attacks on public and native clients:
1. Client generates a cryptographically random string called the code_verifier with high entropy (between 43 and 128 characters using unreserved characters [A-Z, a-z, 0-9, "-", ".", "_", "~"]).
2. Client derives the code_challenge by computing the SHA-256 hash of the code_verifier, followed by Base64URL encoding:
   \`code_challenge = BASE64URL-ENCODE(SHA256(ASCII(code_verifier)))\`
3. Client sends the code_challenge and code_challenge_method="S256" in the initial authorization request.
4. When trading the returned authorization code at the token endpoint, the client sends the plaintext code_verifier. The Authorization Server hashes the received verifier using SHA-256 and verifies it matches the previously recorded code_challenge before releasing access tokens.`
  },
  {
    name: "kafka_event_streaming_architecture.md",
    type: "text/markdown",
    category: "Streaming & Messaging",
    content: `# Technical Specification: High-Throughput Event Streaming & Kafka Exactly-Once Semantics

## 1. Exactly-Once Semantics (EOS) Architecture
In Apache Kafka, Exactly-Once Semantics across read-process-write stream pipelines (Kafka Streams) requires coordination of three foundational primitives:
1. Idempotent Producer: Enabled via \`enable.idempotence=true\`. The broker assigns each producer a unique 64-bit Producer ID (PID) and tracks a monotonically increasing sequence number per topic-partition. If a network retry causes the broker to receive a duplicate message with an already committed sequence number, the duplicate is acknowledged but discarded without committing twice.
2. Transactional Coordinator: A specialized broker managing the internal \`__transaction_state\` log. Producers initiate transactions using an immutable \`transactional.id\`.
3. Two-Phase Commit for Stream Offsets: When consuming from topic A and publishing to topic B, the consumer offsets are committed inside the transactional write to topic B. Consumer applications must set \`isolation.level=read_committed\` to prevent downstream consumers from seeing uncommitted transactional records or aborted batches.

## 2. Consumer Group Rebalance Protocols
Traditional Kafka consumer rebalance (Eager Rebalance) required all consumers in a group to revoke all assigned partitions, stop consumption entirely, and rejoin the group coordinator.
Modern Kafka implements Incremental Cooperative Rebalancing (CooperativeStickyAssignor):
- Only partitions that are migrating between consumer instances are temporarily paused and reassigned.
- Consumers retaining their current partitions continue processing streams without interruption, drastically reducing end-to-end processing jitter in high-throughput microservices.`
  }
];
