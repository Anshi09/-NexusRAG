export interface DocumentChunk {
  id: string;
  docId: string;
  docName: string;
  chunkIndex: number;
  text: string;
  tokenCount: number;
  embedding?: number[];
  section?: string;
}

export interface IngestedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  chunkCount: number;
  totalTokens: number;
  summary?: string;
}

export interface RetrievedChunk extends DocumentChunk {
  similarityScore: number;
}

export interface Citation {
  docName: string;
  chunkIndex: number;
  chunkId: string;
  quotedSnippet?: string;
  relevanceScore?: number;
}

export type PromptVariantId = 'variant-a' | 'variant-b' | 'variant-c';

export interface PromptVariantConfig {
  id: PromptVariantId;
  name: string;
  badge: string;
  description: string;
  systemInstruction: string;
}

export type LLMModelId = 'gemini-3.8-flash' | 'gemini-3.1-flash-lite';

export interface ModelConfig {
  id: LLMModelId;
  name: string;
  provider: string;
  contextWindow: string;
  inputCostPerM: number; // in USD
  outputCostPerM: number; // in USD
  avgLatencyMs: number;
}

export interface QAResponse {
  id: string;
  question: string;
  answer: string;
  citations: Citation[];
  retrievedChunks: RetrievedChunk[];
  modelUsed: LLMModelId;
  promptVariantUsed: PromptVariantId;
  latencyMs: number;
  tokens: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  estimatedCost: number;
  isUngroundedRefusal: boolean;
}

export type EvaluationRubric = 'correct' | 'partially_correct' | 'incorrect' | 'hallucinated';

export interface BenchmarkQuestion {
  id: string;
  question: string;
  category: string;
  groundTruthAnswer: string;
  expectedKeywords: string[];
  isTrapQuestion?: boolean; // For testing ungrounded refusal
}

export interface BenchmarkResultItem {
  questionId: string;
  question: string;
  category: string;
  model: LLMModelId;
  promptVariant: PromptVariantId;
  answer: string;
  citations: Citation[];
  latencyMs: number;
  tokens: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  costUsd: number;
  score: EvaluationRubric;
  scoreReason: string;
  isTrapHandledCorrectly: boolean;
}

export interface BenchmarkRunSummary {
  runId: string;
  timestamp: string;
  model: LLMModelId;
  promptVariant: PromptVariantId;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  hallucinatedCount: number;
  accuracyPercentage: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalCostUsd: number;
  avgCostPerQueryUsd: number;
  results: BenchmarkResultItem[];
}

export interface CloudBenchmarkMetric {
  provider: 'Azure Container Apps' | 'GCP Cloud Run' | 'AWS App Runner';
  region: string;
  vCpu: number;
  memoryGb: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  coldStartTimeMs: number;
  costPer1kQueriesUsd: number;
  computeCostPerHour: number;
  concurrencyLimit: number;
  notes: string;
}
