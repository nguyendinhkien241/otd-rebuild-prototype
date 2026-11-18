# Module billing — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label(exact)`). Dòng SCR không có nhãn trong ngoặc kép (tab "Lọc theo trạng thái") thì dùng nhãn ghi trong bảng dưới và gắn `[ĐỀ XUẤT]`.
- testid theo `CLAUDE.md`: gốc trang `page-<slug>`; dialog `dlg-<slug>` + thân `page-<slug>` do `FormDialog` tự đặt. Select = `select-<slug>-<trường>`, ô còn lại (ComboBox, DatePicker, NumberField, TextField, Checkbox, RadioGroup) = `input-<slug>-<trường>`. Hàng bảng `data-row="<loại>" data-<khoá>`. Nút đầu trang `<slug>-btn-<hành động>`; `moreTestId="<slug>-btn-more"`.
- **Mẫu danh sách** (dùng cho `/billing`, `/billing/items`, `/billing/cost-types`): `<PageBody fill>` · `PageHeader` · `DataTable fillHeight` 25 dòng/trang; `StatusTabs` ở `toolbarStart`, ô tìm ở `search` cùng hàng; bấm cả hàng = `onRowAction`; menu ⋯ của hàng = `rowActions`; cột có JSX phải khai `width`; ô tiền `MoneyCell` (căn phải, `owing` khi nợ > 0), ô ngày `DateCell`, mã định danh `Mono`.
- **Mẫu tổng quan** (`/billing/[id]`): theo DESIGN §5 "Tổng quan thực thể" (breadcrumb, đầu trang, `Banner`, `SummaryStrip`, `InfoPanel`, `Tabs variant="card"`; khối cách nhau `gap-6`; không ô tìm trên trang).
- **Mẫu báo cáo** (`/billing/reports`): `PageHeader` (primary "View", secondary "PDF") + `form` các ô lọc theo lưới 6 cột (`FormSection`, không thẻ) + bảng "Result" bên dưới. Nút "PDF" chỉ `toast.info("<tên báo cáo> PDF opened")`.
- **Mở PDF, hộp lý do, lịch sử, ghi audit, không quyền** dùng đúng bản của Đợt 0 (`plan/_shared.md` §4–5), module không tự dựng:
  - mở PDF: `openSnapshot(snapshotId)` của `@/entities/snap-shot` (PDF giả: toast "Opened <ReportName>", không thấy → `MSG_GLOBAL_E14`);
  - hộp lý do: `ReasonDialog` của `@/shared/ui` mở bằng state (không `?dialog=`); ô `input-<slug>-reason`, nút xác nhận `<slug>-btn-confirm`; thao tác phá dữ liệu `tone="danger"`; `notice` cho Banner (vd `MSG_GLOBAL_E10`); `onConfirm` trả `false` để giữ hộp mở khi bị chặn. Dùng cho Void Invoice, Delete dòng phí, Delete chi phí, Delete BillableItem/CostType;
  - lịch sử: `HistoryDialog` với `rows = historyRows(useAuditEntries(), { entity, recordIds, userName })` (REQ-BIL-17; chỉ ROLE-ADMIN);
  - audit: `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` ngay sau mỗi `create*`/`update*` nghiệp vụ (BR-FIRM-23): entity "TicketBillable", "Cost", "Invoice", "BillableItem", "CostType", "AutoBilling";
  - trang chỉ ROLE-ADMIN mà ROLE-STAFF vào bằng URL: `PageBody data-testid="page-<slug>"` + `PageHeader` chỉ tiêu đề + `<NoAccess backHref="/billing" backLabel="Back to Billing" />`. Mục dẫn tới trang đó ẩn hẳn với ROLE-STAFF.
- **Bộ lọc** theo DESIGN §5: một ô lọc ngang hàng tab/tìm đặt ở `toolbarStart` sau `StatusTabs`; từ hai ô trở lên trong `FilterBar` ngay trên bảng; `/billing/reports` là form (không phải bộ lọc của bảng): giữ `form` lưới 6 cột.
- **Dialog mở bằng URL** dùng `useDialogParam(slug, { clear })`: `billing-line` `clear: ["line"]`, `billing-expense` `clear: ["cost"]`, `billing-statement` `clear: ["tickets"]`, `billing-item` `clear: ["id"]`, `billing-cost-type` `clear: ["id"]`, `billing-auto-billing-row` `clear: ["action"]`. Đóng bỏ `dialog` và các tham số đó; mở kèm tham số bằng `openWith`.
- **Mục ⋯ của hàng** (`RowAction`): vai không có quyền (rbac `X`) → `isHidden`; vai có quyền nhưng bản ghi sai trạng thái → `isDisabled` + `disabledReason` (trừ khi SCR ghi "ẩn").
- **Nút Delete trong dialog**: `onDelete` + `isDeleteDisabled` + `deleteDisabledReason` của `FormDialog`; chữ mặc định "Delete", không cần `deleteLabel`.
- **REQ-BIL-03 và REQ-BIL-04 không có màn**: do tasks và cases gọi `planAutoBillLine` (task Complete) và `planAppearanceFee` (sau "New Court Date", hộp `MSG_CASE_C02`) của `@/shared/lib/ticket-money`, rồi `createTicketBillable(draft)` và phát hành riêng dòng đó bằng `planInvoiceIssue`. Billing không dựng thêm; cấu hình `/billing/auto-billing` là dữ liệu mà `planAppearanceFee` đọc (`autoBillings`, `actions`).
- Tiền hiển thị bằng `formatMoney`/`formatDate` của `@/shared/lib/format`; số tiền chỉ tính qua lib (xem "Logic giả"); toast thành công bằng chữ Anh ngắn, giá trị chèn viết kiểu mẫu (`Invoice ${number} issued`, `No invoice matches "${query}".`); thông báo nghiệp vụ qua `msg("MSG_…")`.
- **MSG có chỗ chèn:** đọc `src/shared/lib/messages.ts` trước khi dựng. Mã có `{tên}` trong `MESSAGES` (nhóm `MSG_BNK_*`) gọi `msg(code, { tên: giá trị })` với đúng khoá trong file; mã có trong `MESSAGE_PARTS` (`null` = chỗ chèn: `MSG_GLOBAL_E08`, `E09`, `E10`, `E27`, `MSG_PAY_E04`, `E05`, `E06`, `E15`, `E16`, `C02`, `MSG_TRU_W01`, `W02`…) hiện từng đoạn chữ xen với giá trị hoặc danh sách (JSX); không viết lại câu.
- Không viết cứng chuỗi MSG; xác nhận thao tác phá dữ liệu bằng `ReasonDialog` (có lý do) hoặc `ConfirmDialog`.

