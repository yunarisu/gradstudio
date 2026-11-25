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

## Actual GradStudio implementation request — 2026-11-05

The following actual user request was provided before the initial GradStudio implementation. Earlier CareerBlog prompts above remain as history.

> PLEASE IMPLEMENT THIS PLAN:
> # Kế hoạch PA2 GradStudio cho nhóm A/B/C
>
> ### 1. Mục tiêu và nguyên tắc
>
> - Hoàn thành ba trang `index.html` → `studio.html` → `booking.html`, mở trực tiếp từ thư mục và hoạt động khi tắt JavaScript.
> - Bắt đầu trên nhánh `pa2-rework` hiện tại: repo sạch, có khung tài liệu và ảnh PA1, chưa có HTML/CSS.
> - Lấy **thông báo mới và brief GradStudio** làm căn cứ về nội dung, trạng thái và hạn **11/11/2026, 22:00**. Khi ảnh minh họa khác mô tả, ưu tiên mục **Fix these**.
> - Giữ repo, lịch sử và ảnh PA1 cũ. Không triển khai backend, đăng nhập, chat thật, thanh toán thật hoặc các chức năng PA3–PA6.
> - Dùng HTML/CSS thuần, CSS chung; spacing **4/8/12/16/24/32 px**, breakpoint **768/1024 px**. Giao diện tiếng Việt, tài liệu nhóm tiếng Anh.
> - Theo hướng hình ảnh GradStudio: nền kem, chữ tối, điểm nhấn nâu vàng; font hệ thống, không phụ thuộc mạng. Dùng minh họa SVG cục bộ và avatar chữ viết tắt, tránh vấn đề quyền ảnh người.
>
> ### 2. Chuẩn bị và phân công
>
> | Người | Công việc chính | Kiểm tra chéo |
> |---|---|---|
> | **A — bạn** | Chốt rules, brief và nền CSS; làm trang dịch vụ/chat; tổng hợp tài liệu và tích hợp. | Review màn Admin của B. |
> | **B** | Làm màn Admin; chủ trì lượt sửa responsive sau tích hợp. | Review màn lịch chụp của C. |
> | **C** | Làm màn lịch chụp; chủ trì semantic, validator và thu bằng chứng. | Review màn dịch vụ/chat của A. |
>
> **Trước khi dựng trang:**
>
> - Cập nhật `AGENTS.md`: thay phạm vi PA1 riêng bằng GradStudio, ghi ba tên trang, dữ liệu chung, trạng thái và quy tắc điều khiển.
> - Ghi yêu cầu thực sự giao assistant vào brief theo thứ tự; không trình bày prompt mẫu chưa gửi như prompt đã dùng.
> - Lưu brief và ba màn tham chiếu GradStudio riêng với ảnh PA1; ghi nguồn, trang PDF tương ứng.
> - A quản lý phần CSS nền và component chung. B/C dùng tiền tố lớp riêng cho màn của mình; thay đổi component chung được A tích hợp để tránh ghi đè.
> - Giữ đầy đủ các mục tài liệu hiện có; chỉ điền thông tin thành viên khi nhóm cung cấp đúng họ tên/MSSV.
>
> ### 3. Triển khai ba màn
>
> **Dữ liệu thống nhất**
>
> Khách Linh, Admin Thảo, makeup Mai, nhiếp ảnh gia Tuấn; ngày **24/10/2026**. Mai bận **08:00–12:00**, nên chuyển sang makeup **13:00–14:00**, chụp **14:00–16:00 tại Phòng B**. Booking **GS-1024**, **Gói Tốt nghiệp Premium**, loại **Tốt nghiệp cá nhân**, 2 giờ, 30 ảnh chỉnh sửa; giá **1.800.000đ**, cọc **540.000đ**, còn lại **1.260.000đ**.
>
> **A — dịch vụ và chat khách hàng**
>
> - Có header, giới thiệu studio, ảnh mẫu minh họa, đánh giá mẫu và quy trình đặt lịch.
> - Hiển thị ba dịch vụ: Kỷ yếu lớp **từ 350.000đ/người**, Tốt nghiệp **từ 1.800.000đ**, Chân dung/CV **từ 690.000đ**.
> - Chat hiển thị câu hỏi: “Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?” và phản hồi studio sẽ kiểm tra.
> - Chat nằm trong luồng bố cục, không nổi che nội dung.
> - Link **“Dành cho Admin: mở hội thoại của Linh”** dẫn đến màn B. Nút gửi tin nhắn bị vô hiệu hóa, có ghi chú.
> - Quy trình ghi rõ chỉ giữ chỗ sau khi cọc thành công và kiểm tra lại tài nguyên.
>
> **B — tư vấn và xử lý trùng lịch**
>
> - Có đủ danh sách hội thoại, chat với form **Booking mới** phía dưới, lịch tài nguyên và giờ gợi ý.
> - Chat thể hiện đề xuất lịch mới và Linh đã đồng ý; trạng thái **Đã chốt lịch**, giờ **14:00 đã chọn**.
> - Nêu bằng chữ nguyên nhân không chọn 09:00: **Mai bận 08:00–12:00**.
> - Form hiển thị đủ dữ liệu chung; **Tạo booking** được bật và chuyển đến màn C bằng form GET với action tương đối.
> - Các giá trị form phản ánh trạng thái đã chốt; không cho thay đổi tùy ý rồi chuyển sang một booking khác dữ liệu.
> - Chat và toàn bộ form đọc được bằng cuộn trang. Lịch dùng nhãn đầy đủ; ở màn nhỏ chuyển thành danh sách tài nguyên/khung giờ, không cắt chữ hoặc chỉ dùng màu báo trùng.
>
> **C — xem lịch và chờ cọc**
>
> - Có tiêu đề **Lịch chụp của tôi**, tuần **19–25/10/2026**, đánh dấu ngày 24/10.
> - Timeline gạch giờ yêu cầu **09:00**, giải thích xung đột; hiển thị makeup và lịch chụp mới.
> - Thẻ GS-1024 có trạng thái **Đã thống nhất lịch · Chờ cọc 30%**, đầy đủ gói, nhân sự, phòng và ba khoản tiền.
> - Nút **Thanh toán cọc 30%** bị vô hiệu hóa, kèm ghi chú chức năng thanh toán dành cho mốc sau. Không yêu cầu khách xác nhận giờ lần nữa.
> - Có link về trang dịch vụ.
>
> **Áp dụng cho cả ba màn**
>
> - Bỏ toàn bộ điều khiển demo. Các mục ngoài phạm vi được bỏ; chỉ giữ hành động cần thiết dưới dạng vô hiệu hóa có giải thích.
> - Không dùng link `#`, link tới file thiếu hoặc sự kiện JavaScript để chuyển trang.
> - Dùng đúng bộ trạng thái hội thoại và booking trong brief.
> - Layout: một cột trên điện thoại; từ 768 px chia cột khi đủ chỗ; từ 1024 px màn Admin có ba vùng. Không giới hạn chiều cao khiến nội dung bị khuất.
>
> ### 4. Kiểm tra và hoàn thiện hồ sơ
>
> **Điều kiện nghiệm thu**
>
> - Chạy đủ **3 trang × 360/768/1280 px**, mở bằng `file://`, JavaScript tắt.
> - Kiểm tra luồng hai lần đổi vai, form Tạo booking, mọi link và tài nguyên cục bộ.
> - Không tràn ngang, cắt chữ, chồng lấn; không dùng `overflow-x: hidden` để che lỗi. Có nội dung tiếng Việt dài để kiểm tra xuống dòng.
> - Nút/link độc lập cao ít nhất **44 px** tại 360 px; chữ body ≥16 px; tương phản chữ và nút ≥4.5:1.
> - Mỗi trang có đúng một `h1`, heading hợp lý, landmarks, label nhìn thấy được, alt phù hợp; kiểm tra bàn phím và Accessibility pane.
> - W3C Nu **File upload: 0 errors** cho từng trang.
>
> **Bằng chứng và tài liệu**
>
> - Lưu **9 ảnh toàn trang**, JS tắt, theo mẫu `<page>-360/768/1280.png`; lưu **3 kết quả validator** tương ứng.
> - Hoàn thiện `PROTOTYPE.md`: thành viên, cách mở, bảng ba màn và link, cải tiến so với GradStudio gốc, phần chưa hoạt động, CSS và nguồn hình.
> - Giữ mục thay đổi từ PA1, giải thích chuyển đề theo thông báo; bổ sung bảng đối chiếu từng lỗi **Fix these** với cách xử lý.
> - Assistant đề xuất nội dung AI log để bạn review và cập nhật, ghi đúng công cụ, yêu cầu, phần giữ/sửa/bỏ và kiểm tra đã chạy. Phân biệt kiểm tra của assistant với kiểm tra của thành viên.
> - Lấy rubric PA2 cập nhật trước khi chốt bảng tự chấm; không coi tên tiêu chí và phân bổ điểm của PDF cũ là đã được xác nhận.
> - Sau mọi sửa đổi ảnh hưởng giao diện, chạy lại kiểm tra và thay bằng chứng liên quan.
>
> ### 5. Tiến độ, Git và nộp bài
>
> | Thời gian | Kết quả cần đạt |
> |---|---|
> | **05–06/11** | Chốt nguồn yêu cầu, dữ liệu, rules, brief và CSS nền; A hoàn thiện màn 1. |
> | **07–08/11** | B/C hoàn thiện hai màn còn lại; A tích hợp và nối luồng. |
> | **09/11** | Kiểm tra chéo, sửa responsive, semantic và luồng không JS. |
> | **10/11** | Chốt giao diện, validator, 9 ảnh và tài liệu. |
> | **11/11** | Chốt tự chấm theo rubric mới, kiểm tra ZIP và nộp trước 22:00. |
>
> - Giữ lịch sử hiện có; dự kiến commit riêng cho cập nhật yêu cầu, từng màn, lượt responsive và bằng chứng cuối. Tác giả phản ánh người thực hiện.
> - Bạn/nhóm chủ động commit; assistant không tự commit, push hoặc đổi cấu hình Git khi chưa được yêu cầu.
> - Chỉ đóng gói khi đủ trang, thông tin thành viên, bằng chứng và điểm tự chấm. ZIP chứa `.git`, không chứa `node_modules`; tên dùng MSSV tăng dần và tổng điểm đúng báo cáo.
> - Mở thử bản giải nén, kiểm tra đủ file và luồng trước khi nộp; xác nhận **Turn in** bằng tài khoản sinh viên.
>
> **Giả định:** giữ phân công A/B/C như trên. Câu hỏi hành vi ngoài brief gửi dưới bài chung của product owners và dẫn nguồn quyết định nếu sử dụng; câu hỏi rubric, thư mục hồ sơ và hạn nộp gửi giảng viên.

