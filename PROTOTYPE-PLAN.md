<!-- SUBAGENT: sonnet medium -->
<!-- CONFIRMED: 2026-11-18 người dùng (◆C plan 3) -->

# PROTOTYPE-PLAN — OTD v4

Viết mới từ spec (build-frontend 0.2). Mỗi module một mục; subagent chỉ đọc mục của mình. Dialog là `/<trang cha>?dialog=<slug>` với cột Trang là `page-<slug>` của thân dialog (gốc dialog `dlg-<slug>`); trang cha của dialog nằm trong cùng module để các module dựng độc lập.

## Module firm-setup

<!-- MODULE-FP: firm-setup=3ad30679ff24 -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /login | page-firm-setup-login | SCR-FIRM-01 | REQ-FIRM-15 | MSG_FIRM_E16, MSG_GLOBAL_E12 |
| /account/password | page-firm-setup-password | SCR-FIRM-02 | REQ-FIRM-15 | MSG_FIRM_E14, MSG_FIRM_E16, MSG_GLOBAL_E13, MSG_FIRM_E18 |
| /firm-setup | page-firm-setup-overview | entity:ProgramSettings |  |  |
| /firm-setup/users | page-firm-setup-users | entity:User | REQ-FIRM-01 |  |
| /firm-setup/users?dialog=firm-setup-user | page-firm-setup-user | entity:User | REQ-FIRM-01 | MSG_FIRM_E01, MSG_FIRM_E02, MSG_FIRM_E14, MSG_FIRM_W02, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E31 |
| /firm-setup/users?dialog=firm-setup-history | page-firm-setup-history | entity:AuditEntry | REQ-FIRM-10 |  |
| /firm-setup/settings | page-firm-setup-settings | entity:ProgramSettings | REQ-FIRM-02 | MSG_FIRM_E07, MSG_FIRM_E14, MSG_GLOBAL_E05, MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E31 |
| /firm-setup/offices | page-firm-setup-offices | entity:Office | REQ-FIRM-03 |  |
| /firm-setup/offices?dialog=firm-setup-office | page-firm-setup-office | entity:Office | REQ-FIRM-03 | MSG_FIRM_E05, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E31 |
| /firm-setup/tax-rates | page-firm-setup-tax-rates | entity:TaxRate | REQ-FIRM-04 |  |
| /firm-setup/tax-rates?dialog=firm-setup-tax-rate | page-firm-setup-tax-rate | entity:TaxRate | REQ-FIRM-04 | MSG_FIRM_E05, MSG_FIRM_E06, MSG_FIRM_E14, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E28 |
| /firm-setup/bank-accounts | page-firm-setup-bank-accounts | entity:BankAccount | REQ-FIRM-05 |  |
| /firm-setup/bank-accounts?dialog=firm-setup-bank-account | page-firm-setup-bank-account | entity:BankAccount | REQ-FIRM-05 | MSG_FIRM_E05, MSG_FIRM_E06, MSG_FIRM_E17, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24 |
| /firm-setup/payment-types | page-firm-setup-payment-types | entity:PaymentType | REQ-FIRM-06 |  |
| /firm-setup/payment-types?dialog=firm-setup-payment-type | page-firm-setup-payment-type | entity:PaymentType | REQ-FIRM-06 | MSG_FIRM_E06, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E28 |
| /firm-setup/number-sequences | page-firm-setup-number-sequences | entity:NumberSequence | REQ-FIRM-07 |  |
| /firm-setup/number-sequences?dialog=firm-setup-number-sequence | page-firm-setup-number-sequence | entity:NumberSequence | REQ-FIRM-07 | MSG_FIRM_E08, MSG_FIRM_E14, MSG_GLOBAL_E05 |
| /firm-setup/surcharge | page-firm-setup-surcharge | entity:SurchargeCalc | REQ-FIRM-09 |  |
| /firm-setup/surcharge?dialog=firm-setup-surcharge-tier | page-firm-setup-surcharge-tier | entity:SurchargeCalc | REQ-FIRM-09 | MSG_FIRM_E11, MSG_FIRM_E12, MSG_FIRM_E14, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /firm-setup/catalogs | page-firm-setup-catalogs | entity:Court | REQ-FIRM-08 |  |
| /firm-setup/catalogs?dialog=firm-setup-catalog-item | page-firm-setup-catalog-item | entity:Court | REQ-FIRM-08 | MSG_FIRM_E05, MSG_FIRM_E14, MSG_FIRM_W01, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E28, MSG_GLOBAL_E31 |
| /firm-setup/catalogs?dialog=firm-setup-court-note | page-firm-setup-court-note | entity:CourtNote | REQ-FIRM-16 | MSG_GLOBAL_E05, MSG_GLOBAL_E13 |

Ghi chú: Module không có SCR: mọi màn suy từ thực thể. `/firm-setup` là trang tổng quan (Overview, chỉ ROLE-ADMIN; STAFF bị chuyển về `/firm-setup/catalogs` theo R18), danh sách người dùng ở `/firm-setup/users`; các trang con nằm dưới `/firm-setup/...` và dùng chung menu con dọc bên trái (layout `app/firm-setup/layout.tsx`). Overview và menu dọc chỉ trình bày lại dữ liệu đã có, người dùng chọn ở khảo sát v5 2026-11-19.

Ghi chú: `/firm-setup/catalogs` là một màn danh mục chung: chọn một trong các danh mục của REQ-FIRM-08 (`?catalog=<tên>`, vd `?catalog=agent-company`); dialog `firm-setup-court-note` mở từ dòng Court. `/firm-setup/payment-types` có thêm danh sách BankType (hai mã hệ thống, chỉ sửa nhãn) theo REQ-FIRM-06. Dialog `firm-setup-payment-type` nhận `&type=bank-type` để sửa nhãn BankType (hai mã hệ thống), dùng chung dialog, không có dòng riêng.

Ghi chú: `firm-setup-history` (REQ-FIRM-10) nhận `&entity=<Tên>&record=<id>` và có nút History trên mọi dòng của mọi trang firm-setup (chỉ ROLE-ADMIN). Cảnh báo MSG_FIRM_W02 khi tắt user còn task Open có lối dẫn sang `/tasks?dialog=tasks-transfer`.

Ghi chú: Đăng nhập: `/login` là route trần (không có khung shell) với các bước email + mật khẩu, đổi mật khẩu bắt buộc, đăng ký MFA và mã dự phòng, nhập mã TOTP; `/account/password` là tự đổi mật khẩu của user đã đăng nhập.