### Phân tầng (FSD)
- Trang: `src/pages/billing-invoices`, `billing-ticket`, `billing-reports`, `billing-items`, `billing-cost-types`, `billing-auto-billing`.
- Dialog form (feature, mỗi cái nhận callback từ trang, tự dùng `useDialogParam`): `src/features/billing-line`, `billing-expense`, `billing-statement`, `billing-item`, `billing-cost-type`, `billing-auto-billing-row`.
- Widget dùng chung giữa các trang của module: `src/widgets/billing-core` chỉ còn cột và hook nối dữ liệu hiển thị (`useInvoiceRows`, `useTicketBilling(ticketId)`); `ReasonDialog`, `HistoryDialog`, `NoAccess`, `openSnapshot` lấy từ Đợt 0, không nằm trong `billing-core`. **Chỉ pages import `billing-core`**; feature không import widget và không import feature khác: feature chỉ gọi hook `@/entities/*` và hàm thuần của `@/shared/lib`.
- **Hàm thuần** `@/shared/lib/ticket-money` (Đợt 0, đã có; chữ ký ở `plan/_shared.md` §1). Không tạo file này và không viết lại công thức. Quy tắc P19: không dialog nào của billing cần thao tác của feature module khác (liên kết sang payments, trust, cases đều bằng URL), nên không có widget "dialog liên module".
- Trang `src/pages/billing-*` re-export từ `app/billing/**/page.tsx`. Route động: `app/billing/[id]/page.tsx`; `/billing/reports`, `/billing/items`, `/billing/cost-types`, `/billing/auto-billing` là thư mục tĩnh (thắng `[id]`).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useInvoices`, `createInvoice`, `updateInvoice` (invoice) | danh sách invoice, phát hành, void | `Status` Issued, Void |
| `useTicketBillables`, `createTicketBillable`, `updateTicketBillable` (ticket-billable) | dòng phí | gồm bản ghi `ynDeleted`: trang tự lọc |
| `useCosts`, `createCost`, `updateCost` (cost) | chi phí | như trên |
| `useBillableItems`, `useCostTypes`, `useRateTypes`, `useAutoBillings`, `useAutoBillingActions` | danh mục, cấu hình | CRUD qua hàm `create/update/remove` của slice |
| `useTickets`, `useCases`, `useClients` | nối ticket → case → client (`Ticket.fkTicketFileNumberID` là id của Case, vd `case-24117`) | không ghi |
| `useTaxRates` | danh sách Tax, thuế suất | `TaxRate` là phần trăm (13 = 13%); `SystemCode` `exempt`, `mixed` |
| `useUsers`, `useOffices`, `useBillingCompanies`, `useAgentCompanies`, `useSources` | nhãn "Issued By", "Employee", báo cáo | |
| `useSnapShots`, `createSnapShot` (snap-shot) | PDF giả của invoice và statement | |
| `useAuditEntries` (audit-entry) | hộp lịch sử | chỉ đọc |
| `useCaseTaskDescriptions` (case-task-description) | kiểm "đã dùng" của BillableItem (BR-BIL-20) | chỉ đọc |
| `useOffenseSections`, `useOffenseWordings`, `useCourts`, `useDispositions` | cột Company Cases Report | chỉ đọc |
| `issueNumber("invoice")` (number-sequence) | cấp số invoice | trả `undefined` → `msg("MSG_GLOBAL_E15")` |
| `useSession()` (`@/shared/lib/session`) | vai và user hiện tại | |

### Nav
- Mục menu "Billing" (`id: billing`, nhóm Finance, `/billing`, ROLE-STAFF và ROLE-ADMIN) đã có trong `NAV`; module **không thêm mục menu**. `/billing/reports`, `/billing/auto-billing` (chỉ ROLE-ADMIN) mở từ menu ⋯ của `/billing`; `/billing/items`, `/billing/cost-types` mở từ hai dialog dòng phí và chi phí.

### Quyền theo vai
- Chỉ ROLE-ADMIN: "Void Invoice", "History", "Delete" dòng phí và dòng chi phí, `/billing/reports`, `/billing/auto-billing` và dialog của nó, sửa nhãn RateType (rbac: ROLE-STAFF = X, nên nút "Edit" của RateType **ẩn hẳn** với ROLE-STAFF, không toast lỗi; `MSG_GLOBAL_E28` chỉ còn là chốt khi ROLE-ADMIN cố đổi mã hay xoá mục hệ thống, mà màn không cho). Mọi thứ khác cả hai vai.
- Mục ⋯ không có quyền thì **ẩn** (`isHidden`). Trang chỉ ROLE-ADMIN: `NoAccess`.

### Logic giả (chỉ demo)
Mọi công thức tiền nằm ở `@/shared/lib/ticket-money` (Đợt 0, chữ ký đầy đủ: `plan/_shared.md` §1; trang gọi hook entities lấy mảng, **lọc theo `fkTicketID` trước** khi gọi hàm một-ticket). Bảng nối nhu cầu của trang với hàm:

| Trang / chỗ dùng | Hàm của lib | Nguồn |
|---|---|---|
| "Balance Owing" từng dòng phí | `feeOwing(line)`; cờ "before CAP" = `isBeforeCap(line)` | BR-BIL-17, REQ-BIL-09 |
| "Balance Owing" từng chi phí | `costOwing(cost)`; "paid" = `costPaid(cost)` | BR-BIL-17, D-BIL-42 |
| "Balance Owing", "Paid" của ticket (SummaryStrip, `/billing/reports`, statement) | `ticketOwing(fees, costs)`, `ticketPaid(fees, costs)`; "Total Fee" của báo cáo = `ticketFee(fees, costs)` (gồm chi phí) | REQ-BIL-09 |
| "Invoiced", "Uninvoiced" của SummaryStrip | `feeAmount(line)` cộng `Cost.Amount`, nhóm bằng `isInvoiced` | BR-BIL-17 |
| cột "Total" của `/billing` và tab "Invoices" | `invoiceTotal(invoice, fees, costs)` (Void trả `undefined`, để trống) | BR-BIL-15, BR-BIL-11 |
| "Sub Total" của dialog dòng phí; Tax khi lưu | `lineTax(rate, qty, taxPercent)`, `lineSubTotal(rate, qty, taxPercent)`; thuế mặc định `lineTaxRateFor(ticket.fkTaxRateID, date, taxRates, ProgramSettings.fkTaxRateID)` (trả `undefined` → `MSG_GLOBAL_E16`) | BR-BIL-03, BR-FIRM-15, 16 |
| đổi thuế của chi phí (`MSG_BIL_C01` "Add tax") | `roundHalfEven(Amount × (1 + thuế mới / 100))` | BR-BIL-14, CBR-14 |
| báo cáo nợ nhiều ticket | `owingByTicket(fees, costs)` | REQ-BIL-13 |
| "In Trust" của báo cáo nợ và statement | `trustBalances(...)` của `@/shared/lib/trust-balance` (đoạn `useTrustBalances` ở `plan/_shared.md` §2) | D-BIL-23 |

Kiểm với mock: tkt-0002 còn nợ 150.50 (113.00 + 37.50); case-24117 = 278.00 + 150.50 = 428.50.

- **Phát hành** ("Invoice Selected"): đúng đoạn 6 dòng của `plan/_shared.md` §1 "Phát hành invoice":
  - `planInvoiceIssue({ ticket, fees: Uninvoiced đã chọn, costs: Uninvoiced đã chọn, capCase: Case của ticket, issuedTotal: caseIssuedTotal(ticketIds của Case, mọi dòng phí, mọi invoice), taxRates, nextInvoiceNumber: () => issueNumber("invoice"), userId, now })`;
  - trả `error` → `toast.error(msg(plan.error))` (`MSG_GLOBAL_E25` chưa chọn dòng, `MSG_GLOBAL_E05` dòng đã đổi, `MSG_BIL_E07` thuế `mixed`, `MSG_GLOBAL_E15` dãy số chưa có số bắt đầu), không ghi gì, không lấy số;
  - được: `createSnapShot(plan.snapshot)`, `createInvoice({ ...plan.invoice, fkSnapshotID })`, `updateTicketBillable` theo `plan.feeUpdates`, `updateCost` theo `plan.costIds`, `logAudit` ("Invoice", "Created"), `toast.success(\`Invoice ${plan.invoiceNumber} issued\`)`, `openSnapshot`. Không tự cấp số, không tự tính CAP.
- Void: chặn nếu có dòng của invoice có số đã trả ròng > 0 hoặc `WriteOffAmount > 0` (BR-BIL-11) → `MSG_GLOBAL_E10` kèm danh sách dòng; cho phép → `Invoice.Status = "Void"` (+ `VoidReason`, `VoidDate`, `fkVoidUserID`), các dòng về Uninvoiced (`fkInvoiceID`, `DiscountAmount`, `TaxReal`, `Total` đặt `undefined`).
- Thuế `mixed` (`TaxRate.SystemCode = "mixed"`) ở dòng phí hoặc chi phí chọn phát hành: `planInvoiceIssue` trả `MSG_BIL_E07` (BR-BIL-21); `Banner` `banner-billing-ticket-mixed-tax` hiện sẵn khi có dòng Uninvoiced mang thuế `mixed`.
- Void và xoá mềm không có hàm trong lib: ghi bằng `updateInvoice`/`updateTicketBillable`/`updateCost` rồi `logAudit` ("Voided", "Soft-deleted", kèm `reason`).

## Luồng

| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Billing" (ROLE-STAFF, ROLE-ADMIN) | mở | `/billing` | — | Lập hoá đơn, bước 3 |
| `/billing` | bấm cả hàng, "Open Billing" (⋯ hàng), link "Invoice #" | `/billing/<ticketId>` | — | bước 3 |
| `/billing` | "View PDF" (⋯ hàng) | mở PDF (toast, `openSnapshot`) | ở lại | bước 3 |
| `/billing` | ⋯ đầu trang "Reports" (ROLE-ADMIN) | `/billing/reports` | — | |
| `/billing` | ⋯ đầu trang "Auto-Billing" (ROLE-ADMIN) `[ĐỀ XUẤT]` | `/billing/auto-billing` | — | |
| Màn Case, hàng ticket, nút "Billing" (cases) | bấm | `/billing/<ticketId>` | — | bước 1 |
| `/billing/[id]` | breadcrumb "Billing" | `/billing` | — | |
| `/billing/[id]` | "Add Billing" (secondary) | `?dialog=billing-line` | Save: toast, đóng, dòng mới ở tab "Billing"; Cancel/Esc: bỏ tham số | bước 1 |
| `/billing/[id]` | "Add Disbursement" (secondary) | `?dialog=billing-expense` | như trên, dòng mới ở tab "Disbursements" | bước 1 |
| `/billing/[id]` | bấm dòng Uninvoiced / "Edit" (⋯ dòng) | `?dialog=billing-line&line=<id>` hoặc `?dialog=billing-expense&cost=<id>` | Save: toast, đóng; Delete (ROLE-ADMIN): hộp lý do → toast, đóng | bước 1 |
| `/billing/[id]` | bấm dòng Invoiced | không mở dialog; `toast.error(msg("MSG_GLOBAL_E07"))` | ở lại | |
| `/billing/[id]` | "Invoice Selected" (primary) | phát hành tại chỗ | toast "Invoice <số> issued", dòng chuyển Invoiced, mở PDF giả, bỏ chọn | bước 2 |
| `/billing/[id]` | ⋯ đầu trang "Statement" | `?dialog=billing-statement` | "Issue PDF": toast, đóng; Cancel: bỏ tham số | bước 5 |
| `/billing/[id]` | ⋯ đầu trang "Record Payment" `[ĐỀ XUẤT]` | `/payments?dialog=payments-payment&ticket=<id>&returnTo=/billing/<id>` | module payments lo; Save/Cancel quay về `/billing/<id>` (`returnTo`) | bước 4 |
| `/billing/[id]` | ⋯ hàng invoice "Void Invoice" (ROLE-ADMIN) | hộp lý do (state) | toast, invoice thành Void, dòng về Uninvoiced | bước 6 |
| `/billing/[id]` | ⋯ hàng invoice "History" (ROLE-ADMIN) | hộp lịch sử (state) | đóng | |
| `/billing/[id]` | link "Case File #" / tên client / "Open Ticket" | `/cases/<caseId>`, `/clients/<clientId>`, `/cases/<caseId>?dialog=cases-ticket&ticket=<id>` | — | |
| `/billing/reports` | breadcrumb "Billing" | `/billing` | — | |
| Dialog dòng phí | link "Manage billable items" | `/billing/items` | — (mất dữ liệu đang nhập) | |
| Dialog chi phí | link "Manage cost types" | `/billing/cost-types` | — | |
| `/billing/items`, `/billing/cost-types` | breadcrumb "Billing" | `/billing` | — | |
| `/billing/items` | "New Billable Item", bấm hàng | `?dialog=billing-item` (+ `&id=<id>`) | Save: toast, đóng | |
| `/billing/cost-types` | "New Cost Type", bấm hàng | `?dialog=billing-cost-type` (+ `&id=<id>`) | Save: toast, đóng | |
| `/billing/auto-billing` | bấm hàng | `?dialog=billing-auto-billing-row&action=<id>` | Save: toast, đóng | |
| Trust-accounting, sau lệnh trả phí (khối "Clients to notify") | "Statement" | `/billing/<ticketId>?dialog=billing-statement&tickets=<id>,<id>` (`tickets` chọn sẵn, `[ĐỀ XUẤT]`) | — | bước 5 |
| Today | không có khối của billing | — | — | |

## /billing — `page-billing-invoices` (trang) · nguồn SCR-BIL-06
**Thiết kế**
- **Mục đích:** tìm một invoice đã phát hành, mở lại PDF hoặc đi tới billing của ticket để void hay phát hành tiếp.
- **Phải thấy ngay:** `Invoice.InvoiceNumber`, `Invoice.InvoiceDate`, client, `Case.FileNumber`, `Ticket.POT`, `Invoice.Status` (Void có badge riêng), tổng Total của invoice, `Invoice.fkUserID` ("Issued By"). Không tô đỏ cột Total (spec không có số nợ theo invoice); không cột ngày hạn.
- **Trạng thái màn:** rỗng → "No invoices have been issued yet." (có tìm hoặc tab lọc không khớp → `No invoice matches "<từ khoá>".`), không có nút (trang không tạo invoice); PDF không mở được → `msg("MSG_GLOBAL_E14")`; ROLE-STAFF không thấy "Reports".
- **Nút:** chính — (không có nút đầu trang; "Open Billing" là hành động dòng, bấm cả hàng cũng mở) · phụ — · ⋯ đầu trang ["Reports" (ROLE-ADMIN), "Auto-Billing" (ROLE-ADMIN) `[ĐỀ XUẤT]`] · ⋯ hàng ["Open Billing", "View PDF"] · nguy hiểm — (void làm ở `/billing/[id]`, REQ-BIL-08).
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Billing", `more`) · `DataTable fillHeight` (`toolbarStart` = `StatusTabs`, `search`).
**File:** `app/billing/page.tsx` (re-export) · `src/pages/billing-invoices/index.tsx` · dùng `billing-core` (`useInvoiceRows`) và `openSnapshot` của `@/entities/snap-shot`.
**Dữ liệu:** `useInvoices()` nối `Invoice.fkTicketID` → `useTickets()` (`POT`, `fkClientID`, `fkTicketFileNumberID`) → `useCases()` (`FileNumber`) và `useClients()` (`FirstName`, `Lastname`); `fkUserID` → `useUsers()` `FullName`. Tổng = `invoiceTotal` (Logic giả). Sắp mặc định `InvoiceNumber` giảm dần. Số đếm tab: All = mọi invoice, Issued, Void theo `Status`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable search` (`searchLabel="Search"`, `searchPlaceholder="Invoice #, offence #, case file # or client"`); khớp `InvoiceNumber`, `POT`, `FileNumber`, `FirstName`/`Lastname` | `input-billing-invoices-search` | Không | — |
| "Status" `[ĐỀ XUẤT]` | lọc trạng thái | `StatusTabs aria-label="Status"`, tab "All" (mặc định), "Issued", "Void", mỗi tab có số đếm | `billing-invoices-tabs` (tab `-all`, `-issued`, `-void`) | Không | — |
| "Invoice #" | `Invoice.InvoiceNumber` | cột 1, `Link` + `Mono` tới `/billing/<fkTicketID>`, `width 112`, sắp được | `billing-invoices-link-invoice` | — | — |
| "Invoice Date" | `Invoice.InvoiceDate` | `DateCell`, `width 136`, sắp được | `th-billing-invoices-invoice-date` | — | — |
| "Client" | `Client.FirstName`, `Client.Lastname` | chuỗi "Lastname, FirstName" (không width, cột co giãn) | `th-billing-invoices-client` | — | — |
| "Case File #" | `Case.FileNumber` | `Mono`, `width 120` | `th-billing-invoices-case-file` | — | — |
| "Offence #" | `Ticket.POT` | `Mono`, `width 136` | `th-billing-invoices-offence` | — | — |
| "Status" | `Invoice.Status` | `Badge`: Issued `tone="open"`, Void `tone="closed"`, `width 104` | `th-billing-invoices-status` | — | — |
| "Total" | tổng Total invoice | `MoneyCell`, `align right`, `width 128`; Void để trống | `th-billing-invoices-total` | — | — |
| "Issued By" | `User.FullName` | chuỗi, `width 160` | `th-billing-invoices-issued-by` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| ⋯ đầu trang "Reports" (`billing-invoices-btn-reports`) | chỉ ROLE-ADMIN | điều hướng | `/billing/reports` |
| ⋯ đầu trang "Auto-Billing" (`billing-invoices-btn-auto-billing`) | chỉ ROLE-ADMIN | điều hướng | `/billing/auto-billing` |
| ⋯ hàng "Open Billing" (`billing-invoices-btn-open-billing`) và bấm cả hàng | luôn | điều hướng | `/billing/<fkTicketID>` |
| ⋯ hàng "View PDF" (`billing-invoices-btn-view-pdf`) | luôn, kể cả invoice Void | `openSnapshot(Invoice.fkSnapshotID)` | `MSG_GLOBAL_E14` nếu không thấy file |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn"; ROLE-STAFF không có hai mục ⋯ đầu trang (⋯ đầu trang ẩn hẳn khi không còn mục).

## /billing/reports — `page-billing-reports` (trang) · nguồn SCR-BIL-04
**Thiết kế**
- **Mục đích:** chạy danh sách nợ (REQ-BIL-13) và ba báo cáo client mới, Company Cases (REQ-BIL-16). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` "Run balance-owing and client reports for the whole office."
- **Phải thấy ngay:** ô "Report" đang chọn, các ô lọc theo báo cáo, bảng "Result" (cột đổi theo báo cáo), số dòng kết quả.
- **Trạng thái màn:** không ticket nào khớp → "No tickets match."; "From" sau "To" → lỗi tại ô "To" `msg("MSG_GLOBAL_E31")`, không chạy; ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["View"] · phụ ["PDF"] · ⋯ — · nguy hiểm — · mờ —.
- **Chế độ:** — (sửa liền). Mở trang tự chạy "Balance Owing" mặc định `[ĐỀ XUẤT]` để bảng có dữ liệu; "View" chạy lại với ô lọc hiện tại.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Billing" › "Reports", title "Billing Reports", primary "View", secondary "PDF") · `form` với `FormSection title="Report"` (lưới 6 cột) · `DataTable aria-label="Result"` (không `fillHeight`; khối cuộn trong `main`).
**File:** `app/billing/reports/page.tsx` · `src/pages/billing-reports/index.tsx` · `NoAccess` của `@/shared/ui`.
**Dữ liệu:** mỗi ticket chưa xoá mềm: `Case` qua `fkTicketFileNumberID`, `Client`; số tiền từ `ticketFee`, `ticketPaid`, `ticketOwing` (Logic giả). Lọc ticket có `ticketOwing > 0`. "Balance Owing":
- cột: "Client", "Case File #", ngày của "Date Type" (tiêu đề cột đổi theo loại: Court = `Case.1stApp`, Intake = `Ticket.Intake`, Offence = `Case.TicketDate`, Retained = `Case.dtDateRetained`), "Total Fee", "Total Paid", "Balance Owing", "In Trust" (số dư sổ sách trust của ticket theo `trustBalances` của `@/shared/lib/trust-balance`, thêm "*" khi còn khoản chưa khả dụng), "Billing Company" (`Client.kBillingCompanyID`), "Source Company" (`Client.fkCompanyID`);
- chế độ "Invoiced Items" chỉ cộng dòng Invoiced khi tính số nợ `[ĐỀ XUẤT]` ("All Balances Owing" cộng cả Uninvoiced theo BR-BIL-17); có mốc ngày mà ticket trống ngày của loại đang lọc → loại; "Source Company"/"Billing Company" lọc theo `Client.fkCompanyID` / `kBillingCompanyID`.
"New Clients/Fees (Source Report)": mọi ticket có `Intake` trong kỳ, cột "Client", "Intake Date", "Source" (`Source.Source`), "Total Fee", "Total Paid", "Balance Owing"; "(Not Repeat)" bỏ ticket có `Source.SystemCode = "repeat"` (ticket không Source vẫn hiện). Dòng của invoice Void tính như Uninvoiced (DOC-BIL-04). "Company Cases Report": cột "Name", "File #", "Off #", "Sect", "Offense Wording", "Court", "Ct Date", "Disposition", "Balance" (không có kỳ), sắp theo Billing Company rồi tên, thêm cột đầu "Billing Company" thay dòng nhóm `[ĐỀ XUẤT]`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Report" | Báo cáo | `Select`; mục "Balance Owing" (mặc định), "New Clients/Fees (Source Report)", "New Clients/Fees (Not Repeat)", "Company Cases Report"; `FieldSpan 3` | `select-billing-reports-report` | Có | — |
| "Mode" | Chế độ | `RadioGroup` hai lựa chọn "All Balances Owing" (mặc định), "Invoiced Items"; chỉ khi "Balance Owing"; `FieldSpan 3` | `input-billing-reports-mode` (`-all-balances-owing`, `-invoiced-items`) | Có | — |
| "Date Type" | Loại ngày | `Select` "Court", "Intake" (mặc định), "Offence", "Retained"; chỉ khi "Balance Owing"; `FieldSpan 2` | `select-billing-reports-date-type` | Có | — |
| "From" | Từ ngày | `DatePicker`; ẩn ở "Company Cases Report"; `FieldSpan 2` | `input-billing-reports-from` | Không | trống cả hai ô ngày thì không lọc ngày |
| "To" | Đến ngày | `DatePicker`; ẩn ở "Company Cases Report"; `FieldSpan 2` | `input-billing-reports-to` | Không | "From" sau "To" → `MSG_GLOBAL_E31` tại ô này; hai đầu tính |
| "Source Company" | Công ty nguồn | `Select` "All" (mặc định) + `AgentCompany`, mục tắt kèm "(inactive)"; chỉ "Balance Owing"; `FieldSpan 3` | `select-billing-reports-source-company` | Không | — |
| "Billing Company" | Công ty billing | `Select` "All" (mặc định) + `BillingCompany`, mục tắt kèm "(inactive)"; chỉ "Balance Owing"; `FieldSpan 3` | `select-billing-reports-billing-company` | Không | — |
| "Result" | Kết quả | `DataTable aria-label="Result"` | `tbl-billing-reports-result` (`-empty`) | — | rỗng: "No tickets match." |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`billing-reports-btn-view`, primary) | chỉ ROLE-ADMIN | kiểm ngày rồi lập bảng "Result" | `MSG_GLOBAL_E31` tại "To" |
| "PDF" (`billing-reports-btn-pdf`, secondary) | chỉ ROLE-ADMIN | kiểm ngày rồi `toast.info("<Report> PDF opened")` | `MSG_GLOBAL_E31` |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF → `NoAccess`.

