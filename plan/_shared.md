# Đợt 0 — phần dùng chung giữa các module (API)

Tài liệu cho người viết plan module và builder. Mỗi việc dưới đây có **đúng một cách** làm; plan module ghi "dùng X của Đợt 0" thay vì tự mô tả lại. Luật bố cục và chọn component ở `DESIGN.md` §5–§6; file này là chữ ký, kiểu, ví dụ gọi và nguồn spec.

Kiểm bằng số thật: `node --experimental-strip-types ../.superpowers/sdd/2026-11-17-otd-prototype-v4/dot0-money-check.mjs` (chạy từ `prototype/`), 64 phép so với mock; mọi ngày kỳ vọng dựng bằng `mo(k, ngày)` như mock nên xanh ở mọi ngày chạy.

| Việc | Dùng | Import |
|---|---|---|
| Mọi số tiền của dòng phí, chi phí, ticket, Case, invoice | hàm của `ticket-money` | `@/shared/lib/ticket-money` |
| Phát hành invoice (tay, khi trả tiền, khi trả bằng trust, sau auto-bill) | `planInvoiceIssue` rồi `create*`/`update*` | `@/shared/lib/ticket-money` |
| Dòng auto-bill khi Complete task, dòng phí lần ra toà | `planAutoBillLine`, `planAppearanceFee` | `@/shared/lib/ticket-money` |
| Số dư trust, trạng thái khoản nhận và lệnh chi | hàm của `trust-balance` | `@/shared/lib/trust-balance` |
| Tháng, ngày đối chiếu, sáu số đối chiếu | hàm của `reconcile` | `@/shared/lib/reconcile` |
| Ghi audit | `logAudit` | `@/entities/audit-entry` |
| Dòng cho bảng lịch sử | `historyRows` | `@/entities/audit-entry` |
| Mở PDF đã lưu | `openSnapshot` | `@/entities/snap-shot` |
| Hộp xác nhận có lý do | `ReasonDialog` | `@/shared/ui` |
| Lịch sử thay đổi | `HistoryDialog`, `HistoryTable` | `@/shared/ui` |
| Trang vai không có quyền | `NoAccess` | `@/shared/ui` |
| Hàng lọc từ hai ô trở lên | `FilterBar` | `@/shared/ui` |
| Mục ⋯ mờ theo trạng thái | `RowAction.isDisabled` + `disabledReason` | `@/shared/ui` (DataTable) |
| Nút Delete đổi chữ | `deleteLabel` của `FormDialog`/`FormPage`/`FormFooter` | `@/shared/ui` |
| Dialog mở bằng URL | `useDialogParam(slug, { clear })` | `@/shared/lib/use-dialog-param` |

Phân tầng: ba file `shared/lib` là hàm thuần, không import `@/entities`; trang, widget và feature lấy mảng bằng hook rồi truyền vào. Kiểu đầu vào là kiểu cấu trúc với tên trường của `data.md`, nên truyền thẳng bản ghi entity (không map). Hàm ghi dùng chung (`logAudit`, `openSnapshot`) nằm ở entity slice nên mọi tầng gọi được. Không còn `ReasonDialog`, `HistoryDialog`, `NoAccess`, `openSnapshot`, `receiptState`, `issue-invoice.ts` riêng trong widget `*-core` hay feature của module.

---

## 1. `@/shared/lib/ticket-money`

Nguồn: REQ-BIL-03, 04, 06, 07, 09; BR-BIL-01, 03, 08, 09, 10, 11, 15, 17, 18, 21; CBR-14, CBR-22; BR-CASE-13; D-GLOBAL-46, D-CASE-66.

### Kiểu đầu vào (truyền bản ghi entity)

```ts
interface FeeLine   { id; fkTicketID; fkInvoiceID?; SubTotal; Total?; TotalPaid; WriteOffAmount; ynDeleted }   // TicketBillable
interface CapLine extends FeeLine { DateCompleted; TimeEntered; fkTaxRateID }                              // TicketBillable
interface CostLine  { id; fkTicketID; fkInvoiceID?; Amount; Balance; WriteOffAmount; ynDeleted }           // Cost
interface IssueCostLine extends CostLine { fkTaxRateID }                                                    // Cost
interface TaxRateRef { id; TaxRate /* % */; DateEffective; SystemCode?; ynIsActive; ynDeleted }            // TaxRate
interface InvoiceRef { id; Status }                                                                         // Invoice
interface CapCase   { FeeTotal?; ynDisableCappedBilling }                                                   // Case
```

### Một dòng

| Chữ ký | Trả | Ghi |
|---|---|---|
| `roundHalfEven(x: number): number` | số | làm tròn cent, nửa về chẵn (CBR-14) |
| `lineTax(rate, qty, taxPercent): number` | số | `round(rate × qty × p / 100)`, làm tròn một lần (BR-BIL-03) |
| `lineSubTotal(rate, qty, taxPercent): number` | số | `round(rate × qty) + lineTax` = `TicketBillable.SubTotal` (thành tiền làm tròn cent vì tiền lưu theo cent, CBR-14) |
| `lineTaxRateFor(ticketTaxRateId, date, taxRates, defaultTaxRateId): TaxRateRef \| undefined` | thuế suất | thuế của ticket còn hiệu lực tại `date`; ticket mang `mixed` lấy `ProgramSettings.fkTaxRateID` nếu đang hoạt động và hiệu lực; `undefined` → `MSG_GLOBAL_E16` (BR-FIRM-15, 16) |
| `isInvoiced(line): boolean` | cờ | có `fkInvoiceID` |
| `isBeforeCap(line: FeeLine): boolean` | cờ | dòng phí chưa xoá, chưa lên invoice = cờ "chưa áp giảm CAP" (nhãn "Not yet capped", D-CASE-66) |
| `feeAmount(line: FeeLine): number` | số | Invoiced `Total`, Uninvoiced `SubTotal`, xoá mềm 0 |
| `feeOwing(line: FeeLine): number` | số | `feeAmount − TotalPaid − WriteOffAmount`; xoá mềm 0 (BR-BIL-17) |
| `costOwing(cost: CostLine): number` | số | `Balance`; xoá mềm 0 |
| `costPaid(cost: CostLine): number` | số | `Amount − Balance − WriteOffAmount` (D-BIL-42) |

