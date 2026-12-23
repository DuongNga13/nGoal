# Cẩm nang Luận giải Kỹ thuật, Định nghĩa & Bộ Q&A Phản biện — Đồ án nGoal trên Azure

> Tài liệu này gom **toàn bộ kiến thức nền, định nghĩa, lý do chọn công nghệ (trade-off), con số thực tế và câu hỏi phản biện hay gặp** để cả 5 thành viên hiểu bản chất và trả lời tự tin trước giảng viên.

---

## 1. Bảng Giải thích Thuật ngữ Cốt lõi (Phải thuộc lòng)

| Thuật ngữ | Định nghĩa dễ hiểu | Vai trò trong dự án nGoal |
| --- | --- | --- |
| **IaaS vs PaaS** | **IaaS** thuê máy ảo (tự cài OS/Docker/DB); **PaaS** thuê dịch vụ quản lý sẵn (Azure App Service, Azure DB for Postgres). | Nhóm chọn **IaaS (`Azure VM`)** vì gói Azure for Students ít credit; gom 5 container vào 1 VM tốn ~$35/tháng thay vì thuê nhiều PaaS lẻ. |
| **Multi-stage Dockerfile** | Chia Dockerfile thành 2+ giai đoạn: stage `build` biên dịch code, stage cuối chỉ copy file chạy được. | Giảm dung lượng image, không mang compiler/`npm`/source thừa lên production → thu hẹp bề mặt tấn công. |
| **Named Volume (`postgres-data`)** | Vùng lưu trữ do Docker quản lý độc lập trên host OS, tách rời khỏi vòng đời container. | Khi xóa/tạo lại container `postgres-1` (**T4**), toàn bộ bảng và dữ liệu vẫn nguyên vẹn. |
| **Reverse Proxy (Caddy)** | Máy chủ đứng trước nhận mọi request từ Internet (80/443) rồi chuyển tiếp nội bộ tới Web/API. | Tách TLS khỏi app, tự động cấp & gia hạn chứng chỉ **HTTPS Let's Encrypt**, ẩn cổng `3001`/`3010` sau `127.0.0.1`. |
| **`sslip.io`** | Dịch vụ DNS miễn phí ánh xạ thẳng tên miền chứa IP về chính IP đó (`23-100-91-186.sslip.io` → `23.100.91.186`). | Có tên miền thật để Let's Encrypt cấp chứng chỉ HTTPS mà không phải mua domain riêng. |
| **NSG (Network Security Group)** | Tường lửa lớp mạng của Azure kiểm soát lưu lượng Inbound/Outbound vào VM/Subnet theo Priority. | Chỉ mở `80, 443` và `22` (SSH); rule `65500 DenyAllInBound` chặn mọi cổng khác (`5432`, `3001`, `3010`, `9000`). |
| **SSH Tunnel** | Đường hầm mã hóa qua cổng `22` để truy cập dịch vụ nội bộ (`127.0.0.1:5432`) trên máy chủ từ xa. | Cho phép IntelliJ IDEA quản trị PostgreSQL 17 trên Azure mà **không cần mở cổng `5432` ra Internet**. |
| **`127.0.0.1` (Loopback) vs `0.0.0.0`** | `127.0.0.1` chỉ nhận kết nối từ chính máy chủ đó; `0.0.0.0` lắng nghe trên mọi card mạng (kể cả public). | Nhóm đổi bind của Web/API/DB sang `127.0.0.1` để chỉ Caddy và SSH tunnel gọi được, chống lộ cổng khi cấu hình sai NSG. |
| **Idempotent Script** | Script chạy 1 lần hay 10 lần đều cho đúng 1 trạng thái dữ liệu, không tạo bản ghi trùng lặp. | `scripts/seed-demo.ts` chạy lại an toàn trên mọi môi trường mà không làm phình dữ liệu mẫu. |
| **CI/CD (GitHub Actions)** | **CI**: tự động lint/test/build mỗi khi push code; **CD**: tự động đóng gói image và triển khai lên server. | `ci.yml` & `deploy.yml` đảm bảo code đẩy lên GitHub được kiểm tra tự động và đồng bộ image qua GHCR. |
| **IaC (Terraform)** | Mô tả hạ tầng cloud (VM, VNet, NSG, IP) bằng file mã (`.tf`) có thể version control trên Git. | `infra/` giúp tái triển khai hạ tầng giống hệt nhau bằng lệnh `terraform apply`, tránh bấm tay thiếu sót trên Portal. |
| **RPS & p95 / p99 Latency** | **RPS**: số request xử lý/giây. **p95 = 76,7 ms** nghĩa là 95% request phản hồi nhanh hơn hoặc bằng 76,7 ms. | Dùng `p95`/`p99` thay vì chỉ xem `Avg` vì `Avg` bị che khuất bởi các request chậm bất thường (tail latency). |
| **Budget Alert** | Cơ chế cảnh báo tự động gửi email khi chi phí thực tế vượt ngưỡng % ngân sách tháng. | Đã cấu hình `ngoal-monthly` = `$40/tháng`, cảnh báo ở **50% (`$20`)** và **80% (`$32`)**. |
| **SSR (Server-Side Rendering)** | Render HTML động bằng Node.js/React trên server mỗi khi có request (như trang `/login` của Next.js 16). | Lý giải vì sao `GET /login` đạt `11,91 req/s` (`p95 = 1,22 s`) trong khi API JSON `/health` đạt **`296,88 req/s`** (`p95 = 76,7 ms`). |

