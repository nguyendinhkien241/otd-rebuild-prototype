# Module payments — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label(exact)`). Dòng SCR không có nhãn trong ngoặc kép (tab "Lọc theo trạng thái", ô lọc ngày) thì dùng nhãn ghi trong bảng dưới và gắn `[ĐỀ XUẤT]`.
- testid theo `CLAUDE.md`: gốc trang `page-<slug>`; dialog `dlg-<slug>` + thân `page-<slug>` do `FormDialog` tự đặt. Select = `select-<slug>-<trường>`, ô còn lại (ComboBox, DatePicker, NumberField, TextField, Checkbox, RadioGroup) = `input-<slug>-<trường>`. Hàng bảng `data-row="<loại>" data-<khoá>`. Nút đầu trang `<slug>-btn-<hành động>`; `moreTestId="<slug>-btn-more"`.
- **Mẫu danh sách** (`/payments`, `/payments/deposits`): `<PageBody fill>` · `PageHeader` · `DataTable fillHeight` 25 dòng/trang, `StatusTabs` ở `toolbarStart`, ô tìm ở `search`; bấm cả hàng = `onRowAction` (mỗi trang định nghĩa hành vi ở khối của nó); menu ⋯ của hàng = `rowActions`.
- **Bộ lọc** theo DESIGN §5: một ô lọc ngang hàng tab hoặc ô tìm (`/payments`: "Type") đặt ở `toolbarStart` sau `StatusTabs`; từ hai ô trở lên (`/payments/deposits`, `/payments/returned`) trong `FilterBar` ngay trên bảng (dưới `PageHeader` và `Banner`).
- **Mục ⋯ của hàng** (`RowAction`): vai không có quyền (rbac `X`) → `isHidden`; vai có quyền nhưng bản ghi sai trạng thái → `isDisabled` + `disabledReason`.
- **Mẫu báo cáo** (`/payments/reports`): `PageHeader` (primary "View", secondary "PDF") + `form` lưới 6 cột (`FormSection`) + bảng "Result"; "PDF" chỉ `toast.info("<Report> PDF opened")`.
- **Mở PDF, hộp lý do, lịch sử, audit, không quyền** dùng đúng bản của Đợt 0 (`plan/_shared.md` §4–5), module không tự dựng:
  - `openSnapshot(snapshotId)` của `@/entities/snap-shot` (toast "Opened <ReportName>", không thấy → `MSG_GLOBAL_E14`);
  - `ReasonDialog` của `@/shared/ui` mở bằng state, ô `input-<slug>-reason`, nút xác nhận `<slug>-btn-confirm`, `tone="danger"` khi phá dữ liệu, `onConfirm` trả `false` để giữ hộp mở khi bị chặn (vd `MSG_PAY_E04`). Dùng cho Void khoản thu, Void dòng "Other Payment";
  - `HistoryDialog` với `rows = historyRows(useAuditEntries(), { entity, recordIds, userName })` (REQ-PAY-11, chỉ ROLE-ADMIN);
  - `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` sau mỗi ghi nghiệp vụ ("Payment", "Deposit", "PaymentCheques": "Created", "Updated", "Voided");
  - trang chỉ ROLE-ADMIN mà ROLE-STAFF vào bằng URL: `PageBody data-testid="page-<slug>"` + `PageHeader` chỉ tiêu đề + `<NoAccess backHref="/payments" backLabel="Back to Payments" />`.
- **Dialog mở bằng URL** dùng `useDialogParam(slug, { clear })`: `payments-payment` `clear: ["ticket", "payment", "returnTo"]`, `payments-refund` `clear: ["ticket", "returnTo"]`, `payments-deposit` `clear: ["kind"]`. Đóng bỏ `dialog` và các tham số đó; mở kèm tham số bằng `openWith`.
- **Quay về nơi đã mở dialog** (`returnTo`): dialog `payments-payment` và `payments-refund` nhận tham số tuỳ chọn `&returnTo=<đường dẫn nội bộ đã mã hoá>` (chỉ chấp nhận đường dẫn bắt đầu bằng `/`). Save thành công và Cancel: nếu có `returnTo` thì `router.push(returnTo)` (bỏ dialog cùng lúc), không có thì ở lại `/payments`. Liên kết do payments sở hữu hoặc biết (billing "Record Payment") ghi `returnTo=/billing/<ticketId>`; màn Case và các module khác thêm `returnTo=/cases/<caseId>` vào liên kết `Payment`, `Refund` (ghi trong báo cáo cho controller).
- **Chọn ticket trong dialog**: khi mở dialog **không** có `&ticket=<id>` (từ nút "Record Payment"/"Refund" của `/payments`) thì dialog có thêm ô đầu tiên `ComboBox` nhãn "Offence #" (`[ĐỀ XUẤT]`; SCR-PAY-01/02 chỉ nói "từ ticket đang mở"): ticket chưa xoá mềm của client chưa xoá, nhãn "POT · tên client". Chưa chọn ticket thì phần dưới của form hiện `description` "Select an offence first." và Save báo `MSG_GLOBAL_E13`.
- **MSG có chỗ chèn:** đọc `src/shared/lib/messages.ts` trước khi dựng. Mã có `{tên}` trong `MESSAGES` (nhóm `MSG_BNK_*`) gọi `msg(code, { tên: giá trị })` với đúng khoá trong file; mã có trong `MESSAGE_PARTS` (`null` = chỗ chèn: `MSG_GLOBAL_E08`, `E09`, `E10`, `E27`, `MSG_PAY_E04`, `E05`, `E06`, `E15`, `E16`, `C02`, `MSG_TRU_W01`, `W02`…) hiện từng đoạn chữ xen với giá trị hoặc danh sách (JSX); không viết lại câu.
- Tiền, ngày theo `formatMoney`/`formatDate`; số âm của refund và NSF hiện `-$508.50`. Toast thành công bằng chữ Anh ngắn; thông báo nghiệp vụ qua `msg("MSG_…")`.
- Mọi tên loại hình thức lấy từ `PaymentType.Description` của mock (có thể chứa dấu gạch dài do dữ liệu mock; không sửa ở trang).

### Phân tầng (FSD)
- Trang: `src/pages/payments-list`, `payments-reports`, `payments-returned`, `payments-deposits`.
- Dialog form (feature, tự dùng `useDialogParam`, nhận callback từ trang): `src/features/payments-payment`, `payments-refund`, `payments-deposit`.
- Widget dùng chung giữa trang của module: `src/widgets/payments-core` chỉ còn `usePaymentRows` và `paymentStatus(payment)` (suy từ `Payment`, không có trong lib). **Chỉ pages import `payments-core`**; feature không import widget hay feature khác: feature gọi hook `@/entities/*` và hàm thuần của `@/shared/lib` (`ticket-money`, `trust-balance`, `reconcile`; Đợt 0, đã có, chữ ký ở `plan/_shared.md`). Không tạo file lib.
- Phát hành invoice khi khoản thu chọn dòng Uninvoiced (REQ-BIL-07) dùng `planInvoiceIssue` của `@/shared/lib/ticket-money` rồi `create*`/`update*` (đoạn 6 dòng ở `plan/_shared.md` §1); **không có** `issue-invoice.ts` riêng. Quy tắc P19: dialog nào của payments cần thao tác của feature module khác thì phải là widget; hiện không có (ghi khoản nhận trust và NSF trust chỉ là `create*`/`update*` entity, liên kết sang module khác bằng URL), nên không có widget "dialog liên module".
- Trang re-export từ `app/payments/**/page.tsx`; `/payments/reports`, `/payments/returned`, `/payments/deposits` là thư mục tĩnh.

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `usePayments`, `createPayment`, `updatePayment` (payment) | mọi bản ghi tiền | `RecordType`: general-receipt, refund, bad-debt, nsf-reversal, trust-fee |
| `usePaymentBillables`, `usePaymentCosts`, `usePaymentTickets` + `create…` | phân bổ | số âm khi đảo |
| `useDeposits`, `useDepositLines`, `usePaymentCheques` + `create…` | phiếu nộp general | `DepositKind`: cash-cheque, card-debit, e-transfer |
| `usePaymentTypes`, `useBankAccounts`, `useBankTypes`, `useOffices`, `useUsers` | danh sách chọn | loại hình thức không refund: `ynRefund = false`; tài khoản general: `BankType.SystemCode = "general"`, `ynIsActive` |
| `useTicketBillables`, `useCosts`, `useInvoices` (ghi: `update…`, `createInvoice`), `useTaxRates` | số còn nợ, phân bổ, phát hành | đọc theo `ticket-money.ts` |
| `useTickets`, `useCases`, `useClients` | nối payment → ticket → case → client | `Ticket.fkTicketFileNumberID` là id Case |
| `useClientTrustTransactions`, `useClientTrustTransactionTickets`, `createClientTrustTransaction…`, `useClientTrustTransfers`, `useDepositTrusts`, `useDepositTrustLines`, `useClientTrustTransactionStatuses` | khoản nhận trust khi trả thừa (REQ-TRU-16), dòng trust của "Returned", cheque từ trust của phiếu nộp | ghi theo "Logic giả" |
| `useSnapShots`, `createSnapShot` (snap-shot) | PDF giả của receipt, refund, receipt BOUNCED, phiếu nộp | |
| `useAuditEntries` | hộp lịch sử | chỉ đọc |
| `useProgramSettings` | `VisaPercent`, `MCPercent`, `AmexPercent` (phí ngân hàng ước tính) | chỉ đọc |
| `useBillingCompanies`, `useCostTypes`, `usePaymentCosts` | cột báo cáo "Sub Fees" và "Receipts for Case Costs" | chỉ đọc |
| `issueNumber("receipt" \| "deposit-slip")` (number-sequence) | số receipt, số phiếu | `undefined` → `msg("MSG_GLOBAL_E15")` |
| `useSession()` | vai, user, office mặc định | |

