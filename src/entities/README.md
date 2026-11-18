# Dữ liệu giả (mock) của prototype OTD v4

Mỗi thực thể một slice trong `src/entities/<tên-kebab>/`. Dữ liệu dựng bởi bốn nhóm (W1 clients/cases/tasks, W3a firm-setup, W2 billing/payments/trust/bank-reconciliation, W3b disclosure/subcontracting) rồi khớp lại một lượt. Kiểm khoá ngoại: `node --experimental-strip-types .superpowers/sdd/2026-11-17-otd-prototype-v4/fk-check.mjs` (0 tham chiếu hỏng, 0 id trùng, 89 thực thể, 1.800 bản ghi).

## Quy ước

- **Slice**: `model/types.ts` (interface, `<X>Input`, `<X><Trường>Values` và `Labels` cho danh sách chọn), `mock.ts`, `api/use<X>.ts`, `index.ts`. `mock.ts` chỉ được import trong `api/use<X>.ts`; `index.ts` không re-export mock; slice không import nhau (khoá ngoại là chuỗi id).
- **Hook**: `use` + số nhiều (`useCases`, `useAgentCompanies`; tên đã số nhiều giữ nguyên: `useClientDocuments`, `usePaymentTickets`, `useBillablePaymentEmails`...). Mỗi slice xuất `use<Xs>()` (gồm cả bản ghi xoá mềm và đã tắt: trang tự lọc), `get<X>(id)`, `all<Xs>()`, `create<X>`, `update<X>`, `remove<X>`. Hàm riêng: `issueNumber(code)` từ `@/entities/number-sequence`. Dữ liệu trong bộ nhớ, mất khi tải lại.
- **Id**: `<tiền tố>-<4 số>` (`cli-0001`); Case là `case-<FileNumber 5 số>` (`case-24117`). Tạo mới lấy số lớn nhất + 1 của slice.
- **Tên trường** giữ nguyên `data.md` (kể cả hoa thường và tên bắt đầu bằng số: `c["1stApp"]`).
- **Ngày**: tương đối theo hôm nay, mỗi `mock.ts` tự khai `d(n)` (`d(-3)` = 3 ngày trước); dữ liệu theo tháng dương lịch dùng `mo(k, ngày)` (`k = -1` là tháng trước). Định dạng `YYYY-MM-DD`, ngày giờ `YYYY-MM-DDTHH:mm:ss`, giờ `HH:mm`.
- **Tiền**: số đô la CAD (`169.5`).
- **Chữ hiển thị** trong dữ liệu: tiếng Anh.

## Slice theo module

Số bản ghi gồm cả hàng đã tắt và xoá mềm.

### firm-setup (W3a)

| Thực thể | Thư mục | Hook | Tiền tố | Bản ghi |
|---|---|---|---|---|
| User | user | useUsers | usr | 12 |
| ProgramSettings | program-settings | useProgramSettings | pgs | 1 |
| Office | office | useOffices | off | 5 |
| TaxRate | tax-rate | useTaxRates | tax | 5 |
| BankAccount | bank-account | useBankAccounts | bka | 10 |
| BankType | bank-type | useBankTypes | bkt | 2 |
| PaymentType | payment-type | usePaymentTypes | pty | 14 |
| Court | court | useCourts | crt | 10 |
| Icon | icon | useIcons | icn | 10 |
| Officer | officer | useOfficers | ofc | 10 |
| Prosecutor | prosecutor | useProsecutors | psc | 8 |
| Agent | agent | useAgents | agt | 12 |
| AgentCompany | agent-company | useAgentCompanies | agc | 7 |
| AgentCourt | agent-court | useAgentCourts | acr | 14 |
| CourtNote | court-note | useCourtNotes | cnt | 7 |
| AgentStatus | agent-status | useAgentStatuses | ast | 5 |
| BillingCompany | billing-company | useBillingCompanies | blc | 5 |
| OffenseSection | offense-section | useOffenseSections | osc | 10 |
| OffenseWording | offense-wording | useOffenseWordings | owd | 20 |
| OffenseSectionAct | offense-section-act | useOffenseSectionActs | osa | 5 |
| SurchargeCalc | surcharge-calc | useSurchargeCalcs | scc | 9 |
| Disposition | disposition | useDispositions | dsp | 11 |
| TicketType | ticket-type | useTicketTypes | tty | 7 |
| Interpreteur | interpreteur | useInterpreteurs | ipr | 10 |
| Source | source | useSources | src | 8 |
| Gender | gender | useGenders | gnd | 5 |
| LicenceType | licence-type | useLicenceTypes | lct | 10 |
| ContactMethod | contact-method | useContactMethods | ctm | 7 |
| DocumentType | document-type | useDocumentTypes | dct | 9 |
| Probation | probation | useProbations | prb | 7 |
| ClientInstruction | client-instruction | useClientInstructions | cin | 8 |
| AuditEntry | audit-entry | useAuditEntries | aud | 18 |
| NumberSequence | number-sequence | useNumberSequences | nsq | 6 |
| MotionReason | motion-reason | useMotionReasons | mtr | 7 |
| ReopenReason | reopen-reason | useReopenReasons | rrs | 6 |
| AppealGrounds | appeal-grounds | useAppealGrounds | apg | 6 |
| AppealOther | appeal-other | useAppealOthers | apo | 5 |
| AppealRelief | appeal-relief | useAppealReliefs | apl | 6 |