Ghi chú: Vai trò: ROLE-STAFF và ROLE-ADMIN: danh mục nghiệp vụ (`catalogs`, `catalog-item`), bậc surcharge (`surcharge`, `surcharge-tier`) và thêm ghi chú Court (`court-note`; ROLE-STAFF chỉ thêm, ROLE-ADMIN sửa và xoá mềm). Chỉ ROLE-ADMIN: users, settings, offices, tax-rates, bank-accounts, payment-types, number-sequences, history (ẩn mục điều hướng và nút với ROLE-STAFF).

## Module clients

<!-- MODULE-FP: clients=beac019c553c -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /clients | page-clients-list | SCR-CLI-07 | REQ-CLI-03 | MSG_CLI_C01, MSG_CLI_I02 |
| /clients/reports | page-clients-reports | SCR-CLI-05 | REQ-CLI-12, REQ-CLI-13, REQ-CLI-14 | MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E31 |
| /clients/[id] | page-clients-detail | SCR-CLI-08 | REQ-CLI-02, REQ-CLI-05, REQ-CLI-08, REQ-CLI-10 | MSG_CLI_C02, MSG_CLI_E03, MSG_CLI_E04, MSG_CLI_W01, MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /clients/[id]?edit=1 | page-clients-detail | SCR-CLI-01 | REQ-CLI-01, REQ-CLI-02, REQ-CLI-08 | MSG_CLI_W01, MSG_GLOBAL_E05, MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E31 |
| /clients/[id]?dialog=clients-conflict-check | page-clients-conflict-check | SCR-CLI-02 | REQ-CLI-04 | MSG_CLI_I01 |
| /clients/[id]?dialog=clients-financial-report | page-clients-financial-report | SCR-CLI-06 | REQ-CLI-09 | MSG_GLOBAL_E05, MSG_GLOBAL_E14 |
| /clients/[id]/history | page-clients-history | SCR-CLI-04 | REQ-CLI-07, REQ-CLI-11 | MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /clients/deleted | page-clients-deleted | SCR-CLI-03 | REQ-CLI-06, REQ-CASE-08 | MSG_GLOBAL_E04, MSG_CASE_E09 |

Ghi chú: `/clients/[id]` là màn tổng quan client, chỉ đọc (SCR-CLI-08); sửa ở `?edit=1` (SCR-CLI-01); tạo client mới dùng form của SCR-CLI-01 ở chế độ tạo (`/clients/new`, không có dòng riêng), mở từ nút New Client của `/clients` (MSG_CLI_C01 hỏi thêm client mới khi tìm theo Name không có client khớp). Dialog `clients-financial-report` mở bản FinancialReport có sẵn của client (chưa có thì form trống). Hàng ticket mở `/cases/<caseId>?dialog=cases-ticket&ticket=<ticketId>`.

Ghi chú: Nút Create Case của màn client dẫn sang `/cases?dialog=cases-create&client=<id>`; Trust Payment sang `/trust-accounting?dialog=trust-accounting-receipt`; Disclosure Affidavit sang `/disclosure?dialog=disclosure-affidavit` (module khác dựng, chỉ là liên kết). REQ-CASE-08 (khôi phục ticket) thể hiện ở nút Khôi phục ticket của `/clients/deleted`. Mọi liên kết sang module khác thêm `&client=<id>` (tham số tuỳ chọn, module đích không đọc thì bỏ qua).

Ghi chú: `/clients/reports` gồm Monthly Source Report (REQ-CLI-12), Email List (REQ-CLI-13), danh sách client trùng (REQ-CLI-14).

Ghi chú: Vai trò: chỉ ROLE-ADMIN: `/clients/deleted`, báo cáo REQ-CLI-14, nút bộ lọc "Hiện đã xoá" và khôi phục tài liệu trên `/clients/[id]/history`; phần còn lại ROLE-STAFF và ROLE-ADMIN.

## Module cases

<!-- MODULE-FP: cases=479a8a458d73 -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /cases | page-cases-list | SCR-CASE-15 | REQ-CASE-17, REQ-CASE-06 | MSG_CASE_C08, MSG_CASE_C09 |
| /cases?dialog=cases-create | page-cases-create | SCR-CASE-11 | REQ-CASE-01 | MSG_CASE_C07, MSG_CASE_E10, MSG_CASE_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E15, MSG_GLOBAL_E16 |
| /cases?dialog=cases-quick-view | page-cases-quick-view | SCR-CASE-12 | REQ-CASE-38 |  |
| /cases/[id] | page-cases-detail | SCR-CASE-16 | REQ-CASE-06, REQ-CASE-34 | MSG_CASE_C08, MSG_CASE_C09, MSG_CASE_E04, MSG_GLOBAL_E15 |
| /cases/[id]?edit=1 | page-cases-detail | SCR-CASE-01 | REQ-CASE-34 | MSG_CASE_C04, MSG_CASE_C07, MSG_CASE_E10, MSG_CASE_E11, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E16 |
| /cases/[id]?edit=1&tab=financial | page-cases-financial | SCR-CASE-14 | REQ-CASE-34 | MSG_CASE_E11, MSG_CASE_W08, MSG_GLOBAL_E13, MSG_GLOBAL_E16 |
| /cases/[id]?dialog=cases-ticket | page-cases-ticket | SCR-CASE-02 | REQ-CASE-02, REQ-CASE-03, REQ-CASE-05, REQ-CASE-07, REQ-CASE-35, REQ-TSK-06 | MSG_CASE_C03, MSG_CASE_C05, MSG_CASE_C06, MSG_CASE_C10, MSG_CASE_C14, MSG_CASE_C15, MSG_CASE_C16, MSG_CASE_C17, MSG_CASE_E01, MSG_CASE_E04, MSG_CASE_E11, MSG_CASE_W05, MSG_CASE_W08, MSG_CASE_W11, MSG_SUB_W03, MSG_TSK_E09, MSG_TSK_I01, MSG_TSK_I02, MSG_GLOBAL_E01, MSG_GLOBAL_E02, MSG_GLOBAL_E03, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E16, MSG_GLOBAL_E17, MSG_CASE_I01 |
| /cases/[id]?dialog=cases-court-date | page-cases-court-date | SCR-CASE-03 | REQ-CASE-04 | MSG_CASE_C02, MSG_CASE_C04, MSG_CASE_C11, MSG_CASE_E05, MSG_CASE_E10, MSG_CASE_W01, MSG_CASE_W02, MSG_CASE_W03, MSG_CASE_W09, MSG_CASE_W10, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E16 |
| /cases/[id]?dialog=cases-court-history | page-cases-court-history | SCR-CASE-04 | REQ-CASE-04 |  |
| /cases/[id]?dialog=cases-court-documents | page-cases-court-documents | SCR-CASE-09 | REQ-CASE-13 | MSG_CASE_C13, MSG_CASE_W07, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E18 |
| /cases/[id]?dialog=cases-history | page-cases-history | entity:AuditEntry | REQ-CASE-35 |  |
| /cases/[id]/witnesses | page-cases-witnesses | SCR-CASE-05 | REQ-CASE-09, REQ-CASE-10 |  |
| /cases/[id]/letters | page-cases-letters | SCR-CASE-06 | REQ-CASE-11 | MSG_CASE_W06, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E18 |
| /cases/[id]/ticket-history | page-cases-ticket-history | SCR-CASE-07 | REQ-CASE-14, REQ-CASE-15, REQ-CASE-21 | MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /cases/[id]/work-sheet | page-cases-work-sheet | SCR-CASE-08 | REQ-CASE-12 | MSG_GLOBAL_E14 |
| /cases/watch-list | page-cases-watch-list | SCR-CASE-10 | REQ-CASE-16 | MSG_GLOBAL_E14 |
| /cases/letter-templates | page-cases-letter-templates | SCR-CASE-13 | REQ-CASE-39 | MSG_GLOBAL_E05, MSG_GLOBAL_E13 |

