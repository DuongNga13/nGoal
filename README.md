# Tài liệu Thuyết trình & Ôn tập Q&A — Đồ án nGoal trên Microsoft Azure

Nhánh này **chỉ chứa tài liệu đọc và thuyết trình** (đã tách riêng khỏi mã nguồn trên nhánh \main\).

## Danh mục file nên đọc theo thứ tự
1. **[Slide-Cloud-Computing-nGoal.pptx](Slide-Cloud-Computing-nGoal.pptx)** — Bộ **13 slide PowerPoint** (nền VJU, đủ 8 ảnh minh chứng thật, biểu đồ Load Testing native & speaker notes).
2. **[kich-ban-thuyet-trinh-13-slides.md](kich-ban-thuyet-trinh-13-slides.md)** — Kịch bản nói **từng slide (1 → 13)** cho cả 5 bạn kèm thời lượng & demo 30s.
3. **[cam-nang-luan-giai-va-qa.md](cam-nang-luan-giai-va-qa.md)** — Bảng **14 định nghĩa cốt lõi**, lý do chọn & trade-off, con số thực tế, 6 hạn chế trung thực và **Top 15 câu hỏi phản biện**.
4. **[Bao-cao-Cloud-Computing-nGoal.pdf](Bao-cao-Cloud-Computing-nGoal.pdf)** — Bản báo cáo PDF hoàn chỉnh (đủ 8 ảnh minh chứng, T1–T7 Đạt).
5. **[test-results.md](test-results.md)** — Số liệu kiểm thử T1–T7, Cloud DB, Load Testing & Azure Monitor.
6. **[presentation.html](presentation.html)** — Bản slide HTML mở trực tiếp bằng trình duyệt.
7. **rchitecture.png & evidence/** — Toàn bộ ảnh minh chứng gốc.

## Link nhanh khi demo
- **Web live (HTTPS):** https://23-100-91-186.sslip.io
- **API /health:** https://api.23-100-91-186.sslip.io/health
- **Mã nguồn (nhánh \main\, tag \1.1\):** https://github.com/DuongNga13/nGoal/tree/main

- **[giai-thich-kien-truc-architecture.md](giai-thich-kien-truc-architecture.md)** — Giải thích chi tiết sơ đồ kiến trúc 4 lớp, 4 luồng request, bản đồ cổng mạng (Port Map) và hướng mở rộng production.

- **[huong-dan-tung-buoc-trien-khai.md](huong-dan-tung-buoc-trien-khai.md)** — Hướng dẫn triển khai từng bước (step-by-step) kèm lệnh và ảnh minh họa thực tế từ chuẩn bị, Azure VM, Docker/Caddy, T1–T7, SSH Tunnel DB, Monitoring, Budget Alert đến dọn tài nguyên.
