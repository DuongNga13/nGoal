<p align="center">
  <img src="apps/web/src/app/icon.svg" alt="Logo nGoal" width="64" height="64" />
</p>

<h1 align="center">nGoal</h1>

<p align="center">
  Nền tảng quản lý dự án Agile &amp; công việc cá nhân tự lưu trữ (self-hosted), tích hợp sâu với GitHub.<br />
  <em>Phiên bản triển khai môn Điện toán đám mây (Cloud Computing) trên Microsoft Azure.</em>
</p>

---

## 1. Mô tả dự án & thành viên nhóm

- **Repository nhóm:** `https://github.com/DuongNga13/nGoal`
- **Nền tảng Cloud mục tiêu:** Microsoft Azure (region `southeastasia` — Singapore)
- **Sơ đồ kiến trúc:** [`docs/architecture.html`](docs/architecture.html)
- **Kết quả kiểm thử:** [`docs/test-results.md`](docs/test-results.md)

### Thành viên nhóm & phân công vai trò

| STT | Họ và tên | MSSV | Vai trò chính |
| --- | --- | --- | --- |
| 1 | Trần Thu Phương | `24110261` | GitHub / CI/CD, QA (T1–T7), Tài liệu & Báo cáo |
| 2 | Phùng Thị Ngọc Bích | `24110381` | Backend / API & Bảo mật (`apps/api`, `/health`, `.env`) |
| 3 | Lê Phương Thảo | `24110912` | Database (`PostgreSQL`, schema, backup/restore, index) |
| 4 | Đỗ Thị Phương Linh | `24110319` | Frontend & Demo (`apps/web`, dữ liệu mẫu, video demo) |
| 5 | Dương Thị Nga | `24110255` | Trưởng nhóm & Cloud / DevOps (Azure, NSG, Monitoring) |

---

## 2. Tính năng chính

- **Quản lý công việc (Kanban & Bảng)** — Tạo, xem, sửa (tiêu đề, mô tả, thời hạn `due_date`, độ ưu tiên, trạng thái) và xóa công việc; hỗ trợ lọc theo trạng thái chưa hoàn thành (`Todo` / `In Progress`) và đã hoàn thành (`Done`), nhãn, checklist và saved views.
- **Cycles (Sprint)** — Lập kế hoạch công việc theo chu kỳ thời gian và theo dõi tiến độ.
- **Note Boards** — Bảng ghi chú tự do (sticky notes) hỗ trợ lên ý tưởng cạnh dự án.
- **Dashboards** — Thống kê số lượng công việc, tiến độ, throughput, lịch sử hoạt động và heatmap.
- **Tích hợp GitHub** — Kết nối GitHub OAuth, xem Pull Request / Branch / Commit, import hàng loạt GitHub Issues, tạo branch trực tiếp từ issue và hiển thị badge trạng thái PR & CI trên Kanban.
- **Tài khoản & phân quyền** — Đăng ký, đăng nhập (Better Auth), passkeys (WebAuthn), đa team, phân quyền theo vai trò và quản trị hệ thống.

---

## 3. Công nghệ & dịch vụ cloud

- **Web (`apps/web`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query
- **API (`apps/api`):** Bun, Elysia, Drizzle ORM, Better Auth
- **Cơ sở dữ liệu & lưu trữ:** PostgreSQL 17, RustFS (object storage chuẩn S3, tùy chọn cho file đính kèm)
- **Đóng gói & hạ tầng:** Docker Compose, Dockerfile multi-stage Alpine
- **Cloud (mục tiêu):** Microsoft Azure VM (`Standard_B2s`, Ubuntu 24.04), Network Security Group (chỉ mở `80`/`443` và `22` giới hạn IP), Caddy HTTPS (Let's Encrypt), Azure Monitor & Cost Management Budget Alert
- **CI/CD:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml), [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml))

---

## 4. Biến môi trường cần cấu hình

