# Kết quả kiểm thử (Test Results) — nGoal

> File này ghi nhận kết quả kiểm thử thực tế **Pha 1 (local)** và khung **T1–T7** chờ bổ sung bằng chứng sau khi triển khai lên **Microsoft Azure**.

## 1. Kiểm thử Pha 1 (Local — ngày 2026-12-23)

| Hạng mục | Lệnh / Endpoint | Kết quả thực tế | Trạng thái |
|---|---|---|---|
| API Liveness | `GET http://localhost:3010/` | HTTP `200 OK` | ✅ Đạt |
| API Readiness + DB | `GET http://localhost:3010/health` | HTTP `200 OK` — `{"status":"ok","service":"ngoal-api","database":"ok",...}` | ✅ Đạt |
| Web Login / Register | `GET http://localhost:3001/login`, `/register` | HTTP `200 OK` (production build `next start`) | ✅ Đạt |
| Seed dữ liệu mẫu (lần 1) | `bun run db:seed` | Tạo tài khoản `demo@ngoal.test`, project `CLD`, `8` task mẫu | ✅ Đạt |
| Seed dữ liệu mẫu (lần 2 — idempotent) | `bun run db:seed` | `0 created, 8 already existed` | ✅ Đạt |
| Bảo mật Git (không commit secret) | `git ls-files` | Chỉ có `.env.example`, `apps/web/.env.example`; đã thêm `*.dump` vào `.gitignore` | ✅ Đạt |

## 2. Kiểm thử sau triển khai Azure (T1–T7)

| Mã | Tình huống | Kết quả mong đợi | Trạng thái | Minh chứng |
|---|---|---|---|---|
| T1 | Mở URL công khai | Trang web hiển thị bình thường | ⏳ Chờ deploy Azure | *(chụp ảnh trình duyệt)* |
| T2 | Đăng ký và đăng nhập | Truy cập được trang cá nhân & project | ⏳ Chờ deploy Azure | *(chụp ảnh dashboard)* |
| T3 | Thêm, sửa, xóa công việc | Dữ liệu thay đổi đúng trong PostgreSQL cloud | ⏳ Chờ deploy Azure | *(chụp ảnh Kanban + query SQL)* |
| T4 | Khởi động lại ứng dụng | Dữ liệu vẫn còn sau restart | ⏳ Chờ deploy Azure | *(chụp ảnh trước/sau restart)* |
| T5 | Gọi `/health` | Trả HTTP `200` với `database: "ok"` | ⏳ Chờ deploy Azure | *(chụp ảnh curl/browser `/health`)* |
| T6 | Gửi dữ liệu không hợp lệ | Báo lỗi phù hợp, app không dừng | ⏳ Chờ deploy Azure | *(chụp ảnh response 4xx)* |
| T7 | Xem log trên Azure | Tìm được request hoặc lỗi thử nghiệm | ⏳ Chờ deploy Azure | *(chụp ảnh Azure Logs / Monitor)* |

## 3. Thực nghiệm Cloud Database (Mục 14.3)

- [ ] Kiểm tra ràng buộc `UNIQUE`, `NOT NULL`, `CHECK`
- [ ] Thử nghiệm `BEGIN` → `UPDATE` → `ROLLBACK`
- [ ] Quan sát `EXPLAIN` trước/sau tạo index trên truy vấn quá hạn (`due_date`)
- [ ] Kiểm tra quyền tài khoản `ngoal` (không phải superuser `postgres`)
- [ ] Thay container giữ nguyên named volume (`postgres-data`)
- [ ] Thực nghiệm `pg_dump -Fc` → `pg_restore --exit-on-error` sang DB mới và đối chiếu dữ liệu