### Nav
- `NAV` đã có "Payments" (`/payments`, ROLE-STAFF và ROLE-ADMIN) và "Deposits" (`/payments/deposits`, chỉ ROLE-ADMIN) trong nhóm Finance; module không thêm mục. `/payments/returned`, `/payments/reports` mở từ menu ⋯ của `/payments` (ROLE-ADMIN).

### Quyền theo vai
- ROLE-STAFF: xem `/payments`, mở receipt ("Open Receipt"), nút "Record Payment" và dialog `payments-payment` ở chế độ nhập mới; **không thấy** "Refund", menu ⋯ đầu trang, "Edit", "Void", "History".
- ROLE-ADMIN thêm: sửa và void khoản thu, `payments-refund`, `/payments/returned`, `/payments/deposits` và dialog, `/payments/reports`, "History".
- Trang chỉ ROLE-ADMIN dùng `NoAccess` khi ROLE-STAFF vào bằng URL. Mục menu không có quyền thì ẩn hẳn.

### Logic giả (chỉ demo)
- **Số tiền chỉ qua lib** (`plan/_shared.md`; người gọi lọc theo `fkTicketID` trước khi gọi hàm một-ticket):
  - "Ticket Owing" của `/payments`: `owingByTicket(fees, costs)` (một lần cho cả bảng, tra theo `fkTicketID`); trong dialog, `ticketOwing(fees, costs)` của một ticket (BR-BIL-17, REQ-BIL-09, REQ-PAY-13);
  - số còn nợ từng dòng: `feeOwing(line)`, `costOwing(cost)`; chữ "before CAP" khi `isBeforeCap(line)`;
  - số **tính thử** khi đã chọn dòng Uninvoiced: `capDiscount(dòng Uninvoiced đã chọn, kase, caseIssuedTotal(ticketIds của Case, fees, invoices), taxRates)` → `Total` mỗi dòng (REQ-BIL-07, REQ-PAY-01 bước 2); kiểm số trả theo `Total` này, không theo số trước giảm;
  - "Paid", "Maximum" của refund: `costPaid(cost)` và `line.TotalPaid` (hàm lib), không viết công thức riêng; phí ngân hàng ước tính của phiếu thẻ là phép tính màn (mục "Phiếu nộp" dưới), không có trong lib.
- **Trạng thái receipt** `paymentStatus(p)` (chỉ khi `RecordType = general-receipt`): `ynVoid` → "Voided"; `ynNSF` → "Returned"; `fkDepositID` → "Deposited"; còn lại "Undeposited". Loại khác để trống.
- **Lưu khoản thu receipt** (`Process Payment`), thứ tự:
  1. kiểm: ngày không sau hôm nay (VAL-PAY-02 → `MSG_GLOBAL_E29`); số tiền > 0 (VAL-PAY-01 → `MSG_GLOBAL_E23`); thiếu trường bắt buộc → `MSG_GLOBAL_E13`; hình thức `credit_card` thiếu "Card Type" → `MSG_GLOBAL_E13`;
  2. phân bổ (BR-PAY-04): chưa chọn dòng (và không chọn "Receive the whole amount as a Trust Receipt") → `MSG_GLOBAL_E25`; số trả một dòng vượt số nợ (số tính thử) → `MSG_PAY_E16` (ghép đoạn chữ của `MESSAGE_PARTS` với số còn nợ của dòng); tổng phân bổ ≠ số nhận khi không trả thừa → `MSG_GLOBAL_E30`;
  3. trả thừa (số nhận > tổng nợ các dòng chọn, CBR-19): hiện `Banner` `msg("MSG_GLOBAL_E09")` và `RadioGroup` hai lựa chọn; cheque chỉ được lựa chọn thứ hai (EC-PAY-06);
  4. lựa chọn "Receive the amount owing; put the remainder in Trust": ghi Payment bằng đúng tổng nợ và một khoản nhận trust cho phần dư (xem dưới); lựa chọn "Receive the whole amount as a Trust Receipt": **không** ghi Payment, không số receipt, không invoice, chỉ ghi khoản nhận trust (BR-PAY-04, D-PAY-66);
  5. dòng Uninvoiced đã chọn: phát hành invoice trước bằng `planInvoiceIssue({ ticket, fees, costs, capCase, issuedTotal, taxRates, nextInvoiceNumber: () => issueNumber("invoice"), userId, now })` rồi `createSnapShot`/`createInvoice`/`updateTicketBillable`/`updateCost` như `plan/_shared.md` §1; lỗi lib (`MSG_GLOBAL_E25`, `E05`, `MSG_BIL_E07`, `MSG_GLOBAL_E15`) → `toast.error(msg(...))` và không ghi gì (hoặc `MSG_GLOBAL_E13`/`E14` cho PDF lỗi); sau đó phân bổ lên số còn nợ sau giảm `plan.feeUpdates[].Total`; dòng phải thu 0 không tạo phân bổ;
  6. ghi `Payment` (`RecordType general-receipt`, `ReceiptNumber = issueNumber("receipt")`, `Date`, `DateTimeStamp` bây giờ, `fkUserID`, `ynVoid false`, `ynNSF false`, `OldBalance` = nợ ticket trước, `Balance` = nợ sau, `TNR` = Σ nợ dòng trước, `TNS` = Σ nợ dòng sau — BR-PAY-05), `PaymentBillable`/`PaymentCost` mỗi dòng (`PreviousBalance`, `PaymentOrder` theo thứ tự chọn, `AmountPaid`, `NewBalance`), cộng `TotalPaid` dòng phí, trừ `Balance` chi phí (REQ-BIL-10);
  7. hình thức `e_transfer`: lập luôn `Deposit` (`DepositKind "e-transfer"`, `OtherAmount` = số tiền, số `issueNumber("deposit-slip")`, ngày = ngày khoản thu) kèm `DepositLine`, đặt `Payment.fkDepositID` (BR-PAY-17);
  8. `createSnapShot` loại `receipt-general` đặt `fkSnapshotID`; `toast.success(\`Receipt ${receiptNumber} recorded\`)` rồi `openSnapshot`; `logAudit` ("Payment", "Created"); sau đó quay về theo `returnTo` (xem Luật).
- **Khoản nhận trust khi trả thừa** (REQ-TRU-16, MSG_PAY_E15 khi không ghi được): `createClientTrustTransaction` (trạng thái `cts-0001` trust-receipt; `Credit` = phần dư; `fkClientID` của ticket; `TimeStamp` = `ChequeDate` nếu có, ngược lại `Date`; `fkBankAccountID` = tài khoản trust của office nhận (office `off-0001` → `bka-0003`, `off-0002` → `bka-0005`, `off-0003` → `bka-0006`; hình thức thẻ/debit → `bka-0004`); `ReceiptNumber = issueNumber("receipt")`; `ChequeNumber` nếu có) + `createClientTrustTransactionTickets` một dòng cho ticket.
- **Ngày khoá** (VAL-PAY-02, BR-PAY-16, CBR-09): ngày của khoản thu và phiếu nộp so với `lastReconciledDate(account, closed[])` của `@/shared/lib/reconcile`, gom `getBankAccount(id)` và `useBankAccountReconcileds()` trong feature; tài khoản general không có ngày cắt nên hàm trả `undefined` (không chặn); nếu trả giá trị và `date <= last` → `MSG_GLOBAL_E27` (ghép với `last`).
- **Sửa khoản thu** (`&payment=<id>`, BR-PAY-06): chỉ ROLE-ADMIN; chỉ Undeposited, chưa void; khoản nguồn trust → `MSG_PAY_E13`; void/NSF/không phải receipt → `MSG_PAY_E17`; đã lên phiếu nộp → `MSG_GLOBAL_E06`; "Amount of Payment", "Payment Type", "Account" chỉ đọc (`description` "Void and re-enter the payment to change this."); lý do bắt buộc ("Reason for change"); sửa phân bổ = thêm dòng `PaymentBillable` âm cho phân bổ cũ rồi dòng mới, cập nhật `TotalPaid`.
- **Void khoản thu** (BR-PAY-07): chỉ `general-receipt` chưa void, chưa NSF, ROLE-ADMIN, lý do bắt buộc; kiểm trần đảo (BR-PAY-08): nếu phân bổ đã bị refund trên dòng đó → `MSG_PAY_E04` kèm danh sách dòng; ngược lại `ynVoid true`, `VoidReason`, `VoidDate`, `fkVoidUserID`; thêm `PaymentBillable`/`PaymentCost` âm, trừ `TotalPaid`/cộng lại `Balance`; khoản nguồn trust → `MSG_PAY_E13`; không phải receipt hoặc đã void/NSF → `MSG_PAY_E17`.
- **Refund** (BR-PAY-09, 12): xem khối `payments-refund`; Bad Debt `Amount 0`, đưa nợ về 0 (`WriteOffAmount` cộng phần nợ, `NewBalance 0`).
- **NSF** (BR-PAY-10, 11): xem khối `/payments/returned`.
- **Phiếu nộp** (BR-PAY-13…16, 20): xem khối `payments-deposit`. Phí ngân hàng ước tính = Σ (tổng thẻ từng hãng trên phiếu × `VisaPercent`/`MCPercent`/`AmexPercent` / 100), làm tròn cent nửa về chẵn; không lưu.