## Actual restoration request — 2026-11-05

> hãy cài đặt lại những gì đã làm trong plan mới nãy lại vào nhánh hiện tại

Restore the previously generated three-screen GradStudio implementation on the current branch. The restored pages remain assistant-generated work, with A/B/C review responsibilities pending. Preserve the existing AI log and Git history. Browser/validator evidence must be regenerated for the restored source.

## Actual final review and report completion request — 2026-11-10

> PA#2: your team decides the design, and may use React
>
> In PA#2 your team decides the layout, the content and the colours of your three pages. The screens in the brief are a starting point, not a picture to copy. Together your pages must deliver the features the brief gives its three screens, and none of the problems on the Fix these list may appear in them. A difference from the brief's screens does not cost marks.
>
> You may build the pages as static HTML and CSS, or with React. If you use React, also hand in the built dist/ folder and list the path of each screen in PROTOTYPE.md; we open it through a local server with JavaScript on. Static pages are marked as before. The brief and the rubric attached to the PA#2 assignment are updated. The deadline does not change. This replaces the line "You do not design your own three screens" in the earlier announcement.
> Kiểm tra xem nhóm tôi đã hoàn thành các yêu cầu của PA2 chưa và hoàn thành nó giúp tôi bào gồm cả report


## PA#3

### Thái Hoàng (24120316) — 2026-11-24

