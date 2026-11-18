# Module cases — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label` exact). Trường mà SCR không đặt nhãn thì dùng nhãn trong bảng "Trường" của khối.
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; dialog dựng bằng `FormDialog` (tự đặt `dlg-<slug>` + `page-<slug>`), dialog chỉ đọc dựng bằng `Dialog` + `DialogBody` + `DialogFooter` (tự bọc `page-<slug>`). `Select` → `select-<scope>-<trường>`, ô khác → `input-<scope>-<trường>`.
- **Ba màn đã được người dùng duyệt ở bước khảo sát, giữ đúng bố cục** (ảnh `design-explore/B/shots/{list,form}.png`, `design-explore/C/shots/detail.png`):
  - danh sách `/cases`: tiêu đề "Cases", nút chính "Create Case", tab All/Open/Closed (có số đếm) bên trái, ô tìm bên phải, tám cột File #, Client, Status, Court, 1st Appearance Date, Total Fee, Balance Owing, Date Opened, menu ⋯ mỗi hàng;
  - tổng quan `/cases/[id]`: breadcrumb "Cases › 24117", tiêu đề `24117` (mono) và tên client, badge trạng thái, "Edit" chính, hai nút phụ, ⋯, bốn thẻ tóm tắt, thẻ thông tin ba nhóm Case, People, Court and offence, thẻ tab Tickets, Financial, Court History, Tasks;
  - dialog `Create Case`: nhóm "Case", "Court and offence", "Instructions and notes", chân "Fields marked * are required", Cancel, "Save and Add First Ticket". Các nhóm còn lại của SCR-CASE-11 (ngày toà, phí, sub contract) nối tiếp bên dưới trong cùng thân cuộn.
- Dialog mở bằng `?dialog=<slug>` qua `useDialogParam("<slug>", { clear: [...] })` (Đợt 0, `plan/_shared.md` §5): đóng bỏ `dialog` và **mọi tham số riêng của dialog** trong `clear`, giữ tham số khác (`edit`, `tab`, `case`, `client`…); mở kèm tham số bằng `d.openWith({ ... })`. `clear` của từng dialog: `cases-create` `["client", "returnTo"]`; `cases-quick-view` `["case"]`; `cases-ticket` `["ticket", "office"]`; `cases-court-date` `[]`; `cases-court-history` `[]`; `cases-court-documents` `[]`; `cases-history` `["ticket"]`. Hộp nhỏ không có dòng riêng trong PROTOTYPE-PLAN (hộp lý do, xác nhận đóng và mở lại Case, hộp thêm Officer, hộp đính kèm tệp) mở bằng state của trang.
- **Hộp lý do** (xoá ticket, xoá tệp, xoá dòng nhật ký): dùng `ReasonDialog` của `@/shared/ui` (Đợt 0), không viết lại: `<ReasonDialog slug title message confirmLabel tone isOpen onOpenChange onConfirm={(reason) => …} requiredMessage? />`; testid `dlg-<slug>`, thân `page-<slug>`, ô `input-<slug>-reason`, nút `<slug>-btn-cancel` và `<slug>-btn-confirm` (không phải `-btn-save`). Mỗi nơi dùng: `cases-ticket-delete` (title "Delete Ticket", `message={msg("MSG_CASE_C10")}`, `confirmLabel="Delete Ticket"`, `tone="danger"`, `requiredMessage={msg("MSG_GLOBAL_E01")}`), `cases-file-delete` (title "Delete File", `confirmLabel="Delete File"`, `tone="danger"`), `cases-entries-delete` (title "Delete Entries", `confirmLabel="Delete Entries"`, `tone="danger"`). Thiếu lý do: MSG_GLOBAL_E13 (hoặc E01 cho ticket) do `ReasonDialog` tự hiện.
- **Lịch sử và audit**: bảng lịch sử dùng `HistoryDialog` / `HistoryTable` + `historyRows` của Đợt 0; mọi chỗ ghi audit dùng `logAudit` của `@/entities/audit-entry` (`logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })`, `userId = useSession()?.id`); module không có bản riêng. Mọi chỗ trong plan viết `logAudit({...})` hiểu là có `userId`.
- **Tiền**: mọi số tiền của ticket, Case, invoice chỉ tính qua `@/shared/lib/ticket-money` (DESIGN §5 Tiền; `plan/_shared.md` §1); module không viết công thức Balance Owing, trust, CAP hay phát hành invoice. Làm tròn: `roundHalfEven`.
- **Dialog cần thao tác của module khác** (ruling P19): dialog nào ghi dòng phí hoặc phát hành invoice là **widget** (không phải feature): `cases-court-date` (phí lần ra toà, `planAppearanceFee` + `createTicketBillable` + `planInvoiceIssue`). Hàm tính dùng chung nằm ở `shared/lib`, hàm ghi dùng chung (`logAudit`, `openSnapshot`) ở entity slice.
- Mục ⋯ của hàng và của `PageHeader.more` sai trạng thái dùng `RowAction.isDisabled` + `disabledReason` (không chặn bằng toast); mục mà vai không có quyền thì ẩn (`isHidden`); mục mà SCR ghi hiện theo trạng thái (Close File / Reopen) giữ `isHidden`. Nút Delete của chân form bị chặn dùng `isDeleteDisabled` + `deleteDisabledReason`. Lý do mờ kiểu quy trình ("Add a ticket first.", "Save the ticket first.", "Save the witness first.", "Preview the report first.") không trỏ BR, chấp nhận (điều kiện quy trình, không phải luật nghiệp vụ).
- Xác nhận có/không (MSG_CASE_C…): `ConfirmDialog` (`tone="default"`, focus đầu ở Cancel). Câu hỏi nối nhau (sau lưu ticket mới, sau New Court Date) chạy tuần tự: hộp sau chỉ mở sau khi hộp trước đóng. Mã có chỗ chèn (`MSG_CASE_C02`, `MSG_CASE_C11`): ghép từ `MESSAGE_PARTS` (`[phần đầu, giá trị, phần cuối].join(" ")`); mã có `{n}` dùng `msg(code, { n })`.
- Lưu thành công: `toast.success("<Object> saved")` (`<Object>` = tên đối tượng: "Case", "Ticket", "Witness"…) rồi đóng dialog hoặc về trang xem. Thiếu bắt buộc: tóm tắt lỗi MSG_GLOBAL_E13 cộng lỗi tại ô.
- In, PDF, Preview (thư, giấy nộp toà, Work Sheet, báo cáo): INT-PDF không có thật. Bấm hiện `toast.success("PDF ready")`; khi spec bắt buộc ghi dấu vết (REQ-CASE-21, 22) thì ghi thêm `createSnapShot` và `createReportHistory` với `ReportName` và `ReportCode` của loại giấy (ReportCode: kebab-case của tên, vd `interpreter-request`). Preview mở `Dialog size="lg"` hiện bản xem chỉ đọc.
- Trang chỉ ROLE-ADMIN (`/cases/letter-templates`): ROLE-STAFF vào bằng URL thấy `PageBody data-testid="page-cases-letter-templates"` + `PageHeader` chỉ có tiêu đề "Letter Templates" + `<NoAccess backHref="/cases" backLabel="Back to Cases" />` (DESIGN §5 Quyền; testid `no-access`, `no-access-btn-back`).
- Bộ lọc (DESIGN §5 Bộ lọc): `/cases` chỉ có tab trạng thái và ô tìm (không có ô lọc thứ ba); `/cases/watch-list` có hàng lọc từ hai ô nên dùng `FilterBar`.
- Dialog Create Case quay về trang đã đến: `?returnTo=<href>` (clients truyền, xem `plan/clients.md`); Cancel và đóng dialog `router.push(returnTo)` nếu có, không thì ở lại `/cases`.
- Tham số của dialog ticket: ticket mới nhận `&ticket=new`; `&ticket=<id>` chọn ticket; thiếu `ticket` thì ticket đầu tiên (sắp theo `CustomerTicketNumber`) hoặc, nếu Case chưa có ticket, thành ticket mới.
- Id Case do `createCase` sinh (`case-<số lớn nhất + 1>`) có thể khác `FileNumber` cấp từ dãy `file-number`. Điều hướng luôn dùng `id` trả về của `createCase`, không dựng id từ `FileNumber`.