Ghi chú: Ticket (SCR-CASE-02) là dialog trên Case Details; `?dialog=cases-ticket` mở ticket đầu tiên của Case, thêm `&ticket=<id>` để chọn ticket khác. `/cases/[id]/witnesses` và `/cases/[id]/ticket-history` mở từ ticket, nhận `?ticket=<id>` (thiếu thì ticket đầu tiên). `cases-quick-view` mở từ dòng của `/cases` (thêm `&case=<id>`). Thêm ticket mới: `?dialog=cases-ticket&ticket=new` (thêm `&office=<id>` khi mở từ Create Case). `cases-history` nhận thêm `&ticket=<id>` để xem lịch sử một ticket (thiếu thì lịch sử Case). `cases-create` nhận `&client=<id>` (từ màn client). MSG_CASE_C13 (đặt ticket part là Appeal) hiện sau khi sinh Notice of Appeal ở `cases-court-documents`, không ở ticket.

Ghi chú: SCR-CASE-14 là tab của Case Details: trang `page-cases-detail` đọc `?tab=financial` (ở chế độ xem là nội dung chỉ đọc, ở `?edit=1&tab=financial` là các trường sửa được); `page-cases-financial` là nội dung tab.

Ghi chú: Các nút dẫn sang module khác (chỉ là liên kết): Trust Payment `/trust-accounting?dialog=trust-accounting-receipt&ticket=<id>`; Trust Disbursement `/trust-accounting?dialog=trust-accounting-disbursement&ticket=<id>`; Disclosure Request `/disclosure/new?case=<id>` (thêm `&additional=1` cho Additional) và tab Disclosure `/disclosure/cases/[id]`; Sub Contracting `/subcontracting/[id]`; Sub Contract Fee `/subcontracting?dialog=subcontracting-payments&ticket=<id>`; Payment `/payments?dialog=payments-payment&ticket=<id>`; Refund `/payments?dialog=payments-refund&ticket=<id>`; Tasks `/tasks?case=<id>`; Billing `/billing/[id]` (id là ticket).

Ghi chú: MSG_TSK_E09, MSG_TSK_I01, MSG_TSK_I02 và REQ-TSK-06 hiện ở nút Initial Tasks của ticket; MSG_SUB_W03 hiện khi đổi hoặc gỡ agent của ticket. Vai trò: chỉ ROLE-ADMIN: `/cases/letter-templates`; còn lại ROLE-STAFF và ROLE-ADMIN.

## Module disclosure

<!-- MODULE-FP: disclosure=ef660c47a396 -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /disclosure | page-disclosure-list | SCR-DISC-09 | REQ-DISC-06, REQ-DISC-12, REQ-DISC-17, REQ-DISC-18 | MSG_DISC_C06, MSG_DISC_C07, MSG_DISC_E06, MSG_DISC_E13, MSG_DISC_E15, MSG_DISC_E16, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E18 |
| /disclosure?dialog=disclosure-affidavit&mode=multiple | page-disclosure-affidavit | SCR-DISC-07 | REQ-DISC-17, REQ-DISC-18 | MSG_DISC_E13, MSG_DISC_E15, MSG_GLOBAL_E14, MSG_GLOBAL_E18 |
| /disclosure/[id] | page-disclosure-request | SCR-DISC-01 | REQ-DISC-01, REQ-DISC-02, REQ-DISC-03, REQ-DISC-04, REQ-DISC-05, REQ-DISC-06, REQ-DISC-12 | MSG_DISC_C04, MSG_DISC_C06, MSG_DISC_C07, MSG_DISC_E02, MSG_DISC_E04, MSG_DISC_E05, MSG_DISC_E11, MSG_DISC_E16, MSG_DISC_W01, MSG_DISC_W02, MSG_DISC_W03, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E18 |
| /disclosure/[id]?dialog=disclosure-missing-items | page-disclosure-missing-items | SCR-DISC-06 | REQ-DISC-16, REQ-DISC-02 | MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E24 |
| /disclosure/cases/[id] | page-disclosure-case | SCR-DISC-08 | REQ-DISC-01, REQ-DISC-02, REQ-DISC-08, REQ-DISC-09, REQ-DISC-10, REQ-DISC-19 | MSG_DISC_C01, MSG_DISC_C03, MSG_DISC_C05, MSG_DISC_C06, MSG_DISC_E08, MSG_DISC_E09, MSG_DISC_E14, MSG_DISC_E17, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /disclosure/cases/[id]?dialog=disclosure-ticket | page-disclosure-ticket | SCR-DISC-02 | REQ-DISC-07, REQ-DISC-08, REQ-DISC-09, REQ-DISC-10, REQ-DISC-19 | MSG_DISC_C01, MSG_DISC_C02, MSG_DISC_C03, MSG_DISC_C05, MSG_DISC_C06, MSG_DISC_E07, MSG_DISC_E08, MSG_DISC_E09, MSG_DISC_E14, MSG_DISC_E17, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /disclosure/overdue | page-disclosure-overdue | SCR-DISC-03 | REQ-DISC-13, REQ-DISC-06 | MSG_DISC_C07, MSG_DISC_E06, MSG_DISC_E16, MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /disclosure/ready | page-disclosure-ready | SCR-DISC-04 | REQ-DISC-14, REQ-DISC-08 | MSG_DISC_C01, MSG_DISC_C03, MSG_DISC_E08, MSG_DISC_E14 |
| /disclosure/unsent | page-disclosure-unsent | SCR-DISC-05 | REQ-DISC-15, REQ-DISC-03 |  |