## Luồng

| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Payments" (ROLE-STAFF, ROLE-ADMIN) | mở | `/payments` | — | Tiếp nhận, bước 5; Lập hoá đơn, bước 4 |
| Menu "Deposits" (ROLE-ADMIN) | mở | `/payments/deposits` | — | Tiếp nhận, bước 7 |
| Màn Case, hàng ticket, nút "Payment" (cases) | bấm | `/payments?dialog=payments-payment&ticket=<id>&returnTo=/cases/<caseId>` (cases thêm `returnTo`) | Save: toast, mở receipt giả, **quay về** `returnTo` (màn Case); Cancel: quay về `returnTo`; không có `returnTo`: ở lại `/payments` | Tiếp nhận, bước 5 |
| Màn Case, hàng ticket, nút "Refund" (cases, ROLE-ADMIN) | bấm | `/payments?dialog=payments-refund&ticket=<id>&returnTo=/cases/<caseId>` | như trên | Lập hoá đơn, bước 6 |
| `/billing/[id]` ⋯ "Record Payment" | bấm | `/payments?dialog=payments-payment&ticket=<id>&returnTo=/billing/<id>` | Save và Cancel quay về `/billing/<id>` | Lập hoá đơn, bước 4 |
| `/payments` | "Record Payment" (primary) | `?dialog=payments-payment` (chọn ticket trong dialog) | Save: toast "Receipt <số> recorded", mở receipt giả, đóng, ở lại `/payments`, hàng mới ở đầu bảng; Cancel: bỏ tham số | bước 5 |
| `/payments` | ⋯ hàng "Record Payment" | `?dialog=payments-payment&ticket=<ticketId>` | như trên (ở lại `/payments`) | |
| `/payments` | bấm cả hàng | receipt, refund, receipt BOUNCED có `fkSnapshotID`: mở PDF giả (`openSnapshot`); bản ghi không có PDF (trust-fee, bad-debt): `/billing/<ticketId>` | — (ở lại hoặc rời trang) | |
| `/payments` | ⋯ hàng "Edit" (ROLE-ADMIN) | `?dialog=payments-payment&payment=<id>` | Save: toast "Payment saved", đóng, ở lại `/payments` | |
| `/payments` | ⋯ hàng "Void" (ROLE-ADMIN) | hộp lý do (state) | toast "Payment voided", dòng đổi "Voided" | |
| `/payments` | "Refund" (secondary, ROLE-ADMIN), ⋯ hàng "Refund" | `?dialog=payments-refund` (+ `&ticket=<id>`) | Save: toast, đóng | Lập hoá đơn, bước 6 |
| `/payments` | ⋯ hàng "Open Receipt" / link "Receipt #" | mở PDF giả (`openSnapshot`) | ở lại | |
| `/payments` | ⋯ hàng "History" (ROLE-ADMIN) | hộp lịch sử (state) | đóng | |
| `/payments` | ⋯ đầu trang "Returned Cheques/Credit/Debit" (ROLE-ADMIN) | `/payments/returned` | — | |
| `/payments` | ⋯ đầu trang "Deposit History" (ROLE-ADMIN) | `/payments/deposits` | — | |
| `/payments` | ⋯ đầu trang "Financial Reports" (ROLE-ADMIN) | `/payments/reports` | — | |
| `/payments` | link tên client / "Offence #" | `/clients/<id>`, `/billing/<ticketId>` | — | |
| `/payments/reports`, `/payments/returned`, `/payments/deposits` | breadcrumb "Payments" | `/payments` | — | |
| `/payments/returned` | "Close" (secondary) | `/payments` | — | |
| `/payments/returned` | sau lô có dòng trust, link "Open Trust Accounting" | `/trust-accounting` | — | |
| `/payments/deposits` | "New Cash/Cheque Deposit" (primary) | `?dialog=payments-deposit&kind=cash-cheque` | Process: toast, đóng, phiếu mới ở đầu bảng; Cancel: bỏ tham số | Tiếp nhận, bước 7 |
| `/payments/deposits` | "New Card/Debit Deposit" (secondary) | `?dialog=payments-deposit&kind=card-debit` | như trên | bước 7 |
| `/payments/deposits` | ⋯ hàng "Open PDF" / link "Deposit #" | mở PDF giả | ở lại | |
| `/payments/deposits` | ⋯ hàng "View Lines" / bấm cả hàng | hộp "Deposit lines" (state) | "Void Line" → hộp lý do → toast | |
| `/payments/deposits` | ⋯ hàng "History" | hộp lịch sử | đóng | |
| Trust-accounting, `/trust-accounting/deposits` | (module khác) | — | cheque từ lệnh trả phí bằng trust hiện trong `payments-deposit` | |
| Today | không có khối của payments (overview: không có "Returned cheques") | — | — | |