## /billing/[id] — `page-billing-ticket` (trang) · nguồn SCR-BIL-01
**Thiết kế**
- **Mục đích:** nắm số còn nợ của ticket, chọn dòng phí và chi phí chưa lên invoice để phát hành invoice, mở lại hoặc void invoice đã phát hành.
- **Phải thấy ngay:** số còn nợ từng dòng và của ticket (REQ-BIL-09, BR-BIL-17) kèm cờ "before CAP" ở dòng Uninvoiced; trạng thái Uninvoiced/Invoiced kèm `Invoice.InvoiceNumber` của từng dòng; `TicketBillable.SubTotal` và `Total`; `Invoice.Status` của từng invoice (Void có badge).
- **Trạng thái màn:** ticket chưa có dòng, chi phí hay invoice → bảng tương ứng rỗng ("No billing lines yet.", "No disbursements yet.", "No invoices yet."), "Add Billing" và "Add Disbursement" vẫn dùng; dòng Invoiced bị khoá (bấm → `MSG_GLOBAL_E07`); ô "Include in Invoice" chỉ ở dòng Uninvoiced; "Invoice Selected" khi chưa chọn → `MSG_GLOBAL_E25`; dòng thuế `mixed` → `MSG_BIL_E07` (Banner `banner-billing-ticket-mixed-tax` tone warning hiện sẵn khi có dòng Uninvoiced thuế `mixed`); ROLE-STAFF không thấy "Void Invoice", "History"; id không tồn tại hoặc ticket đã xoá → `EmptyState` "This ticket was not found." + nút secondary "Back to Billing".
- **Nút:** chính ["Invoice Selected"] · phụ ["Add Billing", "Add Disbursement"] · ⋯ ["Statement", "Record Payment" `[ĐỀ XUẤT]`, "Open Ticket"] · nguy hiểm ["Void Invoice"] (trong ⋯ hàng invoice, ROLE-ADMIN) · mờ: không có.
- **Chế độ:** sửa liền (trang có ô chọn; không có `?edit=1`).
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Billing" › POT, title `Mono(POT)` + tên client, `meta` "Case File # <số>", primary, secondary, more) · cột `flex flex-col gap-6`: `Banner` (khi có) · `SummaryStrip`[Invoiced, Uninvoiced, Paid, Balance Owing] · `InfoPanel`[Ticket, Case, Billing] · `Tabs variant="card"`["Billing", "Disbursements", "Invoices"].
**File:** `app/billing/[id]/page.tsx` · `src/pages/billing-ticket/index.tsx` · mount `BillingLineDialog`, `BillingExpenseDialog`, `BillingStatementDialog` (features), `ReasonDialog` và `HistoryDialog` của `@/shared/ui`.
**Dữ liệu:** `id` = Ticket. `useTicketBillables()`, `useCosts()` lọc `fkTicketID = id` và `ynDeleted = false`; `useInvoices()` lọc `fkTicketID = id`; số theo lib (xem "Logic giả"). Summary: "Invoiced" = Σ `feeAmount` dòng Invoiced + Σ `Amount` chi phí Invoiced (nhóm bằng `isInvoiced`); "Uninvoiced" = Σ `feeAmount` dòng Uninvoiced + Σ `Amount` chi phí Uninvoiced, hint "Before the CAP discount" khi `fees.some(isBeforeCap)`; "Paid" = `ticketPaid(fees, costs)`; "Balance Owing" = `ticketOwing(fees, costs)`, `tone="danger"` khi > 0. Cột "Balance Owing" từng dòng = `feeOwing(line)` / `costOwing(cost)`, chữ "before CAP" khi `isBeforeCap(line)`. InfoPanel: nhóm "Ticket" (Offence # `Mono`, Intake Date, Tax = tên thuế của ticket), nhóm "Case" (Case File # link `/cases/<caseId>`, Client link `/clients/<id>`, "Total Fee" = `Case.FeeTotal` như màn Case, "Capped billing" "On"/"Off" theo `Case.ynDisableCappedBilling` `[ĐỀ XUẤT]`), nhóm "Billing" `[ĐỀ XUẤT]` (số invoice, ngày invoice gần nhất; SCR-BIL-01 không liệt kê). Số đếm tab = số dòng mỗi bảng. Tab mặc định "Billing".
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Billing" (tab) `[ĐỀ XUẤT]` | Danh sách dòng phí | `Tab count`; `DataTable aria-label="Billing"`: "Include in Invoice", "Date Completed" (`DateCell`, 136), "Description" (`BillableItem.Description`, nối " · "+`Comments` nếu có), "Rate" (`MoneyCell`, 104), "Qty" (`align right`, 80), "Sub Total" (`MoneyCell`, 120), "Status" (Badge Uninvoiced `tone="warning"` hoặc Invoiced `tone="open"`, 120), "Invoice #" (link mở PDF, 112), "Balance Owing" (`MoneyCell owing`, 160, thêm chữ "before CAP" caption với dòng Uninvoiced) | `billing-ticket-tab-billing`; bảng `tbl-billing-ticket-lines`; hàng `data-row="billing-line" data-line-id` | — | — |
| "Include in Invoice" | Chọn để phát hành | cột `Checkbox` có `aria-label="Include in Invoice"`, chỉ vẽ ở dòng Uninvoiced; state chọn là `Set` ở trang, truyền `dependencies={[selected]}`; không dùng `selectionMode` của DataTable vì ô chỉ có ở dòng Uninvoiced và nhãn "Include in Invoice" của SCR phải là tên truy cập của từng ô (`get_by_label`) | `input-billing-ticket-include-<lineId>` (phí), `…-include-<costId>` (chi phí) | Không | chưa chọn khi bấm "Invoice Selected" → `MSG_GLOBAL_E25` |
| "Disbursements" (tab) `[ĐỀ XUẤT]` | Danh sách chi phí | `DataTable aria-label="Disbursements"`: "Include in Invoice", "Date Incurred" (`Cost.DateCostIncurred`, 136), "Description" (`Cost.Description`), "Type" (`CostType.Description`, 160), "Amount" (`MoneyCell`, 120), "Status" (Badge, 120), "Invoice #" (112), "Balance Owing" (`MoneyCell owing`, 160) | `billing-ticket-tab-disbursements`; `tbl-billing-ticket-costs`; `data-row="billing-cost" data-cost-id` | — | — |
| "Invoices" (tab) `[ĐỀ XUẤT]` | Danh sách invoice | `DataTable aria-label="Invoices"`: "Invoice #" (link, `Mono`, 112), "Invoice Date" (136), "Status" (Badge Issued `open`/Void `closed`, 104), "Total" (`MoneyCell`, 128; Void để trống) | `billing-ticket-tab-invoices`; `tbl-billing-ticket-invoices`; `data-row="invoice" data-invoice-number` | — | — |
| Số còn nợ | Tiền chỉ đọc | ô "Balance Owing" của SummaryStrip và cột "Balance Owing" | `pnl-billing-ticket-summary-balance-owing` | — | REQ-BIL-09 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Invoice Selected" (`billing-ticket-btn-invoice-selected`, primary) | luôn hiện | gọi `planInvoiceIssue` (Logic giả) rồi `create*`/`update*` theo kết quả | lỗi do lib trả: `MSG_GLOBAL_E25`, `MSG_GLOBAL_E05`, `MSG_BIL_E07`, `MSG_GLOBAL_E15`; thành công `toast.success(\`Invoice ${plan.invoiceNumber} issued\`)` + `openSnapshot` |
| "Add Billing" (`billing-ticket-btn-add-billing`, secondary) | luôn | `?dialog=billing-line` | — |
| "Add Disbursement" (`billing-ticket-btn-add-disbursement`, secondary) | luôn | `?dialog=billing-expense` | — |
| ⋯ "Statement" (`billing-ticket-btn-statement`) | luôn | `?dialog=billing-statement` | — |
| ⋯ "Record Payment" (`billing-ticket-btn-record-payment`) `[ĐỀ XUẤT]` | luôn | `/payments?dialog=payments-payment&ticket=<id>&returnTo=/billing/<id>` | — |
| ⋯ "Open Ticket" (`billing-ticket-btn-open-ticket`) | luôn | `/cases/<caseId>?dialog=cases-ticket&ticket=<id>` | — |
| ⋯ hàng dòng phí/chi phí "Edit" (`billing-ticket-btn-edit`) | luôn hiện; **mờ** (`isDisabled`) ở dòng Invoiced, lý do "This line is on an issued invoice. Void the invoice to change it." (BR-BIL-05) | `?dialog=billing-line&line=<id>` / `billing-expense&cost=<id>` | — |
| ⋯ hàng dòng "Delete" (`billing-ticket-btn-delete`, danger) | `isHidden` với ROLE-STAFF; ROLE-ADMIN: mờ ở dòng Invoiced, lý do "Void the invoice before deleting this line." (BR-BIL-06) | `ReasonDialog` `tone="danger"` slug `billing-ticket-delete-line` / `billing-ticket-delete-cost` → xoá mềm (`ynDeleted = true`) + `logAudit` ("Soft-deleted") | `MSG_GLOBAL_E13` nếu thiếu lý do; toast "Billing line deleted" |
| ⋯ hàng dòng "Open Invoice PDF" (`billing-ticket-btn-open-invoice`) | chỉ dòng Invoiced (`isHidden` ở dòng Uninvoiced: không có PDF) | `openSnapshot` của invoice của dòng | `MSG_GLOBAL_E14` |
| ⋯ hàng invoice "View PDF" (`billing-ticket-btn-view-pdf`) | luôn, kể cả Void | `openSnapshot(fkSnapshotID)` | `MSG_GLOBAL_E14` |
| ⋯ hàng invoice "Void Invoice" (`billing-ticket-btn-void-invoice`, danger) | `isHidden` với ROLE-STAFF; ROLE-ADMIN: mờ ở invoice đã Void, lý do "This invoice is already void." | `ReasonDialog` `tone="danger"` slug `billing-ticket-void` (nút `billing-ticket-void-btn-confirm`); `onConfirm` kiểm số đã trả/xoá nợ, bị chặn thì trả `false` và hộp hiện `notice` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E10` (`notice` Banner kèm danh sách dòng, mỗi dòng nêu số đã trả và số đã xoá nợ); toast `Invoice ${number} voided` + `logAudit` ("Voided") |
| ⋯ hàng invoice "History" (`billing-ticket-btn-history`) | `isHidden` với ROLE-STAFF | `HistoryDialog` (`entity` "Invoice") | — |
**Rỗng / lỗi / chỉ xem:** bảng rỗng như trên; dòng Invoiced khoá; ROLE-STAFF không có hai mục invoice ⋯ ("Void Invoice", "History") và không có "Delete".

## /billing/[id]?dialog=billing-line — `page-billing-line` (dialog trên `/billing/[id]`) · nguồn SCR-BIL-02
**Thiết kế**
- **Mục đích:** thêm hoặc sửa một dòng phí dịch vụ của ticket (REQ-BIL-01, REQ-BIL-02). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** `BillableItem`, ngày, Rate, Qty, thuế; `[ĐỀ XUẤT]` dòng chỉ đọc "Sub Total" = `lineSubTotal` cập nhật khi đổi Rate, Qty, Tax (BR-BIL-03).
- **Trạng thái màn:** thêm mới (không `&line`) hoặc sửa (`&line=<id>`); dòng đã Invoiced không mở dialog (trang chặn bằng `MSG_GLOBAL_E07`); `&line` không tồn tại hoặc đã xoá → coi như thêm mới.
- **Nút:** chính ["Save"] (chân dialog) · phụ ["Cancel"] · ⋯ — · nguy hiểm ["Delete"] (ROLE-ADMIN, chỉ chế độ sửa Uninvoiced; `onDelete`) · mờ —.
- **Chế độ:** —
- **Bố cục:** `FormDialog slug="billing-line" title="Add Billing"/"Edit Billing"` · một `FormSection title="Billing line"` lưới 6 cột.
**File:** `src/features/billing-line/index.tsx` (props `{ ticketId, lineId?, onRequestDelete }`) · mount trong `src/pages/billing-ticket/index.tsx`.
**Dữ liệu:** `ticketId` từ đường dẫn; mặc định Tax = `lineTaxRateFor(ticket.fkTaxRateID, DateCompleted, taxRates, ProgramSettings.fkTaxRateID)` (BR-BIL-03, BR-FIRM-15; ticket mang `mixed` thì lib trả thuế mặc định của chương trình; `undefined` → `msg("MSG_GLOBAL_E16")` và ô Tax để trống). Danh sách "Description of Billing": `BillableItem` `ynActive` và chưa xoá, cộng mục đang dùng của dòng đang sửa dù đã tắt. Mặc định "Employee" = user hiện tại. Lưu mới: `createTicketBillable` (`Tax = lineTax(Rate, Qty, taxPercent)`, `SubTotal = lineSubTotal(Rate, Qty, taxPercent)` của lib, `TotalPaid 0`, `WriteOffAmount 0`, `DateEntered` hôm nay, `TimeEntered` bây giờ, `ynDeleted false`, `ynDeletedWithTicket false`).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Description of Billing" | `fkBillableItemID` | `ComboBox` `FieldSpan 4`; chọn xong điền `Rate` = `FlatRate` nếu Rate còn trống (BR-BIL-02); link ghost "Manage billable items" → `/billing/items` | `input-billing-line-description` | Có | VAL-BIL-03 → `MSG_GLOBAL_E13` |
| "Date Work Completed" | `DateCompleted` | `DatePicker` `FieldSpan 2`, mặc định hôm nay | `input-billing-line-date-completed` | Có | VAL-BIL-04 → `MSG_GLOBAL_E13` hoặc `MSG_GLOBAL_E29` (sau hôm nay) |
| "Rate" | `Rate` | `NumberField formatOptions={CAD}` `FieldSpan 2` | `input-billing-line-rate` | Có | VAL-BIL-01 (≥ 0, 2 số lẻ) → `MSG_GLOBAL_E31` |
| "Rate Type" | `fkRateTypeID` | `Select` `FieldSpan 2`, mặc định mục `flat` | `select-billing-line-rate-type` | Có | — |
| "Qty/Hrs" | `Qty` | `NumberField` (thập phân, `minValue 0`) `FieldSpan 2`, mặc định 1 | `input-billing-line-qty` | Có | VAL-BIL-02 (> 0) → `MSG_GLOBAL_E31` |
| "Tax" | `fkTaxRateID` | `Select` `FieldSpan 3`; liệt kê cả `mixed`; `description` "Defaults to the ticket's tax rate." | `select-billing-line-tax` | Có | `mixed` chặn ở lúc phát hành (BR-BIL-21) |
| "Employee" | `fkEmployeeID` | `Select` (User đang hoạt động) `FieldSpan 3`, mặc định user hiện tại | `select-billing-line-employee` | Không | — |
| "Comments/Notes" | `Comments` | `TextField multiline maxLength 200` `FieldSpan 6` | `input-billing-line-comments` | Không | — |
| "Sub Total" `[ĐỀ XUẤT]` | `lineSubTotal` | `ReadOnlyField` `FieldSpan 2`, nền rail | — | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`billing-line-btn-save`) | luôn | VAL-BIL-01…04 → lưu → đóng dialog | `toast.success("Billing line saved")`; lỗi → tóm tắt `MSG_GLOBAL_E13` |
| "Cancel" (`billing-line-btn-cancel`) | luôn | đóng, bỏ `dialog` và `line` | — |
| "Delete" (`billing-line-btn-delete`, `onDelete` của `FormDialog`) | ROLE-ADMIN (ẩn với ROLE-STAFF), chế độ sửa, Uninvoiced | gọi `onRequestDelete` → `ReasonDialog` `tone="danger"` slug `billing-line-delete` ở trang | `MSG_GLOBAL_E13` (thiếu lý do), `MSG_GLOBAL_E07` nếu dòng đã lên invoice |
**Rỗng / lỗi / chỉ xem:** không có danh sách BillableItem hoạt động → ô trống với `description` "Add a billable item first." và link "Manage billable items".

## /billing/[id]?dialog=billing-expense — `page-billing-expense` (dialog trên `/billing/[id]`) · nguồn SCR-BIL-03
**Thiết kế**
- **Mục đích:** thêm hoặc sửa chi phí case (Disbursement) của ticket (REQ-BIL-05). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** loại chi phí, mô tả, ngày, "Total Amount" đã gồm thuế (BR-BIL-14), thuế.
- **Trạng thái màn:** thêm mới hoặc sửa (`&cost=<id>`); chi phí Invoiced không mở (trang chặn bằng `MSG_GLOBAL_E07`).
- **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (ROLE-ADMIN, sửa Uninvoiced).
- **Chế độ:** —
- **Bố cục:** `FormDialog slug="billing-expense" title="Add Disbursement"/"Edit Disbursement"` · `FormSection title="Disbursement"` lưới 6 cột · `ConfirmDialog` "Add tax to the amount?" (testid `dlg-billing-expense-tax`).
**File:** `src/features/billing-expense/index.tsx` (props `{ ticketId, costId?, onRequestDelete }`).
**Dữ liệu:** `CostType` `ynActive` và chưa xoá (+ mục đang dùng của chi phí đang sửa); chọn `CostType.ynTaxExempt` → Tax điền sẵn mục `exempt`, không hỏi cộng thuế; đổi sang loại không miễn thuế → điền lại thuế mặc định như dòng phí. Lưu: `createCost` với `Balance = Amount`, `WriteOffAmount 0`, `ynDeleted false` (REQ-BIL-05).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Description" | `fkCostTypeID` | `Select` `FieldSpan 3`; link ghost "Manage cost types" → `/billing/cost-types` | `select-billing-expense-type` | Có | VAL-BIL-06 → `MSG_GLOBAL_E13` |
| "Expense Description" | `Cost.Description` | `TextField maxLength 50` `FieldSpan 3` | `input-billing-expense-description` | Có | VAL-BIL-06 → `MSG_GLOBAL_E13` |
| "Date Expense Incurred" | `DateCostIncurred` | `DatePicker` `FieldSpan 2`, mặc định hôm nay | `input-billing-expense-date` | Có | `MSG_GLOBAL_E13` hoặc `MSG_GLOBAL_E29` |
| "Total Amount" | `Cost.Amount` (đã gồm thuế) | `NumberField formatOptions={CAD}` `FieldSpan 2` | `input-billing-expense-amount` | Có | VAL-BIL-05 (> 0) → `MSG_GLOBAL_E31` |
| "Tax" | `fkTaxRateID` | `Select` `FieldSpan 2`; đổi khi "Total Amount" khác 0 → mở `ConfirmDialog` `msg("MSG_BIL_C01")` | `select-billing-expense-tax` | Có | `MSG_BIL_C01`: nút xác nhận "Add tax" đổi `Amount = roundHalfEven(Amount × (1 + thuế mới))`, nút Cancel giữ số; cả hai đều áp thuế mới |
| "Notes" | `CostNotes` | `TextField maxLength 50` `FieldSpan 6` | `input-billing-expense-notes` | Không | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`billing-expense-btn-save`) | luôn | VAL-BIL-05, 06 → lưu → đóng | `toast.success("Disbursement saved")`; `MSG_GLOBAL_E13` |
| "Cancel" (`billing-expense-btn-cancel`) | luôn | đóng, bỏ `dialog` và `cost` | — |
| "Delete" (`billing-expense-btn-delete`) | ROLE-ADMIN (ẩn với ROLE-STAFF), sửa, Uninvoiced | `onRequestDelete` → `ReasonDialog` `tone="danger"` slug `billing-expense-delete` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E07` |
**Rỗng / lỗi / chỉ xem:** chưa có CostType (danh mục bắt đầu rỗng) → ô Select rỗng, `description` "Add a cost type first." kèm link.

## /billing/[id]?dialog=billing-statement — `page-billing-statement` (dialog trên `/billing/[id]`) · nguồn SCR-BIL-05
**Thiết kế**
- **Mục đích:** lập account statement cho client của ticket: chọn ticket và khoảng ngày, xem trước rồi phát hành PDF (REQ-BIL-12). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** tên client, danh sách ticket kèm "Balance Owing", bản xem trước gồm bảng invoice và sáu số.
- **Trạng thái màn:** chưa bấm "View" → không có "Preview"; kỳ không có invoice → "No invoices in this period."; không chọn ticket → `MSG_GLOBAL_E13`.
- **Nút:** chính ["Issue PDF"] · phụ ["View"] (`extraActions`) · "Cancel" ở chân.
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="billing-statement" title="Account Statement" submitLabel="Issue PDF"` · `FormSection title="Statement"` (Client, Tickets, From, To) · khối "Preview" (bảng + lưới sáu số) hiện sau "View".
**File:** `src/features/billing-statement/index.tsx` (props `{ ticketId }`; đọc `tickets` từ query để chọn sẵn).
**Dữ liệu:** ticket chưa xoá mềm của cùng client (`Ticket.fkClientID`); ticket đang mở và các id trong `?tickets=` chọn sẵn. Lọc invoice của ticket đã chọn theo `Invoice.InvoiceDate` trong [From, To] (hai đầu tính). Sáu số: "Fees" = Σ `Total` dòng phí của các invoice Issued, "Disbursements" = Σ `Amount` chi phí của chúng, "Total Fees + Disbursements" = tổng hai số, "Total paid" = `ticketPaid(feesOfThoseInvoices, costsOfThoseInvoices)` (hàm không kiểm ticket nên truyền dòng của các invoice trong kỳ, gọi theo từng ticket rồi cộng), "Total monies held in trust" = Σ `book` của các ticket đã chọn lấy từ `trustBalances` (đoạn `useTrustBalances` ở `plan/_shared.md` §2), "Total balance owing" = Σ `feeOwing` + `costOwing` của các dòng thuộc invoice Issued trong kỳ `[ĐỀ XUẤT]`. Invoice Void: có đánh dấu (Badge "Void"), "Total" để trống, không cộng vào sáu số.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Client" | tên client của ticket | `ReadOnlyField` `FieldSpan 6` | — | — | — |
| "Tickets" | lưới chọn nhiều | `DataTable aria-label="Tickets"` `selectionMode="multiple"` + `selectedKeys` + `onSelectionChange`; cột "Offence #" (`Mono`, 136), "Case File #" (`Mono`, 120), "Intake Date" (`DateCell`, 136), "Balance Owing" (`MoneyCell owing`, 144); `data-row="statement-ticket" data-pot` | `tbl-billing-statement-tickets` | Có | không chọn → `MSG_GLOBAL_E13` (REQ-BIL-12/ERR-2) |
| "From" | lọc `InvoiceDate` | `DatePicker` `FieldSpan 3` | `input-billing-statement-from` | Có | trống → `MSG_GLOBAL_E13` |
| "To" | lọc `InvoiceDate` | `DatePicker` `FieldSpan 3` | `input-billing-statement-to` | Có | trống → `MSG_GLOBAL_E13`; "From" sau "To" → `MSG_GLOBAL_E31` tại ô này |
| "Preview" | bảng và số | `DataTable aria-label="Preview"`: "Offence #", "Invoice #", "Invoice Date", "Status", "Total"; bên dưới lưới sáu số (`DataField`): "Fees", "Disbursements", "Total Fees + Disbursements", "Total paid", "Total monies held in trust", "Total balance owing"; chỉ hiện sau "View" | `tbl-billing-statement-preview`; `pnl-billing-statement-totals` | — | rỗng: "No invoices in this period." |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`billing-statement-btn-view`) | luôn | kiểm → lập "Preview" (không lưu) | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E31` |
| "Issue PDF" (`billing-statement-btn-save`, primary) | luôn | kiểm → tạo một `SnapShot` (`ReportName` "Account Statement") cho mỗi ticket đã chọn → đóng | `toast.success("Statement issued for <n> ticket(s)")` |
| "Cancel" (`billing-statement-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /billing/items — `page-billing-items` (trang) · nguồn entity:BillableItem
**Thiết kế**
- **Mục đích:** `[ĐỀ XUẤT]` duy trì danh mục dịch vụ và giá mặc định (REQ-BIL-14); kèm nhãn RateType.
- **Phải thấy ngay:** `Description`, `FlatRate`, trạng thái hoạt động.
- **Trạng thái màn:** rỗng → "No billable items yet." + nút secondary "New Billable Item"; lọc không khớp → `No item matches "<từ khoá>".`; chỉ cả hai vai (ROLE-STAFF thêm, sửa, tắt, xoá mềm — BR-BIL-20); khối RateType chỉ hiện nút sửa với ROLE-ADMIN (rbac: ROLE-STAFF = X; ROLE-STAFF chỉ thấy nhãn, không có nút).
- **Nút:** chính ["New Billable Item"] · ⋯ hàng ["Edit", "Deactivate"/"Activate", "Delete"(danger)].
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs "Billing" › "Billable Items", title "Billable Items", primary) · `DataTable fillHeight` (`StatusTabs` "All"/"Active"/"Inactive", ô tìm) · khối "Rate Type" nhỏ dưới bảng: một dòng `DataField` "Rate Type" + nút ghost "Edit" (`billing-items-btn-edit-rate-type`) mở `FormDialog` state `billing-rate-type` (`size="md"`, một ô `TextField` "Rate Type", `isRequired`).
**File:** `app/billing/items/page.tsx` · `src/pages/billing-items/index.tsx` · mount `BillingItemDialog`.
**Dữ liệu:** `useBillableItems()` lọc `ynDeleted = false`; tab theo `ynActive`. Cột: "Description" (flex, link `Link` mở dialog), "Flat Rate" (`MoneyCell`, 128), "Status" (Badge Active `open`/Inactive `closed`, 104). Mục "đã dùng" (BR-BIL-20): có `TicketBillable.fkBillableItemID`, hoặc `CaseTaskDescription.fkBillableDescriptionID`, hoặc `AutoBilling.fkBillableItemID` trỏ tới → mục ⋯ "Delete" **mờ** (`isDisabled`) với lý do `msg("MSG_GLOBAL_E24")`, chỉ tắt được.
**Trường:** bảng, không có form ở trang (form ở dialog `billing-item`); ô tìm nhãn "Search" (`input-billing-items-search`), tab `aria-label="Status"` (`billing-items-tabs`) `[ĐỀ XUẤT]`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Billable Item" (`billing-items-btn-new`, primary) | luôn | `?dialog=billing-item` | — |
| ⋯ "Edit" (`billing-items-btn-edit`) và bấm hàng | luôn | `?dialog=billing-item&id=<id>` | — |
| ⋯ "Deactivate" / "Activate" (`billing-items-btn-toggle`) | luôn | đổi `ynActive` | `toast.success("Billable item deactivated")` |
| ⋯ "Delete" (`billing-items-btn-delete`, danger) | mờ khi mục đã dùng, `disabledReason` = `msg("MSG_GLOBAL_E24")` (BR-BIL-20) | `ReasonDialog` `tone="danger"` slug `billing-items-delete` → xoá mềm + `logAudit` | `MSG_GLOBAL_E13` |
| "Edit" Rate Type (`billing-items-btn-edit-rate-type`) | chỉ ROLE-ADMIN (ẩn với ROLE-STAFF, rbac X) | hộp `billing-rate-type`, `updateRateType` + `logAudit` | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /billing/items?dialog=billing-item — `page-billing-item` (dialog trên `/billing/items`) · nguồn entity:BillableItem
**Thiết kế**
- **Mục đích:** thêm hoặc sửa một BillableItem (`[ĐỀ XUẤT]` từ entity).
- **Phải thấy ngay:** "Description", "Flat Rate".
- **Trạng thái màn:** thêm mới hoặc sửa (`&id=<id>`).
- **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (sửa, mục chưa dùng).
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="billing-item" title="New Billable Item"/"Edit Billable Item"` · `FormSection title="Billable item"`.
**File:** `src/features/billing-item/index.tsx`.
**Dữ liệu:** `createBillableItem` / `updateBillableItem`; mặc định `ynActive` bật, `FlatRate` 0.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Description" | `Description` | `TextField maxLength 150` `FieldSpan 6` | `input-billing-item-description` | Có | VAL-BIL-08 → `MSG_GLOBAL_E13` |
| "Flat Rate" | `FlatRate` | `NumberField formatOptions={CAD}` `FieldSpan 3`, `description` "0 means auto-billing creates no line." (BR-BIL-01) | `input-billing-item-flat-rate` | Có | ≥ 0 → `MSG_GLOBAL_E31` |
| "Detailed Description" | `DetailedDescription` (giữ như hệ cũ, không dùng) | `TextField multiline maxLength 200` `FieldSpan 6` | `input-billing-item-detailed-description` | Không | — |
| "Pre-Licence" | `ynPreLicence` (giữ như hệ cũ) | `Checkbox` `FieldSpan 3` | `input-billing-item-pre-licence` | Không | — |
| "Active" | `ynActive` | `Checkbox` `FieldSpan 3` | `input-billing-item-active` | Không | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`billing-item-btn-save`) | luôn | lưu → đóng | `toast.success("Billable item saved")`; `MSG_GLOBAL_E13`, `MSG_GLOBAL_E31` |
| "Cancel" (`billing-item-btn-cancel`) | luôn | đóng | — |
| "Delete" (`billing-item-btn-delete`) | sửa; mục đã dùng → mờ (`isDeleteDisabled`), `deleteDisabledReason` = `msg("MSG_GLOBAL_E24")` (BR-BIL-20) | `onRequestDelete` → `ReasonDialog` slug `billing-item-delete` | `MSG_GLOBAL_E13` |
**Rỗng / lỗi / chỉ xem:** —

## /billing/cost-types — `page-billing-cost-types` (trang) · nguồn entity:CostType
**Thiết kế**
- **Mục đích:** `[ĐỀ XUẤT]` duy trì loại chi phí (REQ-BIL-14).
- **Phải thấy ngay:** `Description`, `ynTaxExempt`, trạng thái.
- **Trạng thái màn:** danh mục bắt đầu rỗng (D-BIL-60) → "No cost types yet." + nút secondary "New Cost Type"; lọc không khớp → `No cost type matches "<từ khoá>".`
- **Nút:** chính ["New Cost Type"] · ⋯ hàng ["Edit", "Deactivate"/"Activate", "Delete"(danger)].
- **Chế độ:** —
- **Bố cục:** như `/billing/items` (không khối Rate Type).
**File:** `app/billing/cost-types/page.tsx` · `src/pages/billing-cost-types/index.tsx` · mount `BillingCostTypeDialog`.
**Dữ liệu:** `useCostTypes()` lọc `ynDeleted = false`. Cột "Description" (flex), "Tax Exempt" (Badge "Yes"/"No", 128), "Status" (104). "Đã dùng" = có `Cost.fkCostTypeID` trỏ tới. Tab `aria-label="Status"` `[ĐỀ XUẤT]`: "All", "Active", "Inactive".
**Trường:** ô tìm "Search" (`input-billing-cost-types-search`); tab `billing-cost-types-tabs`.
**Hành động:** như `/billing/items`, testid tiền tố `billing-cost-types-btn-new|edit|toggle|delete`, `ReasonDialog` slug `billing-cost-types-delete`; mục ⋯ "Delete" mờ khi đã dùng như trên.
**Rỗng / lỗi / chỉ xem:** như trên.

## /billing/cost-types?dialog=billing-cost-type — `page-billing-cost-type` (dialog trên `/billing/cost-types`) · nguồn entity:CostType
**Thiết kế**
- **Mục đích:** thêm hoặc sửa một CostType (`[ĐỀ XUẤT]` từ entity).
- **Phải thấy ngay:** "Description", "Tax Exempt".
- **Trạng thái màn:** thêm mới hoặc sửa (`&id`).
- **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="billing-cost-type"`.
**File:** `src/features/billing-cost-type/index.tsx`.
**Dữ liệu:** `createCostType` / `updateCostType`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Description" | `Description` | `TextField maxLength 50` `FieldSpan 6` | `input-billing-cost-type-description` | Có | VAL-BIL-09 → `MSG_GLOBAL_E13` |
| "Tax Exempt" | `ynTaxExempt` | `Checkbox` `FieldSpan 3`, `description` "Disbursements of this type default to the exempt tax." (BR-BIL-14) | `input-billing-cost-type-tax-exempt` | Không | — |
| "Active" | `ynActive` | `Checkbox` `FieldSpan 3` | `input-billing-cost-type-active` | Không | — |
**Hành động:** "Save" (`billing-cost-type-btn-save`, toast "Cost type saved") · "Cancel" · "Delete" (`billing-cost-type-btn-delete`; mờ khi đã dùng, `deleteDisabledReason` = `msg("MSG_GLOBAL_E24")`; bấm → `ReasonDialog` slug `billing-cost-type-delete`, `MSG_GLOBAL_E13` nếu thiếu lý do).
**Rỗng / lỗi / chỉ xem:** —

## /billing/auto-billing — `page-billing-auto-billing` (trang) · nguồn entity:AutoBilling
**Thiết kế**
- **Mục đích:** ROLE-ADMIN gán BillableItem cho từng loại phí lần ra toà (REQ-BIL-15).
- **Phải thấy ngay:** mỗi `AutoBillingAction` một hàng với BillableItem đã gán và giá `FlatRate`.
- **Trạng thái màn:** hàng chưa gán → "Not assigned" (chữ phụ); `AutoBillingAction` không rỗng (seed ba mã) nên không có trạng thái rỗng; ROLE-STAFF → `NoAccess`.
- **Nút:** chính — · ⋯ hàng ["Assign", "Remove"] · bấm cả hàng mở dialog.
- **Chế độ:** —
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Billing" › "Auto-Billing", title "Auto-Billing") · `DataTable` (không tab, không ô tìm, 3 dòng, không `fillHeight`).
**File:** `app/billing/auto-billing/page.tsx` · `src/pages/billing-auto-billing/index.tsx` · mount `BillingAutoBillingRowDialog`.
**Dữ liệu:** `useAutoBillingActions()` + `useAutoBillings()` (một dòng `AutoBilling` tối đa mỗi action) + `useBillableItems()`. Cột "Appearance Fee" (`AutoBillingAction.Description`, flex), "Billable Item" (`BillableItem.Description`, flex), "Flat Rate" (`MoneyCell`, 128). `data-row="auto-billing" data-action-code`.
**Trường:** bảng `tbl-billing-auto-billing`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| ⋯ "Assign" (`billing-auto-billing-btn-assign`) và bấm hàng | ROLE-ADMIN | `?dialog=billing-auto-billing-row&action=<id>` | — |
| ⋯ "Remove" (`billing-auto-billing-btn-remove`) | ROLE-ADMIN, hàng đã gán | xoá dòng `AutoBilling` (cấu hình, không xoá mềm), giữ dòng phí đã sinh | `toast.success("Billable item removed")` |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF → `NoAccess`.

## /billing/auto-billing?dialog=billing-auto-billing-row — `page-billing-auto-billing-row` (dialog trên `/billing/auto-billing`) · nguồn entity:AutoBilling
**Thiết kế**
- **Mục đích:** gán hoặc gỡ BillableItem của một loại phí lần ra toà (REQ-BIL-15).
- **Phải thấy ngay:** loại phí (chỉ đọc), BillableItem đang gán.
- **Trạng thái màn:** `&action=<id>` bắt buộc; thiếu → đóng ngay.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="billing-auto-billing-row" title="Assign Billable Item"` · `FormSection title="Appearance fee"`.
**File:** `src/features/billing-auto-billing-row/index.tsx`.
**Dữ liệu:** danh sách = `BillableItem` `ynActive` và chưa xoá; mục đã tắt đang gán vẫn hiện ở hàng đó và giữ khi lưu, không chọn mới được (BR-BIL-18, CBR-21). Chọn "None" khi đã có `AutoBilling` → xoá dòng; chọn mục → tạo hoặc sửa.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Appearance Fee" `[ĐỀ XUẤT]` | `AutoBillingAction.Description` | `ReadOnlyField` `FieldSpan 6` | — | — | — |
| "Billable Item" `[ĐỀ XUẤT]` | `AutoBilling.fkBillableItemID` | `ComboBox` `FieldSpan 6`, thêm mục "None" | `input-billing-auto-billing-row-item` | Không | — |
**Hành động:** "Save" (`billing-auto-billing-row-btn-save`, toast "Auto-billing saved") · "Cancel" (`billing-auto-billing-row-btn-cancel`).
**Rỗng / lỗi / chỉ xem:** —

## Trang đầu
Không có. Billing không sở hữu khối "Today" (overview §Trang đầu theo vai).

## Tìm toàn cục
Không có.

## Đợt 1
`/billing` và `/billing/[id]` (id `tkt-0002`): dựng trước hai trang này (cùng `billing-core` và `@/shared/lib/ticket-money`) rồi chờ người dùng duyệt ảnh.

## Đề xuất cho spec
- `[ĐỀ XUẤT]` "Status" làm nhãn cho tab lọc của `/billing`, `/billing/items`, `/billing/cost-types` vì SCR-BIL-06 không đặt nhãn cho dòng tab; nhãn tab lấy từ giá trị lọc.
- `[ĐỀ XUẤT]` Màn "Billing Reports": mở tự chạy báo cáo mặc định; "Invoiced Items" chỉ tính dòng Invoiced; cột "Billing Company" thay dòng nhóm của Company Cases Report. SCR-BIL-04 và DOC-BIL-03, DOC-BIL-05 chưa nêu rõ.
- `[ĐỀ XUẤT]` "Total balance owing" của Account Statement tính trên các dòng thuộc invoice Issued trong kỳ; DOC-BIL-02 chưa nói rõ phạm vi.
- `[ĐỀ XUẤT]` Lối vào `/billing/auto-billing` (menu ⋯ của `/billing`) và "Record Payment" ở ⋯ của `/billing/[id]`: spec chỉ nói "mở cấu hình auto-billing" và "từ ticket đang mở" (payments).
- `[ĐỀ XUẤT]` Mẫu tham số `?tickets=<id>,<id>` của `billing-statement` để trust-accounting mở statement với các ticket vừa rút trust (REQ-BIL-12 nói trust-accounting mở với ticket vừa rút).
- "View PDF" là mô phỏng (toast), không có file PDF thật trong prototype.