Ghi chú: SCR-DISC-08 (tab Disclosure của Case) và SCR-DISC-02 (bảng điều khiển trên màn ticket) thuộc module này nhưng nằm trên màn của cases; để module dựng độc lập, mỗi SCR có route riêng trong `/disclosure/cases/[id]` (id là Case): tab là trang, bảng điều khiển ticket là dialog `disclosure-ticket` của trang đó (thêm `&ticket=<id>` để chọn ticket). Màn Case của cases chỉ liên kết sang `/disclosure/cases/[id]`.

Ghi chú: `/disclosure` là danh sách mọi request: dòng mở `/disclosure/[id]`, và mở dialog `disclosure-affidavit`. `/disclosure/[id]` (id là Disclosure) là SCR-DISC-01; `/disclosure/new?case=<id>` là chế độ tạo của cùng màn (thêm `&additional=1` cho Additional; không có dòng riêng vì cùng SCR), đích của nút Disclosure Request ở màn Case. Dialog `disclosure-missing-items` mở từ màn lập Additional; trường "Missing Items" chỉ có ở Additional. Dòng affidavit có `&mode=multiple` để thấy đủ sáu trường của SCR-DISC-07 ("Faxed Request Dates" chỉ có ở bản Multiple Faxed Requests, DOC-DISC-04); không có `mode` thì là bản thường DOC-DISC-03 (không có "Faxed Request Dates"), và mọi liên kết từ module khác (`/disclosure?dialog=disclosure-affidavit`) mở bản thường. `disclosure-ticket` nhận `&ticket=<id>` (thiếu thì ticket đầu của Case).

Ghi chú: Đích liên kết: nút Mở ticket của `/disclosure/overdue` (SCR-DISC-03) dẫn sang `/disclosure/cases/[id]?dialog=disclosure-ticket&ticket=<id>`. MSG_DISC_C06 và MSG_DISC_C07 mỗi mã có hai biến thể; C06 hiện ở huỷ request (`/disclosure/[id]`) và huỷ ticket khỏi request (tab và dialog), C07 ở gửi lại (`/disclosure/[id]`, `/disclosure/overdue`). Mọi trang của module dành cho ROLE-STAFF và ROLE-ADMIN.

## Module tasks

<!-- MODULE-FP: tasks=13b406c7f33b -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /tasks | page-tasks-list | SCR-TSK-04 | REQ-TSK-08, REQ-TSK-04, REQ-TSK-05 | MSG_TSK_C01, MSG_TSK_E04, MSG_TSK_E08, MSG_GLOBAL_E05, MSG_GLOBAL_E14 |
| /tasks?dialog=tasks-task | page-tasks-task | SCR-TSK-01 | REQ-TSK-01, REQ-TSK-02, REQ-TSK-03, REQ-TSK-04, REQ-TSK-05 | MSG_TSK_C01, MSG_TSK_E01, MSG_TSK_E02, MSG_TSK_E04, MSG_TSK_E08, MSG_TSK_W01, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /tasks?dialog=tasks-complete | page-tasks-complete | SCR-TSK-02 | REQ-TSK-03 | MSG_TSK_C02, MSG_TSK_E03, MSG_TSK_E10, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /tasks?dialog=tasks-transfer | page-tasks-transfer | SCR-TSK-03 | REQ-TSK-11 | MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /tasks/descriptions | page-tasks-descriptions | entity:CaseTaskDescription | REQ-TSK-09 | MSG_TSK_E07, MSG_GLOBAL_E13 |
| /tasks/descriptions?dialog=tasks-description | page-tasks-description | entity:CaseTaskDescription | REQ-TSK-09 | MSG_TSK_E05, MSG_TSK_W02, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |
| /tasks/initial-tasks | page-tasks-initial-tasks | entity:InitialTasks | REQ-TSK-10 | MSG_GLOBAL_E13 |
| /tasks/initial-tasks?dialog=tasks-initial-task | page-tasks-initial-task | entity:InitialTasks | REQ-TSK-10 | MSG_TSK_E05, MSG_TSK_E06, MSG_GLOBAL_E05, MSG_GLOBAL_E13 |

Ghi chú: SCR-TSK-01 và SCR-TSK-02 mở từ danh sách task (trên Case Details nút Tasks dẫn sang `/tasks`); `&task=<id>` chọn task. SCR-TSK-03 là dialog; đích của cảnh báo MSG_FIRM_W02 bên firm-setup. Tạo mới: `?dialog=tasks-task&ticket=<id>` (task mới trên ticket đó); `?dialog=tasks-description&id=new`, `?dialog=tasks-initial-task&id=new`. `/tasks` nhận `?case=<id>` và `?ticket=<id>` (bộ lọc sẵn; màn Case dẫn sang bằng `/tasks?case=<id>`). Xoá task, description và initial task hỏi lý do bằng hộp nhỏ mở bằng state (không có `?dialog=`).

Ghi chú: MSG_TSK_E09, MSG_TSK_I01, MSG_TSK_I02 (tạo task khởi tạo) hiện ở nút Initial Tasks của ticket, nằm trong dòng `cases-ticket` của module cases. Vai trò: chỉ ROLE-ADMIN: Reopen (REQ-TSK-04), `tasks-transfer`, `/tasks/initial-tasks` và dialog của nó; còn lại ROLE-STAFF và ROLE-ADMIN.

## Module billing

