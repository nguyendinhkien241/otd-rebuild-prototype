# Module trust-accounting — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label(exact)`). Dòng SCR không có nhãn (ba tab của SCR-TRU-09, dòng lọc) thì dùng nhãn ghi trong bảng dưới và gắn `[ĐỀ XUẤT]`.
- testid theo `CLAUDE.md`: gốc trang `page-<slug>`; dialog `dlg-<slug>` + thân `page-<slug>` do `FormDialog` tự đặt. Select = `select-<slug>-<trường>`, ô còn lại (ComboBox, DatePicker, NumberField, TextField, Checkbox, RadioGroup) = `input-<slug>-<trường>`. Hàng bảng `data-row="<loại>" data-<khoá>`. Nút đầu trang `<slug>-btn-<hành động>`; `moreTestId="<slug>-btn-more"`.
- **Mẫu danh sách** (`/trust-accounting`, `/trust-accounting/deposits`): `<PageBody fill>` · `PageHeader` · `DataTable fillHeight` 25 dòng/trang, tab ở `toolbarStart`, ô tìm ở `search`, bấm cả hàng (mỗi bảng định nghĩa ở khối của nó), menu ⋯ của hàng.
- **Bộ lọc** theo DESIGN §5: một ô lọc ngang hàng tab hoặc ô tìm đặt ở `toolbarStart` sau tab; từ hai ô trở lên (`/trust-accounting` Receipts/Disbursements: "Date Range", "Status"; "Shortfalls only" của Balances là một ô nên ở `toolbarStart`; `/trust-accounting/deposits`: "Date Range" cùng ô tìm thì chỉ một ô lọc nên ở `toolbarStart`) trong `FilterBar` ngay trên bảng (dưới `PageHeader` và `Banner`).
- **Mục ⋯ của hàng** (`RowAction`): vai không có quyền (rbac `X`) → `isHidden`; bản ghi sai trạng thái → SCR-TRU-09 ghi "thao tác không hợp trạng thái thì ẩn khỏi menu dòng" nên các mục theo trạng thái (Edit, Void, Adjust, Record NSF, Undo NSF, Open Bounced Receipt PDF, Open Fee Receipt PDF) dùng `isHidden`; khi vào bằng URL (`&entry=`) mà bản ghi không còn hợp lệ → `toast.error(msg("MSG_TRU_E08"))` và đóng dialog.
- **Mở PDF, hộp lý do, lịch sử, audit, không quyền** dùng đúng bản của Đợt 0 (`plan/_shared.md` §4–5), module không tự dựng:
  - `openSnapshot(snapshotId)` của `@/entities/snap-shot` (toast "Opened <ReportName>", không thấy → `MSG_GLOBAL_E14`);
  - `ReasonDialog` của `@/shared/ui` mở bằng state, ô `input-<slug>-reason`, nút xác nhận `<slug>-btn-confirm`; `tone="danger"` cho Void/đảo; `notice` cho Banner (`MSG_TRU_W04`, `MSG_TRU_W01`); `onConfirm` trả `false` để giữ hộp mở khi bị chặn (`MSG_GLOBAL_E08`). Dùng cho đảo khoản nhận, Void lệnh chi, Record NSF, Undo NSF;
  - `HistoryDialog` với `rows = historyRows(useAuditEntries(), { entity, recordIds, userName })` (REQ-TRU-24, chỉ ROLE-ADMIN);
  - `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` sau mỗi ghi nghiệp vụ ("ClientTrustTransaction", "ClientTrustTransfer", "DepositTrust": "Created", "Updated", "Reversed", "Voided"…);
  - trang chỉ ROLE-ADMIN mà ROLE-STAFF vào bằng URL: `PageBody data-testid="page-<slug>"` + `PageHeader` chỉ tiêu đề + `<NoAccess backHref="/" backLabel="Back to Today" />` (module không có trang nào cho ROLE-STAFF ngoài `/trust-accounting` được mở từ client/case, nên về Today).
- **Dialog mở bằng URL** dùng `useDialogParam(slug, { clear })`: `trust-accounting-receipt` `clear: ["client", "ticket", "case", "entry", "returnTo"]`, `trust-accounting-disbursement` `clear: ["ticket", "returnTo"]`, `trust-accounting-adjust` `clear: ["entry"]`, `trust-accounting-refund`, `-transfer`, `-opening` `clear: ["ticket"]`, `trust-accounting-deposit` `clear: []`. Đóng bỏ `dialog` và các tham số đó, giữ `tab`, `shortfalls` và các tham số của trang; mở kèm tham số bằng `openWith`.
- **Quay về nơi đã mở** (`returnTo`): `trust-accounting-receipt` và `trust-accounting-disbursement` nhận `&returnTo=<đường dẫn nội bộ>` tuỳ chọn. Save và Cancel: có `returnTo` thì `router.push(returnTo)`; không có thì mặc định: ROLE-STAFF `?client=<id>` → `/clients/<id>`, `?ticket=<id>` hoặc `?case=<id>` → `/cases/<caseId>`; ROLE-ADMIN ở lại `/trust-accounting`. Màn Client và Case nên thêm `returnTo` vào liên kết "Trust Payment", "Trust Disbursement" (ghi trong báo cáo cho controller).
- **Nút Delete trong dialog**: không có dialog trust nào dùng Delete (đảo và void là hộp lý do); không cần `deleteLabel`.
- **Chọn client và ticket**: dialog nhận `&client=<id>` hoặc `&ticket=<id>` (client suy từ ticket); thiếu cả hai thì có thêm ô đầu `ComboBox` "Client" `[ĐỀ XUẤT]` (SCR-TRU-01 chỉ nói mở từ màn client hoặc case).
- **MSG có chỗ chèn:** đọc `src/shared/lib/messages.ts` trước khi dựng. Mã có `{tên}` trong `MESSAGES` gọi `msg(code, { tên: giá trị })` với đúng khoá trong file; mã có trong `MESSAGE_PARTS` (`null` = chỗ chèn: `MSG_GLOBAL_E08`, `E27`, `MSG_TRU_W01`, `W02`…) hiện từng đoạn chữ xen với giá trị hoặc danh sách; không viết lại câu.
- Tiền, ngày theo `formatMoney`/`formatDate`; số dư âm `tone="danger"`; toast thành công bằng chữ Anh ngắn; thông báo nghiệp vụ qua `msg("MSG_…")`. Mọi ô giá trị chứa ticket dùng "POT" (`Mono`) làm nhãn "Offence #".