### clients, cases, tasks (W1)

| Thực thể | Thư mục | Hook | Tiền tố | Bản ghi |
|---|---|---|---|---|
| Client | client | useClients | cli | 45 |
| ConflictCheck | conflict-check | useConflictChecks | cfc | 16 |
| ClientDocuments | client-documents | useClientDocuments | cdc | 14 |
| FinancialReport | financial-report | useFinancialReports | fnr | 7 |
| Case | case | useCases | case | 47 |
| Ticket | ticket | useTickets | tkt | 78 |
| CourtHistory | court-history | useCourtHistories | crh | 32 |
| Witness | witness | useWitnesses | wit | 13 |
| ConflictCheckWitness | conflict-check-witness | useConflictCheckWitnesses | ccw | 6 |
| SavedLetter | saved-letter | useSavedLetters | slt | 12 |
| LetterTemplate | letter-template | useLetterTemplates | ltp | 22 |
| ReportHistory | report-history | useReportHistories | rph | 30 |
| SnapShot | snap-shot | useSnapShots | snp | 251 |
| CaseTask | case-task | useCaseTasks | tsk | 59 |
| CaseTaskDescription | case-task-description | useCaseTaskDescriptions | ctd | 14 |
| InitialTasks | initial-tasks | useInitialTasks | itk | 14 |

### billing, payments, trust-accounting, bank-reconciliation (W2)

| Thực thể | Thư mục | Hook | Tiền tố | Bản ghi |
|---|---|---|---|---|
| TicketBillable | ticket-billable | useTicketBillables | tbl | 60 |
| TicketBillableTickets | ticket-billable-tickets | useTicketBillableTickets | tbt | 60 |
| Invoice | invoice | useInvoices | inv | 52 |
| Cost | cost | useCosts | cos | 33 |
| BillableItem | billable-item | useBillableItems | bli | 16 |
| RateType | rate-type | useRateTypes | rty | 1 |
| CostType | cost-type | useCostTypes | cst | 8 |
| AutoBilling | auto-billing | useAutoBillings | abl | 3 |
| AutoBillingAction | auto-billing-action | useAutoBillingActions | aba | 3 |
| Payment | payment | usePayments | pay | 37 |
| Deposit | deposit | useDeposits | dep | 22 |
| DepositLine | deposit-line | useDepositLines | dpl | 25 |
| PaymentBillable | payment-billable | usePaymentBillables | pbl | 40 |
| PaymentCost | payment-cost | usePaymentCosts | pco | 9 |
| PaymentTickets | payment-tickets | usePaymentTickets | ptk | 2 |
| PaymentCheques | payment-cheques | usePaymentCheques | pch | 3 |
| ClientTrustTransaction | client-trust-transaction | useClientTrustTransactions | ctt | 45 |
| ClientTrustTransactionTickets | client-trust-transaction-tickets | useClientTrustTransactionTickets | ctk | 46 |
| ClientTrustTransfer | client-trust-transfer | useClientTrustTransfers | ctf | 10 |
| ClientTrustTransferItems | client-trust-transfer-items | useClientTrustTransferItems | cti | 7 |
| DepositTrust | deposit-trust | useDepositTrusts | dpt | 13 |
| DepositTrustLine | deposit-trust-line | useDepositTrustLines | dtl | 21 |
| ClientTrustTransferType | client-trust-transfer-type | useClientTrustTransferTypes | ctr | 4 |
| ClientTrustTransactionStatus | client-trust-transaction-status | useClientTrustTransactionStatuses | cts | 8 |
| BillablePaymentEmails | billable-payment-emails | useBillablePaymentEmails | bpe | 6 |
| BankAccountReconciled | bank-account-reconciled | useBankAccountReconcileds | bar | 6 |
| BankTransaction | bank-transaction | useBankTransactions | btx | 13 |
| BankTransactionType | bank-transaction-type | useBankTransactionTypes | btt | 3 |

