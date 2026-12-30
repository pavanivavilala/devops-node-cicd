End-to-End DevOps CI/CD Pipeline (Node.js 26 LTS + Express 5 + Docker + GHCR + Azure VM)

This project demonstrates a production-grade CI/CD pipeline that automatically tests, scans, containerizes, and deploys a Node.js Express 5 application to an Azure Ubuntu VM using GitHub Actions and GitHub Container Registry (GHCR).

Architecture Overview

1. Source Control: Code changes pushed to the main branch on GitHub trigger the workflow (protected by concurrency control).
2. Continuous Integration (CI) & Security Scanning: GitHub Actions runs automated tests (npm test) on Node.js 26 LTS, builds a lightweight node:26-alpine Docker image (with a native HEALTHCHECK and non-root USER node), scans it for CRITICAL vulnerabilities using Trivy, tags it with both the unique commit SHA (github.sha) and latest, and pushes it to GHCR.
3. Continuous Deployment (CD) & Rollback: Using SSH key-based authentication (VM_SSH_KEY) and host fingerprint verification (VM_SSH_FINGERPRINT), GitHub Actions copies compose.yaml to the Azure VM, logs into GHCR, pulls the specific commit image, restarts the container via Docker Compose, and verifies /health with request timeouts. If startup or health checks fail, it automatically rolls back to the previous working image tag and re-verifies /health.

Prerequisites & Setup


1. Azure VM Setup (Docker & Docker Compose Only)

Note: Installing Node.js directly on the production Azure VM is not mandatory because the application runs inside a self-contained node:26-alpine Docker container. Only Docker Engine and the Docker Compose plugin are required on the VM.
Run these official commands on Ubuntu to install Docker:
bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
Use code with caution.

2. Local Development Setup (Optional — Node.js 26 LTS)

If you want to run or test the app locally outside Docker, install Node.js 26 LTS:
bash
npm ci
npm test
npm start
Use code with caution.

3. GitHub Repository Secrets

Configure the following secrets under Settings → Secrets and variables → Actions:
• VM_HOST: Public IP address of the Azure VM
• VM_USER: SSH username (e.g., ubuntu)
• VM_SSH_KEY: Private Ed25519 SSH key matching ~/.ssh/authorized_keys on the VM
• VM_SSH_FINGERPRINT: SHA256 host key fingerprint of the Azure VM (ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub)

Endpoints

• GET / — Returns application welcome message
• GET /health — Returns {"status":"OK"} used by the Docker HEALTHCHECK and CI/CD post-deployment verification