### Phân tầng (FSD)
- Trang: `src/pages/cases-list`, `cases-detail` (xem, sửa, tab Financial), `cases-witnesses`, `cases-letters`, `cases-ticket-history`, `cases-work-sheet`, `cases-watch-list`, `cases-letter-templates`.
- Dialog là widget, trang cha ghép vào (thân vẫn mang `page-<slug>`, không có `src/pages/<slug>` hay `app/` cho dòng dialog): `src/widgets/cases-create`, `cases-quick-view` (trên `/cases`); `cases-ticket`, `cases-court-date`, `cases-court-history`, `cases-court-documents`, `cases-history` (trên `/cases/[id]`).
- Nội dung tab Financial dùng ở xem và sửa: `src/widgets/cases-financial` (gốc `data-testid="page-cases-financial"` ở cả hai chế độ).
- Khối trang đầu và tìm toàn cục: `src/widgets/cases-today`, `src/widgets/cases-search`.
- Mã dùng chung: **một** slice `src/features/cases-core` (tầng features nên pages và widgets đều import được; widget không import widget, feature không import feature). Chứa:
  - `case-money.ts`: **chỉ gom hook, không có công thức**. `useTrustBalances()` (đoạn chuẩn ở `plan/_shared.md` §2, gọi `trustBalances` của `@/shared/lib/trust-balance`) và `useCaseMoneyMap()` → `Map<caseId, CaseMoney & { capUsed: number }>` gọi `caseMoney(...)`, `ticketFee(...)` của `@/shared/lib/ticket-money` (xem "Logic giả").
  - `case-queries.ts`: `useCaseTickets(caseId)` (ticket chưa xoá, sắp `CustomerTicketNumber`), `upcomingCourtTickets({from, to})`, `nextCourtLabel(case)`.
  - `case-lookups.ts`: tên và `SelectOption[]` cho Client, Court, Icon, Officer, User, TicketType, Agent, AgentCompany, Office, OffenseSection, OffenseWording, Disposition, Probation, Source (chỉ mục `ynIsActive && !ynDeleted` cộng mục đang chọn dù đã tắt, CBR-21); `courtOptionsForIcon(iconId)`.
  - `case-fields.tsx`: các `FormSection` dùng chung của Create Case và sửa Case: `CaseCourtSection`, `CaseDatesSection`, `CaseFeeSection`, `CaseSubContractSection`, hàm `validateCase(draft)` và `computeFeeTotal(fee, dateOpened)`.
  - `case-actions.tsx`: `useCloseReopenCase()` trả `request(case)` + `<CloseReopenDialog/>` (MSG_CASE_C08 / C09).
  - `ticket-logic.ts`: `partFromPot(pot)` (BR-CASE-04), `victimFineSurcharge(fine)` (BR-CASE-18), `deleteBlockers(ticketId)` (CBR-02, CBR-03), `runInitialTasks(ticket)`, `isDiscrete(client)` (`Client.fkContactMethod` mang `SystemCode === "discrete"`, BR-CASE-23).
  - `case-links.ts` (href nội bộ và sang module khác). Không có `reason-dialog.tsx`, `audit.ts`, history hay `openSnapshot` riêng: dùng `ReasonDialog`, `HistoryDialog`, `logAudit`, `openSnapshot` của Đợt 0.

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useCases`, `getCase`, `createCase`, `updateCase` (`case`) | mọi trang | có |
| `useTickets`, `getTicket`, `createTicket`, `updateTicket` (`ticket`) | ticket, tab Tickets, báo cáo | có |
| `useCourtHistories`, `createCourtHistory` (`court-history`) | SCR-CASE-03, 04 | tạo |
| `useWitnesses`, `createWitness`, `updateWitness`, `removeWitness` (`witness`); `useConflictCheckWitnesses`, `createConflictCheckWitness` | SCR-CASE-05 | có |
| `useSavedLetters`, `createSavedLetter`; `useLetterTemplates`, `updateLetterTemplate` | SCR-CASE-06, 13 | có |
| `useReportHistories`, `createReportHistory`, `updateReportHistory` (`report-history`); `useSnapShots`, `createSnapShot`, `updateSnapShot` (`snap-shot`) | SCR-CASE-07, 08, 09 | có |
| `useClients` | tên client, tìm | không |
| `useCaseTasks`, `createCaseTask` (`case-task`); `useInitialTasks` (`initial-tasks`) | tab Tasks, Initial Tasks | tạo task |
| `useTicketBillables`, `useCosts`, `useInvoices` | số tiền Case (`caseMoney`, `ticketFee`, `ticketPaid`), kiểm xoá ticket | không |
| `useClientTrustTransactions`, `useClientTrustTransactionTickets`, `useClientTrustTransactionStatuses`, `usePaymentTypes`, `useDepositTrusts`, `useProgramSettings` | đầu vào của `trustBalances` (đoạn `useTrustBalances` ở `_shared.md` §2) | không |
| `useSubPayments`, `useDisclosures` | kiểm xoá ticket (SubPayment đã trả), trạng thái disclosure | không |
| `createTicketBillable`, `updateTicketBillable` (`ticket-billable`); `createInvoice` (`invoice`); `useAutoBillings`, `useAutoBillingActions`, `useBillableItems`, `useRateTypes` | phí lần ra toà ("Bill" ở `cases-court-date`): `planAppearanceFee` rồi `createTicketBillable`, rồi `planInvoiceIssue` | tạo |
| `useAuditEntries` (`audit-entry`) cùng `logAudit`, `historyRows` | `cases-history`, ghi audit | tạo |
| `openSnapshot` (`snap-shot`) | mở PDF đã lưu (dòng của Ticket History) | không |
| `issueNumber` (`number-sequence`) | cấp File #, closed-file number, số invoice | cấp số |
| `useTaxRates`, `useSurchargeCalcs`, `useCourts`, `useIcons`, `useOfficers`, `useOffices`, `useUsers`, `useAgents`, `useAgentCompanies`, `useInterpreteurs`, `useTicketTypes`, `useOffenseSections`, `useOffenseWordings`, `useDispositions`, `useProbations`, `useDocumentTypes` | danh mục | không |

### Nav
Hai mục đã có trong `src/app/nav.ts` (nhóm Work, cả hai vai): "Cases" (`/cases`) và "Watch List" (`/cases/watch-list`). Không sửa. `/cases/letter-templates` không là mục menu: vào từ ⋯ của `/cases` (chỉ ROLE-ADMIN). [ĐỀ XUẤT: spec ghi "menu Documents & Letters", overview không có mục đó; plan đặt trong ⋯ của danh sách]

### Quyền theo vai
`useSession()?.role`. Chỉ ROLE-ADMIN: `/cases/letter-templates` và mục "Letter templates"; "Refund" ở dialog ticket (SCR-CASE-02); "Trust Disbursement" ở dialog ticket; báo cáo "All Offence Stats" của Watch List; sửa dòng nhật ký, "Delete Selected" ở Ticket History (BR-CASE-32). ROLE-STAFF và ROLE-ADMIN: mọi thứ còn lại.

### Logic giả (chỉ demo)
- **Số tiền của Case** (REQ-BIL-09, D-GLOBAL-46, D-CASE-78): **chỉ qua `@/shared/lib/ticket-money`** (và `trust-balance`), module không có công thức riêng. Ticket của Case = ticket chưa xoá có `fkTicketFileNumberID === case.id`.
  ```ts
  const trust = useTrustBalances();                                  // _shared.md §2
  const m = caseMoney(kase.FeeTotal, ticketIds, fees, costs, trust); // { feeTotal, inTrust, owing, beforeCap }
  ```
  - **Total Fee** = `m.feeTotal` (`Case.FeeTotal`).
  - **Amount in Trust** = `m.inTrust` = Σ số **khả dụng** theo ticket (`trustBalances().available`; ruling P20, SCR-CASE-16, SCR-CASE-12, D-GLOBAL-46, D-CASE-78). Khi có ticket của Case mang `hasUnavailable` thì ô tóm tắt có `hint="Available funds only"` [ĐỀ XUẤT: chữ do plan đặt]. Ô "Amount in Trust" của dialog ticket: `trust.get(ticketId)?.available ?? 0`.
  - **Balance Owing** = `m.owing` (REQ-BIL-09, gồm chi phí); nhãn "Not yet capped" khi `m.beforeCap` (D-CASE-66). Danh sách `/cases` lấy `owing` của từng Case bằng `caseMoney` (hoặc `owingByTicket` cộng theo Case).
  - **CAP Used** (dòng "CAP đã dùng" của SCR-CASE-14, D-CASE-86) = Σ theo ticket của `ticketFee(feesCủaTicket, [])` (người gọi lọc từng ticket; không gồm chi phí), so với `Case.FeeTotal`.
  - **Work Sheet**: "Payments to date" = Σ theo ticket của `ticketPaid(fees, costs)`; "Total Balance Due" = `m.owing`; "Fee/Total" = `Case.FeeTotal`.
  - Kiểm: case-24117 → Total Fee $1,356.00, Amount in Trust $750.00, Balance Owing $428.50 (tkt-0001 278.00, tkt-0002 150.50).
- **Fee Total** (`computeFeeTotal`, BR-CASE-44): thuế suất = `TaxRate` chưa xoá, `ynIsActive`, không mang `SystemCode`, có `DateEffective` ≤ `DateOpened` mới nhất (chọn thuế mặc định như BR-FIRM-15; lib chưa có hàm riêng cho Case); `FeeTotal = roundHalfEven(Fee × (1 + TaxRate/100))` (`roundHalfEven` của `ticket-money`). `Fee` trống thì `FeeTotal` trống. Có `Fee` mà không có thuế suất: `msg("MSG_GLOBAL_E16")`, không lưu, không cấp số.
- **Cấp số** (BR-CASE-01, BR-CASE-19): `issueNumber("file-number")` khi tạo Case, `issueNumber("closed-file-number")` khi đóng lần đầu; trả `undefined` thì `toast.error(msg("MSG_GLOBAL_E15"))` và không lưu.
- **Đóng Case** (BR-CASE-19): `ConfirmDialog` `msg("MSG_CASE_C08")` (confirm "Close File"); xác nhận thì `Status:"Closed"`, `DateClosed` = hôm nay, `FileNumberClosed` giữ nếu đã có, chưa có thì cấp; `logAudit({entity:"Case", field:"Status", oldValue:"Open", newValue:"Closed"})`. Mở lại: `msg("MSG_CASE_C09")` (confirm "Reopen"); `Status:"Open"`, xoá `DateClosed`, giữ `FileNumberClosed`. Không chặn theo disposition, nợ hay trust.
- **Part từ POT** (BR-CASE-04, `partFromPot`): bỏ khoảng trắng; `part3` nếu dài dưới 8 ký tự, hoặc hai ký tự đầu đều không phải số, hoặc không toàn số và dài hơn 8 mà không có dạng "ký tự đầu không phải số + 7 chữ số cuối"; còn lại `part1`. Đổi POT chỉ điền lại Part khi Part còn trống hoặc vẫn bằng gợi ý của POT cũ.
- **Victim Fine Surcharge** (BR-CASE-18, `victimFineSurcharge(fine)`): bậc `SurchargeCalc` chưa xoá, `ynIsActive`, `LowerRange ≤ fine ≤ (UpperRange ?? ∞)`; kết quả `SetAmount` nếu có, không thì `roundHalfEven(fine × PercentAmount / 100)`; không bậc nào thì 0. Đổi "Fine to Pay" khi ô VFS đã bị sửa tay (khác giá trị tính từ "Fine to Pay" cũ): `ConfirmDialog` `msg("MSG_CASE_C14")` (confirm "Replace").
- **Nhóm trường theo section** (BR-CASE-07): `OffenseSection.FieldGroupCode === "speeding"` hiện "Speed Going", "Speed In A"; `"weight"` hiện "Weight Over". Nhóm gốc theo "Offence Section", nhóm guilty theo "Guilty Offence Section", độc lập. Đổi section sang section không dùng nhóm đang có giá trị: `ConfirmDialog` `msg("MSG_CASE_C06")` (confirm "Clear values"). Nhóm đang hiện mà còn trống khi lưu: `toast.warning(msg("MSG_CASE_W05"))`, vẫn lưu.
- **Kiểm xoá ticket** (`deleteBlockers(ticketId)`, CBR-02, CBR-03): có `ClientTrustTransactionTickets` của ticket (kể cả đã đảo) → vi phạm `MSG_GLOBAL_E02`; có `Invoice` `Issued` của ticket, hoặc `SubPayment` có `DatePaid` mà `!ynVoid` → vi phạm `MSG_GLOBAL_E03` (kèm danh sách số invoice). Có vi phạm: nút "Delete" của dialog ticket **mờ** (`isDeleteDisabled`) với `deleteDisabledReason` = các câu của mọi vi phạm nối bằng một khoảng trắng (báo cùng một lần), không hỏi lý do; `onDelete` vẫn kiểm lại và `return`. Không vi phạm: `ReasonDialog` `cases-ticket-delete` (dòng đầu `msg("MSG_CASE_C10")`); xác nhận thì `updateTicket(id,{ynDeleted:true})`, `logAudit({ entity:"Ticket", recordId:id, action:"Soft-deleted", reason, userId })`, `toast.success("Ticket deleted")`.
- **Task khởi tạo** (`runInitialTasks`, BR-CASE-34, REQ-TSK-06): `ConfirmDialog` `msg("MSG_CASE_C03")` (confirm "Create tasks"); xác nhận thì với mỗi `InitialTasks` chưa xoá có `TicketType === ticket.TicketPart` mà ticket chưa có task cùng `TaskDescription` (so chữ cắt hai đầu, không phân biệt hoa thường): `createCaseTask({ fkTicketID, TaskDescription, DateEntered: hôm nay, DateDue: hôm nay + NumberDays, ReminderDate: DateDue, ynShowOnCaseHistory:false, ynDeleted:false })`. Không có mẫu cho Part: `toast.info(msg("MSG_TSK_I01"))`; mọi mẫu đã có task: `toast.info(msg("MSG_TSK_I02"))`; tạo được n > 0: `toast.success("n task(s) created")`.
- **Tải lại và người khác vừa sửa** (MSG_GLOBAL_E05): không mô phỏng.
- **Ngày**: hôm nay tính ở trình duyệt.

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Cases" | bấm | `/cases` | | Chuẩn bị ngày toà 2 |
| Menu "Watch List" | bấm | `/cases/watch-list` | | Chuẩn bị ngày toà 1 |
| Trang đầu "Upcoming court dates" | bấm link | `/cases/watch-list` (báo cáo "Upcoming Cases") | | Chuẩn bị ngày toà 1 |
| `/cases` | bấm cả hàng hoặc "File #" | `/cases/<id>` | | Chuẩn bị ngày toà 2 |
| `/cases` | nút chính "Create Case" | `/cases?dialog=cases-create` | Save and Add First Ticket: `/cases/<newId>?dialog=cases-ticket&ticket=new`. Cancel: về `/cases` (mở từ client: về trang client đã đến, theo `?returnTo=`) | Tiếp nhận 4 |
| `/cases` hàng ⋯ "Open Case" | bấm | `/cases/<id>` | | |
| `/cases` hàng ⋯ "Quick View" | bấm | `/cases?dialog=cases-quick-view&case=<id>` | "Close" bỏ `?dialog=` | |
| `/cases` hàng ⋯ "Close File" / "Reopen" | bấm | hộp xác nhận | ở lại `/cases`, hàng đổi badge, toast | |
| `/cases` ⋯ đầu trang "Watch List" | bấm | `/cases/watch-list` | | Chuẩn bị ngày toà 1 |
| `/cases` ⋯ đầu trang "Letter templates" (chỉ ROLE-ADMIN) | bấm | `/cases/letter-templates` | breadcrumb "Cases" về `/cases` | |
| `/cases?dialog=cases-quick-view` | tên client | `/clients/<clientId>` | | |
| `/cases?dialog=cases-quick-view` | "Open Case" | `/cases/<id>` | | |
| `/cases?dialog=cases-quick-view` | "Add New Case" | `/cases?dialog=cases-create&client=<clientId>` | | |
| `/cases/<id>` | nút chính "Edit" | `/cases/<id>?edit=1` | Save: `/cases/<id>` kèm toast. Cancel: `/cases/<id>` | |
| `/cases/<id>` | nút phụ "+ New Ticket" (ẩn khi Closed) | `?dialog=cases-ticket&ticket=new` | Save: đóng dialog, hàng mới ở tab Tickets, toast; ticket đầu tiên và Case chưa đóng: chuỗi hộp hỏi (xem khối `cases-ticket`) | Tiếp nhận 4 |
| `/cases/<id>` | nút phụ "New Court Date" | `?dialog=cases-court-date` | Save: đóng, chuỗi hộp hỏi: "Bill" (tạo dòng phí và invoice, xem ở `/billing/<ticketId>`), gợi ý thư theo loại lần ra toà cũ (→ `/cases/<id>/letters?type=<tên thư>`), Trial Notice khi lần đầu có ngày toà; toast | Chuẩn bị ngày toà 6, 7 |
| `/cases/<id>` | bấm cả hàng của tab Tickets | `?dialog=cases-ticket&ticket=<id>` | | Chuẩn bị ngày toà 6 |
| `/cases/<id>` ⋯ "Court History" | bấm | `?dialog=cases-court-history` | "Close" | |
| `/cases/<id>` ⋯ "Financial" | bấm | `?tab=financial` (tab Financial ở chế độ chỉ đọc) | | |
| `/cases/<id>` ⋯ "Letters" | bấm | `/cases/<id>/letters` | breadcrumb về `/cases/<id>` | Chuẩn bị ngày toà 7 |
| `/cases/<id>` ⋯ "Work Sheet" | bấm | `/cases/<id>/work-sheet` | breadcrumb về `/cases/<id>` | |
| `/cases/<id>` ⋯ "Court Documents" | bấm | `?dialog=cases-court-documents` | Generate: đóng, toast | Chuẩn bị ngày toà 6 |
| `/cases/<id>` ⋯ "History" | bấm | `?dialog=cases-history` | "Close" | |
| `/cases/<id>` ⋯ "Tasks" | bấm | `/tasks?case=<id>` | breadcrumb của tasks về `/cases/<id>` | |
| `/cases/<id>` ⋯ "Trust Payment" | bấm | `/trust-accounting?dialog=trust-accounting-receipt&ticket=<ticketId đầu tiên>&returnTo=/cases/<id>` | trust-accounting lo tiếp; Save/Cancel quay về `returnTo` | Tiếp nhận 6 |
| `/cases/<id>` ⋯ "Disclosure Request" | bấm | `/disclosure/new?case=<id>` | disclosure lo tiếp | Chuẩn bị ngày toà 3 |
| `/cases/<id>` ⋯ "Disclosure" | bấm | `/disclosure/cases/<id>` | | |
| `/cases/<id>` ⋯ "Sub Contracting" | bấm | `/subcontracting/<id>` | | |
| `/cases/<id>` ⋯ "Close File" / "Reopen" | bấm | hộp xác nhận | ở lại, badge và banner đổi, toast | |
| `/cases/<id>` tab Court History | (chỉ đọc) | | | |
| `/cases/<id>` tab Tasks | bấm cả hàng | `/tasks?dialog=tasks-task&task=<taskId>&case=<id>` | | |
| `/cases/<id>` InfoPanel "Client" | bấm tên | `/clients/<clientId>` | | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Witnesses" | bấm | `/cases/<id>/witnesses?ticket=<ticketId>` | breadcrumb về `/cases/<id>` | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Ticket History" | bấm | `/cases/<id>/ticket-history?ticket=<ticketId>` | | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "History" | bấm | `/cases/<id>?dialog=cases-history&ticket=<ticketId>` | | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Initial Tasks" | bấm | hộp hỏi tại chỗ | toast | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Sub Contract Fee" | bấm | `/subcontracting?dialog=subcontracting-payments&ticket=<ticketId>&client=<clientId>` | | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Payment" (cả hai vai) | bấm | `/payments?dialog=payments-payment&ticket=<ticketId>&returnTo=/cases/<id>` | payments lo tiếp; Save/Cancel quay về `returnTo` | Thu tiền 4 |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Refund" (chỉ ROLE-ADMIN) | bấm | `/payments?dialog=payments-refund&ticket=<ticketId>&returnTo=/cases/<id>` | payments lo tiếp; Save/Cancel quay về `returnTo` | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Trust Payment" / "Trust Disbursement" (chỉ ROLE-ADMIN) | bấm | `/trust-accounting?dialog=trust-accounting-receipt&ticket=<ticketId>&returnTo=/cases/<id>` / `…trust-accounting-disbursement&ticket=<ticketId>&returnTo=/cases/<id>` | | |
| `/cases/<id>?dialog=cases-ticket` ⋯ "Billing" | bấm | `/billing/<ticketId>` | | Lập hoá đơn 2 |
| `/cases/<id>?dialog=cases-ticket` | "Delete" (mờ kèm lý do MSG_GLOBAL_E02 / E03 khi ticket còn giao dịch trust, invoice chưa void hoặc SubPayment đã trả) | hộp lý do | xoá xong: đóng dialog, toast | |
| `/cases/<id>/witnesses` | breadcrumb | `/cases/<id>` | | |
| `/cases/<id>/witnesses`, `/ticket-history` | "Back to ticket" | `/cases/<id>?dialog=cases-ticket&ticket=<ticketId>` | | |
| `/cases/<id>/letters`, `/work-sheet` | breadcrumb | `/cases/<id>` | | |
| Ô tìm toàn cục, nhóm "Cases" | chọn kết quả | `/cases/<id>` | | Chuẩn bị ngày toà 2 |
| Ô tìm toàn cục, nhóm "Tickets" | chọn kết quả | `/clients/<clientId>?tab=tickets&ticket=<ticketId>` (đích do clients dựng) | | |
| clients: nút "Add New Case", hàng tab Cases/Tickets | (inbound) | `/cases?dialog=cases-create&client=<id>`, `/cases/<id>`, `/cases/<id>?dialog=cases-ticket&ticket=<id>` | | |
| firm-setup, disclosure, subcontracting, billing, payments (inbound) | bấm tên Case hoặc ticket | `/cases/<id>` hoặc `/cases/<id>?dialog=cases-ticket&ticket=<id>` | | |

## /cases — `page-cases-list` (trang) · nguồn SCR-CASE-15
**Thiết kế**
- **Mục đích:** tìm Case, thấy ngay Case nào còn mở, ngày toà kế và số còn nợ, rồi mở hồ sơ hoặc xem nhanh (REQ-CASE-17, REQ-CASE-38).
- **Phải thấy ngay:** "File #", "Client", "Status", "1st Appearance Date", "Total Fee", "Balance Owing".
- **Trạng thái màn:** không có Case: `EmptyState title="No cases yet."` (nút `secondary` "Create Case"); tìm không khớp: `EmptyState title='No case matches "<chữ tìm>".'`; Case đã xoá mềm và client đã xoá không có trong danh sách (CBR-21); "1st Appearance Date" trống thì ô để trống; ngày toà của Case Open trước hôm nay tô `--color-danger` (`DateCell overdue`).
- **Nút:** chính ["Create Case"] · phụ — · ⋯ đầu trang ["Watch List", "Letter templates" (chỉ ROLE-ADMIN)] · nguy hiểm — · mờ — . ⋯ của hàng ["Open Case", "Quick View", "Close File" / "Reopen"].
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Cases", primary "Create Case" với icon Plus, more) · `DataTable fillHeight` (`toolbarStart` = `StatusTabs aria-label="Status"` [All, Open, Closed] có số đếm; `search` bên phải) · `rowActions` ⋯ · `FormDialog` Create Case và `Dialog` Quick View ghép vào trang.
**File:** `app/cases/page.tsx` (re-export `@/pages/cases-list`) · `src/pages/cases-list/index.tsx` · mount `CasesCreateDialog`, `CasesQuickViewDialog`, `CloseReopenDialog`.
**Dữ liệu:** `useCases().filter(!ynDeleted)` loại Case của client đã xoá (`getClient(fkClientID)?.ynDeleted`); `useCaseMoneyMap()` (gom `caseMoney`) cho "Balance Owing"; tên client = `clientName`. Sắp mặc định File # giảm dần (cột `allowsSorting` cho File #, 1st Appearance Date, Total Fee, Balance Owing, Date Opened). Đếm tab theo `Case.Status`. Ô tìm: chuỗi bằng đúng `String(FileNumber)` hoặc `String(FileNumberClosed)`; ô trống thì tất cả. 25 dòng mỗi trang.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Search by File # or Closed File # | ô tìm | `DataTable search={{ searchLabel: "Search by File # or Closed File #", searchPlaceholder: "Search by File # or Closed File #" }}` | `input-cases-search` | Không | khớp đúng số |
| Status | lọc trạng thái | `StatusTabs aria-label="Status"` items All (mặc định), Open, Closed | `cases-status-tabs` (tab `-all`, `-open`, `-closed`) | Không | số đếm trong tab |
| File # | Case.FileNumber | cột `isRowHeader`, `width 120`, `allowsSorting`; `Link` (`Mono`) tới `/cases/<id>` | `cases-link-file`; `th-cases-file` | — | |
| Client | Client.FirstName, Client.Lastname | cột (không `width`) | `th-cases-client` | — | |
| Status | Case.Status | cột `width 112`; `Badge` Open (tone open) / Closed (tone closed) | `th-cases-status` | — | |
| Court | Case.fkCourtID | cột | `th-cases-court` | — | |
| 1st Appearance Date | Case.1stApp | cột `width 200`, `allowsSorting`, `DateCell overdue={Status==="Open" && date < hôm nay}` | `th-cases-1st-appearance-date` | — | |
| Total Fee | Case.FeeTotal | cột `width 132`, `align:"right"`, `MoneyCell` | `th-cases-total-fee` | — | |
| Balance Owing | số còn nợ theo Case | cột `width 148`, `align:"right"`, `MoneyCell owing` | `th-cases-balance-owing` | — | tô `--color-danger` khi > 0 |
| Date Opened | Case.DateOpened | cột `width 140`, `DateCell` | `th-cases-date-opened` | — | |
Hàng: `rowDataAttrs → data-row="case" data-file-number={FileNumber}`; bảng `data-testid="tbl-cases"`, `aria-label="Cases"`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Create Case" (`cases-btn-create`, primary) | luôn | `?dialog=cases-create` | |
| ⋯ đầu trang (`cases-header-btn-more`) "Watch List" (`cases-btn-watch-list`) | luôn | `/cases/watch-list` | |
| ⋯ đầu trang "Letter templates" (`cases-btn-letter-templates`) | chỉ ROLE-ADMIN | `/cases/letter-templates` | |
| Hàng ⋯ (`cases-btn-more`) "Open Case" (`cases-btn-open`) | luôn | `/cases/<id>` | |
| Hàng ⋯ "Quick View" (`cases-btn-quick-view`) | luôn | `?dialog=cases-quick-view&case=<id>` | |
| Hàng ⋯ "Close File" (`cases-btn-close-file`) | `Status === "Open"` | `useCloseReopenCase().request` | MSG_CASE_C08, MSG_GLOBAL_E15 |
| Hàng ⋯ "Reopen" (`cases-btn-reopen`) | `Status === "Closed"` | như trên | MSG_CASE_C09 |
| Cả hàng | bấm | `/cases/<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Lỗi tải: `DataTable error="Cases could not be loaded. Try again."`.