Copy file mẫu `.env.example` thành `.env` và thay toàn bộ giá trị bí mật (tuyệt đối không commit file `.env` lên Git):

| Biến | Ý nghĩa |
| --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Cấu hình tài khoản, mật khẩu, tên DB và cổng PostgreSQL |
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL dùng cho API và Drizzle migration |
| `API_URL`, `APP_URL` | URL công khai của API (`:3010`) và Web (`:3001`) |
| `BETTER_AUTH_SECRET` | Khóa bí mật ký session/auth (tạo bằng `openssl rand -base64 32`) |
| `APP_ENCRYPTION_KEY` | Khóa AES 32-byte mã hóa cấu hình OAuth/email (không xoay khóa sau khi đã lưu) |
| `API_PORT`, `WEB_PORT` | Cổng lắng nghe của API và Web |
| `S3_*` *(tùy chọn)* | Cấu hình RustFS/S3 cho file đính kèm (comment/bỏ trống để tắt upload) |
| `DEMO_EMAIL`, `DEMO_PASSWORD` *(tùy chọn)* | Tài khoản demo khi chạy `bun run db:seed` |

---

## 5. Cách chạy trên máy cá nhân (Local)

### Cách A — Dùng Docker Compose (khuyên dùng)

1. **Tạo file `.env` và sinh secret:**

   ```bash
   cp .env.example .env
   openssl rand -base64 32   # dùng cho BETTER_AUTH_SECRET và APP_ENCRYPTION_KEY
   ```

2. **Build và khởi chạy toàn bộ stack:**

   ```bash
   docker compose up -d --build
   ```

   Docker sẽ khởi động `postgres`, `minio` (RustFS), `migrate`, `api` (`:3010`) và `web` (`:3001`).

3. **Truy cập ứng dụng:** mở `http://localhost:3001` (tài khoản đăng ký đầu tiên sẽ trở thành quản trị viên hệ thống).

### Cách B — Chạy dev cục bộ (không cần Docker nếu đã có PostgreSQL 17)

```bash
# Cài dependencies (nếu dùng Windows, bật LongPathsEnabled = 1 trước khi cài)
bun install

# Áp dụng migration database
bun run db:migrate

# Khởi chạy API và Web
bun run dev
```

*(Hoặc nếu dùng Docker cho riêng PostgreSQL/RustFS: chạy `docker compose -f docker-compose.dev.yml up -d` trước khi chạy `bun run dev`.)*

---

## 6. Cách build Docker image theo phiên bản (`v1.0`)

```bash
docker build -f apps/api/Dockerfile -t ngoal-api:v1.0 .
docker build -f apps/web/Dockerfile -t ngoal-web:v1.0 .
```

---

## 7. Triển khai lên Microsoft Azure

1. Tạo Resource Group tại `southeastasia` (Singapore) và VM Ubuntu 24.04 (`Standard_B2s`):
   ```bash
   az login
   az group create --name rg-ngoal-cloud --location southeastasia
   az vm create --resource-group rg-ngoal-cloud --name vm-ngoal --image Ubuntu2404 --size Standard_B2s --admin-username azureuser --generate-ssh-keys
   ```
2. **Bảo mật mạng (NSG):** chỉ mở cổng `80`, `443` và `22` (giới hạn Source IP về IP nhóm). Không mở `5432`, `3001`, `3010` ra `0.0.0.0/0`.
3. SSH vào VM, cài Docker & Caddy, clone repo, tạo `.env` với URL thật và secret mới, rồi chạy `docker compose up -d --build`.
4. Cấu hình Caddy làm reverse proxy HTTPS cho cổng `3001` (Web) và `3010` (API).
5. Bật MFA tài khoản Azure, theo dõi CPU/RAM trên **Azure Monitor** và tạo **Budget Alert** trong Cost Management.

### Tích hợp GitHub OAuth (tùy chọn)