### Phân tầng (FSD)
- Trang: `src/pages/trust-accounting-ledger`, `trust-accounting-reports`, `trust-accounting-deposits`.
- Dialog form (feature, tự dùng `useDialogParam`; mỗi cái nhận callback từ trang): `src/features/trust-accounting-receipt`, `trust-accounting-disbursement`, `trust-accounting-adjust`, `trust-accounting-refund`, `trust-accounting-transfer`, `trust-accounting-opening`, `trust-accounting-deposit`.
- Widget: `src/widgets/trust-accounting-core` (`useReceiptRows`, `useDisbursementRows`, `useBalanceRows`, `NotifyDialog` ("Clients to Notify")) — **chỉ pages import**; **không** chứa `receiptState` (chỉ ở lib), `ReasonDialog`, `HistoryDialog`, `NoAccess`, `openSnapshot` (Đợt 0). `src/widgets/trust-accounting-today` (khối "Trust shortfalls"). Feature không import widget hay feature khác: feature gọi hook `@/entities/*` và hàm thuần ở `@/shared/lib`. Quy tắc P19: dialog nào cần thao tác của feature module khác thì phải là widget; hiện không có (liên kết sang billing, cases bằng URL).
- **Hàm thuần** (Đợt 0, đã có; chữ ký ở `plan/_shared.md`): `@/shared/lib/trust-balance` (`trustBalances`, `shortfallTickets`, `trustLiabilities`, `receiptState`, `effectiveAmounts`, `transferState`, `transferReversedOn`, `entryCode`), `@/shared/lib/ticket-money` (số còn nợ, `capDiscount`, `planInvoiceIssue`), `@/shared/lib/reconcile` (`lastReconciledDate`). Không tạo, không viết lại công thức. Đoạn gom dữ liệu `useTrustBalances()` ở `plan/_shared.md` §2 viết y nguyên ở nơi cần (page, widget Today, từng feature).
- Route: `app/trust-accounting/page.tsx`, `app/trust-accounting/reports/page.tsx`, `app/trust-accounting/deposits/page.tsx` (re-export).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useClientTrustTransactions`, `createClientTrustTransaction`, `updateClientTrustTransaction` | bút toán trust (khoản nhận, chi, đảo, NSF, điều chỉnh, số dư đầu) | `Credit` hoặc `Debit` > 0, còn lại 0 (VAL-TRU-01) |
| `useClientTrustTransactionTickets`, `create…` | dòng ticket của bút toán | tổng = `Credit`/`Debit` |
| `useClientTrustTransactionStatuses` | mã loại bút toán | `cts-0001` trust-receipt, `0002` payout, `0003` transfer-in, `0004` reversal, `0005` NSF, `0006` undo NSF, `0007` adjustment, `0008` opening |
| `useClientTrustTransfers`, `create…`, `update…`; `useClientTrustTransferItems`; `useClientTrustTransferTypes` | lệnh chi | `Purpose`: trust-fee-payment, trust-refund, trust-transfer; hình thức `trust-cheque`, `trust-wire`, `trust-internet-transfer`, `trust-internal` |
| `useDepositTrusts`, `useDepositTrustLines`, `create…` | phiếu nộp trust | `DepositKind`: trust-cash-cheque, trust-card-debit, trust-etransfer |
| `useBillablePaymentEmails`, `update…` | danh sách báo client | `ynEmailSent` |
| `useTicketBillables`, `useCosts` (+ `update…`), `useInvoices`, `createInvoice` | dòng nợ, phát hành invoice khi trả phí | theo `ticket-money.ts` |
| `usePayments`, `createPayment`, `usePaymentBillables`, `createPaymentBillable`, `usePaymentCosts`, `createPaymentCost` | ghi `trust-fee` khi trả phí (REQ-PAY-14) | `RecordType "trust-fee"`, không `fkPaymentTypeID`, không số receipt |
| `useTickets`, `useCases`, `useClients`, `useOffices`, `useUsers` | nối ticket → case → client; danh sách chọn | `Ticket.fkTicketFileNumberID` là id Case |
| `usePaymentTypes`, `useBankAccounts`, `useBankTypes` | danh sách chọn | tài khoản trust: `BankType.SystemCode = "trust"`, `ynIsActive` |
| `useBankAccounts` (+ `getBankAccount`), `useBankAccountReconcileds` | ngày đối chiếu gần nhất (CBR-09) | gom ở nơi gọi rồi `lastReconciledDate(account, closed[])` của `@/shared/lib/reconcile` |
| `useProgramSettings` | `DaysChequeClears`, `VisaPercent`, `MCPercent`, `AmexPercent` | chỉ đọc |
| `useSnapShots`, `createSnapShot` | PDF giả | `ReportCode`: `trust-receipt`, `trust-receipt-bounced`, `trust-disbursement`, `trust-fee-receipt`, `deposit-slip` |
| `useAuditEntries` | hộp lịch sử | chỉ đọc |
| `issueNumber("receipt" \| "trust-disbursement" \| "deposit-slip" \| "invoice")` | cấp số | `undefined` → `msg("MSG_GLOBAL_E15")` |
| `useSession()` | vai, user, office mặc định | |

### Nav
- `NAV` đã có "Trust Accounting" (`/trust-accounting`) và "Trust Deposits" (`/trust-accounting/deposits`), nhóm Finance, **chỉ ROLE-ADMIN**; module không thêm mục. ROLE-STAFF không có mục menu: vào `/trust-accounting` từ nút "Trust Payment" của màn client và màn case (liên kết, xem Luồng). `/trust-accounting/reports` mở từ ⋯ của `/trust-accounting`.

### Quyền theo vai
- ROLE-STAFF: chỉ trang `/trust-accounting`, tab "Receipts" **của case đang làm** (suy từ `?case=`, hoặc `?ticket=` → case của ticket, hoặc `?client=` → khoản của client đó `[ĐỀ XUẤT]`; không có tham số thì bảng rỗng với câu "Open a case or a client and use Trust Payment to see its receipts."), dialog `trust-accounting-receipt` (chế độ nhập mới), mục ⋯ "Open Receipt PDF" và "Open Bounced Receipt PDF". Không thấy tab "Disbursements", "Balances", "Trust Disbursement", ⋯ đầu trang, "Edit", "Void", "Adjust", "Record NSF", "Undo NSF", "Reprint Receipt", "History", `/trust-accounting/deposits`, `/trust-accounting/reports`; cũng không thấy số dư trust (CBR-15).
- ROLE-ADMIN: mọi thứ. Mục không có quyền ẩn hẳn; trang chỉ ROLE-ADMIN dùng `NoAccess`.

### Logic giả (chỉ demo)
Số dư và trạng thái chỉ qua lib Đợt 0 (`plan/_shared.md` §2–3), không viết lại công thức. Nơi nào cần thì dùng:

| Nhu cầu | Hàm của lib | Nguồn |
|---|---|---|
| "Book Balance", "Available Balance", dấu "*" (tab Balances, Today, báo cáo, dialog chi, refund, chuyển) | `trustBalances({ … })` → `balances.get(ticketId)` = `{ book, available, hasUnavailable }`; ticket không có bút toán không nằm trong map (= 0). Kiểm mock: tkt-0001 500.00, tkt-0002 250.00, tkt-0049 -150.00 | BR-TRU-04, CBR-15, REQ-TRU-15 |
| thiếu hụt | `shortfallTickets(balances)` (mock: `["tkt-0049"]`); ticket `book < 0` bị khoá mọi lệnh chi | REQ-TRU-12, CBR-17 |
| trạng thái khoản nhận (Effective, Reversed, Bounced) | `receiptState(receipt, entries, statuses)` — **chỉ** ở lib, import trực tiếp ở page, widget `trust-accounting-core`, feature | BR-TRU-10 |
| số hiệu lực của khoản (cột "Amount", đảo, NSF, điều chỉnh) | `effectiveAmounts(receipt, entries, entryTickets, statuses)` → `{ total, byTicket }` | BR-TRU-10, 11 |
| mã loại bút toán | `entryCode(entry, statuses)` | CAT-TRUSTENTRY-TYPE-CODE |
| trạng thái lệnh chi (Outstanding, Cleared, Undone), ngày đảo | `transferState(transfer, entries, statuses)`, `transferReversedOn(...)` | BR-TRU-18 |
| `TrustLiabilities` của tài khoản tại ngày | `trustLiabilities(entries, entryTickets, accountId, asAt)` (kiểm: bar-0005 bka-0003 = 3,699.50) | BR-BNK-03 |
| số còn nợ, số tính thử khi trả phí | `feeOwing`, `costOwing`, `isBeforeCap`, `capDiscount`, `caseIssuedTotal` của `ticket-money` | REQ-BIL-09, BR-BIL-09 |
| ngày khoá (CBR-09, BR-TRU-23) | `lastReconciledDate(account, closed[])` của `reconcile`; trong page/feature: `lastReconciledDate(getBankAccount(accountId)!, useBankAccountReconcileds())` (gom `useBankAccounts`/`useBankAccountReconcileds` ở nơi gọi); ngày bút toán `<= last` → `MSG_GLOBAL_E27` ghép với `last`; trả `undefined` thì không chặn | CBR-09, BR-BNK-15 |

- Kiểm CBR-16 (mọi thao tác ghi làm giảm khả dụng: chi, chuyển, refund, đảo, điều chỉnh giảm): với từng ticket, `(balances.get(ticketId)?.available ?? 0) − số xin < 0` → `MSG_GLOBAL_E08` (ghép đoạn chữ của `MESSAGE_PARTS` với số khả dụng, số xin, phần thiếu).
- **Tài khoản trust mặc định** (BR-FIRM-17 giả): theo office của user: `off-0001` → `bka-0003`, `off-0002` → `bka-0005`, `off-0003` → `bka-0006`; hình thức `credit_card`, `debit` → `bka-0004`.
- **Nhận tiền** (SCR-TRU-01, BR-TRU-01…03): `Credit` = tổng ô tiền các ticket có số > 0; kiểm VAL-TRU-05 (chưa chọn ticket → `MSG_TRU_E01`), VAL-TRU-06 (chưa chọn hình thức → `MSG_TRU_E02`), VAL-TRU-03 (số ≤ 0 → `MSG_GLOBAL_E23`), ngày sau hôm nay (trừ cheque) → `MSG_GLOBAL_E29`; ghi bút toán `cts-0001`, `ReceiptNumber = issueNumber("receipt")`, `fkUserID`, `ynCleared false`, các dòng ticket, `createSnapShot` `trust-receipt`; hình thức `e_transfer` lập luôn `DepositTrust` `trust-etransfer` một dòng (số `issueNumber("deposit-slip")`, tài khoản và office của khoản, ngày = `TimeStamp`) và đặt `fkDepositID` (BR-TRU-03). Sửa (ROLE-ADMIN, `&entry=`): chỉ "Received From", "Name on Cheque", "Cheque #" của khoản Effective chưa lên phiếu; đã lên phiếu → `MSG_GLOBAL_E06`; không còn Effective → `MSG_TRU_E08`.
- **Đảo khoản nhận** (BR-TRU-09, ROLE-ADMIN): chỉ Effective; ghi bút toán `trust-reversal` (`cts-0004`, `Debit` = số hiệu lực, dòng ticket theo số hiệu lực, `fkReversedEntryID`, ngày hôm nay, `Reason`); kiểm CBR-16 (khoản chưa lên phiếu hoặc cheque còn chờ đóng góp 0 nên luôn đảo được); khoản đã lên phiếu hiện `Banner` `MSG_TRU_W04` trong hộp lý do; không Effective → `MSG_TRU_E08`.
- **NSF khoản nhận** (BR-TRU-13, REQ-TRU-10): chỉ Effective, hình thức cheque/credit_card/debit, đã lên phiếu; bút toán `trust-nsf` (`cts-0005`, `Debit` = số hiệu lực) **không kiểm CBR-16**; ticket có `book < 0` sau đó → toast cảnh báo `MSG_GLOBAL_W01`; khoản đã được chuyển đính chính (có `ClientTrustTransfer.fkCorrectsEntryID` = khoản) → `Banner` `MSG_TRU_W01` kèm ticket đang giữ tiền trong hộp lý do; `createSnapShot` `trust-receipt-bounced`; không hợp lệ → `MSG_GLOBAL_E21`, `MSG_TRU_E08`. **Undo NSF** (BR-TRU-14): chỉ Bounced; bút toán `trust-nsf-reversal` (`cts-0006`, `Credit`); khoản về Effective.
- **Lệnh trả phí** (REQ-TRU-06, BR-TRU-05…07, 25): dòng nợ = dòng phí/chi phí của các ticket của client có `feeOwing`/`costOwing` > 0 và `DateCompleted`/`DateCostIncurred` ≤ hôm nay; số trả mặc định = `min(số còn nợ sau giảm (số tính thử `capDiscount` cho dòng Uninvoiced), khả dụng còn lại của ticket)`; dòng còn 0 bị loại và liệt kê bằng `Banner` `MSG_TRU_W02`; ticket `book < 0` bị khoá (`MSG_GLOBAL_E08`). Lưu: ít nhất một dòng > 0 (`MSG_TRU_E21`); sau lệnh mà số dư sổ sách của tài khoản trust < 0 (`Σ book` các bút toán của tài khoản − tổng chi) → `ConfirmDialog` `MSG_TRU_W03`; ghi (một thao tác): phát hành invoice cho dòng Uninvoiced bằng `planInvoiceIssue({ … })` rồi `createSnapShot`/`createInvoice`/`updateTicketBillable`/`updateCost` (đoạn 6 dòng ở `plan/_shared.md` §1; lỗi lib → `toast.error(msg(plan.error))`, không ghi gì, không lấy số; không có `issue-invoice.ts` riêng; phân bổ trả phí theo `plan.feeUpdates[].Total`), `issueNumber("trust-disbursement")` làm `VoucherNumber`, `ClientTrustTransfer` (`Purpose "trust-fee-payment"`, `Date` hôm nay, `RecipientName`, hình thức, `fkGenBankAccountID`), `ClientTrustTransferItems`, mỗi ticket một bút toán `trust-payout` (`cts-0002`, `Debit`) + dòng ticket, mỗi ticket một `Payment` `trust-fee` (`fkTransferID`, `Date` = ngày lệnh, không `fkPaymentTypeID`, `fkOfficeReceivingPaymentID` = office lệnh) kèm `PaymentBillable`/`PaymentCost` và cộng `TotalPaid`/trừ `Balance`, `BillablePaymentEmails` mỗi ticket (`ynEmailSent false`), hai `SnapShot` (voucher `trust-disbursement`, fee receipt `trust-fee-receipt`); xong mở hộp "Clients to Notify" của lệnh.
- **Void lệnh chi** (BR-TRU-18, REQ-TRU-09): chỉ khi chưa `DateCleared` (`MSG_TRU_E13`) và chưa `fkDepositID` (`MSG_TRU_E14`); đảo mọi bút toán của lệnh theo dòng gốc (`trust-reversal`), kiểm CBR-16 ở ticket đích với lệnh chuyển; lệnh trả phí: `Payment` `trust-fee` của lệnh `ynVoid true`, đảo phân bổ. Trạng thái lệnh = `transferState(...)` của lib.
- **Số còn lại**: refund, chuyển, mở số dư đầu, điều chỉnh, phiếu nộp xem khối từng dialog.

## Luồng

| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Màn Client (clients), nút "Trust Payment" (ROLE-STAFF, ROLE-ADMIN) | bấm | `/trust-accounting?dialog=trust-accounting-receipt&client=<id>&returnTo=/clients/<id>` (clients thêm `returnTo`) | Save: toast "Receipt <số> recorded", mở receipt giả, **quay về màn Client** (`returnTo`; ROLE-STAFF không có `returnTo` thì mặc định `/clients/<id>` từ `?client=`); Cancel: quay về như vậy | Tiếp nhận, bước 6 |
| Màn Case (cases), hàng ticket, nút "Trust Payment" | bấm | `/trust-accounting?dialog=trust-accounting-receipt&ticket=<id>&returnTo=/cases/<caseId>` | Save và Cancel quay về màn Case (ROLE-STAFF mặc định `/cases/<caseId>` từ `?ticket=`); ROLE-ADMIN không có `returnTo` thì ở lại `/trust-accounting` | Tiếp nhận, bước 6 |
| Màn Case (cases), nút "Trust Disbursement" (ROLE-ADMIN) | bấm | `/trust-accounting?dialog=trust-accounting-disbursement&ticket=<id>&returnTo=/cases/<caseId>` | Save: toast, mở hộp "Clients to Notify" của lệnh vừa lập (đóng hộp thì `router.push(returnTo)`); Cancel: quay về `returnTo` | |
| Menu "Trust Accounting" (ROLE-ADMIN) | mở | `/trust-accounting` | — | Cuối tháng, bước 1 |
| Menu "Trust Deposits" (ROLE-ADMIN) | mở | `/trust-accounting/deposits` | — | Cuối tháng, bước 3 |
| Today, khối "Trust shortfalls" (ROLE-ADMIN) | bấm link | `/trust-accounting?tab=balances&shortfalls=1` | — | Cuối tháng, bước 1 |
| `/trust-accounting` | "Trust Payment" (primary) | `?dialog=trust-accounting-receipt` (giữ `client`, `ticket`, `case`, `returnTo` hiện có) | Save: toast, đóng, ở lại (hoặc theo `returnTo`) | |
| `/trust-accounting` | "Trust Disbursement" (secondary, ROLE-ADMIN) | `?dialog=trust-accounting-disbursement` | như trên | |
| `/trust-accounting` | bấm cả hàng Receipts hoặc Disbursements | mở PDF giả của hàng (`openSnapshot`: receipt hoặc voucher) | ở lại | |
| `/trust-accounting` | ⋯ đầu trang "Refund" / "Transfer" / "Opening Balance" (ROLE-ADMIN) | `?dialog=trust-accounting-refund` / `-transfer` / `-opening` | Save: toast, đóng; Cancel: bỏ tham số | |
| `/trust-accounting` | ⋯ đầu trang "Trust Deposits" | `/trust-accounting/deposits` | — | Cuối tháng, bước 2–3 |
| `/trust-accounting` | ⋯ đầu trang "Trust Reports" | `/trust-accounting/reports` | — | Cuối tháng, bước 8 |
| `/trust-accounting` | Banner thiếu hụt, nút "Show shortfalls" | cùng trang, tab "Balances" + "Shortfalls only" | — | Cuối tháng, bước 1 |
| `/trust-accounting` | ⋯ hàng khoản nhận "Edit" | `?dialog=trust-accounting-receipt&entry=<id>` | Save: toast "Receipt saved", đóng | |
| `/trust-accounting` | ⋯ hàng khoản nhận "Adjust" | `?dialog=trust-accounting-adjust&entry=<id>` | Save: toast "Adjustment recorded", đóng | |
| `/trust-accounting` | ⋯ hàng khoản nhận "Void", "Record NSF", "Undo NSF" | hộp lý do (state) | toast, trạng thái đổi | |
| `/trust-accounting` | ⋯ hàng "Reprint Receipt" | tạo bản PDF giả mới, `fkSnapshotID` chuyển sang bản mới | toast "Receipt reprinted" | |
| `/trust-accounting` | ⋯ hàng lệnh chi "Clients to Notify" | hộp `NotifyDialog` (state) | đóng | |
| `/trust-accounting` | ⋯ hàng lệnh chi "Void" | hộp lý do | toast "Disbursement voided" | |
| `/trust-accounting` | ⋯ hàng "History" (ROLE-ADMIN) | hộp lịch sử | đóng | |
| `/trust-accounting` | ROLE-STAFF: nút ghost "Back to Client" (khi có `?client=`) hoặc "Back to Case" (khi có `?case=` hoặc `?ticket=`) | `/clients/<id>` hoặc `/cases/<caseId>` (ưu tiên `returnTo` nếu có) | — | |
| `/trust-accounting` (tab "Balances") | bấm hàng | `/cases/<caseId>?dialog=cases-ticket&ticket=<id>` | — | |
| Hộp "Clients to Notify" | "Statement" ở mỗi dòng | `/billing/<ticketId>?dialog=billing-statement&tickets=<id>,…` | — | Lập hoá đơn, bước 5 |
| `/trust-accounting/deposits` | "Trust Deposit" (primary) | `?dialog=trust-accounting-deposit` | Save: toast "Deposit <số> issued", đóng, phiếu mới ở đầu bảng; Cancel: bỏ tham số | Cuối tháng, bước 2 |
| `/trust-accounting/deposits`, `/trust-accounting/reports` | breadcrumb "Trust Accounting" | `/trust-accounting` | — | |
| `/trust-accounting/deposits` | ⋯ hàng "Open Slip PDF", "History" | PDF giả / hộp lịch sử | — | |
| Payments `/payments/returned` (module khác) | dòng trust | NSF ghi tại payments qua `trust-nsf`; hiện lại ở tab "Receipts" trạng thái "Bounced" | — | |
| Bank-reconciliation | khoản nhận chưa lên phiếu (MSG_BNK_I01) | `/trust-accounting/deposits?dialog=trust-accounting-deposit` (liên kết ở bank-reconciliation) | — | Cuối tháng, bước 5 |

## /trust-accounting — `page-trust-accounting-ledger` (trang) · nguồn SCR-TRU-09
**Thiết kế**
- **Mục đích:** tra khoản nhận, lệnh chi và số dư trust theo ticket; mở lại chứng từ; chọn bản ghi cần sửa, đảo, điều chỉnh, ghi NSF hay đảo NSF.
- **Phải thấy ngay:** Receipts: `ReceiptNumber`, `TimeStamp`, số hiệu lực, trạng thái Effective/Reversed/Bounced; Disbursements: `VoucherNumber`, `TotalAmount`, trạng thái Outstanding/Cleared/Undone; Balances: số dư sổ sách và khả dụng theo ticket; `MSG_GLOBAL_W01` khi có ticket thiếu hụt (Banner, chỉ ROLE-ADMIN).
- **Trạng thái màn:** rỗng → Receipts "No trust receipts yet." (ROLE-STAFF không có tham số: "Open a case or a client and use Trust Payment to see its receipts."), Disbursements "No disbursements yet.", Balances (bật "Shortfalls only" mà không có ticket thiếu hụt) "No ticket is in shortfall."; lọc không khớp → `No record matches "<từ khoá>".`; khoản không còn ở trạng thái cho thao tác → `MSG_TRU_E08`; PDF không mở được → `MSG_GLOBAL_E14`; ROLE-STAFF chỉ thấy tab "Receipts" của case đang làm (không có dải tab).
- **Nút:** chính ["Trust Payment"] · phụ ["Trust Disbursement"] (ROLE-ADMIN) · ⋯ đầu trang ["Refund", "Transfer", "Opening Balance", "Trust Deposits", "Trust Reports"] (ROLE-ADMIN) · ⋯ hàng Receipts ["Open Receipt PDF", "Open Bounced Receipt PDF", "Edit", "Void"(danger), "Adjust", "Record NSF", "Undo NSF", "Reprint Receipt", "History"] · ⋯ hàng Disbursements ["Open Voucher PDF", "Open Fee Receipt PDF", "Clients to Notify", "Void"(danger), "History"] · ⋯ hàng Balances ["Trust Payment", "Trust Disbursement", "Open Ticket"] `[ĐỀ XUẤT]` · nguy hiểm ["Void"].
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Trust Accounting", primary, secondary, more; ROLE-STAFF: `meta` ghost link "Back to Client" hoặc "Back to Case") · `Banner` thiếu hụt (ROLE-ADMIN, khi có) · Receipts và Disbursements: `FilterBar data-testid="pnl-trust-accounting-ledger-filters"` ("Date Range", "Status") ngay trên bảng; Balances chỉ có một ô lọc nên "Shortfalls only" nằm ở `toolbarStart` sau `StatusTabs` · `DataTable fillHeight` (`toolbarStart` = `StatusTabs`, `search`; `onRowAction`: Receipts và Disbursements mở PDF giả của hàng bằng `openSnapshot` (receipt `fkSnapshotID`, voucher `fkSnapshotID`; khoản `trust-opening` không có PDF thì không làm gì), Balances mở ticket ở cases) — ba bảng đổi theo tab.
**File:** `app/trust-accounting/page.tsx` · `src/pages/trust-accounting-ledger/index.tsx` · mount `TrustAccountingReceiptDialog`, `…DisbursementDialog`, `…AdjustDialog`, `…RefundDialog`, `…TransferDialog`, `…OpeningDialog` (features), `ReasonDialog` và `HistoryDialog` của `@/shared/ui`, `NotifyDialog` (trust-accounting-core).
**Dữ liệu:** đọc `?tab=receipts|disbursements|balances` (mặc định receipts; ROLE-STAFF luôn receipts), `?shortfalls=1`, `?case=`, `?ticket=`, `?client=`. Receipts: bút toán `cts-0001` (trust-receipt) và `cts-0008` (trust-opening); "Amount" = tổng số hiệu lực (`effectiveAmounts`); "Tickets" = POT các ticket nối bằng dấu phẩy; "Type" = `PaymentType.Description` (`trust-opening`: "Opening balance"); "Deposit" = `DepositTrust.DepositNumber`. Disbursements: `ClientTrustTransfer`, "Method" = nhãn `ClientTrustTransferType.SystemCode` ("Cheque", "Wire", "Internet transfer", "Internal transfer"), "Purpose" = "Fee payment", "Refund", "Trust transfer", "Account" = `AccountName` của `fkTrustBankAccountID`. Balances: ticket chưa xoá mềm có ít nhất một dòng `ClientTrustTransactionTickets`; số dư từ `trustBalances` (Logic giả); sắp mặc định `book` tăng dần (âm lên đầu). Số đếm tab: số dòng mỗi bảng sau khi áp tham số vai/ngữ cảnh, không áp ô tìm. Sắp mặc định Receipts theo `TimeStamp` giảm dần, Disbursements theo `Date` giảm dần.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable search`; placeholder đổi theo tab (Receipts: "Receipt #, client, offence #, cheque # or received from"; Disbursements: "Voucher #, recipient or cheque #"; Balances: "Offence # or client") | `input-trust-accounting-receipts-search`, `…-disbursements-search`, `…-balances-search` | Không | — |
| "Date Range" | khoảng ngày (Receipts: `TimeStamp`, Disbursements: `Date`) | `DateRangePicker` trong `FilterBar`; ẩn ở Balances | `input-trust-accounting-ledger-date-range` | Không | — |
| "Status" | trạng thái | `Select`: "All statuses" (mặc định) + Receipts: Effective, Reversed, Bounced; Disbursements: Outstanding, Cleared, Undone; ẩn ở Balances | `select-trust-accounting-ledger-status` | Không | — |
| "Shortfalls only" | lọc `book < 0` | `Checkbox` trong `toolbarStart` sau `StatusTabs` (một ô lọc nên không dùng `FilterBar`); chỉ Balances | `input-trust-accounting-ledger-shortfalls-only` | Không | REQ-TRU-12 |
| "Ledger" `[ĐỀ XUẤT]` | ba tab | `StatusTabs aria-label="Ledger"`: "Receipts" (mặc định), "Disbursements", "Balances" kèm số đếm; ROLE-STAFF không có dải tab | `trust-accounting-ledger-tabs` (`-receipts`, `-disbursements`, `-balances`) | — | — |
| "Receipt #" | `ReceiptNumber` | Receipts cột 1: `Link` + `Mono` mở PDF giả (`fkSnapshotID`), `width 112`; trống với opening | `trust-accounting-receipts-link-receipt` | — | `MSG_GLOBAL_E14` |
| "Date" | `TimeStamp` | `DateCell`, `width 136`, sắp mặc định giảm dần | `th-trust-accounting-receipts-date` | — | — |
| "Client" | tên client | "Lastname, FirstName", cột co giãn | `th-trust-accounting-receipts-client` | — | — |
| "Tickets" | POT các ticket | chuỗi nối dấu phẩy, `width 200` | `th-trust-accounting-receipts-tickets` | — | — |
| "Type" | hình thức | chuỗi, `width 144` | `th-trust-accounting-receipts-type` | — | — |
| "Amount" | số hiệu lực | `MoneyCell`, `align right`, `width 128` | `th-trust-accounting-receipts-amount` | — | — |
| "Deposit" | số phiếu nộp | `Mono`, `width 104`; trống = chưa lên phiếu | `th-trust-accounting-receipts-deposit` | — | — |
| "Status" | trạng thái khoản nhận | `Badge` Effective `open`, Reversed `closed`, Bounced `danger`, `width 120` | `th-trust-accounting-receipts-status` | — | — |
| "Voucher #" | `VoucherNumber` | Disbursements cột 1: `Link` + `Mono` mở PDF voucher, `width 112` | `trust-accounting-disbursements-link-voucher` | — | `MSG_GLOBAL_E14` |
| "Date" | `ClientTrustTransfer.Date` | `DateCell`, `width 136` | `th-trust-accounting-disbursements-date` | — | — |
| "Purpose" | `Purpose` | `Badge neutral` ("Fee payment", "Refund", "Trust transfer"), `width 144` | `th-trust-accounting-disbursements-purpose` | — | — |
| "Recipient" | `RecipientName` | chuỗi (co giãn) | `th-trust-accounting-disbursements-recipient` | — | — |
| "Method" | hình thức chi | chuỗi, `width 160` | `th-trust-accounting-disbursements-method` | — | — |
| "Amount" | `TotalAmount` | `MoneyCell`, `align right`, `width 128` | `th-trust-accounting-disbursements-amount` | — | — |
| "Account" | tài khoản trust | chuỗi (co giãn) | `th-trust-accounting-disbursements-account` | — | — |
| "Status" | trạng thái lệnh | `Badge` Outstanding `warning`, Cleared `open`, Undone `closed`, `width 120` | `th-trust-accounting-disbursements-status` | — | — |
| "Offence #" | `Ticket.POT` | Balances cột 1: `Link` `Mono` → `/cases/<caseId>?dialog=cases-ticket&ticket=<id>`, `width 136` | `trust-accounting-balances-link-offence` | — | — |
| "Client" | tên client | cột co giãn | `th-trust-accounting-balances-client` | — | — |
| "Case File #" `[ĐỀ XUẤT]` | `Case.FileNumber` | `Mono`, `width 120` | `th-trust-accounting-balances-case-file` | — | — |
| "Book Balance" `[ĐỀ XUẤT]` | `book` | `MoneyCell`, `align right`, `width 144`, `tone danger` khi < 0 | `th-trust-accounting-balances-book` | — | BR-TRU-04 |
| "Available Balance" `[ĐỀ XUẤT]` | `available` | `MoneyCell`, `align right`, `width 168`, `danger` khi < 0, thêm "*" khi `hasUnavailable` | `th-trust-accounting-balances-available` | — | CBR-15 |
| "Status" | cờ thiếu hụt | `Badge danger` "Shortfall" khi `book < 0`, `width 120` | `th-trust-accounting-balances-status` | — | `MSG_GLOBAL_W01` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Trust Payment" (`trust-accounting-ledger-btn-trust-payment`, primary) | luôn | `?dialog=trust-accounting-receipt` (giữ `client`, `ticket`, `case` hiện có) | — |
| "Trust Disbursement" (`trust-accounting-ledger-btn-trust-disbursement`, secondary) | ROLE-ADMIN | `?dialog=trust-accounting-disbursement` | — |
| ⋯ "Refund" / "Transfer" / "Opening Balance" (`trust-accounting-ledger-btn-refund`, `-transfer`, `-opening-balance`) | ROLE-ADMIN | `?dialog=trust-accounting-refund` / `-transfer` / `-opening` | — |
| ⋯ "Trust Deposits" (`trust-accounting-ledger-btn-trust-deposits`) | ROLE-ADMIN | `/trust-accounting/deposits` | — |
| ⋯ "Trust Reports" (`trust-accounting-ledger-btn-trust-reports`) | ROLE-ADMIN | `/trust-accounting/reports` | — |
| Banner "Show shortfalls" (`trust-accounting-ledger-btn-show-shortfalls`) | ROLE-ADMIN, có ticket thiếu hụt | chuyển tab "Balances" + bật "Shortfalls only" | — |
| Receipts ⋯ "Open Receipt PDF" (`trust-accounting-receipts-btn-open-receipt`) | `trust-receipt` có `fkSnapshotID`; cả hai vai | `openSnapshot` | `MSG_GLOBAL_E14` |
| Receipts ⋯ "Open Bounced Receipt PDF" (`…-btn-open-bounced`) | khoản Bounced; cả hai vai | `openSnapshot` của bút toán `trust-nsf` | `MSG_GLOBAL_E14` |
| Receipts ⋯ "Edit" (`…-btn-edit`) | ROLE-ADMIN; Effective, chưa lên phiếu, `trust-receipt` | `?dialog=trust-accounting-receipt&entry=<id>` | `MSG_GLOBAL_E06` (vào bằng URL khi đã lên phiếu), `MSG_TRU_E08` |
| Receipts ⋯ "Void" (`…-btn-void`, danger) | `isHidden` với ROLE-STAFF và khi không Effective (SCR) | `ReasonDialog` `tone="danger"` slug `trust-accounting-void-receipt` (nút `trust-accounting-void-receipt-btn-confirm`) → đảo + `logAudit` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E08`, `MSG_TRU_W04` (Banner), `MSG_TRU_E08`, `MSG_GLOBAL_E27` |
| Receipts ⋯ "Adjust" (`…-btn-adjust`) | ROLE-ADMIN; Effective, đã lên phiếu | `?dialog=trust-accounting-adjust&entry=<id>` | — |
| Receipts ⋯ "Record NSF" (`…-btn-record-nsf`) | `isHidden` với ROLE-STAFF và khi không Effective, cheque/credit_card/debit, đã lên phiếu (SCR) | `ReasonDialog` `tone="danger"` slug `trust-accounting-nsf` (`notice` `MSG_TRU_W01` khi đã chuyển đính chính) + `logAudit` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E21`, `MSG_TRU_W01`, `MSG_GLOBAL_W01` |
| Receipts ⋯ "Undo NSF" (`…-btn-undo-nsf`) | `isHidden` với ROLE-STAFF và khi không Bounced (SCR) | `ReasonDialog` slug `trust-accounting-undo-nsf` (nút `trust-accounting-undo-nsf-btn-confirm`) + `logAudit` | `MSG_GLOBAL_E13`, `MSG_TRU_E08` |
| Receipts ⋯ "Reprint Receipt" (`…-btn-reprint`) | ROLE-ADMIN; Effective | `createSnapShot` mới cùng số receipt, đặt `fkSnapshotID` | `toast.success("Receipt reprinted")`, `MSG_GLOBAL_E14` |
| Receipts ⋯ "History" (`…-btn-history`) | ROLE-ADMIN | hộp lịch sử (`EntityName` "ClientTrustTransaction") | — |
| Disbursements ⋯ "Open Voucher PDF" (`trust-accounting-disbursements-btn-open-voucher`) | luôn | `openSnapshot(fkSnapshotID)` | `MSG_GLOBAL_E14` |
| Disbursements ⋯ "Open Fee Receipt PDF" (`…-btn-open-fee-receipt`) | `Purpose = trust-fee-payment` | `openSnapshot(fkReceiptSnapshotID)` | `MSG_GLOBAL_E14` |
| Disbursements ⋯ "Clients to Notify" (`…-btn-notify`) | `trust-fee-payment` | `NotifyDialog` (dòng `BillablePaymentEmails`; lệnh Undone không liệt kê dòng chưa gửi) | — |
| Disbursements ⋯ "Void" (`…-btn-void`, danger) | `isHidden` với ROLE-STAFF và khi Cleared hoặc Undone (SCR, BR-TRU-18) | `ReasonDialog` `tone="danger"` slug `trust-accounting-void-disbursement` (nút `trust-accounting-void-disbursement-btn-confirm`) + `logAudit` | `MSG_GLOBAL_E13`, `MSG_TRU_E13`, `MSG_TRU_E14`, `MSG_GLOBAL_E08` |
| Disbursements ⋯ "History" (`…-btn-history`) | ROLE-ADMIN | hộp lịch sử (`EntityName` "ClientTrustTransfer") | — |
| Balances ⋯ "Trust Payment", "Trust Disbursement", "Open Ticket" (`trust-accounting-balances-btn-trust-payment`, `…-trust-disbursement`, `…-open-ticket`) `[ĐỀ XUẤT]` | "Trust Disbursement" chỉ ROLE-ADMIN và bị khoá khi `book < 0` (hộp báo `MSG_GLOBAL_E08` khi lưu) | mở dialog với `&ticket=<id>` hoặc ticket ở cases | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". `NotifyDialog` (`dlg-trust-accounting-notify`, `Dialog size="lg"` state): `DataTable aria-label="Clients to notify"`, cột "Client", "Offence #", "Amount" (số rút của ticket), "Sent" (Badge Sent/Not sent); ⋯ hàng "Mark as Sent" (ROLE-ADMIN; `ynEmailSent true`, ẩn khi đã gửi hoặc lệnh Undone) và "Statement" (link sang billing). Hộp báo cáo chỉ `[ĐỀ XUẤT]` đủ cho kênh/đích: không có ô kênh trong prototype.

