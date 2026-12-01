# PA#3 brief

Prompts used for PA#3 in chronological order. Earlier PA#2 prompts are preserved in Git history.

## 2026-11-24 — Catalogue & auth API contracts and FRONTEND.md draft (Tài)

> Guide and create the PA#3 contract handoff files (`FRONTEND.md`, `docs/api/01-catalog.md`, `docs/api/02-auth.md`) on a separate branch, verify the JSON payloads and `Demo accounts` table structure against `contract-check.mjs`, and outline the conversation/proposal fields required by the customer screens.

## 2026-11-24 — Thái Hoàng (24120316) mock implementation and review

The prompts below are the implementation and review prompts supplied in the project conversation, in chronological order. They are retained in their original language. The final follow-up has no separately supplied execution transcript.

### 1. Implement the mock handlers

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

### 2. Separate the gallery fixtures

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

### 3. Inspect the shared client and implement G7 when available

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

### 4. Align the deterministic seed and audit the handlers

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

### 5. Repair the error envelope and mock clock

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

### 6. Final contract follow-up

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

## 2026-11-25 — Catalogue & auth mock handlers and seed data (Tài)

> Create and switch to branch `tasks/pa3-tai-mock` from `main`, then implement my PA#3 catalogue and auth mock (`mock/handlers/catalog.mjs`, `mock/handlers/auth.mjs`, `mock/data/catalog.json`, `mock/data/accounts.json`) strictly following `docs/api/01-catalog.md`, `docs/api/02-auth.md`, `FRONTEND.md`, and the team's `mock/handlers/` conventions using Node.js built-ins only.
> Export `routes`, `resolveUser(store, token)` (deterministic restart-safe tokens for all 6 demo accounts), and `addAdminAccount(store, input)` (starting at `u-admin2` with duplicate email check), verify with `node --check` and an in-memory Node test without touching any other files, and do not commit or push.

## 2026-11-25 — Phúc API contracts and mock implementation

> first of all, create new branches for my part, named like the others, just with my name (Phuc) instead. then do the work of yesterday, and today. set up a plan first, wait for fconfirmation then proceed

## 2026-11-27 — PA#3 frontend milestone (Tài)

~~~~text
\# Implement Tài’s November 27 GradStudio PA#3 frontend milestone\

