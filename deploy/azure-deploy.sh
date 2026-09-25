#!/usr/bin/env bash
# ==============================================================================
# NexusRAG: Primary Cloud Deployment to Azure Container Apps
# ==============================================================================
set -euo pipefail

RESOURCE_GROUP=${RESOURCE_GROUP:-"rg-nexus-rag-prod"}
LOCATION=${LOCATION:-"eastus2"}
ACR_NAME=${ACR_NAME:-"acrnexusrag$(openssl rand -hex 3)"}
ENV_NAME=${ENV_NAME:-"env-nexus-rag"}
APP_NAME=${APP_NAME:-"nexus-rag-app"}
IMAGE_TAG="v1.0.0"

echo "=== STEP 1: Creating Azure Resource Group ($RESOURCE_GROUP in $LOCATION) ==="
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo "=== STEP 2: Creating Azure Container Registry ($ACR_NAME) ==="
az acr create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ACR_NAME" \
  --sku Standard \
  --admin-enabled true

echo "=== STEP 3: Building and Pushing Docker Image ==="
az acr build \
  --registry "$ACR_NAME" \
  --image "nexus-rag:${IMAGE_TAG}" \
  .

echo "=== STEP 4: Creating Azure Container Apps Managed Environment ==="
az containerapp env create \
  --name "$ENV_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION"

echo "=== STEP 5: Deploying Container App ==="
ACR_SERVER="${ACR_NAME}.azurecr.io"
ACR_PASSWORD=$(az acr credential show --name "$ACR_NAME" --query "passwords[0].value" -o tsv)

az containerapp create \
  --name "$APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$ENV_NAME" \
  --image "${ACR_SERVER}/nexus-rag:${IMAGE_TAG}" \
  --registry-server "$ACR_SERVER" \
  --registry-username "$ACR_NAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 3000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 10 \
  --cpu 1.0 \
  --memory 2.0Gi \
  --env-vars GEMINI_API_KEY="${GEMINI_API_KEY}"

FQDN=$(az containerapp show --name "$APP_NAME" --resource-group "$RESOURCE_GROUP" --query "properties.configuration.ingress.fqdn" -o tsv)
echo "=============================================================================="
echo "Deployment Succeeded!"
echo "Primary Azure Endpoint: https://${FQDN}"
echo "Health Check: https://${FQDN}/api/health"
echo "=============================================================================="
