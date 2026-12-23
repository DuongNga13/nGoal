# Kịch bản Thuyết trình Mẫu — 13 Slide PowerPoint (`Slide-Cloud-Computing-nGoal.pptx`)

> **Tổng thời lượng:** ~7 phút 30 giây – 8 phút 30 giây (+ thời gian Q&A).
> **Nguyên tắc:** Mỗi bạn nói đúng phần mình làm, nhìn vào slide để nhấn **con số**, không đọc nguyên văn từng dòng bảng.

## Bảng phân công nhanh

| Thứ tự | Thành viên | Slide phụ trách | Thời lượng |
| :---: | --- | :---: | :---: |
| 1 | **Dương Thị Nga** *(Trưởng nhóm · Cloud/DevOps)* | Slide 1 → 3 → 4 → 5 *(hạ tầng)* → 11 | ~2p15 |
| 2 | **Đỗ Thị Phương Linh** *(Frontend & Demo)* | Slide 2 → Slide 6 *(Web live)* | ~1p30 |
| 3 | **Phùng Thị Ngọc Bích** *(Backend/API & Bảo mật)* | Slide 5 *(secret/Docker)* → Slide 6 *(`/health`)* | ~1p15 |
| 4 | **Lê Phương Thảo** *(Database)* | Slide 8 | ~1p10 |
| 5 | **Trần Thu Phương** *(CI/CD · QA · Tài liệu)* | Slide 7 → 9 → 10 → 12 → 13 | ~2p10 |

*(Gợi ý sắp xếp thứ tự nói mượt nhất theo dòng chảy slide: **Nga (1)** → **Linh (2)** → **Nga (3–4–5)** → **Bích (6 phần API + chốt bảo mật)** → **Phương (7)** → **Thảo (8)** → **Phương (9–10)** → **Nga (11)** → **Phương (12–13)** — hoặc để **mỗi bạn nói liền 1 cụm** như kịch bản bên dưới để hạn chế đổi micro nhiều lần.)*

---

## Phần 1 — Dương Thị Nga *(Slide 1, 3, 4, 5, 11 · ~2p15)*

### Slide 1 — Mở đầu *(~25s)*
> "Em xin kính chào thầy/cô và các bạn. Hôm nay nhóm chúng em gồm 5 thành viên xin trình bày đồ án môn Điện toán đám mây: **Triển khai ứng dụng quản lý công việc nGoal trên nền tảng Microsoft Azure**.
>
> Hệ thống của nhóm hiện đang chạy **live công khai** có HTTPS thật tại `https://23-100-91-186.sslip.io`, API healthcheck tại `api.23-100-91-186.sslip.io/health`, và mã nguồn đã được gắn tag **`v1.1`** trên GitHub."

### Slide 3 — Phân công nhóm *(~20s)*
> "Nhóm chia đều 20% khối lượng cho 5 thành viên theo đúng mảng kỹ thuật: em phụ trách hạ tầng Azure, NSG, Caddy, Monitoring và Terraform; bạn Linh phụ trách Frontend & Demo; bạn Bích phụ trách Backend/API và bảo mật secret; bạn Thảo phụ trách PostgreSQL & backup/restore; bạn Phương phụ trách CI/CD, kiểm thử T1–T7, load test và báo cáo."

### Slide 4 — Kiến trúc triển khai trên Microsoft Azure *(~40s)*
> "Trên màn hình là kiến trúc thực tế của hệ thống tại region **`eastasia`**, chọn vì độ trễ về Việt Nam thấp và có quota `Standard_B2als_v2` trên gói **Azure for Students**.
>
> Toàn bộ ứng dụng được gom vào **5 container Docker Compose** trên 1 máy ảo Ubuntu 24.04 (2 vCPU, 4 GB RAM). Khi người dùng truy cập HTTPS cổng `443`, **Caddy** tự động cấp và gia hạn chứng chỉ Let's Encrypt rồi proxy nội bộ về **Next.js 16** (`:3001`) và **Bun + Elysia API** (`:3010`). Dữ liệu nằm trong **PostgreSQL 17** gắn named volume `postgres-data` để không mất khi tạo lại container, còn file đính kèm lưu ở **RustFS/MinIO** nội bộ cổng `9000`."

### Slide 5 — Bảo mật lớp mạng (NSG) *(~25s)*
> "Về bảo mật mạng, nhóm cấu hình **Azure NSG `vm-ngoalNSG`** chỉ mở cổng **`80, 443`** cho HTTP/HTTPS và **`22`** cho SSH; toàn bộ các cổng nội bộ như `3001`, `3010`, `5432`, `9000` đều bị chặn bởi rule mặc định `DenyAllInBound`.
>
> Nhóm cũng ghi nhận trung thực trong báo cáo là cổng `22` hiện đang để `Source: Any` để thuận tiện chấm bài từ nhiều mạng — khi lên môi trường production sẽ giới hạn về IP quản trị cố định."

