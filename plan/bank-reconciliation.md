# Module bank-reconciliation — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Toàn module **chỉ ROLE-ADMIN** (mục menu ẩn với ROLE-STAFF). ROLE-STAFF vào thẳng URL → `PageBody data-testid="page-<slug>"` + `PageHeader` chỉ tiêu đề + `<NoAccess backHref="/" backLabel="Back to Today" />` của `@/shared/ui` (module không có trang nào cho ROLE-STAFF nên về Today).
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label(exact)`). Dòng SCR không có nhãn (các bảng và sáu số của SCR-BNK-01) thì dùng nhãn ghi trong bảng dưới và gắn `[ĐỀ XUẤT]`.
- testid theo `CLAUDE.md`: gốc trang `page-<slug>`; dialog `dlg-<slug>` + thân `page-<slug>` do `FormDialog` tự đặt. Select = `select-<slug>-<trường>`, ô còn lại = `input-<slug>-<trường>`. Hàng bảng `data-row="<loại>" data-<khoá>`. Nút đầu trang `<slug>-btn-<hành động>`; `moreTestId="<slug>-btn-more"`.
- **Trạng thái trang giữ trên URL** (đọc và ghi bằng `router.replace`, không đẩy lịch sử): `?account=<bankAccountId>&month=<YYYY-MM>`; trang và dialog cùng đọc. Mặc định "Account" = tài khoản được chọn theo URL, nếu không có thì tài khoản trust đang hoạt động đầu tiên có ngày cắt `[ĐỀ XUẤT]` (BR-FIRM-17 chưa có dữ liệu mặc định); "Month to Reconcile" mặc định = tháng kế tiếp cần đối chiếu.
- Tên tháng luôn tiếng Anh kèm năm ("October 2026") qua `formatMonth("YYYY-MM")` của `@/shared/lib/reconcile`; định dạng tham số của MSG: `{thang}` = tên tháng đó, `{ngay}`, `{ngay_cat}` = `YYYY-MM-DD`, `{so_chenh}` = `formatMoney` có dấu. **MSG có chỗ chèn:** các mã `MSG_BNK_*` có `{khoá}` trong `src/shared/lib/messages.ts` (khoá tiếng Việt: `so_chenh`, `thang`, `ngay_cat`, `loai_giao_dich`, `ngay`) gọi `msg("MSG_BNK_E01", { so_chenh: … })`; `MSG_BNK_E02` có hai biến thể (`MESSAGE_VARIANTS`: tài khoản đã chốt lần nào → biến thể 1, chưa → biến thể 2); mã có `MESSAGE_PARTS` ghép đoạn chữ với giá trị; không viết lại câu.
- **Mở PDF, hộp lý do, lịch sử, audit** dùng đúng bản của Đợt 0 (`plan/_shared.md` §4–5), module không tự dựng:
  - `openSnapshot(snapshotId)` của `@/entities/snap-shot` (toast "Opened <ReportName>", không thấy → `MSG_GLOBAL_E14`);
  - `ReasonDialog` của `@/shared/ui` mở bằng state, ô `input-<slug>-reason`, nút xác nhận `<slug>-btn-confirm`, `tone="danger"` khi xoá mềm; dùng cho xoá mềm dòng lỗi/điều chỉnh và dòng khoản treo mở đầu (BR-BNK-13);
  - `HistoryDialog` với `rows = historyRows(useAuditEntries(), { entity, recordIds, userName })`;
  - `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` sau chốt kỳ, ghi hoặc xoá mềm `BankTransaction`, đặt/bỏ `DateCleared` của dòng mở đầu (BR-BNK-18; entity "BankAccountReconciled", "BankTransaction").
- **Bộ lọc** theo DESIGN §5: chọn tài khoản và tháng cho cả trang (`/bank-reconciliation`, `/bank-reconciliation/history`) là "chọn thực thể cho cả trang" nên đặt ở `PageHeader.children`, không phải `FilterBar`; bảng của module không có bộ lọc ô nào khác.
- **Dialog mở bằng URL** dùng `useDialogParam("bank-reconciliation-adjustment", { clear: [] })`: đóng chỉ bỏ `dialog`, giữ `account`, `month`.
- **Mục ⋯ của hàng** (`RowAction`): toàn module chỉ ROLE-ADMIN nên không cần `isHidden` theo vai; bản ghi sai trạng thái dùng `isDisabled` + `disabledReason`.
- Tiền, ngày theo `formatMoney`/`formatDate`; toast thành công bằng chữ Anh ngắn, giá trị chèn kiểu mẫu (`${month} reconciled`).

### Phân tầng (FSD)
- Trang: `src/pages/bank-reconciliation-month`, `bank-reconciliation-history`, `bank-reconciliation-cut-off`.
- Dialog form (feature, tự dùng `useDialogParam`): `src/features/bank-reconciliation-adjustment`. Hộp "Add Opening Item" của trang cut-off là `FormDialog` mở bằng state, nằm trong slice của trang (`src/pages/bank-reconciliation-cut-off/opening-item-dialog.tsx`), vì không có route riêng.
- Widget: `src/widgets/bank-reconciliation-core` (`useReconcileView(accountId, month)`, `AccountSelect`, `MonthSelect`; `ReasonDialog`, `HistoryDialog`, `NoAccess`, `openSnapshot` lấy từ Đợt 0, không nằm trong core) — **chỉ pages import**; `src/widgets/bank-reconciliation-today` (khối "Months to reconcile"). Feature không import widget hay feature khác.
- **Hàm thuần** (Đợt 0, đã có; chữ ký ở `plan/_shared.md` §2–3): `@/shared/lib/reconcile` (`monthKey`, `monthStart`, `monthEnd`, `addMonths`, `formatMonth`, `nextMonthToReconcile`, `isMonthEnded`, `lastReconciledDate`, `monthsToReconcile`, `computeReconcile`) và `@/shared/lib/trust-balance` (`trustLiabilities`, `receiptState`, `effectiveAmounts`, `transferState`, `transferReversedOn`, `reconcileDepositInputs`). Không tạo file lib và không viết lại công thức. trust-accounting và payments dùng `lastReconciledDate`. Quy tắc P19: dialog nào cần thao tác của feature module khác thì phải là widget; module này không có.
- Route: `app/bank-reconciliation/page.tsx`, `app/bank-reconciliation/history/page.tsx`, `app/bank-reconciliation/cut-off/page.tsx` (re-export).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useBankAccounts`, `updateBankAccount`, `useBankTypes` | danh sách tài khoản trust; ngày cắt `BankAccount.DateTimeStamp` | tài khoản trust: `BankType.SystemCode = "trust"`, `ynIsActive`, chưa xoá |
| `useBankAccountReconcileds`, `createBankAccountReconciled`, `updateBankAccountReconciled` | bản đã chốt | chỉ ghi hai khoá snapshot khi sinh lại báo cáo |
| `useBankTransactions`, `createBankTransaction`, `updateBankTransaction`, `useBankTransactionTypes` | lỗi/điều chỉnh và khoản treo mở đầu | `btt-0001` Adjustment, `btt-0002` Opening outstanding cheque, `btt-0003` Opening outstanding deposit |
| `useClientTrustTransfers`, `updateClientTrustTransfer`, `useClientTrustTransferTypes` | lệnh chi treo, đặt `DateCleared` | hình thức `trust-cheque`, `trust-wire`, `trust-internet-transfer` tính; `trust-internal` không |
| `useDepositTrusts`, `updateDepositTrust`, `useDepositTrustLines` | phiếu nộp trust, đặt `ReconciledDate` | |
| `useClientTrustTransactions`, `updateClientTrustTransaction`, `useClientTrustTransactionTickets`, `useClientTrustTransactionStatuses` | khoản nhận chưa lên phiếu, `trustLiabilities`, cờ `ynCleared` | |
| `useTickets`, `useClients`, `useUsers`, `useOffices` | tên client, POT trên dòng | chỉ đọc |
| `useSnapShots`, `createSnapShot` | PDF giả (`bank-reconcile-monthly`, `bank-reconcile-outstanding`) | |
| `useAuditEntries` | hộp lịch sử | chỉ đọc |
| `useSession()` | vai, user hiện tại | |

