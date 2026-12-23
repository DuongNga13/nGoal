<p align="center">
  <img src="apps/web/src/app/icon.svg" alt="nGoal logo" width="64" height="64" />
</p>

<h1 align="center">nGoal</h1>

<p align="center">
  A clean, self-hosted agile project tracker &amp; issue management platform with deep GitHub integration.
</p>

---

## Features

- **Work Items (Kanban & Table)** — Track issues across customizable workflow states, priorities, labels, checklists, due dates, saved views, and custom fields.
- **Cycles** — Plan time-boxed sprints with clear progress tracking.
- **Note Boards** — Freeform canvas for sticky notes and brainstorming beside your project.
- **Dashboards** — Build custom project dashboards with issue counts, breakdowns, burnup forecasts, throughput charts, activity feeds, and pulse heatmaps.
- **Deep GitHub Integration**:
  - 1-click **GitHub OAuth** connection per team or instance-wide via Team Settings → Git.
  - Project **GitHub Hub** (`/[team]/[project]/github`) with Pull Requests, Branches, Commits, and Bulk GitHub Issues Import.
  - 1-click **Create Branch** directly from any issue, plus automatic Kanban PR & CI status badges.
- **Teams & Workspaces** — Multi-team organization with role-based permissions, email notifications (SMTP / Resend), passkeys (WebAuthn), and server administration.

---

## Tech Stack