The prompts below are the implementation and review prompts supplied in the project conversation, in chronological order. They are retained in their original language. The final follow-up has no separately supplied execution transcript.

#### 1. Implement the mock handlers

```text
Tôi là Thái Hoàng, phụ trách mock G7–G9 của GradStudio PA#3.
Hãy triển khai phần mock của tôi trên nhánh tasks/pa3-hoang-mock.

Trước khi sửa, đọc AGENTS.md, kiểm tra git status và đọc 5 hợp đồng:
docs/api/09-payments.md
docs/api/10-reminders.md
docs/api/11-jobs.md
docs/api/12-gallery.md
docs/api/14-delivery.md

Đọc các hợp đồng booking, settings, mock handler và dữ liệu hiện có để dùng
đúng tên trường và cách tổ chức store. Nếu tệp của đồng đội chưa có, tiếp tục
các phần độc lập theo giao diện bàn giao dưới đây và ghi rõ phần chưa thể
kiểm thử tích hợp.

Phạm vi thay đổi:
- mock/handlers/payments.mjs
- mock/handlers/reminders.mjs
- mock/handlers/jobs.mjs
- mock/handlers/gallery.mjs
- mock/handlers/delivery.mjs
- mock/data/previews.json

Chỉ dùng module có sẵn của Node.js. Giữ nguyên hợp đồng API, mock/server.mjs,
bookings.mjs, client/ và các tệp của thành viên khác.

Quy ước tích hợp với Phúc:
- Mỗi handler module xuất routes gồm {method, path, roles, handle}.
- handle nhận {user, params, body, store, req}, trả {status, body, headers?}.
- Dùng chung store của server. Upload multipart đọc từ req.
- Phúc cung cấp confirmDeposit(store, bookingId), markBalancePaid(store, bookingId)
  và completeBooking(store, bookingId) từ bookings.mjs. Các hàm trả
  {ok: true, booking} hoặc {ok: false, code, message}. Dùng chúng cho
  chuyển trạng thái booking.
- Xuất syncJobs(store, booking) và syncReminder(store, booking) để cả
  handler cọc của tôi lẫn handler đổi/hủy lịch của Phúc có thể gọi.

Triển khai đủ 11 endpoint theo đúng 5 hợp đồng. Đặc biệt kiểm tra:
1. Cọc thất bại giữ nguyên booking. Cọc thành công chỉ tạo công việc và
   nhắc lịch một lần. Gửi lại cùng callback không tạo bản ghi trùng.
2. Staff chỉ thấy công việc được giao. Khi booking đổi lịch hoặc bị hủy,
   đồng bộ công việc và nhắc lịch tương ứng.
3. Ảnh riêng tư chỉ trả cho người có quyền. Upload đúng định dạng và giới
   hạn 5 MiB. Ảnh tải về trả đúng bytes, Content-Type và cache header.
4. Khách chỉ chọn ảnh của booking mình. Kiểm tra 30 ảnh hợp lệ, 31 ảnh,
   ID trùng và ID thuộc booking khác. Chuẩn bị dữ liệu để thử được mốc 31.
5. Chỉ cho thanh toán 70% sau buổi chụp và khi đã lưu lựa chọn ảnh.
   Chỉ cho nhận ảnh sau khi trả đủ và Admin đã gắn finalFileUrl.

Sau khi triển khai, chạy node --check cho cả 5 module và chạy các kiểm thử
hành vi có thể thực hiện. Nếu handler thật của Phúc chưa có, nêu chính xác
ca nào đã chạy riêng và ca nào phải đợi tích hợp. Không sửa file của Phúc
để làm test pass. Không tự stage, commit hoặc push.

Trả về: danh sách file thay đổi, bảng 11 endpoint, lệnh kiểm thử đã chạy
kèm kết quả thực tế, và danh sách những gì cần bàn giao cho Phúc.
```