### Nav
- `NAV` đã có "Monthly Account Reconciliation" (`id: bank-reconciliation`, `/bank-reconciliation`, nhóm Finance, **chỉ ROLE-ADMIN**); module không thêm mục. `/bank-reconciliation/history` mở bằng "Reconciliations"; `/bank-reconciliation/cut-off` mở bằng ⋯ đầu trang "Cut-off Date" và bằng nút của banner thiếu ngày cắt.

### Quyền theo vai
- ROLE-ADMIN: mọi thứ. ROLE-STAFF: không có mục menu, không có khối Today, mọi trang → `NoAccess`.

### Logic giả (chỉ demo)
Mọi công thức nằm ở lib Đợt 0 (`@/shared/lib/reconcile`, `@/shared/lib/trust-balance`; chữ ký `plan/_shared.md` §2–3), không viết lại. Bảng nối nhu cầu của trang với hàm:

| Nhu cầu | Hàm của lib | Nguồn |
|---|---|---|
| tên tháng, đầu/cuối tháng, tháng kế | `formatMonth(month)` ("October 2026"), `monthKey`, `monthStart`, `monthEnd`, `addMonths` | BR-BNK-04 |
| tháng hợp lệ để chọn, mặc định của "Month to Reconcile" | `nextMonthToReconcile(account, closed[])`, `isMonthEnded(month, today)` | BR-BNK-05 |
| ngày đối chiếu gần nhất (trust và payments dùng) | `lastReconciledDate(account, closed[])`; truyền `ClosedRecord` = `useBankAccountReconcileds()`, `account` = bản ghi `BankAccount` | BR-BNK-15, REQ-BNK-09 |
| khối Today, banner `MSG_BNK_W01` | `monthsToReconcile(trustAccounts, closed[], today)` (người gọi truyền **tài khoản trust**; hàm bỏ tài khoản tắt, xoá, không ngày cắt). Mock hôm nay 2026-11-18: 5 dòng (bka-0003, 0004, 0008 → October 2026; bka-0005, 0006 → August 2026) | BR-BNK-19 |
| sáu số của trang | `computeReconcile({ accountId, month, balanceOnStatement, transfers, deposits, unfiledReceipts, txs, trustLiabilities })` → `{ OutstandingCheques, OutstandingDeposits, BankErrors, ReconciledBalance, TrustLiabilities, DateReconciledFrom, DateReconciledTo, Difference, isBalanced }`; kiểm mock: bka-0003 tháng 2026-09 với 2,283.25 → 80.00 / 1,500.00 / -3.75 / 3,699.50, chênh 0 (bar-0005) | BR-BNK-01…03, 07…09 |
| `TrustLiabilities` truyền vào | `trustLiabilities(entries, entryTickets, accountId, monthEnd(month))` | BR-BNK-03 |

