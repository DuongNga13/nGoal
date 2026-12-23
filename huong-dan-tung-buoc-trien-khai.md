# Hướng dẫn Triển khai Từng bước (Step-by-Step) — Đồ án nGoal trên Microsoft Azure

Tài liệu này hướng dẫn chi tiết từng bước từ lúc chuẩn bị công cụ đến khi vận hành hoàn chỉnh hệ thống **nGoal** trên Microsoft Azure, kiểm thử, giám sát và dọn tài nguyên. Mục tiêu giúp mọi thành viên trong nhóm tự thao tác lại được và hiểu rõ bản chất của từng bước khi thuyết trình hoặc vấn đáp.

- Kiến trúc tham chiếu: [`architecture.png`](architecture.png) và [`giai-thich-kien-truc-architecture.md`](giai-thich-kien-truc-architecture.md)
- Kết quả đối chiếu: [`test-results.md`](test-results.md)

---

## Giai đoạn 1 — Chuẩn bị tài khoản, công cụ và mã nguồn

### Bước 1.1. Tài khoản và công cụ cần có
- Tài khoản Microsoft Azure (gói Azure for Students).
- Máy cá nhân đã cài: Git, Docker Desktop, Bun hoặc Node.js, OpenSSH client (có sẵn trên Windows 10/11).
- Công cụ quản trị cơ sở dữ liệu: IntelliJ IDEA Ultimate (hoặc DBeaver/pgAdmin).

### Bước 1.2. Tải mã nguồn về máy cá nhân
```bash
git clone https://github.com/DuongNga13/nGoal.git
cd nGoal
git checkout v1.1
```
Kiểm tra cấu trúc chính:
- `apps/web/`: giao diện Next.js 16 và `Dockerfile` multi-stage.
- `apps/api/`: dịch vụ API Bun + Elysia, endpoint `/health` và `Dockerfile` multi-stage.
- `packages/db/`: định nghĩa schema và migration bằng Drizzle ORM.
- `docker-compose.yml`: cấu hình 5 dịch vụ (`postgres`, `minio`, `migrate`, `api`, `web`).
- `deploy/Caddyfile`: cấu hình reverse proxy và HTTPS tự động.
- `infra/`: mã hạ tầng Terraform cho Azure.
- `scripts/seed-demo.ts`: tạo dữ liệu mẫu idempotent.
- `scripts/load-test.ts`: kịch bản kiểm thử tải qua HTTPS.

### Bước 1.3. Tạo file biến môi trường mẫu
```bash
cp .env.example .env
```
Mở `.env` và điền các biến bí mật (`POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY`). Tuyệt đối không commit file `.env` lên Git (đã được chặn trong `.gitignore`).

---

## Giai đoạn 2 — Đóng gói ứng dụng bằng Docker (Multi-stage & Docker Compose)

Mục tiêu của giai đoạn này là hiểu rõ cách đóng gói hai dịch vụ `api` và `web` thành image nhỏ gọn, an toàn và có thể build/chạy nhất quán trên mọi máy. Cả hai Dockerfile đều build từ **thư mục gốc của monorepo** (build context `.`).

### Bước 2.1. Kiểm tra `.dockerignore`
Trước khi build, kiểm tra tệp `.dockerignore` để đảm bảo Docker không copy `node_modules`, `.env`, `.git`, file log hoặc file dump vào image. Việc này giúp tăng tốc build và ngăn chặn rò rỉ bí mật vào layer image.

