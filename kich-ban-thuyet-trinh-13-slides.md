# Kịch bản Thuyết trình Chi tiết — Đồ án nGoal trên Microsoft Azure (13 Slide)

Tài liệu này cung cấp lời diễn giải chuyên sâu cho từng slide trong bộ trình chiếu `slide.pptx`. Mỗi slide trình bày rõ: trọng tâm nội dung, lời diễn giải đầy đủ (giải thích bản chất kỹ thuật và lý do lựa chọn), các điểm kỹ thuật người nói cần nắm vững và câu hỏi phản biện thường gặp. Các thành viên có thể tự rút gọn câu chữ cho phù hợp phong cách cá nhân và thời lượng được giao.

- Thời lượng khuyến nghị: 9–11 phút (có thể rút gọn còn 7 phút bằng cách lược bớt các ví dụ phụ).
- Hệ thống minh chứng: `https://23-100-91-186.sslip.io` | API: `https://api.23-100-91-186.sslip.io/health` | Repository: `https://github.com/DuongNga13/nGoal` (tag `v1.1`).

## Phân công trình bày

| Thứ tự | Thành viên | MSSV | Slide phụ trách | Phạm vi kỹ thuật |
| :---: | --- | :---: | :---: | --- |
| 1 | Dương Thị Nga | 24110255 | 1, 3, 4, 5, 11 | Hạ tầng Azure, mạng NSG, Caddy HTTPS, giám sát Metrics |
| 2 | Đỗ Thị Phương Linh | 24110319 | 2, 6 (phần Web) | Yêu cầu chức năng và demo trực tiếp giao diện Web |
| 3 | Phùng Thị Ngọc Bích | 24110381 | 5 (phần Docker/secret), 6 (phần API) | Đóng gói multi-stage, `/health`, bảo mật cấu hình |
| 4 | Lê Phương Thảo | 24110912 | 8 | PostgreSQL 17.12, SSH Tunnel, giao dịch, EXPLAIN, sao lưu |
| 5 | Trần Thu Phương | 24110261 | 7, 9, 10, 12, 13 | Kiểm thử T1–T7, kiểm thử tải, CI/CD, IaC, chi phí |

---

## Slide 1 — Trang bìa

**Người trình bày:** Dương Thị Nga | **Thời lượng:** khoảng 30 giây

### Trọng tâm cần làm rõ
Xác lập ngay từ đầu rằng đây là một hệ thống đã được triển khai thực tế trên hạ tầng đám mây công khai có HTTPS hợp lệ, không dừng lại ở môi trường chạy thử cục bộ.

### Nội dung diễn giải chi tiết
Nhóm xin kính chào thầy cô và các bạn. Hôm nay nhóm trình bày báo cáo đồ án học phần Điện toán đám mây với đề tài triển khai ứng dụng quản lý công việc mã nguồn mở nGoal trên nền tảng Microsoft Azure.

Toàn bộ hệ thống hiện đang vận hành công khai với chứng chỉ HTTPS hợp lệ tại địa chỉ `23-100-91-186.sslip.io`, dịch vụ API và endpoint kiểm tra sức khỏe đặt tại `api.23-100-91-186.sslip.io/health`. Phiên bản mã nguồn và tài liệu triển khai đã được đóng băng và gắn tag `v1.1` trên GitHub. Trong phần trình bày, nhóm sẽ đi từ bài toán, kiến trúc thực tế, các lớp bảo mật, kết quả kiểm thử chức năng và cơ sở dữ liệu, số liệu kiểm thử tải cho đến giám sát tài nguyên và quản trị chi phí.

### Điểm kỹ thuật cần nắm vững
- Tag `v1.1` đánh dấu bản phát hành ổn định, đã rà soát không chứa thông tin bí mật (`.env`, private key, file dump, state Terraform).

---

## Slide 2 — Đối chiếu 7 chức năng tối thiểu

**Người trình bày:** Đỗ Thị Phương Linh | **Thời lượng:** khoảng 50 giây