---

## 2. Tại sao chọn kiến trúc & công nghệ này? (So sánh / Trade-off)

1. **Tại sao chọn Microsoft Azure `eastasia` + `Standard_B2als_v2`?**
   - **Độ trễ thấp:** `eastasia` (Hong Kong) gần Việt Nam hơn US/EU.
   - **Quota & Chi phí:** Gói **Azure for Students** thường giới hạn dòng VM/region; `Standard_B2als_v2` (2 vCPU, 4 GB RAM, kiến trúc AMD) rẻ hơn dòng Intel tương đương và vừa đủ chạy full stack Docker Compose ổn định (~1,1 GiB RAM khi chạy nền, dư ~2,6 GiB).
2. **Tại sao chọn Docker Compose thay vì Kubernetes (AKS)?**
   - Đề bài là **1 ứng dụng web + 1 DB** với ngân sách sinh viên. Dùng AKS sẽ phát sinh thêm chi phí control plane/node/load balancer không cần thiết và phức tạp vận hành gấp nhiều lần. Docker Compose là lựa chọn **đúng quy mô (right-sized)**.
3. **Tại sao chọn Caddy thay vì Nginx?**
   - Caddy tự động cấp, kiểm tra và gia hạn chứng chỉ **Let's Encrypt** chỉ với **6 dòng cấu hình** (`deploy/Caddyfile`), tránh lỗi cấu hình Certbot/cron thủ công.
4. **Tại sao tự chạy PostgreSQL 17 container thay vì Azure Database for PostgreSQL?**
   - Tiết kiệm chi phí đáng kể (~$15–$50+/tháng cho PaaS DB). Tuy nhiên nhóm **hiểu rõ đánh đổi**: tự quản trị đồng nghĩa phải tự lo backup định kỳ, cập nhật bản vá, high availability và giám sát ổ đĩa.
5. **Tại sao dùng RustFS (MinIO S3-compatible) nội bộ?**
   - Tương thích API S3 để lưu file đính kèm mà không cần phụ thuộc bucket cloud trả phí; chạy hoàn toàn trong mạng Docker nội bộ cổng `9000`.
6. **Tại sao dùng Better Auth & Drizzle ORM?**
   - Có sẵn trong codebase gốc `nGoal`; Better Auth hỗ trợ hash mật khẩu chuẩn, quản lý phiên an toàn và Passkeys; Drizzle ORM type-safe với TypeScript và quản lý migration rõ ràng tại `packages/db/drizzle/`.

---

## 3. Các con số thực tế cả nhóm PHẢI nhớ chính xác

- **Hạ tầng:** Region `eastasia` · VM `vm-ngoal` · `Standard_B2als_v2` (2 vCPU / 4 GB RAM, Ubuntu 24.04) · OS Disk 30 GB `StandardSSD_LRS` · IP tĩnh `23.100.91.186` · Repo `DuongNga13/nGoal` tag **`v1.1`**.
- **Dữ liệu mẫu (`seed-demo.ts`):** **3 project** (`CLD`, `DB`, `APP`), **25 task**, **14 nhãn**, **6 bình luận**.
- **Cloud Database (PostgreSQL `17.12`):** SSH Ping `220 ms` · `pg_dump -Fc` = **`418 KB`** · tổng dump + restore = **`3,96 giây`** · khớp **100%** số dòng (`user=2`, `project=4`, `issue=25`, `label=14`) · `EXPLAIN` = `Seq Scan (cost=0.00..13.75)`.
- **Load Test (HTTPS thật, ngày 24/12/2026):**
  - `GET /health` (20 VUs, 15,06s): `4.470` req, **`296,88 req/s`**, Avg `67,3 ms`, p50 `64,2 ms`, **`p95 = 76,7 ms`**, p99 `132,0 ms`, **`0,00%` lỗi**.
  - `GET /login` (10 VUs, 10,49s): `125` req, **`11,91 req/s`**, Avg `820,9 ms`, p50 `810,2 ms`, **`p95 = 1.223,2 ms`**, p99 `1.528,7 ms`, **`0,00%` lỗi**.