### Bước 2.2. Hiểu cấu trúc `apps/api/Dockerfile` (3 stage)
1. **Stage `base` (`oven/bun:1.4.4-alpine`):** làm nền có sẵn Bun runtime.
2. **Stage `install`:** chỉ cài dependencies của workspace `api` (`bun install --frozen-lockfile --filter api --production`) và xóa bỏ các devDependencies dư thừa (`esbuild`, `drizzle-kit`, `tsx`) mà scanner bảo mật thường cảnh báo.
3. **Stage `release` (`alpine:3.23`):** copy binary `bun` từ `base`, copy cây `node_modules` đã cài và mã nguồn; cài thêm `postgresql18-client` để lệnh `pg_dump` trước migration tương thích được cả PostgreSQL 17 lẫn 18.
4. **Lệnh khởi chạy (`CMD`):** `bun run packages/db/src/migrate.ts && bun run apps/api/src/index.ts` (áp dụng migration trước khi mở cổng `3000`).

### Bước 2.3. Hiểu cấu trúc `apps/web/Dockerfile` (4 stage)
1. **Stage `base` và `install` (`oven/bun:1.4.4-alpine`):** cài dependencies cho workspace `web` (`--filter web`).
2. **Stage `build`:** chạy `bun run build` để tạo bản **Next.js 16 `standalone`**. Các biến URL môi trường được đọc lúc khởi động (`runtimeEnv.ts`), không đóng cứng vào image nên một image dùng được cho mọi môi trường.
3. **Stage `release` (`node:24-alpine`):** dùng Node thay cho Bun để tương thích cơ chế load external module của Turbopack; chủ động gỡ bỏ `npm`, `npx`, `corepack`, `yarn` để giảm dung lượng và loại bỏ lỗ hổng phụ thuộc không cần thiết. Chỉ copy `.next/standalone`, `.next/static` và `public`, chạy bằng `node apps/web/server.js` trên cổng `3001`.

### Bước 2.4. Build image thủ công theo tag phiên bản (kiểm chứng độc lập)
Thực thi từ thư mục gốc repository `nGoal`:
```bash
docker build -f apps/api/Dockerfile -t ngoal-api:v1.1 .
docker build -f apps/web/Dockerfile -t ngoal-web:v1.1 .
docker images | grep ngoal
```
Kiểm tra nhanh image đã được gắn đúng tag `v1.1` và không chứa tệp `.env` bên trong.

### Bước 2.5. Kiểm tra cấu hình và khởi chạy bằng `docker-compose.yml`
```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
```
Những cấu hình bắt buộc cần nắm trong `docker-compose.yml`:
- Quản lý 5 dịch vụ: `postgres`, `minio` (RustFS), `migrate`, `api`, `web`.
- Gắn **named volume `postgres-data`** cho PostgreSQL để dữ liệu không mất khi xóa hoặc tạo lại container.
- Khai báo `healthcheck`, giới hạn bộ nhớ (`mem_limit`) và xoay vòng log (`10m × 3 files`).
- Bind cổng về **`127.0.0.1`** cho Web (`127.0.0.1:3001`), API (`127.0.0.1:3010`) và PostgreSQL (`127.0.0.1:5432`) để chỉ Caddy và SSH Tunnel truy cập được.

Kết quả mong đợi: các dịch vụ `postgres`, `minio`, `api`, `web` ở trạng thái `Up (healthy)`; dịch vụ `migrate` chạy xong và thoát với mã `0`.

### Bước 2.6. Nạp dữ liệu mẫu và kiểm tra cục bộ
```bash
bun run scripts/seed-demo.ts
curl http://127.0.0.1:3010/health
```
- Mở trình duyệt truy cập giao diện Web cục bộ (`http://127.0.0.1:3001`), đăng nhập tài khoản mẫu `demo@ngoal.test` để xác nhận có sẵn 3 dự án (`CLD`, `DB`, `APP`), 25 công việc, 14 nhãn và 6 bình luận.
- Endpoint `/health` phải trả `HTTP 200` kèm `"database":"ok"`.

---

## Giai đoạn 3 — Khởi tạo hạ tầng trên Microsoft Azure

