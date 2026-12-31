# End-to-End DevOps CI/CD Pipeline



Automated deployment pipeline for an Express 5 web service using Docker, GHCR, and GitHub Actions.

## Pipeline Flow

1. **Automated Testing:** Runs `npm test` on Node.js 26 LTS when code reaches `main`.
2.  **Container Build & Scan:** Builds a `node:26-alpine` image (`USER node`, native `HEALTHCHECK`), scans for high and critical CVEs via Trivy, and pushes commit-tagged images to GHCR.
3. **Automated Rollout & Rollback:** Connects over SSH (`VM_SSH_KEY` + `VM_SSH_FINGERPRINT`), pulls the new image, restarts Docker Compose, and verifies `/health`. Rolls back automatically on startup or health failure.

## Repository Layout

* `index.js` — Express 5 server (`/` and `/health`)
* `index.test.js` — Automated HTTP endpoint tests
* `Dockerfile` — Non-root Alpine image with `HEALTHCHECK`
* `compose.yaml` — Service runtime configuration
* `.github/workflows/deploy.yml` — CI/CD workflow
* `evidence/` — Test execution logs

## Azure VM Setup (Ubuntu)

> **Note:** Node.js is not required on the production host because the runtime is packaged inside Docker.

Install Docker Engine using the [official Docker Ubuntu guide](https://docker.com "Docker Engine Ubuntu installation guide"):

```bash
sudo apt-get update && sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER

```

## Required GitHub Secrets

* `VM_HOST` — Azure VM public IP
* `VM_USER` — VM login username (`ubuntu`)
* `VM_SSH_KEY` — Ed25519 private key
* `VM_SSH_FINGERPRINT` — VM host SHA256 fingerprint

## Endpoints

* `GET /` — Returns status message
* `GET /health` — Returns `{"status":"OK"}`

