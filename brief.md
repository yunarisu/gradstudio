# PA2 brief

## Actual request — 2026-11-02

> Hãy làm phần việc của tôi (thành viên A) đúng theo yêu cầu và quy trình

## Project decisions — 2026-11-02

The assistant asked whether the team would use plain HTML/CSS, spacing 4/8/12/16/24/32 px, breakpoints at 768 and 1024 px, and the names `job.html` and `activity.html`. The user's response was:

> Đồng ý các lựa chọn trên

Asked how to handle search, filtering, and Backend/Data jobs while only the Frontend detail screen is planned, the user selected:

> Để chờ (Recommended)

The user asked that AI log content be proposed in chat only:

> Chỉ đề xuất nội dung

## Approved implementation request — 2026-11-02

> PLEASE IMPLEMENT THIS PLAN:
> # Kế hoạch thực hiện phần việc thành viên A — PA2
>
> ## Mục tiêu và trạng thái
>
> - Xây dựng màn bảng tin CareerBlog theo `docs/pa1/screen1.png`, điều phối giao diện chung và chuẩn bị tài liệu tích hợp.
> - Repo hiện ở nhánh `tasks/Tai`, không có thay đổi chưa commit. Ba ảnh PA1 đã có trong repo; commit đầu tiên đã chứa rules file. Hai trang của B và C chưa có.
>
> ## Triển khai
>
> - Ghi các quyết định đã thống nhất vào rules: HTML/CSS thuần, spacing 4/8/12/16/24/32 px, breakpoint 768 và 1024 px; tên trang tiếp theo là `job.html` và `activity.html`.
> - Cập nhật `brief.md` bằng các yêu cầu thực sự đã trao đổi, giữ đúng thứ tự và không trình bày hướng dẫn do assistant tự viết như prompt của người dùng.
> - Làm `index.html` và CSS chung theo màn PA1: header, tìm kiếm và bộ lọc, danh sách việc làm và bài viết. Thiết kế mobile-first, giữ nội dung tiếng Việt và bổ sung ít nhất một mục dài phù hợp để kiểm tra xuống dòng.
> - Liên kết việc Frontend tới `job.html` và mục hoạt động tới `activity.html` bằng đường dẫn tương đối. Tìm kiếm, lọc và các việc Backend/Data được thể hiện là chưa hoạt động; ghi rõ trong `PROTOTYPE.md`. Hai liên kết tới trang của B và C chỉ được xác nhận sau khi các tệp đó tồn tại.
> - Điền những phần `PROTOTYPE.md` có bằng chứng cho màn của A; giữ chỗ thông tin thành viên, thay đổi của các màn còn lại và nội dung phụ thuộc vào nhóm để hoàn thiện sau.
> - Khi B hoàn thành màn 2, kiểm tra chéo trang đó, báo lỗi và cách tái hiện; sau khi nhóm tích hợp, tổng hợp thay đổi và hoàn thiện tài liệu. Đóng gói chỉ khi đủ trang, bằng chứng và thông tin tự chấm.
>
> ## Kiểm tra và bàn giao
>
> - Mở trực tiếp trang với JavaScript tắt tại 360, 768 và 1280 px; kiểm tra viewport, tràn ngang, nội dung bị cắt hoặc chồng lấn, mục dài và kích thước vùng chạm.
> - Kiểm tra semantic, label, tương phản và W3C Nu bằng File upload; lưu kết quả và ảnh màn hình của trang A theo tên rubric, phân biệt rõ kiểm tra do assistant chạy với kiểm tra của thành viên.
> - Sau khi B và C bàn giao, kiểm tra lại toàn bộ luồng, các liên kết và bằng chứng bị ảnh hưởng. Kiểm tra lịch sử Git, báo cáo tự chấm và zip chứa `.git`, không chứa `node_modules`.
> - Đề xuất nội dung AI log trong chat dựa trên công việc và kiểm tra thực tế. Bạn tự review, quyết định chỉnh `AI-LOG.md` và commit; tôi không sửa file này.
>
> ## Giả định và giới hạn
>
> - A phụ trách trang 1; B và C thực hiện các trang tương ứng. Không tạo nội dung hoặc bằng chứng thay cho phần chưa có.
> - Không commit, push hay thay đổi cấu hình Git khi chưa có yêu cầu riêng, theo `AGENTS.md`. Khi được yêu cầu commit, dùng commit riêng mô tả trang 1 và đúng danh tính người thực hiện.