### Trọng tâm cần làm rõ
Chứng minh ứng dụng đáp ứng đầy đủ cả 7 chức năng tối thiểu của đề bài và 2 hạng mục bổ sung bắt buộc phục vụ vận hành, kiểm chứng.

### Nội dung diễn giải chi tiết
Mục tiêu của bài toán là đưa một ứng dụng quản lý công việc cá nhân lên nền tảng đám mây công khai theo đúng quy trình kỹ thuật: đóng gói container, kết nối cơ sở dữ liệu bền vững, quản lý biến môi trường bí mật, thiết lập HTTPS, giám sát và kiểm soát chi phí. Nhóm lựa chọn mã nguồn mở nGoal (fork từ `quanq026/ngoal`, giấy phép `AGPL-3.0-only`) vì cấu trúc hiện đại và phân tách rõ giữa lớp giao diện Next.js 16, lớp API Bun kết hợp Elysia, Drizzle ORM và PostgreSQL 17.

Đối chiếu với 7 yêu cầu tối thiểu trên bảng:
1. Đăng ký và đăng nhập được xử lý bởi Better Auth với cơ chế băm mật khẩu và hỗ trợ Passkeys.
2. Thêm công việc mới thực hiện qua bảng Kanban, dạng bảng hoặc trực tiếp qua REST API.
3. Xem danh sách hỗ trợ nhiều góc nhìn gồm Kanban, Table View, Saved Views và Dashboard.
4. Cập nhật đầy đủ tiêu đề, mô tả, thời hạn, độ ưu tiên và trạng thái.
5. Xóa công việc kèm bước xác nhận và đồng bộ ngay xuống cơ sở dữ liệu.
6. Lọc theo trạng thái hoàn thành (`Todo`, `In Progress`, `Done`), nhãn và độ ưu tiên.
7. Lưu trữ bền vững trong PostgreSQL 17 gắn với named volume `postgres-data`.

Ngoài ra, nhóm bổ sung hai hạng mục bắt buộc: endpoint `GET /health` thực thi truy vấn `SELECT 1` trực tiếp xuống PostgreSQL, và script `scripts/seed-demo.ts` chạy theo cơ chế idempotent để khởi tạo sẵn dữ liệu mẫu gồm 3 dự án (`CLD`, `DB`, `APP`), 25 công việc, 14 nhãn và 6 bình luận phục vụ công tác đánh giá.

### Điểm kỹ thuật cần nắm vững
- Tính idempotent đảm bảo việc chạy lại script tạo dữ liệu mẫu nhiều lần không sinh ra các bản ghi trùng lặp.

### Câu hỏi phản biện thường gặp
- *Vì sao nhóm chọn mã nguồn mở thay vì tự lập trình CRUD?* Đề bài cho phép sử dụng ứng dụng mã nguồn mở phù hợp nhằm tập trung đánh giá năng lực đóng gói Docker, triển khai cloud, bảo mật, giám sát, kiểm thử và quản trị cơ sở dữ liệu.

---

## Slide 3 — Phân công vai trò nhóm

**Người trình bày:** Dương Thị Nga | **Thời lượng:** khoảng 30 giây

### Trọng tâm cần làm rõ
Thể hiện sự phân chia trách nhiệm rõ ràng, cân bằng 20% mỗi thành viên và bao quát trọn vẹn vòng đời triển khai một hệ thống đám mây.

### Nội dung diễn giải chi tiết
Nhóm gồm 5 thành viên, phân công đồng đều 20% theo chuyên môn: Dương Thị Nga phụ trách hạ tầng Azure, tường lửa NSG, Caddy HTTPS, giám sát Metrics, quản trị ngân sách và Terraform IaC; Trần Thu Phương phụ trách pipeline GitHub Actions CI/CD, thực thi kiểm thử T1–T7, viết kịch bản kiểm thử tải và tổng hợp báo cáo; Phùng Thị Ngọc Bích phụ trách lớp Backend/API, endpoint `/health`, đóng gói Dockerfile và bảo mật biến môi trường; Lê Phương Thảo phụ trách cơ sở dữ liệu PostgreSQL 17, Drizzle schema, thực nghiệm giao dịch, kế hoạch thực thi và sao lưu/khôi phục; Đỗ Thị Phương Linh phụ trách giao diện Frontend, khởi tạo dữ liệu mẫu, thiết kế slide và demo trực tiếp.

