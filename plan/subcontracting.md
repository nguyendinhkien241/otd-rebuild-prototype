# Module subcontracting — plan chi tiết (v4)

Nguồn: `specs/modules/10_subcontracting` (SCR-SUB-01…04, REQ-SUB-01…15, BR-SUB-*, MSG_SUB_*, DOC-SUB-01…04), `PROTOTYPE-PLAN.md` mục `## Module subcontracting` (4 dòng = 4 khối dưới đây). Chữ giao diện tiếng Anh; chữ nghiệp vụ lấy bằng `msg("MSG_…")`.

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm, cột = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (`check` dùng `get_by_label` exact). Nhãn mà SCR không đặt trong ngoặc kép là `[ĐỀ XUẤT]`.
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; gốc dialog `dlg-<slug>` + thân `page-<slug>` (FormDialog tự đặt cả hai). Ô nhập `input-<trang>-<trường>`; `Select`/`MultiSelect` `select-<trang>-<trường>`.
- Mỗi trang/dialog tối đa 1 nút `primary`; nút phá dữ liệu `danger`; nút mờ luôn có `disabledReason`; nút không có quyền thì ẩn.
- Trạng thái SubPayment (BR-SUB-01) dùng đúng bốn nhãn: `"Unpaid"` (Badge `warning`), `"Paid"` (`open`), `"Voided"` (`closed`), `"Deleted with ticket"` (`closed`).
- Tiền: `MoneyCell` (căn phải, `tabular-nums`), ô nhập `NumberField formatOptions={CAD}` `minValue={0}`; số tiền không hợp lệ (≤ 0) → `error={msg("MSG_GLOBAL_E23")}` ngay dưới ô (VAL-SUB-01); phí sub âm hoặc quá 2 chữ số thập phân → `msg("MSG_CASE_E11")`.
- Ngày: `DateCell`; ghi vào store dạng `YYYY-MM-DD`; "hôm nay" = `localDate()` (`@/shared/lib/format`).
- Chữ có danh sách chèn (MSG_SUB_W03): render từng đoạn của `MESSAGE_PARTS["MSG_SUB_W03"]` (text, danh sách thay chỗ `null`, "Continue?").
- Thiếu lý do void → `` `${msg("MSG_GLOBAL_E13")} Reason` `` tại ô.
- Thành công: `toast.success("<câu ngắn>")` (ghi ở từng hành động). Ghi dữ liệu qua `create*/update*` của store.

### Phân tầng (FSD)
- `src/features/subcontracting-flow/` (một feature, page import; feature không import feature):
  - `model/derive.ts` (hàm thuần S1…S8 ở "Logic giả"), `model/actions.ts` (`transferTickets`, `reissueWorksheet`, `addPayments`, `savePayments`, `voidPayment`, `removeAgent`, `updateFee`; ghi audit bằng `logAudit({ entity: "SubPayment", recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry`), `model/queries.ts` (`usePaymentRows`, `useTicketPayments`);
  - `ui/status-badge.tsx` (`PaymentStatusBadge`). Không có `ReasonDialog`, `HistoryDialog`, `logAudit` riêng: dùng bản của Đợt 0 (`plan/_shared.md`): `ReasonDialog`, `HistoryDialog` của `@/shared/ui`, `historyRows`, `logAudit` của `@/entities/audit-entry`.
  - Tính tiền (REQ-BIL-09) chỉ qua `@/shared/lib/ticket-money` (`ticketFee`, `ticketPaid`, `caseMoney`, `isBeforeCap`, `roundHalfEven`), không viết lại công thức.
