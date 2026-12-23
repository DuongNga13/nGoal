# Kịch bản Thuyết trình Chuyên sâu — 13 Slide (`slide.pptx`)

> **Cách dùng file này hiệu quả nhất:**
> Mỗi slide được viết theo **5 lớp**:
> - 🎯 **Mục tiêu:** 1 ý cốt lõi bắt buộc giảng viên phải nhớ sau slide đó.
> - 👀 **Chỉ vào đâu:** Điểm nhấn trực quan trên màn hình để mắt người nghe đi theo.
> - 🗣️ **Lời nói mẫu (chi tiết):** Đủ ý để hiểu bản chất — các bạn **tự rút gọn theo văn phong cá nhân**, không cần học vẹt từng chữ.
> - 💡 **Hiểu để không bị "đứng hình":** Giải thích ngắn vì sao phải làm vậy.
> - ❓ **Câu hỏi dễ bị ngắt lời ngay tại slide này** + cách trả lời gọn.
>
> **Tổng thời lượng chuẩn:** ~9–11 phút nói đầy đủ (hoặc tự rút gọn còn ~7 phút nếu giảng viên giới hạn thời gian).

---

## Bảng phân công 5 thành viên

| Thứ tự | Thành viên | Slide phụ trách | Trọng tâm kỹ thuật |
| :---: | --- | :---: | --- |
| 1 | **Dương Thị Nga** *(Trưởng nhóm · Cloud/DevOps)* | **Slide 1, 3, 4, 5, 11** | Hạ tầng Azure, NSG, Caddy HTTPS, Giám sát Metrics |
| 2 | **Đỗ Thị Phương Linh** *(Frontend & Demo)* | **Slide 2, 6 *(Web live)*** | 7 chức năng tối thiểu & Demo trực tiếp giao diện |
| 3 | **Phùng Thị Ngọc Bích** *(Backend/API & Bảo mật)* | **Slide 5 *(secret/Docker)*, 6 *(`/health`)*** | Multi-stage Docker, `Bun + Elysia`, `GET /health`, `.env` |
| 4 | **Lê Phương Thảo** *(Database)* | **Slide 8** | PostgreSQL 17.12, SSH Tunnel, `ROLLBACK`, `EXPLAIN`, `pg_dump` |
| 5 | **Trần Thu Phương** *(CI/CD · QA · Tài liệu)* | **Slide 7, 9, 10, 12, 13** | T1–T7 + log T7, Load Test, GitHub Actions, Terraform, Chi phí |

---

## SLIDE 1 — Trang bìa *(Dương Thị Nga · ~30s)*

- 🎯 **Mục tiêu:** Cho giảng viên thấy ngay đây là **hệ thống thật đang chạy live có HTTPS**, không phải chỉ chạy trên `localhost`.
- 👀 **Chỉ vào đâu:** 3 ô thẻ ở dưới (`WEB HTTPS`, `API /HEALTH`, `REPOSITORY tag v1.1`).
- 🗣️ **Lời nói mẫu:**
  > "Em xin kính chào thầy/cô và các bạn. Hôm nay nhóm chúng em gồm 5 thành viên xin báo cáo đồ án môn Điện toán đám mây với đề tài: **Triển khai ứng dụng quản lý công việc nGoal trên nền tảng Microsoft Azure**.
  >
  > Điểm khác biệt của đồ án này là toàn bộ hệ thống không chỉ chạy cục bộ mà đã được đóng gói Docker, triển khai **live công khai có chứng chỉ HTTPS thật** tại `23-100-91-186.sslip.io`, kèm endpoint kiểm tra sức khỏe `/health`, CI/CD, Terraform IaC và kết quả kiểm thử tải thực tế. Toàn bộ mã nguồn được quản lý sạch sẽ trên GitHub tại tag **`v1.1`**."
- 💡 **Hiểu bản chất:** Nhấn mạnh từ khóa **"tag `v1.1`"** (phiên bản phát hành ổn định, đã rà soát sạch secret).

---

## SLIDE 2 — Đối chiếu 7 chức năng tối thiểu *(Đỗ Thị Phương Linh · ~50s)*