- **Azure Monitor Metrics:** `Percentage CPU (Avg)` = **`2,69%`** (đỉnh ~45% lúc deploy) · `Available Memory Bytes (Avg)` = **`2,6 GiB` trống** / 3,8 GiB · `Network In (Sum)` = **`1,1 GiB`** · `Network Out (Sum)` = **`136,1 MiB`**.
- **Chi phí & Budget:** Ước tính **`~$33,05 – $40,05 / tháng`** (24/7) · Budget Alert `ngoal-monthly` = **`$40,00/tháng`** (ngưỡng **50% = `$20`**, **80% = `$32`**).
- **Lệnh dọn tài nguyên:** `az group delete --name rg-ngoal-cloud --yes --no-wait`.

---

## 4. Các hạn chế thực tế (Trả lời thẳng, trung thực = điểm cao!)

| Hạn chế hiện tại | Lý do | Cách khắc phục khi lên Production |
| --- | --- | --- |
| Cổng `22` (SSH) trên NSG đang mở `Source: Any` | Thuận tiện SSH/chấm bài từ nhiều mạng Wi-Fi khác nhau | Giới hạn `Source` về dải IP quản trị cố định hoặc dùng Azure Bastion / Tailscale. |
| Role `ngoal` trong PostgreSQL có `rolsuper = t` | Cơ chế mặc định của image `postgres:17-alpine` khi set `POSTGRES_USER` | Tạo riêng role `app_user` chỉ có quyền `SELECT/INSERT/UPDATE/DELETE` cho API. |
| Backup `pg_dump` mới thử trong cùng 1 cluster trên VM | Mục tiêu đồ án là kiểm chứng quy trình dump/restore | Lên cron đẩy file dump đã mã hóa sang **Azure Blob Storage khác region** (3-2-1 backup). |
| Chưa tách Web/API ra nhiều replica (single point of failure) | Tối ưu chi phí trên 1 VM Azure for Students | Đưa DB lên Managed PostgreSQL, chạy stateless Web/API sau Load Balancer / AKS. |
| Chưa chạy `terraform validate` trên máy trạm | Máy Windows cá nhân chưa cài `terraform.exe` | Cài Terraform CLI rồi chạy `cd infra; terraform init -backend=false; terraform validate`. |
| Chưa bật/chụp MFA trong báo cáo cuối | Chưa kịp chụp màn hình `Security info` | Bật Microsoft Authenticator và lưu vào `docs/evidence/azure-mfa.png`. |

---

## 5. Top 15 Câu hỏi Phản biện Giảng viên hay hỏi & Cách trả lời gọn

1. **"Nếu container `postgres` bị xóa thì có mất dữ liệu không? Em chứng minh thế nào?"**
   → Không, vì dữ liệu lưu trên named volume **`postgres-data`** trên host OS. Nhóm đã test thực tế ở **T4**: recreate container `ngoal-postgres-1`, toàn bộ 3 project / 25 task còn nguyên và `/health` trả `HTTP 200`.
2. **"Tại sao lại mở cổng 22 là `Any`? Thế có mất an toàn không?"**
   → Có rủi ro bị quét SSH brute-force. Nhóm chấp nhận tạm để tiện kết nối từ nhiều mạng khi làm đồ án (đã tắt mật khẩu, dùng SSH key), và đã ghi rõ trong báo cáo khuyến nghị giới hạn IP quản trị hoặc dùng VPN/Bastion ở production.
3. **"Endpoint `/health` của em kiểm tra gì? Nếu DB sập thì nó trả mã mấy?"**
   → Chạy truy vấn thật **`SELECT 1`** xuống PostgreSQL. DB khỏe → **`HTTP 200`** (`"database":"ok"`); DB lỗi/mất kết nối → **`HTTP 503`**.