<!-- MODULE-FP: billing=ed884afdf2b5 -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /billing | page-billing-invoices | SCR-BIL-06 | REQ-BIL-18 |  |
| /billing/reports | page-billing-reports | SCR-BIL-04 | REQ-BIL-13, REQ-BIL-16 | MSG_GLOBAL_E31 |
| /billing/[id] | page-billing-ticket | SCR-BIL-01 | REQ-BIL-01, REQ-BIL-05, REQ-BIL-06, REQ-BIL-08, REQ-BIL-17, REQ-BIL-18 | MSG_BIL_E07, MSG_GLOBAL_E05, MSG_GLOBAL_E07, MSG_GLOBAL_E10, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E15, MSG_GLOBAL_E25 |
| /billing/[id]?dialog=billing-line | page-billing-line | SCR-BIL-02 | REQ-BIL-01, REQ-BIL-02, REQ-BIL-14 | MSG_GLOBAL_E07, MSG_GLOBAL_E13, MSG_GLOBAL_E16, MSG_GLOBAL_E29, MSG_GLOBAL_E31 |
| /billing/[id]?dialog=billing-expense | page-billing-expense | SCR-BIL-03 | REQ-BIL-05, REQ-BIL-14 | MSG_BIL_C01, MSG_GLOBAL_E07, MSG_GLOBAL_E13, MSG_GLOBAL_E16, MSG_GLOBAL_E29, MSG_GLOBAL_E31 |
| /billing/[id]?dialog=billing-statement | page-billing-statement | SCR-BIL-05 | REQ-BIL-12 | MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E31 |
| /billing/items | page-billing-items | entity:BillableItem | REQ-BIL-14 |  |
| /billing/items?dialog=billing-item | page-billing-item | entity:BillableItem | REQ-BIL-14 | MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E31 |
| /billing/cost-types | page-billing-cost-types | entity:CostType | REQ-BIL-14 |  |
| /billing/cost-types?dialog=billing-cost-type | page-billing-cost-type | entity:CostType | REQ-BIL-14 | MSG_GLOBAL_E13, MSG_GLOBAL_E24, MSG_GLOBAL_E31 |
| /billing/auto-billing | page-billing-auto-billing | entity:AutoBilling | REQ-BIL-15 |  |
| /billing/auto-billing?dialog=billing-auto-billing-row | page-billing-auto-billing-row | entity:AutoBilling | REQ-BIL-15 |  |

Ghi chú: `/billing/[id]` là Billing của ticket (id là Ticket), mở từ màn ticket của cases (liên kết). SCR-BIL-02 và SCR-BIL-03 là dialog trên trang này; `&line=<id>` / `&cost=<id>` chọn bản ghi, không có thì là form thêm mới. Dialog `billing-statement` lập cho client của ticket (chọn ít nhất một ticket, From và To bắt buộc; xem rồi phát hành PDF). Danh mục BillableItem và CostType mở từ hai dialog SCR (nút dẫn sang `/billing/items`, `/billing/cost-types`). `/billing` là danh sách invoice.

Ghi chú: `/billing/reports` gồm danh sách nợ (REQ-BIL-13), báo cáo client mới và Company Cases Report (REQ-BIL-16).

Ghi chú: Vai trò: chỉ ROLE-ADMIN: Void Invoice, History, Delete dòng phí và dòng chi phí (REQ-BIL-02, REQ-BIL-05, BR-BIL-06), `/billing/reports`, `/billing/auto-billing` và dialog của nó; còn lại ROLE-STAFF và ROLE-ADMIN. Nhãn RateType (REQ-BIL-14, chỉ ROLE-ADMIN sửa; STAFF bị MSG_GLOBAL_E28) thuộc `/billing/items`, không thêm route. History và hộp lý do Void/Delete mở bằng state trên `/billing/[id]` (không có `?dialog=`).

## Module payments

<!-- MODULE-FP: payments=88b7cc7d2a0a -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /payments | page-payments-list | SCR-PAY-06 | REQ-PAY-02, REQ-PAY-04, REQ-PAY-11, REQ-PAY-13 | MSG_PAY_E04, MSG_PAY_E13, MSG_PAY_E17, MSG_GLOBAL_E06, MSG_GLOBAL_E07 |
| /payments/reports | page-payments-reports | SCR-PAY-05 | REQ-PAY-10 | MSG_GLOBAL_E14, MSG_GLOBAL_E31 |
| /payments?dialog=payments-payment | page-payments-payment | SCR-PAY-01 | REQ-PAY-01, REQ-PAY-03 | MSG_PAY_E15, MSG_PAY_E16, MSG_GLOBAL_E09, MSG_GLOBAL_E13, MSG_GLOBAL_E15, MSG_GLOBAL_E23, MSG_GLOBAL_E25, MSG_GLOBAL_E26, MSG_GLOBAL_E27, MSG_GLOBAL_E29, MSG_GLOBAL_E30 |
| /payments?dialog=payments-refund | page-payments-refund | SCR-PAY-02 | REQ-PAY-05, REQ-PAY-12 | MSG_PAY_E05, MSG_PAY_E06 |
| /payments/returned | page-payments-returned | SCR-PAY-03 | REQ-PAY-06, REQ-TRU-10 | MSG_PAY_C02, MSG_PAY_C03, MSG_PAY_E07, MSG_PAY_E13, MSG_PAY_E17, MSG_TRU_W01, MSG_GLOBAL_E13, MSG_GLOBAL_E21, MSG_GLOBAL_W01, MSG_PAY_E18 |
| /payments/deposits | page-payments-deposits | SCR-PAY-07 | REQ-PAY-09, REQ-PAY-11 | MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /payments/deposits?dialog=payments-deposit&kind=cash-cheque | page-payments-deposit | SCR-PAY-04 | REQ-PAY-07 | MSG_PAY_E10, MSG_TRU_E15, MSG_GLOBAL_C01, MSG_GLOBAL_E19, MSG_GLOBAL_E20, MSG_GLOBAL_E27 |

Ghi chú: SCR-PAY-01 và SCR-PAY-02 (modal) mở "từ ticket đang mở": để module dựng độc lập, dialog nằm trên `/payments`; `&ticket=<id>` chọn ticket, màn ticket của cases dẫn sang đây bằng liên kết. `&payment=<id>` mở khoản thu ở chế độ sửa hoặc void (REQ-PAY-03). SCR-PAY-04 mở từ `/payments/deposits`. `payments-deposit` nhận `&kind=cash-cheque|card-debit` (mặc định `cash-cheque`); dòng bảng dùng `cash-cheque` vì đó là bản có đủ trường của SCR-PAY-04 ("Other Cheques & Problem Cheques", "Available Cheques from Trust Transfers" chỉ có ở cash/cheque; bản `card-debit` thay bằng phí ngân hàng ước tính).

Ghi chú: Void (REQ-PAY-04) là hộp xác nhận kèm lý do trên dòng của `/payments`. REQ-TRU-10 (NSF khoản nhận trust) và cảnh báo MSG_TRU_W01 (tiền của khoản nhận đã chuyển sang ticket khác) thể hiện ở `/payments/returned` vì dòng trust nằm cùng màn. `/payments/reports`: chọn một trong sáu báo cáo thu (DOC-PAY-05 đến DOC-PAY-10) và khoảng ngày, View hoặc PDF.