### disclosure, subcontracting (W3b)

| Thực thể | Thư mục | Hook | Tiền tố | Bản ghi |
|---|---|---|---|---|
| Disclosure | disclosure | useDisclosures | dsc | 40 |
| DisclosureTickets | disclosure-tickets | useDisclosureTickets | dkt | 53 |
| AdditionalDisclosureItem | additional-disclosure-item | useAdditionalDisclosureItems | adi | 6 |
| DisclosurePdf | disclosure-pdf | useDisclosurePdfs | dpf | 39 |
| DisclosurePdfTicket | disclosure-pdf-ticket | useDisclosurePdfTickets | dpk | 52 |
| DisclosureSend | disclosure-send | useDisclosureSends | dsn | 46 |
| SubPayment | sub-payment | useSubPayments | spy | 31 |

`DisclosurePdfTicket` dùng `dpk` (lúc đầu là `dpt`, trùng `DepositTrust`; không bản ghi nào trỏ tới nó).

## Theo luồng

### firm-setup

| Luồng (REQ/BR/MSG) | Bản ghi |
|---|---|
| REQ-FIRM-01 user đã tắt (EC-TSK-03) | usr-0011 |
| REQ-FIRM-01/15 phải đổi mật khẩu và đăng ký MFA | usr-0012 |
| BR-FIRM-02 trùng FullName, phân biệt bằng Initials | usr-0004, usr-0009 |
| REQ-FIRM-03/BR-FIRM-08 office đã tắt và xoá mềm | off-0004, off-0005 |
| REQ-FIRM-04/BR-FIRM-04 thuế có mã, hàng đã tắt/xoá | tax-0002..0005 |
| REQ-FIRM-05/BR-FIRM-09 số dư đầu âm của general, trust bằng 0, ngày cắt trống/có | bka-0002, bka-0007, bka-0008 |
| REQ-FIRM-06/BR-FIRM-04 loại thanh toán có mã, loại do admin thêm | pty-0001..0012, pty-0003, 0004, 0013, 0014 |
| REQ-FIRM-07/BR-FIRM-13 dãy chưa cấp số / đã cấp | không có dãy chưa cấp (xem "Không có dữ liệu") |
| BR-FIRM-14 cấp số kế tiếp | nsq-0001 (file number kế tiếp 24241) |
| REQ-FIRM-08/BR-FIRM-07 cảnh báo officer trùng | ofc-0003, ofc-0009 |
| REQ-FIRM-08/BR-FIRM-06 hàng ngưng/đã tắt/đã xoá | ofc-0008, ofc-0010 và hai hàng cuối mỗi danh mục |
| BR-FIRM-32 con của cha đã tắt | owd-0017, 0018 (osc-0009); agt-0011 (agc-0006) |
| REQ-FIRM-08 agent bị tắt theo trạng thái | agt-0008 (ast-0002), agt-0004 (ast-0003); công ty gõ tay agt-0010 |
| REQ-FIRM-08/BR-FIRM-08 công ty của văn phòng | agc-0005 |
| REQ-FIRM-09/BR-FIRM-18..20 bậc surcharge, khe hở (EC-FIRM-03), bậc trên cùng mở, chồng lấn đã tắt | scc-0005/0006 (khe tại 250.00), scc-0007, scc-0008 |
| REQ-FIRM-10 lịch sử | aud-0001..0012 (firm-setup), aud-0013..0015 (cli-0008), aud-0016..0018 (case-24117) |
| REQ-FIRM-16 ghi chú toà, ghi chú đã xoá | cnt-0001..0006, cnt-0007 |
| BR-FIRM-32 Court có Icon đã tắt không bị ẩn | crt-0009 (icn-0009) |

### clients