## /payments — `page-payments-list` (trang) · nguồn SCR-PAY-06
**Thiết kế**
- **Mục đích:** tra mọi khoản tiền đã ghi (receipt, refund, Bad Debt, NSF, trả phí bằng trust), mở lại chứng từ, ghi khoản thu, refund, sửa, void.
- **Phải thấy ngay:** `Payment.ReceiptNumber`, `Payment.Date`, client, `Ticket.POT`, `Payment.RecordType`, `Payment.Amount`, trạng thái receipt (Undeposited, Deposited, Voided, Returned), số còn nợ của ticket (REQ-PAY-13).
- **Trạng thái màn:** rỗng → "No payments recorded yet." + nút secondary "Record Payment" (đầu trang đã có primary nên nút này là secondary); lọc không khớp → `No payment matches "<từ khoá>".`; "Open Receipt" của trust-fee và bad-debt **mờ** (không có `fkSnapshotID`, lý do "This record has no receipt document."); PDF không mở được → `MSG_GLOBAL_E14`; "Edit" và "Void" mờ kèm lý do là câu của MSG: `msg("MSG_PAY_E13")` (nguồn trust), `msg("MSG_PAY_E17")` (đã void, đã NSF, không phải receipt), `msg("MSG_GLOBAL_E06")` ("Edit" của khoản đã lên phiếu nộp) `[ĐỀ XUẤT]` (SCR nói "chỉ hiện khi…", plan chọn mờ có lý do để người dùng thấy vì sao); vào bằng URL `&payment=<id>` cho khoản không hợp lệ thì dialog đóng và `toast.error` cùng MSG; ROLE-STAFF chỉ có "Open Receipt" và "Record Payment", không thấy "Refund", menu đầu trang, "Edit", "Void", "History".
- **Nút:** chính ["Record Payment"] · phụ ["Refund"] (ROLE-ADMIN) · ⋯ đầu trang ["Returned Cheques/Credit/Debit", "Deposit History", "Financial Reports"] (ROLE-ADMIN) · ⋯ hàng ["Open Receipt", "Record Payment", "Edit", "Refund", "History", "Void"(danger)] · nguy hiểm ["Void"].
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Payments", primary, secondary, more) · `DataTable fillHeight` (`toolbarStart` = `StatusTabs` rồi `Select` "Type" (một ô lọc nên ở `toolbarStart`, không dùng `FilterBar`), `search`; `onRowAction` = bấm cả hàng: mở PDF giả khi có `fkSnapshotID`, nếu không thì `router.push("/billing/<ticketId>")`).
**File:** `app/payments/page.tsx` · `src/pages/payments-list/index.tsx` · mount `PaymentsPaymentDialog`, `PaymentsRefundDialog` (features), `ReasonDialog` và `HistoryDialog` của `@/shared/ui`.
**Dữ liệu:** `usePayments()` nối `fkTicketID` → `useTickets()` (`POT`, `fkClientID`, `fkTicketFileNumberID`) và `useClients()`; "Ticket Owing" = `owingByTicket(useTicketBillables(), useCosts())` tra theo `fkTicketID` (Logic giả). Sắp mặc định `Payment.Date` giảm dần rồi `DateTimeStamp`. Tab: All (mọi bản ghi), Undeposited, Deposited, Voided, Returned (chỉ đếm receipt theo `paymentStatus`).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable search` (`searchPlaceholder="Receipt #, offence # or client"`); khớp `ReceiptNumber`, `POT`, tên client | `input-payments-list-search` | Không | — |
| "Type" | Loại bản ghi | `Select` trong `toolbarStart` sau `StatusTabs`: "All types" (mặc định), "Receipt", "Refund", "Bad Debt", "NSF reversal", "Trust fee" | `select-payments-list-type` | Không | — |
| "Status" `[ĐỀ XUẤT]` | lọc trạng thái | `StatusTabs aria-label="Status"`: "All", "Undeposited", "Deposited", "Voided", "Returned", mỗi tab có số đếm | `payments-list-tabs` (`-all`, `-undeposited`, `-deposited`, `-voided`, `-returned`) | Không | — |
| "Receipt #" | `Payment.ReceiptNumber` | cột 1, `Link` + `Mono` mở PDF giả, `width 112`; trống với refund, nsf-reversal, bad-debt, trust-fee | `payments-list-link-receipt` | — | `MSG_GLOBAL_E14` |
| "Date" | `Payment.Date` | `DateCell`, `width 136`, sắp được | `th-payments-list-date` | — | — |
| "Client" | tên client | "Lastname, FirstName" (cột co giãn) | `th-payments-list-client` | — | — |
| "Offence #" | `Ticket.POT` | `Link` `Mono` → `/billing/<ticketId>`, `width 136` | `payments-list-link-offence` | — | — |
| "Type" | `RecordType` | `Badge` (Receipt `open`, Refund `neutral`, Bad Debt `warning`, NSF reversal `danger`, Trust fee `neutral`), `width 144` | `th-payments-list-type` | — | — |
| "Amount" | `Payment.Amount` | `MoneyCell`, `align right`, `width 128` | `th-payments-list-amount` | — | refund và NSF là số âm |
| "Status" | trạng thái receipt | `Badge` (Undeposited `warning`, Deposited `open`, Voided `closed`, Returned `danger`), `width 128`; loại khác trống | `th-payments-list-status` | — | — |
| "Ticket Owing" | số còn nợ của ticket | `MoneyCell owing`, `align right`, `width 144` | `th-payments-list-ticket-owing` | — | REQ-PAY-13; tô đỏ khi > 0; không cột ngày hạn |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Record Payment" (`payments-list-btn-record-payment`, primary) | luôn | `?dialog=payments-payment` | — |
| "Refund" (`payments-list-btn-refund`, secondary) | ROLE-ADMIN | `?dialog=payments-refund` | — |
| ⋯ "Returned Cheques/Credit/Debit" (`payments-list-btn-returned`) | ROLE-ADMIN | `/payments/returned` | — |
| ⋯ "Deposit History" (`payments-list-btn-deposit-history`) | ROLE-ADMIN | `/payments/deposits` | — |
| ⋯ "Financial Reports" (`payments-list-btn-financial-reports`) | ROLE-ADMIN | `/payments/reports` | — |
| ⋯ hàng "Open Receipt" (`payments-list-btn-open-receipt`; nhãn "Open Refund Slip" cho refund, "Open Bounced Receipt" cho nsf-reversal) | mờ khi không có `fkSnapshotID` (trust-fee, bad-debt), `disabledReason` "This record has no receipt document." | `openSnapshot` | `MSG_GLOBAL_E14` |
| ⋯ hàng "Record Payment" (`payments-list-btn-record-payment-row`) | luôn | `?dialog=payments-payment&ticket=<id>` | — |
| ⋯ hàng "Edit" (`payments-list-btn-edit`) | `isHidden` với ROLE-STAFF; ROLE-ADMIN: mờ trừ khi receipt Undeposited, `disabledReason` = `msg("MSG_PAY_E13")` / `msg("MSG_PAY_E17")` / `msg("MSG_GLOBAL_E06")` | `?dialog=payments-payment&payment=<id>` | cùng MSG nếu vào bằng URL |
| ⋯ hàng "Refund" (`payments-list-btn-refund-row`) | `isHidden` với ROLE-STAFF | `?dialog=payments-refund&ticket=<id>` | — |
| ⋯ hàng "History" (`payments-list-btn-history`) | `isHidden` với ROLE-STAFF | `HistoryDialog` (`entity` "Payment") | — |
| ⋯ hàng "Void" (`payments-list-btn-void`, danger) | `isHidden` với ROLE-STAFF; ROLE-ADMIN: mờ trừ khi receipt chưa void, chưa NSF, không nguồn trust (lý do `msg("MSG_PAY_E17")` / `msg("MSG_PAY_E13")`) | `ReasonDialog` `tone="danger"` slug `payments-list-void` (nút `payments-list-void-btn-confirm`) → Logic giả "Void"; vượt trần đảo thì `onConfirm` trả `false` và `notice` `MSG_PAY_E04` | `MSG_GLOBAL_E13`, `MSG_PAY_E04`, `toast.success("Payment voided")` + `logAudit` ("Voided") |
**Rỗng / lỗi / chỉ xem:** như trên; ROLE-STAFF không có mục "Refund", ⋯ đầu trang, "Edit", "Void", "History".

## /payments/reports — `page-payments-reports` (trang) · nguồn SCR-PAY-05
**Thiết kế**
- **Mục đích:** `[ĐỀ XUẤT]` chọn một trong sáu báo cáo thu và khoảng ngày rồi xem hoặc xuất PDF (REQ-PAY-10).
- **Phải thấy ngay:** báo cáo đang chọn, khoảng ngày, bảng "Result" (cột theo báo cáo).
- **Trạng thái màn:** "From" sau "To" → `MSG_GLOBAL_E31` tại ô "To", không chạy; không có bản ghi → "No records in this period."; ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["View"] · phụ ["PDF"].
- **Chế độ:** — (sửa liền); mở trang tự chạy "General Receipts Journal" với khoảng ngày 30 ngày gần nhất `[ĐỀ XUẤT]`.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Payments" › "Financial Reports", title "Financial Reports", primary, secondary) · `form` `FormSection title="Report"` · `DataTable aria-label="Result"`.
**File:** `app/payments/reports/page.tsx` · `src/pages/payments-reports/index.tsx`.
**Dữ liệu:** cột "Result" theo báo cáo (DOC-PAY-05…10; mỗi bản ghi lọc theo `Payment.Date` của chính nó, hai đầu tính; khoản void có đánh dấu "Voided" nhưng loại khỏi tổng):
- "General Receipts Journal": mọi `Payment` (kể cả trust-fee): "Date", "Receipt #", "Client", "Offence #", "Type" (RecordType), "Payment Type", "Source" (General / Trust), "Amount"; tổng nhóm theo Source ở hàng cuối.
- "Receipts by Payment Type": nhóm theo `PaymentType.Description`: "Payment Type", "Receipts", "Amount".
- "Receipts for Case Costs": `PaymentCost` trong khoảng ngày: "Date", "Client", "Offence #", "Cost Description" (`Cost.Description`), "Cost Type", "Amount".
- "Refunds": `Payment.Amount < 0` (refund và nsf-reversal): "Date", "Client", "Offence #", "Type", "Amount", cộng subtotal theo loại.
- "Sub Fees INCOMING - PAID": `general-receipt` chưa void, chưa NSF của ticket có `Client.kBillingCompanyID`: "Billing Company", "Client", "Case File #", "Offence #", "Date", "Amount".
- "Sub Fees INCOMING - NOT PAID": ticket có `kBillingCompanyID` còn nợ (`ticketOwing > 0`), nhóm theo công ty: "Billing Company", "Client", "Case File #", "Offence #", "Balance Owing"; không dùng khoảng ngày (ô ngày vẫn bắt buộc).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Report" | báo cáo | `Select` `FieldSpan 3`: "General Receipts Journal" (mặc định), "Receipts by Payment Type", "Receipts for Case Costs", "Refunds", "Sub Fees INCOMING - PAID", "Sub Fees INCOMING - NOT PAID" | `select-payments-reports-report` | Có | — |
| "From" | `Payment.Date` đầu | `DatePicker` `FieldSpan 3` | `input-payments-reports-from` | Có | trống → `MSG_GLOBAL_E13` |
| "To" | `Payment.Date` cuối | `DatePicker` `FieldSpan 3` | `input-payments-reports-to` | Có | trống → `MSG_GLOBAL_E13`; "From" sau "To" → `MSG_GLOBAL_E31` tại ô này |
| "Result" `[ĐỀ XUẤT]` | bảng kết quả | `DataTable aria-label="Result"` | `tbl-payments-reports-result` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`payments-reports-btn-view`, primary) | ROLE-ADMIN | kiểm ngày → bảng | `MSG_GLOBAL_E31`, `MSG_GLOBAL_E13` |
| "PDF" (`payments-reports-btn-pdf`, secondary) | ROLE-ADMIN | kiểm ngày → `toast.info("<Report> PDF opened")` | `MSG_GLOBAL_E31`, `MSG_GLOBAL_E14` nếu lỗi sinh PDF |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF → `NoAccess`.

## /payments?dialog=payments-payment — `page-payments-payment` (dialog trên `/payments`) · nguồn SCR-PAY-01
**Thiết kế**
- **Mục đích:** nhận tiền của client cho một ticket, phân bổ vào dòng phí và chi phí, in receipt (REQ-PAY-01); ROLE-ADMIN sửa khoản thu chưa lên phiếu (REQ-PAY-03). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** dòng còn nợ với số nợ (dòng Uninvoiced hiện số tính thử sau giảm CAP), số tiền nhận, tổng phân bổ so với số nhận.
- **Trạng thái màn:** thêm mới (`&ticket=<id>` hoặc chọn trong dialog) hoặc sửa (`&payment=<id>`, ROLE-ADMIN); ticket không còn dòng nợ thì bảng dòng rỗng và chỉ nhận được vào trust (CBR-19) kèm `description` "Nothing is owing on this offence. The payment can only go to Trust."; client hoặc ticket đã xoá mềm → dialog đóng với `toast.error(msg("MSG_GLOBAL_E05"))` `[ĐỀ XUẤT]`; hình thức cheque trả thừa chỉ cho "Receive the whole amount as a Trust Receipt"; chế độ sửa: ba ô khoá chỉ đọc với `description`.
- **Nút:** chính ["Process Payment"] (chế độ sửa: "Save") · phụ ["Cancel"] · nguy hiểm — · mờ: các ô phụ thuộc hình thức (xem bảng).
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="payments-payment" title="Payment Form"` (sửa: "Edit Payment") · `FormSection title="Billables and Disbursements Owing"` (ô ticket nếu có, bảng dòng) · `FormSection title="Payment"` (lưới 6 cột) · trả thừa: `Banner` + `RadioGroup` cuối nhóm Payment.
**File:** `src/features/payments-payment/index.tsx` · mount trong `src/pages/payments-list/index.tsx`.
**Dữ liệu:** dòng nợ của ticket = dòng phí và chi phí chưa xoá mềm có `feeOwing`/`costOwing` > 0 (dòng Uninvoiced kèm cờ "before CAP"); mặc định "Office" = office của user hiện tại, "Account" = tài khoản general đầu tiên đang hoạt động (BR-FIRM-17 giả; hình thức credit_card, debit → tài khoản thẻ `bka-0002`), "Date" hôm nay. Thứ tự chọn dòng lưu bằng `Set` có thứ tự.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Offence #" `[ĐỀ XUẤT]` | ticket (khi không có `&ticket`) | `ComboBox` `FieldSpan 6` | `input-payments-payment-ticket` | Có | `MSG_GLOBAL_E13` |
| "Billables and Disbursements Owing" | dòng phí/chi phí còn nợ (chọn nhiều) | `DataTable aria-label="Billables and Disbursements Owing"` `selectionMode="multiple"`; cột "Description" (flex), "Invoice #" (112; "Uninvoiced" khi chưa lên), "Balance Owing" (`MoneyCell owing`, 136; dòng đã chọn Uninvoiced hiện số tính thử), "Amount Allocated" (`NumberField`, 144, chỉ khi dòng được chọn) | `tbl-payments-payment-lines`; hàng `data-row="owing-line" data-line-id` | Có, trừ khi chọn "Receive the whole amount as a Trust Receipt" | `MSG_GLOBAL_E25` |
| "Amount of Payment" | `Payment.Amount` | `NumberField formatOptions={CAD}` `FieldSpan 2`; khi sửa: chỉ đọc | `input-payments-payment-amount` | Có | VAL-PAY-01 → `MSG_GLOBAL_E23`; > tổng nợ → trả thừa (`MSG_GLOBAL_E09`) |
| "Amount Allocated" | số trả từng dòng | `NumberField` trong từng hàng, theo thứ tự chọn; tổng = số nhận khi không trả thừa | `input-payments-payment-allocated-<lineId>` | Có (trừ nhận vào trust) | `MSG_GLOBAL_E30`, `MSG_PAY_E16` |
| "Payment Type" | `fkPaymentTypeID` | `Select` `FieldSpan 2` (loại `ynRefund = false`, đang hoạt động); khi sửa: chỉ đọc | `select-payments-payment-type` | Có | `MSG_GLOBAL_E13` |
| "Card Type" | `CreditCardType` | `Select` `FieldSpan 2` ("VISA", "M/C", "AMEX"); chỉ nhập được khi hình thức `credit_card`, ngược lại mờ với `description` "Only for credit card payments." | `select-payments-payment-card-type` | Có khi `credit_card` | `MSG_GLOBAL_E13` |
| "Name on Cheque" | `NameOnCheque` | `TextField maxLength 50` `FieldSpan 2`; mờ khi hình thức không phải cheque (hoặc loại admin thêm không mã), `description` "Only for cheque payments." | `input-payments-payment-name-on-cheque` | Không | — |
| "Cheque Date" | `ChequeDate` | `DatePicker` `FieldSpan 2`, được sau hôm nay; mờ như trên | `input-payments-payment-cheque-date` | Không | cheque post-dated chỉ hỏi ở phiếu nộp (BR-PAY-15) |
| "Received From" | `PaymentReceivedFrom` | `TextField maxLength 50` `FieldSpan 2` | `input-payments-payment-received-from` | Không | — |
| "Office" | `fkOfficeReceivingPaymentID` | `Select` `FieldSpan 2` | `select-payments-payment-office` | Có | `MSG_GLOBAL_E13` |
| "Account" | `fkBankAccountID` | `Select` `FieldSpan 2` (tài khoản general đang hoạt động); khi sửa: chỉ đọc | `select-payments-payment-account` | Có | `MSG_GLOBAL_E13` |
| "Date" | `Payment.Date` | `DatePicker` `FieldSpan 2`, mặc định hôm nay | `input-payments-payment-date` | Có | VAL-PAY-02 → `MSG_GLOBAL_E29` (sau hôm nay), `MSG_GLOBAL_E27` (không sau ngày đối chiếu; tài khoản general không bị chặn) |
| "Reason for change" | `AuditEntry.Reason` | `TextField multiline` `FieldSpan 6`; chỉ hiện ở chế độ sửa | `input-payments-payment-reason` | Có (khi sửa) | `MSG_GLOBAL_E13` |
| "Overpayment choice" `[ĐỀ XUẤT]` | lựa chọn trả thừa | `RadioGroup` `FieldSpan 6` hai lựa chọn "Receive the amount owing; put the remainder in Trust" và "Receive the whole amount as a Trust Receipt"; chỉ hiện khi số nhận > tổng nợ các dòng chọn, có `Banner` `msg("MSG_GLOBAL_E09")` ngay trên; cheque khoá lựa chọn đầu với `description` "A cheque can only be received whole into Trust." | `input-payments-payment-overpayment` (`-owing-and-trust`, `-all-trust`); `banner-payments-payment-overpay` | Có khi trả thừa | `MSG_GLOBAL_E09`, `MSG_PAY_E15` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Process Payment" (`payments-payment-btn-save`) | luôn (chế độ sửa: nhãn "Save", chỉ ROLE-ADMIN) | kiểm theo Logic giả → ghi → đóng → `router.push(returnTo)` nếu có, không thì ở lại `/payments` | toast `Receipt ${n} recorded` hoặc "Payment saved"; lỗi → tóm tắt `MSG_GLOBAL_E13` |
| "Cancel" (`payments-payment-btn-cancel`) | luôn | đóng bằng `useDialogParam("payments-payment", { clear: ["ticket", "payment", "returnTo"] })`; không ghi gì; có `returnTo` thì `router.push(returnTo)` | — |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF chỉ mở được chế độ nhập mới: mục "Edit" ẩn với ROLE-STAFF; vào bằng `&payment=<id>` thì dialog đóng ngay, không báo gì `[ĐỀ XUẤT]`.