## /trust-accounting/reports — `page-trust-accounting-reports` (trang) · nguồn SCR-TRU-08
**Thiết kế**
- **Mục đích:** `[ĐỀ XUẤT]` xuất sổ trust (ledger, journals, balances, deposit listing) và báo cáo Year End Unchanged Balances (REQ-TRU-13, REQ-TRU-14).
- **Phải thấy ngay:** báo cáo đang chọn, bộ lọc theo báo cáo, bảng "Result".
- **Trạng thái màn:** "From" sau "To" → `MSG_GLOBAL_E31` tại ô "To"; ngày chọn của Year End sau hôm nay → `MSG_GLOBAL_E29` tại ô; không có dòng → "No records match."; sổ "Client Trust Ledger" có thêm khối "Shortfalls" (ticket có `book < 0`, không có thì "None"); ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["View"] · phụ ["PDF"].
- **Chế độ:** — (sửa liền); mở trang chạy sẵn "Client Trust Ledger" của 30 ngày gần nhất `[ĐỀ XUẤT]`.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Trust Accounting" › "Trust Reports", title "Trust Reports", primary, secondary) · `Tabs` (không card) hai tab "Trust Books", "Year End" · mỗi tab một `form` lưới 6 cột + bảng "Result".
**File:** `app/trust-accounting/reports/page.tsx` · `src/pages/trust-accounting-reports/index.tsx`.
**Dữ liệu:** "Client Trust Ledger": theo ticket (rồi ngày): "Date", "Client", "Offence #", "Description" (nhãn loại bút toán), "Debit", "Credit", "Balance" (số dư luỹ kế của ticket); lọc theo "Trust Account", "Office" (office đã lưu trên bút toán, CBR-20) và "Client". "Trust Receipts Journal": khoản nhận trong kỳ: "Date", "Receipt #", "Client", "Offence #", "Type", "Account", "Amount", "Status". "Trust Disbursements Journal": lệnh chi trong kỳ: "Date", "Voucher #", "Purpose", "Recipient", "Method", "Account", "Amount", "Status". "Client Trust Balances": số dư tại "As-at Date" (`trustBalances` với `asAt`): "Offence #", "Client", "Case File #", "Book Balance", "Available Balance". "Deposit Listing": phiếu nộp trong kỳ: "Deposit #", "Date", "Type", "Account", "Office", "Breakdown". Year End (DOC-TRU-09): ticket (cả Case đã đóng) có `book ≠ 0` tại ngày chọn và bút toán cuối (mọi loại, theo `TimeStamp`) cũ hơn N tháng trước ngày chọn: "Offence #", "Client", "Case File #", "Balance", "Last Activity".
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Report" | báo cáo (tab Trust Books) | `Select` `FieldSpan 3`: "Client Trust Ledger" (mặc định), "Trust Receipts Journal", "Trust Disbursements Journal", "Client Trust Balances", "Deposit Listing" | `select-trust-accounting-reports-report` | Có | — |
| "From" | ngày đầu | `DatePicker` `FieldSpan 3`; ẩn ở "Client Trust Balances" | `input-trust-accounting-reports-from` | Có | `MSG_GLOBAL_E13` |
| "To" | ngày cuối | `DatePicker` `FieldSpan 3`; ẩn ở "Client Trust Balances" | `input-trust-accounting-reports-to` | Có | "From" sau "To" → `MSG_GLOBAL_E31` tại ô này |
| "As-at Date" | ngày tính số dư (tab Trust Books) | `DatePicker` `FieldSpan 3`; chỉ khi "Client Trust Balances" | `input-trust-accounting-reports-as-at` | Có | `MSG_GLOBAL_E13` |
| "Trust Account" | tài khoản | `Select` `FieldSpan 3`: "All accounts" (mặc định) + tài khoản trust; ẩn khi "Client Trust Balances" | `select-trust-accounting-reports-account` | Không | — |
| "Office" | office | `Select` `FieldSpan 3`: "All offices"; ẩn khi "Client Trust Balances" | `select-trust-accounting-reports-office` | Không | — |
| "Client" | client | `ComboBox` `FieldSpan 3`: "All clients"; chỉ cho Ledger, Receipts Journal, Disbursements Journal | `input-trust-accounting-reports-client` | Không | — |
| "As-at Date" | ngày chọn (tab Year End) | `DatePicker`, mặc định hôm nay | `input-trust-accounting-reports-year-end-as-at` | Có | không sau hôm nay → `MSG_GLOBAL_E29` |
| "Months" | số tháng N | `NumberField` số nguyên dương, mặc định 12 | `input-trust-accounting-reports-months` | Có | > 0 → `MSG_GLOBAL_E31` |
| "Result" `[ĐỀ XUẤT]` | bảng kết quả | `DataTable aria-label="Result"` | `tbl-trust-accounting-reports-result` | — | — |
| tab "Trust Books", "Year End" | hai tab | `Tabs` + `TabList aria-label="Report type"` `[ĐỀ XUẤT]` | `trust-accounting-reports-tab-trust-books`, `…-tab-year-end` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`trust-accounting-reports-btn-view`, primary) | ROLE-ADMIN | kiểm ngày → lập bảng | `MSG_GLOBAL_E31`, `MSG_GLOBAL_E29`, `MSG_GLOBAL_E13` |
| "PDF" (`trust-accounting-reports-btn-pdf`, secondary) | ROLE-ADMIN | kiểm → `toast.info("<Report> PDF opened")` | `MSG_GLOBAL_E14` nếu lỗi sinh PDF |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF → `NoAccess`.