4. **"Làm sao chứng minh không lộ secret trên GitHub?"**
   → `.gitignore` chặn `.env`, `*.dump`, `*.pem`, `terraform.tfvars`, `*.tfstate*`. Trước khi đẩy tag `v1.1`, nhóm đã quét toàn bộ diff và untracked file bằng regex secret — kết quả **0 secret**.
5. **"Tại sao `GET /login` chậm hơn `GET /health` tận ~25 lần?"**
   → `/health` chỉ trả JSON nhẹ qua **Bun + Elysia** + `SELECT 1` nên đạt `296,88 req/s` (`p95 = 76,7 ms`). Còn `/login` là **Next.js 16 SSR** phải render React tree phía server trên CPU chia sẻ 2 vCPU nên đạt `11,91 req/s` (`p95 = 1,22 s`).
6. **"Nếu ngày mai có 10.000 người dùng đồng thời thì hệ thống sập ở đâu trước?"**
   → Nghẽn đầu tiên ở **CPU của container Web SSR** (Next.js) và giới hạn **1 VM duy nhất**. Hướng xử lý: đặt CDN/cache phía trước trang tĩnh, scale ngang Web/API stateless, tách PostgreSQL sang Managed Service có Read Replica.
7. **"Tại sao truy vấn `EXPLAIN` lại dùng `Seq Scan` mà không dùng `Index Scan`?"**
   → Vì bảng `issue` chỉ có **25 dòng** (nằm vừa trong 1 page đĩa). Với bảng rất nhỏ, PostgreSQL cost optimizer tính `Seq Scan (cost=0.00..13.75)` nhanh hơn việc đọc thêm cấu trúc B-Tree index. Khi bảng lên hàng chục nghìn dòng, thêm index `idx_issue_due_date` sẽ chuyển sang `Index Scan`.
8. **"Caddy làm sao có chứng chỉ HTTPS mà không cần mua tên miền?"**
   → Nhờ **`sslip.io`** ánh xạ DNS về IP công khai `23.100.91.186` và mở cổng `80`/`443` để Let's Encrypt thực hiện xác thực **HTTP-01 / TLS-ALPN-01 challenge** hoàn toàn tự động.
9. **"Phép thử `pg_dump` / `pg_restore` khác gì sao lưu production?"**
   → Nhóm đã chứng minh khôi phục logic được (`418 KB`, `3,96s`, khớp 100% số dòng) trên cùng cluster. Production thật cần lưu bản backup **off-site** (ngoài VM, khác region) + mã hóa + tự động kiểm tra khôi phục định kỳ.
10. **"Nhóm chọn `Standard_B2als_v2` dựa vào đâu? Còn thừa hay thiếu?"**
    → Dựa trên Azure Monitor: lúc chạy bình thường **CPU chỉ ~2,69%**, **RAM còn trống 2,6 GiB / 3,8 GiB**, ổ đĩa mới dùng **48% (14/29 GB)**. Vừa đủ chạy mượt mà vẫn chịu được đỉnh build image (~45% CPU).
11. **"Làm sao kiểm soát chi phí không vượt credit Azure for Students?"**
    → Ước tính ~$33–$40/tháng; nhóm đã tạo **Budget Alert `ngoal-monthly`** ($40/tháng, cảnh báo email ở 50% và 80%) và có lệnh dọn sạch toàn bộ Resource Group bằng 1 dòng `az group delete`.
12. **"Nếu mất điện/reboot VM thì ứng dụng có tự chạy lại không?"**
    → Có, vì các container cấu hình `restart: unless-stopped` (hoặc `always`) và Caddy chạy dạng systemd service trên Ubuntu, tự khởi động lại cùng VM.
13. **"Sự khác biệt giữa `docker-compose.yml` cũ và bản `v1.1`?"**
    → Bản `v1.1` đã đổi port binding của `web`, `api`, `postgres` từ `0.0.0.0` về **`127.0.0.1`**, đảm bảo chỉ Caddy và SSH tunnel truy cập được.
14. **"Em có thể xóa hoàn toàn hạ tầng và dựng lại nhanh không?"**
    → Có: xóa bằng `az group delete --name rg-ngoal-cloud`, dựng lại hạ tầng bằng **`infra/` (Terraform)** rồi chạy `docker compose up -d` + `scripts/seed-demo.ts`.
15. **"Nếu giảng viên chấm xong và gọi `/api/auth/sign-in/email` sai dữ liệu thì app có crash không?"**
    → Không (**T6**): trả `HTTP 400 INVALID_EMAIL`, ghi warning vào log Better Auth (đã thấy ở **T7**), container vẫn `Up (healthy)`.