---

## Slide 4 — Kiến trúc triển khai trên Microsoft Azure

**Người trình bày:** Dương Thị Nga | **Thời lượng:** khoảng 1 phút 15 giây

### Trọng tâm cần làm rõ
Giải thích được lý do lựa chọn mô hình IaaS tại region `eastasia`, vai trò của từng dịch vụ và hành trình đầy đủ của một yêu cầu HTTP/HTTPS từ người dùng tới cơ sở dữ liệu.

### Nội dung diễn giải chi tiết
Hệ thống được triển khai tại region `eastasia` của Microsoft Azure. Lý do lựa chọn gồm hai yếu tố thực tế: khoảng cách địa lý gần Việt Nam cho độ trễ mạng thấp, và khả dụng quota máy ảo `Standard_B2als_v2` (2 vCPU, 4 GB RAM, Ubuntu 24.04) trên gói Azure for Students. Thay vì tách rời nhiều dịch vụ PaaS dễ làm phát sinh chi phí vượt hạn mức credit sinh viên, nhóm lựa chọn mô hình IaaS và gom toàn bộ 5 dịch vụ vào Docker Compose trên một máy ảo duy nhất.

Đường đi của một yêu cầu diễn ra theo trình tự sau:
1. Người dùng truy cập `https://23-100-91-186.sslip.io`. Dịch vụ DNS miễn phí `sslip.io` phân giải tên miền chứa IP trực tiếp về địa chỉ tĩnh `23.100.91.186`. Giải pháp này giúp có tên miền hợp lệ để đăng ký chứng chỉ TLS mà không cần mua tên miền thương mại.
2. Lưu lượng đi qua nhóm bảo mật mạng Azure NSG (`vm-ngoalNSG`). Chỉ các cổng `80`, `443` và `22` được phép đi vào; mọi cổng khác bị chặn ngay ở biên mạng.
3. Caddy chạy trên máy chủ đóng vai trò reverse proxy và thực hiện TLS termination. Caddy tự động xin, lưu trữ và gia hạn chứng chỉ Let's Encrypt, sau đó giải mã HTTPS và chuyển tiếp lưu lượng nội bộ tới `ngoal-web-1` (`127.0.0.1:3001`) hoặc `ngoal-api-1` (`127.0.0.1:3010`).
4. Dịch vụ `migrate` chạy một lần khi khởi động để đồng bộ cấu trúc bảng Drizzle ORM trước khi API mở nhận request. Khi thao tác dữ liệu, API truy vấn PostgreSQL 17 qua cổng `5432` nội bộ; toàn bộ dữ liệu được lưu trên named volume `postgres-data` nằm độc lập trên đĩa máy chủ. Các tệp đính kèm được lưu vào RustFS (tương thích giao thức S3/MinIO) ở cổng `9000` chỉ nội bộ container truy cập được.

### Điểm kỹ thuật cần nắm vững
- Lý do chọn Caddy thay cho Nginx: cấu hình tối giản (6 dòng trong `deploy/Caddyfile`), tự động xử lý chứng chỉ Let's Encrypt mà không cần cài đặt Certbot và cron gia hạn thủ công.
- Lý do chọn Docker Compose thay cho Kubernetes: quy mô đồ án gồm 1 ứng dụng web và 1 cơ sở dữ liệu; triển khai AKS sẽ làm tăng đáng kể chi phí và độ phức tạp vận hành không cần thiết.

### Câu hỏi phản biện thường gặp
- *Nếu container ứng dụng dừng hoặc VM khởi động lại thì hệ thống có tự phục hồi không?* Có. Các dịch vụ Compose sử dụng chính sách `restart` phù hợp và Caddy chạy dạng dịch vụ hệ thống (`systemd`) trên Ubuntu nên sẽ tự khởi chạy lại khi máy ảo boot.

---

## Slide 5 — Bảo mật lớp mạng (NSG), Docker và Quản lý Secret

