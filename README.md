# End-to-End DevOps CI/CD Pipeline: Node.js, Docker, GHCR & Cloud VM

**Author:** Pavani Kumari  
**GitHub Repository:** https://github.com/pavanivavilala/devops-node-cicd  

---

## 1. Project Overview & Architecture
This project implements an end-to-end DevOps workflow by containerizing a Node.js Express web application with Docker and Docker Compose, automating image builds and publishing to GitHub Container Registry (GHCR) via GitHub Actions, and deploying updates automatically to a cloud Ubuntu Virtual Machine over SSH.

### End-to-End Architecture Flow
```text
Developer (git push main)
       │
       ▼
GitHub Repository (devops-node-cicd)
       │
       ▼
GitHub Actions CI/CD (.github/workflows/deploy.yml)
  ├── 1. Checkout source code
  ├── 2. Build optimized Docker image (node:20-alpine)
  ├── 3. Push image to GitHub Container Registry (ghcr.io)
  └── 4. SSH into Cloud VM (using GitHub Secrets) ──▶ docker compose pull & up -d
       │
       ▼
Live Containerized Node.js App (Accessible via Public IP on Port 3000)
```

---

## 2. Application Endpoints (`index.js`)
* **`GET /`** — Returns a welcome JSON message confirming the Node.js Express service is running.
* **`GET /health`** — Health-check endpoint returning HTTP `200 OK` with `{"status":"OK"}` for service monitoring.

---

## 3. Docker Image Optimization & Security Best Practices
* **Minimal Base Image (`node:20-alpine`):** Reduces image size (~50 MB vs ~1 GB) and minimizes OS-level attack surface.
* **Build Context Optimization (`.dockerignore`):** Excludes `node_modules`, `.git`, and debug logs from being copied into the image.
* **Layer Caching:** Copies `package*.json` and runs `npm install --production` before copying application source code so dependency layers are cached across code edits.
* **Non-Root Container User (`USER node`):** Runs the Node.js process as the unprivileged `node` user instead of `root`.
* **Container Resilience (`compose.yaml`):** Configured `restart: unless-stopped`, explicit port mapping (`3000:3000`), and runtime environment variables (`PORT=3000`, `NODE_ENV=production`).

---

## 4. Working Installation Commands & Configurations

### A. Cloud VM Firewall / Security Rules
* **Port `22` (TCP):** Restricted SSH access for remote administration and automated CI/CD deployment.
* **Port `3000` (TCP):** Inbound HTTP access to reach the containerized Express application.

### B. Docker Engine, Docker Compose & Node.js Installation (Ubuntu)
```bash
# 1. Install prerequisite packages
sudo apt update && sudo apt install -y git curl ca-certificates unzip

# 2. Add official Docker GPG key and APT repository
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://docker.com -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=\$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://docker.com \((. /etc/os-release && echo "\)VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 3. Install Docker Engine & Docker Compose plugin
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker

# 4. Install Node.js via official Fast Node Manager (fnm)
curl -o- https://vercel.app | bash
source ~/.bashrc
fnm install --use 26
```

### C. Key Configuration Files
* **`Dockerfile`:** Builds the production `node:20-alpine` image running as `USER node` on port `3000`.
* **`compose.yaml`:** Pulls `ghcr.io/pavanivavilala/devops-node-cicd:latest`, binds `3000:3000`, sets environment variables, and enforces `restart: unless-stopped`.
* **`.github/workflows/deploy.yml`:** Triggers on every `push` to `main`, pushes the tagged Docker image to `ghcr.io`, and executes `git pull`, `docker compose pull`, and `docker compose up -d` on the remote VM via `appleboy/ssh-action`.

---

## 5. Automated Deployment & Verification Process
1. **Credential Security:** Server connection details (`VM_HOST`, `VM_USER`, `VM_PASSWORD`) are stored in encrypted **GitHub Repository Secrets**—no credentials are hardcoded in the repository.
2. **Continuous Integration & Deployment:** Pushing any commit to `main` automatically builds a new image in GHCR and updates the live container on the VM with zero manual SSH intervention.
3. **Verification:**
   ```bash
   sudo docker compose ps
   sudo docker logs node-compose-app
   curl http://localhost:3000/
   curl http://localhost:3000/health
   ```
4. **Cloud Cost Optimization:** The Cloud VM is stopped (`Stopped / Deallocated`) when not actively being tested or reviewed to prevent unnecessary compute charges.

---

## 6. Troubleshooting & Lessons Learned
1. **Missing `unzip` Utility on Minimal Cloud Image:** The official `fnm` Node.js installer failed initially because `unzip` was not pre-installed. Fixed by running `sudo apt install -y unzip`.
2. **Express Binding Address Inside Docker:** Express defaults to `localhost` (`127.0.0.1`), blocking external traffic forwarded from the host VM. Fixed by explicitly binding `app.listen(PORT, '0.0.0.0')`.
3. **GitHub Personal Access Token (`workflow` Scope):** Pushing `.github/workflows/deploy.yml` was initially rejected by GitHub security rules until the `workflow` scope was enabled on the PAT.
4. **Dynamic Public IP After Stopping VM:** Stopping/deallocating a cloud VM releases its dynamic public IP; updating `VM_HOST` in GitHub Secrets after starting the VM ensures the SSH deployment step connects cleanly.