| Luồng | Bản ghi |
|---|---|
| Xoá bị chặn: còn ticket và giao dịch trust (MSG_CLI_E03 + E04) | cli-0002 (case-23970, 23958, 23949; trust: ctt-0003, 0005, 0006, 0008, 0017, 0042, 0043) |
| Chỉ bị MSG_CLI_E03 (còn ticket, không trust) | cli-0009 |
| Xoá được (chưa có case) | cli-0040 |
| Xoá được, case chưa ticket (case xoá mềm theo) | cli-0041 (case-24233) |
| Xoá được, mọi ticket đã xoá | cli-0042 (case-23915) |
| Client đã xoá, chỉ xem (SCR-CLI-03) | cli-0044 (case-23888), cli-0045 (trùng tên cli-0016, EC-CLI-02) |
| DISCRETE (MSG_CLI_W01, MSG_CASE_W06), người uỷ quyền | cli-0004; người uỷ quyền còn ở cli-0007, 0013, 0017, 0024 |
| Client doanh nghiệp | cli-0005 |
| Duplicate Clients (REQ-CLI-14) | cli-0006/0033, cli-0007/0034, cli-0016/0045 (đã xoá) |
| Monthly Source Report (intake trong tháng) | cli-0036..0040 |
| Email List | cli-0003, 0012, 0021, 0027, 0041 không email; còn lại có |
| Lịch sử (SCR-CLI-04): tài liệu, tài liệu đã xoá | cli-0001 (cdc-0001..0004), cli-0016 (cdc-0013 đã xoá) |
| ConflictCheck: không khớp / khớp / Deleted / DISCRETE | cfc-0004 (cli-0002), cfc-0006 (cli-0004), cfc-0009 (cli-0033); còn lại "No conflicts found." |
| Financial form có / chưa có bản lưu (VAL-CLI-04) | có: cli-0001, 0002, 0004, 0007, 0013, 0024, 0036 |

### cases

| Luồng | Bản ghi |
|---|---|
| Case Open có ticket, ngày toà trong 7 ngày | case-24117 (+4 ngày, F/A, tkt-0001/0002); cũng 24224, 24211, 24196, 24179, 24160, 24135, 24077, 23970 |
| Case Closed + FileNumberClosed (MSG_CASE_E04) | case-24171, 24141, 24104, 24083, 24055, 23996, 23979, 23949, 23930 |
| Case chưa có ticket / chưa có ngày toà | case-24233, case-24020 / case-24124, 24233, 24020 |
| Ngày toà đã qua, ticket chưa disposition | case-24190, 24153, 24111, 24070, 24035, 23958 |
| CourtHistory (New Court Date) | 20 case; nhiều nhất case-24083 (3 dòng), case-24117 (2 dòng) |
| Sub-contract incoming / outgoing | case-24098 (incoming, agc-0002); outgoing: case-24077 và 17 case có ticket giao agent (24229, 24218, 24206, 24201, 24184, 24166, 24160, 24153, 24147, 24135, 24130, 24090, 24062, 24041, 24035, 24028, 24012) |
| Pro Bono, Disable Capped Billing, Fee trống, Interpreter, Accident/CVOR | case-24048 (Fee trống), 24153 (nocap), 24090 (Fee trống), 24028, 24012 |
| POT trùng (MSG_CASE_E01): tạo POT `P26-481733` | tkt-0001 |
| Ticket đã xoá (khôi phục) | tkt-0024, 0042, 0075..0078; tkt-0077/0078 thuộc client đã xoá (MSG_CASE_E09) |
| Disposition mọi mã dsp-0001..0007, fine, VFS, WePay chưa nộp | tkt-0026, 0042, 0071, 0074 (WePay chưa nộp) |
| Witness, kiểm xung đột witness | wit-0004 (cli-0002), wit-0007 (cli-0004), ccw-0005 (witness đã gỡ) |
| Interpreter Cancellation có / không yêu cầu trước (MSG_CASE_W07) | có: tkt-0001 (snp-0001), tkt-0021; không: tkt-0002 |
| ReportHistory sửa/xoá mềm; SnapShot đính kèm / đã xoá / không ticket | rph-0009, rph-0030 (đã xoá); snp-0007 (đã xoá), snp-0022, 0023 (không ticket) |
| Thư đã lưu, mẫu thư | slt-0001..0012; ltp-0001..0022 |

### tasks

