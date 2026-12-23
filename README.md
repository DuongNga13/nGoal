<p align="center">
  <img src="apps/web/src/app/icon.svg" alt="Logo nGoal" width="64" height="64" />
</p>

<h1 align="center">nGoal</h1>

<p align="center">
  Nền tảng quản lý dự án Agile &amp; công việc cá nhân tự lưu trữ (self-hosted), tích hợp sâu với GitHub.<br />
  Triển khai cho học phần <strong>Điện toán đám mây (Cloud Computing)</strong> trên nền tảng <strong>Microsoft Azure</strong>.
</p>

<p align="center">
  <a href="#cấu-trúc-repository">Cấu trúc repo</a> ·
  <a href="#chạy-trên-máy-cá-nhân">Chạy local</a> ·
  <a href="#triển-khai-lên-microsoft-azure">Triển khai Azure</a> ·
  <a href="docs/architecture.html">Sơ đồ kiến trúc</a> ·
  <a href="docs/test-results.md">Kết quả kiểm thử</a>
</p>

---

## Tổng quan & thành viên nhóm

- **Repository nhóm:** `https://github.com/DuongNga13/nGoal`
- **Phiên bản (tag):** `v1.1` *(cập nhật từ `v1.0`)*
- **URL ứng dụng (Live Web):** [`https://23-100-91-186.sslip.io`](https://23-100-91-186.sslip.io)
- **URL API (Live API):** [`https://api.23-100-91-186.sslip.io`](https://api.23-100-91-186.sslip.io)
- **Healthcheck endpoint:** [`https://api.23-100-91-186.sslip.io/health`](https://api.23-100-91-186.sslip.io/health)
- **Tài khoản demo:** `demo@ngoal.test` *(mật khẩu được cung cấp trong biểu mẫu nộp bài hoặc qua biến `DEMO_PASSWORD` khi chạy `bun run db:seed`)*
- **Nền tảng Cloud thực tế:** Microsoft Azure (region `eastasia` — chọn do độ trễ thấp tới Việt Nam và khả dụng quota `Standard_B2als_v2` trên gói Azure for Students; IP tĩnh `23.100.91.186`, Resource Group `rg-ngoal-cloud`, VM `vm-ngoal`)
- **Tài liệu kèm theo:** [`docs/architecture.html`](docs/architecture.html) · [`docs/architecture.png`](docs/architecture.png) · [`docs/test-results.md`](docs/test-results.md)

| STT | Họ và tên | MSSV | Vai trò chính | Tỷ lệ đóng góp |
| --- | --- | --- | --- | :---: |
| 1 | Trần Thu Phương | `24110261` | GitHub / CI/CD, QA (T1–T7), Tài liệu & Báo cáo | 20% |
| 2 | Phùng Thị Ngọc Bích | `24110381` | Backend / API & Bảo mật (`apps/api`, `/health`, `.env`) | 20% |
| 3 | Lê Phương Thảo | `24110912` | Database (`PostgreSQL`, schema, backup/restore, index) | 20% |
| 4 | Đỗ Thị Phương Linh | `24110319` | Frontend & Demo (`apps/web`, dữ liệu mẫu, video demo) | 20% |
| 5 | Dương Thị Nga | `24110255` | Trưởng nhóm & Cloud / DevOps (Azure, NSG, Monitoring) | 20% |

> *(Lưu ý: Nhóm có thể điều chỉnh lại tỷ lệ đóng góp thực tế trước khi nộp bài.)*

## Sơ đồ kiến trúc

![Kiến trúc triển khai nGoal trên Microsoft Azure](docs/architecture.png)

---

## Tính năng chính

- **Quản lý công việc (Kanban & Bảng)** — Tạo, xem, sửa (tiêu đề, mô tả, thời hạn `due_date`, độ ưu tiên, trạng thái) và xóa công việc; lọc theo trạng thái chưa hoàn thành (`Todo` / `In Progress`) và đã hoàn thành (`Done`), nhãn, checklist và saved views.
- **Cycles (Sprint)** — Lập kế hoạch công việc theo chu kỳ thời gian và theo dõi tiến độ.
- **Note Boards** — Bảng ghi chú tự do (sticky notes) phục vụ lên ý tưởng cạnh dự án.
- **Dashboards** — Thống kê số lượng công việc, tiến độ, throughput, hoạt động gần đây và heatmap.
- **Tích hợp GitHub** — Kết nối GitHub OAuth, xem Pull Request / Branch / Commit, import hàng loạt GitHub Issues, tạo branch trực tiếp từ issue và gắn badge trạng thái PR & CI lên Kanban.
- **Tài khoản & phân quyền** — Đăng ký, đăng nhập (Better Auth), passkeys (WebAuthn), đa team, phân quyền theo vai trò và quản trị hệ thống.

---

## Công nghệ & dịch vụ cloud

| Lớp | Công nghệ / Dịch vụ |
| --- | --- |
| Frontend (`apps/web`) | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query |
| Backend (`apps/api`) | Bun, Elysia, Drizzle ORM, Better Auth |
| Cơ sở dữ liệu & lưu trữ | PostgreSQL 17, RustFS (object storage chuẩn S3, tùy chọn cho file đính kèm) |
| Đóng gói | Docker Compose, Dockerfile multi-stage Alpine |
| Cloud (thực tế) | Microsoft Azure VM (`Standard_B2als_v2`, 2 vCPU / 4 GB RAM, Ubuntu 24.04, region `eastasia`), NSG (chỉ mở `80`/`443` và `22` giới hạn IP), Caddy HTTPS (Let's Encrypt), Azure Monitor & Budget Alert |
| Hạ tầng (IaC) | Terraform (`infra/`) mô tả Resource Group, VNet, Subnet, NSG, Public IP và Linux VM |
| CI/CD | GitHub Actions ([`ci.yml`](.github/workflows/ci.yml), [`deploy.yml`](.github/workflows/deploy.yml)) |

---

## Cấu trúc repository

Dự án được tổ chức theo mô hình **monorepo** sử dụng **Bun workspaces** và **Turborepo**:

```text
nGoal/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml            # Mẫu báo lỗi GitHub Issue
│   │   └── feature_request.yml       # Mẫu đề xuất tính năng
│   ├── workflows/
│   │   ├── ci.yml                    # CI: kiểm tra TypeScript, build Next.js & Docker dry-run
│   │   └── deploy.yml                # CD: build/đẩy image GHCR & deploy qua SSH (tùy chọn)
│   └── PULL_REQUEST_TEMPLATE.md      # Mẫu Pull Request
├── apps/
│   ├── api/                          # Backend API (Bun + Elysia + Drizzle)
│   │   ├── Dockerfile                # Multi-stage Dockerfile cho API (kèm pg_dump 18 client)
│   │   ├── src/                      # Entrypoint (index.ts), routes (app.ts gồm GET /health), modules
│   │   ├── scripts/                  # Script nội bộ của API
│   │   ├── bunfig.toml               # Cấu hình Bun test/runtime
│   │   ├── package.json              # Dependencies của API
│   │   └── tsconfig.json
│   └── web/                          # Frontend Web (Next.js 16 App Router)
│       ├── Dockerfile                # Multi-stage standalone Dockerfile cho Web
│       ├── messages/                 # Tài nguyên đa ngôn ngữ (next-intl)
│       ├── public/                   # Tài nguyên tĩnh công khai
│       ├── src/                      # Pages (/login, /register, project views...), components, utils
│       ├── test/                     # Cấu hình & test frontend
│       ├── .env.example              # Biến môi trường mẫu cho Web
│       ├── next.config.ts            # Cấu hình Next.js (output: standalone, headers bảo mật)
│       ├── package.json              # Dependencies của Web
│       └── tsconfig.json
├── packages/                         # Các package nội bộ dùng chung
│   ├── agent-tools/                  # Công cụ tích hợp ngoài (GitHub, Notion, Gitea...)
│   ├── auth/                         # Xác thực Better Auth, OAuth, Passkeys (WebAuthn)
│   ├── crypto/                       # Mã hóa AES-256-GCM cho secret lưu trong DB
│   ├── db/                           # Schema Drizzle ORM, migration PostgreSQL, backup.ts
│   ├── editor/                       # Thành phần trình soạn thảo nội dung (Tiptap)
│   ├── eslint-config/                # Cấu hình ESLint dùng chung toàn monorepo
│   ├── mailer/                       # Gửi email thông báo (SMTP / Resend)
│   ├── net/                          # Tiện ích mạng & bảo vệ SSRF
│   └── storage/                      # Lưu trữ file đính kèm chuẩn S3 (RustFS/MinIO)
├── scripts/                          # Script hỗ trợ phát triển & vận hành
│   ├── seed-demo.ts                  # Tạo dữ liệu mẫu idempotent (tài khoản demo + 8 task CLD)
│   ├── setup.ts                      # Trình thiết lập tương tác (`bun run setup`)
│   ├── env-file.ts                   # Tiện ích đọc/ghi file .env
│   ├── web-push-keys.ts              # Sinh khóa Web Push (VAPID)
│   ├── agents-md.test.ts             # Kiểm thử cấu trúc hướng dẫn
│   └── env-file.test.ts              # Kiểm thử xử lý .env
├── deploy/
│   └── Caddyfile                     # Cấu hình reverse proxy Caddy (HTTPS tự động cho Web & API)
├── infra/                            # Infrastructure as Code bằng Terraform (Azure)
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── docs/                             # Tài liệu nộp môn học
│   ├── architecture.html             # Sơ đồ kiến trúc nGoal trên Microsoft Azure (SVG/HTML)
│   ├── architecture.png              # Ảnh sơ đồ kiến trúc để nhúng README / báo cáo
│   ├── evidence/                     # Ảnh chụp minh chứng kiểm thử & vận hành
│   └── test-results.md               # Kết quả kiểm thử T1–T7, Cloud DB & Load test
├── .dockerignore                     # Loại trừ file thừa/nhạy cảm khi build Docker image
├── .editorconfig                     # Quy chuẩn định dạng editor
├── .env.example                      # Mẫu biến môi trường ở thư mục gốc
├── .gitattributes                    # Quy chuẩn kết thúc dòng (LF/CRLF)
├── .gitignore                        # Chặn commit .env, node_modules, .next, *.dump...
├── .prettierignore                   # Loại trừ file khỏi Prettier
├── .prettierrc.json                  # Cấu hình Prettier
├── bun.lock                          # Lockfile của Bun workspaces
├── docker-compose.dev.yml            # Dựng PostgreSQL 17 & RustFS phục vụ chạy dev local
├── docker-compose.yml                # Stack đầy đủ (postgres, minio, migrate, api, web)
├── eslint.config.mjs                 # Cấu hình ESLint gốc
├── lefthook.yml                      # Pre-commit hook (chạy eslint & prettier)
├── package.json                      # Workspaces & scripts gốc (`dev`, `build`, `db:*`)
├── tsconfig.base.json                # Cấu hình TypeScript nền
├── tsconfig.json                     # Cấu hình TypeScript gốc
└── turbo.json                        # Pipeline tác vụ Turborepo
```

---

## Biến môi trường

Copy `.env.example` thành `.env` và thay thế toàn bộ giá trị bí mật.

> [!CAUTION]
> Tuyệt đối không commit file `.env`, mật khẩu, private key hoặc file sao lưu `*.dump` lên Git. Các mẫu trên đã được cấu hình trong `.gitignore`.

| Biến | Ý nghĩa |
| --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Cấu hình tài khoản, mật khẩu, tên DB và cổng PostgreSQL |
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL cho API và Drizzle migration |
| `API_URL`, `APP_URL` | URL công khai của API (`:3010`) và Web (`:3001`) |
| `BETTER_AUTH_SECRET` | Khóa bí mật ký session/auth (tạo bằng `openssl rand -base64 32`) |
| `APP_ENCRYPTION_KEY` | Khóa AES 32-byte mã hóa cấu hình OAuth/email (không xoay khóa sau khi đã lưu dữ liệu) |
| `API_PORT`, `WEB_PORT` | Cổng lắng nghe của API và Web |
| `S3_*` *(tùy chọn)* | Cấu hình RustFS/S3 cho file đính kèm (comment/bỏ trống để tắt upload) |
| `DEMO_EMAIL`, `DEMO_PASSWORD` *(tùy chọn)* | Thông tin tài khoản demo dùng bởi `bun run db:seed` |

---

## Chạy trên máy cá nhân

### Cách A — Docker Compose (khuyên dùng)

```bash
cp .env.example .env
# Sinh 2 secret ngẫu nhiên và điền vào BETTER_AUTH_SECRET, APP_ENCRYPTION_KEY
openssl rand -base64 32

docker compose up -d --build
```

Stack khởi động gồm `postgres`, `minio` (RustFS), `migrate`, `api` (`:3010`) và `web` (`:3001`). Mở `http://localhost:3001` — tài khoản đăng ký đầu tiên trở thành quản trị viên hệ thống.

### Cách B — Chạy trực tiếp bằng Bun (khi đã có PostgreSQL 17)

```bash
bun install
bun run db:migrate
bun run dev
```

> [!TIP]
> Trên Windows, nếu `bun install` báo lỗi `ENOENT` do giới hạn đường dẫn dài, hãy chạy lệnh sau trong PowerShell (Run as Administrator) rồi cài lại:
> `Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -Value 1`

---

## Build Docker image theo phiên bản (`v1.0`)

```bash
docker build -f apps/api/Dockerfile -t ngoal-api:v1.0 .
docker build -f apps/web/Dockerfile -t ngoal-web:v1.0 .
```

---

## Triển khai lên Microsoft Azure

1. **Tạo Resource Group (region `eastasia`) và VM Ubuntu 24.04:**
   ```bash
   az login
   az group create --name rg-ngoal-cloud --location eastasia
   az vm create \
     --resource-group rg-ngoal-cloud \
     --name vm-ngoal \
     --image Ubuntu2404 \
     --size Standard_B2als_v2 \
     --admin-username azureuser \
     --generate-ssh-keys
   ```
   *(Hoặc khởi tạo toàn bộ hạ tầng tự động bằng Terraform trong thư mục [`infra/`](infra/).)*
2. **Bảo mật mạng (NSG):** chỉ mở cổng `80`, `443` và `22` (giới hạn Source IP về IP nhóm). Không mở `5432`, `3001`, `3010` ra `0.0.0.0/0`. Trong [`docker-compose.yml`](docker-compose.yml), cổng của `api` và `web` mặc định bind về `127.0.0.1`.
3. **Chạy ứng dụng trên VM:** SSH vào VM, cài Docker & Caddy, clone repo, cấu hình `.env` với domain và secret mới, sau đó chạy `docker compose up -d --build`.
4. **Cấu hình HTTPS (Caddy):** sao chép [`deploy/Caddyfile`](deploy/Caddyfile) vào `/etc/caddy/Caddyfile`, thay domain của bạn rồi chạy `sudo systemctl reload caddy` để Caddy tự cấp chứng chỉ Let's Encrypt cho Web (`127.0.0.1:3001`) và API (`127.0.0.1:3010`).
5. **Giám sát & chi phí:** bật MFA trên tài khoản Azure, theo dõi CPU/RAM qua **Azure Monitor** và tạo **Budget Alert** trong Cost Management.

### Tích hợp GitHub OAuth (tùy chọn)

1. Tạo GitHub OAuth App với callback URL `<API_URL>/git/oauth/github/callback`.
2. Mở **Team Settings → Git**, nhập **Client ID** và **Client Secret**, lưu và kết nối repository.

---

## Kiểm thử, dữ liệu mẫu & xem log

- **Kiểm tra trạng thái API & Database:**
  ```bash
  curl -i <API_URL>/health
  ```
  Trả về HTTP `200` (`{"status":"ok","service":"ngoal-api","database":"ok",...}`) khi PostgreSQL sẵn sàng, hoặc HTTP `503` khi mất kết nối DB.
- **Tạo dữ liệu mẫu cho giảng viên (idempotent):**
  ```bash
  bun run db:seed
  ```
  Tạo tài khoản `demo@ngoal.test` (mật khẩu đọc từ `DEMO_PASSWORD`), dự án **`CLD` (Cloud Computing Tasks)** và 8 task mẫu gồm cả trạng thái chưa hoàn thành và đã hoàn thành.
- **Xem log container:**
  ```bash
  docker compose logs -f api web
  ```
- **Kiểm thử tải (Load test nhẹ):**
  ```bash
  bun run scripts/load-test.ts
  ```
- **Sao lưu & khôi phục PostgreSQL:**
  ```bash
  docker compose exec -T postgres pg_dump -U ngoal -d ngoal -Fc > ngoal_backup.dump
  docker compose exec -T postgres createdb -U ngoal ngoal_restore
  docker compose exec -T postgres pg_restore -U ngoal -d ngoal_restore --exit-on-error < ngoal_backup.dump
  ```

---

## Xóa tài nguyên Azure sau khi chấm

> [!IMPORTANT]
> Sau khi chấm xong và sao lưu đầy đủ ảnh minh chứng, hãy xóa toàn bộ tài nguyên để tránh phát sinh chi phí.

```bash
az group delete --name rg-ngoal-cloud --yes --no-wait
```

Kiểm tra lại trên Azure Portal để xác nhận không còn VM, database, IP tĩnh, disk hay snapshot tồn tại.

---

## CI/CD tự động (GitHub Actions)

- **[`ci.yml`](.github/workflows/ci.yml):** kiểm tra TypeScript (`apps/api`, `apps/web`), build Next.js production và kiểm tra build Docker trên mỗi push/PR vào `main`.
- **[`deploy.yml`](.github/workflows/deploy.yml):** build và đẩy image `ngoal-api`, `ngoal-web` lên GHCR (`ghcr.io/<owner>/ngoal-api`, `ghcr.io/<owner>/ngoal-web`) khi push `main` hoặc tag `v*`, và tự động deploy qua SSH khi đã khai báo các secrets sau:

| Secret | Mô tả |
| --- | --- |
| `DEPLOY_HOST` | IP hoặc hostname của máy chủ |
| `DEPLOY_USER` | Tên user SSH |
| `DEPLOY_SSH_KEY` | Private SSH key được phép truy cập server |
| `DEPLOY_PATH` | Đường dẫn tuyệt đối chứa `docker-compose.yml` và `.env` trên server |
| `DEPLOY_PORT` | *(Tùy chọn)* Cổng SSH, mặc định `22` |

---

> [!NOTE]
> **Nguồn tham khảo:** Repository này (`DuongNga13/nGoal`) được fork và điều chỉnh phục vụ bài tập lớn môn Điện toán đám mây từ [**quanq026/ngoal**](https://github.com/quanq026/ngoal), vốn được phát triển dựa trên mã nguồn mở **It's a Plan** của [**croffasia**](https://github.com/croffasia/itsaplan) (giấy phép `AGPL-3.0-only`).