**Người trình bày:** Dương Thị Nga (lớp mạng NSG) và Phùng Thị Ngọc Bích (lớp ứng dụng, Docker và secret) | **Thời lượng:** khoảng 1 phút

### Trọng tâm cần làm rõ
Làm rõ nguyên tắc phòng thủ theo chiều sâu (Defense in Depth) ở cả biên mạng Azure lẫn bên trong máy chủ, đồng thời thẳng thắn nêu hạn chế hiện tại của quy tắc SSH.

### Nội dung diễn giải chi tiết
**Phần lớp mạng (Dương Thị Nga):**
Ảnh chụp thực tế từ Azure Portal cho thấy `vm-ngoalNSG` chỉ áp dụng hai quy tắc cho phép đi vào: ưu tiên `1000` mở cổng `22` (TCP) cho SSH và ưu tiên `1010` mở cổng `80,443` cho Web/HTTPS. Quy tắc mặc định `65500 DenyAllInBound` chặn toàn bộ các cổng còn lại như `3001`, `3010`, `5432`, `9000` và `9001`. Nhóm ghi nhận rõ hạn chế thực tế là cổng `22` hiện đang đặt `Source: Any` để thuận tiện kết nối từ nhiều mạng khác nhau trong quá trình phát triển và chấm bài; trong môi trường vận hành chính thức, quy tắc này cần được thu hẹp về dải IP quản trị cố định hoặc thay thế bằng Azure Bastion/VPN.

**Phần lớp bên trong máy chủ (Phùng Thị Ngọc Bích):**
Bên trong VM, nhóm bổ sung ba lớp bảo vệ:
1. Khóa binding về loopback (`127.0.0.1`): trong `docker-compose.yml`, các cổng Web (`3001`), API (`3010`) và PostgreSQL (`5432`) không còn lắng nghe trên `0.0.0.0`. Nhờ đó, ngay cả khi cấu hình nhầm NSG, bên ngoài Internet vẫn không thể kết nối trực tiếp vào dịch vụ nội bộ.
2. Quản lý biến môi trường bí mật: toàn bộ giá trị nhạy cảm như `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY` chỉ lưu trong tệp `.env` trên máy chủ Azure. Tệp `.gitignore` chặn `.env`, `*.dump`, `*.pem`, `terraform.tfvars` và `*.tfstate*`. Quá trình rà soát trước khi phát hành tag `v1.1` xác nhận không có thông tin bí mật nào nằm trong lịch sử Git.
3. Đóng gói Docker multi-stage: tách rời giai đoạn biên dịch khỏi image chạy cuối (`apps/api/Dockerfile` trên Alpine 3.23 + Bun kèm `postgresql18-client`; `apps/web/Dockerfile` xuất bản Next.js `standalone` trên `node:24-alpine` đã loại bỏ `npm`/`corepack` thừa) để giảm kích thước và bề mặt tấn công.

### Điểm kỹ thuật cần nắm vững
- Role mặc định `ngoal` do image `postgres:17-alpine` khởi tạo đang mang quyền superuser (`rolsuper = t`). Trong môi trường production, cần tạo thêm role ứng dụng ít quyền (`app_user`, chỉ cấp `SELECT/INSERT/UPDATE/DELETE`).

### Câu hỏi phản biện thường gặp
- *Quản trị PostgreSQL từ xa bằng cách nào khi cổng 5432 bị chặn hoàn toàn?* Thiết lập đường hầm SSH (SSH Tunnel) qua cổng `22` được xác thực bằng khóa SSH, ánh xạ cổng trên máy cá nhân về `127.0.0.1:5432` của máy ảo.

---

## Slide 6 — Demo trực tiếp Web live và Endpoint `/health`

**Người trình bày:** Đỗ Thị Phương Linh (Web) và Phùng Thị Ngọc Bích (API `/health`) | **Thời lượng:** khoảng 1 phút 15 giây

### Trọng tâm cần làm rõ
Xác minh ứng dụng đang hoạt động công khai qua HTTPS hợp lệ và endpoint sức khỏe kiểm tra kết nối cơ sở dữ liệu thực tế thay vì trả phản hồi tĩnh.