### Một ticket — **người gọi lọc theo `fkTicketID` trước**

Dòng xoá mềm tự bỏ. Truyền dòng của nhiều ticket thì hàm **ném lỗi** (dùng `owingByTicket` hoặc `caseMoney`).

| Chữ ký | Trả |
|---|---|
| `ticketOwing(fees: FeeLine[], costs: CostLine[]): number` | Σ `feeOwing` + Σ `costOwing` (REQ-BIL-09) |
| `ticketPaid(fees, costs): number` | Σ `TotalPaid` + Σ `costPaid` |
| `ticketWriteOff(fees, costs): number` | Σ `WriteOffAmount` của cả hai |
| `ticketFee(fees, costs): number` | Σ `feeAmount` + Σ `Cost.Amount`. **Không gồm chi phí:** `ticketFee(fees, [])` ("Total Fee (Client)" của subcontracting, DOC-SUB-02) |

```ts
const fees = useTicketBillables().filter((l) => l.fkTicketID === ticketId);
const costs = useCosts().filter((c) => c.fkTicketID === ticketId);
const owing = ticketOwing(fees, costs);          // tkt-0002 → 150.5
const notYetCapped = fees.some(isBeforeCap);     // nhãn "Not yet capped" cạnh số
```

### Nhiều ticket, Case, invoice — **hàm tự lọc**, truyền mọi dòng

| Chữ ký | Trả |
|---|---|
| `owingByTicket(fees, costs): Map<ticketId, number>` | số còn nợ theo từng ticket |
| `caseMoney(feeTotal: number \| undefined, ticketIds: string[], fees, costs, trust: Map<ticketId, { available }>): CaseMoney` | `{ feeTotal, inTrust, owing, beforeCap }` |
| `caseIssuedTotal(ticketIds, fees, invoices): number` | mốc CAP: Σ `Total` dòng phí chưa xoá trên invoice Issued của mọi ticket của Case (BR-BIL-09 bước 1) |
| `invoiceTotal(invoice, fees, costs): number \| undefined` | Σ `Total` dòng phí + Σ `Amount` chi phí của invoice; Void → `undefined` (BR-BIL-15, 11) |

`CaseMoney`: `feeTotal` = "Total Fee" (`Case.FeeTotal`); `inTrust` = "Amount in Trust" = Σ số **khả dụng** theo ticket (D-GLOBAL-46, D-CASE-78); `owing` = "Balance Owing" (REQ-BIL-09, gồm chi phí); `beforeCap` = còn dòng "Not yet capped".

```ts
// Tổng quan Case, danh sách Case, Work Sheet (cases); Incoming report (subcontracting)
const tickets = useTickets();
const trust = useTrustBalances();                          // đoạn chuẩn ở mục 2
const ticketIds = tickets.filter((t) => t.fkTicketFileNumberID === kase.id && !t.ynDeleted).map((t) => t.id);
const m = caseMoney(kase.FeeTotal, ticketIds, useTicketBillables(), useCosts(), trust);
// case-24117 → { feeTotal: 1356, inTrust: 750, owing: 428.5, beforeCap: false }
```

### Giảm CAP

`capDiscount(lines: CapLine[], capCase: CapCase, issuedTotal: number, taxRates: TaxRateRef[]): CapResult[]`

- `CapResult = { id, DiscountAmount, Total, TaxReal }`, **một phần tử cho mỗi dòng phí**, theo thứ tự BR-BIL-09 (DateCompleted, TimeEntered, id); tên trường của `TicketBillable`, rải thẳng vào `updateTicketBillable`.
- Không CAP khi `ynDisableCappedBilling` hoặc `FeeTotal` trống: `Total = SubTotal`. Còn lại: phần còn lại = CAP − `issuedTotal`, mỗi dòng `Total = max(0, min(SubTotal, còn lại))`, `TaxReal = round(Total × p / (100 + p))`.
- Cũng là **số tính thử** của REQ-BIL-07 (payments, trust trước khi trả): `capDiscount(dòng Uninvoiced đã chọn, kase, caseIssuedTotal(...), taxRates)`; kiểm số trả theo `Total` này.
- Kiểm: ví dụ BR-BIL-09 (CAP 395.50, mốc 344.65, Sub Total 113.00) → Total 50.85, giảm 62.15, thuế 5.85; hai dòng đã giảm trong mock (tbl-0035, tbl-0043) tính lại khớp.

### Phát hành invoice (X4)

`planInvoiceIssue(input: PlanInvoiceIssueInput): InvoiceIssuePlan | InvoiceIssueError`