`useReconcileView` (widget core) nối dữ liệu trước khi gọi `computeReconcile` (theo `plan/_shared.md` §3):
- `transfers` = `ClientTrustTransfer & { method: ClientTrustTransferType.SystemCode, reversedOn: transferReversedOn(t, entries, statuses) }`; `method` là giá trị `SystemCode` thật (`trust-cheque`, `trust-wire`, `trust-internet-transfer`, `trust-internal`), truyền thẳng không map;
- `deposits` và `unfiledReceipts`: **không tự dựng** — trải `...reconcileDepositInputs({ entries, entryTickets, statuses, deposits: useDepositTrusts(), accountId, asAt: <cuối tháng> })` của `@/shared/lib/trust-balance` (BR-BNK-08: trạng thái và số tiền tại ngày cuối tháng, lọc theo `TimeStamp` của khoản nhận; `plan/_shared.md` §3); `txs` = `BankTransaction & { type: BankTransactionType.BankTransactionType }`.
`amount` của phiếu theo `reconcileDepositInputs` (BR-BNK-08: trạng thái và số tiền tại ngày cuối tháng).
- **Đánh dấu clear** (REQ-BNK-02, 03; ngày clear luôn = `to` của tháng đang mở, không nhập tay): lệnh chi → `updateClientTrustTransfer(id, { DateCleared: to })`; dòng "Opening outstanding cheque" → `updateBankTransaction(id, { DateCleared: to })`; phiếu nộp → `updateDepositTrust(id, { ReconciledDate: to })` và với mỗi khoản nhận Effective trên phiếu `updateClientTrustTransaction(id, { ynCleared: true, ynClearedByDeposit: true })` nếu trước đó chưa clear (bỏ qua khoản Reversed, Bounced); dòng "Opening outstanding deposit" → `DateCleared`. **Bỏ dấu** đảo ngược; chỉ khi ngày clear hiện có thuộc tháng chưa chốt (ngược lại `MSG_GLOBAL_E07`); bỏ dấu phiếu nộp chỉ trả `ynCleared` về `false` cho khoản có `ynClearedByDeposit`, kiểm CBR-16 từng ticket (cheque trở lại chờ): khả dụng âm → `MSG_GLOBAL_E08` và không ghi.
- **Chốt kỳ** (REQ-BNK-06), thứ tự kiểm dừng ở lỗi đầu tiên: (1) "Balance on Statement" trống → `MSG_BNK_E11`; (2) đã có bản chốt cho tháng → `MSG_BNK_E10`; (3) tháng chưa kết thúc hoặc không ngay sau tháng đã chốt gần nhất → `MSG_BNK_E02`; (4) tài khoản chưa có ngày cắt → `MSG_BNK_E03`; (5) `Difference ≠ 0` → `MSG_BNK_E01` kèm `so_chenh`. Đạt → tính lại rồi `createBankAccountReconciled` (mọi số lưu cứng, `DateReconciledFrom = monthStart`, `DateReconciledTo = to`), `createSnapShot` hai lần (`ReportCode` `bank-reconcile-monthly`, `bank-reconcile-outstanding`) đặt `fkSnapshotReconcileID`, `fkSnapshotOutstandingID`; toast `${month} reconciled` + `logAudit` ("BankAccountReconciled", "Created"); tháng chọn nhảy sang tháng kế tiếp.
- **Khoá sau chốt** (BR-BNK-11): tháng đã chốt: mọi dòng "Adjustment" và dấu clear của tháng đó chỉ đọc; ngày cắt và dòng khoản treo mở đầu khoá từ bản chốt đầu tiên (trừ `DateCleared`).

## Luồng

| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Monthly Account Reconciliation" (ROLE-ADMIN) | mở | `/bank-reconciliation` | — | Cuối tháng, bước 5 |
| Today, khối "Months to reconcile" (ROLE-ADMIN) | bấm link | `/bank-reconciliation?account=<id>` | — | Cuối tháng, bước 5 |
| `/bank-reconciliation` | đổi "Account" hoặc "Month to Reconcile" | cùng trang, cập nhật `?account=&month=` | số tính lại | bước 5 |
| `/bank-reconciliation` | banner thiếu ngày cắt (`MSG_BNK_E03`), nút "Set cut-off date"; ⋯ đầu trang "Cut-off Date" | `/bank-reconciliation/cut-off?account=<id>` | — | Cuối tháng, bước 4 |
| `/bank-reconciliation` | "New Bank Error/Adjustment" (secondary) | `?dialog=bank-reconciliation-adjustment` | Save: toast "Adjustment recorded", đóng, dòng mới ở tab lỗi/điều chỉnh, số tính lại; Cancel: bỏ tham số | bước 6 |
| `/bank-reconciliation` | "Mark Cleared" / "Unmark" ở dòng tab "Outstanding Trust Cheques" hoặc "Outstanding Deposits" | cùng trang | toast "Marked as cleared" / "Mark removed", số tính lại | bước 5 |
| `/bank-reconciliation` | tab "Outstanding Deposits", dòng khoản nhận chưa lên phiếu: link "Create the deposit" (`MSG_BNK_I01`) | `/trust-accounting/deposits?dialog=trust-accounting-deposit` | — | Cuối tháng, bước 2 |
| `/bank-reconciliation` | ⋯ hàng lỗi/điều chỉnh "Delete" | hộp lý do (state) | toast "Adjustment deleted", số tính lại | bước 6 |
| `/bank-reconciliation` | "Reconcile" (primary) | cùng trang | thành công: toast `${month} reconciled`, sang tháng kế; lỗi: banner `MSG_BNK_E01`, `E02`, `E10`, `E11` | bước 7 |
| `/bank-reconciliation` | "Reconciliations" (secondary) | `/bank-reconciliation/history?account=<id>` | — | bước 7 |
| `/bank-reconciliation/history` | breadcrumb "Monthly Account Reconciliation" | `/bank-reconciliation` | — | |
| `/bank-reconciliation/history` | "View/Print Selected Reconciliation Record" (primary) | hộp "Reports" (state) | mở PDF giả từng báo cáo | bước 7 |
| `/bank-reconciliation/history` | "Regenerate Report" | tạo lại PDF giả, ghi khoá | toast "Report regenerated" | |
| `/bank-reconciliation/history` | "View Change History" | hộp lịch sử (state) | đóng | |
| `/bank-reconciliation/cut-off` | "Save" (primary) | `/bank-reconciliation?account=<id>` | toast "Cut-off date saved" | bước 4 |
| `/bank-reconciliation/cut-off` | "Cancel" | `/bank-reconciliation` | — | |
| `/bank-reconciliation/cut-off` | "Add Opening Item" | hộp `bank-reconciliation-opening-item` (state) | Save: toast, đóng | |
| Trust-accounting `?dialog=trust-accounting-opening` (liên kết) | "Set the cut-off date" | `/bank-reconciliation/cut-off` | — | |