Ghi chú: Vai trò: ROLE-STAFF và ROLE-ADMIN: `/payments` (xem, mở receipt, số còn nợ), dialog `payments-payment` ở chế độ nhập khoản thu mới; chỉ ROLE-ADMIN: sửa và void khoản thu, `payments-refund`, `/payments/returned`, `/payments/deposits` và dialog, `/payments/reports`, History.

## Module trust-accounting

<!-- MODULE-FP: trust-accounting=1c140316d2dd -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /trust-accounting | page-trust-accounting-ledger | SCR-TRU-09 | REQ-TRU-03, REQ-TRU-09, REQ-TRU-11, REQ-TRU-12, REQ-TRU-24, REQ-TRU-25 | MSG_TRU_E08, MSG_TRU_E13, MSG_TRU_E14, MSG_TRU_W04, MSG_GLOBAL_E08, MSG_GLOBAL_E13, MSG_GLOBAL_E27, MSG_GLOBAL_W01 |
| /trust-accounting/reports | page-trust-accounting-reports | SCR-TRU-08 | REQ-TRU-13, REQ-TRU-14 | MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E29, MSG_GLOBAL_E31 |
| /trust-accounting?dialog=trust-accounting-receipt | page-trust-accounting-receipt | SCR-TRU-01 | REQ-TRU-01, REQ-TRU-02 | MSG_TRU_E01, MSG_TRU_E02, MSG_TRU_E08, MSG_GLOBAL_E05, MSG_GLOBAL_E06, MSG_GLOBAL_E13, MSG_GLOBAL_E15, MSG_GLOBAL_E23, MSG_GLOBAL_E27, MSG_GLOBAL_E29 |
| /trust-accounting?dialog=trust-accounting-disbursement | page-trust-accounting-disbursement | SCR-TRU-02 | REQ-TRU-06 | MSG_TRU_E21, MSG_TRU_W02, MSG_TRU_W03, MSG_GLOBAL_E08, MSG_GLOBAL_E13, MSG_GLOBAL_E15, MSG_GLOBAL_E26, MSG_GLOBAL_E27 |
| /trust-accounting?dialog=trust-accounting-adjust | page-trust-accounting-adjust | SCR-TRU-04 | REQ-TRU-04 | MSG_TRU_E08, MSG_TRU_E23, MSG_GLOBAL_E08, MSG_GLOBAL_E13, MSG_GLOBAL_E23, MSG_GLOBAL_E27 |
| /trust-accounting?dialog=trust-accounting-refund | page-trust-accounting-refund | SCR-TRU-05 | REQ-TRU-07 | MSG_TRU_E03, MSG_TRU_W03, MSG_GLOBAL_E08, MSG_GLOBAL_E15, MSG_GLOBAL_E23, MSG_GLOBAL_E27 |
| /trust-accounting?dialog=trust-accounting-transfer | page-trust-accounting-transfer | SCR-TRU-06 | REQ-TRU-08 | MSG_TRU_E08, MSG_TRU_E16, MSG_TRU_E18, MSG_TRU_E22, MSG_GLOBAL_E08, MSG_GLOBAL_E13, MSG_GLOBAL_E23, MSG_GLOBAL_E27 |
| /trust-accounting?dialog=trust-accounting-opening | page-trust-accounting-opening | SCR-TRU-07 | REQ-TRU-27 | MSG_TRU_E24, MSG_GLOBAL_E13, MSG_GLOBAL_E23, MSG_GLOBAL_E27 |
| /trust-accounting/deposits | page-trust-accounting-deposits | SCR-TRU-10 | REQ-TRU-24, REQ-TRU-25 |  |
| /trust-accounting/deposits?dialog=trust-accounting-deposit | page-trust-accounting-deposit | SCR-TRU-03 | REQ-TRU-05 | MSG_TRU_E04, MSG_GLOBAL_C01, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E15, MSG_GLOBAL_E19, MSG_GLOBAL_E20, MSG_GLOBAL_E29 |

Ghi chú: SCR-TRU-01 (mở từ màn client hoặc case, nút Trust Payment) và SCR-TRU-02 (mở từ màn case, nút Trust Disbursement) là modal; dialog nằm trên `/trust-accounting` để module dựng độc lập, `&ticket=<id>` chọn ticket, màn client và case của module khác dẫn sang bằng liên kết. `trust-accounting-deposit` mở từ `/trust-accounting/deposits` (nút Trust Deposit). Chế độ sửa của `trust-accounting-receipt` và `trust-accounting-adjust` (mở từ hàng) nhận `&entry=<ctt id>` (thắng `&ticket`).

Ghi chú: REQ-TRU-02 (sửa người trả, tên trên cheque, số cheque) là chế độ sửa của `trust-accounting-receipt`: ba ô đó sửa được, các ô còn lại chỉ đọc. Đảo khoản nhận, đảo lệnh chi, đảo NSF (REQ-TRU-03, 09, 11) là hộp xác nhận kèm lý do trên dòng của danh sách. `trust-accounting-adjust` mở từ dòng khoản nhận đã lên phiếu nộp (cạnh nút Đảo); trường của `-adjust`, `-refund`, `-transfer`, `-opening` lấy từ bước 1 của REQ-TRU-04, 07, 08, 27. `/trust-accounting/reports`: sổ trust (DOC-TRU-05 ledger, DOC-TRU-06 receipts journal, DOC-TRU-07 disbursements journal / lịch sử chi trust, DOC-TRU-08 balances listing, DOC-TRU-10 deposit listing; REQ-TRU-13) và Year End Unchanged Balances (ngày chọn, số tháng N; REQ-TRU-14). REQ-TRU-10 (ghi NSF khoản nhận trust) thể hiện ở `/payments/returned` (dòng trust của SCR-PAY-03); module này không có màn NSF riêng, chỉ có Đảo NSF (REQ-TRU-11) ở danh sách.

Ghi chú: Vai trò: ROLE-STAFF chỉ thấy khoản nhận và receipt của case đang làm và dialog `trust-accounting-receipt`; mọi việc còn lại chỉ ROLE-ADMIN (disbursement, adjust, refund, transfer, opening, deposits, reports, đảo, History). Mục menu "Trust Accounting" và "Trust Deposits" chỉ ROLE-ADMIN; ROLE-STAFF vào trang này từ nút "Trust Payment" của client/case và chỉ thấy tab Receipts của case đang làm (SCR-TRU-09, rbac).

## Module bank-reconciliation