```ts
interface PlanInvoiceIssueInput {
  ticket: { id; fkOfficeLocationID };         // Ticket; office của invoice (REQ-CASE-27)
  fees: CapLine[];                            // dòng phí Uninvoiced đã chọn, cùng ticket
  costs: IssueCostLine[];                     // chi phí Uninvoiced đã chọn, cùng ticket
  capCase: CapCase;                           // Case của ticket
  issuedTotal: number;                        // caseIssuedTotal(ticketIds của Case, mọi dòng phí, mọi invoice)
  taxRates: TaxRateRef[];
  nextInvoiceNumber: () => number | undefined; // () => issueNumber("invoice"); chỉ gọi khi mọi kiểm đã qua
  userId: string;                             // người phát hành
  now: Date;
}
// lỗi: { error: "MSG_GLOBAL_E25" | "MSG_GLOBAL_E05" | "MSG_BIL_E07" | "MSG_GLOBAL_E15", lineIds }
// được: { invoiceNumber, snapshot, invoice, feeUpdates: CapResult[], costIds, totals }
// totals = { feesSubTotal, discount ("Balance adjustment for block fee"), fees, taxIncluded ("Tax amount included"), disbursements, total }
```

Thứ tự kiểm (dừng ở lỗi đầu): không chọn dòng → `MSG_GLOBAL_E25` (BR-BIL-08); dòng đã lên invoice, đã xoá hoặc khác ticket → `MSG_GLOBAL_E05` (BR-BIL-10); dòng mang thuế `mixed` → `MSG_BIL_E07` (BR-BIL-21); dãy số chưa có số bắt đầu → `MSG_GLOBAL_E15`. Lỗi thì **không lấy số**, không ghi gì.

Nơi gọi (billing "Invoice Selected", payments khi trả dòng Uninvoiced, trust khi trả phí bằng trust, tasks/cases sau auto-bill) chỉ viết đúng đoạn này:

```ts
const plan = planInvoiceIssue({
  ticket,
  fees: fees.filter((l) => selected.has(l.id)),
  costs: costs.filter((c) => selected.has(c.id)),
  capCase: kase,
  issuedTotal: caseIssuedTotal(caseTicketIds, fees, invoices),
  taxRates,
  nextInvoiceNumber: () => issueNumber("invoice"),
  userId: session.id,
  now: new Date(),
});
if (plan.error) { toast.error(msg(plan.error)); return; }
const snap = createSnapShot(plan.snapshot);
const inv = createInvoice({ ...plan.invoice, fkSnapshotID: snap.id });
for (const { id, ...cap } of plan.feeUpdates) updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
for (const id of plan.costIds) updateCost(id, { fkInvoiceID: inv.id });
toast.success(`Invoice ${plan.invoiceNumber} issued`);
openSnapshot(snap.id);
```

`plan.snapshot`: `ReportName "Invoice <số>"`, `ReportCode "invoice"`, `FileNameFull "invoice-<số>.pdf"` (khớp mock). `plan.invoice`: `Status "Issued"`, `InvoiceDate` hôm nay, `fkOfficeID = Ticket.fkOfficeLocationID`. Trong giao dịch trả (BR-BIL-12) bên gọi phát hành trước, rồi phân bổ theo `plan.feeUpdates[].Total`.

### Auto-bill và phí lần ra toà (X3)

Cả hai trả `BillLineResult = { draft: FeeLineDraft } | { draft: null; reason }`. `FeeLineDraft` là `TicketBillable` mới đủ trường cho `createTicketBillable(draft)`. Lý do:

| `reason` | Khi | Người dùng thấy |
|---|---|---|
| `"no-item"` | mô tả task không gắn BillableItem, hoặc `FlatRate = 0` (BR-BIL-01, EC-BIL-05) | không gì |
| `"already-billed"` | task đã có dòng chưa xoá (CBR-22) | không gì |
| `"no-config"` | không có AutoBilling cho mã, hoặc `FlatRate = 0` (REQ-BIL-04 ALT-1, D-BIL-43) | cases báo theo BR-CASE-13 |
| `"invalid-tax"` | không có thuế suất hợp lệ (ERR-1) | `toast.error(msg("MSG_GLOBAL_E16"))` |

```ts
interface LineContext { items: BillableItem[]; taxRates; defaultTaxRateId /* ProgramSettings.fkTaxRateID */; rateTypes; now: Date }

planAutoBillLine({ ...ctx, task /* CaseTask vừa Complete */, ticket, descriptions /* CaseTaskDescription */, fees /* mọi TicketBillable */ })
planAppearanceFee({ ...ctx, ticket, ticketType /* TicketType của lần ra toà CŨ */, actions /* AutoBillingAction */, autoBillings, userId })
appearanceFeeCode(ticketType)  // er → early-resolution, f-a → adjournment, s-d → set-date, khác → adjournment (BR-CASE-13)
```

- `planAutoBillLine` (REQ-BIL-03, BR-BIL-01): khớp `TaskDescription` cắt hai đầu, không phân biệt hoa thường (mục đã tắt vẫn khớp); `Rate = FlatRate`, `Qty 1`, RateType `flat`, `DateCompleted` của task, `Comments "Auto Billing"`, `fkCaseTaskID`, `fkEmployeeID` = `task.fkUserID` (người Complete).
- `planAppearanceFee` (REQ-BIL-04, BR-BIL-18): ngày = hôm nay, `fkEmployeeID = userId` (người xác nhận). Cases gọi cho **từng ticket chưa xoá, chưa có Disposition** của Case (BR-CASE-13) sau `MSG_CASE_C02`.
- Sau `createTicketBillable(draft)`, phát hành **riêng dòng đó** bằng đoạn `planInvoiceIssue` ở trên (`fees: [line]`, `costs: []`). Phát hành lỗi: dòng giữ Uninvoiced, báo lỗi, task vẫn Complete, ngày toà vẫn lưu (BR-BIL-13).