### Bước 3.1. Tạo Virtual Machine (`vm-ngoal`)
Trên Azure Portal, chọn **Create a resource → Virtual Machine** với các thông số thực tế của nhóm:
- Resource group: `rg-ngoal-cloud` (tạo mới để dễ dọn sạch toàn bộ sau khi chấm).
- Virtual machine name: `vm-ngoal`.
- Region: `eastasia` (độ trễ thấp về Việt Nam và khả dụng quota).
- Image: Ubuntu Server 24.04 LTS.
- Size: `Standard_B2als_v2` (2 vCPU, 4 GB RAM).
- Authentication type: SSH public key (username: `azureuser`).
- OS Disk: 30 GB `StandardSSD_LRS`.
- Public IP: Static SKU Standard (`23.100.91.186`).

### Bước 3.2. Cấu hình tường lửa Azure NSG (`vm-ngoalNSG`)
Vào **vm-ngoal → Networking → Network settings → Inbound port rules**, cấu hình đúng hai quy tắc cho phép:
1. Priority `1000` (`default-allow-ssh`): Port `22`, Protocol `TCP`, Action `Allow` *(khuyến nghị giới hạn `Source` về IP quản trị cố định trong môi trường production)*.
2. Priority `1010` (`open-port-80_443`): Port `80,443`, Protocol `Any`, Action `Allow`.
3. Giữ nguyên rule mặc định `65500` (`DenyAllInBound`) để chặn toàn bộ các cổng nội bộ (`3001`, `3010`, `5432`, `9000`).

Minh họa thực tế:

![Quy tắc Inbound trên Azure NSG vm-ngoalNSG](evidence/azure-nsg-rules.png)

---

## Giai đoạn 4 — Cài đặt môi trường và triển khai trên Azure VM

### Bước 4.1. Kết nối SSH vào VM
```powershell
ssh azureuser@23.100.91.186
```

### Bước 4.2. Cài đặt Docker Engine, Compose plugin và Caddy
Thực thi trên máy ảo Ubuntu:
```bash
sudo apt update && sudo apt install -y ca-certificates curl gnupg debian-keyring debian-archive-keyring apt-transport-https
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```
Đăng xuất và SSH lại để quyền nhóm `docker` có hiệu lực. Sau đó cài đặt Caddy từ kho chính thức và kiểm tra trạng thái:
```bash
sudo systemctl enable --now caddy
sudo systemctl status caddy
```

### Bước 4.3. Kéo mã nguồn và cấu hình `.env` trên máy chủ
```bash
git clone https://github.com/DuongNga13/nGoal.git
cd ~/nGoal
git checkout v1.1
cp .env.example .env
nano .env
```
Trong `.env` trên máy chủ:
- Sinh mật khẩu ngẫu nhiên mạnh cho `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY`.
- Thiết lập URL công khai HTTPS dùng dịch vụ DNS `sslip.io`:
  - Web: `https://23-100-91-186.sslip.io`
  - API: `https://api.23-100-91-186.sslip.io`

### Bước 4.4. Cấu hình Reverse Proxy và HTTPS (`deploy/Caddyfile`)
Sao chép nội dung `deploy/Caddyfile` vào `/etc/caddy/Caddyfile`:
```text
23-100-91-186.sslip.io {
    reverse_proxy 127.0.0.1:3001
}
api.23-100-91-186.sslip.io {
    reverse_proxy 127.0.0.1:3010
}
```
Tải lại cấu hình Caddy:
```bash
sudo systemctl reload caddy
```
Caddy sẽ tự động xác thực với Let's Encrypt qua cổng `80`/`443` và cấp chứng chỉ HTTPS hợp lệ.

### Bước 4.5. Khởi chạy toàn bộ dịch vụ Docker Compose
```bash
cd ~/nGoal
docker compose up -d --build
docker compose ps
```
Kiểm tra trong `docker-compose.yml` rằng cổng Web (`3001`), API (`3010`) và PostgreSQL (`5432`) đều được bind về `127.0.0.1` (chỉ Caddy và SSH Tunnel truy cập được).

