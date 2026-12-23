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
| T7 | Xem log ứng dụng | Tìm được request hoặc lỗi thử nghiệm | Xác nhận 4 container `healthy` qua `docker compose ps`; cần chụp thêm ảnh `docker compose logs --tail=20 api` và **Azure Monitor Metrics** | ⚠️ Cần chụp ảnh |

## 2. Trạng thái container & tài nguyên VM thực tế

- **4 containers (`docker compose ps`):**
  - `ngoal-api-1` — `Up (healthy)` (`3010->3000/tcp`)
  - `ngoal-web-1` — `Up (healthy)` (`3001->3001/tcp`)
  - `ngoal-minio-1` — `Up (healthy)` (`9000-9001/tcp`, nội bộ)
  - `ngoal-postgres-1` — `Up (healthy)` (`127.0.0.1:5432->5432/tcp`, chỉ loopback cho SSH tunnel)
- **Tài nguyên VM (`Standard_B2als_v2`):**
  - CPU: `2` vCPU
  - RAM: `1.1 Gi / 3.8 Gi` đã dùng (`2.7 Gi` trống)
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

## 4. Việc cần chụp ảnh bổ sung từ trình duyệt

- [ ] Biểu đồ CPU / Memory / Network trong **Azure Portal → `vm-ngoal` → Metrics**
- [ ] Ảnh **Budget Alert** trong **Cost Management + Billing → Budgets**
- [ ] Ảnh bật **MFA** trên tài khoản Azure
- [ ] Ảnh giao diện Kanban / Dashboard của `https://23-100-91-186.sslip.io` và **ER Diagram** từ IntelliJ
- [ ] Ảnh `docker compose logs --tail=20 api`
- [ ] Ảnh tab **GitHub Actions** (`ci.yml` / `deploy.yml`) trên `DuongNga13/nGoal`