## /payments?dialog=payments-refund — `page-payments-refund` (dialog trên `/payments`) · nguồn SCR-PAY-02
**Thiết kế**
- **Mục đích:** hoàn tiền một phần hoặc toàn bộ khoản đã trả, hoặc ghi Bad Debt (REQ-PAY-05, REQ-PAY-12). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** các dòng có số đã trả > 0 và số refund tối đa của từng dòng; với Bad Debt, các dòng Invoiced còn nợ và số nợ.
- **Trạng thái màn:** chưa có dòng nào đã trả → "No paid lines on this offence." (Refund) hoặc "Nothing is owing on this offence." (Bad Debt); ROLE-STAFF không thấy nút mở và vào bằng URL thì dialog đóng; số refund vượt trần → `MSG_PAY_E05` (ghép `MESSAGE_PARTS` với số tối đa); cheque số trùng → `MSG_PAY_E06` (ghép `MESSAGE_PARTS` với bản ghi trùng).
- **Nút:** chính ["Process Refund"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="payments-refund" title="Refund Form"` · `FormSection title="Refund"` (ô ticket nếu có, "Refund Type", bảng "Items to Refund") · `FormSection title="Payment"` (còn lại).
**File:** `src/features/payments-refund/index.tsx`.
**Dữ liệu:** "Items to Refund" (Refund) = dòng phí và chi phí có số đã trả > 0; trần mỗi dòng (BR-PAY-08, BR-PAY-09) = phân bổ general ròng của dòng (Σ `AmountPaid` của `PaymentBillable`/`PaymentCost` thuộc Payment `general-receipt`, `refund`, `nsf-reversal` chưa void) cộng phần trả bằng `trust-fee` của lệnh chi đã clear (`DateCleared`) hoặc đã lên phiếu nộp general (`fkDepositID`). Bad Debt: dòng Invoiced còn nợ (kể cả chưa trả), số "Amount of Refund" ép bằng nợ, chỉ đọc. Lưu Refund: `Payment` (`RecordType refund`, `Amount` âm = −Σ refund, `Date` hôm nay, `RefundType "Refund"`, không `ReceiptNumber`, `PaymentTickets` một dòng), `PaymentBillable`/`PaymentCost` âm, trừ `TotalPaid`/cộng `Balance`, `createSnapShot` `refund-general`; "RemoveBalance": phần nợ còn lại của dòng vào `WriteOffAmount`, `NewBalance 0`; "LeaveBalance": nợ quay lại. Lưu Bad Debt: `Payment` `RecordType bad-debt` `Amount 0`, `RefundType "Bad Debt"`, dòng phân bổ `AmountPaid 0`, nợ về 0 qua `WriteOffAmount`, `TNR`/`TNS` = −tổng nợ, không `fkSnapshotID`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Offence #" `[ĐỀ XUẤT]` | ticket (khi không có `&ticket`) | `ComboBox` `FieldSpan 6` | `input-payments-refund-ticket` | Có | `MSG_GLOBAL_E13` |
| "Refund Type" | Loại | `Select` `FieldSpan 3`: "Refund" (mặc định), "Bad Debt" | `select-payments-refund-type` | Có | — |
| "Items to Refund" | dòng có số đã trả > 0 | `DataTable aria-label="Items to Refund"` `selectionMode="multiple"`; cột "Description" (flex), "Invoice #" (112), "Paid" (`MoneyCell`, 120), "Maximum" (`MoneyCell`, 120), "Amount of Refund" (`NumberField`, 144) | `tbl-payments-refund-lines`; `data-row="refund-line" data-line-id` | Có | chưa chọn → `MSG_GLOBAL_E25` |
| "Amount of Refund" | số refund từng dòng | `NumberField` trong hàng, không vượt trần; Bad Debt ép bằng nợ, chỉ đọc | `input-payments-refund-amount-<lineId>` | Có | vượt trần → `MSG_PAY_E05`; > 0 → `MSG_GLOBAL_E23` |
| "Options on Billing" | `BalanceMode` | `Select` `FieldSpan 3`: "Leave balance", "Remove balance"; mờ với Bad Debt, `description` "Bad Debt always removes the balance." | `select-payments-refund-options` | Có với Refund | `MSG_GLOBAL_E13` |
| "Reason for Refund" | `RefundReason` | `Select` `FieldSpan 3`: "Bad Debt", "Not Retained", "Other" | `select-payments-refund-reason` | Có | `MSG_GLOBAL_E13` |
| "Payment Type" | `fkPaymentTypeID` | `Select` `FieldSpan 3` (loại `ynRefund = true`); Bad Debt vẫn chọn một loại refund (D-PAY-50) | `select-payments-refund-payment-type` | Có | `MSG_GLOBAL_E13` |
| "Cheque #" | `ChequeNumber` | `TextField maxLength 10` `FieldSpan 3`; bắt buộc khi loại refund bằng cheque (`SystemCode refund_cheque`), ngược lại mờ với `description` "Only for cheque refunds." | `input-payments-refund-cheque-number` | Có khi cheque | trùng (bỏ khoảng trắng, không phân biệt hoa/thường, cùng tài khoản) → `MSG_PAY_E06` |
| "Office" | `fkOfficeReceivingPaymentID` | `Select` `FieldSpan 3` | `select-payments-refund-office` | Có | `MSG_GLOBAL_E13` |
| "Account" | `fkBankAccountID` | `Select` `FieldSpan 3` (general); mặc định `bka-0001`; rỗng thì bắt chọn | `select-payments-refund-account` | Có | `MSG_GLOBAL_E13` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Process Refund" (`payments-refund-btn-save`) | ROLE-ADMIN | kiểm → ghi (Logic giả) → đóng → `router.push(returnTo)` nếu có, không thì ở lại `/payments` | toast "Refund recorded" hoặc "Bad Debt recorded"; `MSG_GLOBAL_E25`, `MSG_GLOBAL_E13`, `MSG_PAY_E05`, `MSG_PAY_E06` |
| "Cancel" (`payments-refund-btn-cancel`) | luôn | đóng, `clear: ["ticket", "returnTo"]`; có `returnTo` thì `router.push(returnTo)` | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /payments/returned — `page-payments-returned` (trang) · nguồn SCR-PAY-03
**Thiết kế**
- **Mục đích:** ghi cheque, credit hoặc debit bị ngân hàng trả lại (NSF) cho dòng phiếu nộp general và trust (REQ-PAY-06, REQ-TRU-10). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** dòng phiếu nộp (nguồn General hoặc Trust), trạng thái trả lại, ô ngày ngân hàng trả lại và lý do.
- **Trạng thái màn:** không dòng → "No deposit lines match." ; chưa chọn dòng bấm xử lý → `MSG_PAY_E18`; thiếu lý do hoặc ngày → `MSG_GLOBAL_E13`; hỏi xác nhận `MSG_PAY_C03` một lần cho cả lô; kết quả lô hiện dưới bảng (dòng đã ghi, dòng bị bỏ qua kèm thông báo của dòng: `MSG_GLOBAL_E21` không phải cheque/credit/debit hoặc chưa lên phiếu, `MSG_PAY_E07` đã NSF, `MSG_PAY_E13` nguồn trust gọi qua trust, `MSG_PAY_E17` đã void, `MSG_GLOBAL_E27` ngày); ticket trust âm sau NSF → `MSG_GLOBAL_W01` trong kết quả; dòng trust có khoản đã chuyển đính chính → cảnh báo `MSG_TRU_W01` (kèm ticket đang giữ tiền) trước khi ghi; ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["Process selected item as returned"] · phụ ["Close"].
- **Chế độ:** —
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs "Payments" › "Returned", title "Returned Cheques/Credit/Debit", primary, secondary) · `FilterBar` "Account" và "Date Range" · `DataTable selectionMode="multiple"` (không `fillHeight`) · `form` hai ô ("Date Returned by Bank", "Reason") đặt dưới bảng · khối "Result" sau khi xử lý.
**File:** `app/payments/returned/page.tsx` · `src/pages/payments-returned/index.tsx` (+ `process-returned.ts` trong cùng slice) · `ConfirmDialog` `dlg-payments-returned-confirm`.
**Dữ liệu:** hàng = `DepositLine` của phiếu general (`Payment` qua `PaymentID`) và `DepositTrustLine` của phiếu trust (khoản nhận qua `fkClientTrustTransactionID`); nhóm đề xuất cùng client, cùng ngày, cùng phiếu: nút ghost "Select group" ở hàng đầu mỗi nhóm `[ĐỀ XUẤT]` hoặc chọn bằng ô chọn. Lọc theo "Account" (tài khoản của phiếu) và "Date Range" (ngày phiếu). Trạng thái dòng: "Returned" khi khoản gốc đã `ynNSF` (general) hoặc có `trust-nsf` hiệu lực (trust). Xử lý dòng general (BR-PAY-10, 11): kiểm hình thức (cheque, credit_card, debit), đã lên phiếu, chưa void, chưa NSF; đặt `ynNSF true`, `NSFReason`, `DateBounced`; ghi `Payment` `nsf-reversal` âm giữ `fkPaymentTypeID`, `fkOfficeReceivingPaymentID`, `fkBankAccountID` của khoản gốc, `fkOriginalPaymentID`; đảo phân bổ theo thứ tự, mỗi dòng không vượt trần (BR-PAY-08); phần không đảo được → `UnrecoveredAmount` kèm `ConfirmDialog` `MSG_PAY_C02` (ghép `MESSAGE_PARTS` với số chưa thu hồi) theo từng dòng (không có dữ liệu mock kích hoạt); `createSnapShot` `receipt-bounced-general`. Xử lý dòng trust (REQ-TRU-10, không kiểm số dư): ghi bút toán `trust-nsf` (`cts-0005`, `Debit` = số hiệu lực, dòng ticket theo số hiệu lực, `fkReversedEntryID` = khoản gốc, ngày hôm nay), `createSnapShot` `trust-receipt-bounced`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" `[ĐỀ XUẤT]` | lọc theo tài khoản (D-REG-104) | `Select` trong `FilterBar`: "All accounts" (mặc định) + tài khoản có phiếu | `select-payments-returned-account` | Không | — |
| "Date Range" `[ĐỀ XUẤT]` | lọc khoảng ngày | `DateRangePicker` | `input-payments-returned-date-range` | Không | — |
| Dòng phiếu nộp general và trust | danh sách chọn nhiều | `DataTable aria-label="Deposit lines"`; cột "Deposit Date" (`DateCell`, 136), "Deposit #" (`Mono`, 112), "Client" (flex), "Offence #" (`Mono`, 136), "Payment Type" (flex), "Amount" (`MoneyCell`, 128), "Source" (`Badge` General `neutral` / Trust `warning`, 112), "Status" (`Badge` "Returned" `danger`, 120; trống khi chưa) | `tbl-payments-returned-lines`; `data-row="deposit-line" data-line-id`; chọn `payments-returned-select-row` | Có (ít nhất một dòng) | `MSG_PAY_E18` |
| "Date Returned by Bank" | ngày ngân hàng trả lại | `DatePicker`, không kiểm khoảng (BR-PAY-10), không sau hôm nay (trust) | `input-payments-returned-date-returned` | Có | `MSG_GLOBAL_E13` |
| "Reason" | lý do | `TextField` (một lý do cho cả lô) | `input-payments-returned-reason` | Có | `MSG_GLOBAL_E13` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Process selected item as returned" (`payments-returned-btn-process`, primary) | ROLE-ADMIN | chưa chọn → `MSG_PAY_E18`; thiếu ngày/lý do → `MSG_GLOBAL_E13`; ngược lại mở xác nhận | `MSG_PAY_C03` (`ConfirmDialog tone="danger"` confirmLabel "Record as returned"); xác nhận → xử lý từng dòng → khối "Result" + `toast.success("<n> item(s) recorded as returned")` |
| "Close" (`payments-returned-btn-close`, secondary) | luôn | `/payments` | — |
**Rỗng / lỗi / chỉ xem:** ROLE-STAFF → `NoAccess`.

## /payments/deposits — `page-payments-deposits` (trang) · nguồn SCR-PAY-07
**Thiết kế**
- **Mục đích:** tra các phiếu nộp general đã phát hành, kiểm tổng từng loại tiền và mở lại PDF khi đối chiếu.
- **Phải thấy ngay:** `Deposit.DepositNumber`, `Deposit.Date`, `DepositKind`, tài khoản, office, tổng từng loại (cột "Breakdown").
- **Trạng thái màn:** rỗng → "No deposits issued yet." + nút secondary "New Cash/Cheque Deposit"; lọc không khớp → "No deposit matches the filters."; bộ lọc trống thì liệt kê tất cả; PDF không mở được → `MSG_GLOBAL_E14`; ROLE-STAFF → `NoAccess` (mục menu ẩn); phiếu chỉ có trạng thái Issued: không sửa, không huỷ.
- **Nút:** chính ["New Cash/Cheque Deposit"] · phụ ["New Card/Debit Deposit"] · ⋯ hàng ["Open PDF", "View Lines", "History"] · nguy hiểm ["Void Line"] (trong hộp "Deposit lines", chỉ dòng "Other Payment").
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Deposits", primary, secondary) · `FilterBar data-testid="pnl-payments-deposits-filters"` ("Date Range", "Account", "Office") · `DataTable fillHeight` (`search`; không StatusTabs vì Deposit không có trạng thái).
**File:** `app/payments/deposits/page.tsx` · `src/pages/payments-deposits/index.tsx` · mount `PaymentsDepositDialog`, hộp "Deposit lines" (`Dialog size="lg"` state, `payments-deposit-lines`), `ReasonDialog`, `HistoryDialog`.
**Dữ liệu:** `useDeposits()` (kể cả `e-transfer` tự lập); sắp mặc định `Date` giảm dần; "Account" lấy `useBankAccounts()` general; "Breakdown" ghép từ `CashAmount`, `ChequeAmount`, `VisaAmount`, `McAmount`, `AmexAmount`, `DebitAmount`, `OtherAmount`, chỉ loại > 0, nhãn "Cash", "Cheque", "Visa", "M/C", "Amex", "Debit", "Other", ngăn bằng " · ", `align right`. Hộp "Deposit lines": `DepositLine` + `PaymentCheques` của phiếu, cột "Client" / "Description", "Payment Type", "Amount", "Status" ("Void" cho dòng `ynVoid`); "Void Line" (ROLE-ADMIN, danger) chỉ dòng "Other Payment" không có `fkClientTrustTransferID`, mở hộp lý do `payments-void-line`: đặt `ynVoid`, `VoidReason`, `VoidDate`, phiếu giữ nguyên.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable search` (`searchPlaceholder="Deposit # or account"`); khớp `DepositNumber`, `AccountName` | `input-payments-deposits-search` | Không | — |
| "Date Range" | lọc `Deposit.Date` | `DateRangePicker` trong `FilterBar` | `input-payments-deposits-date-range` | Không | — |
| "Account" | `fkBankAccountID` | `Select`: "All accounts" (mặc định) + tài khoản general | `select-payments-deposits-account` | Không | — |
| "Office" | `fkOfficeID` | `Select`: "All offices" (mặc định) + office | `select-payments-deposits-office` | Không | — |
| "Deposit #" | `DepositNumber` | cột 1, `Link` + `Mono` mở PDF giả, `width 112`, sắp mặc định giảm dần theo `Date` | `payments-deposits-link-deposit` | — | `MSG_GLOBAL_E14` |
| "Date" | `Deposit.Date` | `DateCell`, `width 136` | `th-payments-deposits-date` | — | — |
| "Kind" | `DepositKind` | `Badge` "Cash/Cheque", "Card/Debit", "E-transfer" (`neutral`), `width 128` | `th-payments-deposits-kind` | — | — |
| "Account" | `BankAccount.AccountName` | chuỗi (cột co giãn) | `th-payments-deposits-account` | — | — |
| "Office" | `Office.OfficeName` | chuỗi (cột co giãn) | `th-payments-deposits-office` | — | — |
| "Breakdown" | `CashAmount … OtherAmount` | chuỗi gộp, `align right`, `width 280` | `th-payments-deposits-breakdown` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Cash/Cheque Deposit" (`payments-deposits-btn-new-cash-cheque`, primary) | ROLE-ADMIN | `?dialog=payments-deposit&kind=cash-cheque` | — |
| "New Card/Debit Deposit" (`payments-deposits-btn-new-card-debit`, secondary) | ROLE-ADMIN | `?dialog=payments-deposit&kind=card-debit` | — |
| ⋯ hàng "Open PDF" (`payments-deposits-btn-open-pdf`) | luôn | `openSnapshot(fkSnapshotID)` | `MSG_GLOBAL_E14` |
| ⋯ hàng "View Lines" (`payments-deposits-btn-view-lines`) và bấm cả hàng | luôn | hộp "Deposit lines" | — |
| ⋯ hàng "History" (`payments-deposits-btn-history`) | luôn (trang đã ROLE-ADMIN) | hộp lịch sử (`EntityName` "Deposit") | — |
| "Void Line" (`payments-deposits-btn-void-line`, danger) | dòng "Other Payment" không từ trust (`fkClientTrustTransferID` trống): ẩn với dòng từ trust; mờ khi đã void, lý do "This line is already void." | `ReasonDialog` `tone="danger"` slug `payments-deposits-void-line` (nút `payments-deposits-void-line-btn-confirm`) → `ynVoid`, `VoidReason`, `VoidDate` + `logAudit` | `MSG_GLOBAL_E13`; toast "Line voided" |
**Rỗng / lỗi / chỉ xem:** như trên.

## /payments/deposits?dialog=payments-deposit&kind=cash-cheque — `page-payments-deposit` (dialog trên `/payments/deposits`) · nguồn SCR-PAY-04
**Thiết kế**
- **Mục đích:** gom khoản thu chưa nộp thành một phiếu nộp ngân hàng general (REQ-PAY-07); `kind` = `cash-cheque` (mặc định) hoặc `card-debit`. SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** khoản đã thêm vào phiếu và tổng từng loại; với `card-debit` phí ngân hàng ước tính (BR-PAY-20).
- **Trạng thái màn:** không phiếu nháp, rời dialog không ghi gì; không có khoản khả dụng → bảng "No payments are waiting for this account and office."; phiếu rỗng → `MSG_GLOBAL_E20`; thiếu số tờ → `MSG_PAY_E10`; số tờ + tiền xu ≠ tiền mặt → `MSG_GLOBAL_E19`; cheque post-dated khi thêm → xác nhận `MSG_GLOBAL_C01`; ngày phiếu → `MSG_GLOBAL_E27` nếu không sau ngày đối chiếu (tài khoản general không có mốc nên không xảy ra); khoản vừa bị gom ở nơi khác → `MSG_GLOBAL_E05`; ROLE-STAFF không vào.
- **Nút:** chính ["Process Deposit & Print Report"] · phụ ["Add Selected to this Deposit"], ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg" slug="payments-deposit" title="Deposit Information Form"` (card-debit: "Card/Debit Deposit") · `FormSection title="Deposit"` (Account, Office Location, Date of Deposit) · `FormSection title="Cheques and cash"` (bảng có sẵn, nút thêm, bảng "On this deposit", "Other Cheques & Problem Cheques" và "Available Cheques from Trust Transfers" chỉ cash-cheque) · `FormSection title="Cash Breakdown"` (chỉ cash-cheque) · dải tổng cuối thân dialog (`DataField` từng loại > 0; card-debit thêm "Total Bank Fee (General Account)").
**File:** `src/features/payments-deposit/index.tsx` · mount trong `src/pages/payments-deposits/index.tsx`.
**Dữ liệu:** khoản có sẵn = `Payment` `general-receipt` chưa void, chưa NSF, chưa `fkDepositID`, cùng `fkBankAccountID` và `fkOfficeReceivingPaymentID` với phiếu (CBR-20), hình thức theo `kind` (cash-cheque: `cash`, `cheque` và loại admin thêm không mã; card-debit: `credit_card`, `debit`); e-transfer tự lập nên không hiện. Cột: "Date" (136), "Client" (flex), "Payment Type" (flex), "Cheque Date" (136), "Amount" (128). Cheque từ trust = `ClientTrustTransfer` `Purpose "trust-fee-payment"`, hình thức `trust-cheque`, `fkGenBankAccountID` = tài khoản phiếu, `fkOfficeID` = office phiếu, chưa `fkDepositID`, chưa Undone (mock: không có khoản đang chờ nên bảng thường rỗng `[ĐỀ XUẤT]`: nhìn thấy sau khi trust ghi lệnh mới). Tổng loại: cash → `CashAmount`; cheque, cheque từ trust, "Other Payment", loại admin thêm → `ChequeAmount`; credit_card theo `CreditCardType` → `VisaAmount`, `McAmount`, `AmexAmount`; debit → `DebitAmount`. Số tờ: tổng `5·Num5 + 10·Num10 + 20·Num20 + 50·Num50 + 100·Num100 + CoinAmt` phải bằng `CashAmount`. Lưu: `issueNumber("deposit-slip")` (`undefined` → `MSG_GLOBAL_E15`), `createDeposit`, `createDepositLine` mỗi khoản (`Client` = tên client), `createPaymentCheques` mỗi dòng "Other Payment" và cheque từ trust (`fkClientTrustTransferID`, đồng thời `updateClientTrustTransfer` đặt `fkDepositID`), `updatePayment` đặt `fkDepositID`, `createSnapShot` `deposit-slip`.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" | `Deposit.fkBankAccountID` | `Select` `FieldSpan 3` (general, hoạt động) | `select-payments-deposit-account` | Có | `MSG_GLOBAL_E13` |
| "Office Location" | `Deposit.fkOfficeID` | `Select` `FieldSpan 3`, mặc định office user | `select-payments-deposit-office` | Có | `MSG_GLOBAL_E13` |
| "Date of Deposit" | `Deposit.Date` | `DatePicker` `FieldSpan 2`, mặc định hôm nay | `input-payments-deposit-date` | Có | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E27` |
| "Available Cheques and Cash from Client Fees" | khoản chưa lên phiếu (chọn nhiều) | `DataTable aria-label="Available Cheques and Cash from Client Fees"` `selectionMode="multiple"` + nút secondary "Add Selected to this Deposit" (`payments-deposit-btn-add-selected`); khoản đã thêm chuyển sang bảng "On this deposit" (`DataTable`, có "Remove" mỗi hàng) | `tbl-payments-deposit-available`, `tbl-payments-deposit-added` | Có (ít nhất một khoản/dòng) | `MSG_GLOBAL_E20`, `MSG_GLOBAL_C01` (cheque post-dated, kèm `NameOnCheque` và số tiền) |
| "Other Cheques & Problem Cheques" | dòng "Other Payment" | chỉ `cash-cheque`: hàng nhập nhanh (ô "Description", "Amount", "Client Name" tuỳ chọn, `Select` "Payment Type") + nút ghost "Add Other Payment"; danh sách bên dưới | `input-payments-deposit-other-description`, `-other-amount`, `-other-client`, `select-payments-deposit-other-type`; `tbl-payments-deposit-other` | Không | `MSG_GLOBAL_E23` (số tiền > 0) |
| "Available Cheques from Trust Transfers" | cheque từ lệnh trả phí bằng trust | chỉ `cash-cheque`: `DataTable selectionMode="multiple"`, cột "Voucher #", "Date", "Recipient", "Amount"; thêm bằng nút "Add Selected to this Deposit" chung | `tbl-payments-deposit-trust-cheques` | Không | `MSG_TRU_E15` nếu lệnh đã gắn phiếu khác |
| "Cash Breakdown" | `Num5 … Num100` | chỉ `cash-cheque`: năm `NumberField` "$5", "$10", "$20", "$50", "$100" (số tờ nguyên, `FieldSpan 2` mỗi ô; nhãn `[ĐỀ XUẤT]`) | `input-payments-deposit-num-5`, `-num-10`, `-num-20`, `-num-50`, `-num-100` | Có khi có tiền mặt | `MSG_PAY_E10`, `MSG_GLOBAL_E19` |
| "Coin Amount" | `CoinAmt` | `NumberField formatOptions={CAD}` `FieldSpan 2` | `input-payments-deposit-coin-amount` | Có khi có tiền mặt | `MSG_GLOBAL_E19` |
| "Total Bank Fee (General Account)" | phí ngân hàng ước tính | chỉ `card-debit`: `ReadOnlyField` (BR-PAY-20) | — | — | không lưu |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Add Selected to this Deposit" (`payments-deposit-btn-add-selected`) | luôn; mờ khi chưa chọn dòng, lý do "Select at least one line first." | chuyển khoản sang "On this deposit" | `MSG_GLOBAL_C01` cho cheque post-dated |
| "Process Deposit & Print Report" (`payments-deposit-btn-save`, primary) | ROLE-ADMIN | kiểm → ghi (Logic giả) → mở PDF giả → đóng | toast "Deposit <số> issued"; `MSG_GLOBAL_E20`, `MSG_PAY_E10`, `MSG_GLOBAL_E19`, `MSG_GLOBAL_E15`, `MSG_GLOBAL_E05` |
| "Cancel" (`payments-deposit-btn-cancel`) | luôn | đóng, bỏ `dialog` và `kind`; không ghi gì | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## Trang đầu
Không có. payments không sở hữu khối "Today" (overview: không có khối "Returned cheques"; vào "Returned Cheques/Credit/Debit" bằng ⋯ của `/payments`).

## Tìm toàn cục
Không có.

## Đợt 1
`/payments` và `/payments?dialog=payments-payment`: dựng trước, chờ người dùng duyệt ảnh. Hai trang này dùng `@/shared/lib/ticket-money` (`owingByTicket`, `capDiscount`, `planInvoiceIssue`), `payments-core` và `reconcile`.

## Đề xuất cho spec
- `[ĐỀ XUẤT]` Ô "Offence #" đầu dialog khi mở từ nút "Record Payment"/"Refund" của `/payments` (SCR-PAY-01, SCR-PAY-02 chỉ nói mở từ ticket đang mở).
- `[ĐỀ XUẤT]` "Edit" và "Void" của SCR-PAY-06 (spec: "chỉ hiện khi…") dựng thành mục mờ kèm lý do lấy từ `MSG_PAY_E13`, `MSG_PAY_E17`, `MSG_GLOBAL_E06`; "Open Receipt" của trust-fee và bad-debt mờ theo SCR ("tắt").
- `[ĐỀ XUẤT]` Tham số `returnTo` để dialog `payments-payment`, `payments-refund` quay về nơi đã mở (màn Case, `/billing/[id]`); SCR không nói nơi quay về.
- `[ĐỀ XUẤT]` Nhãn "Status" cho tab, "Account" và "Date Range" cho hàng lọc của `/payments/returned`; "From"/"To" mặc định 30 ngày của `/payments/reports`; nhãn "$5"…"$100" của các ô số tờ; hàng nhập nhanh cho "Other Payment".
- `[ĐỀ XUẤT]` Mock không có cheque từ lệnh trả phí chờ gắn phiếu nên "Available Cheques from Trust Transfers" thường rỗng.
- Lưu ý dữ liệu: nhãn `PaymentType` refund trong mock có dạng "Refund (cash)" (đã bỏ gạch dài theo DESIGN §7).