I have already pulled the latest \`main\` and created \`tasks/pa3-tai-frontend\` from it. Work on that existing branch in \`gradstudio/\`, using its current HEAD as the baseline. Implement the feature and run the available checks. Leave the changes uncommitted for my review.\

\## Scope and references\

Deliver G1 (public catalogue), G2 (sign-in and sign-out for all four roles), G3 (Customer conversations and booking requests), and the Customer decision in G6. Also deliver the shared React shell, router, session, API client, base CSS, and Vite proxy that Phúc and Hoàng will build on.\

\- Read \`FRONTEND.md\`, \`docs/api/README.md\`, \`01-catalog.md\`, \`02-auth.md\`, \`03-conversations.md\`, and \`05-proposals.md\` under \`docs/api/\`. Use \`FRONTEND.md\` for the planned routes and demo accounts. Read the November 27 milestone and shared frontend conventions in \`../Docs/pa3/team-pa3-plan.md\` if available.\
\- Build the PA#3 app in \`client/\` with React, Vite, React Router, and plain CSS. Use the PA#2 prototype as a visual reference for its layout, local illustrations, and responsive behavior. Keep other dependencies subject to team approval.\
\- Treat \`docs/api/\` and \`mock/\` as read-only inputs. Use documented endpoints and payloads. If the mock and contract disagree or a field is missing, report the exact endpoint, expected behavior, and observed behavior. Continue with the parts that can be implemented against the contract.\
\- Phúc owns Admin conversations, scheduling, proposals, and booking creation. Hoàng owns appointments, reminders, payments, Staff jobs, and the gallery. Keep their route integration limited to the role homes needed for G2. Full registration of their feature routes belongs to the November 29 milestone.\

\## Shared frontend and G2\

\- Organize the code by feature, with reusable modules for the app layout, API calls, session state, and route guards. Include the npm lockfile and working \`dev\`, \`build\`, and \`preview\` scripts. Check the available Node and npm versions against the chosen Vite version before installing dependencies.\
\- Use \`BrowserRouter\` and relative \`/api/...\` URLs. Configure both \`server.proxy\` and \`preview\.proxy\` in \`client/vite.config.js\` to forward \`/api\` to \`http://localhost:3001\`. Centralize JSON requests, Bearer headers on protected calls, and parsing of \`error.code\`, \`error.message\`, and \`error.fields\`.\
\- Implement \`/sign-in\` using \`POST /api/auth/login\` with \`email\` and \`password\`. Keep the returned \`user\` and \`token\` in a React context backed by \`sessionStorage\`, restore the session after reload, and clear it on sign-out. Use \`user.role\` from the response to select the home route.\
\- Wire the role homes at \`/customer\`, \`/admin/conversations\`, \`/staff/jobs\`, and \`/superadmin/admins\`. Use the real feature screen wherever it is available. Otherwise provide a simple role landing page with working navigation and sign-out.\
\- Guard protected routes before rendering their screens or fetching their data. A signed-out visit should go to sign-in and return to the requested internal URL once the role is authorized. Provide Vietnamese screens for forbidden access and unknown URLs. Handle invalid credentials on the sign-in form, and handle an expired or invalid session on protected requests.\

\## G1 — Public catalogue\

\- At \`/\`, fetch \`GET /api/catalog\` and render services, packages, VND prices, add-ons, sample images, and reviews while signed out. Use the response data and identify fictional reviews in the UI.\
\- Serve the existing illustrations from \`client/public/assets/\` so the API’s \`/assets/\*.svg\` URLs work in both dev and preview. Provide a working path from the catalogue to the Customer conversation flow, through sign-in when needed.\

\## G3 — Customer conversations and booking requests\

\- At \`/customer/conversations\`, use \`GET /api/conversations\` for the Customer’s list. Use \`GET /api/catalog\` for the service and add-on choices.\
\- Create a conversation with \`POST /api/conversations\`. Support a message by itself and a message with \`bookingRequest: { serviceId, preferredStartAt, extraIds }\`. Validate trimmed message length and the chosen service and add-ons against the contract. Serialize the requested time in the studio’s \`Asia/Ho_Chi_Minh\` timezone with an explicit offset. The documented October demo date must remain usable.\
\- Navigate to \`/customer/conversations/:conversationId\` using the returned \`conversation.id\`. Fetch the conversation there and show its status, messages, and booking request when present. Send follow-up messages with \`POST /api/conversations/:conversationId/messages\` and \`{ "text": "..." }\`. Update from the response or refetch after a write.\
\- Handle nullable \`bookingRequest\`, \`proposal\`, and \`bookingId\`, as well as empty message lists. Use the documented not-found response for a missing conversation or one owned by another Customer.\

\## G6 — Customer proposal decision\

\- Show the current proposal’s schedule and status inside the conversation. Use the Vietnamese status labels in \`docs/api/README.md\` and the fields available to the Customer. \`GET /api/resources\` is Admin-only.\
\- Show \*\*Đồng ý\*\* and \*\*Từ chối\*\* when the current proposal is \`PENDING\`. Call \`POST /api/conversations/:conversationId/proposals/:proposalId/decision\` with \`{ "decision": "ACCEPT" }\` or \`{ "decision": "DECLINE" }\`. Take both IDs from the current API response.\
\- Render the returned state. Acceptance changes the proposal to \`ACCEPTED\` and the conversation to \`SCHEDULED\`. Declining changes the proposal to \`DECLINED\` and keeps the conversation \`CONSULTING\`. If the API returns \`409 PROPOSAL_NOT_PENDING\`, explain that the proposal has changed and reload the conversation. Tell the Customer that accepting confirms their agreement to the proposal. A reservation is confirmed after the deposit and resource recheck.\
\- The handoff to Phúc is the current proposal in \`ACCEPTED\` state with \`bookingId\` still \`null\`. Phúc’s Admin flow creates the booking using that same conversation and proposal.\

\## UX and acceptance checks\

\- Use Vietnamese UI copy, semantic landmarks, visible form labels, keyboard-accessible controls, and mobile-first CSS. At 360 px, keep chat and forms in normal page flow, wrap long messages and labels, and check for horizontal overflow. Also check 768 and 1280 px.\
\- Give API-backed views loading, empty, and error states where applicable, with an inline retry for failed loads. Show validation errors next to the relevant fields, including API \`400\` field errors. Keep the user’s input after a failed write and prevent duplicate submissions while a write is pending.\
\- Run \`npm ci\` and \`npm run build\` in \`client/\`. Verify \`npm run dev\` and the built app through \`npx vite preview\`. Check direct URLs, reload, Back, sign-out, all four role homes, a wrong-role visit, and an unknown path. Use \`/customer/conversations/conv-1023\` to test returning to a protected deep link after sign-in. Verify that \`customer2\` cannot open Linh’s conversation.\
\- When Phúc’s integrated mock is available, start it from \`gradstudio/\` with \`MOCK_MODE=normal node mock/server.mjs\`. On a fresh instance, run \`node ../Docs/pa3/contract-check.mjs --repo . --base http\://localhost:3001\`. Review \`FAIL\` and \`note\` output. Restart the mock before the browser demo. Use \`slow\`, \`empty\`, and \`error\` to verify the corresponding UI states, then return to \`normal\` and verify Retry.\
\- Run the handoff on one mock session. Linh requests graduation photography with makeup at 09:00 on October 24, 2026. Thảo proposes makeup at 13:00–14:00 and the shoot at 14:00–16:00. Test declining and verify that booking creation remains blocked. Have Thảo send a new proposal, accept it as Linh, and verify that Phúc’s flow can create \`GS-1024\` in \`PENDING_DEPOSIT\` (\`Chờ cọc 30%\`). Use Phúc’s screen or the documented Admin API examples to prepare proposals during testing.\
\- If \`mock/server.mjs\` or any required handler is still missing, complete the contract-backed client and run the checks that are available. Report which browser scenarios are pending and exactly what is needed to run them.\

\## Handoff\

Review \`git status --short\`, \`git diff --check\`, and \`git diff HEAD -- docs/api mock\` before handing back the work. Summarize the implemented routes, how teammates should use the shared session and API client, the commands you actually ran and their results, and any remaining integration blockers. Give Hoàng reproducible browser checks and give Phúc the steps to reach an accepted proposal.\

Record this exact prompt in a dated PA#3 entry in \`brief.md\`. Draft an \`AI-LOG.md\` entry for my review using the project’s \`Tool\`, \`Asked for\`, \`Kept\`, \`Changed\`, \`Rejected\`, and \`By hand\` fields. Base the draft on observed work and leave human verification for me to record.
~~~~

## Actual PA#3 CI request — 2026-11-30

```text
Tôi là Thái Hoàng, phụ trách CI của GradStudio PA#3. Hãy kiểm tra và
hoàn thiện CI trên nhánh tasks/pa3-hoang-ci. Mục tiêu là GitHub Actions
tự động chạy đủ format check, lint và test cho phần client của dự án.