```ts
// tasks: Complete (REQ-TSK-03 bước 5)
const r = planAutoBillLine({ ...ctx, task: completed, ticket, descriptions, fees });
if (r.reason === "invalid-tax") toast.error(msg("MSG_GLOBAL_E16"));
if (r.draft) { const line = createTicketBillable(r.draft); /* planInvoiceIssue({ fees: [line], costs: [], … }) */ }
```

---

## 2. `@/shared/lib/trust-balance`

Nguồn: CBR-15, CBR-16, CBR-17, BR-TRU-04, 09, 10, 11, 13, 14, 18; REQ-TRU-12, 15, 28; BR-BNK-03; D-GLOBAL-46.

### Kiểu đầu vào (truyền bản ghi entity)

```ts
interface TrustEntry { id; fkClientID; fkClientTrustTransactionStatusID; fkBankAccountID; TimeStamp; Credit; Debit;
                       fkDepositID?; fkPaymentTypeID?; fkClientTrustTransferID?; ynCleared; fkReversedEntryID? }  // ClientTrustTransaction
interface TrustEntryTicket { fkClientTrustTransactionID; fkTicketID; Amount }   // ClientTrustTransactionTickets
interface TrustStatus { id; SystemCode }                                        // ClientTrustTransactionStatus
interface TrustPaymentType { id; SystemCode? }                                  // PaymentType
interface TrustDeposit { id; Date; DateRecorded }                               // DepositTrust
interface TrustTransfer { id; DateCleared? }                                    // ClientTrustTransfer
```

### Hàm

| Chữ ký | Trả |
|---|---|
| `trustBalances({ entries, entryTickets, statuses, paymentTypes, deposits, daysChequeClears, today, asAt? }): Map<ticketId, TicketTrust>` | `TicketTrust = { book, available, hasUnavailable }`; ticket không có bút toán không nằm trong map (= 0) |
| `shortfallTickets(balances): string[]` | ticket có `book < 0` (REQ-TRU-12, CBR-17); `available < 0` mà `book ≥ 0` không tính |
| `trustLiabilities(entries, entryTickets, accountId, asAt): number` | Σ có dấu theo tài khoản tới hết `asAt` (BR-BNK-03, REQ-TRU-28) |
| `entryCode(entry, statuses): TrustEntryCode \| undefined` | `"trust-receipt"`, `"trust-payout"`… |
| `receiptState(receipt, entries, statuses): "Effective" \| "Reversed" \| "Bounced"` | BR-TRU-10. **Chỉ ở đây**; feature `trust-accounting-deposit`, widget, bank-reconciliation đều import từ lib |
| `effectiveAmounts(receipt, entries, entryTickets, statuses): { total: number; byTicket: Map<ticketId, number> }` | số hiệu lực = dòng gốc ± `trust-adjustment` trỏ khoản đó (BR-TRU-10, 11); đảo và NSF dùng số này |
| `transferState(transfer, entries, statuses): "Outstanding" \| "Cleared" \| "Undone"` | Undone khi bút toán `trust-payout` của lệnh đã bị `trust-reversal`; Cleared khi `DateCleared` (BR-TRU-18) |
| `transferReversedOn(transfer, entries, statuses): string \| undefined` | ngày đảo lệnh chi (cho `ReconTransfer.reversedOn`, BR-BNK-07) |
| `reconcileDepositInputs({ entries, entryTickets, statuses, deposits, accountId, asAt }): { deposits: ReconDeposit[]; unfiledReceipts: ReconUnfiledReceipt[] }` | đầu vào `deposits`, `unfiledReceipts` của `computeReconcile` cho một tài khoản và một ngày cuối tháng (BR-BNK-08); xem mục 3 |

`available` = `book` − phần của khoản `trust-receipt` **Effective** chưa lên phiếu nộp, hoặc cheque đã lên phiếu, chưa clear và hôm nay (hoặc `asAt`) chưa qua `mốc + DaysChequeClears` ngày, `mốc` = ngày muộn nhất của `DepositTrust.Date`, `DepositTrust.DateRecorded`, `TimeStamp`. Credit nội bộ và `trust-opening` khả dụng ngay. CBR-16 (chặn khi `available − số xin < 0` → `MSG_GLOBAL_E08`) kiểm trên `balances.get(ticketId)?.available ?? 0`.

Đoạn chuẩn gom dữ liệu. Không có chỗ cho một hook chung: hook này đọc sáu entity slice, mà slice không import nhau (`src/entities/README.md`), feature không import feature, `shared` không import entities. Công thức nằm trọn trong `trustBalances`; đoạn dưới chỉ gom hook, viết y nguyên (kể cả `localDate()`: ngày theo giờ địa phương, BR-TRU-04 SA-02):

```ts
import { localDate } from "@/shared/lib/format";

function useTrustBalances() {
  const [settings] = useProgramSettings();
  return trustBalances({
    entries: useClientTrustTransactions(),
    entryTickets: useClientTrustTransactionTickets(),
    statuses: useClientTrustTransactionStatuses(),
    paymentTypes: usePaymentTypes(),
    deposits: useDepositTrusts(),
    daysChequeClears: settings?.DaysChequeClears ?? 0,
    today: localDate(),
  });
}
// tkt-0001 → { book: 500, available: 500 }
// tkt-0074 → { book: 270, available: 120, hasUnavailable: true }  (khoản tiền mặt 150 chưa lên phiếu)
// tkt-0037 → { book: 200, available: 0, hasUnavailable: true }
// shortfallTickets(...) → ["tkt-0049"] (book −150)
```