- 🎯 **Mục tiêu:** Chứng minh ứng dụng đáp ứng **100% yêu cầu chức năng** đề bài + 2 hạng mục bổ sung bắt buộc.
- 👀 **Chỉ vào đâu:** Bảng 7 dòng bên trái (cột `Đạt` màu xanh), rồi chỉ sang ô xanh **"Bổ sung bắt buộc"** bên phải.
- 🗣️ **Lời nói mẫu:**
  > "Đề bài yêu cầu xây dựng và triển khai một ứng dụng quản lý công việc cá nhân lên cloud. Nhóm chọn mã nguồn mở **nGoal** (fork từ `quanq026/ngoal`, giấy phép `AGPL-3.0`) vì kiến trúc rất hiện đại: tách bạch hoàn toàn lớp Web (`Next.js 16`), API (`Bun + Elysia`), ORM (`Drizzle`) và DB (`PostgreSQL 17`).
  >
  > Như bảng đối chiếu trên màn hình, **cả 7 chức năng tối thiểu đều đạt**:
  > - Đăng ký/đăng nhập bảo mật qua **Better Auth** (hash mật khẩu, hỗ trợ Passkeys).
  > - Thêm, xem, sửa đầy đủ tên, mô tả, hạn chót, độ ưu tiên và xóa công việc qua **Kanban Board, Table View hoặc API**.
  > - Lọc công việc theo trạng thái (`Todo`, `In Progress`, `Done`), nhãn và độ ưu tiên.
  > - Toàn bộ dữ liệu lưu thật trong **PostgreSQL 17** gắn volume bền vững `postgres-data`.
  >
  > Đặc biệt ở ô bên phải, nhóm bổ sung **2 hạng mục bắt buộc** để phục vụ vận hành và chấm bài: endpoint **`GET /health`** kiểm tra DB thật (`SELECT 1`) và script **`scripts/seed-demo.ts`** chạy idempotent tạo sẵn **3 dự án (`CLD`, `DB`, `APP`), 25 task, 14 nhãn và 6 bình luận**."
- 💡 **Hiểu bản chất:** **Idempotent** nghĩa là chạy script `seed-demo.ts` 1 lần hay 5 lần đều chỉ ra đúng 1 bộ dữ liệu mẫu, **không bị nhân đôi task**.
- ❓ **Dễ bị hỏi:** *"Tại sao không tự code CRUD từ đầu?"* → *"Đề bài khuyến khích chọn ứng dụng mã nguồn mở phù hợp để tập trung trọng tâm vào đóng gói Docker, triển khai cloud, bảo mật, giám sát và kiểm chứng DB."*

---

## SLIDE 3 — Phân công vai trò nhóm *(Dương Thị Nga · ~30s)*

- 🎯 **Mục tiêu:** Cho thấy 5 thành viên chia đều trách nhiệm **20% mỗi người**, rõ người rõ việc.
- 👀 **Chỉ vào đâu:** Lướt nhanh qua 5 thẻ thành viên (`01` → `05`).
- 🗣️ **Lời nói mẫu:**
  > "Để triển khai trọn vẹn từ code lên hạ tầng cloud, nhóm chia rõ 5 mảng ngang nhau — mỗi bạn đóng góp 20%:
  > - Em (**Nga**): phụ trách Cloud/DevOps — thuê Azure VM, cấu hình NSG, Caddy HTTPS, Azure Monitor, Budget Alert và Terraform IaC.
  > - Bạn **Phương**: phụ trách GitHub Actions CI/CD, kiểm thử T1–T7, viết script Load Test và tổng hợp báo cáo PDF.
  > - Bạn **Bích**: phụ trách Backend/API (`apps/api`), endpoint `/health`, Dockerfile và bảo mật biến môi trường `.env`.
  > - Bạn **Thảo**: phụ trách PostgreSQL 17, Drizzle schema, thực nghiệm giao dịch, `EXPLAIN` và backup/restore.
  > - Bạn **Linh**: phụ trách Frontend (`apps/web`), dữ liệu mẫu, slide và kịch bản demo trực tiếp."