#### 2. Separate the gallery fixtures

```text
Trên nhánh tasks/pa3-hoang-mock, tôi đã kiểm tra trực tiếp previews.json:
file chứa 31 ảnh, cả 31 thuộc GS-1024 và ảnh đầu có ID preview-1.

Hãy sửa fixture để hai ca kiểm thử chạy độc lập:
1. GS-1024 dùng cho luồng tạo booking mới. Sau khi cọc thành công, gallery
   phải rỗng. Staff upload lần đầu nhận đúng preview-1; GET gallery trả đúng
   một ảnh và khách lưu được lựa chọn ảnh đó.
2. Giữ đủ 31 ảnh mẫu cho ca kiểm thử giới hạn trên một booking mẫu riêng.
   Ưu tiên GS-1023 theo kế hoạch nhóm. Dùng ID riêng cho ảnh seed và cập nhật
   cả URL ảnh để khớp bookingId và previewId mới.

Kiểm tra cách gallery.mjs sinh ID. Nếu nó lấy tổng số ảnh trong store cộng 1,
hãy chỉnh tối thiểu để lần upload đầu vẫn nhận preview-1 khi đã nạp đủ 31
ảnh seed, và lần upload tiếp theo có ID duy nhất.

Chạy hai ca trên cùng cấu hình seed: xác nhận luồng GS-1024 đúng hợp đồng,
đồng thời chọn 30 ảnh trên booking mẫu thành công và chọn 31 ảnh bị từ chối.
Chạy lại các test bị ảnh hưởng. Báo file đã sửa, kết quả thực tế và phần
còn dùng stub. Giữ nguyên hợp đồng API và các file của Phúc.
Chưa stage hoặc commit.
```