| Luồng | Bản ghi |
|---|---|
| Task Open của `usr-0001` (hôm nay, quá hạn, tương lai) | tsk-0002, 0005, 0010, 0011, 0047 (tương lai); 0006, 0009 (quá hạn); 0007, 0008 (hôm nay) |
| Task của user đã tắt `usr-0011` (EC-TSK-03) | tsk-0029, 0030, 0031 |
| Task chưa giao; task mô tả tự do (MSG_TSK_W01) | tsk-0032, 0033 (tự do) |
| Task Complete, hiện ở Case History | tsk-0001, 0004, 0034, 0036, 0038, 0039, 0043, 0045 |
| Task mở lại còn dòng auto-bill (MSG_TSK_E08) | tsk-0041 (tbl-0050), tsk-0042 (tbl-0048) |
| Task đã xoá mềm; task của ticket đã xoá | tsk-0054, 0055; tsk-0056..0059 |
| Mô tả task: có BillableItem, đã tắt, đã xoá, default user đã tắt | ctd-0001..0014 (ctd-0010, 0013 tắt; ctd-0014 xoá; ctd-0011 default usr-0011) |
| Initial tasks theo phần ticket; phần không có mẫu (MSG_TSK_I01) | itk-0001..0014; không mẫu: other, reopening, quebec, usa, criminal |

### billing

| Luồng | Bản ghi |
|---|---|
| Số liệu tổng quan case-24117: CAP 1,356.00, trust 750.00, còn nợ 428.50 | tkt-0001 (tbl-0033, 0046, 0051; trust 500), tkt-0002 (tbl-0046, 0052; trust 250) |
| Dòng auto-bill (BR-BIL-01), task mở lại giữ dòng | tsk-0041 -> tbl-0050 (tkt-0006), tsk-0042 -> tbl-0048 (tkt-0010) |
| Dòng chưa xuất hoá đơn; khác thuế chặn xuất (MSG_BIL_E07); Qty thập phân; dòng/cost xoá mềm; dòng xoá theo ticket | tkt-0004 (tax-0003); tkt-0005 (Qty 1.5); tkt-0033; tkt-0024 |
| Giảm theo CAP (BR-BIL-09): cắt một phần, hoá đơn $0.00, tắt capped, không CAP | tkt-0011 (tbl-0035), tkt-0012/0013 (inv-0039), tkt-0023, tkt-0039 |
| Huỷ hoá đơn và xuất lại (BR-BIL-11) | inv-0032 (Void) -> inv-0037 (tkt-0014) |
| Hoá đơn có phí + disbursement; cost miễn thuế | inv-0041, inv-0030 |
| Phí ra toà (BR-BIL-18), BillableItem đã tắt vẫn dùng, FlatRate 0 | tbl-0053 (bli-0012), tbl-0060, tbl-0041; bli-0014 |

### payments

| Luồng | Bản ghi |
|---|---|
| Phiếu thu tiền mặt, cheque, thẻ, debit, e-transfer, loại do admin thêm | pay-0001..0037; pay-0025 (pty-0013) |
| Refund RemoveBalance / LeaveBalance, Bad Debt | pay-0013 (tkt-0026), pay-0015 (tkt-0027), pay-0027 (tkt-0035) |
| Phiếu thu bị void (chưa nộp) | pay-0028 (tkt-0007) |
| NSF kèm dòng đảo | pay-0008 -> pay-0012 (tkt-0019), thu lại bằng pay-0019 |
| Cheque ghi lùi ngày chưa vào phiếu nộp (BR-PAY-15) | pay-0037 |
| Phiếu nộp: cash/cheque, card/debit, e-transfer; dòng Other Payment | dep-0001..0022; dep-0004 + pch-0001..0003 |

### trust-accounting

| Luồng | Bản ghi |
|---|---|
| Nhận tiền cash/cheque/debit/visa/e-transfer; khoản chưa vào phiếu nộp (MSG_BNK_I01) | ctt-0002..; ctt-0040 (tháng trước, chưa nộp), ctt-0044 |
| Ticket hụt tiền (MSG_GLOBAL_W01): nhận, trả phí từ trust, NSF | tkt-0049 (-150.00): ctt-0012, 0021, 0024 |
| Số dư đầu tại ngày cắt (BR-TRU-27) | ctt-0001 (bka-0003), ctt-0025 (bka-0008); bka-0004 chưa có |
| Đảo, NSF, huỷ NSF, điều chỉnh, trạng thái bounced | ctt-0036 (đảo ctt-0035), ctt-0038, ctt-0026 + ctt-0031, ctt-0030 |
| Lệnh trả phí: cheque nộp vào general, wire (nhiều ticket), internet, đã đảo (Undone) + lệnh thay | ctf-0004, 0010, 0006, 0008 -> 0009 |
| Lệnh hoàn tiền, chuyển nội bộ, chuyển sửa nhầm client | ctf-0001/0002/0007, ctf-0003, ctf-0005 (fkCorrectsEntryID) |
| Email sau trả phí: đã gửi / chưa | bpe-0001, 0005 (đã gửi); còn lại chưa |
| Phiếu nộp trust: cash/cheque, card/debit, e-transfer; đã đánh dấu đối chiếu / chưa | dpt-0001..0013 |