---

## 3. `@/shared/lib/reconcile`

Nguồn: BR-BNK-01, 02, 03, 04, 05, 07, 08, 09, 15, 19; REQ-BNK-06, 09; CBR-09. Tháng `"YYYY-MM"`, ngày `"YYYY-MM-DD"`.

| Chữ ký | Trả |
|---|---|
| `monthKey(date)`, `monthStart(month)`, `monthEnd(month)`, `addMonths(month, n)` | `"2026-10"`, `"2026-10-01"`, `"2026-10-31"`, `"2026-11"` |
| `formatMonth(month): string` | `"October 2026"` (chữ hiển thị và `{thang}` của `MSG_BNK_*`) |
| `isMonthEnded(month, today): boolean` | `monthEnd < today` |
| `nextMonthToReconcile(account, closed[]): string \| undefined` | tháng sau bản chốt cuối; chưa chốt → tháng chứa ngày cắt; không ngày cắt → `undefined` |
| `lastReconciledDate(account, closed[]): string \| undefined` | `DateReconciledTo` cuối; chưa chốt → ngày liền trước ngày cắt; không ngày cắt → `undefined` (không chặn). Dùng cho `MSG_GLOBAL_E27` ở trust-accounting và payments |
| `monthsToReconcile(accounts, closed[], today): { account, month }[]` | người gọi truyền **tài khoản trust** (`BankType.SystemCode = "trust"`); hàm bỏ tài khoản tắt, xoá, không ngày cắt; sắp theo tháng |
| `computeReconcile({ accountId, month, balanceOnStatement, transfers, deposits, unfiledReceipts, txs, trustLiabilities }): ReconcileResult` | tên trường của `BankAccountReconciled` (`OutstandingCheques`, `OutstandingDeposits`, `BankErrors`, `ReconciledBalance`, `TrustLiabilities`, `DateReconciledFrom/To`) + `Difference`, `isBalanced` |

**Khoản nộp treo (BR-BNK-08)** tính theo **từng khoản nhận**, ở **trạng thái và số tiền tại ngày cuối tháng**: mọi `trust-receipt` của tài khoản có `TimeStamp` ≤ cuối tháng, còn Effective tại cuối tháng (đảo hoặc NSF có ngày sau cuối tháng vẫn tính; có ngày ≤ cuối tháng thì không), số tiền = gốc + điều chỉnh có ngày ≤ cuối tháng; khoản nằm trên phiếu chưa đối chiếu hoặc `ReconciledDate` sau cuối tháng (ngày của phiếu không xét), hoặc chưa lên phiếu nào. Người gọi **không tự dựng** `deposits`/`unfiledReceipts`: lấy từ `reconcileDepositInputs` của `trust-balance`, mỗi tháng một lần. `ReconDeposit` không còn trường `Date`.

Nối dữ liệu trước khi gọi `computeReconcile` (bank-reconciliation gom trong `useReconcileView`):

```ts
const end = monthEnd(month);
const r = computeReconcile({
  accountId, month, balanceOnStatement,
  transfers: transfers.map((t) => ({ ...t, method: transferTypeCode(t.fkClientTrustTransferTypeID), reversedOn: transferReversedOn(t, entries, statuses) })),
  ...reconcileDepositInputs({ entries, entryTickets, statuses, deposits: useDepositTrusts(), accountId, asAt: end }),
  txs: bankTxs.map((t) => ({ ...t, type: txTypeName(t.fkBankTransactionTypeID) })),
  trustLiabilities: trustLiabilities(entries, entryTickets, accountId, end),
});
// method = ClientTrustTransferType.SystemCode; type = BankTransactionType.BankTransactionType
```

```ts
// trust-accounting, payments: ngày khoá (CBR-09)
const last = lastReconciledDate(getBankAccount(accountId)!, useBankAccountReconcileds());
if (last && date <= last) { /* MSG_GLOBAL_E27 ghép với last */ }
// Mock (ngày tạo theo tháng hiện tại M): Today "Months to reconcile" 5 dòng: bka-0003, bka-0004 → M−1 (đã chốt tới M−2);
// bka-0005, bka-0006, bka-0008 → tháng chứa ngày cắt của chúng; bka-0007 không ngày cắt → không có dòng.
// computeReconcile(bka-0003, tháng của bar-0005 = M−2) khớp từng số của bar-0005: 80 / 1,500 / −3.75 / 3,699.50, chênh 0
```

---

## 4. Ghi dữ liệu dùng chung (entity slice)

### `logAudit` — `@/entities/audit-entry` (X7)

```ts
logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId, at? }): AuditEntry
```

- `entity` = tên thực thể của `data.md` ("Case", "Ticket", "Invoice", "TicketBillable", "SubPayment"…); `action` = "Created", "Updated", "Soft-deleted", "Restored", "Voided", "Completed", "Reopened", "Transferred", "Deactivated"…
- Sửa nhiều trường: mỗi trường một lần gọi (`field` = tên trường `data.md`). `oldValue`/`newValue` nhận chuỗi, số, boolean (ghi "Yes"/"No").
- `userId` = `useSession()?.id`. Gọi ngay sau `create*`/`update*` nó mô tả (BR-FIRM-23).

### `historyRows` — `@/entities/audit-entry`

```ts
historyRows(entries: AuditEntry[], { entity, recordIds, userName: (id) => string }): HistoryRow[]   // mới nhất trước
```