## /cases?dialog=cases-create — `page-cases-create` (dialog trên /cases) · nguồn SCR-CASE-11
**Thiết kế**
- **Mục đích:** mở Case mới cho client rồi nhập ngay ticket đầu tiên (REQ-CASE-01).
- **Phải thấy ngay:** "File #" (chỉ đọc, "Assigned on save"), "Client", "Office", "Date Opened"; lỗi ngày MSG_CASE_E10; lỗi số tiền âm MSG_CASE_E11.
- **Trạng thái màn:** mở từ client: "Client" điền sẵn từ `?client=<id>`; "Office" mặc định office của người đăng nhập (`useUsers` theo `session.id` → `fkOfficeID`), "Date Opened" hôm nay, "Interviewer" người đăng nhập; chọn "Court" thì điền "ICON" và "Filing Form" (từ `Court.fkIconID`, `Court.DefaultFilingForm` nếu có); chọn "ICON" thì "Court" chỉ liệt kê Court của ICON đó; "Sub Contract" mặc định None.
- **Nút:** chính ["Save and Add First Ticket"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền (dialog thêm mới).
- **Bố cục:** `FormDialog slug="cases-create" title="Create Case" size="lg" submitLabel="Save and Add First Ticket"` · lưới 6 cột, 6 `FormSection` theo thứ tự: "Case", "Court and offence", "Instructions and notes", "Court date", "Fee", "Sub contract".
**File:** `src/widgets/cases-create/index.tsx` (`CasesCreateDialog`), dùng `features/cases-core/case-fields.tsx`.
**Dữ liệu:** lưu: `createCase({ FileNumber: issueNumber("file-number"), fkClientID, DateOpened, fkInterviewerID, Status:"Open", ynDeleted:false, TicketDate, fkIconID, fkCourtID, fkOfficerID, ynAccident, ynCVOR, FilingForm, DateFiled, "1stApp", Time, Rm, dtDateRetained, ynProBono, Fee, FeeTotal, ynDisableCappedBilling, SubContractDirection, fkIncomingCompanyID, SpecialInstructions, Notes })`, ghi `logAudit({entity:"Case", action:"Created"})`, `toast.success("Case created")`, rồi `router.push("/cases/<id>?dialog=cases-ticket&ticket=new&office=<officeId>")` (Office của form làm office của ticket đầu, D-CASE-83). Thêm Officer tại chỗ: nhập "Charging Officer" bằng số badge chưa có (`allowsCustomValue`) hoặc chỉ khớp Officer `ynRetired` thì `ConfirmDialog` `msg("MSG_CASE_C07")` (confirm "Add officer") mở hộp state `FormDialog slug="cases-officer" size="md"` (Badge Number điền sẵn, Last Name bắt buộc, First Name), lưu xong chọn officer mới (BR-CASE-33).
**Trường** (thứ tự SCR; nhãn đầu tiên trong ngoặc kép của SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Case") | | | | | |
| File # | Case.FileNumber | `ReadOnlyField` span 2, chữ "Assigned on save" | `input-case-create-file-number` | — | cấp khi lưu |
| Client | Case.fkClientID | `ComboBox` span 4 (placeholder "Type a client name") | `input-case-create-client` | Có | MSG_GLOBAL_E13 |
| Office | "Office" | `Select` span 2 | `select-case-create-office` | Có | MSG_GLOBAL_E13 |
| Date Opened | Case.DateOpened | `DatePicker` span 2, mặc định hôm nay | `input-case-create-date-opened` | Có | MSG_GLOBAL_E13 |
| Interviewer | Case.fkInterviewerID | `Select` span 2, mặc định người đăng nhập | `select-case-create-interviewer` | Không | |
| (nhóm "Court and offence") | | | | | |
| ICON | Case.fkIconID | `Select` span 2 | `select-case-create-icon` | Không | lọc Court |
| Court | Case.fkCourtID | `ComboBox` span 4 | `input-case-create-court` | Không | điền ICON, Filing Form |
| Charging Officer | Case.fkOfficerID | `ComboBox allowsCustomValue` span 3 (placeholder "Name or badge number") | `input-case-create-officer` | Không | BR-CASE-33 |
| Offence Date | Case.TicketDate | `DatePicker` span 3 | `input-case-create-offence-date` | Không | sau hôm nay: MSG_CASE_E10 |
| Accident | Case.ynAccident | `Checkbox` span 2 | `input-case-create-accident` | Không | |
| CVOR | Case.ynCVOR | `Checkbox` span 4 | `input-case-create-cvor` | Không | |
| (nhóm "Instructions and notes") | | | | | |
| Client's Instructions | Case.SpecialInstructions | `TextField multiline` span 3 | `input-case-create-instructions` | Không | |
| Case Notes | Case.Notes | `TextField multiline` span 3 | `input-case-create-notes` | Không | |
| (nhóm "Court date") | | | | | |
| Filing Form | Case.FilingForm | `Select` NIA / Form 3 / Form 4 span 2 | `select-case-create-filing-form` | Không | điền theo Court |
| Date Filed | Case.DateFiled | `DatePicker` span 2 | `input-case-create-date-filed` | Không | |
| 1st Appearance Date | Case.1stApp | `DatePicker` span 2 | `input-case-create-1st-appearance-date` | Không | trước Offence Date: MSG_CASE_E10 |
| Time | Case.Time | `TimeField` span 2 | `input-case-create-time` | Không | |
| Court Room | Case.Rm | `TextField` span 2 | `input-case-create-court-room` | Không | |
| (nhóm "Fee") | | | | | |
| Date Retained | Case.dtDateRetained | `DatePicker` span 2 | `input-case-create-date-retained` | Không | |
| Pro Bono | Case.ynProBono | `Checkbox` span 2 | `input-case-create-pro-bono` | Không | |
| Disable Capped Billing | Case.ynDisableCappedBilling | `Checkbox` span 2 | `input-case-create-disable-capped-billing` | Không | BR-CASE-45 |
| Fee | Case.Fee | `NumberField formatOptions={CAD}` span 3 (chưa HST) | `input-case-create-fee` | Không | âm: MSG_CASE_E11; không có thuế suất: MSG_GLOBAL_E16 |
| Total | Case.FeeTotal | `ReadOnlyField` span 3 (`formatMoney`), tính khi gõ Fee | `input-case-create-total` | — | BR-CASE-44 |
| (nhóm "Sub contract") | | | | | |
| Sub Contract | Case.SubContractDirection | `RadioGroup` None (mặc định) / Incoming / Outgoing, span 6 | `input-case-create-sub-contract` (lựa chọn `-none`, `-incoming`, `-outgoing`) | Có | |
| Incoming Firm | Case.fkIncomingCompanyID | `Select` span 6, chỉ hiện khi Incoming, điền sẵn `Client.fkCompanyID`; mờ không áp dụng (ẩn hẳn) | `select-case-create-incoming-firm` | Có khi Incoming | MSG_GLOBAL_E13 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save and Add First Ticket" (`cases-create-btn-save`, primary) | luôn | `validateCase`, cấp File #, `createCase`, mở ticket mới | MSG_GLOBAL_E13, MSG_CASE_E10, MSG_CASE_E11, MSG_GLOBAL_E16, MSG_GLOBAL_E15; `toast.success("Case created")` |
| "Cancel" (`cases-create-btn-cancel`) | luôn | đóng, không lưu; có `?returnTo=` thì `router.push(return)` (về trang client đã đến) | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô và tóm tắt có link vào ô (`cases-create-errors-<field>`). Ticket đầu tiên không lưu được thì Case vẫn giữ (ALT-2, EC-CASE-01).

## /cases?dialog=cases-quick-view — `page-cases-quick-view` (dialog trên /cases) · nguồn SCR-CASE-12
**Thiết kế**
- **Mục đích:** trả lời client mà không mở Case Details (REQ-CASE-38).
- **Phải thấy ngay:** đúng các mục của SCR-CASE-12 theo thứ tự khách liệt kê, không thêm trường.
- **Trạng thái màn:** Case Closed: "Status" hiện "CLOSED"; client có người được uỷ quyền: tên người đó cạnh tên client; chưa có ticket: dòng `text-fg-muted` "No tickets yet."; chưa yêu cầu disclosure: không có dòng trạng thái disclosure.
- **Nút:** chính ["Open Case"] · phụ ["Add New Case", "Close"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** —.
- **Bố cục:** `Dialog size="md" slug="cases-quick-view" data-testid="dlg-cases-quick-view" title="Case Quick View"` (`Dialog` trần phải ghi cả `data-testid`, `_shared.md` §5 "Dialog trần") · `DialogBody`: đầu (tên client là `Link`, `Authorized Person`, điện thoại), lưới `DataField` hai cột, danh sách ticket, `DialogFooter`.
**File:** `src/widgets/cases-quick-view/index.tsx` (`CasesQuickViewDialog`, đọc `?case=`).
**Dữ liệu:** Case theo `?case=`; client; `useCaseMoneyMap()`; ticket chưa xoá của Case; trạng thái disclosure theo ticket (`DateDisclosureRequested` chưa `DateDisclosureReceived` → "Awaiting Disclosure"; có `DateDisclosureReceived` → "Disclosure Received"; có `DateDisclosureReviewed` → "Disclosure Reviewed"; lấy trạng thái cao nhất trên các ticket).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (tên client) | Client.FirstName, Lastname (+ Authorized Person) | `Link` tới `/clients/<id>` | `cases-quick-view-link-client` | — | |
| Phone | Client.homephone, Cell | `DataField` | `pnl-cases-quick-view-phone` | — | |
| File # | Case.FileNumber | `DataField` + `Mono` | `pnl-cases-quick-view-file-number` | — | |
| Status | Case.Status | `DataField` "ACTIVE" hoặc "CLOSED" | | — | |
| Interviewer | Case.fkInterviewerID | `DataField` | | — | |
| Court | Case.fkCourtID | `DataField` | | — | |
| Offence Date | Case.TicketDate | `DataField` | | — | |
| Tickets | ticket chưa xoá | danh sách chỉ đọc: Offence Section, Offence Wording, Speed Going và Speed In A (khi nhóm speeding), Disposition (khi đã ghi); hàng `data-row="ticket" data-pot` | `tbl-cases-quick-view-tickets` | — | |
| Disclosure | trạng thái disclosure | `DataField` | | — | |
| Next Court Date | Case.1stApp + loại lần ra toà trong ngoặc | `DataField` | | — | |
| Total Fee | Case.FeeTotal | `DataField` `formatMoney` | | — | |
| Amount in Trust | số dư trust khả dụng (`caseMoney(...).inTrust`) | `DataField` `formatMoney` | | — | D-GLOBAL-46 |
| Balance Owing | số còn nợ | `DataField` `formatMoney`, `--color-danger` khi > 0 | | — | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Open Case" (`cases-quick-view-btn-open`, primary) | luôn | `/cases/<id>` | |
| "Add New Case" (`cases-quick-view-btn-add-case`, secondary) | luôn | `/cases?dialog=cases-create&client=<clientId>` | |
| "Close" (`cases-quick-view-btn-close`, secondary) | luôn | đóng dialog | |
**Rỗng / lỗi / chỉ xem:** không có form, không sửa (D-CASE-84).

## /cases/[id] — `page-cases-detail` (trang, chế độ xem) · nguồn SCR-CASE-16
**Thiết kế**
- **Mục đích:** nắm tình trạng Case (ngày toà kế, tiền, ticket) để trả lời client hoặc quyết định bước tiếp (REQ-CASE-06, REQ-CASE-34).
- **Phải thấy ngay:** 4 ô tóm tắt "Next Court Date", "Total Fee", "Amount in Trust", "Balance Owing"; banner `msg("MSG_CASE_E04")` khi Case Closed.
- **Trạng thái màn:** Case Open: đủ nút; Case Closed: banner (`tone="warning"`, `banner-cases-detail-closed`), ẩn "+ New Ticket", ⋯ hiện "Reopen" thay "Close File"; chưa có ticket: tab Tickets `EmptyState title="No tickets yet."` (nút `secondary` "+ New Ticket" khi Case Open); "Next Court Date" trống thì ô để trống; ô "Balance Owing" `tone="danger"` khi > 0 và `hint="Not yet capped"` khi `notYetCapped`; client DISCRETE: không có ở trang này. Case đã xoá hoặc không có `id`: `EmptyState title="This case is not available."`.
- **Nút:** chính ["Edit"] · phụ ["+ New Ticket", "New Court Date"] · ⋯ ["Court History", "Financial", "Letters", "Work Sheet", "Court Documents", "History", "Tasks", "Trust Payment", "Disclosure Request", "Disclosure", "Sub Contracting", "Close File" hoặc "Reopen"] · nguy hiểm: không có (Case chỉ xoá mềm cùng client, REQ-CASE-18) · mờ: không có.
- **Chế độ:** xem trước, sửa sau (`?edit=1`, khối kế).
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File #], title `<Mono>FileNumber</Mono>` + tên client, status `Badge`, primary, secondary, more) · `div.flex.flex-col.gap-6`: `Banner` · `SummaryStrip` 4 ô · `InfoPanel` 3 nhóm (Case, People, Court and offence) · `Tabs variant="card"` [Tickets, Financial, Court History, Tasks].
**File:** `app/cases/[id]/page.tsx` (re-export `@/pages/cases-detail`) · `src/pages/cases-detail/index.tsx` (chọn xem hoặc sửa theo `useEditParam`; đọc `?tab=`) · `overview.tsx` · mount các dialog: `CasesTicketDialog`, `CasesCourtDateDialog`, `CasesCourtHistoryDialog`, `CasesCourtDocumentsDialog`, `CasesHistoryDialog`, `CloseReopenDialog`.
**Dữ liệu:** `getCase(id)`; `useCaseTickets(id)`; `useCourtHistories()` lọc `fkTicketFileNumberID === id` giảm dần theo `CourtDate`; `useCaseTasks()` lọc theo ticket của Case, chưa xoá; `useCaseMoneyMap().get(id)`. `?tab=` ∈ tickets (mặc định) / financial / court-history / tasks.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Next Court Date | Case.1stApp + loại lần ra toà | ô `id:"next-court-date"`: ngày (`formatDate`) + `(F/A)` (`text-fg-muted`), `hint` = giờ, phòng, tên Court | `pnl-cases-detail-summary-next-court-date` | — | trống thì để trống |
| Total Fee | Case.FeeTotal | ô `id:"total-fee"`, `hint="Includes HST"` | `pnl-cases-detail-summary-total-fee` | — | BR-CASE-44 |
| Amount in Trust | số dư trust khả dụng | ô `id:"amount-in-trust"`, `value` = `caseMoney(...).inTrust`; `hint="Available funds only"` chỉ khi có ticket `hasUnavailable` [ĐỀ XUẤT] | `pnl-cases-detail-summary-amount-in-trust` | — | D-GLOBAL-46, D-CASE-78 |
| Balance Owing | số còn nợ | ô `id:"balance-owing"`, `tone` danger khi > 0 | `pnl-cases-detail-summary-balance-owing` | — | "Not yet capped" |
| File # | Case.FileNumber | `DataField` + `Mono`, nhóm `id:"case"` title "Case" | `pnl-cases-detail-info-case` | — | |
| Status | Case.Status | `DataField` | | — | |
| Closed File # | Case.FileNumberClosed | `DataField` + `Mono`, chỉ khi có giá trị | | — | |
| Date Opened | Case.DateOpened | `DataField` | | — | |
| Client | Case.fkClientID | `DataField` + `Link` tới `/clients/<id>`, nhóm `id:"people"` title "People" | `pnl-cases-detail-info-people` | — | |
| Authorized Person | Client.CVORNumber | `DataField`, chỉ khi có giá trị | | — | D-CASE-84 |
| Interviewer | Case.fkInterviewerID | `DataField` | | — | |
| Court | Case.fkCourtID | `DataField`, nhóm `id:"court"` title "Court and offence" (`columns:1`) | `pnl-cases-detail-info-court` | — | |
| Offence Date | Case.TicketDate | `DataField` | | — | |
Tab Tickets (`tbl-cases-detail-tickets`, hàng `data-row="ticket" data-pot={POT}`): cột "POT #" (`Mono` `Link`, `width 136`), "Part" (`width 88`, nhãn `TicketTicketPartLabels`), "Offence Section" (`width 200`; số section kèm `ShortForm` `text-fg-muted`), "Offence Wording" (`wrap`; khi nhóm speeding thêm `<Speed Going> in <Speed In A>` `text-fg-muted`), "Disposition" (`width 152`, nhãn Disposition; trống thì để trống). Bấm hàng: `?dialog=cases-ticket&ticket=<id>`.
Tab Financial: `<CasesFinancial mode="view"/>` (khối `cases-financial`).
Tab Court History (`tbl-cases-detail-court`, hàng `data-row="court-date" data-court-date`): cột "Court Date" (`DateCell`, 160), "Time" (112), "Room" (96), "Appearance Type".
Tab Tasks (`tbl-cases-detail-tasks`, hàng `data-row="task" data-task-id`): cột "Description", "Ticket" (`Mono` POT, 136), "Due Date" (`DateCell overdue` khi Open quá hạn, 160), "Assigned To" (200), "Status" (`Badge` Open/Complete, 104). Bấm hàng: `/tasks?dialog=tasks-task&task=<id>&case=<id>`.
Thẻ tab `Tab count`; testid `cases-detail-tab-tickets|financial|court-history|tasks`; `TabList aria-label="Case sections"`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Edit" (`cases-detail-btn-edit`, primary) | luôn (Case Closed vẫn sửa được, D-CASE-13) | `startEdit()` | |
| "+ New Ticket" (`cases-detail-btn-new-ticket`) | chỉ khi Case Open (ẩn khi Closed, BR-CASE-02) | `?dialog=cases-ticket&ticket=new` | MSG_CASE_E04 nếu bị chặn |
| "New Court Date" (`cases-detail-btn-new-court-date`) | luôn | `?dialog=cases-court-date` | |
| ⋯ (`cases-detail-btn-more`) "Court History" (`cases-detail-btn-court-history`) | luôn | `?dialog=cases-court-history` | |
| ⋯ "Financial" (`cases-detail-btn-financial`) | luôn | `?tab=financial` | |
| ⋯ "Letters" (`cases-detail-btn-letters`) | luôn | `/cases/<id>/letters` | |
| ⋯ "Work Sheet" (`cases-detail-btn-work-sheet`) | luôn | `/cases/<id>/work-sheet` | |
| ⋯ "Court Documents" (`cases-detail-btn-court-documents`) | luôn | `?dialog=cases-court-documents` | |
| ⋯ "History" (`cases-detail-btn-history`) | luôn | `?dialog=cases-history` | |
| ⋯ "Tasks" (`cases-detail-btn-tasks`) | luôn | `/tasks?case=<id>` | |
| ⋯ "Trust Payment" (`cases-detail-btn-trust-payment`) | luôn; mờ khi Case chưa có ticket: lý do "Add a ticket first." | `/trust-accounting?dialog=trust-accounting-receipt&ticket=<ticket đầu>&returnTo=/cases/<id>` | |
| ⋯ "Disclosure Request" (`cases-detail-btn-disclosure-request`) | luôn; mờ khi chưa có ticket: "Add a ticket first." | `/disclosure/new?case=<id>` | |
| ⋯ "Disclosure" (`cases-detail-btn-disclosure`) | luôn | `/disclosure/cases/<id>` | |
| ⋯ "Sub Contracting" (`cases-detail-btn-sub-contracting`) | luôn | `/subcontracting/<id>` | |
| ⋯ "Close File" (`cases-detail-btn-close-file`) | Case Open | `useCloseReopenCase().request` | MSG_CASE_C08, MSG_GLOBAL_E15 |
| ⋯ "Reopen" (`cases-detail-btn-reopen`) | Case Closed | như trên | MSG_CASE_C09 |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: case-24117 (Open, 2 ticket), case-24171 (Closed), case-24233 (chưa ticket), case-24083 (3 ngày toà cũ).

## /cases/[id]?edit=1 — `page-cases-detail` (trang, chế độ sửa) · nguồn SCR-CASE-01
**Thiết kế**
- **Mục đích:** sửa thông tin chung của Case rồi lưu (REQ-CASE-34).
- **Phải thấy ngay:** "File #", "Status", "Closed File #" (chỉ đọc); lỗi ngày MSG_CASE_E10; lỗi số tiền âm MSG_CASE_E11; MSG_GLOBAL_E05 khi người khác đổi (không mô phỏng).
- **Trạng thái màn:** vào bằng `?edit=1`; Case Closed vẫn sửa được kể cả CAP (D-CASE-13); Case có invoice vẫn sửa CAP, invoice cũ không tính lại (D-CASE-64). Nhóm "Authorized Person" chỉ hiện khi `Client.CVORNumber` có giá trị, chỉ đọc (sửa ở màn client).
- **Nút:** chính ["Save"] (chân form) · phụ — · ⋯ — · nguy hiểm — · mờ — . Không có nút ở đầu trang. Hành động ["Financial"] của SCR là tab "Financial" của form.
- **Chế độ:** xem trước, sửa sau.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File #], title "Edit <FileNumber> <client>", status `Badge`, không nút) · `<form noValidate>`: `RequiredNote`, `Tabs` kiểu mặc định `TabList aria-label="Case form sections"` ["Details", "Financial"]; tab Details gồm các `FormSection` lưới 6 cột "Case", "Authorized Person" (nếu có), "Court and offence", "Court date", "Retainer and balances", "Tickets"; tab Financial là `<CasesFinancial mode="edit"/>` · `FormFooter scope="cases-detail"` (Cancel, Save).
**File:** `src/pages/cases-detail/edit.tsx` (dùng `features/cases-core/case-fields.tsx`; ticket list của "Tickets" là `DataTable` chỉ đọc, bấm hàng mở `?dialog=cases-ticket&ticket=<id>` mà vẫn giữ `?edit=1` và dữ liệu đang nhập vì chỉ đổi query).
**Dữ liệu:** `getCase(id)` điền form; lưu `updateCase(id, patch)` (cả hai tab), `FeeTotal` tính lại (`computeFeeTotal`), `logAudit` cho mỗi trường đổi; sửa "1st Appearance Date" tại đây không sinh `CourtHistory` (D-CASE-11). Lưu xong: `stopEdit()`, `toast.success("Case saved")`; nếu "1st Appearance Date" vừa chuyển từ trống sang có: `ConfirmDialog` `msg("MSG_CASE_C04")` (confirm "Open letter") dẫn tới `/cases/<id>/letters?type=Trial Notice` (BR-CASE-14).
**Trường** (thứ tự SCR-CASE-01)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Case") | | | | | |
| File # | Case.FileNumber | `ReadOnlyField` span 2 (`mono`) | `input-case-file-number` | — | |
| Status | Case.Status | `ReadOnlyField` span 2 (chữ Open/Closed) | `input-case-status` | — | đổi qua "Close File" / "Reopen" ở trang xem |
| Closed File # | Case.FileNumberClosed | `ReadOnlyField` span 2, chỉ khi có giá trị | `input-case-closed-file-number` | — | |
| Date Opened | Case.DateOpened | `DatePicker` span 3 | `input-case-date-opened` | Có | MSG_GLOBAL_E13 |
| Interviewer | Case.fkInterviewerID | `Select` span 3 | `select-case-interviewer` | Không | |
| (nhóm "Authorized Person", chỉ đọc) | | | | | |
| Authorized Person | Client.CVORNumber | `ReadOnlyField` span 3 | `input-case-authorized-person` | — | |
| Relationship, Authorized Phone, Authorized Email | Client.Authorized… | `ReadOnlyField` span 1,1,1 | `input-case-authorized-relationship`, `-phone`, `-email` | — | |
| (nhóm "Court and offence") | | | | | |
| Offence Date | Case.TicketDate | `DatePicker` span 2 | `input-case-offence-date` | Không | sau hôm nay: MSG_CASE_E10 |
| ICON | Case.fkIconID | `Select` span 2 | `select-case-icon` | Không | lọc Court |
| Court | Case.fkCourtID | `ComboBox` span 2 | `input-case-court` | Không | điền ICON và Filing Form |
| Charging Officer | Case.fkOfficerID | `ComboBox allowsCustomValue` span 3 | `input-case-officer` | Không | BR-CASE-33, MSG_CASE_C07 |
| Accident | Case.ynAccident | `Checkbox` span 1 | `input-case-accident` | Không | |
| CVOR | Case.ynCVOR | `Checkbox` span 2 | `input-case-cvor` | Không | |
| Client's Instructions | Case.SpecialInstructions | `TextField multiline` span 3 | `input-case-instructions` | Không | |
| Case Notes | Case.Notes | `TextField multiline` span 3 | `input-case-notes` | Không | |
| Facts of the Case | Case.FactsOfCase | `TextField multiline` span 6 | `input-case-facts` | Không | |
| (nhóm "Court date") | | | | | |
| Filing Form | Case.FilingForm | `Select` span 2 | `select-case-filing-form` | Không | |
| Date Filed | Case.DateFiled | `DatePicker` span 2 | `input-case-date-filed` | Không | |
| 1st Appearance Date | Case.1stApp | `DatePicker` span 2 | `input-case-1st-appearance-date` | Không | trước Offence Date: MSG_CASE_E10 |
| Time | Case.Time | `TimeField` span 2 | `input-case-time` | Không | |
| Court Room | Case.Rm | `TextField` span 2 | `input-case-court-room` | Không | |
| Appearance Type | Case.fkTicketTypeID | `Select` span 2 | `select-case-appearance-type` | Không | |
| Client to Attend? | Case.ynToAttend | `Checkbox` span 2 | `input-case-to-attend` | Không | |
| Handling Agent | Case.fkAgentAppearingID | `Select` span 2 (nguồn Agent) | `select-case-handling-agent` | Không | |
| Date 11(b) Filed | Case.11BDate | `DatePicker` span 2 | `input-case-11b-date` | Không | |
| Interpreter | Case.Interpreteur | `Select` span 2 (nguồn Interpreteur) | `select-case-interpreter` | Không | |
| (nhóm "Retainer and balances") | | | | | |
| Date Retained | Case.dtDateRetained | `DatePicker` span 2 | `input-case-date-retained` | Không | |
| Total Fee | Case.FeeTotal | `ReadOnlyField` span 2 | `input-case-total-fee` | — | |
| Amount in Trust | số dư trust khả dụng theo ticket | `ReadOnlyField` span 2 (`caseMoney(...).inTrust`) | `input-case-amount-in-trust` | — | D-GLOBAL-46, D-CASE-78 |
| Balance Owing | số còn nợ | `ReadOnlyField` span 6, kèm `Badge tone="warning"` "Not yet capped" khi `notYetCapped` | `input-case-balance-owing` | — | |
| (nhóm "Tickets", chỉ đọc) | | | | | |
| Tickets | Ticket của Case | `DataTable` như tab Tickets (không có cột Court, Officer, 1st App) | `tbl-cases-detail-edit-tickets` | — | mở SCR-CASE-02 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`cases-detail-btn-save`, primary) | luôn | `validateCase` rồi `updateCase` | MSG_GLOBAL_E13, MSG_CASE_E10, MSG_CASE_E11, MSG_GLOBAL_E16; `toast.success("Case saved")`; về `/cases/<id>` |
| "Cancel" (`cases-detail-btn-cancel`) | luôn | bỏ thay đổi | `stopEdit()` |
| Tab "Financial" (`cases-detail-tab-financial`) | luôn | chuyển sang khối `page-cases-financial` | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô, tóm tắt `cases-detail-errors-<field>`.

## /cases/[id]?edit=1&tab=financial — `page-cases-financial` (tab của Case Details) · nguồn SCR-CASE-14
**Thiết kế**
- **Mục đích:** xem và sửa phí, CAP, sub-contract của Case, lưu cùng Case (REQ-CASE-34).
- **Phải thấy ngay:** "Fee" (ô luôn hiện, tuỳ chọn), "Total", "CAP Used"; lỗi số tiền âm MSG_CASE_E11; thiếu thuế suất MSG_GLOBAL_E16; thiếu firm gửi vào MSG_GLOBAL_E13; nhắc `msg("MSG_CASE_W08")` khi vào từ hộp "Adjust CAP" của disposition not-retained / no-go (`?reminder=cap`).
- **Trạng thái màn:** chế độ xem (tab Financial của `/cases/<id>?tab=financial`): mọi trường chỉ đọc; chế độ sửa (`?edit=1&tab=financial`): trường sửa được như bảng. "Incoming Firm" chỉ hiện khi Incoming; danh sách "Sub-contract đi" chỉ hiện khi Outgoing.
- **Nút:** chính ["Save"] (chân form, chế độ sửa) · phụ — (nút "Sub Contracting" nằm trong khối, `secondary`) · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** chế độ xem và chế độ sửa của cùng khối.
- **Bố cục:** khối `src/widgets/cases-financial` có gốc `data-testid="page-cases-financial"`; bên trong: `Banner` (khi `?reminder=cap`) · hai nhóm `FormSection` (sửa) hoặc `DataField` (xem): "Fee", "Sub contract". Ở chế độ xem đặt trong `TabPanel className="p-6"`.
**File:** `src/widgets/cases-financial/index.tsx` (`CasesFinancial({ mode, draft?, onChange? })`); lưu do trang `cases-detail/edit.tsx` lo.
**Dữ liệu:** Case; `computeFeeTotal`; CAP Used từ `useCaseMoneyMap` (`capUsed` = Σ `ticketFee(fees, [])` theo ticket, `ticket-money`); "Sub-contract đi" = ticket của Case có `fkAgentID` (cột "POT #", "Agent" tên công ty, "Referral Fee" `MoneyCell` từ `ReferralAmountToPay`).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Pro Bono | Case.ynProBono | `Checkbox` span 2 | `input-case-pro-bono` | Không | BR-CASE-38 |
| Fee | Case.Fee | `NumberField CAD` span 2 (chưa HST) | `input-case-fee` | Không | âm: MSG_CASE_E11; trống là chưa đặt CAP |
| Fee Tax | Thuế của phí | `ReadOnlyField` span 2 (`FeeTotal - Fee`, kèm thuế suất `13%`) [ĐỀ XUẤT: nhãn do plan đặt] | `input-case-fee-tax` | — | BR-CASE-44 |
| Total | Case.FeeTotal | `ReadOnlyField` span 2 | `input-case-fee-total` | — | mốc CAP |
| Disable Capped Billing | Case.ynDisableCappedBilling | `Checkbox` span 2 | `input-case-disable-capped-billing` | Không | BR-CASE-45 |
| CAP Used | CAP đã dùng | `ReadOnlyField` span 2 (`$ so với Total`) [ĐỀ XUẤT: nhãn do plan đặt] | `input-case-cap-used` | — | D-CASE-86 |
| Sub Contract | Case.SubContractDirection | `RadioGroup` None / Incoming / Outgoing span 6 | `input-case-sub-contract` (`-none`, `-incoming`, `-outgoing`) | Có | BR-CASE-46 |
| Incoming Firm | Case.fkIncomingCompanyID | `Select` span 6, chỉ khi Incoming, điền sẵn `Client.fkCompanyID` | `select-case-incoming-firm` | Có khi Incoming | MSG_GLOBAL_E13; đổi khỏi Incoming xoá giá trị khi lưu |
| Sub-contract đi | ticket có agent | `DataTable` chỉ khi Outgoing | `tbl-cases-financial-outgoing` | — | giao và sửa ở subcontracting |
Banner: `data-testid="banner-cases-financial-cap"`, `tone="warning"`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Sub Contracting" (`cases-financial-btn-sub-contracting`, secondary) | luôn (xem và sửa) | `/subcontracting/<id>` | |
| "Save" | chế độ sửa; là nút của chân form `cases-detail-btn-save` | lưu cả Case | MSG_CASE_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E16 |
**Rỗng / lỗi / chỉ xem:** chỉ đọc ở trang xem. Mẫu: case-24117 (CAP $1,356.00), case-24048 (Fee trống), case-24098 (incoming), case-24077 (outgoing).

## /cases/[id]?dialog=cases-ticket — `page-cases-ticket` (dialog trên /cases/[id]) · nguồn SCR-CASE-02
**Thiết kế**
- **Mục đích:** thêm, sửa ticket (offence, agent, tiền phạt, ghi chú), ghi disposition, xoá mềm ticket (REQ-CASE-02, 03, 05, 07, 35; REQ-TSK-06).
- **Phải thấy ngay:** "POT #" và "Part" (bắt buộc); lỗi POT trùng MSG_CASE_E01; Case đã đóng MSG_CASE_E04; số tiền âm MSG_CASE_E11; ngày nộp phạt ở tương lai MSG_CASE_W11 (cảnh báo, vẫn lưu).
- **Trạng thái màn:** ticket mới: "File #" = Case hiện tại, "Office" = `?office=` hoặc office của người đăng nhập, phần "Disposition" thu gọn (xem dưới); ticket cũ: điền sẵn. Case Closed: ticket đã có vẫn sửa được; thêm ticket mới bị chặn khi lưu bằng `msg("MSG_CASE_E04")` (và nút "+ New Ticket" đã ẩn ở trang cha). "Speed Going", "Speed In A", "Weight Over" chỉ hiện khi section thuộc nhóm tương ứng; "Demerit Points" hiện sau khi chọn "Offence Section". Nhóm "Disposition" có `Disclosure`: ô disclosure chỉ đọc.
- **Nút:** chính ["Save"] · phụ ["Cancel"] và menu "More" (trong `extraActions`) ["Witnesses", "Ticket History", "History", "Initial Tasks", "Sub Contract Fee", "Payment", "Refund" (chỉ ROLE-ADMIN), "Trust Payment", "Trust Disbursement" (chỉ ROLE-ADMIN), "Billing"] · nguy hiểm ["Delete"] (chân form, chỉ ticket đã lưu) · mờ: "Initial Tasks" khi ticket mới chưa lưu, lý do "Save the ticket first."; "Delete" khi `deleteBlockers(ticketId)` không rỗng, lý do là câu `msg("MSG_GLOBAL_E02")` và/hoặc `msg("MSG_GLOBAL_E03")` (CBR-02, CBR-03).
- **Chế độ:** sửa liền (dialog).
- **Bố cục:** `FormDialog slug="cases-ticket" title="Ticket" size="lg" submitLabel="Save" onDelete extraActions` · `FormSection` lưới 6 cột theo thứ tự: "Offence", "Disposition", "Case and handling".
**File:** `src/widgets/cases-ticket/index.tsx` (`CasesTicketDialog({ caseRow })`, đọc `?ticket=` và `?office=`); chuỗi hộp hỏi sau khi lưu ticket mới nằm trong `src/widgets/cases-ticket/after-save.tsx`.
**Dữ liệu:** `useCaseTickets`, `getTicket`; lưu mới `createTicket({ fkClientID: case.fkClientID, fkTicketFileNumberID, CustomerTicketNumber: lớn nhất + 1, Intake: hôm nay, fkTaxRateID: thuế mặc định tại Intake (BR-CASE-37; không có thì MSG_GLOBAL_E16), ynDeleted:false, … })`, sửa `updateTicket` kèm `logAudit` cho mỗi trường đổi. POT trùng ticket chưa xoá khác: lỗi tại ô `msg("MSG_CASE_E01") + " File # <n>, POT <pot>"`. Chuỗi sau khi lưu **ticket mới**: (1) `runInitialTasks` hỏi MSG_CASE_C03; (2) nếu đây là ticket đầu tiên của Case và Case đã có `1stApp`: `msg("MSG_CASE_C04")` (confirm "Open letter") → `/cases/<id>/letters?ticket=<ticketId>&type=Trial Notice`; (3) nếu ticket đầu tiên của Case: `msg("MSG_CASE_C17")` (confirm "Request disclosure") → `/disclosure/new?case=<id>`; mỗi bước "Cancel" là trả lời Không (ALT-1).
- Ghi disposition (REQ-CASE-05): chọn "Disposition" mang `SystemCode` `guilty-at-trial` hoặc `sia` thì điền "Guilty Offence Section/Wording" từ offence gốc (chỉ ô đang trống, BR-CASE-15) và, nếu section sau cùng thuộc nhóm speeding, điền hai trường guilty speeding (Guilty Plea để trống chúng). `not-retained`, `no-go`: ghi nối vào "Notes" dòng `CAP <FeeTotal> on <ngày>`, rồi sau khi lưu `ConfirmDialog` `msg("MSG_CASE_W08")` (confirm "Adjust CAP") → `?edit=1&tab=financial&reminder=cap`; `cnf`, `not-retained`, `no-go`: điền `Case.1stApp` = hôm nay khi Case chưa có ngày toà (BR-CASE-17 giản lược). Ticket có `DateDisclosureRequested` mà chưa `DateDisclosureReceived`: trước khi lưu `ConfirmDialog` `msg("MSG_CASE_C05")` (confirm "Remove from request"): đồng ý thì xoá `ynDisclosureRequested` và `DateDisclosureRequested` của ticket. `DateDispositionEntered` = hôm nay mỗi lần Disposition đổi.
**Trường** (thứ tự SCR-CASE-02)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Offence") | | | | | |
| POT # | Ticket.POT | `TextField` span 2 | `input-ticket-pot` | Có | MSG_GLOBAL_E13; trùng: MSG_CASE_E01; đổi thì điền lại Part (BR-CASE-04) |
| Part | Ticket.TicketPart | `Select` span 2 (nhãn `TicketTicketPartLabels`) | `select-ticket-part` | Có | MSG_GLOBAL_E13 |
| Offence Section | fkOffenseSectionID | `ComboBox` span 2 | `input-ticket-offence-section` | Không | BR-CASE-07, MSG_CASE_C06 |
| Offence Wording | fkOffenseWordingID | `ComboBox` span 6 (chỉ wording của section đã chọn) | `input-ticket-offence-wording` | Không | |
| Speed Going | SpeedingGoing | `TextField` span 2, chỉ nhóm speeding | `input-ticket-speed-going` | Không | MSG_CASE_W05 khi trống lúc lưu |
| Speed In A | SpeedingInA | `TextField` span 2, chỉ nhóm speeding | `input-ticket-speed-in-a` | Không | |
| Weight Over | WeightOver | `NumberField` span 2, chỉ nhóm weight | `input-ticket-weight-over` | Không | |
| Demerit Points | Điểm trừ | `ReadOnlyField` span 2, hiện sau khi chọn section (từ `OffenseSection.Points`), không lưu | `input-ticket-demerit-points` | — | BR-CASE-43 |
| Set Fine | Ticket.SetFine | `NumberField CAD` span 2 | `input-ticket-set-fine` | Không | âm: MSG_CASE_E11 |
| Notes | Ticket.Notes | `TextField multiline` span 6 | `input-ticket-notes` | Không | |
| (nhóm "Disposition") | | | | | |
| Disposition | Ticket.Disposition | `Select` span 3 | `select-ticket-disposition` | Không | BR-CASE-15, 17, MSG_CASE_C05 |
| Disposition Notes | DispositionNotes | `TextField` span 3 | `input-ticket-disposition-notes` | Không | |
| Probation | fkProbationID | `Select` span 2 | `select-ticket-probation` | Không | |
| Fine to Pay | HePays | `NumberField CAD` span 2 | `input-ticket-fine-to-pay` | Không | tính VFS; âm: MSG_CASE_E11 |
| Victim Fine Surcharge | VictimFineSurcharge | `NumberField CAD` span 2, tự điền, sửa tay được | `input-ticket-victim-fine-surcharge` | Không | MSG_CASE_C14 |
| We Pay | WePay | `NumberField CAD` span 2 | `input-ticket-we-pay` | Không | chỉ theo dõi (BR-CASE-39); âm: MSG_CASE_E11 |
| Date Fine Paid | DateFinePaid | `DatePicker` span 2 | `input-ticket-date-fine-paid` | Không | tương lai: `toast.warning(msg("MSG_CASE_W11"))`, vẫn lưu |
| Terms | Terms | `TextField` span 2 | `input-ticket-terms` | Không | |
| Guilty Offence Section | fkGuiltyOffenseSectionID | `ComboBox` span 3 | `input-ticket-guilty-offence-section` | Không | |
| Guilty Offence Wording | fkGuiltyOffenseWordingID | `ComboBox` span 3 | `input-ticket-guilty-offence-wording` | Không | |
| Guilty Speed Going | GuiltySpeedingGoing | `TextField` span 2, chỉ khi section sau cùng thuộc nhóm speeding | `input-ticket-guilty-speed-going` | Không | |
| Guilty Speed In A | GuiltySpeedingInA | `TextField` span 2, như trên | `input-ticket-guilty-speed-in-a` | Không | |
| Guilty Weight Over | GuiltyWeightOver | `NumberField` span 2, chỉ nhóm weight | `input-ticket-guilty-weight-over` | Không | |
| (nhóm "Case and handling") | | | | | |
| File # | fkTicketFileNumberID | `Select` span 2: Case đang mở khác của cùng client (và Case hiện tại) | `select-ticket-file-number` | Có | đổi sang Case khác: `ConfirmDialog` `msg("MSG_CASE_C16")` (kèm các trường Case khác nhau; confirm "Move ticket"); Case đích Closed: MSG_CASE_E04 |
| Office | fkOfficeLocationID | `Select` span 2 | `select-ticket-office` | Có | MSG_GLOBAL_E13; có audit |
| Handling Office | fkAgentID | `Select` span 2 (nguồn AgentCompany, bỏ công ty của chính văn phòng, BR-SUB-13) | `select-ticket-handling-office` | Không | đổi hoặc gỡ: `toast.warning(msg("MSG_SUB_W03"))` khi ticket còn SubPayment; `ConfirmDialog` `msg("MSG_CASE_C15")` (confirm "Apply to all") áp cho ticket khác cùng Case, sau lưu `toast.info(msg("MSG_CASE_I01", { n }))` |
| Amount in Trust | số dư trust khả dụng của ticket | `ReadOnlyField` span 2 (`formatMoney(trust.get(ticketId)?.available ?? 0)`, `trust = useTrustBalances()`) | `input-ticket-amount-in-trust` | — | D-GLOBAL-46, D-CASE-78 |
| Queued | Ticket.AutoDisc | `Checkbox` span 2 | `input-ticket-queued` | Không | bỏ tick là gỡ khỏi hàng chờ AutoDisc |
| Disclosure Requested | DateDisclosureRequested | `ReadOnlyField` span 2 [ĐỀ XUẤT: nhãn do plan đặt] | `input-ticket-disclosure-requested` | — | |
| Disclosure Received | DateDisclosureReceived | `ReadOnlyField` span 2 [ĐỀ XUẤT: nhãn do plan đặt] | `input-ticket-disclosure-received` | — | |
| Disclosure Reviewed | DateDisclosureReviewed | `ReadOnlyField` span 2 [ĐỀ XUẤT: nhãn do plan đặt] | `input-ticket-disclosure-reviewed` | — | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`cases-ticket-btn-save`, primary) | luôn | kiểm VAL-CASE-01, 02, 04, BR-CASE-03; lưu; chuỗi hộp hỏi | MSG_GLOBAL_E13, MSG_CASE_E01, MSG_CASE_E04, MSG_CASE_E11, MSG_GLOBAL_E16; `toast.success("Ticket saved")` |
| "Cancel" (`cases-ticket-btn-cancel`) | luôn | đóng | |
| "Delete" (`cases-ticket-btn-delete`, danger; chữ mặc định, không cần `deleteLabel`) | ticket đã lưu; mờ khi `deleteBlockers(ticketId)` không rỗng: `deleteDisabledReason` = `msg("MSG_GLOBAL_E02")` và/hoặc `msg("MSG_GLOBAL_E03")` (kèm danh sách số invoice) | `ReasonDialog` `cases-ticket-delete` | MSG_CASE_C10, MSG_GLOBAL_E01 (thiếu lý do); `toast.success("Ticket deleted")` |
| "More" (`cases-ticket-btn-more`) "Witnesses" (`cases-ticket-btn-witnesses`) | ticket đã lưu | `/cases/<id>/witnesses?ticket=<tid>` | |
| "More" "Ticket History" (`cases-ticket-btn-ticket-history`) | ticket đã lưu | `/cases/<id>/ticket-history?ticket=<tid>` | |
| "More" "History" (`cases-ticket-btn-history`) | ticket đã lưu | `?dialog=cases-history&ticket=<tid>` | |
| "More" "Initial Tasks" (`cases-ticket-btn-initial-tasks`) | mờ khi ticket chưa lưu: "Save the ticket first." | `runInitialTasks` | MSG_CASE_C03, MSG_TSK_I01, MSG_TSK_I02, MSG_TSK_E09 (không mô phỏng) |
| "More" "Sub Contract Fee" (`cases-ticket-btn-sub-fee`) | ticket đã lưu | `/subcontracting?dialog=subcontracting-payments&ticket=<tid>&client=<cid>` | |
| "More" "Payment" (`cases-ticket-btn-payment`) | ticket đã lưu | `/payments?dialog=payments-payment&ticket=<tid>&returnTo=/cases/<id>` | |
| "More" "Refund" (`cases-ticket-btn-refund`) | chỉ ROLE-ADMIN | `/payments?dialog=payments-refund&ticket=<tid>&returnTo=/cases/<id>` | |
| "More" "Trust Payment" (`cases-ticket-btn-trust-payment`) | ticket đã lưu | `/trust-accounting?dialog=trust-accounting-receipt&ticket=<tid>&returnTo=/cases/<id>` | |
| "More" "Trust Disbursement" (`cases-ticket-btn-trust-disbursement`) | chỉ ROLE-ADMIN | `/trust-accounting?dialog=trust-accounting-disbursement&ticket=<tid>&returnTo=/cases/<id>` | |
| "More" "Billing" (`cases-ticket-btn-billing`) | ticket đã lưu | `/billing/<tid>` | |
**Rỗng / lỗi / chỉ xem:** ticket đã xoá hoặc không thuộc Case: `?ticket=` không khớp thì mở như ticket đầu tiên. Mẫu: tkt-0001 (POT trùng khi tạo `P26-481733`, có trust nên Delete bị MSG_GLOBAL_E02), tkt-0002, tkt-0026 (disposition), tkt-0006 (agent).

## /cases/[id]?dialog=cases-court-date — `page-cases-court-date` (dialog trên /cases/[id]) · nguồn SCR-CASE-03
**Thiết kế**
- **Mục đích:** ghi ngày toà mới, ngày cũ vào lịch sử, lịch toà đúng cho mọi ticket của Case (REQ-CASE-04).
- **Phải thấy ngay:** "New Court Date" và "Court Room" bắt buộc; cảnh báo ngày bất thường (MSG_CASE_W01, W02, W03) hiện ngay dưới ô khi nhập; lỗi MSG_CASE_E05, MSG_CASE_E10.
- **Trạng thái màn:** Case chưa có ngày toà vẫn nhận giá trị mới (không tạo CourtHistory); điền sẵn "Time", "Court Room", "Appearance Type", "Client to Attend?" từ giá trị hiện tại của Case.
- **Nút:** chính ["Save"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="cases-court-date" title="New Court Date" size="md" submitLabel="Save"` · một nhóm lưới 6 cột (không tiêu đề, dưới 12 trường), cảnh báo bằng `Banner tone="warning" data-testid="banner-cases-court-date-warning"` trên ô ngày.
**File:** `src/widgets/cases-court-date/index.tsx` (`CasesCourtDateDialog({ caseRow })`).
**Dữ liệu:** lưu (BR-CASE-09, một lần): nếu Case có `1stApp` thì `createCourtHistory({ fkTicketFileNumberID: case.id, CourtDate: case["1stApp"], Time, Room: Rm, Type: fkTicketTypeID, ynClientAttend: ynToAttend, fkAgentAppearingID, NOTES: <ô ghi chú> })`; rồi `updateCase(id, { "1stApp", Time, Rm, fkTicketTypeID, ynToAttend })` (không ghi đè `fkAgentAppearingID`); `logAudit`. Sau khi lưu, chuỗi hộp hỏi (BR-CASE-13, 42, 14, 9; hộp sau chỉ mở sau khi hộp trước đóng):
1. **"Bill" (BR-CASE-13, MSG_CASE_C02)**: nếu Case có ticket chưa xoá chưa có Disposition: `ConfirmDialog` với câu `[MESSAGE_PARTS.MSG_CASE_C02[0], <loại lần ra toà CŨ>, MESSAGE_PARTS.MSG_CASE_C02[2]].join(" ")` ("Would you like to bill for the F/A appearance?", confirm "Bill"). Đồng ý thì **với từng ticket đó** (REQ-BIL-04), bằng hàm của `@/shared/lib/ticket-money` (`plan/_shared.md` §1 "Auto-bill và phí lần ra toà"):
   - `const r = planAppearanceFee({ items: useBillableItems(), taxRates: useTaxRates(), defaultTaxRateId: useProgramSettings()[0]?.fkTaxRateID, rateTypes: useRateTypes(), now: new Date(), ticket, ticketType /* TicketType của lần ra toà CŨ, trước khi ghi ngày mới */, actions: useAutoBillingActions(), autoBillings: useAutoBillings(), userId: session.id })` (`appearanceFeeCode` ánh xạ er, f-a, s-d, khác → mã phí);
   - `r.reason === "invalid-tax"` → `toast.error(msg("MSG_GLOBAL_E16"))` (ngày toà đã lưu giữ nguyên); `r.reason === "no-config"` → `toast.info("No appearance fee is set up for this appearance type.")` [ĐỀ XUẤT: chữ do plan đặt, thay thông tin của REQ-BIL-04/ALT-1], không dòng nào;
   - `r.draft` → `const line = createTicketBillable(r.draft)`, rồi phát hành **riêng dòng đó** bằng đoạn `planInvoiceIssue` của `_shared.md` §1 (`fees: [line]`, `costs: []`, `capCase: case`, `issuedTotal: caseIssuedTotal(ticketIdsCủaCase, fees, invoices)`, `nextInvoiceNumber: () => issueNumber("invoice")`) rồi `createSnapShot`, `createInvoice`, `updateTicketBillable(line.id, {...cap, fkInvoiceID})`; lỗi phát hành (`plan.error`): dòng giữ Uninvoiced, `toast.error(msg(plan.error))`, ngày toà vẫn lưu (BR-BIL-13);
   - xong: `toast.success("Appearance fee billed")`; xem kết quả ở `/billing/<ticketId>` (dòng và invoice mới).
2. **Gợi ý thư theo loại lần ra toà cũ (BR-CASE-42, MSG_CASE_C11)**: chỉ khi Case **đã có ngày toà trước đó** (Case chưa có ngày toà thì đi nhánh 3, BR-CASE-14): `ConfirmDialog` với câu `[MESSAGE_PARTS.MSG_CASE_C11[0], <tên thư>, MESSAGE_PARTS.MSG_CASE_C11[2]].join(" ")` ("Open the FA Adjourned letter now?", confirm "Open letter"); tên thư theo loại lần ra toà cũ: `er` → "NIA Filed No Resolution", `f-a` → "FA Adjourned", `s-d` → "Set Date to Trial", loại khác hoặc trống → "Trial Adjourned". Đồng ý: `/cases/<id>/letters?type=<tên thư>&ticket=<ticket đầu>` (hành trình Chuẩn bị ngày toà 6 → 7). Chỉ gợi ý, không tự sinh thư (D-CASE-54).
3. **Trial Notice (BR-CASE-14, MSG_CASE_C04)**: nếu Case vừa có ngày toà lần đầu: `msg("MSG_CASE_C04")` (confirm "Open letter") → `/cases/<id>/letters?type=Trial Notice`.
4. `toast.warning(msg("MSG_CASE_W09"))`.
5. Nếu ticket của Case có SnapShot `ReportCode` `interpreter-request` chưa xoá: `toast.warning(msg("MSG_CASE_W10"))`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| New Court Date | Case.1stApp | `DatePicker` span 3 | `input-court-date-date` | Có | trống: MSG_GLOBAL_E13; trước hôm nay: MSG_CASE_W01; Chủ nhật: MSG_CASE_W02; Thứ Bảy: MSG_CASE_W03 (vẫn lưu); trước Offence Date: MSG_CASE_E10 |
| Time | Case.Time | `TimeField` span 3 | `input-court-date-time` | Không | |
| Court Room | Case.Rm | `TextField` span 2 | `input-court-date-room` | Có | MSG_CASE_E05 khi có ngày mà trống |
| Appearance Type | Case.fkTicketTypeID | `Select` span 2 | `select-court-date-type` | Không | |
| Client to Attend? | Case.ynToAttend | `Checkbox` span 2 | `input-court-date-attend` | Không | |
| Notes About Previous Court Date | CourtHistory.NOTES | `TextField multiline` span 6 | `input-court-date-notes` | Không | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`cases-court-date-btn-save`, primary) | luôn | như "Dữ liệu" | MSG_GLOBAL_E13, MSG_CASE_E05, MSG_CASE_E10, MSG_CASE_C02, MSG_CASE_C11, MSG_CASE_C04, MSG_CASE_W09, MSG_CASE_W10, MSG_GLOBAL_E16, MSG_GLOBAL_E25, MSG_GLOBAL_E05, MSG_GLOBAL_E15 (lỗi phát hành invoice); `toast.success("Court date saved")` |
| "Cancel" (`cases-court-date-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô. Mẫu: case-24117 (có ngày toà), case-24233 (chưa có ngày toà).

## /cases/[id]?dialog=cases-court-history — `page-cases-court-history` (dialog trên /cases/[id]) · nguồn SCR-CASE-04
**Thiết kế**
- **Mục đích:** xem các ngày toà cũ của Case, chỉ xem, mọi vai (REQ-CASE-04).
- **Phải thấy ngay:** mỗi dòng ngày toà hiện đủ trường của lần ra toà ngay trong danh sách (D-CASE-86).
- **Trạng thái màn:** chưa có lịch sử: `EmptyState title="No previous court dates."`; bấm dòng không mở gì.
- **Nút:** chính — · phụ ["Close"] · ⋯ — · nguy hiểm — · mờ — . (Chỉ có "Close", đặt là `secondary`; dialog không có nút chính.)
- **Chế độ:** —.
- **Bố cục:** `Dialog size="lg" slug="cases-court-history" data-testid="dlg-cases-court-history" title="Court History"` · `DialogBody` có `DataTable` · `DialogFooter` với "Close".
**File:** `src/widgets/cases-court-history/index.tsx` (`CasesCourtHistoryDialog({ caseRow })`).
**Dữ liệu:** `useCourtHistories()` lọc `fkTicketFileNumberID === caseRow.id`, `CourtDate` giảm dần.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Court Date | CourtHistory.CourtDate | cột `width 140`, `DateCell` | `th-court-history-court-date` | — | mới nhất trước |
| Time | Time | cột `width 112` | `th-court-history-time` | — | |
| Room | Room | cột `width 96` | `th-court-history-room` | — | |
| Appearance Type | Type | cột `width 152` | `th-court-history-type` | — | |
| Client Attended | ynClientAttend | cột `width 136`, "Yes" / "No" [ĐỀ XUẤT: nhãn do plan đặt] | `th-court-history-attended` | — | |
| Handling Agent | fkAgentAppearingID | cột `width 160` | `th-court-history-agent` | — | |
| Notes | NOTES | cột `wrap` | `th-court-history-notes` | — | |
Bảng `tbl-cases-court-history`, hàng `data-row="court-history" data-court-date`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Close" (`cases-court-history-btn-close`, secondary) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** chỉ xem. Mẫu: case-24083 (3 dòng).

## /cases/[id]?dialog=cases-court-documents — `page-cases-court-documents` (dialog trên /cases/[id]) · nguồn SCR-CASE-09
**Thiết kế**
- **Mục đích:** sinh giấy nộp toà cho một ticket, ghi vào nhật ký tài liệu (REQ-CASE-13).
- **Phải thấy ngay:** "Document Type", "Ticket"; các trường chỉ hiện theo loại giấy; MSG_GLOBAL_E18 khi chưa chọn ticket.
- **Trạng thái màn:** "Form to use" (bắt buộc) chỉ khi Document Type là "Replace Missing Offence Notice", điền sẵn từ `Case.FilingForm` khi là Form 3 hoặc Form 4; "I live more than … km from Court" và "Method of contact" chỉ khi Form 3 / Form 4; "Template Variant" chỉ cho "NIA (Notice of Intention to Appear)" và "First Attendance Request", điền sẵn "Standard"; "Effective Part" chỉ khi Part của ticket là Quebec, USA, Criminal hoặc Other và loại giấy là Interpreter Request hoặc Interpreter Cancellation, điền sẵn theo `partFromPot`; Case chưa có ticket: `EmptyState title="No tickets on this case."` thay form.
- **Nút:** chính ["Generate"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="cases-court-documents" title="Court Documents" size="md" submitLabel="Generate"` · một nhóm lưới 6 cột.
**File:** `src/widgets/cases-court-documents/index.tsx` (`CasesCourtDocumentsDialog({ caseRow })`).
**Dữ liệu:** ticket chưa xoá của Case (nhãn = POT). Loại giấy (14 tên của DOC-CASE-23 đến 35; DOC-CASE-30 có hai): "NIA (Notice of Intention to Appear)", "Replace Missing Offence Notice", "First Attendance Request", "Notice of Motion", "Motion to Extend", "Reopening", "Notice of Appeal", "Appeal Extension of Time", "Extend Fine", "Notice of Appeal (Ministry of Transportation)", "11B Waiver", "Affidavit", "Interpreter Request", "Interpreter Cancellation". Sinh: `createSnapShot({ fkTicketID, ReportName: <loại giấy>, ReportCode, DateCreated, TimeCreated, ynIsPDF:true, fkUserID, ynDeleted:false })` và `createReportHistory({ fkTicketID, Date: hôm nay, ReportName, ynFaxed:false, Username: người đăng nhập, ynDeleted:false })`. Giá trị "Form to use", "km", "Method of contact", "Effective Part" chỉ dùng lúc sinh, không lưu lại.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Document Type | Loại giấy | `Select` span 3 | `select-court-documents-type` | Có | MSG_GLOBAL_E13 |
| Ticket | Ticket của Case | `Select` span 3 | `select-court-documents-ticket` | Có | chưa chọn: MSG_GLOBAL_E18 |
| Form to use | "Form to use" | `RadioGroup` Form 3 / Form 4, span 3 | `input-court-documents-form` (`-form-3`, `-form-4`) | Có với "Replace Missing Offence Notice" | MSG_GLOBAL_E13 |
| I live more than … km from Court | km | `TextField` span 3 | `input-court-documents-km` | Không | |
| Method of contact | cách liên hệ | `TextField` span 3 | `input-court-documents-contact-method` | Không | |
| Template Variant | biến thể mẫu | `Select` span 3 | `select-court-documents-variant` | Có với NIA và First Attendance Request | điền sẵn theo Court (BR-CASE-27) |
| Effective Part | "Effective Part" | `RadioGroup` Part I / Part III, span 3 | `input-court-documents-effective-part` | Có khi hiện | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Generate" (`cases-court-documents-btn-generate`, primary) | luôn | kiểm; sinh; ghi SnapShot, ReportHistory | MSG_GLOBAL_E18, MSG_GLOBAL_E13, MSG_GLOBAL_E14 (không mô phỏng); `toast.success("PDF ready")` |
| Interpreter Cancellation khi ticket chưa có SnapShot `interpreter-request` | trước khi sinh | `ConfirmDialog` `msg("MSG_CASE_W07")` (confirm "Generate anyway") | MSG_CASE_W07 |
| Sau khi sinh "Notice of Appeal" mà Part khác Appeal | sau khi sinh | `ConfirmDialog` `msg("MSG_CASE_C13")` (confirm "Set to Appeal", mặc định Cancel) → `updateTicket({TicketPart:"appeal"})` + `logAudit` | MSG_CASE_C13 |
| "Cancel" (`cases-court-documents-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô, tóm tắt `cases-court-documents-errors-<field>`.

## /cases/[id]?dialog=cases-history — `page-cases-history` (dialog trên /cases/[id]) · nguồn entity:AuditEntry
**Thiết kế**
- **Mục đích:** xem ai đổi gì, khi nào trên Case hoặc một ticket (REQ-CASE-35).
- **Phải thấy ngay:** mọi dòng audit của bản ghi, mới nhất trước.
- **Trạng thái màn:** `?ticket=<id>` thì lịch sử ticket đó, thiếu thì lịch sử Case; chưa có dòng: "No changes recorded." (chữ do `HistoryTable` của Đợt 0).
- **Nút:** chính — · phụ ["Close"] · ⋯ — · nguy hiểm — · mờ — . [ĐỀ XUẤT: màn dựng từ entity, không có SCR]
- **Chế độ:** —.
- **Bố cục:** `HistoryDialog` của `@/shared/ui` (Đợt 0, `plan/_shared.md` §5): `slug="cases-history"`, `title` = "Case <File #> History" hoặc "Ticket <POT> History", dialog lg chỉ đọc có bảng và nút "Close". Không tự dựng `Dialog` hay `DataTable`.
**File:** `src/widgets/cases-history/index.tsx` (`CasesHistoryDialog({ caseRow })`, mỏng: chỉ truyền dữ liệu).
**Dữ liệu:** `rows = historyRows(useAuditEntries(), { entity: "Case", recordIds: [caseRow.id], userName })` (hoặc `{ entity: "Ticket", recordIds: [ticketId] }` khi có `?ticket=`), `userName = (id) => users.find((u) => u.id === id)?.FullName ?? ""` với `users = useUsers()`; `historyRows` sắp mới nhất trước.
**Trường** (cột do `HistoryTable` sinh, không khai lại)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Date, User, Action, Field, Old Value, New Value, Reason | AuditEntry.DateTimeStamp, fkUserID, Action, FieldName, OldValue, NewValue, Reason | cột cố định của `HistoryTable` (cột trống ở mọi dòng thì ẩn) | `tbl-cases-history`; `th-cases-history-date`, `-user`, `-action`, `-field`, `-old-value`, `-new-value`, `-reason` | — | hàng `data-row="audit" data-audit-id` |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Close" (`cases-history-btn-close`, secondary) | luôn | đóng (bỏ `dialog`, `ticket`) | |
**Rỗng / lỗi / chỉ xem:** chỉ xem. Mẫu: case-24117 (3 dòng audit). ROLE-ADMIN xem được lịch sử Case đã xoá (REQ-CASE-35).

## /cases/[id]/witnesses — `page-cases-witnesses` (trang) · nguồn SCR-CASE-05
**Thiết kế**
- **Mục đích:** quản lý nhân chứng của một ticket và kiểm xung đột với client (REQ-CASE-09, REQ-CASE-10).
- **Phải thấy ngay:** danh sách nhân chứng của ticket; form nhân chứng đang chọn; các lần kiểm xung đột đã lưu.
- **Trạng thái màn:** chưa có nhân chứng: `EmptyState title="No witnesses yet."` (không nút: "Add Witness" đã ở `PageHeader.secondary`); chưa chọn nhân chứng nào: vùng form hiện `text-fg-muted` "Select a witness or add a new one."; "Check for conflicts now" chỉ bật sau khi nhân chứng đã lưu (mờ, lý do "Save the witness first."). `?ticket=` thiếu thì ticket đầu tiên.
- **Nút:** **một nút chính duy nhất** là ["Save"] (chân form của nhân chứng đang mở, `FormFooter`); phụ ["Add Witness"] (`PageHeader.secondary`), ["Back to ticket"] (`ghost`), ["Check for conflicts now"] (`extraActions` của chân form) · ⋯ — · nguy hiểm ["Delete"] · mờ ["Check for conflicts now"] khi chưa lưu. `PageHeader` không có `primary`, để `check` không báo `multi-primary`.
- **Chế độ:** sửa liền (form ngay trên trang).
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File # › Witnesses], title "Witnesses for this case", `meta` = "Ticket <POT>", `secondary` ["Add Witness" (`secondary`), "Back to ticket" (`ghost`)], không `primary`) · `DataTable` nhân chứng của ticket (`pageSize 5`) · vùng form nhân chứng đang chọn (`<form>`, `FormSection` "Witness" lưới 6 cột, `FormFooter placement="page"` với Delete, Check for conflicts now, Cancel, Save) · khối "Conflict checks".
**File:** `app/cases/[id]/witnesses/page.tsx` · `src/pages/cases-witnesses/index.tsx` (đọc `?ticket=` và `?witness=`).
**Dữ liệu:** `useWitnesses()` lọc `fkTicketID`; chọn bằng `?witness=<id>` (`new` cho thêm mới). Lưu `createWitness` / `updateWitness` (`DateEntered` hôm nay khi tạo) kèm `logAudit`; xoá `removeWitness` (xoá hẳn, có audit; xác nhận `ConfirmDialog title="Delete this witness?"` confirm "Delete"). Kiểm xung đột (BR-CASE-22, 23): với mọi `Client` (kể cả đã xoá): khớp khi (`Client.Lastname` và `Client.FirstName` cùng chứa `Witness.Lastname`, `Witness.FirstName`) HOẶC một trong `Client.Address`, `homephone`, `Cell`, `Email`, `DriversLicence` chứa trường tương ứng của witness; chứa một phần, không phân biệt hoa thường, bỏ vế witness trống; witness không có trường nào để so thì kết quả "Not enough information to check."; mỗi dòng kết quả: `<Lastname>, <FirstName> (client) POT <các POT của client>` kèm ` (Deleted)` / ` DISCRETE`; ghi `createConflictCheckWitness({ fkWitnessID, WitnessName, DateOfCheck: now, ResultsOfCheck, fkUserID })`; không khớp: `ResultsOfCheck = "No conflicts found."` (`msg("MSG_CLI_I01")`).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| First Name | Witness.FirstName | `TextField` span 3 | `input-witness-first-name` | Không | |
| Lastname | Witness.Lastname | `TextField` span 3 | `input-witness-lastname` | Không | |
| Conflict checks | ConflictCheckWitness.ResultsOfCheck | danh sách chỉ đọc các lần kiểm (ngày giờ, nội dung theo dòng), mới nhất trước | `pnl-witnesses-conflict-checks` | — | |
| Address | Witness.Address | `TextField` span 6 | `input-witness-address` | Không | |
| City | Witness.City | `TextField` span 2 | `input-witness-city` | Không | |
| Province | Witness.Prov | `TextField` span 2 | `input-witness-province` | Không | |
| Postal Code | Witness.Postal | `TextField` span 2 | `input-witness-postal` | Không | |
| Home Phone | Witness.homephone | `TextField type="tel"` span 2 | `input-witness-home-phone` | Không | |
| Business Phone | Witness.businessphone | `TextField type="tel"` span 2 | `input-witness-business-phone` | Không | |
| Ext | Witness.Ext | `TextField` span 2 | `input-witness-ext` | Không | |
| Cell | Witness.Cell | `TextField type="tel"` span 2 | `input-witness-cell` | Không | |
| Fax | Witness.Fax | `TextField type="tel"` span 2 | `input-witness-fax` | Không | |
| Email | Witness.Email | `TextField type="email"` span 2 | `input-witness-email` | Không | |
| Driver's Licence | Witness.DriversLicence | `TextField` span 3 | `input-witness-drivers-licence` | Không | |
| Notes | Witness.Notes | `TextField multiline` span 6 | `input-witness-notes` | Không | |
Bảng nhân chứng `tbl-cases-witnesses`: cột "First Name", "Lastname", "Home Phone" (`width 160`), "Cell" (`width 160`), "Email"; hàng `data-row="witness" data-witness-id`; bấm hàng chọn nhân chứng.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Add Witness" (`cases-witnesses-btn-add`, secondary) | luôn | `?witness=new`, form trống | |
| "Save" (`cases-witnesses-btn-save`, primary, chân form) | luôn khi có form | lưu | `toast.success("Witness saved")` |
| "Check for conflicts now" (`cases-witnesses-btn-check`, secondary) | mờ khi chưa lưu: "Save the witness first." | kiểm và ghi một ConflictCheckWitness | MSG_CLI_I01 khi không khớp |
| "Delete" (`cases-witnesses-btn-delete`, danger) | nhân chứng đã lưu | `ConfirmDialog` rồi `removeWitness` | `toast.success("Witness deleted")` |
| "Back to ticket" (`cases-witnesses-btn-back`, ghost) | luôn | `/cases/<id>?dialog=cases-ticket&ticket=<tid>` | |
Lưu ý `FormFooter` có Cancel: ở trang này Cancel bỏ thay đổi và về lại `?witness=` trống.
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: case-24117 (`ticket=tkt-0001`, hai nhân chứng).

## /cases/[id]/letters — `page-cases-letters` (trang) · nguồn SCR-CASE-06
**Thiết kế**
- **Mục đích:** soạn và phát hành thư cho client (REQ-CASE-11).
- **Phải thấy ngay:** "Letter Type", "Tickets", "Letter Text", "Recipient Name"; MSG_GLOBAL_E18 khi chưa chọn ticket; `Banner tone="warning" data-testid="banner-cases-letters-discrete"` với `msg("MSG_CASE_W06")` ("NOTE: THIS IS A DISCRETE CLIENT!") đặt trên form khi `isDiscrete(client)` (`Client.fkContactMethod` mang mã discrete, BR-CASE-23).
- **Trạng thái màn:** `?type=<Letter Type>` điền sẵn loại thư (từ gợi ý Trial Notice), `?ticket=<id>` điền sẵn ticket; "Effective Part" chỉ khi Part của ticket là Quebec, USA, Criminal hoặc Other và mẫu là thư công tố ("Accept Offer to Prosecutor", "Plea Resolution", "Not Attending"), điền sẵn theo `partFromPot`; Case chưa có ticket: `EmptyState title="No tickets on this case."`.
- **Nút:** chính ["Print"] · phụ ["Save"] · ⋯ — · nguy hiểm — · mờ ["Print"] khi "Letter Text" trống: lý do "Generate the letter text first.". Trong form: nút `secondary` "Generate The Letter Text".
- **Chế độ:** sửa liền.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File # › Letters], title "Client Letters", primary "Print", secondary "Save") · `<form>`: `FormSection` "Letter" lưới 6 cột · `DataTable` "Saved letters" bên dưới [ĐỀ XUẤT: danh sách thư đã lưu để thấy dữ liệu SavedLetter].
**File:** `app/cases/[id]/letters/page.tsx` · `src/pages/cases-letters/index.tsx`.
**Dữ liệu:** `useLetterTemplates()` cho các loại thư (`ReportType`, 22 loại) và thân mẫu; ticket chưa xoá của Case. "Generate The Letter Text": thay các biến `[…]` của `TemplateBody` bằng dữ liệu ticket, client, Court (`Client`, `POT`, `Court`, ngày toà; biến không có dữ liệu để nguyên). "Save": `createSavedLetter({ fkTicketID (ticket đầu của lựa chọn), fkClientID, DateTimeStamp: now, ReportType, LetterBody, fkUserID })` (BR-CASE-25). "Print": kiểm trường bắt buộc, `toast.success("PDF ready")`, `createSnapShot` + `createReportHistory` cho mỗi ticket đã chọn; nếu "Auto save text on print" bật thì lưu `SavedLetter` như "Save". "Saved letters": `useSavedLetters()` lọc ticket của Case, cột "Saved On" (`formatDateTime`), "Letter Type", "Ticket"; bấm hàng nạp lại loại thư, ticket và nội dung vào form.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Letter Type | SavedLetter.ReportType | `Select` span 3 (22 loại theo `LetterTemplate.ReportType`) | `select-letters-type` | Có | MSG_GLOBAL_E13 |
| Tickets | Ticket của Case | `MultiSelect` span 3 (nhãn POT) | `input-letters-tickets` | Có | chưa chọn: MSG_GLOBAL_E18 |
| Effective Part | "Effective Part" | `RadioGroup` Part I / Part III, span 3, chỉ khi hiện | `input-letters-effective-part` | Có khi hiện | |
| Recipient Name | Tên người nhận | `TextField` span 3 | `input-letters-recipient` | Không | chỉ dùng trong thân thư (BR-CASE-25) |
| Letter Text | SavedLetter.LetterBody | `TextField multiline rows={16}` span 6 | `input-letters-text` | Có | MSG_GLOBAL_E13 |
| Auto save text on print | "Auto save text on print" | `Checkbox` span 6 | `input-letters-auto-save` | Không | BR-CASE-25 |
Bảng `tbl-cases-letters-saved`, hàng `data-row="saved-letter" data-letter-id`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Generate The Letter Text" (`cases-letters-btn-generate`, secondary) | có loại thư và ít nhất một ticket | điền "Letter Text" | MSG_GLOBAL_E18 |
| "Save" (`cases-letters-btn-save`, secondary) | "Letter Text" không trống | `createSavedLetter` | `toast.success("Letter saved")` |
| "Print" (`cases-letters-btn-print`, primary) | mờ khi "Letter Text" trống: "Generate the letter text first." | kiểm rồi PDF | MSG_GLOBAL_E13, MSG_GLOBAL_E14 (không mô phỏng); `toast.success("PDF ready")` |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô. Mẫu: case-24117 (slt có sẵn).

## /cases/[id]/ticket-history — `page-cases-ticket-history` (trang) · nguồn SCR-CASE-07
**Thiết kế**
- **Mục đích:** xem và sửa nhật ký tài liệu của một ticket, đính kèm tệp (REQ-CASE-14, 15, 21).
- **Phải thấy ngay:** danh sách tệp đã sinh hoặc đính kèm, nhật ký ReportHistory, ghi chú "Changes Made to Ticket Information".
- **Trạng thái màn:** tệp đính kèm đã xoá mềm bị ẩn; ROLE-STAFF: nhật ký chỉ đọc trừ "Mark as Sent"; ROLE-ADMIN: sửa và xoá được dòng nhật ký; chưa có dòng nào: `EmptyState` "No files for this ticket yet." / "No report log entries yet.". `?ticket=` thiếu thì ticket đầu tiên.
- **Nút:** chính ["New From File"] · phụ ["Case History Report"] · ⋯ của hàng: "Rename", "Open" (`openSnapshot(snapshotId)` của Đợt 0; bấm cả hàng cũng mở), "Delete File" (mờ khi là PDF đã phát hành), "Mark as Sent" (nhật ký chưa gửi), "Edit" (chỉ ROLE-ADMIN) · nguy hiểm ["Delete Selected"] (chỉ ROLE-ADMIN, trên bảng nhật ký) · mờ ["Delete Selected"] khi chưa chọn dòng.
- **Chế độ:** sửa liền ở ô ghi chú; còn lại thao tác dòng.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File # › Ticket History], title "Ticket History", `meta` "Ticket <POT>", primary "New From File", secondary "Case History Report", `ghost` "Back to ticket") · `Tabs` kiểu mặc định ["Files", "Report log"] · dưới tab: `FormSection` "Notes" với ô ghi chú và nút "Save" (`secondary`).
**File:** `app/cases/[id]/ticket-history/page.tsx` · `src/pages/cases-ticket-history/index.tsx` (+ `new-from-file.tsx`, `entry-dialog.tsx`: hộp state).
**Dữ liệu:** `useSnapShots()` lọc `fkTicketID === ticketId && !ynDeleted`; `useReportHistories()` lọc ticket, chưa xoá; ô ghi chú = `Ticket.Updates` (`updateTicket`). "New From File" (state, `FormDialog slug="cases-attach" size="md" title="New From File" submitLabel="Attach"`): "File" (`FileField`, sai loại hoặc quá cỡ: `msg("MSG_GLOBAL_E11")`), "Document Type" (Select, bắt buộc), "Tickets" (MultiSelect các ticket chưa xoá của **cùng client**, bắt buộc; mặc định ticket hiện tại); thiếu: MSG_GLOBAL_E13; tạo một `SnapShot` cho mỗi ticket, `toast.success("File attached")`. "Rename": hộp state một ô "Report Name" (BR-CASE-31). "Delete File": `ReasonDialog` `cases-file-delete` (`snapshot.ynDeleted = true`, `logAudit` có lý do; MSG_GLOBAL_E13 khi thiếu lý do). "Open" / bấm hàng: `openSnapshot(snapshot.id)` của `@/entities/snap-shot`. "Mark as Sent": đặt `ynFaxed = true`, ghi `Notes` tuỳ chọn, `toast.success("Marked as sent")`. ROLE-ADMIN "Edit": hộp state với "Date" (`DatePicker`), "Report Name" (bắt buộc), "Notes"; "Delete Selected": `ReasonDialog` `cases-entries-delete` rồi `ynDeleted = true` cho các dòng đã chọn, `logAudit` có lý do.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Report Name | SnapShot.ReportName | cột bảng "Files" (`wrap`) và ô của hộp "Rename" (`TextField`) | `input-ticket-history-report-name` | Có | MSG_GLOBAL_E13 |
| Files | SnapShot | `DataTable` cột "Report Name", "Created" (`formatDateTime`, `width 200`), "Created By" (`width 180`) | `tbl-ticket-history-files` | — | hàng `data-row="snapshot" data-snapshot-id` |
| Report log | ReportHistory | `DataTable` `selectionMode="multiple"` (ROLE-ADMIN) cột "Date" (`DateCell`, 140), "Report Name", "Sent" (`Badge` "Sent" / "Not sent", 112), "User" (180), "Notes" | `tbl-ticket-history-log` | — | hàng `data-row="report-history" data-report-id` |
| Changes Made to Ticket Information | Ticket.Updates | `TextField multiline` | `input-ticket-history-updates` | Không | ghi chú tự do |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New From File" (`cases-ticket-history-btn-new-from-file`, primary) | luôn | hộp `cases-attach` | MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14 (không mô phỏng) |
| "Case History Report" (`cases-ticket-history-btn-report`, secondary) | luôn | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| Hàng ⋯ "Rename" (`cases-ticket-history-btn-rename`) | dòng tệp | hộp đổi tên | `toast.success("File renamed")` |
| Hàng ⋯ "Delete File" (`cases-ticket-history-btn-delete-file`, danger) | mờ khi dòng là PDF giấy tờ đã phát hành (không phải tệp đính kèm): lý do "Issued documents cannot be deleted." (CBR-11) | `ReasonDialog` `cases-file-delete` | MSG_GLOBAL_E13; `toast.success("File deleted")` |
| Hàng ⋯ "Mark as Sent" (`cases-ticket-history-btn-mark-sent`) | dòng nhật ký chưa gửi | `ynFaxed = true` | `toast.success("Marked as sent")` |
| Hàng ⋯ "Edit" (`cases-ticket-history-btn-edit-entry`) | chỉ ROLE-ADMIN | hộp sửa | MSG_GLOBAL_E13 |
| "Delete Selected" (`cases-ticket-history-btn-delete-selected`, danger) | chỉ ROLE-ADMIN; mờ khi chưa chọn dòng: "Select at least one entry." | `ReasonDialog` | MSG_GLOBAL_E13; `toast.success("Entries deleted")` |
| "Save" (`cases-ticket-history-btn-save-notes`, secondary) | luôn | `updateTicket({Updates})` | `toast.success("Notes saved")` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: case-24117 (`ticket=tkt-0001`, có snp-0001 và nhật ký).

## /cases/[id]/work-sheet — `page-cases-work-sheet` (trang) · nguồn SCR-CASE-08
**Thiết kế**
- **Mục đích:** in Client Work Sheet cho một ticket (REQ-CASE-12).
- **Phải thấy ngay:** "Ticket", "Fee/Total", "Payments to date", "Total Balance Due" (kèm nhãn "by case" và "Not yet capped" khi có).
- **Trạng thái màn:** Case chưa có ticket: `EmptyState title="No tickets on this case."`; "Update ticket records with information changed on this form" mặc định tắt.
- **Nút:** chính ["Print"] · phụ ["Preview"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › File # › Work Sheet], title "Client Work Sheet", primary "Print", secondary "Preview") · `<form>` `FormSection` "Work sheet" lưới 6 cột.
**File:** `app/cases/[id]/work-sheet/page.tsx` · `src/pages/cases-work-sheet/index.tsx`.
**Dữ liệu:** ticket của Case; tiền qua lib (không công thức riêng): "Fee/Total" = `Case.FeeTotal`, "Payments to date" = Σ theo ticket của `ticketPaid(fees, costs)` (người gọi lọc từng ticket của Case), "Total Balance Due" = `caseMoney(...).owing` (đã trừ số xoá nợ) kèm "Not yet capped" khi `beforeCap`. Ba ô số ghi nhãn `Badge` "by case". "Preview": `Dialog size="lg" slug="cases-work-sheet-preview" data-testid="dlg-cases-work-sheet-preview" title="Work Sheet Preview"` hiện các giá trị. "Print": `toast.success("PDF ready")` và `createSnapShot` (ReportCode `client-work-sheet`) cho ticket đã chọn; nếu "Update ticket records…" bật: `updateCase({SpecialInstructions, FactsOfCase})` và `updateTicket({Notes})` kèm `logAudit`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Ticket | Ticket của Case | `Select` span 3 (nhãn POT), một ticket mỗi lần | `select-work-sheet-ticket` | Có | MSG_GLOBAL_E13 |
| Fee/Total | Case.FeeTotal | `ReadOnlyField` span 3 | `input-work-sheet-fee-total` | — | theo Case |
| Payments to date | số đã trả | `ReadOnlyField` span 3 | `input-work-sheet-payments` | — | thao tác của billing |
| Total Balance Due | số còn nợ | `ReadOnlyField` span 3 | `input-work-sheet-balance-due` | — | REQ-BIL-09, "Not yet capped" |
| Client Instructions | Case.SpecialInstructions | `TextField multiline` span 6 | `input-work-sheet-instructions` | Không | |
| In-Office Notes | Ticket.Notes | `TextField multiline` span 6 | `input-work-sheet-notes` | Không | |
| Facts of the Case | Case.FactsOfCase | `TextField multiline` span 6 | `input-work-sheet-facts` | Không | |
| Update ticket records with information changed on this form | tuỳ chọn | `Checkbox` span 6 | `input-work-sheet-update-records` | Không | ghi về Case và ticket, có audit |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Preview" (`cases-work-sheet-btn-preview`, secondary) | có ticket đã chọn | mở bản xem | |
| "Print" (`cases-work-sheet-btn-print`, primary) | có ticket đã chọn | PDF giả + SnapShot | MSG_GLOBAL_E14 (không mô phỏng); `toast.success("PDF ready")` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /cases/watch-list — `page-cases-watch-list` (trang) · nguồn SCR-CASE-10
**Thiết kế**
- **Mục đích:** xem danh sách theo dõi và lịch toà, in PDF (REQ-CASE-16).
- **Phải thấy ngay:** "Report", "Between 2 Specified Dates", các bộ lọc "Office Options", "Court", "Client"; sau "Preview" thì bảng kết quả.
- **Trạng thái màn:** mở trực tiếp: báo cáo mặc định "Upcoming Cases" với khoảng ngày hôm nay đến +1 tháng (BR-CASE-36) và đã xem trước (để khớp khối "Upcoming court dates" của trang đầu); chọn báo cáo khác thì xoá kết quả và đặt lại khoảng ngày mặc định của báo cáo đó; không có dòng: `EmptyState title="No records found."`; mục "All Offence Stats" chỉ ROLE-ADMIN.
- **Nút:** chính ["Preview"] · phụ ["Print"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** —.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › Watch List], title "Watch List", primary "Preview", secondary "Print") · `FilterBar data-testid="pnl-cases-watch-list-filters"` (Đợt 0, DESIGN §5 Bộ lọc: hàng riêng ngay trên bảng, mỗi ô 256px, không thẻ) chứa năm ô "Report", "Between 2 Specified Dates", "Office Options", "Court", "Client" · `DataTable` kết quả (cao theo nội dung).
**File:** `app/cases/watch-list/page.tsx` · `src/pages/cases-watch-list/index.tsx`.
**Dữ liệu:** mọi báo cáo bỏ ticket và client đã xoá mềm (CBR-21). Cột chung của bảng kết quả (mỗi dòng một ticket): "POT #" (`Mono`), "File #" (`Mono`, link `/cases/<id>`), "Client", "Court", "Office", "Date" (đầu cột đổi tên theo báo cáo), "Disposition". Bảng ánh xạ báo cáo (BR-CASE-35, 36; DOC-CASE-37 đến 51), cột "Date" và điều kiện:
| Report | Cột "Date" | Khoảng ngày (mặc định) | Điều kiện |
|---|---|---|---|
| Court Calendar | 1st Appearance Date | `Case.1stApp` (hôm nay đến +1 tháng) | bỏ Disposition `not-retained`, `no-go`, `cnf` |
| Upcoming Cases | 1st Appearance Date | `Case.1stApp` (hôm nay đến +1 tháng, mặc định của trang) | như Court Calendar |
| Active Cases | Date Opened | không lọc ngày | `Case.Status === "Open"` |
| Closed Cases | Date Closed | `Case.DateClosed` (−1 tháng đến hôm nay) | `Case.Status === "Closed"` |
| Case List With Filters | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | mọi ticket |
| No Court | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | Case chưa có `1stApp` |
| Cases with NO DISPOSITION | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | `Ticket.Disposition` trống |
| Pro Bono Cases | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | `Case.ynProBono` |
| Appeals | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | `TicketPart === "appeal"` |
| Potential 11B | 1st Appearance Date | không lọc ngày | BR-CASE-35: `1stApp` sau hôm nay, `Case.11BDate` trống, Disposition trống, Part khác appeal |
| Closed Files | Date Closed | `Case.DateClosed` (−1 tháng đến hôm nay) | Case có `FileNumberClosed` |
| No Info After Motion | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | Disposition `motion` |
| Fines to Pay | Intake Date | `Ticket.Intake` (−1 tháng đến hôm nay) | `HePays > 0` và `DateFinePaid` trống |
| Fines Paid | Date Fine Paid | `Ticket.DateFinePaid` (−1 tháng đến hôm nay) | `DateFinePaid` có giá trị |
| All Offence Stats (chỉ ROLE-ADMIN) | không | `Ticket.Intake` (−1 tháng đến hôm nay) | gom theo Offence Section: cột "Offence Section", "Tickets" (số ticket) |
[ĐỀ XUẤT: spec chỉ ghi nguồn dữ liệu của từng báo cáo, plan chọn điều kiện đơn giản như bảng; khoảng ngày mặc định của Court Calendar, Active, Closed Files, All Offence Stats không có trong BR-CASE-36 nên chọn như bảng]
Bộ lọc "Office Options" lọc `Ticket.fkOfficeLocationID`, "Court" lọc `Case.fkCourtID`, "Client" lọc `Case.fkClientID`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Report | Danh sách | `Select` trong `FilterBar`, 15 báo cáo như bảng trên | `select-watch-list-report` | Có | MSG_GLOBAL_E13 |
| Between 2 Specified Dates | Khoảng ngày | `DateRangePicker` trong `FilterBar` | `input-watch-list-range` | Có | thiếu một đầu: MSG_GLOBAL_E13 |
| Office Options | Ticket.fkOfficeLocationID | `Select` trong `FilterBar`, mục "All offices" mặc định | `select-watch-list-office` | Không | |
| Court | Case.fkCourtID | `ComboBox` trong `FilterBar` | `input-watch-list-court` | Không | |
| Client | Case.fkClientID | `ComboBox` trong `FilterBar` | `input-watch-list-client` | Không | |
Bảng `tbl-cases-watch-list`, hàng `data-row="watch-ticket" data-pot={POT}`; bấm hàng mở `/cases/<id>`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Preview" (`cases-watch-list-btn-preview`, primary) | luôn | kiểm ô, hiện bảng | MSG_GLOBAL_E13 |
| "Print" (`cases-watch-list-btn-print`, secondary) | sau khi có kết quả; mờ khi chưa Preview: "Preview the report first." | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /cases/letter-templates — `page-cases-letter-templates` (trang) · nguồn SCR-CASE-13
**Thiết kế**
- **Mục đích:** ROLE-ADMIN sửa nội dung mẫu thư client (REQ-CASE-39).
- **Phải thấy ngay:** mỗi loại thư một dòng; "Template Text" của loại đang chọn.
- **Trạng thái màn:** ROLE-STAFF: `PageHeader` chỉ có tiêu đề + `<NoAccess backHref="/cases" backLabel="Back to Cases" />` (không bảng, không form); chưa chọn loại nào: chọn dòng đầu tiên mặc định (`?type=<id>`).
- **Nút:** chính ["Save"] (chân form) · phụ ["Cancel"] (chân form) · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Cases › Letter templates], title "Letter Templates", không nút) · `DataTable` loại thư (không `fillHeight`, 8 dòng mỗi trang) · `<form>`: `FormSection` "Template" với "Template Text" · `FormFooter placement="page"`.
**File:** `app/cases/letter-templates/page.tsx` · `src/pages/cases-letter-templates/index.tsx`.
**Dữ liệu:** `useLetterTemplates()` (22 dòng); lưu `updateLetterTemplate(id, { TemplateBody, DateModified: now, fkUserID })`, `toast.success("Template saved")`. Cancel khôi phục nội dung đang lưu.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Letter Type | LetterTemplate.ReportType | cột bảng, `isRowHeader` | `th-letter-templates-type` | — | |
| Last Modified | DateModified | cột `width 200`, `formatDateTime` | `th-letter-templates-modified` | — | |
| Modified By | fkUserID | cột `width 200` | `th-letter-templates-user` | — | |
| Template Text | LetterTemplate.TemplateBody | `TextField multiline rows={18}` span 6 | `input-letter-templates-text` | Có | rỗng: MSG_GLOBAL_E13 |
Bảng `tbl-cases-letter-templates`, hàng `data-row="letter-template" data-template-id`; bấm hàng chọn loại.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`cases-letter-templates-btn-save`, primary) | luôn | lưu mẫu | MSG_GLOBAL_E13, MSG_GLOBAL_E05 (không mô phỏng); `toast.success("Template saved")` |
| "Cancel" (`cases-letter-templates-btn-cancel`) | luôn | bỏ thay đổi | |
**Rỗng / lỗi / chỉ xem:** như trên.