1. Đọc AGENTS.md, client/package.json, lockfile, các cấu hình format/lint,
   test hiện có và .github/workflows/. Liệt kê chính xác lệnh nào đã có,
   chạy từ thư mục nào, và mỗi lệnh thực sự kiểm tra gì.

2. Nếu đã có workflow phù hợp, kiểm tra và chỉ sửa phần còn thiếu.
   Nếu chưa có, tạo .github/workflows/ci.yml chạy khi mở/cập nhật PR vào
   main và khi push vào main. Dùng môi trường Node phù hợp với dự án,
   cài bằng npm ci tại đúng thư mục chứa lockfile. Đặt tên riêng cho ba
   bước để người review nhìn thấy Format, Lint và Test trong kết quả.

3. Format phải chạy ở chế độ kiểm tra. Lint và test phải trả exit code
   khác 0 khi phát hiện lỗi. Test phải chạy được một lượt trong CI và có
   test thực sự được thực thi. Không dùng --if-present để bỏ qua bước
   thiếu, không dùng continue-on-error, không thay test bằng build.

4. Nếu thiếu script, phân biệt hai trường hợp:
   - Công cụ/config đã có: kiểm tra lệnh gọi trực tiếp, hoặc chuẩn bị
     thay đổi script tối thiểu để Tài duyệt theo phân công của nhóm.
   - Chưa có công cụ hoặc test phù hợp: chỉ rõ phần thiếu và đề xuất
     thay đổi nhỏ nhất. Không tự thêm thư viện hoặc sửa lockfile.
   Script G7 chạy bằng Edge trên Windows chỉ dùng cho CI nếu đã chứng
   minh chạy được trong môi trường runner đã chọn.

5. Chạy tại máy các lệnh mà workflow sẽ dùng. Báo từng lệnh, exit code,
   số test thực sự chạy và lỗi đầu tiên nếu có. Phân biệt kết quả local
   với kết quả GitHub Actions. Giữ các thay đổi trong phạm vi CI;
   chưa stage, commit hoặc push.
```

## Actual client test follow-up — 2026-11-30

```text
Tiếp tục trên tasks/pa3-hoang-ci. Giữ các thay đổi CI đang có.
Triển khai phần test client có thể chạy ngay bằng Node 24 và node:test.