### Slide 11 — Giám sát Azure Monitor Metrics *(~25s)*
> *(Chuyển lại từ Phương hoặc nói ngay cuối phần hạ tầng)*
> "Trên **Azure Monitor Metrics**, biểu đồ cho thấy đỉnh CPU khoảng **45%** và RAM tụt tạm thời đúng thời điểm pull/build Docker image (~18:00). Sau đó hệ thống ổn định phẳng đều suốt đêm với **CPU trung bình 2,69%**, **RAM còn trống 2,6 GiB / 3,8 GiB** — không có dấu hiệu rò rỉ bộ nhớ. Tổng lưu lượng `Network In` là **1,1 GiB** và `Network Out` là **136,1 MiB**."

> **Câu chuyển:** *"Tiếp theo, xin mời bạn Linh trình bày 7 chức năng tối thiểu và demo trực tiếp giao diện Web."*

---

## Phần 2 — Đỗ Thị Phương Linh *(Slide 2, 6 · ~1p30)*

### Slide 2 — Đối chiếu 7 chức năng tối thiểu *(~35s)*
> "Em xin trình bày phần bài toán và chức năng. Nhóm chọn mã nguồn mở **nGoal** vì giao diện trực quan, tách rõ Frontend Next.js và Backend Bun/Elysia.
>
> Như bảng đối chiếu trên slide, cả **7 chức năng tối thiểu** của đề bài từ đăng ký/đăng nhập (Better Auth), thêm/xem/sửa/xóa công việc, lọc theo trạng thái (`Todo`, `In Progress`, `Done`) đến lưu bền vững trên PostgreSQL 17 đều đạt 100%. Ngoài ra nhóm bổ sung **2 hạng mục bắt buộc**: endpoint `GET /health` và script `seed-demo.ts` tạo sẵn **3 dự án (`CLD`, `DB`, `APP`), 25 task, 14 nhãn và 6 bình luận** để thầy/cô chấm ngay."

### Slide 6 — Demo trực tiếp Web live *(~55s)*
> "Trên slide là giao diện đăng nhập thực tế tại `https://23-100-91-186.sslip.io/login` với biểu tượng ổ khóa HTTPS hợp lệ từ Let's Encrypt."
>
> *(Nếu demo trực tiếp, thao tác nhanh 3 bước trong 30 giây:)*
> 1. Đăng nhập `demo@ngoal.test` → chỉ vào 3 dự án `CLD`, `DB`, `APP`.
> 2. Tạo 1 công việc mẫu → đổi trạng thái sang `In Progress` → lọc theo trạng thái.
> 3. F5 tải lại trang để chứng minh dữ liệu được lưu thật trong PostgreSQL.

> **Câu chuyển:** *"Tiếp theo, bạn Bích sẽ trình bày phần Backend/API, endpoint `/health` và cách nhóm quản lý bí mật."*

---

## Phần 3 — Phùng Thị Ngọc Bích *(Slide 6 API & bảo mật secret · ~1p15)*

> "Em phụ trách lớp **Backend/API** và **bảo mật cấu hình**.
>
> - Thứ nhất, về đóng gói **Docker multi-stage**: `apps/api/Dockerfile` dùng nền Alpine với runtime **Bun** và cài sẵn `postgresql18-client` để tương thích sao lưu trước migration; `apps/web/Dockerfile` build Next.js chế độ `standalone` giúp giảm dung lượng và bề mặt tấn công.
> - Thứ hai, về endpoint **`GET /health`** như trên màn hình: API không chỉ trả `ok` tĩnh mà thực thi truy vấn thật **`SELECT 1`** xuống PostgreSQL. Khi DB khỏe nó trả **`HTTP 200`**, nếu DB mất kết nối sẽ trả **`HTTP 503`** để Docker và reverse proxy nhận biết đúng trạng thái.
> - Thứ ba, về **secret và phân quyền**: mọi mật khẩu như `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY` chỉ nằm trong file `.env` trên máy chủ Azure. Trong `docker-compose.yml`, nhóm bind cổng `3001`, `3010`, `5432` về **`127.0.0.1`** để chỉ Caddy và SSH tunnel truy cập được. Nhóm cũng ghi nhận trong báo cáo là role mặc định `ngoal` của image Postgres đang có quyền superuser; khi lên production cần tách riêng role `app_user` ít quyền."

> **Câu chuyển:** *"Về phần thực nghiệm cơ sở dữ liệu PostgreSQL 17.12, xin mời bạn Thảo."*

---

## Phần 4 — Lê Phương Thảo *(Slide 8 · ~1p10)*