- **Web (`apps/web`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query
- **API (`apps/api`)**: Bun, Elysia, Drizzle ORM, Better Auth
- **Database & Storage**: PostgreSQL 17, RustFS (S3-compatible object store for attachments)
- **Containerization**: Docker Compose + multi-stage Alpine builds

---

## Quick Start (Docker Compose)

1. **Create your environment file:**

   ```bash
   cp .env.example .env
   ```

   Generate real secrets for `BETTER_AUTH_SECRET` and `APP_ENCRYPTION_KEY`:

   ```bash
   openssl rand -base64 32
   ```

   Update `API_URL` and `APP_URL` in `.env` for your host/domain (defaults to `http://localhost:3010` and `http://localhost:3001`).

2. **Build and start the stack:**

   ```bash
   docker compose up -d --build
   ```

   Docker starts `postgres`, `minio` (RustFS), `migrate` (database migrations), `api` (`:3010`), and `web` (`:3001`).

3. **Open nGoal:**

   Visit `http://localhost:3001` — the first account you register becomes the instance administrator.

---

## Local Development

```bash
# 1. Start backing services (PostgreSQL + RustFS)
docker compose -f docker-compose.dev.yml up -d

# 2. Install workspace dependencies
bun install

# 3. Apply database migrations
bun run db:migrate

# 4. Run development servers
bun run dev
```

Or run the interactive setup helper:

```bash
bun run setup
```

---

## GitHub Integration Setup

To enable 1-click GitHub OAuth sign-in and repository sync:

1. Create a GitHub OAuth App with callback URL `<API_URL>/git/oauth/github/callback`.
2. Open **Team Settings → Git**, enter your **Client ID** and **Client Secret**, and save.
3. Click **Connect GitHub**, authorize repositories, and open **Repositories** in **Project Settings** to link a repo to your project.

---

## CI/CD & Production Deployment

nGoal ships with ready-to-use GitHub Actions workflows in [`.github/workflows/`](.github/workflows/):

- **`ci.yml`** — Runs TypeScript checks (`apps/api`, `apps/web`), Next.js production build validation, and Docker build dry-runs on every push to `main` and pull request.
- **`deploy.yml`** — Builds and publishes `ngoal-api` and `ngoal-web` images to GitHub Container Registry (`ghcr.io/<owner>/ngoal-api`, `ghcr.io/<owner>/ngoal-web`) on pushes to `main` or `v*` tags, and optionally deploys to your VPS via SSH.

### Enabling Automated VPS Deployment

On your server, clone `docker-compose.yml` and your configured `.env`, then add these **GitHub Repository Secrets**:

| Secret | Description |
| --- | --- |
| `DEPLOY_HOST` | Server IP or hostname (SSH deploy runs automatically once set) |
| `DEPLOY_USER` | SSH username |
| `DEPLOY_SSH_KEY` | Private SSH key authorized on the server |
| `DEPLOY_PATH` | Absolute directory on the server containing `docker-compose.yml` and `.env` |
| `DEPLOY_PORT` | *(Optional)* SSH port, defaults to `22` |

In production, set in `.env`:

```env
IMAGE_PREFIX=ghcr.io/quanq026/ngoal
VERSION=latest
```

---

## Cloud Computing Coursework Information (VJU)

- **Repository nhóm:** `https://github.com/DuongNga13/nGoal`
- **Nền tảng Cloud mục tiêu:** Microsoft Azure
- **Sơ đồ kiến trúc:** [`docs/architecture.html`](docs/architecture.html)
- **Kết quả kiểm thử:** [`docs/test-results.md`](docs/test-results.md)

### Thành viên nhóm & phân công vai trò

| STT | Họ và tên | MSSV | Vai trò chính |
| --- | --- | --- | --- |
| 1 | Trần Thu Phương | `24110261` | Trưởng nhóm & Cloud / DevOps (Azure, NSG, Monitoring) |
| 2 | Phùng Thị Ngọc Bích | `24110381` | Backend / API & Bảo mật (`apps/api`, `/health`, `.env`) |
| 3 | Lê Phương Thảo | `24110912` | Database (`PostgreSQL`, schema, backup/restore, index) |
| 4 | Đỗ Thị Phương Linh | `24110319` | Frontend & Demo (`apps/web`, dữ liệu mẫu, video demo) |
| 5 | Dương Thị Nga | `24110255` | GitHub / CI/CD, QA (T1–T7), Tài liệu & Báo cáo |

### Healthcheck & dữ liệu mẫu cho giảng viên

- **Endpoint kiểm tra sức khỏe:** `GET <API_URL>/health` — kiểm tra kết nối PostgreSQL (`SELECT 1`), trả HTTP `200` khi khỏe và `503` khi mất kết nối DB.
- **Tạo dữ liệu mẫu (idempotent):**
  ```bash
  bun run db:seed
  ```
  Tạo tài khoản demo `demo@ngoal.test` (mật khẩu cấu hình qua biến `DEMO_PASSWORD`), project **`CLD` (Cloud Computing Tasks)** và 8 công việc mẫu (gồm cả trạng thái chưa hoàn thành & đã hoàn thành, có hạn `due_date`).

### Build Docker image theo phiên bản (`v1.0`)

```bash
docker build -f apps/api/Dockerfile -t ngoal-api:v1.0 .
docker build -f apps/web/Dockerfile -t ngoal-web:v1.0 .
```

### Xem log, kiểm thử & dọn tài nguyên Azure

- **Xem log local / Docker:** `docker compose logs -f api web`
- **Kiểm tra trạng thái:** `curl -i <API_URL>/health`
- **Triển khai & dọn tài nguyên Azure (sau khi chấm):**
  - Toàn bộ tài nguyên Azure nên đặt trong cùng 1 Resource Group (ví dụ `rg-ngoal-cloud`).
  - Sau khi chấm và sao lưu minh chứng, xóa toàn bộ tài nguyên tính phí bằng:
    ```bash
    az group delete --name rg-ngoal-cloud --yes --no-wait
    ```
  - Kiểm tra lại trên Azure Portal để đảm bảo không còn VM, database, IP tĩnh, disk hay snapshot phát sinh phí.

---

## License

Licensed under the **GNU Affero General Public License v3.0** (`AGPL-3.0-only`). See [LICENSE](LICENSE) for full terms.

---

## Credits & Acknowledgments

This repository (`DuongNga13/nGoal`) is forked/adapted for coursework from [**quanq026/ngoal**](https://github.com/quanq026/ngoal), which itself is built upon the open-source codebase of **It's a Plan** by [**croffasia**](https://github.com/croffasia/itsaplan) (licensed under `AGPL-3.0-only`). Huge thanks to the original authors and contributors for laying the architectural foundation.