- Pages: `src/pages/subcontracting-list/` (+ `ui/payments-dialog.tsx`), `src/pages/subcontracting-case/`, `src/pages/subcontracting-reports/`.
- `app/subcontracting/page.tsx`, `app/subcontracting/[id]/page.tsx`, `app/subcontracting/reports/page.tsx` chỉ re-export `export { default } from "@/pages/<slug>"`.
- Dialog `subcontracting-payments` nằm trong thư mục `ui/` của trang cha `subcontracting-list` (không phải slice riêng).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useSubPayments` | danh sách, lưới thanh toán, báo cáo | `createSubPayment`, `updateSubPayment` |
| `useTickets` | POT, `fkAgentID`, `ReferralAmountToPay`, `Disposition`, `Intake`, `fkTaxRateID`, `Notes` | `updateTicket` (chỉ `fkAgentID`, `ReferralAmountToPay` — REQ-CASE-24) |
| `useCases`, `useClients` | File #, client, toà, `1stApp`, `SubContractDirection`, `fkIncomingCompanyID`, `FeeTotal`, `DateOpened` | chỉ đọc |
| `useAgentCompanies`, `useAgents`, `useProgramSettings` | "Agent Company", "Transfer To" (loại `fkCompanyInstallID`), người liên hệ chính | chỉ đọc |
| `useIcons`, `useCourts`, `useOfficers`, `useOffenseSections`, `useOffenseWordings`, `useOffices` | cột lưới ticket, kiểm BR-SUB-11, lọc office của báo cáo | chỉ đọc |
| `useSnapShots`, `useReportHistories` | danh sách worksheet đã lưu | `createSnapShot`, `createReportHistory` |
| `useAuditEntries` | "History" của SubPayment (`historyRows`) | `logAudit` (BR-FIRM-23) |
| `useTaxRates`, `useTicketBillables`, `useCosts`, `useClientTrustTransactions`… | báo cáo: Base, GST, "Total Fee (Client)", Incoming (qua `ticket-money`) | chỉ đọc |
| `useSession` (`@/shared/lib/session`) | vai, id người ghi | — |

### Nav
Mục `Subcontracting` (`id: "subcontracting"`, `/subcontracting`, nhóm Work, cả hai vai) đã có trong `src/app/nav.ts`, không sửa. `/subcontracting/[id]` vào từ nút "Sub Contracting" của Case Details (cases, liên kết) hoặc ⋯ của danh sách; `/subcontracting/reports` vào từ nút chính "Reports" của danh sách (chỉ ROLE-ADMIN).

### Quyền theo vai
`useSession()?.role`:
- ROLE-ADMIN: mọi thứ.
- ROLE-STAFF: ẩn nút chính "Reports" của `/subcontracting`; ẩn mục "Void" và "History" (trong ⋯ của hàng ở dialog thanh toán và ở ⋯ của danh sách); `/subcontracting/reports`: ROLE-STAFF vào thẳng URL thì thấy `PageBody data-testid="page-subcontracting-reports"` + `PageHeader` chỉ có tiêu đề "Sub Fees Reports" + `<NoAccess backHref="/subcontracting" backLabel="Back to Subcontracting" />` (mẫu Đợt 0). STAFF vẫn xem được danh sách SubPayment, số phải trả, còn nợ, còn phải ghi của ticket (D-GLOBAL-46).

### Logic giả (chỉ demo)
Hàm thuần trong `model/derive.ts`:
- **S1 `paymentStatus(p)`** (BR-SUB-01): `ynVoid` → "Voided"; `ynDeleted` → "Deleted with ticket"; `DatePaid` có → "Paid"; còn lại "Unpaid".
- **S2 `stillOwed(ticket)`** (BR-SUB-02): `(ReferralAmountToPay ?? 0) − Σ Amount` của SubPayment "Paid" có `fkAgentID === ticket.fkAgentID` (ticket chưa giao agent: bằng `ReferralAmountToPay ?? 0`).
- **S3 `leftToRecord(ticket)`** (BR-SUB-03): `(ReferralAmountToPay ?? 0) − Σ Amount` của SubPayment "Unpaid" hoặc "Paid" (chưa void, chưa xoá mềm) có `fkAgentID === ticket.fkAgentID`.
- **S4 `canAdd(ticket)`** (BR-SUB-14): `!!fkAgentID && (ReferralAmountToPay ?? 0) > 0`; sai thì `Add` mờ với `disabledReason = msg("MSG_SUB_E03")`.
- **S5 cảnh báo ghi** (BR-SUB-03, BR-SUB-04): MSG_SUB_W01 khi thêm dòng mới hoặc tăng `Amount` làm `leftToRecord < 0`; MSG_SUB_W02 khi đổi phí xuống thấp hơn `Σ Paid` của công ty đang giao; sửa không đổi `Amount` hay giảm `Amount` không cảnh báo.
- **S6 `isDuplicateCheque(chequeNumber, selfId)`** (VAL-SUB-04): so `trim().toLowerCase()` với SubPayment khác chưa void, chưa xoá mềm; số cheque trống không so; trùng → MSG_SUB_W04.
- **S7 `missingForWorksheet(ticket)`** (BR-SUB-11): tên trường thiếu: "ICON" (`Case.fkIconID`), "POT" (`Ticket.POT`), "Court" (`Case.fkCourtID`), "Offence Date" (`Case.TicketDate`), "Offence Section" (`Ticket.fkOffenseSectionID`), "Charge" (`Ticket.fkOffenseWordingID`), "Officer" (`Case.fkOfficerID`); không kiểm `1stApp`, `Time`. Chặn cả lô, liệt kê theo từng ticket.
- **S8 thuế báo cáo** (BR-SUB-19): `r` = `TaxRate.TaxRate / 100` của `Ticket.fkTaxRateID`; nếu dòng thuế có `SystemCode` `mixed` hoặc ticket không có thuế thì `r` = thuế (không có `SystemCode`, chưa xoá mềm) có `DateEffective` lớn nhất `≤ Ticket.Intake`; không có → báo cáo bị chặn bằng `Banner tone="danger"` với `msg("MSG_GLOBAL_E16")`. `Base = roundHalfEven(Amount / (1 + r))` (`roundHalfEven` của `@/shared/lib/ticket-money`, CBR-14), `GST = Amount − Base`; chọn thuế qua `lineTaxRateFor(ticket.fkTaxRateID, ticket.Intake, taxRates, settings.fkTaxRateID)` của cùng lib thay cho tự tìm.
- **S9 tiền báo cáo** (REQ-BIL-09, chỉ qua `ticket-money`): với mỗi ticket, `fees = useTicketBillables().filter(fkTicketID === id)`; "Total Fee (Client)" = `ticketFee(fees, [])` (DOC-SUB-02 nói không gồm Cost; `ticketFee(fees, costs)` gồm Cost nên truyền `[]`), kèm nhãn "Not yet capped" cạnh số khi `fees.some(isBeforeCap)`. Incoming theo Case: `caseMoney(Case.FeeTotal, ticketIds, fees, costs, new Map()).owing` = "Balance Owing" (trust không dùng nên truyền `Map` rỗng), "Paid" = Σ `ticketPaid(feesCủaTicket, costsCủaTicket)` các ticket chưa xoá của Case.

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình |
|---|---|---|---|---|
| Case Details (cases): nút "Sub Contracting" | bấm | `/subcontracting/<caseId>` | — | — |
| Ticket (cases): nút "Sub Contract Fee" | bấm | `/subcontracting?dialog=subcontracting-payments&ticket=<ticketId>` | đóng → ở `/subcontracting` | — |
| `/subcontracting` | bấm cả hàng hoặc link cột "Ticket" | `?dialog=subcontracting-payments&ticket=<id>` (cùng trang) | đóng bỏ `dialog`, `ticket` | — |
| `/subcontracting` | ⋯ "Sub Contracting" | `/subcontracting/<caseId>` | — | — |
| `/subcontracting` | nút chính "Reports" (ADMIN) | `/subcontracting/reports` | breadcrumb "Subcontracting" quay về | — |
| `/subcontracting?dialog=subcontracting-payments` | "Save" | ở lại dialog (để thấy "Still Owed", "Left To Record" cập nhật ngay; đóng bằng Cancel, X hoặc Esc) | toast "Sub contracting saved" | — |
| dialog thanh toán | "Ticket History" | `/cases/<caseId>/ticket-history?ticket=<id>` | — | — |
| dialog thanh toán | `Banner` MSG_SUB_E03, nút "Open Sub Contracting" | `/subcontracting/<caseId>` | — | — |
| `/subcontracting/[id]` | nút chính "Transfer" | ở lại | toast "Transfer saved and worksheet generated"; bỏ chọn ticket; danh sách worksheet có dòng mới | — |
| `/subcontracting/[id]` | cột "Agent Company" (link) | `/subcontracting?dialog=subcontracting-payments&ticket=<ticketId>` | — | — |
| `/subcontracting/[id]` | ⋯ "Agent Companies" | `/firm-setup/catalogs?catalog=agent-company` | — | — |
| `/subcontracting/[id]` | "Cancel" | `/cases/<id>` | bỏ thay đổi | — |

Quy ước chung: bấm cả hàng mở dialog thanh toán; nút chính ở đầu trang; dialog mở bằng `?dialog=`, đóng bỏ tham số; lưu → toast; breadcrumb về danh sách.

## /subcontracting — `page-subcontracting-list` (trang) · nguồn SCR-SUB-04
**Thiết kế**
- **Mục đích:** tìm một khoản SubPayment theo ticket, công ty nhận hoặc số cheque; xem khoản nào chưa trả, đã trả, đã void; mở khoản để ghi hoặc sửa ở SCR-SUB-02 (SCR-SUB-04).
- **Phải thấy ngay:** ticket (POT), client, AgentCompany nhận, số tiền, ngày trả, số cheque, trạng thái theo BR-SUB-01.
- **Trạng thái màn:** chưa có SubPayment → bảng rỗng "No sub payments yet." (mô tả "Payments are recorded from a ticket's Sub Contract Fee."; không có nút tạo vì khoản trả luôn gắn một ticket); lọc/tìm không ra → `No sub payment matches "{query}".`; mặc định hiện mọi trạng thái; "Reports" và mục ⋯ "History" chỉ ROLE-ADMIN.
- **Nút:** chính ["Reports"] (chỉ ROLE-ADMIN) · phụ — · ⋯ đầu trang — · hàng ⋯ ["Payments", "Sub Contracting", "History" (chỉ ROLE-ADMIN)] · nguy hiểm — · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader` (title "Subcontracting", `primary`) · `DataTable fillHeight` (`toolbarStart` = `StatusTabs`, ô tìm "Search").