> "Toàn bộ thực nghiệm Cloud Database được nhóm chạy trực tiếp trên **PostgreSQL 17.12** tại Azure VM thông qua **SSH Tunnel** từ IntelliJ IDEA (ping khoảng **220 ms**), hoàn toàn không mở cổng `5432` ra Internet.
>
> Nhóm đã kiểm chứng 4 nội dung trọng tâm:
> 1. **Ràng buộc toàn vẹn (`NOT NULL`):** Chèn dự án thiếu tên bị PostgreSQL từ chối đúng thiết kế (`violates not-null constraint`).
> 2. **Transaction `ROLLBACK`:** Sửa độ ưu tiên sang `'low'` rồi `ROLLBACK` — dữ liệu quay về đúng `'high'`.
> 3. **Kế hoạch thực thi (`EXPLAIN`):** Truy vấn task quá hạn chọn `Seq Scan (cost=0.00..13.75)` vì bảng chỉ có 25 dòng — nhanh hơn quét qua index trên bảng nhỏ.
> 4. **Backup & Restore:** Chạy `pg_dump -Fc` tạo file **`418 KB`**, khôi phục sang DB `ngoal_restore` tổng mất **`3,96 giây`**, đối chiếu số dòng (`user=2`, `project=4`, `issue=25`, `label=14`) **khớp 100%**."

> **Câu chuyển:** *"Tiếp theo, bạn Phương sẽ trình bày kết quả kiểm thử T1–T7, load test, CI/CD, chi phí và tổng kết."*

---

## Phần 5 — Trần Thu Phương *(Slide 7, 9, 10, 12, 13 · ~2p10)*

### Slide 7 — Kiểm thử T1–T7 & log T7 *(~35s)*
> "Bảng kiểm thử sau triển khai ghi nhận **cả 7 kịch bản T1–T7 đều Đạt**. Đặc biệt ở **T4**, nhóm đã recreate hẳn container `postgres-1` và dữ liệu trên volume `postgres-data` vẫn nguyên vẹn. Ở **T6**, gửi email sai định dạng trả đúng `HTTP 400 INVALID_EMAIL` và container không crash. Ảnh terminal phía dưới là kết quả thật từ lệnh `docker compose logs --tail=30 api` hoàn tất **T7**."

### Slide 9 — Kiểm thử tải HTTPS *(~35s)*
> "Để đánh giá chịu tải thực tế (hạng mục điểm cộng), nhóm viết script **`scripts/load-test.ts`** bắn thẳng qua HTTPS vào hệ thống live. Kết quả **4.595 request đều 0% lỗi**:
> - **`GET /health` (20 VUs):** đạt **`296,88 req/s`**, độ trễ **`p95 = 76,7 ms`**.
> - **`GET /login` SSR (10 VUs):** đạt **`11,91 req/s`**, độ trễ **`p95 = 1.223,2 ms`** vì Next.js render phía server tốn CPU hơn trên máy 2 vCPU. Khi lưu lượng tăng có thể đặt thêm CDN/cache phía trước."

### Slide 10 — CI/CD & Terraform IaC *(~25s)*
> "Mã nguồn tích hợp **GitHub Actions** (`ci.yml`, `deploy.yml`) để tự động kiểm tra, build image và đẩy GHCR, cùng mã hạ tầng **Terraform** trong thư mục `infra/`. Toàn bộ lịch sử Git đã được rà soát sạch **0 secret** trước khi gắn tag **`v1.1`**."

### Slide 12 — Chi phí & Budget Alert *(~25s)*
> "Giả định chạy 24/7 tại `eastasia`, tổng chi phí dự kiến khoảng **`$33 – $40 / tháng`** (chủ yếu từ VM `Standard_B2als_v2` ~$27–$31). Nhóm đang dùng credit miễn phí **Azure for Students** và đã tạo sẵn **Budget Alert `ngoal-monthly`** mức `$40/tháng` cảnh báo email ở ngưỡng **50%** và **80%**. Sau khi chấm bài xong, chỉ cần chạy duy nhất lệnh `az group delete --name rg-ngoal-cloud --yes --no-wait` để dọn sạch toàn bộ."

### Slide 13 — Kết thúc *(~10s)*
> "Trên đây là toàn bộ phần trình bày của nhóm. Em xin cảm ơn thầy/cô và các bạn đã lắng nghe, nhóm sẵn sàng trả lời câu hỏi và demo trực tiếp!"

---

## Checklist chuẩn bị trước giờ thuyết trình
- [ ] Mở sẵn 4 tab trên trình duyệt: Slide PPTX, Web `https://23-100-91-186.sslip.io` (đã đăng nhập `demo@ngoal.test`), API `https://api.23-100-91-186.sslip.io/health`, GitHub `https://github.com/DuongNga13/nGoal`.
- [ ] Mở sẵn 1 cửa sổ PowerShell / Terminal đã kết nối SSH (hoặc lưu sẵn lệnh `ssh azureuser@23.100.91.186 "cd ~/nGoal && docker compose ps && docker compose logs --tail=15 api"`).
- [ ] Kiểm tra lại `/health` trả `HTTP 200` trước giờ vào lớp 10 phút.
- [ ] Đọc trước file [`docs/cam-nang-luan-giai-va-qa.md`](cam-nang-luan-giai-va-qa.md) để tự tin trả lời mọi câu hỏi phản biện.
