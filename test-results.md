# Kết quả kiểm thử (Test Results) — nGoal trên Microsoft Azure

> Cập nhật ngày **2026-12-23** với bằng chứng thực tế thu thập trực tiếp từ hệ thống đang chạy trên **Azure VM `vm-ngoal` (`rg-ngoal-cloud`, region `eastasia`, IP `23.100.91.186`, size `Standard_B2als_v2`)**.

## 1. Kiểm thử sau triển khai Azure (T1–T7)

| Mã | Tình huống | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|
| T1 | Mở URL công khai | Trang web hiển thị bình thường | `GET https://23-100-91-186.sslip.io/login` → **`HTTP 200 OK`** (HTTPS Let's Encrypt qua Caddy) | ✅ Đạt |
| T2 | Đăng ký và đăng nhập | Truy cập được chức năng cá nhân | Tài khoản `demo@ngoal.test` đăng ký/đăng nhập thành công, tự động có quyền Admin | ✅ Đạt |
| T3 | Thêm, sửa, xóa công việc | Dữ liệu thay đổi đúng trong DB | Đã tạo 3 project (`CLD`, `DB`, `APP`), **25 công việc**, **14 nhãn**, **6 bình luận** trong PostgreSQL 17 | ✅ Đạt |
| T4 | Khởi động lại / thay container | Dữ liệu vẫn còn | Đã recreate container `ngoal-postgres-1` (gắn `127.0.0.1:5432:5432`), dữ liệu trên named volume `postgres-data` nguyên vẹn; `/health` trả `HTTP 200` | ✅ Đạt |
| T5 | Gọi `GET /health` | Trả HTTP `200`, `database: "ok"` | `GET https://api.23-100-91-186.sslip.io/health` → **`HTTP 200 OK`**, `{"status":"ok","service":"ngoal-api","database":"ok",...}` | ✅ Đạt |
| T6 | Gửi dữ liệu không hợp lệ | Báo lỗi phù hợp, app không dừng | `POST /api/auth/sign-in/email` (`{"email":"not-an-email","password":""}`) → **`HTTP 400`**, `{"message":"Invalid email","code":"INVALID_EMAIL"}`; container vẫn `healthy` | ✅ Đạt |
| T7 | Xem log ứng dụng | Tìm được request hoặc lỗi thử nghiệm | `docker compose logs --tail=30 api` ghi nhận rõ `API running at http://localhost:3000` và các bản ghi lỗi thử nghiệm `Better Auth` (`User not found`, `Invalid password`) — xem [`docs/evidence/api-logs-t7.png`](evidence/api-logs-t7.png) | ✅ Đạt |

## 2. Trạng thái container & tài nguyên VM thực tế

- **4 containers (`docker compose ps`):**
  - `ngoal-api-1` — `Up (healthy)` (`3010->3000/tcp`)
  - `ngoal-web-1` — `Up (healthy)` (`3001->3001/tcp`)
  - `ngoal-minio-1` — `Up (healthy)` (`9000-9001/tcp`, nội bộ)
  - `ngoal-postgres-1` — `Up (healthy)` (`127.0.0.1:5432->5432/tcp`, chỉ loopback cho SSH tunnel)
- **Tài nguyên VM (`Standard_B2als_v2`):**
  - CPU: `2` vCPU — Azure Monitor `Percentage CPU (Avg)`: **`2.69%`** (đỉnh ~45% lúc build/deploy ~18:00, ổn định ~2–4% khi chạy nền)
  - RAM: `1.1 Gi / 3.8 Gi` đã dùng (`2.7 Gi` trống) — Azure Monitor `Available Memory Bytes (Avg)`: **`2.6 GiB` trống**
  - Network (Sum): `Network In Total` = **`1.1 GiB`**, `Network Out Total` = **`136.1 MiB`**
  - Swap: `15 Mi / 2.0 Gi` đã dùng
  - Disk: `14G / 29G` (`48%`)

## 3. Thực nghiệm Cloud Database (Mục 12.4 & 14.3)

| Hạng mục | Kết quả thực tế trên Azure PostgreSQL `17.12` | Trạng thái |
|---|---|---|
| Kiểm tra kết nối GUI | IntelliJ IDEA Ultimate kết nối qua SSH Tunnel (`azureuser@23.100.91.186:22`), Ping `220 ms` | ✅ Đạt |
| Kiểm tra role hiện tại | `current_user = ngoal`, `rolsuper = t`, `rolcreatedb = t` *(do image `postgres:17-alpine` tạo `POSTGRES_USER` là superuser; khuyến nghị tách role `app_user` ít quyền khi lên production)* | ⚠️ Đã ghi nhận |
| `pg_stat_activity` | `ngoal`: `1 active`, `16 idle` (+ `5` background processes) | ✅ Đạt |
| Ràng buộc `NOT NULL` | `INSERT INTO project (key, name, team_id) VALUES ('TEST', NULL, 1)` → **`ERROR: null value in column "name" of relation "project" violates not-null constraint`** | ✅ Đạt |
| Transaction `ROLLBACK` | `BEGIN` → `UPDATE issue SET priority = 'low' WHERE id = 1` → thấy `low` → `ROLLBACK` → quay lại **`high`** | ✅ Đạt |
| `EXPLAIN` truy vấn quá hạn | `Seq Scan on issue (cost=0.00..13.75 rows=83 width=40)`, `Filter: (due_date < CURRENT_DATE)` *(bảng nhỏ 25 dòng nên PostgreSQL ưu tiên `Seq Scan`)* | ✅ Đạt |
| Backup & Restore (`pg_dump` / `pg_restore`) | Dump `-Fc` dung lượng **`418K`**, tổng thời gian dump + restore **`3963 ms` (~3,96 giây)**; đối chiếu `ngoal` vs `ngoal_restore`: `user=2`, `project=4`, `issue=25`, `label=14` (**khớp 100%**) | ✅ Đạt |

## 4. Kết quả kiểm thử tải (Load Testing — Điểm cộng)

Thực hiện ngày **2026-12-24** bằng script [`scripts/load-test.ts`](../scripts/load-test.ts) bắn trực tiếp qua HTTPS vào hệ thống đang chạy trên Azure VM `vm-ngoal` (`Standard_B2als_v2`, 2 vCPU / 4 GB RAM, region `eastasia`):

| Endpoint | Cấu hình | Tổng request | Thành công / Lỗi | Tỷ lệ lỗi | Throughput (RPS) | Avg | p50 | p95 | p99 | Max |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /health` (API) | 20 VUs, 15.06s | `4,470` | `4,470 / 0` | `0.00%` | **`296.88 req/s`** | `67.3 ms` | `64.2 ms` | `76.7 ms` | `132.0 ms` | `415.9 ms` |
| `GET /login` (Web SSR) | 10 VUs, 10.49s | `125` | `125 / 0` | `0.00%` | **`11.91 req/s`** | `820.9 ms` | `810.2 ms` | `1223.2 ms` | `1528.7 ms` | `1531.7 ms` |

**Phân tích nhanh:**
- **API (`Bun + Elysia + PostgreSQL SELECT 1`)** chịu tải ổn định gần `300 req/s` ở 20 người dùng đồng thời, độ trễ `p95 = 76.7 ms`, **không phát sinh lỗi (`0%`)**.
- **Web (`Next.js 16 SSR`)** đạt `~11.9 req/s` với `p95 = 1.22s`, **không lỗi (`0%`)** — chi phí render React phía server trên 2 vCPU cao hơn API JSON thuần. Khi mở rộng thực tế có thể đặt CDN/cache cho trang tĩnh (`/login`) hoặc tách container Web/API scale độc lập.

## 5. Danh sách ảnh minh chứng

**Đã chụp tự động trong repo:**
- [x] [`docs/architecture.png`](architecture.png) — Sơ đồ kiến trúc thực tế trên Microsoft Azure
- [x] [`docs/evidence/web-login.png`](evidence/web-login.png) — Giao diện đăng nhập live tại `https://23-100-91-186.sslip.io/login`
- [x] [`docs/evidence/api-health.png`](evidence/api-health.png) — Phản hồi `GET https://api.23-100-91-186.sslip.io/health`
- [x] [`docs/evidence/github-actions.png`](evidence/github-actions.png) — Tab GitHub Actions (`ci.yml` / `deploy.yml`) trên `DuongNga13/nGoal`
- [x] [`docs/evidence/azure-monitor-cpu.png`](evidence/azure-monitor-cpu.png) — Azure Monitor `Percentage CPU (Avg: 2.69%)`
- [x] [`docs/evidence/azure-monitor-memory.png`](evidence/azure-monitor-memory.png) — Azure Monitor `Available Memory Bytes (Avg: 2.6 GiB)`
- [x] [`docs/evidence/azure-monitor-network.png`](evidence/azure-monitor-network.png) — Azure Monitor `Network In (1.1 GiB) / Out (136.1 MiB)`
- [x] [`docs/evidence/azure-monitor-combined.png`](evidence/azure-monitor-combined.png) — Ảnh tổng hợp 3 biểu đồ Azure Monitor Metrics
- [x] [`docs/evidence/api-logs-t7.png`](evidence/api-logs-t7.png) — Log container `api` trên VM (hoàn tất **T7**)
- [x] [`docs/evidence/azure-budget-alert.png`](evidence/azure-budget-alert.png) — Budget Alert `ngoal-monthly` (`$40`, ngưỡng `50%` / `80%`)
- [x] [`docs/evidence/azure-nsg-rules.png`](evidence/azure-nsg-rules.png) — NSG `vm-ngoalNSG` (`80,443` mở công khai; `22` mở `TCP/Any` — *khuyến nghị giới hạn IP quản trị khi lên production*; chặn toàn bộ cổng khác qua `DenyAllInBound`)

**Cần nhóm tự chụp (còn 1 ảnh chính):**
- [ ] Ảnh bật **MFA** trên tài khoản Microsoft / Azure (`https://mysignins.microsoft.com/security-info`)
- [ ] *(Tùy chọn)* Ảnh Kanban của tài khoản **`demo@ngoal.test`** (dữ liệu mẫu gọn đẹp) và **ER Diagram** từ IntelliJ

## 6. Kiểm tra Terraform IaC (`infra/`)

- **Ngày kiểm tra:** 2026-12-24
- **Kết quả:** Máy hiện tại **chưa cài đặt `terraform` CLI** (không tìm thấy `terraform.exe` trong `PATH`), do đó chưa thể chạy `terraform init -backend=false` và `terraform validate`.
- **Cách chạy khi cài đặt xong:**
  ```powershell
  cd D:\DunaVJU\DTDM\ngoal\infra
  terraform init -backend=false
  terraform validate
  ```
