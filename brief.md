# PA#3 brief

Prompts used for PA#3 in chronological order. Earlier PA#2 prompts are preserved in Git history.

## 2026-11-24 — Catalogue & auth API contracts and FRONTEND.md draft (Tài)

> Guide and create the PA#3 contract handoff files (`FRONTEND.md`, `docs/api/01-catalog.md`, `docs/api/02-auth.md`) on a separate branch, verify the JSON payloads and `Demo accounts` table structure against `contract-check.mjs`, and outline the conversation/proposal fields required by the customer screens.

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