---

## SLIDE 4 — Kiến trúc triển khai trên Microsoft Azure *(Dương Thị Nga · ~1p15)*

- 🎯 **Mục tiêu:** Người nghe hiểu rõ **tại sao chọn Azure VM**, **có những thành phần nào**, và **1 request đi từ Internet vào DB như thế nào**.
- 👀 **Chỉ vào đâu:** Đi từ **trái → phải** trên sơ đồ `architecture.png`: Trình duyệt → `sslip.io` → Azure NSG → Caddy → Docker Compose (Web / API / DB / RustFS) → Volume.
- 🗣️ **Lời nói mẫu:**
  > "Đây là **trái tim của hệ thống** — sơ đồ kiến trúc triển khai thực tế tại region **`eastasia`**. Nhóm chọn `eastasia` vì gần Việt Nam nên độ trễ thấp, đồng thời có quota dòng máy **`Standard_B2als_v2`** (2 vCPU, 4 GB RAM, Ubuntu 24.04) trên gói **Azure for Students**.
  >
  > Thay vì tách thành nhiều dịch vụ PaaS đắt tiền vượt credit sinh viên, nhóm chọn mô hình **IaaS** gom toàn bộ **5 service vào Docker Compose** trên 1 máy ảo duy nhất. Em xin mô tả nhanh đường đi của 1 request:
  > 1. Người dùng truy cập `https://23-100-91-186.sslip.io`. Dịch vụ DNS miễn phí **`sslip.io`** phân giải thẳng tên miền về IP tĩnh `23.100.91.186` của VM — giúp có HTTPS thật mà **không cần mua tên miền riêng**.
  > 2. Gói tin đi qua tường lửa **Azure NSG (`vm-ngoalNSG`)**, chỉ cho phép cổng `80`, `443` và `22`.
  > 3. **Caddy** đóng vai trò **Reverse Proxy**, tự động xin & gia hạn chứng chỉ **Let's Encrypt**, giải mã HTTPS rồi chuyển tiếp nội bộ về **`ngoal-web-1` (`127.0.0.1:3001`)** hoặc **`ngoal-api-1` (`127.0.0.1:3010`)**.
  > 4. Khi thao tác dữ liệu, API dùng **Drizzle ORM** gọi xuống **PostgreSQL 17** (`:5432`) lưu trên **named volume `postgres-data`** — nên dù xóa container DB đi tạo lại dữ liệu vẫn còn nguyên. File đính kèm lưu ở **RustFS/MinIO** nội bộ cổng `9000`."
- 💡 **Hiểu bản chất:** `migrate` là container chạy 1 lần lúc khởi động để cập nhật cấu trúc bảng trước khi API nhận request.
- ❓ **Dễ bị hỏi:** *"Tại sao dùng Caddy thay vì Nginx?"* → *"Caddy tự động cấp & gia hạn chứng chỉ Let's Encrypt chỉ với 6 dòng `Caddyfile`, không phải cấu hình Certbot/cron thủ công."*

---

## SLIDE 5 — Bảo mật lớp mạng (NSG), Docker & Secret *(Nga + Bích · ~1p)*

- 🎯 **Mục tiêu:** Chứng minh nhóm áp dụng **phòng thủ theo chiều sâu (Defense in Depth)** và **trung thực về hạn chế thực tế**.
- 👀 **Chỉ vào đâu:** Ảnh **`vm-ngoalNSG`** bên trái (dòng `1000`, `1010`, `65500`) → khung vàng cảnh báo ở góc phải dưới.
- 🗣️ **Lời nói mẫu (Nga — 30s):**
  > "Ở lớp mạng bên ngoài, ảnh chụp thực tế từ **Azure Portal** cho thấy **`vm-ngoalNSG`** chỉ mở đúng 2 rule cho phép đi vào: **`80,443`** cho Web/HTTPS và **`22`** cho SSH. Rule cuối `65500 DenyAllInBound` **chặn sạch toàn bộ cổng còn lại** như `3001`, `3010`, `5432`, `9000`.
  >
  > Tuy nhiên nhóm ghi nhận rất thẳng thắn ở khung màu vàng: cổng **`22`** hiện đang để `Source: Any` để tiện SSH từ nhiều mạng Wi-Fi khi làm đồ án. Khi vận hành production thật, bắt buộc giới hạn `Source` về dải IP quản trị cố định hoặc dùng Azure Bastion/VPN."