### Nội dung diễn giải chi tiết
**Phần giao diện Web (Đỗ Thị Phương Linh):**
Hình bên trái ghi nhận giao diện đăng nhập đang hoạt động tại `https://23-100-91-186.sslip.io/login` với chứng chỉ TLS do Let's Encrypt cấp thông qua Caddy. Khi thực hiện demo trực tiếp, nhóm thao tác tuần tự ba bước ngắn: đăng nhập tài khoản `demo@ngoal.test` để hiển thị ba dự án mẫu (`CLD`, `DB`, `APP`); tạo một công việc mới và cập nhật trạng thái sang `In Progress` kết hợp bộ lọc; cuối cùng tải lại trang để chứng minh dữ liệu đã được ghi thật vào PostgreSQL.

**Phần API `/health` (Phùng Thị Ngọc Bích):**
Hình bên phải là phản hồi JSON thực tế của `GET https://api.23-100-91-186.sslip.io/health`. Khác với một route trả chuỗi `ok` tĩnh, endpoint này thực thi trực tiếp câu lệnh `SELECT 1` xuống PostgreSQL trong khối `try/catch`. Khi cơ sở dữ liệu hoạt động bình thường, API trả về mã `HTTP 200 OK` kèm `"database":"ok"`. Khi mất kết nối hoặc phát sinh lỗi DB, API trả về mã `HTTP 503` mà không làm dừng tiến trình, giúp Docker healthcheck và reverse proxy nhận diện đúng trạng thái dịch vụ.

---

## Slide 7 — Kết quả kiểm thử T1–T7 và Log container

**Người trình bày:** Trần Thu Phương | **Thời lượng:** khoảng 45 giây

### Trọng tâm cần làm rõ
Chứng minh toàn bộ 7 kịch bản kiểm thử sau triển khai (T1–T7) đều đạt với bằng chứng đo trực tiếp trên hệ thống live.

### Nội dung diễn giải chi tiết
Sau khi triển khai hoàn tất, nhóm thực thi đầy đủ bộ 7 kịch bản kiểm thử từ T1 đến T7 và tất cả đều đạt kết quả mong đợi. Ba kịch bản có giá trị kiểm chứng vận hành cao nhất gồm:
- T4 (Tính bền vững dữ liệu): nhóm xóa và tạo lại container `ngoal-postgres-1`; nhờ sử dụng named volume `postgres-data`, toàn bộ 3 dự án, 25 công việc, 14 nhãn và 6 bình luận đều được giữ nguyên và `/health` tiếp tục trả `HTTP 200`.
- T6 (Xử lý dữ liệu không hợp lệ): gửi yêu cầu đăng nhập với email sai định dạng tới API, hệ thống phản hồi đúng `HTTP 400` với mã lỗi `INVALID_EMAIL` và container vẫn duy trì trạng thái `healthy`.
- T7 (Truy xuất log ứng dụng): ảnh chụp terminal phía dưới là kết quả chạy trực tiếp lệnh `docker compose logs --tail=30 api` thông qua SSH, hiển thị rõ dòng khởi động `API running at http://localhost:3000` và các bản ghi cảnh báo xác thực thực tế của Better Auth (`User not found`, `Invalid password`).

---

## Slide 8 — Thực nghiệm Cloud Database (PostgreSQL 17.12)

**Người trình bày:** Lê Phương Thảo | **Thời lượng:** khoảng 1 phút 10 giây

### Trọng tâm cần làm rõ
Trình bày kết quả kiểm chứng thực tế bốn thuộc tính nền tảng của hệ quản trị cơ sở dữ liệu trên đám mây: toàn vẹn dữ liệu, giao dịch nguyên tử, kế hoạch thực thi và quy trình sao lưu/khôi phục.

### Nội dung diễn giải chi tiết
Toàn bộ các phép thử cơ sở dữ liệu được chạy trực tiếp trên PostgreSQL `17.12` tại máy ảo Azure thông qua SSH Tunnel từ IntelliJ IDEA Ultimate với độ trễ ping trung bình khoảng `220 ms`.