### bank-reconciliation

| Luồng | Bản ghi |
|---|---|
| Ba tháng chốt M-4..M-2 cho bka-0003 và bka-0004, tháng trước còn mở; ngày cắt = ngày 1 của M-4 | bar-0001..0006; bka-0003, bka-0004 |
| Regenerate Report bật (không có PDF lưu) | bar-0006 |
| Tài khoản chưa có ngày cắt / đã có | bka-0007 (không dữ liệu) / bka-0008 |
| Cảnh báo tháng quá hạn (MSG_BNK_W01) | bka-0005 (khoản nhận ở M-2, chưa chốt), bka-0006 |
| Adjustment (+/-), adjustment xoá mềm, khoản treo mở đầu (đã clear, chưa clear, đã xoá) | btx-0001..0013 |
| Khoản treo cuối tháng: cheque TC-0988 (M-3), TC-5002, mở đầu #3399; phiếu nộp cash M-3 ngày 28, dpt-0007 | bar-0003, bar-0005 |

### disclosure

| Luồng | Bản ghi |
|---|---|
| REQ-DISC-13 Overdue (FULL, đang chờ) | tkt-0001, 0004, 0011, 0013, 0022, 0023, 0034, 0043, 0051, 0054, 0056, 0058 (dsc-0001..0025) |
| Overdue (Additional) | dsc-0038 (tkt-0015) |
| Queued Reports (AutoDisc, chưa yêu cầu) | tkt-0003, 0021 |
| REQ-DISC-14 Ready for Pickup, lọc theo court | tkt-0008, 0017, 0025, 0028, 0046, 0070 (Ready = d(-5), chưa Received) |
| REQ-DISC-15 Unsent (có/không PDF) | dsc-0030..0034, 0036, 0037 |
| Mark as Sent thành công: FULL / Additional | dsc-0030 / dsc-0036 (tkt-0052) |
| MSG_DISC_E05 (ticket đã có disposition) | dsc-0033 (tkt-0033, dsp-0002) |
| MSG_DISC_E02 (không fax), E04 (không PDF) | dsc-0031 |
| MSG_DISC_E04 (sửa sau PDF) | dsc-0032 |
| MSG_DISC_E11 (không thiếu mục) | dsc-0037 |
| MSG_DISC_W01 (khác Part), W02 (đã yêu cầu), W03 (đổi sau PDF) | dsc-0034 (tkt-0057 part3 + tkt-0058) |
| Gửi lại (REQ-DISC-06), MSG_DISC_C07 | dsc-0001, 0016, 0019 |
| Request / dòng bị huỷ; dòng huỷ do disposition | dsc-0035; dkt của tkt-0012 (dsc-0030); dsc-0026 (tkt-0060, không còn ngày yêu cầu) |
| Additional đã nhận / đã xem xét | dsc-0039 / dsc-0040 |
| Hai lần sinh PDF | dsc-0001 (dpf-0001, 0002) |
| Gửi qua email | dsc-0001, 0002, 0011, 0020 |
| AdditionalDisclosureItem: đang dùng+hoạt động, chưa dùng, dùng+đã tắt, đã xoá | adi-0001..0003, 0004, 0005, 0006 |

### subcontracting