Đọc AGENTS.md, client/package.json và các module hiện có trong client/src.
Chọn hành vi thực tế có thể kiểm tra trực tiếp, ưu tiên lớp gọi API dùng
chung nếu nó có thể import bằng Node. Đọc cách module thực sự hoạt động
trước khi chọn ca test. Ví dụ phù hợp nếu được source hỗ trợ: gửi Bearer
token, trả dữ liệu khi API thành công, giữ mã lỗi hoặc lỗi theo trường
khi API trả lỗi. Chỉ giả lập fetch ở ranh giới mạng.

Tạo client/tests/client.test.mjs, import code thật từ client/src và dùng
node:assert/strict. Không sao chép logic ứng dụng vào test. Nếu module API
phụ thuộc Vite hoặc DOM, chọn module thuần đang có và giải thích hành vi
người dùng nào được bảo vệ bởi test đó.

Từ client/, chạy:
  node --test tests/client.test.mjs

Báo tên từng test, số pass/fail và exit code. Kiểm tra trong bản sao tạm
rằng một assertion sai khiến lệnh trả exit khác 0; giữ bản trong repo ở
trạng thái pass. Chạy riêng node --test mock/server.test.mjs từ gốc repo
và ghi riêng kết quả server.

Trong lượt này chỉ thêm test và cập nhật phần minh chứng liên quan.
Giữ package.json và lockfile để phối hợp với Tài. Không sửa assertion chỉ
để làm xanh một lỗi thật. Chưa commit hoặc push.
```

## Actual PA#3 G7 implementation request — 2026-11-30

```text
Tôi là Thái Hoàng. Hãy triển khai G7 – lịch chụp, nhắc lịch và đặt cọc
của Customer – trên nhánh tasks/pa3-hoang-g7-ui.

QA tại commit d477738 đã xác nhận API hoạt động qua HTTP. Lỗi trình duyệt
đầu tiên: Linh đăng nhập được nhưng /customer/bookings hiện
“Không tìm thấy trang” và chưa gọi GET /api/bookings.

Đọc AGENTS.md, FRONTEND.md, docs/api/06-bookings.md, 09-payments.md,
10-reminders.md, client/src/app/AppRouter.jsx và các màn Customer hiện có.
Nếu HEAD mới hơn d477738, kiểm tra phần đã được đồng đội triển khai và
chỉ bổ sung những gì còn thiếu. Dùng lại API client, session, role guard,
CSS và quy ước tổ chức component hiện có.

Hoàn thành các thao tác sau:
1. Từ /customer, Linh thấy nhắc lịch từ API và có liên kết thật tới
   danh sách booking. Giữ các chức năng Customer hiện có.
2. /customer/bookings hiển thị booking của Linh. Bấm một booking mở
   /customer/bookings/:bookingId, thấy gói, các chặng lịch, trạng thái,
   tổng tiền, tiền cọc và số dư lấy từ API.
3. Với GS-1024 đang chờ cọc, nút đặt cọc tạo payment kind DEPOSIT và
   mở đúng checkoutUrl do API trả. Chống bấm gửi lặp khi đang chờ.
4. /payments/test/:paymentId và /payments/return xử lý thành công,
   thất bại, thiếu tham số và tải lại. Dùng trạng thái trả về từ API.
   Khi cọc thất bại, khách quay lại booking và thử lại được.
   Thiết kế hai màn thanh toán để G9 có thể dùng lại cho BALANCE.
5. Có loading, lỗi kèm thử lại, trạng thái rỗng và điều hướng bằng
   bàn phím. Giữ nguyên API contract, mock và lockfile.

Router dùng chung do Tài phụ trách. Hãy triển khai các component G7
và chuẩn bị đúng phần đăng ký route, role guard và liên kết điều hướng
cần bàn giao cho Tài. Nếu nhóm đã cho phép sửa router trên nhánh này,
tích hợp tối thiểu theo quy ước hiện có. Nếu chưa, thử đăng ký route
trong worktree tạm để nghiệm thu và tách rõ thay đổi nào Tài cần áp dụng.

Chạy build và kiểm tra bằng trình duyệt trên Vite preview với mock normal.
Dùng GS-1023 để thử mở URL trực tiếp và reload trang chi tiết.
Dùng GS-1024 mới tạo qua luồng thật để thử cọc thất bại → thử lại thành
công → quay về booking thấy Đã đặt lịch. Không dùng GS-1023 để thử cọc
lần đầu vì booking này đã cọc sẵn.

Báo commit nền, file đã sửa, kết quả build, kết quả từng ca trình duyệt,
và phần đăng ký route còn cần Tài gộp. Chưa commit hoặc push.
```

## 2026-11-30 — G9 Customer gallery request

```text
Tôi là Thái Hoàng. Hãy triển khai và nghiệm thu G9 của GradStudio PA#3
trên nhánh tasks/pa3-hoang-g9-ui. Mục tiêu: Linh mở gallery từ chi tiết
booking, lưu lựa chọn ảnh, thanh toán BALANCE qua checkout G7 và nhận ảnh
sau khi Admin gắn liên kết tệp cuối.