1. Kiểm tra hoạt động kết nối (`pg_stat_activity`): ghi nhận `1` phiên hoạt động (`active`), `16` phiên nhàn rỗi (`idle`) và `5` tiến trình nền.
2. Ràng buộc toàn vẹn (`NOT NULL`): khi thực hiện chèn một dự án có cột `name` mang giá trị `NULL`, PostgreSQL từ chối với lỗi `violates not-null constraint`, đảm bảo dữ liệu không hợp lệ không được lưu trữ.
3. Giao dịch (`Transaction ROLLBACK`): mở giao dịch bằng `BEGIN`, cập nhật trường `priority` của một công việc từ `'high'` sang `'low'`, xác nhận thay đổi tạm thời trong phiên, sau đó thực thi `ROLLBACK`. Truy vấn kiểm tra lại cho kết quả quay về đúng giá trị ban đầu `'high'`, minh chứng tính nguyên tử (Atomicity).
4. Kế hoạch thực thi (`EXPLAIN`): truy vấn lọc các công việc quá hạn (`due_date < CURRENT_DATE`) sử dụng `Seq Scan` với chi phí ước lượng `0.00..13.75`. Đây là lựa chọn tối ưu của bộ lập lịch PostgreSQL vì bảng `issue` chỉ có `25` dòng và nằm trọn trong một trang đĩa; quét tuần tự nhanh hơn việc đọc thêm cấu trúc B-Tree index. Khi dữ liệu tăng lên hàng chục nghìn dòng, việc đánh index trên `due_date` mới phát huy tác dụng.
5. Sao lưu và khôi phục (`pg_dump`/`pg_restore`): xuất bản dump định dạng custom (`-Fc`) có dung lượng `418 KB`, khôi phục sang cơ sở dữ liệu độc lập `ngoal_restore` với tổng thời gian `3,96 giây`. Đối chiếu số lượng bản ghi trên cả bốn bảng (`user=2`, `project=4`, `issue=25`, `label=14`) cho kết quả khớp 100%.

### Điểm kỹ thuật cần nắm vững
- Giới hạn hiện tại: phép thử sao lưu/khôi phục được tiến hành giữa hai database trong cùng một cluster trên VM. Khi vận hành chính thức, bản dump mã hóa cần được đồng bộ tự động ra vùng lưu trữ tách biệt (ví dụ Azure Blob Storage khác region).

---

## Slide 9 — Kiểm thử tải HTTPS (Load Testing)

**Người trình bày:** Trần Thu Phương | **Thời lượng:** khoảng 55 giây

### Trọng tâm cần làm rõ
Giải thích ý nghĩa của các chỉ số throughput (`RPS`) và phân vị độ trễ (`p95`, `p99`), lý giải sự khác biệt hiệu năng giữa API JSON và trang Web SSR, đồng thời xác định đúng điểm nghẽn mở rộng.

### Nội dung diễn giải chi tiết
Để đánh giá khả năng chịu tải thực tế qua HTTPS, nhóm xây dựng kịch bản `scripts/load-test.ts` gửi tổng cộng `4.595` yêu cầu trực tiếp vào hệ thống đang vận hành trên máy ảo `Standard_B2als_v2`. Cả hai bài thử đều đạt tỷ lệ lỗi `0,00%`.

Biểu đồ cột so sánh cho thấy sự chênh lệch rõ rệt giữa hai tầng:
- Với `GET /health` (20 người dùng đồng thời trong 15,06 giây): hệ thống xử lý `4.470` yêu cầu, đạt `296,88 req/s`, độ trễ trung bình `67,3 ms`, `p50 = 64,2 ms`, `p95 = 76,7 ms` và `p99 = 132,0 ms`. Con số này cao nhờ runtime Bun + Elysia nhẹ và truy vấn `SELECT 1` rất nhanh.
- Với `GET /login` (10 người dùng đồng thời trong 10,49 giây): hệ thống xử lý `125` yêu cầu, đạt `11,91 req/s`, độ trễ trung bình `820,9 ms`, `p95 = 1.223,2 ms` và `p99 = 1.528,7 ms`. Nguyên nhân là trang `/login` sử dụng cơ chế Server-Side Rendering của Next.js 16, đòi hỏi máy chủ phải dựng toàn bộ cây React thành HTML trên 2 vCPU cho mỗi yêu cầu.