- 🗣️ **Lời nói mẫu (Bích — 30s):**
  > "Ở lớp bên trong VM, nhóm khóa thêm 3 lớp nữa:
  > - **Bind `127.0.0.1`:** trong `docker-compose.yml`, Web (`3001`), API (`3010`) và Postgres (`5432`) đều bind về `127.0.0.1` (loopback) chứ không phải `0.0.0.0` — nghĩa là dù lỡ cấu hình sai NSG thì bên ngoài Internet vẫn không gọi thẳng vào được.
  > - **Quản lý secret:** toàn bộ `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY` chỉ nằm trong file `.env` trên VM. `.gitignore` chặn `.env`, `*.dump`, `*.pem`, `terraform.tfvars`, `*.tfstate*` — đã quét sạch **0 secret** trên Git trước khi đẩy `v1.1`.
  > - **Dockerfile multi-stage:** tách bước build khỏi image chạy cuối để giảm dung lượng và không để compiler/`npm` thừa trên server."
- ❓ **Dễ bị hỏi:** *"Quản trị DB bằng cách nào nếu chặn cổng 5432?"* → *"Dùng **SSH Tunnel** qua cổng `22` (mã hóa bằng SSH key) forward vào `127.0.0.1:5432` trên VM."*

---

## SLIDE 6 — Demo trực tiếp Web live & Endpoint `/health` *(Linh + Bích · ~1p15)*

- 🎯 **Mục tiêu:** Chứng minh **ứng dụng đang sống thật**, có HTTPS hợp lệ và healthcheck kiểm tra DB thật.
- 👀 **Chỉ vào đâu:** Ảnh trang `/login` bên trái → ảnh JSON `/health` bên phải.
- 🗣️ **Lời nói mẫu (Linh — 45s):**
  > "Đây là ảnh chụp trực tiếp trang đăng nhập trên hệ thống live tại `https://23-100-91-186.sslip.io/login` — có ổ khóa HTTPS hợp lệ do Let's Encrypt cấp qua Caddy.
  > *(Chuyển sang tab trình duyệt live nếu thầy/cô yêu cầu demo:)*
  > 1. Đăng nhập tài khoản `demo@ngoal.test` → hiện 3 dự án mẫu `CLD`, `DB`, `APP`.
  > 2. Tạo nhanh 1 task mới → chuyển trạng thái sang `In Progress` → dùng bộ lọc kiểm tra.
  > 3. Bấm `F5` tải lại trang để chứng minh dữ liệu được ghi thật xuống PostgreSQL."
- 🗣️ **Lời nói mẫu (Bích — 30s):**
  > "Ở góc phải là phản hồi thật của **`GET https://api.23-100-91-186.sslip.io/health`**. Điểm quan trọng là `/health` **không trả `ok` tĩnh**, mà mỗi lần gọi đều thực thi truy vấn thật **`SELECT 1`** xuống PostgreSQL. DB khỏe thì trả **`HTTP 200`** (`\"database\":\"ok\"`), DB mất kết nối thì trả **`HTTP 503`** để Docker healthcheck và reverse proxy biết ngay."
- ❓ **Dễ bị hỏi:** *"Nếu DB treo thì `/health` có làm app sập theo không?"* → *"Không, truy vấn được bọc trong `try/catch` nên chỉ trả `HTTP 503` báo unhealthy chứ không crash process."*

---

## SLIDE 7 — Kết quả kiểm thử T1–T7 & Log container *(Trần Thu Phương · ~45s)*

