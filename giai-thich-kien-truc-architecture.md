# Giải thích Chi tiết Kiến trúc Hệ thống (Architecture) — nGoal trên Microsoft Azure

> Tài liệu giúp cả nhóm **hiểu rõ từng hộp, từng mũi tên và từng cổng mạng** trong sơ đồ [`architecture.png`](architecture.png) để tự tin trình bày và trả lời phản biện trước giảng viên.

---

## 1. Sơ đồ Tổng quan 4 Lớp

```mermaid
flowchart LR
    subgraph L1["1. Người dùng & Quản trị"]
        U["Trình duyệt người dùng<br/>(HTTPS :443)"]
        A["Admin / Dev<br/>(IntelliJ IDEA / PowerShell)"]
    end

    subgraph L2["2. Azure Network & Security (region: eastasia)"]
        DNS["sslip.io DNS<br/>23-100-91-186.sslip.io"]
        NSG["Azure NSG: vm-ngoalNSG<br/>Allow: 80, 443, 22<br/>DenyAllInBound (65500)"]
    end

    subgraph L3["3. Azure VM: vm-ngoal (Standard_B2als_v2 · 2 vCPU · 4 GB RAM)"]
        CADDY["Caddy Reverse Proxy<br/>(Tự cấp TLS Let's Encrypt)"]
        subgraph DOCKER["Docker Compose Network (Nội bộ)"]
            WEB["ngoal-web-1<br/>Next.js 16 SSR<br/>127.0.0.1:3001"]
            API["ngoal-api-1<br/>Bun + Elysia<br/>127.0.0.1:3010"]
            MIG["migrate<br/>(chạy 1 lần khi start)"]
            DB["ngoal-postgres-1<br/>PostgreSQL 17.12<br/>127.0.0.1:5432"]
            S3["ngoal-minio-1<br/>RustFS (S3 API)<br/>:9000 nội bộ"]
            VOL[("Named Volume:<br/>postgres-data")]
        end
    end

    subgraph L4["4. Tự động hóa & Giám sát"]
        GHA["GitHub Actions + GHCR<br/>(ci.yml, deploy.yml)"]
        TF["Terraform IaC<br/>(infra/*.tf)"]
        MON["Azure Monitor Metrics<br/>& Budget Alert ($40)"]
    end

    U --> DNS --> NSG --> CADDY
    A -- "SSH Tunnel :22" --> NSG --> DB
    CADDY -- "reverse_proxy" --> WEB
    CADDY -- "reverse_proxy" --> API
    WEB -- "HTTPS API call" --> CADDY
    MIG -. "Drizzle migrations" .-> DB
    API -- "Drizzle ORM :5432" --> DB
    API -- "S3 :9000" --> S3
    DB --- VOL
    GHA -. "build & deploy" .-> DOCKER
    TF -. "mô tả hạ tầng" .-> L3
    MON -. "CPU/RAM/Net/Cost" .-> L3
```

---

## 2. Giải thích Từng Thành phần (Từ Ngoài vào Trong)

### 2.1. Tên miền `sslip.io` & IP tĩnh (`23.100.91.186`)
- **Static Public IP** gắn cố định vào `vm-ngoal` để địa chỉ không bị đổi mỗi lần reboot VM.
- **`sslip.io`** tự động phân giải `23-100-91-186.sslip.io` và `api.23-100-91-186.sslip.io` về đúng IP `23.100.91.186` — giúp hệ thống có **tên miền thật** để xin chứng chỉ HTTPS mà không phải mua domain riêng.