### Điểm kỹ thuật cần nắm vững
- Lý do phân tích bằng `p95`/`p99` thay vì chỉ dùng giá trị trung bình (`Avg`): giá trị trung bình có thể bị che khuất bởi các yêu cầu chậm cục bộ (tail latency). Mức `p95 = 76,7 ms` cho phép khẳng định 95% yêu cầu thực tế phản hồi trong vòng 76,7 ms trở xuống.
- Khi lưu lượng người dùng tăng mạnh, điểm nghẽn đầu tiên nằm ở CPU xử lý SSR của container Web. Hướng khắc phục là bổ sung CDN/cache phía trước trang tĩnh và tách riêng hai dịch vụ Web, API để mở rộng ngang độc lập.

---

## Slide 10 — CI/CD GitHub Actions và Terraform IaC

**Người trình bày:** Trần Thu Phương | **Thời lượng:** khoảng 40 giây

### Trọng tâm cần làm rõ
Trình bày cách nhóm áp dụng tự động hóa cho cả quy trình phát hành phần mềm (CI/CD) lẫn việc khai báo hạ tầng dưới dạng mã (Infrastructure as Code).

### Nội dung diễn giải chi tiết
Nhằm giảm thiểu sai sót do thao tác thủ công, kho mã nguồn `DuongNga13/nGoal` tích hợp hai thành phần tự động hóa:
- Pipeline GitHub Actions (`ci.yml` và `deploy.yml`): tự động kiểm tra chất lượng mã nguồn, đóng gói Docker image và đẩy image lên GitHub Container Registry (GHCR).
- Hạ tầng dưới dạng mã Terraform (`infra/`): khai báo toàn bộ tài nguyên Azure gồm Resource Group, VNet/Subnet, NSG, Static Public IP và máy ảo `Standard_B2als_v2` qua các tệp `main.tf`, `variables.tf`, `outputs.tf` cùng tệp mẫu `terraform.tfvars.example`. Các tệp chứa biến thật và trạng thái (`terraform.tfvars`, `*.tfstate*`) đã được chặn trong `.gitignore`.

Nhóm ghi nhận trung thực rằng máy trạm Windows hiện chưa cài đặt `terraform` CLI nên bước `terraform init -backend=false` và `terraform validate` chưa thể thực thi trực tiếp; hướng dẫn kiểm chứng đã được lưu rõ trong `docs/test-results.md`.

---

## Slide 11 — Giám sát Azure Monitor Metrics

**Người trình bày:** Dương Thị Nga | **Thời lượng:** khoảng 40 giây

### Trọng tâm cần làm rõ
Sử dụng dữ liệu đo thực tế từ Azure Monitor để chứng minh cấu hình máy ảo được lựa chọn hợp lý và hệ thống vận hành ổn định, không có rò rỉ bộ nhớ.

### Nội dung diễn giải chi tiết
Hình trên slide tổng hợp ba biểu đồ đo trực tiếp từ Azure Monitor Metrics của máy ảo `vm-ngoal`:
- `Percentage CPU (Avg)`: xuất hiện hai đỉnh khoảng `45%` và `28%` quanh thời điểm `18:00` khi máy chủ kéo image và khởi động 5 container. Sau đó mức sử dụng CPU ổn định phẳng ở khoảng `2–4%`, giá trị trung bình toàn chu kỳ đạt `2,69%`.
- `Available Memory Bytes (Avg)`: bộ nhớ trống tụt tạm thời xuống gần `100 MiB` trong lúc build/khởi động ứng dụng, sau đó nhanh chóng phục hồi và giữ đường ngang ổn định quanh `2,6–2,8 GiB` trống trên tổng `3,8 GiB` khả dụng. Điều này chứng tỏ ứng dụng chỉ tiêu thụ khoảng `1,1–1,2 GiB` RAM và không có dấu hiệu rò rỉ bộ nhớ (memory leak).
- `Network In / Out Total (Sum)`: tổng lưu lượng đi vào đạt `1,1 GiB` (tập trung ở đỉnh ~950 MiB khi tải Docker image lần đầu) và tổng lưu lượng đi ra đạt `136,1 MiB`.