## Trang đầu
Khối "Upcoming court dates", vai ROLE-STAFF và ROLE-ADMIN, đăng ký trong `TODAY` (`src/pages/home/today.ts`) một dòng: `{ id: "cases-upcoming-court-dates", source: "REQ-CASE-16, BR-CASE-36", Widget: CasesTodayUpcoming }`.
- Widget `src/widgets/cases-today/index.tsx`, dựng bằng `TodayCard` (`data-testid="card-cases-upcoming-court-dates"`, `title="Upcoming court dates"`, `href="/cases/watch-list"`, `linkLabel="Open watch list"`).
- Đếm (`count`): số ticket chưa xoá của Case chưa xoá và client chưa xoá có `Case.1stApp` từ hôm nay đến +1 tháng, bỏ ticket có Disposition `not-retained`, `no-go`, `cnf` (`upcomingCourtTickets` của `features/cases-core`, cùng hàm dùng cho báo cáo "Upcoming Cases"). `tone="default"`.
- Tối đa 5 dòng `TodayLine` sắp theo ngày tăng dần rồi giờ: chữ chính `<POT>, <tên Court>`, `aside` = `formatDate(1stApp)` kèm `, <formatTime(Time)>` khi có giờ.
- Không có dòng nào: `count={0}` và không dòng con.

