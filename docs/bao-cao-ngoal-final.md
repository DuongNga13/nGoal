# BÁO CÁO ĐỒ ÁN MÔN ĐIỆN TOÁN ĐÁM MÂY (CLOUD COMPUTING)

## Triển khai ứng dụng quản lý công việc **nGoal** trên nền tảng **Microsoft Azure**

- **Trường:** Đại học Việt Nhật — ĐHQGHN (VJU)
- **Học phần:** Điện toán đám mây (Cloud Computing)
- **Repository:** `https://github.com/DuongNga13/nGoal` (Tag: `v1.1`)
- **Live Web (HTTPS):** `https://23-100-91-186.sslip.io`
- **Live API (HTTPS):** `https://api.23-100-91-186.sslip.io`
- **Healthcheck:** `https://api.23-100-91-186.sslip.io/health`
- **Tài khoản demo:** `demo@ngoal.test` *(mật khẩu gửi kèm biểu mẫu nộp bài)*

---

## Lời cảm ơn & Tóm tắt

Nhóm xin gửi lời cảm ơn chân thành đến giảng viên phụ trách học phần Điện toán đám mây đã hướng dẫn chi tiết về quy trình đóng gói Docker, triển khai hạ tầng đám mây, quản trị cơ sở dữ liệu PostgreSQL, bảo mật và quản lý chi phí.