---

## Giai đoạn 5 — Nạp dữ liệu mẫu và Kiểm thử sau triển khai (T1–T7)

1. **T1 (Mở URL công khai):** Mở `https://23-100-91-186.sslip.io/login` trên trình duyệt, xác nhận ổ khóa HTTPS hợp lệ và trang hiển thị bình thường (`HTTP 200 OK`).

![Giao diện đăng nhập nGoal live qua HTTPS](evidence/web-login.png)

2. **T2 (Đăng nhập) và T3 (CRUD):** Đăng nhập tài khoản `demo@ngoal.test`, tạo mới, sửa tiêu đề/trạng thái/thời hạn, lọc và xóa công việc; tải lại trang để xác nhận dữ liệu thay đổi đúng trong PostgreSQL.
3. **T4 (Tính bền vững dữ liệu):**
   ```bash
   docker compose up -d --force-recreate postgres
   curl https://api.23-100-91-186.sslip.io/health
   ```
   Xác nhận dữ liệu trên named volume `postgres-data` còn nguyên vẹn.
4. **T5 (Kiểm tra `/health`):**
   ```bash
   curl -i https://api.23-100-91-186.sslip.io/health
   ```
   Kết quả phải trả `HTTP 200 OK` và JSON chứa `"database":"ok"`.

![Phản hồi JSON của endpoint GET /health](evidence/api-health.png)

5. **T6 (Gửi dữ liệu không hợp lệ):**
   ```bash
   curl -i -X POST https://api.23-100-91-186.sslip.io/api/auth/sign-in/email \
     -H "Content-Type: application/json" \
     -d '{"email":"not-an-email","password":""}'
   ```
   Kết quả phải trả `HTTP 400 INVALID_EMAIL` và container `api` vẫn `healthy`.
6. **T7 (Xem log ứng dụng):**
   ```powershell
   ssh azureuser@23.100.91.186 "cd ~/nGoal && docker compose logs --tail=30 api"
   ```

![Kết quả kiểm tra log container API (T7)](evidence/api-logs-t7.png)

---

## Giai đoạn 6 — Kết nối và Thực nghiệm Cloud Database qua SSH Tunnel

### Bước 6.1. Cấu hình SSH Tunnel trong IntelliJ IDEA
1. Mở cửa sổ **Database → + → Data Source → PostgreSQL**.
2. Tab **SSH/SSL**: bật **Use SSH tunnel**, điền Host `23.100.91.186`, Port `22`, User `azureuser`, Auth type `Key pair` (chọn file private key `.pem`).
3. Tab **General**: Host `127.0.0.1`, Port `5432`, Database `ngoal`, User `ngoal`, Password lấy từ `.env` trên VM.
4. Nhấn **Test Connection** để xác nhận kết nối thành công.

### Bước 6.2. Các câu lệnh thực nghiệm trọng tâm
1. Theo dõi kết nối đang mở:
   ```sql
   SELECT state, count(*) FROM pg_stat_activity WHERE datname = 'ngoal' GROUP BY state;
   ```
2. Kiểm tra ràng buộc `NOT NULL` (phải báo lỗi `violates not-null constraint`):
   ```sql
   INSERT INTO project (key, name, team_id) VALUES ('TEST', NULL, 1);
   ```
3. Kiểm tra giao dịch `ROLLBACK` (giá trị `priority` phải quay về `'high'`):
   ```sql
   BEGIN;
   UPDATE issue SET priority = 'low' WHERE id = 1;
   SELECT id, priority FROM issue WHERE id = 1;
   ROLLBACK;
   SELECT id, priority FROM issue WHERE id = 1;
   ```
4. Xem kế hoạch thực thi truy vấn công việc quá hạn:
   ```sql
   EXPLAIN SELECT id, title, due_date FROM issue WHERE due_date < CURRENT_DATE;
   ```