<!-- MODULE-FP: bank-reconciliation=079863d6abac -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /bank-reconciliation | page-bank-reconciliation-month | SCR-BNK-01 | REQ-BNK-01, REQ-BNK-02, REQ-BNK-03, REQ-BNK-04, REQ-BNK-05, REQ-BNK-06 | MSG_BNK_E01, MSG_BNK_E02, MSG_BNK_E03, MSG_BNK_E10, MSG_BNK_E11, MSG_BNK_I01, MSG_BNK_W01, MSG_GLOBAL_E07, MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E22 |
| /bank-reconciliation?dialog=bank-reconciliation-adjustment | page-bank-reconciliation-adjustment | SCR-BNK-02 | REQ-BNK-04 | MSG_BNK_E04, MSG_BNK_E05, MSG_BNK_E06, MSG_BNK_E07, MSG_GLOBAL_E07 |
| /bank-reconciliation/history | page-bank-reconciliation-history | SCR-BNK-03 | REQ-BNK-07, REQ-BNK-06 | MSG_GLOBAL_E14 |
| /bank-reconciliation/cut-off | page-bank-reconciliation-cut-off | SCR-BNK-04 | REQ-BNK-08, REQ-BNK-01, REQ-BNK-05 | MSG_BNK_E03, MSG_BNK_E06, MSG_BNK_E08, MSG_BNK_E09, MSG_BNK_E12, MSG_BNK_E13, MSG_GLOBAL_E07, MSG_GLOBAL_E13, MSG_GLOBAL_E23 |

Ghi chú: `/bank-reconciliation` là SCR-BNK-01 (trang); SCR-BNK-02 là dialog trên trang đó (nút New Bank Error/Adjustment). Không có tham số động. Toàn module chỉ ROLE-ADMIN (ẩn mục điều hướng với ROLE-STAFF).

## Module subcontracting

<!-- MODULE-FP: subcontracting=4d1c520b0fc0 -->
| Route | Trang | Nguồn màn | REQ thể hiện | MSG |
|---|---|---|---|---|
| /subcontracting | page-subcontracting-list | SCR-SUB-04 | REQ-SUB-14 |  |
| /subcontracting?dialog=subcontracting-payments | page-subcontracting-payments | SCR-SUB-02 | REQ-SUB-04, REQ-SUB-05, REQ-SUB-06, REQ-SUB-07, REQ-SUB-14 | MSG_CASE_E11, MSG_SUB_E02, MSG_SUB_E03, MSG_SUB_E04, MSG_SUB_W01, MSG_SUB_W02, MSG_SUB_W03, MSG_SUB_W04, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E23 |
| /subcontracting/[id] | page-subcontracting-case | SCR-SUB-01 | REQ-SUB-01, REQ-SUB-02, REQ-SUB-03 | MSG_CASE_E11, MSG_SUB_W02, MSG_SUB_W03, MSG_GLOBAL_E05, MSG_GLOBAL_E13, MSG_GLOBAL_E14 |
| /subcontracting/reports | page-subcontracting-reports | SCR-SUB-03 | REQ-SUB-11, REQ-SUB-12, REQ-SUB-15 | MSG_GLOBAL_E13, MSG_GLOBAL_E14, MSG_GLOBAL_E16, MSG_GLOBAL_E31 |

Ghi chú: `/subcontracting/[id]` là SCR-SUB-01 (id là Case; mở từ Case Details bằng nút Sub Contracting); nút Agent Companies dẫn sang `/firm-setup/catalogs?catalog=agent-company`. SCR-SUB-02 là "thanh bên của ticket": để module dựng độc lập, thanh bên là dialog trên `/subcontracting` (`&ticket=<id>`), và ticket của cases dẫn sang bằng nút Sub Contract Fee. Vai trò: chỉ ROLE-ADMIN: Void và History của dialog, `/subcontracting/reports`; còn lại ROLE-STAFF và ROLE-ADMIN.

## Không có màn