- 🎯 **Mục tiêu:** Xác nhận **toàn bộ 7 kịch bản kiểm thử sau triển khai (T1–T7) đều Đạt**, có bằng chứng thật.
- 👀 **Chỉ vào đâu:** Dòng **T4** (persistence), **T6** (invalid input) trong bảng, rồi chỉ xuống ảnh terminal **`api-logs-t7.png`**.
- 🗣️ **Lời nói mẫu:**
  > "Sau khi triển khai lên Azure, nhóm chạy đầy đủ 7 kịch bản kiểm thử **T1 đến T7** và **tất cả đều Đạt**. Em xin nhấn mạnh 3 bài test quan trọng nhất:
  > - **T4 (Tính bền vững dữ liệu):** nhóm cố tình chạy lệnh xóa và tạo lại container `ngoal-postgres-1`, nhưng nhờ named volume `postgres-data` nên toàn bộ dữ liệu 3 project, 25 task vẫn còn nguyên vẹn và `/health` vẫn trả `HTTP 200`.
  > - **T6 (Chịu lỗi đầu vào):** gửi email sai định dạng tới API đăng nhập → server bắt lỗi đúng, trả `HTTP 400 INVALID_EMAIL` và container vẫn `healthy`.
  > - **T7 (Xem log ứng dụng):** ảnh terminal phía dưới chạy trực tiếp qua SSH lệnh `docker compose logs --tail=30 api`, thấy rõ dòng `API running at http://localhost:3000` và các bản ghi warning thực tế từ `Better Auth` (`User not found`, `Invalid password`)."

---

## SLIDE 8 — Thực nghiệm Cloud Database *(Lê Phương Thảo · ~1p10)*

- 🎯 **Mục tiêu:** Chứng minh nhóm **hiểu và thực nghiệm thật các tính chất cốt lõi của PostgreSQL** trên cloud (toàn vẹn, giao dịch, tối ưu truy vấn, sao lưu/khôi phục).
- 👀 **Chỉ vào đâu:** 3 con số lớn ở trên (`418 KB` · `3,96 s` · `100%`) → lướt qua 4 dòng cuối trong bảng.
- 🗣️ **Lời nói mẫu:**
  > "Toàn bộ thực nghiệm Cloud Database được chạy trực tiếp trên **PostgreSQL 17.12** tại Azure VM thông qua **SSH Tunnel** từ IntelliJ IDEA (ping khoảng `220 ms`).
  > - **Ràng buộc toàn vẹn (`NOT NULL`):** khi cố chèn một dự án có tên `NULL`, PostgreSQL từ chối ngay với lỗi `violates not-null constraint` → dữ liệu rác không thể lọt vào DB.
  > - **Giao dịch (`Transaction ROLLBACK`):** trong phiên `BEGIN`, nhóm cập nhật độ ưu tiên task từ `'high'` sang `'low'`, kiểm tra thấy đã đổi tạm, nhưng khi gọi **`ROLLBACK`** thì giá trị quay lại đúng **`'high'`** — chứng minh tính nguyên tử (**Atomicity** trong ACID).
  > - **Kế hoạch thực thi (`EXPLAIN`):** truy vấn các task quá hạn (`due_date < CURRENT_DATE`) cho ra **`Seq Scan (cost=0.00..13.75)`**. Điều này hoàn toàn hợp lý vì bảng `issue` chỉ có **25 dòng** (nằm gọn trong 1 trang đĩa); quét tuần tự còn nhanh hơn phải nhảy qua B-Tree index. Khi dữ liệu lên hàng chục nghìn dòng thì thêm index trên `due_date` mới có lợi.
  > - **Backup & Restore:** chạy `pg_dump -Fc` xuất file **`418 KB`**, khôi phục sang DB `ngoal_restore` tổng mất **`3,96 giây`**, đối chiếu 4 bảng (`user=2`, `project=4`, `issue=25`, `label=14`) **khớp 100%**."
- ❓ **Dễ bị hỏi:** *"Sao lưu vậy đã đạt chuẩn production chưa?"* → *"Chưa đủ 100% vì mới thử khôi phục trong cùng 1 cluster trên VM. Production thật cần lưu bản dump mã hóa **off-site** (sang Azure Blob Storage khác region theo nguyên tắc 3-2-1)."*