1. Tạo GitHub OAuth App với callback URL `<API_URL>/git/oauth/github/callback`.
2. Vào **Team Settings → Git**, nhập **Client ID** và **Client Secret**, lưu lại rồi kết nối repository.

---

## 8. Kiểm thử, dữ liệu mẫu & xem log

- **Kiểm tra trạng thái API & Database:**
  ```bash
  curl -i <API_URL>/health
  ```
  Trả về HTTP `200` (`{"status":"ok","service":"ngoal-api","database":"ok",...}`) khi PostgreSQL hoạt động bình thường, hoặc HTTP `503` khi mất kết nối DB.
- **Tạo dữ liệu mẫu cho giảng viên (idempotent):**
  ```bash
  bun run db:seed
  ```
  Tạo tài khoản `demo@ngoal.test` (mật khẩu cấu hình qua `DEMO_PASSWORD`), dự án **`CLD` (Cloud Computing Tasks)** và 8 công việc mẫu (gồm cả trạng thái chưa hoàn thành và đã hoàn thành).
- **Xem log ứng dụng:**
  ```bash
  docker compose logs -f api web
  ```
- **Sao lưu & khôi phục PostgreSQL:**
  ```bash
  docker compose exec -T postgres pg_dump -U ngoal -d ngoal -Fc > ngoal_backup.dump
  docker compose exec -T postgres createdb -U ngoal ngoal_restore
  docker compose exec -T postgres pg_restore -U ngoal -d ngoal_restore --exit-on-error < ngoal_backup.dump
  ```
  *(File `*.dump` đã được đưa vào `.gitignore` để tránh lộ dữ liệu sao lưu.)*

---

## 9. Cách xóa tài nguyên Azure sau khi chấm

Sau khi hoàn tất chấm điểm và lưu trữ toàn bộ minh chứng:

```bash
az group delete --name rg-ngoal-cloud --yes --no-wait
```

Kiểm tra lại trên Azure Portal để đảm bảo không còn VM, database, IP tĩnh, disk hay snapshot phát sinh chi phí.

---

## CI/CD & tự động triển khai

Repository có sẵn 2 workflow GitHub Actions trong [`.github/workflows/`](.github/workflows/):

- **`ci.yml`** — Kiểm tra TypeScript (`apps/api`, `apps/web`), build Next.js production và kiểm tra build Docker trên mỗi push/PR vào `main`.
- **`deploy.yml`** — Build và đẩy image `ngoal-api`, `ngoal-web` lên GitHub Container Registry (`ghcr.io/<owner>/ngoal-api`, `ghcr.io/<owner>/ngoal-web`) khi push lên `main` hoặc gắn tag `v*`, đồng thời hỗ trợ tự động deploy qua SSH.

Để bật tự động deploy qua SSH, cấu hình các **GitHub Repository Secrets**:

| Secret | Mô tả |
| --- | --- |
| `DEPLOY_HOST` | IP hoặc hostname của máy chủ |
| `DEPLOY_USER` | Tên user SSH |
| `DEPLOY_SSH_KEY` | Private SSH key được phép truy cập server |
| `DEPLOY_PATH` | Đường dẫn tuyệt đối chứa `docker-compose.yml` và `.env` trên server |
| `DEPLOY_PORT` | *(Tùy chọn)* Cổng SSH, mặc định `22` |

---

## Giấy phép

Phân phối theo giấy phép **GNU Affero General Public License v3.0** (`AGPL-3.0-only`). Xem chi tiết tại [LICENSE](LICENSE).

---

## Ghi nhận nguồn tham khảo

Repository này (`DuongNga13/nGoal`) được fork và điều chỉnh phục vụ bài tập lớn môn Điện toán đám mây từ [**quanq026/ngoal**](https://github.com/quanq026/ngoal), vốn được phát triển dựa trên mã nguồn mở **It's a Plan** của [**croffasia**](https://github.com/croffasia/itsaplan) (giấy phép `AGPL-3.0-only`).