#### 3. Inspect the shared client and implement G7 when available

```text
Tôi là Thái Hoàng, phụ trách G7 của GradStudio PA#3. Hãy triển khai giao diện
Customer xem lịch chụp, đặt cọc và nhắc lịch trên nhánh
tasks/pa3-hoang-g7.

Trước khi sửa, đọc AGENTS.md, kiểm tra git status, cấu trúc client/ và các
hợp đồng API booking, thanh toán, nhắc lịch trong docs/api/. Kiểm tra các
nhánh đã có của nhóm nếu phần React hoặc hợp đồng booking chưa có ở nhánh
hiện tại. Xác định cách Tài cung cấp phiên đăng nhập, API client, router
và cách Phúc trả dữ liệu booking.

Nếu chưa có scaffold React hoặc thiếu giao diện dùng chung cần thiết để
kết nối, báo chính xác nhánh/file hoặc thông tin cần lấy từ Tài, Phúc.
Không tự dựng một ứng dụng React thứ hai, không thêm endpoint và không
hardcode dữ liệu booking để lấp chỗ thiếu.

Triển khai phần G7 trong thư mục tính năng và CSS do Hoàng sở hữu:

1. /customer: phần nhắc lịch của khách. Hiển thị thời điểm, kênh nhắc
   và trạng thái email từ GET /api/reminders.
2. /customer/bookings: danh sách booking của khách đăng nhập. Mỗi booking
   có liên kết thật tới trang chi tiết.
3. /customer/bookings/:bookingId: hiển thị trạng thái, các chặng lịch chụp,
   gói dịch vụ, tổng tiền, tiền cọc và số dư lấy từ API. Khi đủ điều kiện,
   khách bấm đặt cọc để tạo payment kind DEPOSIT. Mở checkoutUrl do API trả.
4. /payments/test/:paymentId: ghi rõ đây là thanh toán thử, đọc payment
   từ API và cung cấp hai lựa chọn thành công/thất bại theo hợp đồng.
5. /payments/return: đọc paymentId và resultToken, gửi kết quả về API
   rồi hiển thị trạng thái booking thực tế. Xử lý mở URL thiếu tham số,
   tải lại trang và callback được gửi lại. Có đường quay về chi tiết booking.

Dùng API client và phiên dùng chung của Tài, URL tương đối /api/...,
dữ liệu và số tiền lấy từ API. Các màn hình có trạng thái đang tải, lỗi
kèm nút thử lại và trạng thái rỗng khi phù hợp. Chặn bấm thanh toán lặp
khi request đang chạy. Chỉ báo “Đã đặt lịch” khi API xác nhận giữ chỗ.

Giữ nguyên docs/api/, mock/ và các file dùng chung do Tài phụ trách,
bao gồm router, package.json và lockfile. Bàn giao cho Tài bảng route,
component export, vai trò và điều kiện mở để Tài đăng ký.
Phạm vi lượt này là G7; G8, G9 và CI có commit riêng.

Chạy các lệnh kiểm tra thực sự có trong repo. Báo file đã sửa, kết quả
đã kiểm tra, route cần Tài đăng ký, và ca nào còn đợi server của Phúc.
Chưa stage, commit hoặc push.
```

#### 4. Align the deterministic seed and audit the handlers

```text
Đối chiếu mock G7–G9 với quy ước dữ liệu mà nhóm đã chốt trong mục
“Example order and seed” của kế hoạch PA#3.

1. Sửa 31 ảnh của GS-1023 trong mock/data/previews.json thành đúng ID
   preview-1023-01 đến preview-1023-31, có số 0 đầu cho 01–09.
   Cập nhật URL từng ảnh để khớp ID và bookingId. Giữ nguyên dữ liệu ảnh.

2. Cập nhật test tạm để kiểm tra chính xác danh sách ID trên theo thứ tự,
   thay vì chỉ kiểm tra tiền tố. Chạy lại trên cùng seed/store:
   - GS-1023 chọn 30 ảnh được, chọn 31 bị từ chối và giữ lựa chọn cũ.
   - GS-1024 sau cọc có gallery rỗng; upload đầu trả preview-1, lần hai
     trả preview-2; ảnh của hai booking không bị dùng chéo.
   Chỉ sửa gallery.mjs nếu test chứng minh cách sinh ID hiện tại bị ảnh hưởng.

3. Kiểm tra thêm hai điểm trong code hiện tại và báo kết quả riêng:
   - Mọi JSON lỗi phải có error.code, error.message và error.fields;
     lỗi không gắn với trường nào dùng fields: {}.
   - Kiểm tra điều kiện “đã qua giờ chụp” dùng đồng hồ mock chung mà nhóm
     quy định là 2026-10-25T12:00:00+07:00. Báo rõ nếu hiện tại phụ thuộc
     giờ thật của máy hoặc còn thiếu đồng hồ chung từ server của Phúc.

Chạy lại kiểm thử, báo file thực sự thay đổi và phân biệt kết quả test
handler với kết quả HTTP tích hợp. Chưa stage, commit hoặc push.
```