Các số liệu này xác nhận máy ảo `Standard_B2als_v2` đáp ứng đúng quy mô tải và vẫn còn dư địa tài nguyên cho các đợt tăng tải đột biến.

---

## Slide 12 — Dự toán chi phí 1 tháng và Budget Alert

**Người trình bày:** Trần Thu Phương | **Thời lượng:** khoảng 40 giây

### Trọng tâm cần làm rõ
Chứng minh nhóm nắm rõ cơ cấu chi phí vận hành thực tế trên đám mây, đã thiết lập cơ chế cảnh báo tự động và phương án dọn sạch tài nguyên sau khi kết thúc.

### Nội dung diễn giải chi tiết
Giả định hệ thống vận hành liên tục 24/7 (`730 giờ/tháng`) tại region `eastasia` theo đơn giá Pay-As-You-Go tham khảo của Microsoft Azure, tổng chi phí dự kiến nằm trong khoảng `33,05` đến `40,05 USD/tháng`. Trong đó chi phí lớn nhất là máy ảo `Standard_B2als_v2` (khoảng `27–31 USD`), tiếp theo là địa chỉ IP tĩnh Standard (`3,65 USD`), ổ đĩa OS 30 GB `StandardSSD_LRS` (`2,40 USD`) và băng thông ra ngoài (`0–3 USD`).

Trên thực tế, nhóm sử dụng hạn mức credit miễn phí từ gói Azure for Students. Để kiểm soát chặt chẽ chi tiêu, nhóm đã cấu hình cảnh báo ngân sách `ngoal-monthly` ở mức `40 USD/tháng` (chu kỳ hàng tháng), tự động gửi email thông báo tới `24110255@st.vju.ac.vn` khi chi phí thực tế chạm ngưỡng `50%` (`20 USD`) và `80%` (`32 USD`). Khi hoàn tất việc chấm bài, toàn bộ tài nguyên của đồ án được thu hồi chỉ bằng một câu lệnh Azure CLI: `az group delete --name rg-ngoal-cloud --yes --no-wait`.

---

## Slide 13 — Tổng kết và Phiên hỏi đáp

**Người trình bày:** Trần Thu Phương | **Thời lượng:** khoảng 20 giây

### Trọng tâm cần làm rõ
Tóm lược bốn kết quả định lượng nổi bật nhất và chuyển sang phần hỏi đáp, demo trực tiếp.

### Nội dung diễn giải chi tiết
Tổng kết lại, nhóm đã hoàn tất toàn bộ quy trình triển khai ứng dụng quản lý công việc nGoal lên Microsoft Azure có HTTPS công khai, đáp ứng đủ 7 chức năng tối thiểu và 2 hạng mục bổ sung bắt buộc. Toàn bộ kịch bản kiểm thử T1–T7 đều đạt, quy trình sao lưu/khôi phục PostgreSQL khớp 100% dữ liệu (`418 KB`, `3,96 giây`), kiểm thử tải API đạt `296,88 req/s` không phát sinh lỗi, đồng thời tích hợp giám sát Azure Monitor, Budget Alert, CI/CD và mã hạ tầng Terraform. Nhóm xin cảm ơn thầy cô và các bạn đã theo dõi, sẵn sàng tiếp nhận câu hỏi phản biện và thực hiện demo trực tiếp.

---

## Tài liệu liên quan
- Giải thích kiến trúc 4 lớp, luồng request và bản đồ cổng mạng: [`giai-thich-kien-truc-architecture.md`](giai-thich-kien-truc-architecture.md)
- Tổng hợp định nghĩa, phân tích trade-off và 15 câu hỏi phản biện: [`cam-nang-luan-giai-va-qa.md`](cam-nang-luan-giai-va-qa.md)
- Số liệu kiểm thử chi tiết: [`test-results.md`](test-results.md)