---

## SLIDE 9 — Kiểm thử tải HTTPS (Load Testing) *(Trần Thu Phương · ~55s)*

- 🎯 **Mục tiêu:** Giải thích được **tại sao API nhanh gấp ~25 lần Web SSR** và **tìm ra đúng điểm nghẽn (bottleneck)** của hệ thống.
- 👀 **Chỉ vào đâu:** 4 thẻ KPI trên (`296,88` · `76,7 ms` · `11,91` · `0,00%`) → biểu đồ cột native so sánh cột xanh nhạt (`/health`) và xanh đậm (`/login`).
- 🗣️ **Lời nói mẫu:**
  > "Đây là hạng mục điểm cộng **Load Testing**. Nhóm viết script `scripts/load-test.ts` bắn thẳng qua HTTPS từ ngoài vào hệ thống live trên `Standard_B2als_v2`, tổng cộng **4.595 request đều 0% lỗi**.
  >
  > Có một sự chênh lệch rất thú vị trên biểu đồ:
  > - **`GET /health` (20 VUs):** đạt gần **`297 req/s`**, độ trễ **`p95 = 76,7 ms`** — rất nhanh vì chỉ là JSON nhẹ qua runtime **Bun + Elysia** kèm câu `SELECT 1`.
  > - **`GET /login` (10 VUs):** đạt **`11,91 req/s`**, độ trễ **`p95 = 1,22 giây`**. Lý do là trang `/login` chạy **Next.js 16 SSR** phải render cả cây React HTML phía server trên 2 vCPU, tốn CPU hơn rất nhiều so với trả JSON.
  >
  > *(Nhấn ý ăn điểm:)* Vì sao nhóm dùng **`p95` và `p99`** thay vì chỉ xem `Avg`? Vì `Avg` bị che khuất bởi các request chậm bất thường (`tail latency`), còn `p95 = 76,7 ms` cam kết **95% người dùng** nhận phản hồi trong vòng 76,7 ms. Nếu traffic tăng mạnh, điểm nghẽn đầu tiên nằm ở Web SSR → giải pháp là đặt CDN/cache phía trước trang tĩnh và tách riêng Web/API scale ngang."

---

## SLIDE 10 — CI/CD GitHub Actions & Terraform IaC *(Trần Thu Phương · ~40s)*

- 🎯 **Mục tiêu:** Cho thấy hệ thống không chỉ chạy tay mà đã có nền tảng **tự động hóa (CI/CD + IaC)**.
- 👀 **Chỉ vào đâu:** Ảnh tab GitHub Actions bên trái → khung thông tin `infra/` bên phải.
- 🗣️ **Lời nói mẫu:**
  > "Để tránh lỗi thao tác tay khi cập nhật code hoặc dựng lại hạ tầng, nhóm tích hợp 2 công cụ tự động hóa:
  > - **GitHub Actions (`ci.yml`, `deploy.yml`):** tự động kiểm tra code, build Docker image và đẩy lên GHCR mỗi khi có thay đổi.
  > - **Terraform IaC (`infra/`):** khai báo toàn bộ Resource Group, VNet/Subnet, NSG, Public IP và VM `Standard_B2als_v2` bằng mã `.tf`, chặn sẵn `terraform.tfvars` và `*.tfstate*` trong `.gitignore`. *(Lưu ý trung thực: máy Windows cá nhân hiện chưa cài `terraform` CLI nên nhóm đã ghi sẵn lệnh `terraform init -backend=false && terraform validate` trong `docs/test-results.md` để chạy lại khi cần.)*"

---

## SLIDE 11 — Giám sát Azure Monitor Metrics *(Dương Thị Nga · ~40s)*