| ID | Lý do |
|---|---|
| REQ-BIL-03 | Thao tác hợp đồng giữa module (Auto-bill khi task Complete), không có giao diện |
| REQ-BIL-04 | Thao tác hợp đồng giữa module (Lập dòng phí lần ra toà), không có giao diện |
| REQ-BIL-07 | Thao tác hợp đồng giữa module (Phát hành invoice trong giao dịch trả), không có giao diện |
| REQ-BIL-09 | Thao tác hợp đồng giữa module (Tính số còn nợ theo dòng và theo ticket), không có giao diện |
| REQ-BIL-10 | Thao tác hợp đồng giữa module (Ghi số đã trả và số còn nợ), không có giao diện |
| REQ-BIL-11 | Thao tác hợp đồng giữa module (Kiểm ticket còn invoice đã phát hành), không có giao diện |
| REQ-BIL-19 | Thao tác hợp đồng giữa module (Xoá mềm dòng phí và chi phí cùng ticket), không có giao diện |
| REQ-BIL-20 | Thao tác hợp đồng giữa module (Khôi phục dòng phí và chi phí cùng ticket), không có giao diện |
| REQ-BIL-21 | Thao tác hợp đồng giữa module (Xoá nợ còn lại của dòng), không có giao diện |
| REQ-BIL-22 | Thao tác hợp đồng giữa module (Liệt kê BillableItem chọn được), không có giao diện |
| REQ-BIL-23 | Thao tác hợp đồng giữa module (Kiểm task có dòng auto-bill còn hiệu lực), không có giao diện |
| REQ-BIL-24 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-BIL-25 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-BIL-26 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-BNK-09 | Thao tác hợp đồng giữa module (Trả ngày đối chiếu gần nhất cho trust-accounting, payments), không có giao diện |
| REQ-CASE-18 | Thao tác hợp đồng giữa module (Xoá mềm các Case khi xoá client), không có giao diện |
| REQ-CASE-19 | Thao tác hợp đồng giữa module (Khôi phục Case khi khôi phục client), không có giao diện |
| REQ-CASE-20 | Thao tác hợp đồng giữa module (Tìm Case theo File Number cho clients), không có giao diện |
| REQ-CASE-22 | Thao tác hợp đồng giữa module (Lưu bản PDF bất biến cho mọi module phát hành giấy tờ), không có giao diện |
| REQ-CASE-23 | Thao tác hợp đồng giữa module (Ghi ngày disclosure lên ticket cho disclosure), không có giao diện |
| REQ-CASE-24 | Thao tác hợp đồng giữa module (Ghi giao agent và phí sub cho subcontracting), không có giao diện |
| REQ-CASE-25 | Thao tác hợp đồng giữa module (Cung cấp CAP của Case cho capped billing), không có giao diện |
| REQ-CASE-26 | Thao tác hợp đồng giữa module (Cung cấp thuế suất của ticket), không có giao diện |
| REQ-CASE-27 | Thao tác hợp đồng giữa module (Cung cấp office hiện tại của ticket), không có giao diện |
| REQ-CASE-28 | Thao tác hợp đồng giữa module (Kiểm client còn ticket chưa xoá), không có giao diện |
| REQ-CASE-29 | Thao tác hợp đồng giữa module (Tìm ticket theo POT); thể hiện ở ô tìm toàn cục, nhóm "Tickets" (không phải trang) |
| REQ-CASE-30 | Thao tác hợp đồng giữa module (Liệt kê ticket đã xoá), không có giao diện |
| REQ-CASE-31 | Thao tác hợp đồng giữa module (Liệt kê ticket chưa xoá cho báo cáo của clients), không có giao diện |
| REQ-CASE-32 | Thao tác hợp đồng giữa module (Liệt kê cặp witness–ticket cho kiểm xung đột client), không có giao diện |
| REQ-CASE-33 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-CASE-36 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-CASE-37 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-DISC-11 | Thao tác hợp đồng giữa module (Huỷ yêu cầu disclosure chưa nhận của một ticket khi cases ghi disposition), không có giao diện |
| REQ-FIRM-11 | Seed dữ liệu lúc go-live do đội triển khai chạy, không có giao diện |
| REQ-FIRM-12 | Thao tác hợp đồng giữa module (Dịch vụ cấu hình cho module khác), không có giao diện |
| REQ-FIRM-13 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-FIRM-14 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-PAY-08 | Hệ thống tự lập phiếu nộp e-transfer trong giao dịch thu tiền, không có giao diện riêng |
| REQ-PAY-14 | Thao tác hợp đồng giữa module (Ghi khoản thu khi trả phí bằng trust), không có giao diện |
| REQ-PAY-15 | Thao tác hợp đồng giữa module (Kiểm ticket còn khoản thu general trước khi xoá), không có giao diện |
| REQ-PAY-18 | Thao tác hợp đồng giữa module (Liệt kê Payment của ticket cho billing), không có giao diện |
| REQ-PAY-19 | Thao tác hợp đồng giữa module (Đảo ghi nhận trả phí bằng trust), không có giao diện |
| REQ-SUB-08 | Thao tác hợp đồng giữa module (Kiểm SubPayment trước khi xoá ticket), không có giao diện |
| REQ-SUB-09 | Thao tác hợp đồng giữa module (Xoá mềm và khôi phục SubPayment chưa trả cùng ticket), không có giao diện |
| REQ-SUB-10 | Thao tác hợp đồng giữa module (Kiểm SubPayment khi đổi hoặc gỡ AgentCompany), không có giao diện |
| REQ-TRU-15 | Thao tác hợp đồng giữa module (Tính số dư trust theo ticket), không có giao diện |
| REQ-TRU-16 | Thao tác hợp đồng giữa module (Ghi khoản nhận trust khi khoản thu general trả thừa), không có giao diện |
| REQ-TRU-17 | Thao tác hợp đồng giữa module (Kiểm ticket hoặc client có giao dịch trust), không có giao diện |
| REQ-TRU-18 | Thao tác hợp đồng giữa module (Đặt và bỏ dấu clear của khoản nhận trust), không có giao diện |
| REQ-TRU-19 | Thao tác hợp đồng giữa module (Liệt kê lệnh chi trust, đặt và bỏ dấu clear), không có giao diện |
| REQ-TRU-20 | Thao tác hợp đồng giữa module (Liệt kê phiếu nộp trust, đánh dấu và bỏ dấu đã đối chiếu), không có giao diện |
| REQ-TRU-22 | Thao tác hợp đồng giữa module (Liệt kê và gắn cheque trả phí vào phiếu nộp general), không có giao diện |
| REQ-TRU-23 | Thao tác hợp đồng giữa module (Yêu cầu phi chức năng (nfr.md)), không có màn |
| REQ-TRU-26 | Thao tác hợp đồng giữa module (Liệt kê dòng phiếu nộp trust kèm trạng thái khoản cho NSF), không có giao diện |
| REQ-TRU-28 | Thao tác hợp đồng giữa module (Tổng số dư sổ sách trust theo tài khoản tại một ngày), không có giao diện |
| REQ-TRU-29 | Thao tác hợp đồng giữa module (Liệt kê khoản nhận trust chưa lên phiếu nộp), không có giao diện |
| REQ-TRU-30 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-TRU-31 | Yêu cầu phi chức năng (nfr.md), không có màn |
| REQ-TSK-07 | Thao tác hợp đồng giữa module (Đọc task đã hoàn thành cho Case Chronology (thao tác hợp đồng cho cases)), không có giao diện |
| REQ-TSK-12 | Thao tác hợp đồng giữa module (Đếm task Open giao cho một user (thao tác hợp đồng cho firm-setup)), không có giao diện |

## Tham số mẫu

| Route | Tham số | Giá trị |
|---|---|---|
| /clients/[id] | id | cli-0001 |
| /clients/[id]?dialog=clients-conflict-check | id | cli-0002 |
| /clients/[id]?dialog=clients-financial-report | id | cli-0001 |
| /clients/[id]/history | id | cli-0001 |
| /cases/[id] | id | case-24117 |
| /cases/[id]?edit=1&tab=financial | id | case-24117 |
| /cases/[id]?dialog=cases-ticket | id | case-24117 |
| /cases/[id]?dialog=cases-court-date | id | case-24117 |
| /cases/[id]?dialog=cases-court-history | id | case-24083 |
| /cases/[id]?dialog=cases-court-documents | id | case-24117 |
| /cases/[id]?dialog=cases-history | id | case-24117 |
| /cases/[id]/witnesses | id | case-24117 |
| /cases/[id]/letters | id | case-24117 |
| /cases/[id]/ticket-history | id | case-24117 |
| /cases/[id]/work-sheet | id | case-24117 |
| /disclosure/[id] | id | dsc-0036 |
| /disclosure/[id]?dialog=disclosure-missing-items | id | dsc-0036 |
| /disclosure/cases/[id] | id | case-24035 |
| /disclosure/cases/[id]?dialog=disclosure-ticket | id | case-24117 |
| /billing/[id] | id | tkt-0002 |
| /billing/[id]?dialog=billing-line | id | tkt-0004 |
| /billing/[id]?dialog=billing-expense | id | tkt-0014 |
| /billing/[id]?dialog=billing-statement | id | tkt-0002 |
| /subcontracting/[id] | id | case-24077 |