**Tóm tắt:** Báo cáo trình bày quá trình đóng gói, triển khai, bảo mật, giám sát và kiểm chứng ứng dụng quản lý công việc **nGoal** trên **Microsoft Azure** (region `eastasia`, VM `vm-ngoal` `Standard_B2als_v2`, Ubuntu 24.04). Hệ thống gồm **Next.js 16** (Web), **Bun + Elysia** (API có `/health`), **PostgreSQL 17** (lưu trữ bền vững trên named volume), **RustFS/MinIO** (object storage S3 nội bộ), **Caddy** (HTTPS tự động Let's Encrypt), **GitHub Actions CI/CD** và **Terraform IaC**. Toàn bộ kiểm thử chức năng **T1–T6**, tính bền vững dữ liệu, thực nghiệm Cloud Database (`pg_dump`/`pg_restore` khớp 100% dữ liệu) và kiểm thử tải (**296.88 req/s**, **0% lỗi** trên `/health`) đều được đo trực tiếp trên hệ thống live.

---

## 1. Bài toán, Chức năng & Phân công nhóm

### 1.1. Mục tiêu và phạm vi
Đề tài yêu cầu triển khai một ứng dụng web quản lý công việc cá nhân lên nền tảng cloud công khai, đóng gói bằng Docker, kết nối cơ sở dữ liệu bền vững, quản lý bí mật qua biến môi trường, có giám sát log/metric, kiểm soát chi phí và tài liệu đủ để tái triển khai. Nhóm lựa chọn mã nguồn mở **nGoal** (fork từ `quanq026/ngoal`, gốc `croffasia/itsaplan`, giấy phép `AGPL-3.0-only`) và tùy biến/triển khai lên Microsoft Azure.

### 1.2. Đối chiếu 7 chức năng tối thiểu

| STT | Yêu cầu đề bài | Đáp ứng trên nGoal | Trạng thái |
| --- | --- | --- | :---: |
| 1 | Tạo tài khoản và đăng nhập | Better Auth (`/register`, `/login`), hash mật khẩu, hỗ trợ Passkeys | Đạt |
| 2 | Thêm công việc mới | Tạo Issue/Task qua Kanban Board, Table View hoặc API | Đạt |
| 3 | Xem danh sách công việc | Hiển thị theo Kanban, Table View, Saved Views & Dashboard | Đạt |
| 4 | Cập nhật tên, mô tả, thời hạn, trạng thái | Sửa trực tiếp trên chi tiết task (`title`, `description`, `due_date`, `priority`, `column`) | Đạt |
| 5 | Xóa công việc | Hỗ trợ xóa task kèm xác nhận, đồng bộ ngay xuống PostgreSQL | Đạt |
| 6 | Lọc theo trạng thái Chưa hoàn thành / Đã hoàn thành | Lọc theo cột/trạng thái (`Todo`, `In Progress`, `Done`), nhãn, độ ưu tiên | Đạt |
| 7 | Lưu dữ liệu trong cơ sở dữ liệu | PostgreSQL 17 với Drizzle ORM, dữ liệu bền vững trên volume `postgres-data` | Đạt |

*Bổ sung bắt buộc:* Endpoint `GET /health` kiểm tra trực tiếp `SELECT 1` trên PostgreSQL (HTTP `200`/`503`) và script `scripts/seed-demo.ts` tạo dữ liệu mẫu idempotent cho giảng viên.

### 1.3. Phân công vai trò & tỷ lệ đóng góp

| STT | Họ và tên | MSSV | Vai trò chính | Tỷ lệ đóng góp |
| --- | --- | --- | --- | :---: |
| 1 | Trần Thu Phương | `24110261` | GitHub / CI/CD, QA (T1–T7), Tài liệu & Báo cáo | 20% |
| 2 | Phùng Thị Ngọc Bích | `24110381` | Backend / API & Bảo mật (`apps/api`, `/health`, `.env`) | 20% |
| 3 | Lê Phương Thảo | `24110912` | Database (`PostgreSQL`, schema, backup/restore, index) | 20% |
| 4 | Đỗ Thị Phương Linh | `24110319` | Frontend & Demo (`apps/web`, dữ liệu mẫu, video demo) | 20% |
| 5 | Dương Thị Nga | `24110255` | Trưởng nhóm & Cloud / DevOps (Azure, NSG, Monitoring) | 20% |

---

## 2. Kiến trúc Hệ thống, Cloud & Luồng dữ liệu

![Sơ đồ kiến trúc triển khai nGoal trên Microsoft Azure](architecture.png)

### 2.1. Thành phần chính & dịch vụ Azure đã chọn

| Thành phần | Công nghệ / Dịch vụ | Lý do lựa chọn |
| --- | --- | --- |
| Region | Azure `eastasia` | Độ trễ thấp tới Việt Nam và khả dụng quota `Standard_B2als_v2` trên gói Azure for Students |
| Compute | Azure VM `vm-ngoal` (`Standard_B2als_v2`, 2 vCPU / 4 GB RAM, Ubuntu 24.04) | Đủ chạy full stack Docker Compose ổn định với chi phí thấp |
| Reverse Proxy & TLS | Caddy (`deploy/Caddyfile`) + `sslip.io` | Tự động cấp và gia hạn chứng chỉ HTTPS Let's Encrypt, cấu hình gọn nhẹ |
| Network Security | Azure NSG | Chỉ mở inbound `80`, `443` và `22` (giới hạn IP); các dịch vụ nội bộ không lộ ra Internet |
| Database | PostgreSQL 17 (`postgres-data` named volume) | Ổn định, hỗ trợ ACID, `pg_dump`/`pg_restore`, tiết kiệm chi phí so với PaaS |
| Object Storage | RustFS (tương thích MinIO S3) | Chạy nội bộ `:9000`, chỉ truy cập qua API container |
| Observability & Cost | Azure Monitor, Docker logs, Budget Alert | Theo dõi CPU/RAM/Network, log container và cảnh báo ngân sách |
| CI/CD & IaC | GitHub Actions (`ci.yml`, `deploy.yml`) & Terraform (`infra/`) | Tự động kiểm tra code, build image, đẩy GHCR và mô tả hạ tầng dưới dạng mã |

---

## 3. Đóng gói Docker, Triển khai, Bảo mật & Giám sát

### 3.1. Docker hóa
- **`apps/api/Dockerfile`:** Multi-stage Alpine 3.23 với Bun runtime và `postgresql18-client` để hỗ trợ sao lưu trước migration.
- **`apps/web/Dockerfile`:** Multi-stage Next.js `standalone` trên `node:24-alpine`, loại bỏ `npm`/`corepack` thừa để giảm dung lượng và bề mặt tấn công.
- **`docker-compose.yml`:** Quản lý 5 service (`postgres`, `minio`, `migrate`, `api`, `web`), cấu hình `healthcheck`, `mem_limit`, log rotation (`10m × 3 files`) và bind port Web/API về **`127.0.0.1`** chỉ cho Caddy gọi nội bộ.

### 3.2. Quản lý cấu hình, secret & bảo mật
- Toàn bộ bí mật (`POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY`) chỉ lưu trong `.env` trên máy chủ, **không commit lên Git** (đã kiểm tra sạch toàn bộ lịch sử Git).
- Có file mẫu `.env.example`, `.gitignore` chặn `.env`, `*.dump`, `*.pem`, `terraform.tfvars`, `*.tfstate*`.
- Cổng `5432` (PostgreSQL) chỉ bind `127.0.0.1:5432` để truy cập qua SSH tunnel khi quản trị bằng IntelliJ.
- Tài khoản Azure được khuyến nghị bật **MFA** *(chèn ảnh minh chứng tại đây)*.
- **Lưu ý phân quyền DB:** Image `postgres:17-alpine` mặc định tạo `POSTGRES_USER=ngoal` có quyền superuser; ở môi trường production nên tách riêng role ứng dụng ít quyền (`app_user`).

### 3.3. Giám sát (Observability)
- Trạng thái 4 container trên Azure VM: `ngoal-api-1`, `ngoal-web-1`, `ngoal-minio-1`, `ngoal-postgres-1` đều `Up (healthy)`.
- Mức sử dụng tài nguyên thực tế trên `Standard_B2als_v2`: RAM `1.1 Gi / 3.8 Gi`, Swap `15 Mi / 2.0 Gi`, Disk `14G / 29G (48%)`.
- *Chèn ảnh:* Azure Monitor Metrics (CPU/RAM/Network), `docker compose logs --tail=30 api`, và GitHub Actions (`evidence/github-actions.png`).

![Tab GitHub Actions của repository DuongNga13/nGoal](evidence/github-actions.png)

---

## 4. Kết quả Kiểm thử, Cloud Database & Load Testing

### 4.1. Kiểm thử sau triển khai (T1–T7)

| Mã | Tình huống | Kết quả thực tế | Trạng thái |
| --- | --- | --- | :---: |
| T1 | Mở URL công khai | `GET https://23-100-91-186.sslip.io/login` → `HTTP 200 OK` (HTTPS Let's Encrypt) | Đạt |
| T2 | Đăng ký & đăng nhập | `demo@ngoal.test` đăng nhập thành công, vào màn hình quản lý dự án | Đạt |
| T3 | Thêm, sửa, xóa công việc | 3 project (`CLD`, `DB`, `APP`), 25 task, 14 nhãn, 6 bình luận lưu đúng trong PostgreSQL | Đạt |
| T4 | Khởi động lại container | Recreate `ngoal-postgres-1`, dữ liệu trên volume `postgres-data` nguyên vẹn; `/health` `200` | Đạt |
| T5 | Gọi `/health` | `GET https://api.23-100-91-186.sslip.io/health` → `HTTP 200`, `{"status":"ok","database":"ok"}` | Đạt |
| T6 | Gửi dữ liệu không hợp lệ | `POST /api/auth/sign-in/email` sai email → `HTTP 400`, container vẫn `healthy` | Đạt |
| T7 | Xem log ứng dụng | Xác nhận log & healthcheck; **cần chèn ảnh `docker compose logs --tail=30 api` từ VM** | Cần bổ sung ảnh |

![Giao diện đăng nhập nGoal live qua HTTPS](evidence/web-login.png)

![Phản hồi endpoint /health live trên Azure](evidence/api-health.png)

### 4.2. Thực nghiệm Cloud Database (PostgreSQL 17.12)
- **Kết nối an toàn:** SSH Tunnel qua `azureuser@23.100.91.186:22` (Ping `220 ms`).
- **Ràng buộc `NOT NULL`:** `INSERT INTO project (key, name, team_id) VALUES ('TEST', NULL, 1)` bị từ chối với lỗi `violates not-null constraint`.
- **Transaction `ROLLBACK`:** `UPDATE issue SET priority = 'low'` → `ROLLBACK` khôi phục đúng giá trị ban đầu `'high'`.
- **`EXPLAIN` truy vấn quá hạn:** `Seq Scan on issue (cost=0.00..13.75 rows=83 width=40)`, phù hợp vì bảng nhỏ (25 dòng).
- **Backup & Restore (`pg_dump`/`pg_restore`):** File dump `-Fc` **`418 KB`**, tổng thời gian dump + restore **`3.96 giây`**, đối chiếu `ngoal` vs `ngoal_restore` khớp **100%** (`user=2`, `project=4`, `issue=25`, `label=14`).

### 4.3. Kiểm thử tải (Load Testing — Điểm cộng)

Thực hiện ngày **2026-12-24** bằng [`scripts/load-test.ts`](../scripts/load-test.ts) qua HTTPS:

| Endpoint | Cấu hình | Tổng req | Lỗi | Throughput | Avg | p50 | p95 | p99 |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /health` | 20 VUs, 15.06s | `4,470` | `0.00%` | **`296.88 req/s`** | `67.3 ms` | `64.2 ms` | `76.7 ms` | `132.0 ms` |
| `GET /login` | 10 VUs, 10.49s | `125` | `0.00%` | **`11.91 req/s`** | `820.9 ms` | `810.2 ms` | `1223.2 ms` | `1528.7 ms` |

**Nhận xét:** API JSON (`Bun + Elysia + SELECT 1`) xử lý gần `300 req/s` ở `p95 = 76.7 ms` không lỗi. Next.js SSR (`/login`) tốn CPU hơn nên đạt `~12 req/s` trên VM 2 vCPU — có thể tối ưu bằng cache/CDN khi lượng người dùng tăng.

---

## 5. Dự toán Chi phí 1 tháng & Dọn tài nguyên

*Giả định:* Vận hành liên tục 24/7 (`730 giờ/tháng`) tại region **`eastasia`** theo bảng giá công khai Azure (tham khảo; thực tế nhóm dùng credit miễn phí **Azure for Students**).

| Tài nguyên | Cấu hình | Chi phí ước tính / tháng (USD) |
| --- | --- | :---: |
| Azure Virtual Machine (`vm-ngoal`) | `Standard_B2als_v2` (2 vCPU, 4 GB RAM, Linux) | ~$27 – $31 |
| Managed OS Disk | 30 GB `StandardSSD_LRS` | ~$2.40 |
| Static Public IP | Standard SKU | ~$3.65 |
| Outbound Bandwidth | ~20–50 GB/tháng (5–100 GB đầu thấp/miễn phí) | ~$0 – $3 |
| **Tổng cộng dự kiến** | | **~$33 – $40 / tháng** |

*(Ghi chú: Đã/sẽ thiết lập **Budget Alert** trên Azure Cost Management ở ngưỡng 50% và 80% để tránh vượt credit.)*

**Dọn tài nguyên sau khi chấm:**
```bash
az group delete --name rg-ngoal-cloud --yes --no-wait
```

---

## 6. Khó khăn, Cách xử lý & Bài học kinh nghiệm

1. **Đường dẫn dài trên Windows khi chạy `bun install`:** Đã xử lý bằng cách bật `LongPathsEnabled = 1` trong Registry.
2. **Bảo mật cổng nội bộ khi dùng reverse proxy:** Chuyển binding `api` và `web` sang `127.0.0.1` trong `docker-compose.yml` và chỉ public qua Caddy (`80`/`443`).
3. **Đồng bộ phiên bản `pg_dump` và PostgreSQL:** Đóng gói `postgresql18-client` trong image API để dump tương thích cả PostgreSQL 17 và 18.
4. **Cân đối chi phí vs. độ tin cậy:** Chọn VM `Standard_B2als_v2` + Docker Compose giúp gom đủ Web/API/DB/S3 trên 1 máy chủ với chi phí ~$35/tháng, vẫn đảm bảo persistence qua named volume và backup định kỳ.

---

## 7. Phụ lục — Danh sách ảnh minh chứng cần chèn thêm trước khi xuất PDF
- [ ] Ảnh **Azure Monitor Metrics** (`vm-ngoal` → CPU / Memory / Network)
- [ ] Ảnh **Budget Alert** (Cost Management + Billing → Budgets)
- [ ] Ảnh **NSG Inbound security rules** (`80`, `443`, `22`)
- [ ] Ảnh bật **MFA** trên tài khoản Azure
- [ ] Ảnh `docker compose logs --tail=30 api` (hoàn tất T7)
- [ ] Ảnh **Kanban/Dashboard** sau khi đăng nhập + **ER Diagram** từ IntelliJ