Trước khi sửa, đọc AGENTS.md, FRONTEND.md, docs/api/06-bookings.md,
09-payments.md, 12-gallery.md, 13-final-link.md và 14-delivery.md.
Kiểm tra router hiện tại, API client, session và các component G7 đã có.
Ghi commit nền. Dùng lại checkout/return G7 cho BALANCE.

1. Mở gallery và xem ảnh riêng tư
- Từ chi tiết booking có liên kết thật tới /customer/bookings/:bookingId/gallery.
- Lấy booking, danh sách ảnh và lựa chọn đã lưu từ API. Lấy giới hạn chọn
  từ response; hiển thị số ảnh đang chọn và giới hạn.
- Tải ảnh riêng tư bằng Bearer token. Thu hồi blob URL khi đổi booking
  hoặc rời màn hình. Khi tải lỗi, cho thử lại ngay tại trang. Có trạng
  thái đang tải, gallery rỗng và thông báo khi không tìm thấy booking.

2. Chọn và lưu ảnh
- Chỉ chọn ảnh của booking hiện tại. Dùng control có nhãn và thao tác
  được bằng bàn phím. Phân biệt lựa chọn đang chỉnh với lựa chọn đã lưu.
- Với GS-1023, chọn và lưu 30 ảnh được. Khi thử chọn ảnh thứ 31, giải
  thích giới hạn, giữ nguyên 30 ảnh và vẫn cho bỏ chọn để thay ảnh khác.
- Lưu bằng PUT /api/bookings/:bookingId/selection. Reload phải khôi phục
  đúng các ID server đã lưu. Nếu lưu lỗi, giữ lựa chọn đang chỉnh để thử lại.
- Nếu còn thay đổi chưa lưu, yêu cầu lưu trước khi chuyển sang thanh toán
  để khách biết chính xác bộ ảnh nào sẽ được xử lý.

3. Thanh toán và nhận ảnh
- Sau buổi chụp, khi đã cọc và có lựa chọn đã lưu, cho tạo giao dịch
  kind BALANCE. Hiển thị số tiền từ booking và mở checkoutUrl do API trả.
  Chặn gửi lặp. Tôn trọng các điều kiện và lỗi nghiệp vụ từ server.
- Khi quay lại từ checkout, đọc lại booking và selection. Nếu thanh toán
  thất bại, thể hiện còn dư nợ; nếu thành công, thể hiện đã trả đủ.
- Khi đã PAID nhưng chưa có finalFileUrl, hiện “Đang chờ studio bàn giao”.
  Khi đủ điều kiện, Linh bấm “Nhận ảnh” để gọi endpoint receive. Chỉ hiện
  “Hoàn thành” sau khi API xác nhận. Cho mở liên kết tệp cuối từ dữ liệu
  booking. Mở lại trang phải giữ trạng thái hoàn thành.

4. Nghiệm thu trên Vite preview với mock thật
- GS-1023: lưu 30 ảnh → thử ảnh thứ 31 → reload → vẫn đúng 30 ID đã lưu.
- GS-1024: dùng ảnh Tuấn upload ở G8 trên cùng instance mock. Nếu G8 chưa
  ghép router, chuẩn bị booking và upload qua HTTP với tài khoản Staff;
  ghi rõ phần chuẩn bị đó. Các thao tác chọn, lưu, trả 70% và nhận ảnh
  phải được thử qua giao diện Customer.
- Chạy trình tự: Linh lưu ảnh → thử thanh toán thất bại → thử lại thành
  công → thấy trạng thái chờ studio → Admin gắn final link theo G10 →
  Linh nhận ảnh → reload thấy Hoàn thành. Ghi rõ bước Admin dùng UI hay HTTP.
- Thử customer2 mở URL gallery của Linh, kiểm tra không hiển thị ảnh
  của Linh. Kiểm tra bàn phím và bố cục tại 360/768/1280 px.

Giữ nguyên API và mock. Nếu router chung còn do Tài tích hợp, cung cấp
patch tối thiểu và thử trên worktree tạm như G7/G8. Lưu prompt vào brief.md,
ghi kết quả thực tế vào AI-LOG.md, kèm file minh chứng. Báo PASS/FAIL/BLOCKED
từng ca, file thay đổi và phần còn chờ Tài hoặc Phúc. Chưa stage, commit
hoặc push.
```

## 2026-11-30 — G8 Staff implementation request

```text
Tôi là Thái Hoàng, phụ trách G8 của GradStudio PA#3. Trên nhánh
tasks/pa3-hoang-g8-ui, hãy triển khai và kiểm thử màn hình /staff/jobs
để Mai và Tuấn dùng được trên bản build React.