```ts
const users = useUsers();
const rows = historyRows(useAuditEntries(), {
  entity: "Invoice", recordIds: [invoice.id],
  userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
});
<HistoryDialog slug="billing-history" title="Invoice History" isOpen={open} onOpenChange={setOpen} rows={rows} />
```

### `openSnapshot` — `@/entities/snap-shot`

`openSnapshot(snapshotId: string | undefined): void` — `toast.info("Opened <ReportName>")`; không thấy → `toast.error(msg("MSG_GLOBAL_E14"))`. Bốn plan (billing, payments, trust-accounting, bank-reconciliation) cần đúng cách này nên đặt ở entity slice; cases chỉ dùng `toast.success("PDF ready")` cho giấy chưa lưu, không đổi.

---

## 5. `@/shared/ui` mới hoặc mở rộng

### `ReasonDialog` (X1)

```ts
<ReasonDialog slug title message? confirmLabel tone? isOpen onOpenChange onConfirm={(reason) => …} notice? requiredMessage? />
```

- Testid: gốc `dlg-<slug>`, thân `page-<slug>`, ô `input-<slug>-reason`, nút `<slug>-btn-cancel`, `<slug>-btn-confirm` (**không** phải `-btn-save`).
- Một ô "Reason" bắt buộc (`TextField multiline`), focus đầu ở ô. Trống → tóm tắt lỗi `MSG_GLOBAL_E13` + ô đỏ; xoá ticket truyền `requiredMessage={msg("MSG_GLOBAL_E01")}`.
- `tone="danger"`: `role=alertdialog`, nút xác nhận `danger-solid`. Mặc định: `role=dialog`, nút `primary`.
- `message`: câu hỏi của spec qua `msg(...)` (vd `MSG_CASE_C10`, `MSG_TSK_C01`, `MSG_DISC_C06`). `notice`: `<Banner tone="warning" …>` trên ô (vd `MSG_TRU_W04`, `MSG_TRU_W01`).
- `onConfirm(reason)` nhận lý do đã cắt khoảng trắng; hộp tự đóng, trừ khi trả `false` (để giữ mở khi thao tác bị chặn). Kiểm chặn trước khi mở hộp khi được (BR "không hỏi lý do khi vi phạm").
- Mở bằng state (`useState`), không có `?dialog=`.

```tsx
<ReasonDialog
  slug="billing-ticket-void" title="Void Invoice" confirmLabel="Void Invoice" tone="danger"
  isOpen={voiding !== null} onOpenChange={(o) => !o && setVoiding(null)}
  onConfirm={(reason) => {
    updateInvoice(voiding.id, { Status: "Void", VoidReason: reason, VoidDate: today, fkVoidUserID: session.id });
    logAudit({ entity: "Invoice", recordId: voiding.id, action: "Voided", reason, userId: session.id });
  }}
/>
```

### `HistoryTable`, `HistoryDialog` (X1)

- `HistoryTable { data-testid: "tbl-<slug>", aria-label?, rows: HistoryRow[] }`. `HistoryRow = { id, date, user, action, field?, oldValue?, newValue?, reason? }`.
- Cột cố định "Date", "User", "Action", "Field", "Old Value", "New Value", "Reason" (`th-<slug>-date|user|action|field|old-value|new-value|reason`); cột trống ở mọi dòng thì ẩn. Rỗng: "No changes recorded.". Hàng `data-row="audit" data-audit-id`.
- `HistoryDialog { slug, title, isOpen, onOpenChange, rows }`: dialog lg chỉ đọc, bảng `tbl-<slug>`, nút "Close" `<slug>-btn-close`. Dùng cho mọi nút và mục ⋯ "History". Bảng lịch sử nằm trong trang (vd tab "Changes" của `/clients/[id]/history`) dùng `HistoryTable`.

### `NoAccess` (X2)

```tsx
if (session?.role !== "ROLE-ADMIN")
  return (
    <PageBody data-testid="page-billing-reports">
      <PageHeader title="Billing Reports" />
      <NoAccess backHref="/billing" backLabel="Back to Billing" />
    </PageBody>
  );
```

"You do not have access to this page." `[ĐỀ XUẤT — spec không có MSG]`; testid `no-access`, `no-access-btn-back`. Nút về trang đầu của module; module mà ROLE-STAFF không có trang nào (trust-accounting trang ADMIN, bank-reconciliation) về Today: "Back to Today", `/`. Firm Setup giữ chuyển hướng `/firm-setup/catalogs` (R18).

### `FilterBar` (X5)

```tsx
<PageBody fill data-testid="page-payments-deposits">
  <PageHeader … />
  <FilterBar data-testid="pnl-payments-deposits-filters">
    <DateRangePicker label="Date Range" data-testid="input-payments-deposits-date-range" … />
    <Select label="Account" data-testid="select-payments-deposits-account" … />
    <Select label="Office" data-testid="select-payments-deposits-office" … />
  </FilterBar>
  <DataTable fillHeight … />
</PageBody>
```

Mỗi ô 256px, canh đáy, xuống dòng khi hẹp. Một ô lọc thì đặt ở `toolbarStart` sau `StatusTabs`; chọn thực thể hoặc danh mục cho cả trang ở `PageHeader.children` (DESIGN §5 "Bộ lọc").

### `RowAction` mờ có lý do (P17, X6)