## Tìm toàn cục
Hai nhóm của `SEARCH_GROUPS` (đăng ký hai dòng trong `src/app/search.ts`), widget `src/widgets/cases-search/index.tsx` xuất `CasesSearchGroup` và `TicketsSearchGroup`:
- **"Cases"** (id `cases`): khớp File # gồm closed-file number (REQ-CASE-17), khớp đúng số (`String(FileNumber) === q` hoặc `String(FileNumberClosed) === q`), Case chưa xoá của client chưa xoá (CBR-21). Mỗi dòng `id` = id Case; `title` = `<FileNumber> <tên client>` (File # đứng trước); `meta` = `Closed File # <n>` khi khớp theo closed-file number, không thì `Open` hoặc `Closed`; `href` = `/cases/<id>`. `SearchResultList data-testid="search-cases"`. [ĐỀ XUẤT: khớp đúng số theo REQ-CASE-17, nên chỉ hiện kết quả khi gõ đủ số]
- **"Tickets"** (id `tickets`): khớp theo POT (REQ-CASE-29), chứa chuỗi (không phân biệt hoa thường, bỏ khoảng trắng), ticket chưa xoá của client chưa xoá, tối đa 8 dòng. `id` = id ticket; `title` = POT; `meta` = `File # <FileNumber>`; `href` = `/clients/<clientId>?tab=tickets&ticket=<ticketId>` (đích: SCR-CLI-08 tới đúng ticket, overview §Ô tìm toàn cục). `SearchResultList data-testid="search-tickets"`.