## /bank-reconciliation — `page-bank-reconciliation-month` (trang) · nguồn SCR-BNK-01
**Thiết kế**
- **Mục đích:** đối chiếu sổ trust của một tài khoản với sao kê ngân hàng cho một tháng, đánh dấu khoản đã clear, ghi lỗi hay điều chỉnh, rồi chốt kỳ khi số khớp.
- **Phải thấy ngay:** sáu số tính lại mỗi lần đổi: `OutstandingCheques`, `OutstandingDeposits`, `BankErrors`, `ReconciledBalance`, `TrustLiabilities` và số chênh (BR-BNK-01, BR-BNK-02); `MSG_BNK_W01` khi tháng đã kết thúc chưa chốt (BR-BNK-19); khoản nhận chưa lên phiếu hiện chỉ đọc kèm `MSG_BNK_I01` (BR-BNK-12).
- **Trạng thái màn:** tài khoản chưa có ngày cắt → Banner `danger` `MSG_BNK_E03` + nút secondary "Set cut-off date", ẩn sáu số và bảng; tháng chọn chưa kết thúc hoặc không ngay sau bản chốt gần nhất → Banner `danger` `MSG_BNK_E02` (biến thể theo tài khoản đã chốt hay chưa), ẩn bảng, "Reconcile" mờ với lý do "Select a month that can be reconciled."; tháng đã chốt → Banner `MSG_BNK_E10` + nút "View reconciliation" (→ history), các số hiện bản đã lưu, bảng chỉ đọc; "Balance on Statement" trống khi chốt → `MSG_BNK_E11` tại ô; còn chênh → `MSG_BNK_E01` (Banner `danger`, kèm số chênh); bảng không dòng → rỗng ("No outstanding cheques.", "No outstanding deposits.", "No bank errors or adjustments this month."); ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["Reconcile"] · phụ ["New Bank Error/Adjustment", "Reconciliations"] · ⋯ đầu trang ["Cut-off Date"] `[ĐỀ XUẤT]` · ⋯ hàng lỗi/điều chỉnh ["Delete"(danger)] · nguy hiểm ["Delete"] · mờ ["Reconcile"], ["New Bank Error/Adjustment"] khi tháng đã chốt hoặc không hợp lệ — lý do "This month cannot take new changes." (BR-BNK-11).
- **Chế độ:** sửa liền (không `?edit=1`).
- **Bố cục:** `PageBody` · `PageHeader`(title "Monthly Account Reconciliation", primary, secondary, more; `children` = "Account" và "Month to Reconcile": chọn tài khoản và tháng cho cả trang theo DESIGN §5 "Bộ lọc") · `Banner`(MSG_BNK_W01, E03, E02, E10, E01: tối đa hai banner cùng lúc) · `form` một ô "Balance on Statement" (lưới 6 cột, `FieldSpan 2`) · `SummaryStrip`[Reconciled Balance, Trust Liabilities, Difference] · `InfoPanel`(một nhóm "Calculation": Outstanding Cheques, Outstanding Deposits, Bank Errors, dòng chữ công thức) · `Tabs variant="card"`["Outstanding Trust Cheques", "Outstanding Deposits", "Bank Errors and Adjustments"] mỗi tab một `DataTable`, đầu mỗi panel dòng "Total: $…".
**File:** `app/bank-reconciliation/page.tsx` · `src/pages/bank-reconciliation-month/index.tsx` · mount `BankReconciliationAdjustmentDialog` (feature), `ReasonDialog` của `@/shared/ui`.
**Dữ liệu:** `useReconcileView(accountId, month)` trong core gom các hook entities và gọi `computeReconcile` (Logic giả); `Banner` `MSG_BNK_W01` với `thang` = tháng cũ nhất chưa chốt của tài khoản (BR-BNK-19) khi tháng đó đã kết thúc (cảnh báo, không chặn). "Month to Reconcile": mọi tháng đã kết thúc từ tháng chứa ngày cắt; tháng đã chốt có hậu tố " (reconciled)", tháng không hợp lệ hiện theo quy tắc BR-BNK-05 ở trên. Giá trị "Balance on Statement" giữ trong state theo (tài khoản, tháng). Bảng:
- tab "Outstanding Trust Cheques" (`[ĐỀ XUẤT]` gộp "còn treo" và "đã clear trong tháng đang mở" thành một bảng có cột "Status"): lệnh chi (BR-BNK-07) và dòng "Opening outstanding cheque"; hàng có `DateCleared = to` hiện "Cleared" kèm nút "Unmark", hàng còn treo hiện "Outstanding" kèm nút "Mark Cleared"; cột "Voucher #" (`Mono`, 112; dòng mở đầu: "Opening"), "Date" (136), "Payee / Cheque #" (flex), "Amount" (`MoneyCell`, 128), "Status" (Badge Outstanding `warning` / Cleared `open`, 120), "Action" (nút `size="sm"` secondary, 128).
- tab "Outstanding Deposits": phiếu nộp trust (BR-BNK-08) và dòng "Opening outstanding deposit"; cột "Deposit #" (`Mono`, 112), "Date" (136), "Description" (flex; "Cash/Cheque deposit" hoặc "Opening deposit"), "Amount" (128; = `reconcileDepositInputs(...).deposits[i].amount`, chỉ liệt kê phiếu có `amount > 0` tại cuối tháng), "Status" (Outstanding / Reconciled, 120), "Action" (128, "Mark Reconciled"/"Unmark"); khoản nhận chưa lên phiếu: hàng chỉ đọc, "Status" Badge "Not deposited" (`neutral`), "Action" trống và dòng chữ phụ `msg("MSG_BNK_I01")` + link ghost "Create the deposit".
- tab "Bank Errors and Adjustments": `BankTransaction` loại Adjustment chưa xoá có `Date` trong tháng: "Date" (136), "Notes" (flex), "Amount" (`MoneyCell` có dấu: `CreditAmount` dương, `DebitAmount` âm, 128), "Entered By" (160); ⋯ hàng "Delete" (danger, ROLE-ADMIN; chỉ khi tháng chưa chốt).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" | tài khoản trust | `Select` `FieldSpan 2` (tài khoản trust hoạt động) | `select-bank-reconciliation-month-account` | Có | — |
| "Month to Reconcile" | năm, tháng | `Select` `FieldSpan 2` (mục "October 2026"…) | `select-bank-reconciliation-month-month` | Có | `MSG_BNK_E02`, `MSG_BNK_E10` |
| "Balance on Statement" | `BalanceOnStatement` | `NumberField formatOptions={CAD}` `FieldSpan 2`, cho âm | `input-bank-reconciliation-month-balance-on-statement` | Có | VAL-BNK-08 → `MSG_BNK_E11` |
| "Reconciled Balance" `[ĐỀ XUẤT]` | `ReconciledBalance` | ô của `SummaryStrip` (`pnl-bank-reconciliation-month-summary`) | `pnl-bank-reconciliation-month-summary-reconciled-balance` | — | BR-BNK-01 |
| "Trust Liabilities" `[ĐỀ XUẤT]` | `TrustLiabilities` | ô của `SummaryStrip` | `…-summary-trust-liabilities` | — | BR-BNK-03 |
| "Difference" `[ĐỀ XUẤT]` | số chênh | ô của `SummaryStrip`, `tone="danger"` khi ≠ 0, `"success"` khi = 0; không có `hint` (câu hướng dẫn nằm trong `MSG_BNK_E01` khi bấm "Reconcile") | `…-summary-difference` | — | BR-BNK-02 |
| "Outstanding Cheques" `[ĐỀ XUẤT]` | `OutstandingCheques` | `DataField` trong `InfoPanel` nhóm "Calculation" | `pnl-bank-reconciliation-month-figures-calculation` | — | BR-BNK-07 |
| "Outstanding Deposits" `[ĐỀ XUẤT]` | `OutstandingDeposits` | `DataField` như trên | (cùng nhóm) | — | BR-BNK-08 |
| "Bank Errors" `[ĐỀ XUẤT]` | `BankErrors` | `DataField` như trên | (cùng nhóm) | — | BR-BNK-09 |
| "Outstanding Trust Cheques" `[ĐỀ XUẤT]` | lệnh chi trust và cheque mở đầu | `Tab count` + `DataTable aria-label="Outstanding Trust Cheques"` | `bank-reconciliation-month-tab-cheques`; `tbl-bank-reconciliation-month-cheques`; `data-row="trust-cheque" data-voucher` | — | REQ-BNK-02 |
| "Outstanding Deposits" `[ĐỀ XUẤT]` | phiếu nộp trust và khoản nộp mở đầu | `Tab count` + `DataTable aria-label="Outstanding Deposits list"` (khác nhãn ô `InfoPanel` và tên tab để `get_by_label` không trùng) | `bank-reconciliation-month-tab-deposits`; `tbl-bank-reconciliation-month-deposits`; `data-row="trust-deposit" data-deposit-number` | — | REQ-BNK-03, `MSG_BNK_I01` |
| "Bank Errors and Adjustments" `[ĐỀ XUẤT]` | lỗi/điều chỉnh trong tháng | `Tab count` + `DataTable aria-label="Bank Errors and Adjustments"` | `bank-reconciliation-month-tab-errors`; `tbl-bank-reconciliation-month-errors`; `data-row="bank-adjustment" data-transaction-id` | — | REQ-BNK-04, REQ-BNK-05 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Reconcile" (`bank-reconciliation-month-btn-reconcile`, primary) | mờ khi tháng không hợp lệ hoặc đã chốt, lý do "This month cannot be reconciled."; ngoài ra luôn bấm được | chốt theo Logic giả "Chốt kỳ" | `MSG_BNK_E11`, `MSG_BNK_E10`, `MSG_BNK_E02`, `MSG_BNK_E03`, `MSG_BNK_E01`; thành công toast "<tháng> reconciled" |
| "New Bank Error/Adjustment" (`bank-reconciliation-month-btn-new-adjustment`, secondary) | mờ khi tháng đã chốt hoặc không hợp lệ, lý do "This month cannot take new changes." | `?dialog=bank-reconciliation-adjustment` | — |
| "Reconciliations" (`bank-reconciliation-month-btn-reconciliations`, secondary) | luôn | `/bank-reconciliation/history?account=<id>` | — |
| ⋯ đầu trang "Cut-off Date" (`bank-reconciliation-month-btn-cut-off`) `[ĐỀ XUẤT]` | luôn | `/bank-reconciliation/cut-off?account=<id>` | — |
| "Mark Cleared" / "Unmark" (`bank-reconciliation-month-btn-mark-<id>`) | tháng chưa chốt; khoản chưa lên phiếu: không có nút | đặt hoặc bỏ dấu (Logic giả "Đánh dấu clear") | `MSG_GLOBAL_E07`, `MSG_GLOBAL_E08`, `MSG_GLOBAL_E22` (khoản đã đảo/NSF) |
| ⋯ hàng lỗi/điều chỉnh "Delete" (`bank-reconciliation-month-btn-delete`, danger) | mờ khi tháng đã chốt, `disabledReason` = `msg("MSG_GLOBAL_E07")` (BR-BNK-11) | `ReasonDialog` `tone="danger"` slug `bank-reconciliation-delete-adjustment` (nút `…-btn-confirm`) → `ynDeleted true` + `logAudit` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E07` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn"; tháng đã chốt: mọi nút ghi mờ hoặc ẩn, bảng chỉ đọc.

## /bank-reconciliation?dialog=bank-reconciliation-adjustment — `page-bank-reconciliation-adjustment` (dialog trên `/bank-reconciliation`) · nguồn SCR-BNK-02
**Thiết kế**
- **Mục đích:** ghi lỗi hoặc điều chỉnh của ngân hàng trong tháng đang đối chiếu (REQ-BNK-04). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** tài khoản (chỉ đọc), hướng dẫn dấu của số tiền.
- **Trạng thái màn:** ngày ngoài tháng đang đối chiếu (từ ngày muộn hơn trong hai ngày: ngày 1 của tháng và ngày cắt, tới `DateReconciledTo`) → `MSG_BNK_E04`; thiếu số hoặc bằng 0 → `MSG_BNK_E05`; thiếu ngày → `MSG_BNK_E06`; thiếu lý do → `MSG_BNK_E07`; dialog đọc `?account=&month=` từ URL, thiếu hoặc tháng đã chốt thì đóng ngay và báo `MSG_GLOBAL_E07`.
- **Nút:** chính ["Save"] · phụ ["Cancel"].
- **Chế độ:** —
- **Bố cục:** `FormDialog size="md" slug="bank-reconciliation-adjustment" title="Bank Error/Adjustment"` · một `FormSection title="Adjustment"`; mỗi lỗi hiện tại ô bằng `error` (chữ của MSG) và cả trong tóm tắt.
**File:** `src/features/bank-reconciliation-adjustment/index.tsx` · mount trong `src/pages/bank-reconciliation-month/index.tsx`.
**Dữ liệu:** lưu `createBankTransaction` loại `btt-0001` (Adjustment): số dương → `CreditAmount`, số âm → `DebitAmount` = trị tuyệt đối, cột còn lại 0; `DateTimeStamp` bây giờ; `fkUserID` user hiện tại; `Notes` = lý do; `ynDeleted false`; ghi audit một dòng (BR-BNK-18, không cần mô phỏng).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" | tài khoản của SCR-BNK-01 | `ReadOnlyField` `FieldSpan 6` | — | — | — |
| "Date of Adjustment" | `Date` | `DatePicker` `FieldSpan 3`, mặc định ngày cuối tháng đang đối chiếu (hoặc hôm nay nếu thuộc tháng) | `input-bank-reconciliation-adjustment-date` | Có | VAL-BNK-02 → `MSG_BNK_E06`; VAL-BNK-03 → `MSG_BNK_E04` |
| "Amount of Adjustment" | số tiền có dấu | `NumberField formatOptions={CAD}` cho phép số âm `FieldSpan 3`; `description` "Positive: money returned to trust. Negative: money taken out of trust." | `input-bank-reconciliation-adjustment-amount` | Có | VAL-BNK-01 → `MSG_BNK_E05` |
| "Reason for Adjustment" | `Notes` | `TextField multiline maxLength 200` `FieldSpan 6` | `input-bank-reconciliation-adjustment-reason` | Có | VAL-BNK-04 → `MSG_BNK_E07` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`bank-reconciliation-adjustment-btn-save`) | luôn | kiểm VAL-BNK-01…04 → lưu → đóng | `toast.success("Adjustment recorded")`; lỗi `MSG_BNK_E04`…`E07` |
| "Cancel" (`bank-reconciliation-adjustment-btn-cancel`) | luôn | đóng, bỏ `dialog` (giữ `account`, `month`) | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /bank-reconciliation/history — `page-bank-reconciliation-history` (trang) · nguồn SCR-BNK-03
**Thiết kế**
- **Mục đích:** tra các bản đối chiếu đã chốt của một tài khoản trust, mở lại báo cáo và lịch sử thay đổi.
- **Phải thấy ngay:** mỗi bản đã chốt, mới nhất trước: tháng, `BalanceOnStatement`, `OutstandingCheques`, `OutstandingDeposits`, `BankErrors`, `ReconciledBalance`, `TrustLiabilities`, báo cáo đã lưu hay chưa.
- **Trạng thái màn:** tài khoản chưa chốt tháng nào → "No months have been reconciled for this account." (danh sách rỗng, nút "View/Print Selected Reconciliation Record" mờ); báo cáo không mở được → `MSG_GLOBAL_E14`, giữ danh sách; bản chốt chưa có báo cáo đã lưu → hàng hiện Badge "Not saved" và mục "Regenerate Report" (REQ-BNK-07/ALT-1); ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["View/Print Selected Reconciliation Record"] · phụ ["Regenerate Report", "View Change History"] · ⋯ hàng ["Open Reports", "Regenerate Report", "View Change History"] · nguy hiểm — · mờ ["View/Print Selected Reconciliation Record"] khi không có đúng một hàng được chọn, lý do "Select one reconciliation first."
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs "Monthly Account Reconciliation" › "Reconciliations", title "Reconciliations", primary, secondary) `children` = "Account" (chọn tài khoản cho cả trang) · `DataTable fillHeight` `selectionMode="multiple"` (nền chưa có chọn đơn; chỉ xử lý khi đúng một hàng được chọn, nút chính mờ khi chọn nhiều hay không chọn); bấm cả hàng = chọn/bỏ chọn hàng đó (`onRowAction` đổi `selectedKeys` về đúng hàng đó).
**File:** `app/bank-reconciliation/history/page.tsx` · `src/pages/bank-reconciliation-history/index.tsx` · hộp "Reports" (`Dialog size="md"` state, `bank-reconciliation-reports`) trong cùng slice.
**Dữ liệu:** `useBankAccountReconcileds()` lọc `fkBankAccountID`, sắp `DateReconciledTo` giảm dần; "Month" = `formatMonth(monthKey(DateReconciledFrom))`; "Reports" = Badge "Saved" (`open`) khi cả hai `fkSnapshotReconcileID` và `fkSnapshotOutstandingID` có giá trị, ngược lại "Not saved" (`warning`; mock: bar-0006 của bka-0004). Hộp "Reports": ba hàng "Reconciliation Report" (DOC-BNK-01, `fkSnapshotReconcileID`), "Outstanding Report" (DOC-BNK-02, `fkSnapshotOutstandingID`), "Reconciliation Listing" (DOC-BNK-03, **sinh lại khi mở**, tính tại `DateReconciledTo`, có khối "Trust shortfall" liệt kê ticket có `book < 0` tại ngày đó, không có thì "None"), mỗi hàng nút "Open" (`openSnapshot`; DOC-BNK-03 `toast.info("Reconciliation Listing generated")`). "Regenerate Report": chỉ cho DOC-BNK-01/02 thiếu khoá: `createSnapShot` rồi `updateBankAccountReconciled` ghi khoá, **các số không đổi**.
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" | lọc tài khoản | `Select` trong `PageHeader.children` (tài khoản trust có hoặc chưa có bản chốt) | `select-bank-reconciliation-history-account` | Có | — |
| "Reconciliations" `[ĐỀ XUẤT]` | các bản đã chốt | `DataTable aria-label="Reconciliations"`: "Month" (136), "Balance on Statement" (112, `MoneyCell`), "Outstanding Cheques" (112), "Outstanding Deposits" (112), "Bank Errors" (112, có dấu), "Reconciled Balance" (112), "Trust Liabilities" (112), "Reports" (Badge, 112) | `tbl-bank-reconciliation-history-records`; `data-row="reconciliation" data-month` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View/Print Selected Reconciliation Record" (`bank-reconciliation-history-btn-view-print`, primary) | mờ khi không có đúng một hàng chọn, lý do "Select one reconciliation first." | mở hộp "Reports" | `MSG_GLOBAL_E14` |
| "Regenerate Report" (`bank-reconciliation-history-btn-regenerate`, secondary; cũng ở ⋯ hàng) | hàng chọn có `fkSnapshotReconcileID` hoặc `fkSnapshotOutstandingID` trống; ẩn nếu không | sinh lại PDF giả, ghi khoá | `toast.success("Report regenerated")`, `MSG_GLOBAL_E14` |
| "View Change History" (`bank-reconciliation-history-btn-history`, secondary; cũng ở ⋯ hàng) | đúng một hàng chọn (mờ nếu không, lý do "Select one reconciliation first.") | hộp lịch sử (`EntityName` "BankAccountReconciled") | — |
| ⋯ hàng "Open Reports" (`bank-reconciliation-history-btn-open-reports`) | luôn | hộp "Reports" của hàng đó | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /bank-reconciliation/cut-off — `page-bank-reconciliation-cut-off` (trang) · nguồn SCR-BNK-04
**Thiết kế**
- **Mục đích:** nhập ngày cắt (go-live) của tài khoản trust và các khoản treo mở đầu của hệ cũ (REQ-BNK-08). SCR không có dòng Mục đích: `[ĐỀ XUẤT]` lấy từ REQ.
- **Phải thấy ngay:** ngày cắt hiện tại, danh sách khoản treo mở đầu (loại, ngày, số cheque, số tiền, ghi chú).
- **Trạng thái màn:** ngày cắt trống → `MSG_BNK_E03` (khi lưu); ngày sau hôm nay → `MSG_BNK_E13`; ngày muộn hơn giao dịch trust sớm nhất của tài khoản hoặc còn bút toán `trust-opening` Effective → `msg("MSG_BNK_E12", { loai_giao_dich, ngay })` ("Opening balance" với ngày cắt hiện tại; "Adjustment"; hoặc loại giao dịch trust sớm nhất); ngày không sau mọi khoản treo mở đầu → `msg("MSG_BNK_E08", { ngay_cat })`; sau khi có bản chốt đầu tiên: ngày cắt và bảng khoá, `Banner` info "The cut-off date is locked because this account already has a reconciled month." (BR-BNK-11); danh sách rỗng → "No opening items." ; ROLE-STAFF → `NoAccess`.
- **Nút:** chính ["Save"] · phụ ["Cancel"] · "Add Opening Item" (secondary trong khối bảng, mờ khi đã khoá, lý do "Locked after the first reconciliation.").
- **Chế độ:** sửa liền (`FormPage`).
- **Bố cục:** `FormPage slug="bank-reconciliation-cut-off" title="Cut-off Date and Opening Items"` (breadcrumbs "Monthly Account Reconciliation" › "Cut-off Date"; Save ở chân form là primary, Cancel) · `FormSection title="Account"` ("Account", "Date Last Reconciled") · `FormSection title="Opening outstanding items"` (nút "Add Opening Item" + `DataTable`).
**File:** `app/bank-reconciliation/cut-off/page.tsx` · `src/pages/bank-reconciliation-cut-off/index.tsx` (+ `opening-item-dialog.tsx`) · `ReasonDialog` của `@/shared/ui`.
**Dữ liệu:** `?account=<id>` chọn sẵn tài khoản; "Date Last Reconciled" = `BankAccount.DateTimeStamp` (lưu bằng `updateBankAccount`, firm-setup sở hữu — D-BNK-44); `description` "Choose the first day of a month." (D-BNK-20); hàng khoản treo mở đầu = `BankTransaction` loại `btt-0002`, `btt-0003` chưa xoá của tài khoản; cột "Type" ("Opening outstanding cheque", "Opening outstanding deposit"; flex), "Date" (136), "Cheque #" (120), "Amount" (`MoneyCell`, 128; cheque từ `DebitAmount`, deposit từ `CreditAmount`), "Notes" (flex); ⋯ hàng "Delete" (danger, kèm lý do; hiện khi chưa khoá). Lưu: kiểm VAL-BNK-09, VAL-BNK-10, VAL-BNK-11 theo thứ tự `MSG_BNK_E03`, `E13`, `E12`, `E08`; giao dịch trust sớm nhất = nhỏ nhất trong `TimeStamp` khoản nhận (không tính `trust-opening`), `ClientTrustTransfer.Date`, `DepositTrust.Date` của tài khoản. Hộp "Add Opening Item" (`FormDialog size="md" slug="bank-reconciliation-opening-item"`): "Type" `Select`, "Date" `DatePicker` (trước ngày cắt, `MSG_BNK_E08`), "Cheque #" `TextField` (bắt buộc với loại cheque, không trùng dòng cheque mở đầu chưa xoá cùng tài khoản, `MSG_BNK_E09`), "Amount" `NumberField` (> 0, `MSG_GLOBAL_E23`), "Notes" `TextField` (testid `input-bank-reconciliation-opening-item-type|date|cheque-number|amount|notes`; `[ĐỀ XUẤT]` vì SCR chỉ liệt kê cột).
**Trường** (đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account" | tài khoản trust | `Select` `FieldSpan 3` | `select-bank-reconciliation-cut-off-account` | Có | — |
| "Date Last Reconciled" | `BankAccount.DateTimeStamp` | `DatePicker` `FieldSpan 3`, chỉ đọc khi đã khoá, `description` "Choose the first day of a month." | `input-bank-reconciliation-cut-off-date` | Có | VAL-BNK-09/10/11 → `MSG_BNK_E03`, `E13`, `E12`, `E08` |
| "Opening outstanding items" `[ĐỀ XUẤT]` | khoản treo mở đầu | `DataTable aria-label="Opening outstanding items"` | `tbl-bank-reconciliation-cut-off-items`; `data-row="opening-item" data-transaction-id` | Không | VAL-BNK-05…07 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`bank-reconciliation-cut-off-btn-save`, primary ở chân form) | mờ khi đã khoá, lý do "Locked after the first reconciliation." | kiểm → lưu ngày cắt → `/bank-reconciliation?account=<id>` | toast "Cut-off date saved"; `MSG_BNK_E03`, `E13`, `E12`, `E08` |
| "Cancel" (`bank-reconciliation-cut-off-btn-cancel`) | luôn | `/bank-reconciliation` | — |
| "Add Opening Item" (`bank-reconciliation-cut-off-btn-add-item`, secondary) | mờ khi đã khoá hoặc chưa có ngày cắt, lý do "Set the cut-off date first." | mở hộp state | `MSG_BNK_E08`, `MSG_BNK_E09`, `MSG_GLOBAL_E23` |
| ⋯ hàng "Delete" (`bank-reconciliation-cut-off-btn-delete`, danger) | mờ khi đã khoá, `disabledReason` "Locked after the first reconciliation." (BR-BNK-11) | `ReasonDialog` `tone="danger"` slug `bank-reconciliation-delete-opening-item` → `ynDeleted true` + `logAudit` | `MSG_GLOBAL_E13`, `MSG_GLOBAL_E07` |
**Rỗng / lỗi / chỉ xem:** như trên.

## Trang đầu
**Khối "Months to reconcile"** — id trong `TODAY`: `months-to-reconcile`; `source`: "REQ-BNK-01, BR-BNK-04, BR-BNK-05, BR-BNK-19"; `roles: ["ROLE-ADMIN"]`; widget `src/widgets/bank-reconciliation-today` (`TodayCard data-testid="card-months-to-reconcile"`).
- Tiêu đề "Months to reconcile"; số đếm = số tài khoản trust có tháng kế tiếp đã qua hết mà chưa chốt (`monthsToReconcile`, Logic giả); `tone="warning"` khi > 0, `"default"` khi 0.
- Dòng: tối đa 5 `TodayLine`, tháng cũ nhất trước: chữ chính = `AccountName`, `aside` = tên tháng ("October 2026"). Count 0 → một `TodayLine` "Every trust account is up to date."
- Link: `href="/bank-reconciliation"` (khi có đúng một tài khoản: thêm `?account=<id>`), `linkLabel="Open reconciliation"` (testid `card-months-to-reconcile-link`).
- Đăng ký thêm một phần tử ở `src/pages/home/today.ts`. Với mock: số đếm 5 (October 2026: bka-0003, bka-0004, bka-0008; August 2026: bka-0005, bka-0006).

## Tìm toàn cục
Không có.

## Đợt 1
`/bank-reconciliation` và `/bank-reconciliation/history`: dựng trước, chờ người dùng duyệt ảnh. Dùng `@/shared/lib/reconcile` và `@/shared/lib/trust-balance`.

## Đề xuất cho spec
- `[ĐỀ XUẤT]` Nhãn cho sáu số và ba bảng của SCR-BNK-01 (SCR liệt kê thành phần nhưng không đặt nhãn): "Reconciled Balance", "Trust Liabilities", "Difference", "Outstanding Cheques", "Outstanding Deposits", "Bank Errors", tab "Outstanding Trust Cheques", "Outstanding Deposits", "Bank Errors and Adjustments".
- `[ĐỀ XUẤT]` Gộp bảng "còn treo" và "đã clear trong tháng đang mở" của hai loại khoản thành một bảng mỗi loại có cột "Status" và nút "Mark Cleared"/"Unmark" (SCR-BNK-01 nêu bốn bảng riêng).
- `[ĐỀ XUẤT]` Trang giữ lựa chọn trên URL (`?account=&month=`) để dialog điều chỉnh và khối Today dẫn đúng tài khoản.
- `[ĐỀ XUẤT]` "Cut-off Date" ở ⋯ đầu trang (SCR-BNK-04 chỉ nói vào từ SCR-BNK-01 khi thiếu ngày cắt hoặc từ menu tài chính); hộp "Add Opening Item" và nhãn các ô của nó.
- `[ĐỀ XUẤT]` Tài khoản mặc định của trang là tài khoản trust hoạt động đầu tiên có ngày cắt.