```ts
{ id: "void", label: "Void Invoice", danger: true,
  isHidden: () => role !== "ROLE-ADMIN",                       // vai không có quyền: ẩn
  isDisabled: (r) => hasPayments(r),                           // sai trạng thái: mờ
  disabledReason: () => "…lý do theo BR…",
  onAction: (r) => setVoiding(r) }
```

Mục mờ hiện lý do dưới nhãn, nối `aria-describedby`; không bấm được. `isDisabled` và `disabledReason` đi cùng nhau (kiểu `RowAction` báo lỗi nếu thiếu một). SCR ghi rõ "ẩn" (vd SCR-TRU-09) thì vẫn dùng `isHidden`.

### `deleteLabel` (P17, X6)

`FormDialog`/`FormPage`/`FormFooter` nhận `deleteLabel` (mặc định "Delete"); testid vẫn `<slug>-btn-delete`. Disclosure: `deleteLabel="Cancel Request"` ở chân form, `onDelete` mở `ReasonDialog`.

### `useDialogParam(slug, { clear })` (X8)

```ts
const d = useDialogParam("cases-ticket", { clear: ["ticket"] });
d.isOpen; d.onOpenChange; d.open(); d.openWith({ ticket: "tkt-0002" }); d.close();
```

Đóng bỏ `dialog` và mọi tham số trong `clear`; giữ tham số khác (`edit`, `tab`, `case`, `account`, `month`). `clear` của từng dialog: cases-ticket `["ticket"]`, cases-court-date/court-history/court-documents theo tham số riêng của plan, tasks-task `["task", "ticket", "id", "from"]` (giữ `case`), billing-line `["line"]`, billing-expense `["cost"]`, payments-payment `["ticket", "payment"]`, trust-accounting-receipt `["client", "ticket", "entry"]`…; plan module liệt kê đủ.

### `Dialog` trần

Dialog chỉ đọc không phải lịch sử (cases Quick View, Preview): ghi cả `slug` và `data-testid="dlg-<slug>"` (bằng mặc định) vì static lint của `check` tìm chữ `data-testid` trên thẻ. Thân bọc `DialogBody slug`.

---

## 6. Plan cũ ghi → dùng gì bây giờ