### 2.2. Tường lửa lớp mạng — Azure NSG (`vm-ngoalNSG`)
- Đứng **ngoài** VM, lọc toàn bộ gói tin đi vào (Inbound) theo thứ tự Priority từ nhỏ đến lớn:
  - `1000` — **`default-allow-ssh`**: cho phép `TCP 22` *(hiện để `Any` để tiện chấm bài từ nhiều mạng; khuyến nghị giới hạn IP quản trị khi lên production)*.
  - `1010` — **`open-port-80_443`**: cho phép cổng `80` (HTTP redirect & Let's Encrypt challenge) và `443` (HTTPS).
  - `65500` — **`DenyAllInBound`**: chặn sạch mọi cổng còn lại (`3001`, `3010`, `5432`, `9000`, `9001`).

### 2.3. Reverse Proxy — Caddy (`deploy/Caddyfile`)
- Chạy trên VM, lắng nghe trực tiếp cổng `80` & `443`.
- Đảm nhận 2 nhiệm vụ:
  1. **TLS Termination:** Tự động xin, lưu và gia hạn chứng chỉ **HTTPS Let's Encrypt** (giải mã HTTPS tại đây).
  2. **Định tuyến (Reverse Proxy):** Chuyển tiếp request sạch về dịch vụ nội bộ:
     - `23-100-91-186.sslip.io` → `http://127.0.0.1:3001` (**Web**)
     - `api.23-100-91-186.sslip.io` → `http://127.0.0.1:3010` (**API**)

### 2.4. Lớp Ứng dụng — Docker Compose (5 service)
1. **`ngoal-web-1` (Next.js 16, chế độ `standalone`):**
   - Đóng gói multi-stage trên `node:24-alpine`, không chứa `npm`/`corepack` thừa.
   - Render giao diện người dùng (Kanban Board, Table View, Saved Views, Dashboard, Đăng nhập/Đăng ký).
2. **`ngoal-api-1` (Bun + Elysia):**
   - Đóng gói multi-stage trên Alpine 3.23 với runtime **Bun** siêu nhanh, cài sẵn `postgresql18-client` để hỗ trợ sao lưu trước khi chạy migration.
   - Xử lý toàn bộ logic nghiệp vụ, xác thực **Better Auth**, kiểm tra đầu vào, truy vấn DB qua **Drizzle ORM**, và cung cấp endpoint **`GET /health`** (`SELECT 1` xuống PostgreSQL).
3. **`migrate` (Container chạy 1 lần):**
   - Khởi động trước `api`, tự động áp dụng các file migration trong `packages/db/drizzle/` để schema DB luôn đồng bộ với phiên bản code.
4. **`ngoal-postgres-1` (PostgreSQL `17.12`):**
   - Gắn **named volume `postgres-data`** trên ổ đĩa VM để dữ liệu **không bao giờ mất** khi xóa/tạo lại container (**đã chứng minh ở T4**).
   - Cổng `5432` chỉ bind vào **`127.0.0.1:5432`**, hoàn toàn không lộ ra Internet.
5. **`ngoal-minio-1` (RustFS — tương thích S3/MinIO):**
   - Lưu trữ tệp đính kèm qua giao thức S3, chạy nội bộ cổng `9000`/`9001`, chỉ container `api` gọi được.

### 2.5. Lớp Quản trị, CI/CD, IaC & Giám sát
- **SSH Tunnel (IntelliJ IDEA):** Mở kết nối mã hóa qua cổng `22` → forward về `127.0.0.1:5432` trên VM để xem ER Diagram, chạy `EXPLAIN`, test `ROLLBACK`, và backup/restore.
- **GitHub Actions (`ci.yml`, `deploy.yml`) + GHCR:** Tự động kiểm tra code, build Docker image và phát hành image.
- **Terraform IaC (`infra/`):** Mô tả toàn bộ hạ tầng Azure (RG, VNet, Subnet, NSG, Static IP, VM) bằng mã `.tf` để tái triển khai lặp lại được.
- **Azure Monitor Metrics & Budget Alert:** Đo thực tế `CPU Avg 2,69%`, `RAM trống 2,6 GiB / 3,8 GiB`, `Network In 1,1 GiB / Out 136,1 MiB`, kèm cảnh báo chi phí **`ngoal-monthly`** (`$40/tháng`, ngưỡng `50%` và `80%`).

---

## 3. Bốn Luồng Xử lý Thực tế (Request Flow)

### Luồng A — Người dùng mở trang Web (`GET /login`)
1. Trình duyệt gửi `HTTPS GET https://23-100-91-186.sslip.io/login`.
2. `sslip.io` trả về IP `23.100.91.186`.
3. `vm-ngoalNSG` cho qua cổng `443`.
4. **Caddy** giải mã TLS → proxy sang `127.0.0.1:3001`.
5. **Next.js 16** render HTML (SSR) → trả về trình duyệt qua Caddy (**`HTTP 200 OK`**).

### Luồng B — Thêm / Sửa / Xóa công việc (CRUD)
1. Trên giao diện Web, người dùng bấm tạo/sửa task.
2. Trình duyệt gửi `POST`/`PATCH`/`DELETE` kèm cookie phiên tới `https://api.23-100-91-186.sslip.io/...`.
3. **Caddy** giải mã TLS → proxy sang `127.0.0.1:3010` (`ngoal-api-1`).
4. **Better Auth** kiểm tra phiên đăng nhập → validate payload (nếu sai trả `HTTP 400`, xem **T6**).
5. **Drizzle ORM** chạy transaction `INSERT`/`UPDATE`/`DELETE` xuống `ngoal-postgres-1` → ghi vào volume **`postgres-data`**.
6. API trả JSON kết quả → giao diện Web cập nhật ngay.

### Luồng C — Kiểm tra sức khỏe (`GET /health`)
1. Giám sát / giảng viên gọi `GET https://api.23-100-91-186.sslip.io/health`.
2. API thực thi truy vấn thật **`SELECT 1`** trên PostgreSQL.
   - Thành công → **`HTTP 200 OK`** (`{"status":"ok","service":"ngoal-api","database":"ok"}`).
   - DB sập/lỗi → **`HTTP 503 Service Unavailable`**.

### Luồng D — Quản trị & Sao lưu Cơ sở dữ liệu
1. Dev mở **IntelliJ IDEA** / **PowerShell**, kết nối SSH key tới `azureuser@23.100.91.186:22`.
2. SSH Tunnel ánh xạ cổng local vào `127.0.0.1:5432` trên VM.
3. Chạy `pg_dump -Fc` xuất file **`418 KB`** và `pg_restore` sang `ngoal_restore` trong **`3,96 giây`**, khớp **100%** số dòng.

---

## 4. Bản đồ Cổng Mạng (Port Map) — Điểm cộng Bảo mật

| Cổng | Dịch vụ | Binding trong Docker | Azure NSG | Ai truy cập được? |
| :---: | --- | :---: | :---: | --- |
| **`80 / 443`** | Caddy (HTTP/HTTPS) | Host `80/443` | **Allow** | Công khai trên Internet |
| **`22`** | SSH | Host `22` | **Allow** *(nên giới hạn IP)* | Quản trị viên có SSH key |
| **`3001`** | `ngoal-web-1` (Next.js) | **`127.0.0.1:3001`** | **Deny** | Chỉ Caddy trên cùng VM |
| **`3010`** | `ngoal-api-1` (Bun API) | **`127.0.0.1:3010`** | **Deny** | Chỉ Caddy trên cùng VM |
| **`5432`** | `ngoal-postgres-1` | **`127.0.0.1:5432`** | **Deny** | Chỉ `api` nội bộ & SSH Tunnel |
| **`9000 / 9001`** | `ngoal-minio-1` (RustFS) | Nội bộ Docker | **Deny** | Chỉ `api` qua mạng Docker |

> **Phòng thủ theo chiều sâu (Defense in Depth):** Ngay cả khi cấu hình nhầm NSG, `web`, `api` và `postgres` vẫn **không bị lộ thẳng ra Internet** vì đã khóa binding về `127.0.0.1`!

---

## 5. Điểm mạnh, Điểm nghẽn & Lộ trình Mở rộng Production

- **Điểm mạnh hiện tại:** Chi phí rất thấp (`~$33–$40/tháng`), đóng gói chuẩn container, tự động HTTPS, có đủ healthcheck/log rotation/monitoring/budget alert/IaC, chịu tải API gần **`300 req/s` (0% lỗi)**.
- **Điểm nghẽn (Single Point of Failure):** Toàn bộ chạy trên **1 VM duy nhất** và render Web SSR tốn CPU (`~11,91 req/s`).
- **Lộ trình mở rộng khi lượng người dùng lớn:**
  1. Đặt **CDN / Reverse-proxy cache** (Cloudflare / Azure Front Door) trước các trang tĩnh (`/login`).
  2. Tách **Web** và **API** thành các container/service stateless scale ngang sau **Load Balancer** (hoặc AKS / Container Apps).
  3. Chuyển PostgreSQL sang **Azure Database for PostgreSQL Flexible Server** (có HA + backup tự động khác region).
  4. Tách role DB ít quyền (`app_user`), giới hạn IP cho SSH (`22`) hoặc chuyển sang Azure Bastion/VPN.