**File:** `app/subcontracting/page.tsx` (re-export) · `src/pages/subcontracting-list/index.tsx` · `src/pages/subcontracting-list/ui/payments-dialog.tsx` (khối dưới) · dùng `features/subcontracting-flow` (`usePaymentRows`, `PaymentStatusBadge`) và `HistoryDialog` của `@/shared/ui`.
**Dữ liệu:** `usePaymentRows()` ghép mỗi `SubPayment` (kể cả `ynVoid`, `ynDeleted`) với `Ticket` (POT, `fkTicketFileNumberID`), `Client` (`Lastname, FirstName` của `Ticket.fkClientID`), `AgentCompany.CompanyName` của `SubPayment.fkAgentID`, `paymentStatus` (S1). Sắp mặc định: "Unpaid" trước, rồi `DatePaid` giảm dần. Số đếm tab theo từng trạng thái. Ô tìm khớp POT, tên client, `CompanyName`, số cheque (không phân biệt hoa thường).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search.searchLabel="Search"`, placeholder "Ticket, client, company or cheque" | `input-subcontracting-payments-search` | — | — |
| "Status" `[ĐỀ XUẤT]` (nhãn của tablist) | lọc trạng thái | `StatusTabs aria-label="Status"`: "All" (mặc định), "Unpaid", "Paid", "Voided", "Deleted with ticket", mỗi tab có số đếm | `subcontracting-list-tabs` (`-all|unpaid|paid|voided|deleted`) | — | BR-SUB-01 |
| "Ticket" | `fkTicketID` → POT | cột 1, `Link` mở dialog thanh toán, `Mono`, width 136 | `th-subcontracting-payments-ticket` | — | — |
| "Client" | tên client | cột, width 200 | `th-subcontracting-payments-client` | — | `Lastname, FirstName` |
| "Agent Company" | `AgentCompany.CompanyName` | cột, không `width` | `th-subcontracting-payments-agent-company` | — | — |
| "Amount" | `Amount` | `MoneyCell`, `align:"right"`, width 128 | `th-subcontracting-payments-amount` | — | CAD |
| "Date Paid" | `DatePaid` | `DateCell`, width 136, trống khi chưa trả | `th-subcontracting-payments-date-paid` | — | — |
| "Cheque Number" | `ChequeNumber` | chuỗi, width 152 | `th-subcontracting-payments-cheque-number` | — | — |
| "Status" | trạng thái | `PaymentStatusBadge`, width 160 | `th-subcontracting-payments-status` | — | BR-SUB-01 |
Hàng: `data-row="sub-payment" data-sub-payment-id={id}`; bảng `tbl-subcontracting-payments`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Reports" (`subcontracting-list-btn-reports`) | chỉ ROLE-ADMIN (ẩn với STAFF) | điều hướng | `/subcontracting/reports` |
| bấm cả hàng / ⋯ "Payments" (`subcontracting-payments-btn-payments`) | luôn | mở `?dialog=subcontracting-payments&ticket=<id>` | — |
| ⋯ "Sub Contracting" (`subcontracting-payments-btn-sub-contracting`) | luôn | điều hướng | `/subcontracting/<caseId>` |
| ⋯ "History" (`subcontracting-payments-btn-history`) | `isHidden` với ROLE-STAFF (rbac) | mở `HistoryDialog` (state, `historyRows` của SubPayment) | REQ-SUB-14 |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Lỗi tải: `DataTable error="Sub payments could not be loaded. Try again."`.

## /subcontracting?dialog=subcontracting-payments — `page-subcontracting-payments` (dialog trên /subcontracting) · nguồn SCR-SUB-02
**Thiết kế**
- **Mục đích:** ghi, sửa, void khoản trả phí sub của một ticket và xem số còn nợ, còn phải ghi (SCR-SUB-02, REQ-SUB-04…07).
- **Phải thấy ngay:** AgentCompany đang giao (kèm "Remove"), "Sub-contract Amount", "Still Owed" (tô danger khi > 0), "Left To Record", lưới "Payments" (công ty, số tiền, ngày trả, số cheque, trạng thái); dòng Paid và Voided chỉ đọc.
- **Trạng thái màn:**
  - ticket chưa giao agent hoặc `ReferralAmountToPay` ≤ 0 → `Banner tone="warning"` (`banner-subcontracting-payments-e03`) với `msg("MSG_SUB_E03")` và nút `secondary` "Open Sub Contracting"; "Add" mờ cùng lý do;
  - ticket chưa có khoản nào → lưới rỗng "No payments recorded for this ticket.";
  - dòng Paid → ô chỉ đọc, thêm nút `ghost` "Locked" mờ (`disabledReason = msg("MSG_SUB_E02")`) trong ô Status; dòng Voided, Deleted with ticket → chỉ đọc;
  - ROLE-STAFF không thấy "Void" và "History" (ẩn khỏi ⋯ của hàng); ROLE-STAFF vẫn thấy lưới và số;
  - thiếu `&ticket` → mặc định `tkt-0043` `[ĐỀ XUẤT]` (để dòng bảng không tham số mở được); ticket không có → `EmptyState` "This ticket does not exist.".
- **Nút:** chính ["Save"] (nút lưu của `FormDialog`) · phụ ["Add" (đầu lưới), "Remove" (cạnh "Agent Company"), "Ticket History" (`extraActions` của footer)] · hàng ⋯ ["Void", "History"] chỉ ROLE-ADMIN · nguy hiểm — (Void nằm trong ⋯ của hàng, mở hộp lý do) · mờ: "Add" khi `canAdd` sai (lý do `msg("MSG_SUB_E03")`); "Remove" khi ticket chưa giao agent (lý do "No agent company is assigned.").
- **Chế độ:** sửa liền trong dialog.
- **Bố cục:** `FormDialog size="lg"` slug `subcontracting-payments`, title "Sub Contracting Payments" · dòng định danh `<Mono>{POT}</Mono> · {client} · Case {File #}` · (nếu có) `Banner` · `FormSection` "Ticket" ("Agent Company" + "Remove", "Sub-contract Amount", "Still Owed", "Left To Record") · `FormSection` "Payments" (nút "Add", `DataTable` chỉnh sửa tại chỗ).

**File:** `src/pages/subcontracting-list/ui/payments-dialog.tsx` (mount trong `index.tsx` của trang cha, `useDialogParam("subcontracting-payments", { clear: ["ticket"] })`, đọc `ticket` bằng `useSearchParams`; mở từ hàng bằng `openWith({ ticket: id })`).
**Dữ liệu:** `ticket = getTicket(?ticket)`; công ty = `getAgentCompany(ticket.fkAgentID)`; dòng lưới = `useSubPayments()` lọc `fkTicketID`, sắp theo id; `stillOwed(ticket)` (S2), `leftToRecord(ticket)` (S3) tính lại mỗi lần đổi nháp. Nháp: `Map<id, {Amount, DatePaid, ChequeNumber}>`; dòng mới có id tạm `new-1…`, `fkAgentID` = `ticket.fkAgentID`, `DatePaid` mặc định hôm nay `[ĐỀ XUẤT]` (SCR-SUB-02; xoá ngày = Unpaid). Ô nhập trong hàng đọc state ngoài `rows` nên khai `dependencies={[drafts]}`; mỗi ô truyền `className="[&_label]:sr-only"` (nhãn "Amount", "Date Paid", "Cheque Number" chỉ còn cho trình đọc, hàng giữ 40px). Cột lưới: "Agent Company" (tên công ty của dòng — giữ nguyên khi ticket đổi công ty), "Amount" (`NumberField` khi sửa được, ngược lại `MoneyCell`), "Date Paid" (`DatePicker` khi sửa được), "Cheque Number" (`TextField`), "Status" (`PaymentStatusBadge` + "Locked"). Dòng Unpaid sửa được `Amount`, `DatePaid`, `ChequeNumber`; `fkAgentID` không sửa (BR-SUB-05).
**Trường** (đúng thứ tự SCR-SUB-02)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Agent Company" | `Ticket.fkAgentID` | `ReadOnlyField` (tên công ty hoặc "Not assigned") + nút "Remove" | `input-subcontracting-payments-agent-company` | — (chỉ đọc) | REQ-SUB-07 |
| "Sub-contract Amount" | `Ticket.ReferralAmountToPay` | `NumberField formatOptions={CAD}` `minValue={0}` | `input-subcontracting-payments-fee` | Không | VAL-CASE-04 → MSG_CASE_E11; thấp hơn `Σ Paid` của công ty → MSG_SUB_W02 (hộp xác nhận) |
| "Still Owed" | S2 | `ReadOnlyField` + `MoneyCell owing` | `input-subcontracting-payments-still-owed` | — (chỉ đọc) | BR-SUB-02 |
| "Left To Record" | S3 | `ReadOnlyField` + `MoneyCell` | `input-subcontracting-payments-left-to-record` | — (chỉ đọc) | BR-SUB-03 |
| "Payments" | SubPayment của ticket | `DataTable aria-label="Payments"` (xem "Dữ liệu"); ô trong hàng: `input-subcontracting-payments-amount-<id>`, `-date-paid-<id>`, `-cheque-<id>` | `tbl-subcontracting-payment-lines` | — | VAL-SUB-01 (MSG_GLOBAL_E23), VAL-SUB-03 (MSG_SUB_E04 tại "Date Paid"), VAL-SUB-04 (MSG_SUB_W04) |
Hàng: `data-row="sub-payment-line" data-sub-payment-id={id}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Add" (`subcontracting-payments-btn-add`) | mờ khi `canAdd` sai (lý do `msg("MSG_SUB_E03")`) | thêm một dòng nháp cuối lưới, focus vào "Amount" | MSG_SUB_E03 |
| "Save" (`subcontracting-payments-btn-save`) | luôn | gộp một lần: (1) nếu phí đổi: kiểm S5 W02 → hộp `ConfirmDialog` `dlg-subcontracting-w02` (`msg("MSG_SUB_W02")`, nút "Save anyway"); (2) dòng nháp: kiểm Amount > 0 (E23), `DatePaid` không sau hôm nay (MSG_SUB_E04); lỗi gom vào `ErrorSummary` + lỗi tại ô; (3) W01 → `dlg-subcontracting-w01`; W04 → `dlg-subcontracting-w04`; (4) ghi: `updateTicket({ReferralAmountToPay})` nếu phí đổi; `createSubPayment({ fkTicketID, fkAgentID: ticket.fkAgentID, Amount, DatePaid, ChequeNumber, ynVoid:false, ynDeleted:false })` cho dòng mới; `updateSubPayment` cho dòng Unpaid đã sửa; `logAudit({ entity: "SubPayment", recordId, action: "Created" | "Updated", field, oldValue, newValue, userId })` mỗi lần tạo/sửa (mỗi trường đổi một lần gọi) | toast "Sub contracting saved"; MSG_GLOBAL_E23, MSG_SUB_E04, W01, W02, W04, E02 |
| "Remove" (`subcontracting-payments-btn-remove`) | mờ khi chưa giao agent | còn khoản Unpaid/Paid của công ty đang giao → `ConfirmDialog` `dlg-subcontracting-w03` (`MESSAGE_PARTS.MSG_SUB_W03`, danh sách "Amount · cheque · status", nút "Continue"); xác nhận (hoặc không có khoản) → `updateTicket({fkAgentID: undefined})`, giữ `ReferralAmountToPay` và mọi SubPayment cũ | toast "Agent company removed"; MSG_SUB_W03 |
| ⋯ hàng "Void" (`subcontracting-payment-lines-btn-void`) | `isHidden` với ROLE-STAFF (rbac); `isDisabled` khi Voided hoặc Deleted with ticket, `disabledReason` "This payment can no longer be voided." (BR-SUB-06) | `ReasonDialog` slug `subcontracting-void` (`tone="danger"`, title "Void Payment", confirmLabel "Void", nút xác nhận `subcontracting-void-btn-confirm`, ô `input-subcontracting-void-reason`); `onConfirm(reason)` → `updateSubPayment({ynVoid:true, VoidReason: reason, fkVoidUserID, VoidDate: bây giờ})` + `logAudit({ entity: "SubPayment", recordId, action: "Voided", reason, userId })`; dòng ra khỏi mọi tổng | toast "Payment voided"; VAL-SUB-02 → MSG_GLOBAL_E13 |
| ⋯ hàng "History" (`subcontracting-payment-lines-btn-history`) | `isHidden` với ROLE-STAFF (rbac) | mở `HistoryDialog` | REQ-SUB-14 |
| "Ticket History" (`subcontracting-payments-btn-ticket-history`, `extraActions`) | luôn | điều hướng | `/cases/<caseId>/ticket-history?ticket=<id>` |
| "Open Sub Contracting" (`subcontracting-payments-btn-open-sub-contracting`) | chỉ trong `Banner` E03 | điều hướng | `/subcontracting/<caseId>` |
| "Cancel" (`subcontracting-payments-btn-cancel`) | luôn | đóng, bỏ nháp | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". "History" mở `HistoryDialog` của `@/shared/ui` (`slug="subcontracting-history"`, `title="Payment History"`, mở bằng state) với `rows = historyRows(useAuditEntries(), { entity: "SubPayment", recordIds: [id], userName })`; cột, chữ rỗng ("No changes recorded.") và testid do component lo.

## /subcontracting/[id] — `page-subcontracting-case` (trang; id là Case) · nguồn SCR-SUB-01
**Thiết kế**
- **Mục đích:** chọn các ticket của một Case, giao cho một AgentCompany kèm số phí sub và hướng dẫn, rồi phát hành worksheet (hoặc phát hành lại, hoặc mở bản đã lưu) (SCR-SUB-01, REQ-SUB-01/02/03).
- **Phải thấy ngay:** lưới "Tickets" (POT, ICON, toà, ngày xử, AgentCompany đang giao); ô "Sub-contract Amount" mỗi ticket (điền sẵn `ReferralAmountToPay`); "Transfer To"; "Instructions/Facts"; danh sách worksheet đã lưu. Lỗi hiện khi bấm: thiếu trường worksheet (MSG_GLOBAL_E13 liệt kê theo ticket), MSG_SUB_W03, MSG_SUB_W02, MSG_CASE_E11.
- **Trạng thái màn:** không ticket nào thoả BR-SUB-10 → lưới rỗng "No ticket on this case can be transferred.", "Transfer" và "Re-issue" mờ; chưa chọn ticket hoặc chưa chọn "Transfer To" → "Transfer" mờ; ticket chọn đang giao nhiều công ty khác nhau hoặc có ticket chưa giao → "Re-issue" mờ; chưa có worksheet đã lưu → danh sách rỗng, "Open Worksheet" mờ; hai vai như nhau; case không có → `EmptyState` "This case does not exist.".
- **Nút:** chính ["Transfer"] (`PageHeader.primary`) · phụ ["Re-issue", "Open Worksheet"] (`PageHeader.secondary`; "Copy Notes" là nút `secondary` cạnh ô "Instructions/Facts") · ⋯ ["Agent Companies"] · nguy hiểm — (màn không phá dữ liệu) · mờ: "Transfer" khi chưa chọn ticket hoặc "Transfer To" (lý do "Select at least one ticket and an agent company."); "Re-issue" khi ticket chọn không cùng một công ty đang giao (lý do "Select tickets assigned to the same agent company."); "Open Worksheet" khi chưa chọn bản đã lưu (lý do "Select a saved worksheet first.") hoặc chưa có bản nào (lý do "No worksheet has been saved for these tickets.").
- **Chế độ:** sửa liền. Không dùng `FormPage` vì `FormFooter` không có trạng thái mờ cho nút lưu mà SCR bắt "Transfer" khoá; dùng `PageBody` + `PageHeader` + `<form noValidate>` với `FormSection`.
- **Bố cục:** `PageBody` · `PageHeader` (breadcrumbs "Subcontracting" → `/subcontracting`, "Case {File #}" → `/cases/<id>`, "Sub Contracting"; title "Sub Contracting" + `Mono` File # + tên client; `primary`, `secondary`, `more`) · `<form>`: `FormSection` "Tickets" · `FormSection` "Transfer" · `FormSection` "Worksheet" (+ "Saved Worksheets") · `Banner tone="danger"` cho lỗi BR-SUB-11 đặt trên cùng form.

**File:** `app/subcontracting/[id]/page.tsx` (re-export) · `src/pages/subcontracting-case/index.tsx` · dùng `features/subcontracting-flow` (`transferTickets`, `reissueWorksheet`, `missingForWorksheet`).
**Dữ liệu:** `getCase(id)`; `selectable` = `useTickets()` của case, `!ynDeleted`, `!Disposition` (BR-SUB-10; ticket đã giao công ty khác vẫn chọn được). Lưới: `DataTable selectionMode="multiple" selectedKeys onSelectionChange` (Set giữ thứ tự chọn — ticket đầu là ticket đầu lô), `dependencies={[amounts, selected]}`. Cột (đúng thứ tự SCR): "POT" (`Mono`, width 136), "ICON" (`Icon.ICON`, width 96), "Court" (`Court.CourtName`), "Court Date" `[ĐỀ XUẤT]` (`Case.1stApp`, `DateCell`, width 136), "Agent Company" `[ĐỀ XUẤT]` (công ty đang giao; có thì là `Link` mở `/subcontracting?dialog=subcontracting-payments&ticket=<id>`, không thì trống, width 200), "Sub-contract Amount" (`NumberField` khi dòng được chọn, ngược lại `MoneyCell` của `ReferralAmountToPay`; điền sẵn từ ticket; width 176). "Transfer To" = `useAgentCompanies()` chưa `ynDeleted`, `ynIsActive`, bỏ `ProgramSettings.fkCompanyInstallID` (BR-SUB-13); nhãn option `CompanyName, <Agent.Name của fkPrimaryContact>` (thiếu người liên hệ thì chỉ `CompanyName`). "Saved Worksheets" = `useSnapShots()` có `ReportCode === "sub-worksheet"`, `!ynDeleted`, `fkTicketID` thuộc các ticket đang chọn (chưa chọn gì thì thuộc mọi ticket của `selectable` `[ĐỀ XUẤT]`); cột "Ticket" (POT), "Generated" (`DateCreated`, `DateCell`), "File" (`FileNameFull`); chọn một dòng.
**Trường** (đúng thứ tự SCR-SUB-01)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Tickets" | ticket của case | `DataTable aria-label="Tickets" selectionMode="multiple"` | `tbl-subcontracting-tickets` | Có | chưa chọn → "Transfer" mờ (không có mã lỗi) |
| "Sub-contract Amount" | `Ticket.ReferralAmountToPay` | `NumberField formatOptions={CAD}` `minValue={0}` trong từng hàng đã chọn, `label="Sub-contract Amount"` (mọi hàng cùng nhãn), `className="[&_label]:sr-only"` để nhãn chỉ còn cho trình đọc (hàng bảng giữ 40px) | `input-subcontracting-case-amount-<ticketId>` | Không | VAL-CASE-04 → MSG_CASE_E11; trống khi giao lại → giữ giá trị cũ; thấp hơn khoản đã trả công ty mới → MSG_SUB_W02 |
| "Transfer To" | công ty nhận | `Select` options ở trên, `description` "Re-issue uses the company currently assigned." `[ĐỀ XUẤT]` | `select-subcontracting-case-transfer-to` | Có (cho "Transfer") | BR-SUB-13 |
| "Instructions/Facts" | in lên worksheet | `TextField multiline rows={5}` (span 6), nút `secondary` "Copy Notes" ngay dưới | `input-subcontracting-case-instructions` | Không | không lưu thành trường (D-SUB-40) |
| "Saved Worksheets" `[ĐỀ XUẤT]` | bản đã lưu | `DataTable selectionMode="multiple"` (chỉ giữ một dòng chọn) | `tbl-subcontracting-worksheets` | — | REQ-SUB-03 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Transfer" (`subcontracting-case-btn-transfer`, `PageHeader.primary`) | mờ như "Nút" | thứ tự: (1) S7 mọi ticket chọn → thiếu thì `Banner` `banner-subcontracting-case-errors` với `msg("MSG_GLOBAL_E13")` + danh sách `POT: tên trường`; dừng; (2) với ticket đang giao công ty khác còn khoản Unpaid/Paid (BR-SUB-09) → `ConfirmDialog` `dlg-subcontracting-w03` (`MESSAGE_PARTS.MSG_SUB_W03`); (3) phí mới thấp hơn `Σ Paid` của công ty nhận (BR-SUB-04) → `dlg-subcontracting-w02`; (4) ghi một lần (`transferTickets`): `updateTicket({fkAgentID, ReferralAmountToPay})` (chỉ truyền `ReferralAmountToPay` khi ô có số), `createReportHistory` mỗi ticket (`ReportName:"Sub Contracting"`, `Notes:"Transfered To: <CompanyName>"`, `Date` hôm nay), `createSnapShot` mỗi ticket (`ReportName:"Sub-contract Worksheet"`, `ReportCode:"sub-worksheet"`, `ynIsPDF:true`, `FileName` = số lớn nhất hiện có + 1, `FileNameFull` = `` `sub-worksheet-${POT}.pdf` ``, `DateCreated` hôm nay, `TimeCreated` giờ hiện tại, `fkUserID` = người dùng hiện tại, `ynDeleted:false`) | toast "Transfer saved and worksheet generated"; MSG_GLOBAL_E13, MSG_SUB_W03, MSG_SUB_W02, MSG_CASE_E11, MSG_GLOBAL_E05 (không mô phỏng) |
| "Re-issue" (`subcontracting-case-btn-reissue`) | mờ như "Nút" | kiểm S7; không ghi Ticket; `createReportHistory` + `createSnapShot` như trên với công ty đang giao chung | toast "Worksheet re-issued"; MSG_GLOBAL_E13 |
| "Open Worksheet" (`subcontracting-case-btn-open-worksheet`) | mờ như "Nút" | `toast.info("Opening worksheet")` (mock không có file) | — |
| "Copy Notes" (`subcontracting-case-btn-copy-notes`) | luôn | nối vào "Instructions/Facts" cho mỗi ticket đang chọn một khối `` `${POT}:\n${Ticket.Notes ?? ""}` ``, các khối cách một dòng trống | — |
| ⋯ "Agent Companies" (`subcontracting-case-btn-agent-companies`) | luôn | điều hướng | `/firm-setup/catalogs?catalog=agent-company` |
| link cột "Agent Company" (`subcontracting-case-link-payments`) | ticket có công ty | điều hướng | `/subcontracting?dialog=subcontracting-payments&ticket=<id>` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /subcontracting/reports — `page-subcontracting-reports` (trang) · nguồn SCR-SUB-03
**Thiết kế**
- **Mục đích:** xem và xuất PDF báo cáo phí sub: Outgoing "Sub-contract Fees TO BE PAID" (DOC-SUB-02), "Sub-contract Fees PAID" (DOC-SUB-03) hoặc Incoming (DOC-SUB-04) (REQ-SUB-11, REQ-SUB-12, REQ-SUB-15).
- **Phải thấy ngay:** bộ lọc (Direction, Report, From, To, Agent Company, Office) và bảng kết quả kèm dòng tổng bên dưới sau khi bấm "View".
- **Trạng thái màn:** chưa bấm "View" → chưa có bảng, `EmptyState` "Choose a report and a date range, then press View."; báo cáo không có dòng → bảng rỗng "Nothing to report for this period." với dòng tổng bằng 0; thiếu "From"/"To" → `${msg("MSG_GLOBAL_E13")} From, To` (liệt kê trường thiếu) tại ô; "From" sau "To" → lỗi tại "From" `Date range ` + `msg("MSG_GLOBAL_E31")` `[ĐỀ XUẤT]`; không có thuế suất hợp lệ → `Banner tone="danger"` `msg("MSG_GLOBAL_E16")` và không dựng bảng; chỉ ROLE-ADMIN (STAFF: `NoAccess`, xem "Quyền theo vai").
- **Nút:** chính ["View"] · phụ ["PDF"] · ⋯ — · nguy hiểm — · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody` · `PageHeader` (breadcrumbs "Subcontracting" → `/subcontracting`, "Reports"; title "Sub Fees Reports") · `<form noValidate>` gồm `FilterBar data-testid="pnl-subcontracting-reports-filters"` (từ hai ô lọc: DESIGN §5 Bộ lọc; mỗi ô 256px, xuống dòng khi hẹp; thứ tự "Direction", "Report", "From", "To", "Agent Company", "Office") và ngay dưới là hàng nút ("View", "PDF") · khối kết quả: `<h2>` tên báo cáo + khoảng ngày, `DataTable`, dòng tổng (`<dl>` `pnl-subcontracting-reports-totals`).

**File:** `app/subcontracting/reports/page.tsx` (re-export) · `src/pages/subcontracting-reports/index.tsx` · dùng S8.
**Dữ liệu:** bấm "View" mới tính (state `result`). Giá trị bộ lọc nháp giữ trong state. Lọc theo bảng dưới.
- **TO BE PAID** (BR-SUB-15/16/17/19): ticket chưa xoá, `Ticket.Intake` trong [From, To], `stillOwed > 0`, bỏ ticket giao cho `ProgramSettings.fkCompanyInstallID`; ticket không có `fkAgentID` mà `ReferralAmountToPay > 0` vào nhóm "Unassigned"; lọc office = office hiện tại của ticket (`Ticket.fkOfficeLocationID`); lọc "Agent Company". Cột: "Recipient Office" (tên công ty hoặc "Unassigned"), "Intake" (`DateCell`), "Client", "POT", "Total Fee (Client)", "Sub-contract Amount", "Base", "GST", "Amount Paid" (S2: `Σ Paid` của công ty đang giao; "Unassigned" = 0). Tổng: các cột tiền.
- **PAID**: `SubPayment` Paid (chưa void, chưa xoá mềm), `DatePaid` trong khoảng, bỏ công ty của văn phòng; lọc company/office. Cột: "Date Paid", "Paid To", "Client", "POT", "Total Fee (Client)" và "Sub-contract Amount" (chỉ dòng đầu của mỗi ticket, các dòng sau để trống), "Amount Paid", "Cheque Number". Tổng: chỉ "Amount Paid".
- **Incoming** (BR-SUB-22): Case chưa xoá, `SubContractDirection === "incoming"`, `DateOpened` trong khoảng, lọc `fkIncomingCompanyID` theo "Agent Company". Cột: "From Firm", "File #" (`Mono`), "Client", "Date Opened", "Total Fee" (`Case.FeeTotal`), "Paid", "Balance Owing" (tô danger khi > 0). "Paid" và "Balance Owing" tính theo S9 (`ticketPaid`, `caseMoney(...).owing`), không có công thức tại chỗ.
- "Total Fee (Client)" tính theo S9 (`ticketFee(fees, [])`), kèm nhãn "Not yet capped" khi `fees.some(isBeforeCap)` (D-CASE-66, D-SUB-49).
Sắp: TO BE PAID theo nhóm công ty rồi `Intake`; PAID theo công ty rồi `DatePaid`; Incoming theo firm rồi `DateOpened`.
**Trường** (đúng thứ tự SCR-SUB-03)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Direction" | Nút chọn | `RadioGroup` "Outgoing" (mặc định), "Incoming" | `input-subcontracting-reports-direction` (`-outgoing`, `-incoming`) | Có | D-SUB-56 |
| "Report" | Danh sách chọn | `Select` "Sub-contract Fees TO BE PAID" (mặc định), "Sub-contract Fees PAID"; ẩn khi Incoming | `select-subcontracting-reports-report` | Có (Outgoing) | — |
| "From" | Ngày | `DatePicker` | `input-subcontracting-reports-from` | Có | VAL-SUB-05 → MSG_GLOBAL_E13 / E31 |
| "To" | Ngày | `DatePicker` | `input-subcontracting-reports-to` | Có | VAL-SUB-05 |
| "Agent Company" | Danh sách chọn | `Select`: "All" (mặc định), "Unassigned" (chỉ khi TO BE PAID), rồi mọi `AgentCompany` chưa xoá mềm, mục đã tắt kèm nhãn " (inactive)" (D-SUB-43); Incoming lọc theo công ty gửi vào | `select-subcontracting-reports-agent-company` | Không | BR-SUB-16 |
| "Office" | Danh sách chọn | `Select`: "All" (mặc định) + `Office` chưa xoá mềm, đã tắt kèm " (inactive)"; ẩn khi Incoming | `select-subcontracting-reports-office` | Không | BR-SUB-15 |
Bảng kết quả `tbl-subcontracting-report` (aria-label theo tên báo cáo), không có `search`, `pageSize={50}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`subcontracting-reports-btn-view`) | luôn | kiểm VAL-SUB-05 → tính và hiện bảng + tổng | MSG_GLOBAL_E13, E31, E16 |
| "PDF" (`subcontracting-reports-btn-pdf`) | luôn | như "View" rồi `toast.success("PDF generated")` (mock không có file) | MSG_GLOBAL_E14 không mô phỏng |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## Trang đầu
Không có. (`specs/overview.md` §Trang đầu theo vai không giao khối nào cho subcontracting.)

## Tìm toàn cục
Không có.

## Đợt 1
`/subcontracting` và `/subcontracting/[id]` (param `case-24077`). Dựng trước hai trang này và chờ người dùng duyệt ảnh. `?dialog=subcontracting-payments&ticket=tkt-0043` là kịch bản thử dialog (một khoản Paid, một Unpaid, cheque trùng cho W04); `tkt-0044` thử MSG_SUB_W03 (khoản đã trả công ty cũ); `tkt-0067` thử MSG_SUB_E03 (có agent, thiếu phí).

## Đề xuất cho spec
1. SCR-SUB-02 ghi "DatePaid mặc định hôm nay" còn REQ-SUB-04 ghi "để trống nếu chưa chi" → tạm: dòng mới mặc định hôm nay, xoá ngày = Unpaid.
2. SCR-SUB-02 chỉ có "Save" cho lưới nhưng "Sub-contract Amount" ở cùng màn (REQ-SUB-07) cũng sửa được → tạm: một nút "Save" lưu cả phí lẫn các dòng.
3. Dòng `/subcontracting?dialog=subcontracting-payments` của `PROTOTYPE-PLAN.md` không có `&ticket` → tạm: mặc định `tkt-0043`.
4. SCR-SUB-01 "khi Re-issue ô Transfer To khoá và hiện công ty chung" → tạm: ô vẫn mở, ghi chú "Re-issue uses the company currently assigned." (nút "Re-issue" không đọc ô).
5. SCR-SUB-03 không nói cách hiện kết quả sau "View" → tạm: bảng ngay dưới bộ lọc cùng trang, dòng tổng bên dưới.
6. SCR-SUB-04 có "History" trên dòng nhưng REQ-SUB-14 chỉ nói "History trên một dòng của SCR-SUB-02" → tạm: cả hai nơi mở cùng `HistoryDialog` của Đợt 0.
7. "Total Fee (Client)" không gồm Cost (DOC-SUB-02) còn `ticketFee` gồm Cost → tạm: `ticketFee(fees, [])`; cờ "Not yet capped" lấy từ `isBeforeCap` của Đợt 0.