## Đợt 1
Dựng trước: `/cases`, `/cases/[id]` (tham số mẫu case-24117), `/cases/[id]?edit=1`. Chờ người dùng duyệt ảnh trước khi dựng các trang và dialog còn lại. Ba màn đã duyệt (list, detail, dialog Create Case) giữ bố cục như phần "Luật".

## Đề xuất cho spec
- `[ĐỀ XUẤT]` `/cases/letter-templates` (SCR-CASE-13, "menu Documents & Letters") không có trong overview §Nhóm menu: plan đặt vào ⋯ của `/cases` (ROLE-ADMIN). Nên bổ sung vào overview.
- `[ĐỀ XUẤT]` Nhãn không có trong SCR-CASE-01, 02, 04, 14: "Fee Tax", "CAP Used", "Disclosure Requested / Received / Reviewed", "Client Attended" (plan đặt). "CAP Used" có dòng "CAP đã dùng" trong SCR-CASE-14 nhưng không có nhãn; tính bằng `ticketFee(fees, [])` của lib.
- `[ĐỀ XUẤT]` Chữ do plan đặt, spec không có: `toast.info("No appearance fee is set up for this appearance type.")` (REQ-BIL-04/ALT-1) và `hint="Available funds only"` của "Amount in Trust".
- `[ĐỀ XUẤT]` Điều kiện và khoảng ngày mặc định của các báo cáo Watch List ngoài Upcoming, No Disposition, Pro Bono (xem bảng ở khối `/cases/watch-list`).
- `[ĐỀ XUẤT]` Danh sách "Saved letters" ở Letters và nhãn tab "Details" ở chế độ sửa Case: plan thêm để có chỗ xem dữ liệu SavedLetter và để chia hai tab sửa (SCR-CASE-01 và SCR-CASE-14).
- Mối lo kỹ thuật: ô tìm toàn cục nhóm "Cases" chỉ cho kết quả khi gõ đủ File # (khớp đúng); dialog ticket có ~35 ô và nhiều hộp hỏi nối nhau, builder nên dựng và kiểm riêng từng nhóm.