#### 5. Repair the error envelope and mock clock

```text
Tiếp tục trên tasks/pa3-hoang-mock. Giữ thay đổi previews.json đang có.
Hãy sửa hai lỗi vừa được audit phát hiện trong phạm vi các handler G7–G9.

1. Cấu trúc lỗi JSON
- Tìm helper fail() và các nhánh trả lỗi trực tiếp trong cả 5 handler.
- Mọi lỗi JSON phải có error.code, error.message và error.fields.
- Lỗi không gắn với trường trả fields: {}. Lỗi validation giữ nguyên
  map chi tiết đang có. Giữ đúng HTTP status và error code của hợp đồng.
- Sửa assertion đang mong đợi fields bị thiếu. Kiểm tra qua phản hồi
  của route thực tế, gồm ít nhất một lỗi 404 và một lỗi validation 400.

2. Đồng hồ mock khi thanh toán BALANCE
- Kế hoạch PA#3 chốt thời điểm mock là 2026-10-25T12:00:00+07:00.
- Kiểm tra repo xem đã có đồng hồ mock chung dùng được chưa. Nếu có,
  dùng lại. Nếu chưa có, dùng một hằng có tên rõ ràng trong phần mock
  thanh toán của Hoàng, dùng nhất quán khi tạo payment và khi xử lý
  callback. Ghi rõ điểm này trong bàn giao để Phúc có thể nối với
  đồng hồ chung sau này. Không sửa server hoặc tự thêm trường bắt buộc
  vào store của Phúc.
- Kiểm tra bằng handler với cùng trạng thái CONFIRMED, DEPOSIT_PAID và
  cùng lựa chọn ảnh hợp lệ. Buổi chụp kết thúc lúc 11:00 ngày 25/10/2026
  giờ Việt Nam thì được tạo BALANCE (201); kết thúc lúc 13:00 thì bị
  chặn (409). Thay đổi giờ máy giả lập trong test không được làm kết quả
  của cùng một booking thay đổi.
- Thử cả trường hợp tạo BALANCE hợp lệ rồi lịch chụp bị dời tới sau giờ
  mock trước khi callback về. Theo hợp đồng, attempt phải FAILED và
  booking vẫn DEPOSIT_PAID.

Chạy lại toàn bộ test handler và node --check cho 5 module. Nếu test cũ
thất bại, xác định nguyên nhân trước khi sửa kỳ vọng. Giữ các ca hồi quy
GS-1023 chọn 30/31 ảnh và GS-1024 upload đầu tiên nhận preview-1.

Báo các file thực sự thay đổi, kết quả từng ca trên và phần còn chờ
HTTP integration. Chưa stage, commit hoặc push.
```

#### 6. Final contract follow-up

```text
Trên nhánh tasks/pa3-hoang-mock, sửa hai điểm còn lệch hợp đồng trong
handler và test tạm:

1. Với user chưa đăng nhập, rà 11 route G7–G9 và cập nhật helper dùng
   chung để trả HTTP 401, error.code = UNAUTHENTICATED và fields = {}.
   Sửa assertion đang mong đợi UNAUTHORIZED. Giữ 403 FORBIDDEN cho
   trường hợp đã đăng nhập nhưng sai vai trò.

2. Với POST /api/bookings/:bookingId/payments, khi kind bị thiếu hoặc
   ngoài DEPOSIT/BALANCE, trả 400 VALIDATION_ERROR và fields.kind là
   chuỗi thông báo có nội dung. Test cả hai trường hợp qua handler.

Giữ các thay đổi seed và đồng hồ vừa kiểm chứng. Chạy lại toàn bộ test
handler, node --check cho 5 module và git diff --check. Báo kết quả
thực tế, git status --short và danh sách file thay đổi. Chưa commit.
```