## /trust-accounting?dialog=trust-accounting-receipt — `page-trust-accounting-receipt` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-01
**Thiết kế**
- **Mục đích:** nhận tiền của client vào trust và chia cho một hay nhiều ticket (REQ-TRU-01); ROLE-ADMIN sửa ba trường mô tả (REQ-TRU-02). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** hình thức, ngày, tài khoản trust, bảng ticket với ô số tiền và tổng.
- **Trạng thái màn:** thêm mới (`&client=` hoặc `&ticket=`) hoặc sửa (`&entry=<id>`, ROLE-ADMIN); client chưa có ticket → bảng "Tickets" rỗng "This client has no tickets. Create a ticket in Cases first." và Save báo `MSG_TRU_E01`; chế độ sửa: mọi ô khác chỉ đọc (nền rail) với `description` "Only the payer, cheque name and cheque number can be edited."; khoản đã lên phiếu → `MSG_GLOBAL_E06`; khoản không còn Effective → `MSG_TRU_E08`.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="trust-accounting-receipt" title="Trust Payment"` (sửa: "Edit Trust Receipt") · `FormSection title="Receipt"` (Payment Type, Date, Trust Account, Received From, Name on Cheque, Cheque #, Card Type, Office) · `FormSection title="Tickets"` (bảng + tổng).
**File:** `src/features/trust-accounting-receipt/index.tsx` · mount trong `src/pages/trust-accounting-ledger/index.tsx`.
**Dữ liệu:** "Tickets" = ticket chưa xoá mềm của client (`Ticket.fkClientID`), cột "Offence #" (`Mono`, 136), "Case File #" (`Mono`, 120), "Amount" (`NumberField` CAD, 160), `data-row="receipt-ticket" data-pot`; tổng hiện ở `description` dưới bảng: "Total: $…" (ReadOnly). Mặc định: "Date" hôm nay; "Trust Account" theo office (Logic giả); "Office" = office user. Danh sách "Payment Type": `ynRefund = false`, đang hoạt động, kể cả loại admin thêm.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Client" `[ĐỀ XUẤT]` | client (khi không có `&client`/`&ticket`) | `ComboBox` `FieldSpan 6` | `input-trust-accounting-receipt-client` | Có | `MSG_GLOBAL_E13` |
| "Payment Type" | `fkPaymentTypeID` | `Select` `FieldSpan 3` | `select-trust-accounting-receipt-payment-type` | Có | VAL-TRU-06 → `MSG_TRU_E02` |
| "Date" | `TimeStamp` | `DatePicker` `FieldSpan 3`, mặc định hôm nay | `input-trust-accounting-receipt-date` | Có | sau hôm nay (trừ cheque) → `MSG_GLOBAL_E29`; không sau ngày đối chiếu → `MSG_GLOBAL_E27` |
| "Trust Account" | `fkBankAccountID` | `Select` `FieldSpan 3` (tài khoản trust hoạt động) | `select-trust-accounting-receipt-trust-account` | Có | `MSG_GLOBAL_E13` |
| "Received From" | `PaymentReceivedFrom` | `TextField maxLength 50` `FieldSpan 3` | `input-trust-accounting-receipt-received-from` | Không | — |
| "Name on Cheque" | `NameOnCheque` | `TextField maxLength 50` `FieldSpan 3` | `input-trust-accounting-receipt-name-on-cheque` | Không | — |
| "Cheque #" | `ChequeNumber` | `TextField maxLength 50` `FieldSpan 3` | `input-trust-accounting-receipt-cheque-number` | Không | — |
| "Card Type" | `CreditCardType` | `Select` `FieldSpan 3` ("VISA", "M/C", "AMEX"); mờ khi hình thức không phải `credit_card`, `description` "Only for credit card payments." | `select-trust-accounting-receipt-card-type` | Có khi `credit_card` | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeReceivingPaymentID` | `Select` `FieldSpan 3` | `select-trust-accounting-receipt-office` | Có | `MSG_GLOBAL_E13` |
| "Tickets" | `ClientTrustTransactionTickets` | `DataTable aria-label="Tickets"`, ô "Amount" mỗi hàng | `tbl-trust-accounting-receipt-tickets`; `input-trust-accounting-receipt-amount-<ticketId>` | Có | `MSG_TRU_E01` (chưa có số > 0), `MSG_GLOBAL_E23`, `MSG_GLOBAL_E30` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`trust-accounting-receipt-btn-save`) | luôn | kiểm → ghi (Logic giả "Nhận tiền") → đóng; sửa: lưu ba ô | toast "Receipt <số> recorded" / "Receipt saved"; lỗi → tóm tắt `MSG_GLOBAL_E13` |
| "Cancel" (`trust-accounting-receipt-btn-cancel`) | luôn | đóng, bỏ `dialog`, `entry` | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /trust-accounting?dialog=trust-accounting-disbursement — `page-trust-accounting-disbursement` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-02
**Thiết kế**
- **Mục đích:** lập lệnh chi trả phí bằng tiền trust cho một hay nhiều ticket của một client (REQ-TRU-06). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** dòng nợ chọn được, số trả từng dòng điền theo số khả dụng của ticket, số dư sổ sách của tài khoản trust đang chọn.
- **Trạng thái màn:** không có dòng nợ → bảng rỗng "Nothing is owing on this client's offences."; dòng bị loại vì thiếu số dư → `Banner` `MSG_TRU_W02` (kèm danh sách: dòng, khả dụng, số xin, phần thiếu); ticket thiếu hụt (`book < 0`) → dòng bị loại và `MSG_GLOBAL_W01` ở hàng đó; tài khoản trust sẽ âm sau lệnh → `ConfirmDialog` `MSG_TRU_W03`; ROLE-STAFF không thấy nút mở, vào bằng URL thì dialog đóng.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="trust-accounting-disbursement" title="Trust Disbursement"` · `FormSection title="Billables and Disbursements Owing"` · `FormSection title="Disbursement"`.
**File:** `src/features/trust-accounting-disbursement/index.tsx` (phát hành invoice bằng `planInvoiceIssue` của lib, không file riêng).
**Dữ liệu:** `&ticket=<id>` xác định client; dòng nợ của **mọi ticket chưa xoá của client** (cột "Offence #", "Description", "Balance Owing" (số tính thử sau giảm CAP với dòng Uninvoiced; kèm "before CAP" nếu chưa tính), "Available" (khả dụng còn lại của ticket sau các dòng đã thêm), "Amount to Pay" (`NumberField`, sửa giảm được)); Case có CAP và `ynDisableCappedBilling = false`: tối đa một ticket của Case trong một lệnh (BR-TRU-07) → ticket thứ hai cùng Case hiện `description` "Only one offence of a capped case per disbursement."; mặc định "Trust Account" (Logic giả), "General Account" = `bka-0001`, "Recipient" = tên office của user, "Office" = office user. Lưu theo Logic giả "Lệnh trả phí".
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Billables and Disbursements Owing" | dòng phí/chi phí còn nợ | `DataTable aria-label="Billables and Disbursements Owing"` `selectionMode="multiple"` (thứ tự chọn = thứ tự trả); ô "Amount to Pay" trong hàng | `tbl-trust-accounting-disbursement-lines`; `data-row="owing-line" data-line-id`; `input-trust-accounting-disbursement-amount-<lineId>` | Có | `MSG_TRU_E21`, `MSG_GLOBAL_E08` |
| "Trust Account" | `fkTrustBankAccountID` | `Select` `FieldSpan 3`; `description` "Book balance: $…" cập nhật theo tài khoản (BR-TRU-05) | `select-trust-accounting-disbursement-trust-account` | Có | `MSG_TRU_W03` |
| "General Account" | `fkGenBankAccountID` | `Select` `FieldSpan 3` (general, hoạt động) | `select-trust-accounting-disbursement-general-account` | Có | `MSG_GLOBAL_E13` |
| "Payment Method" | `fkClientTrustTransferTypeID` | `Select` `FieldSpan 2`: "Cheque", "Wire", "Internet transfer" (không "Internal transfer") | `select-trust-accounting-disbursement-method` | Có | `MSG_GLOBAL_E13` |
| "Cheque #" | `ChequeNumber` | `TextField maxLength 50` `FieldSpan 2` | `input-trust-accounting-disbursement-cheque-number` | Không | — |
| "Recipient" | `RecipientName` | `TextField maxLength 100` `FieldSpan 4` | `input-trust-accounting-disbursement-recipient` | Có | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeID` | `Select` `FieldSpan 2` | `select-trust-accounting-disbursement-office` | Có | `MSG_GLOBAL_E13` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`trust-accounting-disbursement-btn-save`) | ROLE-ADMIN | kiểm CBR-16, BR-TRU-05, 07, 25 → ghi → mở `NotifyDialog` | toast "Voucher <số> issued"; `MSG_TRU_E21`, `MSG_GLOBAL_E08`, `MSG_GLOBAL_E26`, `MSG_GLOBAL_E15`, `MSG_TRU_W03` |
| "Cancel" (`trust-accounting-disbursement-btn-cancel`) | luôn | đóng, bỏ `dialog`, `ticket` | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /trust-accounting?dialog=trust-accounting-adjust — `page-trust-accounting-adjust` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-04
**Thiết kế**
- **Mục đích:** điều chỉnh phần chênh của khoản nhận đã lên phiếu nộp (REQ-TRU-04). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** khoản đang điều chỉnh, số hiệu lực theo ticket ("Current") và số sau điều chỉnh ("After").
- **Trạng thái màn:** `&entry=<id>` bắt buộc, khoản phải Effective và đã lên phiếu, không thì `MSG_TRU_E08` và đóng; không ô "Adjustment" nào > 0 → `MSG_GLOBAL_E23`; điều chỉnh giảm làm một ticket còn 0 → `MSG_TRU_E23`; giảm làm khả dụng âm → `MSG_GLOBAL_E08`.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="trust-accounting-adjust" title="Adjust Receipt"` · `FormSection title="Adjustment"`.
**File:** `src/features/trust-accounting-adjust/index.tsx`.
**Dữ liệu:** ghi bút toán `trust-adjustment` (`cts-0007`): "Increase" = `Credit`, "Decrease" = `Debit`, `fkReversedEntryID` = khoản, `fkDepositID` của khoản, office của khoản, ngày hôm nay (`MSG_GLOBAL_E27` nếu không sau ngày đối chiếu), dòng ticket chỉ cho ticket có "Adjustment" > 0; "Receipt" liệt kê khoản Effective đã lên phiếu của cùng client (khoản đang mở chọn sẵn).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Receipt" | khoản cần điều chỉnh | `Select` `FieldSpan 6` ("#<số> · client · $số tiền") | `select-trust-accounting-adjust-receipt` | Có | `MSG_TRU_E08` |
| "Direction" | chiều | `RadioGroup` `FieldSpan 6` "Increase" (mặc định), "Decrease" | `input-trust-accounting-adjust-direction` (`-increase`, `-decrease`) | Có | — |
| "Tickets" | lưới nhập | `DataTable aria-label="Tickets"`: "Ticket" (`Mono`, 136), "Current" (`MoneyCell`, 128), "Adjustment" (`NumberField`, 144), "After" (`MoneyCell`, 128) | `tbl-trust-accounting-adjust-tickets`; `input-trust-accounting-adjust-amount-<ticketId>` | Có | `MSG_GLOBAL_E23`, `MSG_TRU_E23`, `MSG_GLOBAL_E08` |
| "Reason" | `Reason` | `TextField multiline maxLength 250` `FieldSpan 6` | `input-trust-accounting-adjust-reason` | Có | VAL-TRU-04 → `MSG_GLOBAL_E13` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`trust-accounting-adjust-btn-save`) | ROLE-ADMIN | ghi bút toán điều chỉnh → đóng | toast "Adjustment recorded" |
| "Cancel" (`trust-accounting-adjust-btn-cancel`) | luôn | đóng, bỏ `dialog`, `entry` | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /trust-accounting?dialog=trust-accounting-refund — `page-trust-accounting-refund` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-05
**Thiết kế**
- **Mục đích:** hoàn trả tiền trust của một ticket (REQ-TRU-07). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** số dư khả dụng của ticket đã chọn và số dư sổ sách của tài khoản.
- **Trạng thái màn:** chưa chọn ticket → `MSG_TRU_E03`; số > khả dụng → `MSG_GLOBAL_E08`; tài khoản trust sẽ âm → `ConfirmDialog` `MSG_TRU_W03`; ticket thiếu hụt khoá (`MSG_GLOBAL_E08`).
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="trust-accounting-refund" title="Refund from Trust"` · `FormSection title="Refund"`.
**File:** `src/features/trust-accounting-refund/index.tsx`.
**Dữ liệu:** ghi: `issueNumber("trust-disbursement")`, `ClientTrustTransfer` (`Purpose "trust-refund"`, ngày hôm nay), một bút toán `trust-payout` (`Debit`, một dòng ticket), `createSnapShot` `trust-disbursement`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Ticket" | `fkTicketID` | `ComboBox` `FieldSpan 6`, mỗi mục kèm "Available $…"; ticket có khả dụng > 0 | `input-trust-accounting-refund-ticket` | Có | VAL-TRU-05 → `MSG_TRU_E03` |
| "Amount" | `TotalAmount` | `NumberField formatOptions={CAD}` `FieldSpan 3` | `input-trust-accounting-refund-amount` | Có | VAL-TRU-03 → `MSG_GLOBAL_E23`; CBR-16 → `MSG_GLOBAL_E08` |
| "Trust Account" | `fkTrustBankAccountID` | `Select` `FieldSpan 3`; `description` "Book balance: $…" | `select-trust-accounting-refund-trust-account` | Có | `MSG_TRU_W03` |
| "Payment Method" | `fkClientTrustTransferTypeID` | `Select` `FieldSpan 3` (không "Internal transfer") | `select-trust-accounting-refund-method` | Có | `MSG_GLOBAL_E13` |
| "Cheque #" | `ChequeNumber` | `TextField maxLength 50` `FieldSpan 3` | `input-trust-accounting-refund-cheque-number` | Không | — |
| "Recipient" | `RecipientName` | `TextField maxLength 100` `FieldSpan 6`, điền sẵn tên client | `input-trust-accounting-refund-recipient` | Có | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeID` | `Select` `FieldSpan 3` | `select-trust-accounting-refund-office` | Có | `MSG_GLOBAL_E13` |
**Hành động:** "Save" (`trust-accounting-refund-btn-save`, ROLE-ADMIN; toast "Refund voucher <số> issued"; `MSG_TRU_E03`, `MSG_GLOBAL_E08`, `MSG_GLOBAL_E15`) · "Cancel" (`trust-accounting-refund-btn-cancel`).
**Rỗng / lỗi / chỉ xem:** không có ticket nào có khả dụng > 0 → ô Ticket trống, `description` "No offence has available trust funds."

## /trust-accounting?dialog=trust-accounting-transfer — `page-trust-accounting-transfer` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-06
**Thiết kế**
- **Mục đích:** chuyển tiền trust giữa hai ticket, hoặc đính chính khoản nhận sai ticket (REQ-TRU-08). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** khả dụng của ticket nguồn, số dư sổ sách của tài khoản, phần còn đính chính được của khoản (nếu chọn).
- **Trạng thái màn:** thiếu ticket nguồn hoặc đích → `MSG_TRU_E18`; trùng ticket → `MSG_TRU_E16`; số > khả dụng nguồn → `MSG_GLOBAL_E08`; khoản đính chính không Effective hoặc không có dòng ở ticket nguồn → `MSG_TRU_E08`; vượt phần còn đính chính được → `MSG_TRU_E22`.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="trust-accounting-transfer" title="Transfer Between Tickets"` · `FormSection title="Transfer"`.
**File:** `src/features/trust-accounting-transfer/index.tsx`.
**Dữ liệu:** ghi: `ClientTrustTransfer` (`Purpose "trust-transfer"`, hình thức `trust-internal`, `Reason`, `fkCorrectsEntryID` nếu có), hai bút toán: `trust-payout` (`Debit`, ticket nguồn) và `trust-transfer-in` (`Credit`, ticket đích), cùng `fkClientTrustTransferID`, cùng tài khoản trust, ngày hôm nay; không dấu clear; không chứng từ riêng ngoài voucher (`issueNumber("trust-disbursement")`, `createSnapShot`).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Source Ticket" | ticket nguồn | `ComboBox` `FieldSpan 6`, mục kèm "Available $…" | `input-trust-accounting-transfer-source` | Có | VAL-TRU-05 → `MSG_TRU_E18` |
| "Receiving Ticket" | ticket đích | `ComboBox` `FieldSpan 6` (ticket chưa xoá, cùng hoặc khác client) | `input-trust-accounting-transfer-receiving` | Có | `MSG_TRU_E18`, `MSG_TRU_E16` |
| "Amount" | `TotalAmount` | `NumberField formatOptions={CAD}` `FieldSpan 3` | `input-trust-accounting-transfer-amount` | Có | `MSG_GLOBAL_E23`, `MSG_GLOBAL_E08` |
| "Reason" | `Reason` | `TextField maxLength 250` `FieldSpan 3` | `input-trust-accounting-transfer-reason` | Có | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeID` | `Select` `FieldSpan 3` | `select-trust-accounting-transfer-office` | Có | `MSG_GLOBAL_E13` |
| "Trust Account" | `fkTrustBankAccountID` | `Select` `FieldSpan 3`; `description` "Book balance: $…" | `select-trust-accounting-transfer-trust-account` | Có | `MSG_TRU_W03` |
| "Receipt to Correct" | `fkCorrectsEntryID` | `Select` `FieldSpan 6`, mặc định "None"; khoản Effective có dòng ở ticket nguồn | `select-trust-accounting-transfer-correct-receipt` | Không | `MSG_TRU_E08`, `MSG_TRU_E22` |
**Hành động:** "Save" (`trust-accounting-transfer-btn-save`, ROLE-ADMIN; toast "Transfer recorded") · "Cancel" (`trust-accounting-transfer-btn-cancel`).
**Rỗng / lỗi / chỉ xem:** — ("Internal transfer" tự gán, không có ô nhập).

## /trust-accounting?dialog=trust-accounting-opening — `page-trust-accounting-opening` (dialog trên `/trust-accounting`) · nguồn SCR-TRU-07
**Thiết kế**
- **Mục đích:** ghi số dư trust đầu kỳ theo ticket lúc go-live (REQ-TRU-27). `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** ngày cắt của tài khoản đã chọn (chỉ đọc).
- **Trạng thái màn:** tài khoản chưa có ngày cắt → `MSG_GLOBAL_E13` (REQ-TRU-27/ERR-1) kèm link ghost "Set the cut-off date" → `/bank-reconciliation/cut-off`; đã có `trust-opening` Effective cho (tài khoản, ticket) → `MSG_TRU_E24`.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="trust-accounting-opening" title="Opening Balance"` · `FormSection title="Opening balance"`.
**File:** `src/features/trust-accounting-opening/index.tsx`.
**Dữ liệu:** "Cut-off Date" = `BankAccount.DateTimeStamp` của tài khoản chọn (mock: bka-0003, 0004 = ngày 1 của M-4; bka-0007 trống). Ghi: bút toán `trust-opening` (`cts-0008`, `Credit`, `TimeStamp` = ngày cắt, `ynCleared true`, một dòng ticket, không số receipt, không phiếu nộp, `Reason`).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Trust Account" | `fkBankAccountID` | `Select` `FieldSpan 3` | `select-trust-accounting-opening-trust-account` | Có | `MSG_GLOBAL_E13` |
| "Cut-off Date" | `BankAccount.DateTimeStamp` | `ReadOnlyField` `FieldSpan 3` | — | — | trống → `MSG_GLOBAL_E13` |
| "Ticket" | `fkTicketID` | `ComboBox` `FieldSpan 6` | `input-trust-accounting-opening-ticket` | Có | `MSG_TRU_E24` |
| "Amount" | `Amount` | `NumberField formatOptions={CAD}` `FieldSpan 3` | `input-trust-accounting-opening-amount` | Có | `MSG_GLOBAL_E23` |
| "Reason" | `Reason` | `TextField maxLength 250` `FieldSpan 3` | `input-trust-accounting-opening-reason` | Có | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeReceivingPaymentID` | `Select` `FieldSpan 3` | `select-trust-accounting-opening-office` | Có | `MSG_GLOBAL_E13` |
**Hành động:** "Save" (`trust-accounting-opening-btn-save`, ROLE-ADMIN; toast "Opening balance recorded") · "Cancel" (`trust-accounting-opening-btn-cancel`).
**Rỗng / lỗi / chỉ xem:** —