Trước khi sửa, đọc AGENTS.md, FRONTEND.md, docs/api/11-jobs.md,
docs/api/12-gallery.md, route /staff/jobs hiện tại và API client/session
dùng chung. Kiểm tra HEAD vì Tài hoặc Phúc có thể đã cập nhật main.
Tận dụng phần có sẵn. Giữ phạm vi thay đổi trong G8.

1. Danh sách công việc
- Dùng GET /api/jobs với phiên Staff đang đăng nhập. Hiện giờ, địa điểm,
  nhiệm vụ, mã booking và tiến độ. Có trạng thái đang tải, danh sách
  rỗng, lỗi và nút thử lại.
- Mai và Tuấn phải thấy đúng các công việc API trả về cho từng tài khoản.

2. Cập nhật tiến độ
- Dùng PATCH /api/jobs/:jobId theo 11-jobs.md. Lấy trạng thái hiển thị
  từ kết quả API. Chặn gửi lặp khi đang chờ. Nếu API báo lỗi, giữ trạng
  thái trước đó và hiển thị lý do. Sau khi reload, tiến độ phải còn đúng.

3. Upload và xem ảnh của booking
- Từ công việc được giao, dùng bookingId của công việc đó để mở thư viện
  và upload. Gửi FormData với field "file"; để trình duyệt tự đặt
  Content-Type multipart và boundary.
- Chấp nhận PNG/JPEG/WebP, file không rỗng, tối đa 5 MiB. Có label cho
  ô chọn file và lỗi cạnh trường. Nhớ rằng file đúng 5 MiB là hợp lệ.
- Sau khi upload thành công, tải lại danh sách từ API. Với ảnh riêng tư,
  fetch bằng Bearer token, hiển thị blob qua object URL và thu hồi URL
  khi đổi booking hoặc rời màn hình. Kiểm tra API client hiện tại trước
  khi dùng vì request JSON, multipart và response ảnh có cách xử lý khác nhau.

4. Router và phạm vi
- Dùng lại role guard của Staff. Nếu router vẫn do Tài trực tiếp sửa,
  bàn giao thay đổi tối thiểu để thay màn placeholder tại /staff/jobs.
  Có thể thử đăng ký route trong worktree tạm như G7; ghi rõ bản nào
  được dùng để nghiệm thu. Giữ nguyên mock, hợp đồng API và cấu hình CI.

5. Nghiệm thu trên Vite preview với mock thật
- Trên mock normal mới, chuẩn bị GS-1024 đã cọc qua API. Ghi bước này
  là dữ liệu chuẩn bị. Sau đó thực hiện các thao tác G8 qua trình duyệt.
- Đăng nhập Mai: thấy ca trang điểm 13:00–14:00. Đăng xuất và đăng nhập
  Tuấn: thấy ca chụp 14:00–16:00 ở Phòng B.
- Tuấn chuyển công việc sang IN_PROGRESS, reload để xác nhận. Upload
  một PNG vào GS-1024, kiểm tra ảnh hiển thị thực sự và vẫn xem được sau
  reload. Trên seed mới, ảnh upload đầu tiên phải là preview-1.
- Thử file sai định dạng và file lớn hơn 5 MiB: có lỗi cạnh trường,
  không tạo ảnh mới. Kiểm tra bàn phím và bố cục ở 360/768/1280 px.
- Chạy build, lưu minh chứng vừa đủ và báo PASS/FAIL/BLOCKED cho từng
  ca. Báo file đã sửa, commit nền, phần router cần Tài gộp và lỗi còn lại.
  Chưa stage, commit hoặc push.
```

## 2026-11-30 — Additional G8 media checks

```text
Trên nhánh tasks/pa3-hoang-g8-ui, bổ sung hai ca kiểm thử cho /staff/jobs.

1. Cùng một tài khoản Staff được phân công ở hai booking A và B. Mở ảnh
   booking A rồi chuyển nhanh sang B trong khi request ảnh A còn chờ.
   Xác nhận ảnh A không xuất hiện dưới booking B, kể cả khi response A
   về muộn. Nếu seed chưa đủ hai booking, ghi rõ cách chuẩn bị dữ liệu
   và phân biệt dữ liệu thật với dữ liệu mô phỏng.