- 🎯 **Mục tiêu:** Chứng minh cấu hình `Standard_B2als_v2` là **chọn đúng cỡ (right-sized)** và **không bị memory leak**.
- 👀 **Chỉ vào đâu:** Đỉnh nhọn lúc ~18:00 trên cả 3 biểu đồ → đường phẳng ổn định suốt đêm → 3 thẻ KPI bên phải.
- 🗣️ **Lời nói mẫu:**
  > "Đây là **3 biểu đồ thật lấy từ Azure Monitor Metrics** của `vm-ngoal`:
  > - Đỉnh nhọn duy nhất quanh **18:00** (CPU lên ~45%, RAM trống tụt tạm xuống gần 0, Network In vọt lên ~950 MiB) chính là lúc nhóm **pull/build Docker image và khởi động 5 container**.
  > - Ngay sau đó suốt từ tối đến rạng sáng, cả 3 đường đều **phẳng và ổn định tuyệt đối**: **CPU trung bình `2,69%`**, **RAM trống `2,6 GiB / 3,8 GiB`** (chỉ dùng ~1,1–1,2 GiB), tổng `Network In` = **`1,1 GiB`** và `Network Out` = **`136,1 MiB`**.
  > - Điều này chứng minh **không có rò rỉ bộ nhớ (memory leak)** và chọn `Standard_B2als_v2` là hoàn toàn vừa vặn với chi phí."

---

## SLIDE 12 — Dự toán chi phí 1 tháng & Budget Alert *(Trần Thu Phương · ~40s)*

- 🎯 **Mục tiêu:** Chứng minh nhóm **quản lý tài chính đám mây bài bản** (biết tốn bao nhiêu, có cảnh báo, biết cách dọn sạch).
- 👀 **Chỉ vào đâu:** Ảnh Budget Alert `ngoal-monthly` bên trái → dòng tổng `~$33–$40/tháng` bên phải → ô lệnh `az group delete`.
- 🗣️ **Lời nói mẫu:**
  > "Giả định chạy liên tục **24/7 (`730 giờ/tháng`)** tại region `eastasia`, tổng chi phí rơi vào khoảng **`$33 đến $40/tháng`** — trong đó VM chiếm phần lớn (~`$27–$31`), OS Disk 30 GB ~`$2,40`, Static Public IP ~`$3,65`, băng thông ngoài ~`$0–$3`.
  >
  > Thực tế nhóm đang dùng credit miễn phí **Azure for Students**, và để không bao giờ bị trừ lố credit, nhóm đã tạo sẵn **Budget Alert `ngoal-monthly`** (`$40/tháng`) tự gửi email cảnh báo về `24110255@st.vju.ac.vn` ở ngưỡng **50% (`$20`)** và **80% (`$32`)**. Sau khi chấm điểm xong, nhóm chỉ cần chạy đúng **1 lệnh `az group delete --name rg-ngoal-cloud --yes --no-wait`** là dọn sạch toàn bộ tài nguyên."

---

## SLIDE 13 — Tổng kết & Q&A *(Trần Thu Phương · ~20s)*

- 🎯 **Mục tiêu:** Khép lại gọn gàng, để lại 4 con số ấn tượng nhất trên màn hình khi giảng viên đặt câu hỏi.
- 👀 **Chỉ vào đâu:** 4 thẻ số (`T1–T7` · `296,88 RPS` · `418 KB / 3,96s` · `Tag v1.1`).
- 🗣️ **Lời nói mẫu:**
  > "Tóm lại, nhóm đã hoàn thành trọn vẹn từ đóng gói Docker, triển khai live có HTTPS trên Azure, vượt qua đủ **T1–T7**, kiểm chứng backup/restore khớp **100%**, đo tải API đạt gần **300 req/s (0% lỗi)**, có **CI/CD, Terraform IaC, Azure Monitor và Budget Alert**.
  >
  > Nhóm xin chân thành cảm ơn thầy/cô và các bạn đã lắng nghe. Chúng em rất mong nhận được góp ý và sẵn sàng demo trực tiếp ạ!"

---

## Đọc thêm trước khi lên lớp
- Kiến trúc chi tiết 4 lớp, 4 luồng request & Port Map: [`giai-thich-kien-truc-architecture.md`](giai-thich-kien-truc-architecture.md)
- 14 định nghĩa, trade-off & Top 15 câu hỏi phản biện: [`cam-nang-luan-giai-va-qa.md`](cam-nang-luan-giai-va-qa.md)