## /trust-accounting/deposits — `page-trust-accounting-deposits` (trang) · nguồn SCR-TRU-10
**Thiết kế**
- **Mục đích:** tra các phiếu nộp trust đã phát hành, biết phiếu nào đã đối chiếu, mở lại PDF.
- **Phải thấy ngay:** `DepositNumber`, `Date`, `DepositKind`, tài khoản, office, tổng từng loại, `ReconciledDate`.
- **Trạng thái màn:** rỗng → "No trust deposits issued yet." + nút secondary "Trust Deposit"; lọc không khớp → `No deposit matches "<từ khoá>".`; PDF không mở được → `MSG_GLOBAL_E14`; ROLE-STAFF → `NoAccess`; phiếu đã phát hành không sửa, không void (CBR-08).
- **Nút:** chính ["Trust Deposit"] · ⋯ hàng ["Open Slip PDF", "History"] · nguy hiểm —.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs "Trust Accounting" › "Trust Deposits", title "Trust Deposits", primary) · `DataTable fillHeight` (`toolbarStart` = ô lọc "Date Range" duy nhất nên không cần `FilterBar`; `search`, không tab: phiếu không có trạng thái riêng, đã đối chiếu hay chưa là cột).
**File:** `app/trust-accounting/deposits/page.tsx` · `src/pages/trust-accounting-deposits/index.tsx` · mount `TrustAccountingDepositDialog`.
**Dữ liệu:** `useDepositTrusts()`; sắp mặc định `Date` giảm dần; "Breakdown" ghép `CashAmount`, `ChequeAmount`, `VisaAmount`, `McAmount`, `AmexAmount`, `DebitAmount`, `OtherAmount`, chỉ loại > 0, nhãn "Cash", "Cheque", "Visa", "M/C", "Amex", "Debit", "E-transfer", ngăn " · ", `align right`; "Reconciled" = `ReconciledDate` (trống khi chưa).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable search` (`searchPlaceholder="Deposit # or account"`); khớp `DepositNumber`, `AccountName` | `input-trust-accounting-deposits-search` | Không | — |
| "Date Range" | lọc `DepositTrust.Date` | `DateRangePicker` trong `toolbarStart` | `input-trust-accounting-deposits-date-range` | Không | — |
| "Deposit #" | `DepositNumber` | cột 1, `Link` + `Mono` mở PDF giả, `width 112` | `trust-accounting-deposits-link-deposit` | — | `MSG_GLOBAL_E14` |
| "Date" | `Date` | `DateCell`, `width 136` | `th-trust-accounting-deposits-date` | — | — |
| "Type" | `DepositKind` | `Badge neutral` "Cash/Cheque", "Card/Debit", "E-transfer", `width 128` | `th-trust-accounting-deposits-type` | — | — |
| "Account" | `AccountName` | chuỗi (co giãn) | `th-trust-accounting-deposits-account` | — | — |
| "Office" | `OfficeName` | chuỗi (co giãn) | `th-trust-accounting-deposits-office` | — | — |
| "Breakdown" | `CashAmount … OtherAmount` | chuỗi gộp, `align right`, `width 280` | `th-trust-accounting-deposits-breakdown` | — | — |
| "Reconciled" | `ReconciledDate` | `DateCell`, `width 136`, trống khi chưa | `th-trust-accounting-deposits-reconciled` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Trust Deposit" (`trust-accounting-deposits-btn-trust-deposit`, primary) | ROLE-ADMIN | `?dialog=trust-accounting-deposit` | — |
| ⋯ hàng "Open Slip PDF" (`trust-accounting-deposits-btn-open-slip`) và bấm cả hàng | luôn | `openSnapshot(fkSnapshotID)` | `MSG_GLOBAL_E14` |
| ⋯ hàng "History" (`trust-accounting-deposits-btn-history`) | ROLE-ADMIN | hộp lịch sử (`EntityName` "DepositTrust") | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /trust-accounting/deposits?dialog=trust-accounting-deposit — `page-trust-accounting-deposit` (dialog trên `/trust-accounting/deposits`) · nguồn SCR-TRU-03
**Thiết kế**
- **Mục đích:** lập phiếu nộp trust cash/cheque hoặc card/debit từ các khoản nhận chưa lên phiếu (REQ-TRU-05). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** khoản chờ nộp cùng tài khoản và office, tổng theo loại, số tờ (cash/cheque).
- **Trạng thái màn:** không có khoản chờ → "No trust receipts are waiting for this account and office."; chưa tích khoản → `MSG_GLOBAL_E20`; ngày sau hôm nay → `MSG_GLOBAL_E29`, không sau ngày đối chiếu → `MSG_TRU_E04`; số tờ không khớp → `MSG_GLOBAL_E19`; cheque ghi ngày tương lai khi tích → `ConfirmDialog` `MSG_GLOBAL_C01`; khoản vừa bị lấy ở nơi khác → `MSG_GLOBAL_E05`; dãy số chưa có StartNumber → `MSG_GLOBAL_E15`; ROLE-STAFF không vào.
- **Nút:** chính ["Create Deposit"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="trust-accounting-deposit" title="Trust Deposit"` · `FormSection title="Deposit"` (Deposit Type, Account, Office, Date) · `FormSection title="Available Cheques and Cash"` · `FormSection title="Cash Breakdown"` (chỉ cash/cheque) · dải tổng cuối thân dialog (loại > 0; card/debit thêm "Total Bank Fee (Trust Account)" theo BR-TRU-15, không lưu).
**File:** `src/features/trust-accounting-deposit/index.tsx` · mount trong `src/pages/trust-accounting-deposits/index.tsx`.
**Dữ liệu:** khoản chờ = bút toán `trust-receipt` Effective (`receiptState`) chưa `fkDepositID`, cùng `fkBankAccountID` và `fkOfficeReceivingPaymentID` với phiếu, hình thức thuộc loại phiếu (cash, cheque, loại admin thêm → cash/cheque; credit_card, debit → card/debit; e_transfer tự lập nên không hiện). Cột: "Date" (136), "Client" (flex), "Payment Type" (flex), "Cheque #" (120), "Amount" (128). Lưu: `issueNumber("deposit-slip")`, `createDepositTrust` (`DepositKind` `trust-cash-cheque` hoặc `trust-card-debit`, tổng từng loại: cash → `CashAmount`; cheque và loại admin thêm → `ChequeAmount`; credit_card theo `CreditCardType` → `VisaAmount`/`McAmount`/`AmexAmount`; debit → `DebitAmount`; `DateRecorded` hôm nay, `fkUserID`), `createDepositTrustLine` mỗi khoản, `updateClientTrustTransaction` đặt `fkDepositID`, `createSnapShot` `deposit-slip`. Số tờ: `5·Num5 + 10·Num10 + 20·Num20 + 50·Num50 + 100·Num100 + CoinAmt` phải bằng `CashAmount` (VAL-TRU-07).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Deposit Type" | `DepositKind` | `Select` `FieldSpan 3`: "Cash/Cheque" (`trust-cash-cheque`, mặc định), "Card/Debit" (`trust-card-debit`) | `select-trust-accounting-deposit-type` | Có | `MSG_GLOBAL_E13` |
| "Account" | `fkBankAccountID` | `Select` `FieldSpan 3` (trust, hoạt động) | `select-trust-accounting-deposit-account` | Có | `MSG_GLOBAL_E13` |
| "Office" | `fkOfficeID` | `Select` `FieldSpan 3` | `select-trust-accounting-deposit-office` | Có | `MSG_GLOBAL_E13` |
| "Date" | `DepositTrust.Date` | `DatePicker` `FieldSpan 3`, mặc định hôm nay | `input-trust-accounting-deposit-date` | Có | VAL-TRU-07 → `MSG_GLOBAL_E29`, `MSG_TRU_E04` |
| "Available Cheques and Cash" | khoản chờ nộp (tích chọn) | `DataTable aria-label="Available Cheques and Cash"` `selectionMode="multiple"` | `tbl-trust-accounting-deposit-available`; `data-row="trust-receipt" data-receipt-number` | Có | `MSG_GLOBAL_E20`, `MSG_GLOBAL_C01` (cheque ngày tương lai, kèm `NameOnCheque` và số tiền) |
| "Cash Breakdown" | `Num5 … Num100` | chỉ cash/cheque: năm `NumberField` "$5", "$10", "$20", "$50", "$100" (nhãn `[ĐỀ XUẤT]`), `FieldSpan 2` mỗi ô | `input-trust-accounting-deposit-num-5`, `-num-10`, `-num-20`, `-num-50`, `-num-100` | Có với phiếu cash/cheque có tiền mặt | `MSG_GLOBAL_E19` |
| "Coin Amount" | `CoinAmt` | `NumberField formatOptions={CAD}` `FieldSpan 2`, chỉ cash/cheque | `input-trust-accounting-deposit-coin-amount` | Có với cash/cheque có tiền mặt | `MSG_GLOBAL_E19` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Create Deposit" (`trust-accounting-deposit-btn-save`, primary) | ROLE-ADMIN | kiểm → ghi → mở PDF giả → đóng | toast "Deposit <số> issued"; lỗi → tóm tắt `MSG_GLOBAL_E13` |
| "Cancel" (`trust-accounting-deposit-btn-cancel`) | luôn | đóng, bỏ `dialog`; không ghi gì | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## Trang đầu
**Khối "Trust shortfalls"** — id trong `TODAY`: `trust-shortfalls`; `source`: "REQ-TRU-12, BR-TRU-04, MSG_GLOBAL_W01"; `roles: ["ROLE-ADMIN"]`; widget `src/widgets/trust-accounting-today` (`TodayCard data-testid="card-trust-shortfalls"`).
- Tiêu đề "Trust shortfalls"; số đếm = số ticket chưa xoá mềm có `book < 0` (`trustBalances`); `tone="danger"` khi > 0, `"default"` khi 0.
- Dòng: một đoạn chữ phụ `text-caption text-fg-muted` ở đầu = `msg("MSG_GLOBAL_W01")`, rồi tối đa 4 `TodayLine` (ticket có `book` thấp nhất): chữ chính = `<Mono>POT</Mono> · tên client`, `aside` = `formatMoney(book)`. Count 0 → một `TodayLine` "No ticket is in shortfall."
- Link: `href="/trust-accounting?tab=balances&shortfalls=1"`, `linkLabel="Open balances"` (testid `card-trust-shortfalls-link`).
- Đăng ký ở `src/pages/home/today.ts` (module chỉ thêm một phần tử; không sửa phần tử của module khác). Với mock: số đếm 1 (tkt-0049, −$150.00).