2. Cho request tải file ảnh riêng tư trả 401 sau khi danh sách ảnh đã tải
   thành công. Xác nhận UI xử lý theo cơ chế phiên hiện có, không loading
   vô hạn và không giữ ảnh riêng tư trên màn hình sau khi đăng xuất.
   Nếu mô phỏng 401 ở trình duyệt, ghi rõ đó là lỗi được mô phỏng.

Nếu phát hiện lỗi, sửa tối thiểu trong G8 và chạy lại các ca hồi quy bị
ảnh hưởng. Cập nhật kết quả kiểm thử và thêm mục G8 ngày 30/11 vào
AI-LOG.md theo mẫu hiện có. Ghi rõ 18 ca ban đầu chạy trong worktree
tạm; chỉ ghi thao tác thủ công khi có bằng chứng. Báo git status
--short --untracked-files=all ở cuối. Chưa stage, commit hoặc push.
```

## 2026-11-30 — Tài CI tooling handoff (@biomejs/biome and npm scripts)

```text
Từ nhánh tasks/pa3-hoang-ci, rẽ nhánh tasks/pa3-tai-ci-tooling để làm xanh PR #18 trước khi merge vào main:
- Cài @biomejs/biome làm devDependency dùng cho cả format check và lint trong client/.
- Thêm cấu hình client/biome.json (loại trừ dist, node_modules, package-lock.json; bật rules recommended).
- Bổ sung 3 script vào client/package.json gồm format:check (không --write), lint (--error-on-warnings), và test:ci (node --test tests/client.test.mjs).
- Sửa các lỗi lint và format phát sinh mà không làm đổi hành vi G1–G11, không sửa docs/api/, mock/ hay .github/workflows/ci.yml.
- Chạy lại npm ci, npm run format:check, npm run lint, npm run test:ci, npm run build và mock/server.test.mjs; cập nhật FRONTEND.md, brief.md, AI-LOG.md rồi tách commit.
```

## 2026-11-30 — Tài G7–G9 route integration

```text
On a new branch `tasks/pa3-tai-route-integration` from latest `main`, integrate the G7–G9 router handoffs (`checks/g8-router-handoff.patch` and `checks/g9-router-handoff.patch`) into `client/src/app/AppRouter.jsx`, remove unused home placeholders, and sync `client/src/app/paths.js` and `client/src/app/AppLayout.jsx` without dead links or horizontal overflow at 360 px.
Keep `docs/api/` and `mock/` untouched, then verify direct URLs, reload, browser Back, wrong-role 403, unknown-route 404, and return-to-URL after sign-in against `MOCK_MODE=normal node mock/server.mjs` alongside `npm run format:check`, `npm run lint`, `npm run test:ci`, and `npm run build` in `client/`.
Finalize the `Routes` table and `Not done` section in `FRONTEND.md`, and record this prompt and the actual verification results in `brief.md` and `AI-LOG.md` in a separate documentation commit.
```

## 2026-12-01 — Final PA#3 integration verification, AGENTS.md, and doc sync

```text
Work in `gradstudio/` from current `main` to complete the final PA#3 integration verification, update `AGENTS.md`, and synchronize documentation and evidence before writing the self-assessment report. Do not commit or push yet; keep changes clearly separated so they can be committed by logical group (missed PA#3 logs, bug fixes if any, `AGENTS.md`, and final docs/evidence).

1. Sync missed PA#3 documentation
- Bring the `AI-LOG.md` and `brief.md` entries from commit `421d39a` (`tasks/pa3-hoang-mock`) into `main` in chronological order under `## PA#3` without dropping any existing entries.
- Fix the two unclosed Markdown code fences in `brief.md` (around lines 142 and 248).