| Luồng | Bản ghi |
|---|---|
| SubPayment Paid / Unpaid | spy-0001 (Paid), spy-0002 (Unpaid) |
| Void | spy-0004 (tkt-0044), spy-0021 (tkt-0030) |
| Xoá theo ticket | spy-0016 (tkt-0024) |
| Cheque trùng (MSG_SUB_W04) | spy-0001, spy-0003 (CHQ-10452) |
| Trả cho công ty cũ (BR-SUB-09, MSG_SUB_W03) | spy-0005 (tkt-0044, agc-0002 nay là agc-0003) |
| Trả đủ / trả một phần / chưa trả | tkt-0007, 0056 / tkt-0043, 0011, 0020 / tkt-0016, 0022, 0051, 0058 |
| Open Worksheet bật | tkt-0001 (case-24117) và mọi ticket có agent (snp-0063..0083, mã `sub-worksheet`) |
| Case outgoing / incoming | case-24077, case-24098 và các case outgoing ở mục cases |
| MSG_SUB_E03 (có agent, thiếu phí) | tkt-0067 (agc-0001, không phí) |
| Phí giới thiệu không agent (nhóm "Unassigned" của báo cáo phí) | tkt-0050 (ReferralAmountToPay 60) |

## Bản ghi mẫu cho route động

| Trang | Id |
|---|---|
| `/clients/[id]` đầy đủ (case, ticket, tài liệu, financial, conflict check) | cli-0001 |
| client DISCRETE / đã xoá chỉ xem / xoá được | cli-0004 / cli-0044 / cli-0040 |
| `/cases/[id]` | case-24117 (Open, 2 ticket, +4 ngày); Closed: case-24171; chưa ticket: case-24233; nhiều lịch sử ngày toà: case-24083 |
| ticket | tkt-0001, tkt-0002 (POT P26-481733, P26-481734) |
| task | tsk-0002 (Open của usr-0001), tsk-0001 (Complete) |
| user | usr-0001 (admin), usr-0011 (tắt), usr-0012 (phải đổi mật khẩu) |
| office / court / tax / payment type / dãy số | off-0001 / crt-0001 (đủ dữ liệu, tab ghi chú), crt-0005 (mẫu York) / tax-0001 / pty-0001 / nsq-0001 |
| offense section / agent company / agent | osc-0001 / agc-0001 / agt-0001 |
| màn lịch sử | Client cli-0008, Case case-24117, ProgramSettings pgs-0001 |
| bank account | bka-0001 (general), bka-0003 (trust, 3 tháng chốt), bka-0004 (bar-0006 Regenerate), bka-0007 (chưa ngày cắt), bka-0008 (khoản mở đầu) |
| `/billing/[id]` | tkt-0002 (hoá đơn, cost, còn nợ 150.50); tkt-0014 (void + xuất lại); tkt-0004 (khác thuế); tkt-0011 (giảm CAP) |
| hoá đơn | inv-0046 (auto-bill), inv-0032 (Void) |
| payments | tkt-0019 (NSF), tkt-0026 (hoàn tiền), tkt-0035 (bad debt), tkt-0007 (void); phiếu thu pay-0023 |
| trust | cli-0002 (bị chặn xoá, lệnh ctf-0010), tkt-0049 (hụt tiền), tkt-0063 (Undone + thay cheque), tkt-0001/0002 |
| phiếu nộp | dpt-0004 (trust, đã đối chiếu), dpt-0008 (trust, mở), dep-0004 (general, Other Payment) |
| `/disclosure/[id]` | dsc-0001 (đã gửi, gửi lại); chưa gửi: dsc-0030 (FULL), dsc-0036 (Additional); lỗi E05/E04/E02/W01-W03/E11: dsc-0033 / 0032 / 0031 / 0034 / 0037; đã huỷ dsc-0035; Additional đã gửi dsc-0038, 0039, 0040 |
| `/subcontracting/[id]` | tkt-0043 (Paid, Unpaid, case-24077), tkt-0044 (Void, agent cũ), tkt-0024 (đã xoá); trang case: case-24117, case-24077 |

## Giá trị tự đặt

