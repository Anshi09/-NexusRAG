#!/usr/bin/env bash
# ==============================================================================
# NexusRAG: Secondary Cloud Deployment to GCP Cloud Run
# ==============================================================================
set -euo pipefail

PROJECT_ID=${GCP_PROJECT_ID:-$(gcloud config get-value project)}
REGION=${GCP_REGION:-"us-central1"}
SERVICE_NAME="nexus-rag-service"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:v1.0.0"

echo "=== STEP 1: Building and Submitting Container via Google Cloud Build ==="
gcloud builds submit --tag "$IMAGE_TAG" .

echo "=== STEP 2: Deploying to Cloud Run ==="
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE_TAG" \
  --region "$REGION" \
  --platform managed \
  --port 3000 \
  --cpu 1 \
  --memory 2Gi \
  --min-instances 0 \
  --max-instances 10 \
  --concurrency 80 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="${GEMINI_API_KEY}"

SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --platform managed --region "$REGION" --format 'value(status.url)')

echo "=============================================================================="
echo "GCP Cloud Run Deployment Succeeded!"
echo "Secondary Endpoint: ${SERVICE_URL}"
echo "Health Check: ${SERVICE_URL}/api/health"
echo "=============================================================================="