5. Kiểm chứng sao lưu và khôi phục (`pg_dump` / `pg_restore`) trên VM:
   ```bash
   docker compose exec postgres pg_dump -U ngoal -d ngoal -Fc -f /tmp/ngoal.dump
   docker compose exec postgres createdb -U ngoal ngoal_restore
   docker compose exec postgres pg_restore -U ngoal -d ngoal_restore /tmp/ngoal.dump
   ```
   Sau đó đối chiếu số dòng ở các bảng `user`, `project`, `issue`, `label` giữa hai database `ngoal` và `ngoal_restore` (kết quả thực tế khớp 100%, dung lượng `418 KB`, tổng thời gian `3,96 giây`).

---

## Giai đoạn 7 — Giám sát tài nguyên, Kiểm thử tải và Budget Alert

### Bước 7.1. Theo dõi Azure Monitor Metrics
Trên Azure Portal, mở **vm-ngoal → Monitoring → Metrics** (namespace `Virtual Machine Host`), chọn 3 biểu đồ sau:
- `Percentage CPU` (Aggregation: `Avg`)
- `Available Memory Bytes` (Aggregation: `Avg`)
- `Network In Total` và `Network Out Total` (Aggregation: `Sum`)

Kết quả đo thực tế trên hệ thống:

![Biểu đồ tổng hợp Azure Monitor Metrics trên vm-ngoal](evidence/azure-monitor-combined.png)

### Bước 7.2. Chạy kiểm thử tải qua HTTPS
Thực thi từ máy cá nhân có cài Bun:
```bash
bun run scripts/load-test.ts
```
Ghi nhận các chỉ số: tổng số request, tỷ lệ lỗi, throughput (`RPS`), `Avg`, `p50`, `p95`, `p99` cho cả `GET /health` và `GET /login`.

### Bước 7.3. Tạo Budget Alert trên Azure
Vào **Cost Management + Billing → Budgets → + Add**:
- Name: `ngoal-monthly`.
- Reset period: `Monthly`.
- Amount: `40.00 USD`.
- Alert conditions: `Actual cost` tại ngưỡng `50%` (`$20`) và `80%` (`$32`), nhập email nhận cảnh báo.

![Thiết lập Budget Alert ngoal-monthly trên Azure](evidence/azure-budget-alert.png)

---

## Giai đoạn 8 — CI/CD, Terraform IaC và Dọn tài nguyên

### Bước 8.1. Kiểm tra pipeline GitHub Actions
Mở tab **Actions** trên repository `DuongNga13/nGoal` để kiểm chứng trạng thái thực thi `ci.yml` và `deploy.yml`.

![Tab GitHub Actions của repository DuongNga13/nGoal](evidence/github-actions.png)

### Bước 8.2. Kiểm tra mã hạ tầng Terraform (`infra/`)
Trên máy đã cài `terraform` CLI:
```bash
cd infra
terraform init -backend=false
terraform validate
```
Không commit `terraform.tfvars` hoặc `*.tfstate*` lên Git.

### Bước 8.3. Dọn toàn bộ tài nguyên sau khi hoàn tất chấm bài
Để tránh phát sinh chi phí ngoài ý muốn, xóa toàn bộ nhóm tài nguyên chỉ bằng một lệnh Azure CLI:
```bash
az group delete --name rg-ngoal-cloud --yes --no-wait
```

---

## Tài liệu liên quan
- Giải thích kiến trúc chi tiết: [`giai-thich-kien-truc-architecture.md`](giai-thich-kien-truc-architecture.md)
- Kịch bản thuyết trình 13 slide: [`kich-ban-thuyet-trinh-13-slides.md`](kich-ban-thuyet-trinh-13-slides.md)
- Định nghĩa, phân tích trade-off và Q&A: [`cam-nang-luan-giai-va-qa.md`](cam-nang-luan-giai-va-qa.md)