2. Run full integration verification on the latest build
- From `gradstudio/`: run `node --test mock/server.test.mjs`, start a fresh `MOCK_MODE=normal node mock/server.mjs`, and run `node ../Docs/pa3/contract-check.mjs --repo . --base http://localhost:3001` (expect 0 FAIL, 31/31 endpoints covered, and review all `note` lines).
- From `gradstudio/client/`: run `npm ci`, `npm run format:check`, `npm run lint`, `npm run test:ci`, and `npm run build`.
- Verify the built app via `npx vite preview` against the real mock:
  - End-to-end G1–G11 on a fresh `normal` mock using the app's real links and buttons, switching roles via sign-out and sign-in: `GS-1024`, deposit failure then success, Staff job progress and preview upload (including rejecting invalid MIME types and files > 5 MiB before sending), 30/31 photo selection limit on `GS-1023`, 70% balance failure then success, Admin reschedule clash/free slot, cancellation, final file link, `Nhận ảnh` → `Hoàn thành`, and Superadmin creating a new Admin (able to sign in) plus persisting settings across reload.
  - Routing and session: open every route in `FRONTEND.md` directly, reload, browser Back, return-to-URL after sign-in, wrong-role 403, unknown-route 404, and early visits to `/payments/test/pay-1` and `/payments/return` (must show a message, not a blank screen).
  - Four mock modes (`normal`, `slow`, `empty`, and `error` with inline Retry after restarting the mock in `normal`), checking the mock's request log to confirm no undocumented endpoints and no duplicate requests while loading.
  - Forms (G2, G3, G5–G6, G8–G11): visible labels, field-level errors linked for keyboard Tab reachability, API `400` field error mapping, preserving typed input on error, and preventing duplicate submits while pending.
  - Responsive, semantics, and HTML validity at 360, 768, and 1280 px (`scrollWidth <= clientWidth`, no right-edge clipping, standalone buttons/links ≥ 44 px tall at 360 px, landmarks, one `<h1>` per screen, unskipped heading levels) plus W3C Nu HTML Validator on the rendered HTML of the main screens (0 errors). Save PA#3 verification artifacts in `checks/`.
- Non-negotiable constraints: treat `docs/api/` and `mock/` as read-only source of truth, use relative `/api/...` paths only, add no unapproved dependencies, and never hardcode business data into components. If verification uncovers a real frontend defect, apply a minimal fix and rerun affected checks; do not edit `docs/api/` or `mock/` without stopping to report first and adding a `## Changes` entry.

3. Update `AGENTS.md` for PA#3
- Replace the PA#2 static-prototype instructions in `AGENTS.md` with PA#3 team rules: stack (`client/` with React, Vite, React Router `BrowserRouter`, plain CSS; `mock/server.mjs` using Node built-ins only with four modes; `docs/api/`; Biome + `node:test` CI), standard run/verification commands, and a team *never* list (never alter `docs/api/` or `mock/` to match UI code, relative `/api/...` only, no hardcoded data, no demo controls, require loading/error+retry/empty states, keep 360/768/1280 px responsive and semantic/W3C rules, always check `git diff -- docs/api mock`, never claim an unrun check passed).

4. Finalize `FRONTEND.md`, `brief.md`, and `AI-LOG.md`
- Update `FRONTEND.md` (in English, keeping all 7 required rubric sections): remove outdated pre-integration / pending-PR phrasing; clean the `Routes` table so column 1 holds clean paths (e.g. `/payments/test/pay-1`) and note `(after G7)` and missing-ID fallback in column 4.
- Append this prompt to `brief.md` and add a `2026-12-01` entry under `## PA#3` in `AI-LOG.md`, accurately distinguishing automated vs. manual checks and recording any defect caught, the check that caught it, and the fix.
- Finish by reporting `git status --short`, `git diff -- docs/api mock`, a PASS/FAIL summary for each check, and the recommended commit split.
```

## 2026-12-01 — PA#3 self-assessment report

```text
Read `../Docs/PA3-rubric-react-front-end.pdf`, `../Docs/SELF_ASSESSMENT_REPORT template.pdf`, `FRONTEND.md`, `AGENTS.md`, `brief.md`, `AI-LOG.md`, the PA#3 verification outputs in `checks/`, and `git log` on `main` in `gradstudio/`.

Replace `gradstudio/SELF_ASSESSMENT_REPORT.md` with the PA#3 self-assessment report in English following the template and all 9 rubric criteria (100 points total):
1. The whole main flow, in React (25)
2. Routing, sign-in and shared state (10)
3. Data from the API: loading, errors, empty lists (10)
4. Forms (10)
5. The contract and the mock (15)
6. Responsive, semantic, valid (5)
7. The brief and the rules file (10)
8. AI-LOG.md (10)
9. Commit history (5)

Requirements:
- List all three team members in ascending student ID order (`24120316 — Thái Hoàng`, `24120415 — Vũ Lê Bá Phúc`, `24120434 — Nguyễn Phạm Thái Tài`).
- Score each criterion honestly and realistically (calibrated within ±10 to avoid Honesty adjustment penalties), with verifiable evidence pointing to specific files, routes, `contract-check.mjs` results, `checks/` artifacts, and commit hashes. Never cite an unrun check.
- Include both `## What we did not manage` (frankly noting real limitations or gaps) and `## What we would do differently`.
- Record this step concisely in `brief.md` and `AI-LOG.md` without modifying any other files, and leave changes uncommitted for review. Report the final `Total I claim` and matching zip filename `24120316-24120415-24120434_<total>.zip`.
```