- **Chung**: mọi tên, địa chỉ, số điện thoại/fax, ngân hàng và số tài khoản, tên officer/prosecutor, câu chữ offense, mức surcharge, danh sách ngôn ngữ/nguồn/giấy phép, giá trị ProgramSettings (DaysChequeClears 5, phí 2.75/2.75/3.5, CompanyGST), dòng audit, số cheque/voucher, lý do, ghi chú, số tiền. Chữ hiển thị tiếng Anh; tên client tránh trùng tên user (Samuel Okonkwo, Wei Zhang).
- **W1**: `FileNumberClosed` dạng 40xxx; nhãn `SubContractDirection` None/Incoming/Outgoing; POT theo ba khuôn của BR-CASE-04 (`P26-481733` -> part3, 8 chữ số -> part1, chữ + 7 số -> part1); Victim Fine Surcharge theo bậc tự đặt (10..100 + 20/100 CAD); `Client.ClientImageFile` chỉ là tên file (cli-0001 có ảnh).
- **W3a**: vai usr-0003..0009 là STAFF ở off-0001..0003; `AuditEntry.Action` là nhãn Created/Updated/Deactivated/Soft-deleted; pty-0003 Visa và pty-0004 Mastercard là loại do admin thêm (không mã), loại `credit_card` có mã là pty-0007; agc-0005 "OTD In-house Agents" là công ty của văn phòng (subcontracting không dùng làm đích chuyển); AgentCourt không có khoá trong spec nên thêm `id` `acr-NNNN`.
- **W2**: Payment.TNR/TNS (tổng số dư dòng trước/sau; Bad Debt âm); tài khoản thẻ bka-0002 cho phiếu thu thẻ/debit; tài khoản trust theo office (off-0001 bka-0003, off-0002 bka-0005, off-0003 bka-0006, thẻ bka-0004); nhãn ClientTrustTransferType/Status theo catalog; RateType chỉ có `flat`.
- **W3b**: số fax (Part1/Part3 hoặc fax chung của court), lý do void/huỷ, chữ của mục bổ sung, người tạo; danh sách không có catalog dùng nhãn tiếng Anh: LineStatus (Not sent, Sent, Cancelled), Channel (Fax, Email); `ofc-0010` ("Test") là officer in trên một số PDF vì là officer của các case W1 đó, không có division.
- **Khớp lại giữa các nhóm**:
  - `Ticket.fkDisclosureID` cho mọi ticket có ngày yêu cầu; tkt-0060 bỏ ngày yêu cầu (dòng của dsc-0026 đã huỷ, BR-DISC-20).
  - Ready for Pickup đặt cho 6 ticket (Ready = d(-5), bỏ Received/Reviewed); 6 ticket còn lại đủ bốn ngày có Ready = d(-7) (VAL-DISC-05).
  - 17 ticket có agent + phí giới thiệu cho SubPayment; 17 case outgoing.
  - SnapShot: snp-0001..0023 gốc; snp-0024..0062 PDF của disclosure; snp-0063..0083 worksheet sub-contract; snp-0101..0268 chứng từ tài chính (mã loại giấy theo registry: `invoice`, `receipt-general`, `refund-general`, `receipt-bounced-general`, `deposit-slip` cho cả phiếu nộp general và trust, `trust-receipt`, `trust-receipt-bounced`, `trust-disbursement`, `trust-fee-receipt`, `bank-reconcile-monthly`, `bank-reconcile-outstanding`). Chứng từ trust và phiếu nộp không gắn ticket. Dãy id có khoảng trống snp-0084..0100.
  - Ngày cắt của bka-0003 và bka-0004 là ngày 1 của M-4 (tháng dương lịch), khớp BR-BNK-05 và tháng chốt đầu tiên; khoản treo mở đầu của bka-0003 dời sang M-5 (`mo(-5, 17/18)`) để vẫn nằm trước ngày cắt.

## Không có dữ liệu

- **Lưu StartNumber thành công (REQ-FIRM-07)**: mọi dãy đã cấp số (nsq-0001..0006 đều có `LastIssuedNumber`), chỉ thấy MSG_GLOBAL_E08 (BR-FIRM-13). Dãy không có StartNumber cũng không có hàng (`issueNumber` trả undefined).
- Khoá user sau 5 lần đăng nhập sai: trạng thái chạy, không phải dữ liệu.
- `WeightOver`, `GuiltyWeightOver` (firm-setup không nêu section nhóm weight).
- MSG_CASE_W11 (ngày nộp phạt ở tương lai): chỉ xảy ra khi người dùng nhập tay.
- Overpayment tách vào trust (chỉ qua luồng phiếu nhận trust); `UnrecoveredAmount > 0` trên NSF (cần refund trước, mọi NSF đảo đủ); Deposit/DepositTrust bị void (spec không có); MSG_GLOBAL_E22 (đảo lệnh chuyển sau cuối tháng).
- bka-0004 chưa có số dư đầu (ctt) ở ngày cắt.
- SubPayment cho case incoming (BR-SUB-22 dùng số của case, không dùng SubPayment); luồng affidavit không cần dữ liệu lưu.