| # | Xung đột (review) | Plan cũ ghi | Dùng bây giờ |
|---|---|---|---|
| 1 | `ticketFee` có cộng chi phí? (billing.md:61 vs subcontracting.md:191) | billing cộng `Cost.Amount`; subcontracting tự tính `Σ (Total ?? SubTotal)` | `ticketFee(fees, costs)` **gồm** chi phí. "Total Fee (Client)" (DOC-SUB-02, không gồm Cost) = `ticketFee(fees, [])` + "Not yet capped" khi `fees.some(isBeforeCap)` |
| 2 | cases tự tính tiền Case (cases.md:27, 58-63; `useCaseMoneyMap`) | Balance Owing, CAP Used, `notYetCapped` tự tính | `caseMoney(...)` → `owing`, `beforeCap`. "CAP Used" không có trong spec: bỏ (mốc CAP là `caseIssuedTotal` nếu cần). `features/cases-core/case-money.ts` chỉ còn gom hook |
| 3 | "Amount in Trust" là số sổ sách (cases.md:60, 432, 776) | Σ Credit − Debit, `[ĐỀ XUẤT]` | `caseMoney(...).inTrust` = Σ **khả dụng** (`trustBalances`, D-GLOBAL-46, D-CASE-78); bỏ ĐỀ XUẤT. Ô của dialog ticket: `trust.get(ticketId)?.available ?? 0` |
| 4 | subcontracting Incoming "Balance Owing" tự tính (subcontracting.md:190) | `Σ (Total ?? SubTotal) − TotalPaid − WriteOffAmount` | `caseMoney(Case.FeeTotal, ticketIds, fees, costs, trust).owing` (REQ-BIL-09, gồm chi phí); "Paid" = Σ `ticketPaid` theo ticket |
| 5 | `lineSubTotal` thiếu tham số | công thức không chữ ký | `lineSubTotal(rate, qty, taxPercent)` |
| 6 | `feeOwing` trả số hay `{ owing, beforeCap }` | "kèm cờ `beforeCap = true`" | `feeOwing(line): number`; cờ riêng `isBeforeCap(line)`. payments, trust không tự suy cờ từ `fkInvoiceID` |
| 7 | `ticketOwing` đã lọc ticket chưa | "dòng thuộc ticket" | người gọi lọc một ticket (nhiều ticket → hàm ném lỗi); nhiều ticket `owingByTicket`; theo Case `caseMoney` |
| 8 | `ticketPaid`, `ticketWriteOff`, `ticketFee` chỉ có tên | — | `(fees, costs): number`, người gọi lọc một ticket |
| 9 | `capDiscount` kiểu trả, tham số | `(lines, { capFeeTotal, disabledCapped, issuedTotal })`, trả "…" | `capDiscount(lines, kase, issuedTotal, taxRates): { id, DiscountAmount, Total, TaxReal }[]` (truyền bản ghi Case; thêm `taxRates` cho `TaxReal`) |
| 10 | `issuedTotal` tự tính ở 3 nơi | Σ `Total` dòng Issued của mọi ticket của Case | `caseIssuedTotal(caseTicketIds, fees, invoices)` |
| 11 | Phát hành invoice chép tay 3 bản (X4: billing-core, `payments-payment/issue-invoice.ts`, `trust-accounting-disbursement/issue-invoice.ts`) | mô tả trong "Logic giả" | `planInvoiceIssue(...)` + đoạn 6 dòng `create*`/`update*` ở mục 1. Không còn file `issue-invoice.ts` |
| 12 | SnapShot của invoice | `ReportName: "Invoice"` | `"Invoice <số>"` (như mock), `ReportCode "invoice"` — do `planInvoiceIssue` đặt |
| 13 | `receiptState` ở widget `trust-accounting-core` và ở lib (trust.md:20, 54, 388) | hai nơi | chỉ `@/shared/lib/trust-balance`; xoá khỏi danh sách của widget |
| 14 | `effectiveAmounts` kiểu trả không ghi | `(receipt, entries, entryTickets)` | `(receipt, entries, entryTickets, statuses): { total, byTicket }` (cần `statuses` để nhận bút toán điều chỉnh) |
| 15 | `transferState` không file, không chữ ký (trust.md:68) | — | `transferState(transfer, entries, statuses)` và `transferReversedOn(...)` trong `trust-balance` |
| 16 | `lastReconciledDate(accountId)` một tham số (trust.md:37, 62) | — | `lastReconciledDate(account, closed[])` của bank; trust gom `useBankAccounts` + `useBankAccountReconcileds` |
| 17 | `ReconTransfer.method` | `"cheque" \| "wire" \| "internet" \| "internal"` | giá trị `ClientTrustTransferType.SystemCode` (`trust-cheque`, `trust-wire`, `trust-internet-transfer`, `trust-internal`): truyền thẳng, không map |
| 18 | Auto-bill (REQ-BIL-03) và phí lần ra toà (REQ-BIL-04) không ai làm (X3; tasks.md:53, cases.md:464) | tasks không tạo dòng; cases chỉ toast | tasks Complete: `planAutoBillLine` → `createTicketBillable` → `planInvoiceIssue`; cases sau `MSG_CASE_C02` "Bill": `planAppearanceFee` cho từng ticket chưa có Disposition → như trên; billing ghi trong "Dùng chung" |
| 19 | `ReasonDialog` viết lại 10 chỗ, hai bộ props (X1) | `{slug,title,confirmLabel,isOpen,onOpenChange,onConfirm,notice?}` / `{slug,title,message,confirmLabel,onConfirm}` | `ReasonDialog` của `@/shared/ui` (mục 5); nút xác nhận `<slug>-btn-confirm`; cases xoá ticket `requiredMessage={msg("MSG_GLOBAL_E01")}`; không dựng bằng `FormDialog` |
| 20 | `HistoryDialog` 7 chỗ, cột và chữ khác nhau (X1) | "Old value"/"Old Value", "When"/"Date", không "Reason", ba câu rỗng | `HistoryDialog` + `historyRows`; cột "Date", "User", "Action", "Field", "Old Value", "New Value", "Reason" (ẩn cột trống); "No changes recorded."; subcontracting `SubHistoryDialog`, firm-setup history dùng chung |
| 21 | `openSnapshot` 4 chỗ (X1) | hàm riêng trong mỗi `*-core` | `openSnapshot` của `@/entities/snap-shot` |
| 22 | Không quyền: 4 cách (X2) | `EmptyState` "…administrators only." (cases, clients, tasks); `NoAccess` riêng (billing, payments, bank, trust "Back to Clients"); `router.replace` (subcontracting) | `NoAccess` của `@/shared/ui` dưới `PageHeader` tiêu đề; trust "Back to Today"; subcontracting "Back to Subcontracting"; Firm Setup giữ chuyển hướng (R18) |
| 23 | Bộ lọc thứ hai ở ba kiểu (X5) | `div.flex.flex-wrap…pb-4`, `toolbarStart`, `PageHeader.children` | một ô: `toolbarStart`; từ hai ô: `FilterBar`; chọn thực thể/danh mục cho trang: `PageHeader.children` |
| 24 | "RowAction chỉ có `isHidden`", "Cancel Request không đổi nhãn được" (X6) | ẩn mục sai trạng thái; Cancel Request ở ⋯ | sai trạng thái: `isDisabled` + `disabledReason` (SCR ghi "ẩn" thì ẩn); vai không có quyền: `isHidden`. Disclosure: `deleteLabel="Cancel Request"` |
| 25 | `logAudit`/`writeAudit` 5 chỗ, hai chữ ký (X7) | object (W1), positional (firm-setup) | `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` |
| 26 | Đóng dialog để lại `?ticket=` (X8) | "bỏ tham số, giữ tham số khác" | `useDialogParam(slug, { clear: [...] })`; mở kèm tham số `openWith` |
| 27 | Làm tròn tự viết (subcontracting S8) | "làm tròn nửa về chẵn" tại chỗ | `roundHalfEven` của `ticket-money` |
| 28 | Dialog chỉ đọc bằng `Dialog` trần | `slug` | thêm `data-testid="dlg-<slug>"` (lint của `check`) |
| 29 | Khoản nộp treo của đối chiếu (bank-reconciliation.md "Logic giả" `OutstandingDeposits`; fix round 1) | phiếu lọc theo `Date ≤ to`, `amount` = Σ khoản **còn** Effective (trạng thái hiện tại) | theo `TimeStamp` của từng khoản, trạng thái và số tiền **tại cuối tháng** (BR-BNK-08): `...reconcileDepositInputs({ entries, entryTickets, statuses, deposits, accountId, asAt: monthEnd(month) })` vào `computeReconcile`. `ReconDeposit` bỏ `Date` |
| 30 | Ngày "hôm nay" của trust | `new Date().toISOString().slice(0, 10)` (UTC) | `localDate()` của `@/shared/lib/format` (giờ văn phòng, BR-TRU-04 SA-02) |