## Tìm toàn cục
Không có.

## Đợt 1
`/trust-accounting` và `/trust-accounting?dialog=trust-accounting-receipt`: dựng trước, chờ người dùng duyệt ảnh. Hai trang này dùng `@/shared/lib/trust-balance`, `@/shared/lib/reconcile` (`lastReconciledDate`) và widget `trust-accounting-core`.

## Đề xuất cho spec
- `[ĐỀ XUẤT]` Nhãn "Ledger" cho dải ba tab của SCR-TRU-09, "Report type" cho hai tab của SCR-TRU-08 (spec không đặt nhãn).
- `[ĐỀ XUẤT]` "Case đang làm" của ROLE-STAFF: suy từ `?case=`, `?ticket=`, `?client=`; spec chưa nói bằng gì ở một route không có ngữ cảnh case.
- `[ĐỀ XUẤT]` Ô "Client" đầu dialog nhận tiền khi mở không kèm client hoặc ticket; ô lọc "Date Range", "Status", "Shortfalls only" đặt theo DESIGN §5 (`FilterBar` cho Receipts và Disbursements, `toolbarStart` cho Balances); spec SCR-TRU-09 chỉ liệt kê, không nói vị trí.
- `[ĐỀ XUẤT]` ⋯ của hàng Balances (Trust Payment, Trust Disbursement, Open Ticket); banner "Show shortfalls"; `?tab=balances&shortfalls=1` làm đích của khối Today.
- `[ĐỀ XUẤT]` Hộp "Clients to Notify" gọn: bỏ chọn kênh và đích gửi (REQ-TRU-06 bước 9) trong prototype; chỉ "Mark as Sent".
- `[ĐỀ XUẤT]` Nhãn "$5"…"$100" của các ô số tờ (SCR chỉ nói "Cash Breakdown").
- `[ĐỀ XUẤT]` Mặc định "Trust Account" theo office của user (bka-0003, 0005, 0006; thẻ bka-0004) vì BR-FIRM-17 chưa có dữ liệu cấu hình mặc định trong mock.
