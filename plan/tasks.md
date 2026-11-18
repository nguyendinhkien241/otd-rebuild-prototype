# Module tasks — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label` exact). Trường mà SCR không đặt nhãn thì dùng nhãn trong bảng "Trường" của khối.
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; dialog dựng bằng `FormDialog` (tự đặt `dlg-<slug>` + `page-<slug>`). `Select` → `select-<scope>-<trường>`, ô khác → `input-<scope>-<trường>`. Hàng bảng: `data-row="task" data-task-id={id}` (khối khác ghi riêng).
- Dialog mở bằng `?dialog=<slug>` qua `useDialogParam("<slug>", { clear: [...] })` (Đợt 0, `plan/_shared.md` §5): đóng bỏ `dialog` và mọi tham số riêng của dialog trong `clear`, giữ tham số khác; mở kèm tham số bằng `d.openWith({ ... })`. `clear` của từng dialog: `tasks-task` `["task", "ticket"]` (giữ `case`, `view`); `tasks-complete` `["task"]` (giữ `case`); `tasks-transfer` `["from"]`; `tasks-description` `["id"]`; `tasks-initial-task` `["id"]`. Chuyển từ `tasks-task` sang `tasks-complete` dùng `openWith({ dialog: "tasks-complete", task })` (giữ `task`). Hộp lý do và hộp xác nhận dựng bằng state của trang, không có `?dialog=` (PROTOTYPE-PLAN).
- **Hộp lý do** (xoá task, xoá description, xoá initial task): dùng `ReasonDialog` của `@/shared/ui` (Đợt 0), không viết lại: `<ReasonDialog slug title message confirmLabel tone isOpen onOpenChange onConfirm={(reason) => …} />`; testid `dlg-<slug>`, thân `page-<slug>`, ô `input-<slug>-reason`, nút `<slug>-btn-cancel` và `<slug>-btn-confirm`. Ba hộp: `tasks-task-delete` (title "Delete Task", `message={msg("MSG_TSK_C01")}`, `confirmLabel="Delete Task"`, `tone="danger"`), `tasks-description-delete` (title "Delete Description", `confirmLabel="Delete Description"`, `tone="danger"`), `tasks-initial-task-delete` (title "Delete Initial Task", `confirmLabel="Delete Initial Task"`, `tone="danger"`). Thiếu lý do: MSG_GLOBAL_E13 do `ReasonDialog` tự hiện.
- **Audit**: mọi chỗ ghi dùng `logAudit` của `@/entities/audit-entry` (`logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })`, `userId = useSession()?.id`); module không có bản riêng. Mọi chỗ trong plan viết `logAudit({...})` hiểu là có `userId`.
- **Tiền** (DESIGN §5 Tiền): dòng phí chỉ tạo qua hàm của `@/shared/lib/ticket-money` (`planAutoBillLine`, `planInvoiceIssue`); module không có công thức tiền.
- **Dialog cần thao tác của module khác** (ruling P19): dialog ghi dòng phí hoặc phát hành invoice là **widget**: `tasks-complete` (auto-bill khi Complete, REQ-BIL-03).
- Mục ⋯ của hàng sai trạng thái dùng `RowAction.isDisabled` + `disabledReason` (không chặn bằng toast); mục SCR ghi "chỉ hiện khi …" (Complete chỉ khi Open, Reopen chỉ khi Complete) giữ `isHidden`; mục mà vai không có quyền thì ẩn. Nút Delete của chân form bị chặn dùng `isDeleteDisabled` + `deleteDisabledReason`; nút Delete đổi chữ dùng `deleteLabel` ("Delete Task" ở `tasks-task`, testid vẫn `tasks-task-btn-delete`).
- Bộ lọc (DESIGN §5 Bộ lọc): `/tasks` có năm ô lọc (View, Assigned To, Due Date, Ticket, Show deleted) nên đặt trong `FilterBar`; tab trạng thái ở `toolbarStart`, ô tìm "Search description" của bảng.
- Xác nhận có/không (MSG_TSK_W01, W02, C02): `ConfirmDialog` (`tone="default"`, focus đầu ở Cancel); Cancel là "quay lại sửa".
- Lỗi tại ô của task dùng chữ riêng của spec: ô có `error={msg("MSG_TSK_E01")}` (Description trống), `msg("MSG_TSK_E02")` (Due Date trống), cộng `errors` của FormDialog để có tóm tắt có link vào ô.
- Lưu thành công: `toast.success("<Object> saved")` (`<Object>` = tên đối tượng: "Task", "Description", "Initial task") rồi đóng dialog.
- In, PDF (Print Case Tasks, Print Case Tasks by description): INT-PDF không có thật; bấm hiện `toast.success("PDF ready")`, không ghi gì.
- Trang chỉ ROLE-ADMIN (`/tasks/initial-tasks`): ROLE-STAFF vào bằng URL thấy `PageBody data-testid="page-tasks-initial-tasks"` + `PageHeader` chỉ có tiêu đề "Initial Tasks" + `<NoAccess backHref="/tasks" backLabel="Back to Tasks" />` (DESIGN §5 Quyền; testid `no-access`, `no-access-btn-back`). Dialog chỉ ROLE-ADMIN (`tasks-initial-task`, `tasks-transfer`): ROLE-STAFF mở `?dialog=` bằng URL thì trang cha không dựng dialog (bỏ qua tham số), nút mở đã ẩn.
- Không có khôi phục task, description, initial task đã xoá mềm (REQ-TSK-05); chỉ ROLE-ADMIN xem bản đã xoá, chỉ đọc, qua "Show deleted".
- Chữ "Overdue" là nhãn hiển thị của task Open có `DateDue` trước hôm nay, không phải trạng thái (D-TSK-02).

### Phân tầng (FSD)
- Trang: `src/pages/tasks-list`, `tasks-descriptions`, `tasks-initial-tasks`.
- Dialog là widget, trang cha ghép vào (thân vẫn mang `page-<slug>`; không có `src/pages/<slug>` hay `app/` cho dòng dialog): `src/widgets/tasks-task`, `tasks-complete`, `tasks-transfer` (trên `/tasks`); `tasks-description` (trên `/tasks/descriptions`); `tasks-initial-task` (trên `/tasks/initial-tasks`).
- Khối trang đầu: `src/widgets/tasks-today`.
- Mã dùng chung: **một** slice `src/features/tasks-core` (tầng features nên pages và widgets đều import được; widget không import widget, feature không import feature). Chứa:
  - `task-queries.ts`: `isOverdue(task)`, `taskStatus(task)`, `useTaskRows()` (task chưa xoá của ticket chưa xoá, kèm ticket, Case, client, người được giao), `useReminders(userId)` (BR-TSK-05).
  - `task-options.ts`: `SelectOption[]` cho user hoạt động, mô tả hoạt động, ticket.
  - `task-actions.tsx`: `useDeleteTask()` (kiểm BR-TSK-03, BR-TSK-10, hộp lý do), `reopenTask(task)`, `descriptionInCatalog(text)`.
  - `task-links.ts`. Không có `reason-dialog.tsx` hay `audit.ts` riêng: dùng `ReasonDialog`, `logAudit` của Đợt 0; chỉ ghi audit khi Complete, mở lại, xoá mềm task, chuyển hàng loạt, xoá mềm description và initial task (BR-TSK-12); tạo và sửa task không ghi.

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useCaseTasks`, `getCaseTask`, `createCaseTask`, `updateCaseTask` (`case-task`) | `/tasks`, mọi dialog task | có |
| `useCaseTaskDescriptions`, `getCaseTaskDescription`, `createCaseTaskDescription`, `updateCaseTaskDescription` (`case-task-description`) | danh mục mô tả | có |
| `useInitialTasks`, `getInitialTasks`, `createInitialTasks`, `updateInitialTasks` (`initial-tasks`) | mẫu task khởi tạo (tên hook theo đúng `index.ts` của slice: dạng số nhiều) | có |
| `useTickets` (`ticket`), `useCases` (`case`), `useClients` (`client`) | cột Ticket, File, Client; lọc theo Case | không |
| `useUsers` (`user`) | "Assigned To", "Completed By:", chuyển task | không |
| `useBillableItems` (`billable-item`) | Billable Item của description; ngữ cảnh `planAutoBillLine` | không |
| `useTicketBillables`, `createTicketBillable`, `updateTicketBillable` (`ticket-billable`) | kiểm task còn dòng auto-bill (MSG_TSK_E08); tạo dòng auto-bill khi Complete | tạo |
| `useTaxRates` (`tax-rate`), `useProgramSettings` (`program-settings`), `useRateTypes` (`rate-type`) | ngữ cảnh `planAutoBillLine` (`taxRates`, `defaultTaxRateId`, `rateTypes`) | không |
| `useInvoices`, `createInvoice` (`invoice`); `createSnapShot` (`snap-shot`); `issueNumber` (`number-sequence`) | phát hành invoice riêng cho dòng auto-bill (`planInvoiceIssue`) | tạo |
| `logAudit` (`audit-entry`) | ghi audit (không có hook đọc audit trong module này) | tạo |

### Nav
Mục "Tasks" (`id: "tasks"`, `/tasks`, nhóm Work, cả hai vai) đã có trong `src/app/nav.ts`; không sửa. `/tasks/descriptions` và `/tasks/initial-tasks` không là mục menu: vào từ ⋯ của `/tasks` (SCR-TSK-04 "More").

### Quyền theo vai
`useSession()?.role`. Chỉ ROLE-ADMIN: "Show deleted" và "Reopen" (`/tasks`, `tasks-task`), `tasks-transfer` và mục "Transfer Tasks", `/tasks/initial-tasks` và mục "Initial Tasks", dialog `tasks-initial-task`. ROLE-STAFF và ROLE-ADMIN: mọi thứ còn lại, kể cả sửa, giao lại, Complete, xoá mọi task Open (không phân quyền theo người được giao, D-TSK-20).

### Logic giả (chỉ demo)
- **Hôm nay** tính ở trình duyệt; **Overdue** = task Open (`DateCompleted` trống) có `DateDue` trước hôm nay. `taskStatus` = "Open" khi `DateCompleted` trống, "Complete" khi có.
- **Task hiện được** (BR-TSK-11): `ynDeleted === false` và ticket của task chưa xoá. "Show deleted" (ROLE-ADMIN) thêm task `ynDeleted` của ticket chưa xoá, nhãn "Deleted", chỉ đọc, không menu hàng (CBR-21). Task của ticket đã xoá luôn ẩn.
- **My reminders** (BR-TSK-05, `useReminders`): task Open, chưa xoá, ticket chưa xoá, `DateDue` không sau hôm nay, `fkUserToID` là người đăng nhập hoặc trống. Số của khối trang đầu "My tasks" lấy đúng tập này.
- **Mô tả trong danh mục** (BR-TSK-06, `descriptionInCatalog`): so chữ sau khi cắt hai đầu, không phân biệt hoa thường, với `CaseTaskDescription` chưa xoá (mục đã tắt nhưng chưa xoá vẫn khớp).
- **Điền sẵn "Assign To"** (BR-TSK-07): chọn một mục danh mục có `fkDefaultUserID` là user đang hoạt động thì điền "Assign To" (chỉ khi người dùng chưa đổi tay ô đó).
- **Dòng auto-bill còn hiệu lực** (BR-TSK-10): `TicketBillable` chưa xoá có `fkCaseTaskID === task.id` (task mở lại giữ dòng). Mẫu: tsk-0041, tsk-0042.
- **Complete** (REQ-TSK-03, BR-TSK-02): ghi `DateCompleted`, `TimeCompleted`, `fkUserID`, `ynShowOnCaseHistory`, `CaseNotes`, `logAudit({ entity:"CaseTask", recordId, action:"Completed", userId })`. **Auto-bill (REQ-BIL-03, BR-BIL-01, CBR-22)** ngay sau khi lưu Complete, bằng hàm của `@/shared/lib/ticket-money` (`plan/_shared.md` §1 "Auto-bill và phí lần ra toà"), trong widget `tasks-complete`:
  ```ts
  const r = planAutoBillLine({ items: billableItems, taxRates, defaultTaxRateId: settings?.fkTaxRateID, rateTypes,
                               now: new Date(), task: completed, ticket, descriptions, fees: allTicketBillables });
  if (r.reason === "invalid-tax") toast.error(msg("MSG_GLOBAL_E16"));          // task vẫn Complete, không dòng nào
  if (r.draft) {
    const line = createTicketBillable(r.draft);
    // phát hành riêng dòng đó: planInvoiceIssue({ ticket, fees: [line], costs: [], capCase: kase,
    //   issuedTotal: caseIssuedTotal(caseTicketIds, fees, invoices), taxRates, nextInvoiceNumber: () => issueNumber("invoice"),
    //   userId: session.id, now: new Date() }), rồi createSnapShot, createInvoice, updateTicketBillable(line.id, {...cap, fkInvoiceID})
  }
  ```
  `reason` `"no-item"` và `"already-billed"` không báo gì (ALT-1). Lỗi phát hành (`plan.error`): dòng giữ Uninvoiced (hiện ở danh sách Uninvoiced của `/billing/<ticketId>`), `toast.error(msg(plan.error))`, task vẫn Complete (BR-BIL-13). Thành công: `toast.success("Task completed")`; dòng và invoice mới xem ở `/billing/<ticketId>` (hành trình Lập hoá đơn bước 1 → 2). Mẫu: task Open mà mô tả khớp mục `CaseTaskDescription` có BillableItem (ctd-0001..0014) cho ra dòng mới; tsk-0041 (đã có dòng tbl-0050) cho `already-billed`, không tạo thêm.
- **Reopen** (REQ-TSK-04, BR-TSK-04): xoá `DateCompleted` và `TimeCompleted`, giữ `fkUserID`, `logAudit(... "Reopened")`, `toast.success("Task reopened")`.
- **Xoá task** (`useDeleteTask`, REQ-TSK-05): `deleteBlocker(task)` trả mã vi phạm đầu: (1) task Complete → `MSG_TSK_E04` (mục "Delete Task" của hàng **ẩn** vì SCR ghi "chỉ hiện khi Open"; nút Delete của dialog `tasks-task` **mờ** với lý do `msg("MSG_TSK_E04")`); (2) còn dòng auto-bill còn hiệu lực → `MSG_TSK_E08` (mục "Delete Task" của hàng và nút Delete của dialog **mờ** với `disabledReason = msg("MSG_TSK_E08")`); (3) không vi phạm: `ReasonDialog` `tasks-task-delete` (dòng đầu `msg("MSG_TSK_C01")`); xác nhận thì `updateCaseTask(id,{ynDeleted:true})`, `logAudit({ entity:"CaseTask", recordId:id, action:"Soft-deleted", reason, userId })`, `toast.success("Task deleted")`. Hàm xử lý vẫn kiểm lại và `return` khi có vi phạm.
- **Chuyển hàng loạt** (REQ-TSK-11, BR-TSK-13): đổi `fkUserToID` từ A sang B cho mọi task Open chưa xoá của A thuộc ticket chưa xoá, một lượt; `logAudit(... "Transferred")`; `toast.success("<n> task(s) transferred")` (n có thể là 0). Thiếu A hoặc B, A trùng B, hoặc B đã tắt: lỗi `msg("MSG_GLOBAL_E13")`, không đổi gì.
- **Người khác đã sửa** (MSG_GLOBAL_E05): không mô phỏng.

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Tasks" | bấm | `/tasks` (Assigned To mặc định là mình, "View" = Tasks) | | Lập hoá đơn 1 |
| Trang đầu "My tasks" | bấm link | `/tasks?view=reminders` | | |
| `/tasks` | "New Task" | `?dialog=tasks-task` (thêm `&ticket=<id>` khi bộ lọc "Ticket" đã chọn) | Save: đóng dialog, hàng mới trong danh sách, toast | Lập hoá đơn 1 |
| `/tasks` | bấm cả hàng hoặc "Description" | `?dialog=tasks-task&task=<id>` | Save: đóng, toast. Cancel: đóng | |
| `/tasks` hàng ⋯ "Edit" | bấm | `?dialog=tasks-task&task=<id>` | | |
| `/tasks` hàng ⋯ "Complete" (task Open) | bấm | `?dialog=tasks-complete&task=<id>` | Complete: đóng, hàng đổi sang Complete, dòng auto-bill và invoice mới (nếu mô tả có BillableItem) xem ở `/billing/<ticketId>` (đi từ ⋯ "Billing" của dialog ticket ở cases), toast. Cancel: đóng | Lập hoá đơn 1, 2 |
| `/tasks` hàng ⋯ "Reopen" (task Complete, chỉ ROLE-ADMIN) | bấm | tại chỗ | hàng về Open, toast | |
| `/tasks` hàng ⋯ "Delete Task" (task Open; mờ kèm lý do MSG_TSK_E08 khi còn dòng auto-bill) | bấm | hộp lý do | xoá xong: hàng biến mất, toast | |
| `?dialog=tasks-task` | "Complete" (task Open) | lưu thay đổi chưa lưu (nếu có), rồi `?dialog=tasks-complete&task=<id>` | lưu lỗi: không chuyển | |
| `?dialog=tasks-task` | "Reopen" (task Complete, chỉ ROLE-ADMIN) | tại chỗ | dialog đổi sang trạng thái Open | |
| `?dialog=tasks-task` | "Delete Task" (mờ kèm lý do MSG_TSK_E04 khi Complete, MSG_TSK_E08 khi còn dòng auto-bill) | hộp lý do | xoá xong: đóng dialog, toast | |
| `/tasks` ⋯ đầu trang "Print Case Tasks" / "Print Case Tasks by description" | bấm | toast "PDF ready" | ở lại | |
| `/tasks` ⋯ đầu trang "Task descriptions" | bấm | `/tasks/descriptions` | breadcrumb "Tasks" về `/tasks` | |
| `/tasks` ⋯ đầu trang "Initial Tasks" (chỉ ROLE-ADMIN) | bấm | `/tasks/initial-tasks` | breadcrumb "Tasks" về `/tasks` | |
| `/tasks` ⋯ đầu trang "Transfer Tasks" (chỉ ROLE-ADMIN) | bấm | `?dialog=tasks-transfer` | Transfer: đóng, toast số task. Cancel: đóng | |
| `/tasks?case=<id>` | breadcrumb "Cases" / File # | `/cases` / `/cases/<id>` | | |
| `/tasks/descriptions` | "New Description" | `?dialog=tasks-description&id=new` | Save: đóng, hàng mới, toast | |
| `/tasks/descriptions` | bấm cả hàng hoặc hàng ⋯ "Edit" | `?dialog=tasks-description&id=<id>` | | |
| `/tasks/initial-tasks` | "New Initial Task" | `?dialog=tasks-initial-task&id=new` | Save: đóng, hàng mới, toast | |
| `/tasks/initial-tasks` | bấm cả hàng hoặc hàng ⋯ "Edit" | `?dialog=tasks-initial-task&id=<id>` | | |
| cases: nút ⋯ "Tasks" của `/cases/<id>` (inbound) | bấm | `/tasks?case=<id>` | | |
| cases: hàng tab Tasks (inbound) | bấm | `/tasks?dialog=tasks-task&task=<id>&case=<id>` | Save hoặc Cancel: đóng dialog, ở lại `/tasks?case=<id>`; breadcrumb "Cases › File #" của trang về `/cases/<id>` | |
| firm-setup: cảnh báo MSG_FIRM_W02 khi tắt user (inbound) | bấm lối dẫn | `/tasks?dialog=tasks-transfer&from=<userId>` | | |

## /tasks — `page-tasks-list` (trang) · nguồn SCR-TSK-04
**Thiết kế**
- **Mục đích:** thấy task đến hạn và quá hạn của mình hoặc của mọi người, rồi sửa, hoàn thành hoặc giao lại (REQ-TSK-08, REQ-TSK-04, REQ-TSK-05).
- **Phải thấy ngay:** "Description", "Due", "Assigned To" (kèm nhãn "Inactive" khi user đã tắt), "Status" (Open, Complete) kèm nhãn "Overdue" nổi bật khi Open và `DateDue` trước hôm nay.
- **Trạng thái màn:** không có task khớp bộ lọc: `EmptyState title="No tasks match the filters."` (nút `secondary` "New Task" khi không có task nào cả); mặc định lọc "Assigned To" = người đăng nhập; task của ticket đã xoá ẩn; ROLE-ADMIN bật "Show deleted": hiện task đã xoá kèm `Badge` "Deleted", chỉ đọc, không menu dòng, "Description" không là link. "View" = "My reminders": các ô "Assigned To", "Status", "Due Date" mờ (`isDisabled`, `description` "Reminders use their own rule."). Lỗi tải: `DataTable error="Tasks could not be loaded. Try again."`. Lỗi PDF: không mô phỏng (MSG_GLOBAL_E14).
- **Nút:** chính ["New Task"] · phụ — · ⋯ đầu trang ["Print Case Tasks", "Print Case Tasks by description", "Task descriptions", "Initial Tasks" (chỉ ROLE-ADMIN), "Transfer Tasks" (chỉ ROLE-ADMIN)] · nguy hiểm ["Delete Task"] (⋯ của hàng) · mờ — . ⋯ của hàng: "Edit", "Complete" (chỉ Open), "Reopen" (chỉ Complete và ROLE-ADMIN), "Delete Task" (chỉ Open).
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs **chỉ** khi có `?case=` (các trang khác của module luôn có; trang gốc `/tasks` từ menu thì không, vì là điểm vào của nhóm Work): [Cases › File #], title "Tasks", primary "New Task", more) · `FilterBar data-testid="pnl-tasks-filters"` (Đợt 0: hàng riêng ngay trên bảng, mỗi ô 256px, không thẻ) chứa "View", "Assigned To", "Due Date", "Ticket", "Show deleted" · `DataTable fillHeight` (`toolbarStart` = `StatusTabs`; `search` bên phải) · `rowActions`.
**File:** `app/tasks/page.tsx` (re-export `@/pages/tasks-list`) · `src/pages/tasks-list/index.tsx` · mount `TasksTaskDialog`, `TasksCompleteDialog`, `TasksTransferDialog`, hộp xoá của `useDeleteTask`.
**Dữ liệu:** `useTaskRows()`; bộ lọc theo thứ tự: `?case=` (chỉ ticket của Case đó; khi có `?case=` thì "Assigned To" mặc định "Everyone" vì danh sách là task của cả Case, REQ-TSK-08 [ĐỀ XUẤT]); "Assigned To" (mặc định người đăng nhập, "Everyone" bỏ lọc); "Due Date" (`DateDue` trong khoảng); "Ticket" (một ticket; có `?ticket=` thì chọn sẵn); "Search description" (mô tả chứa chuỗi, không phân biệt hoa thường). Tab: Open/Complete theo `DateCompleted`; "Overdue" = Open và quá hạn; số đếm trong tab tính trên tập đã qua các bộ lọc khác. Sắp mặc định "Due" tăng dần (cột "Due" `allowsSorting`; cùng ngày thì theo `TimeDue`). `?view=reminders` mở sẵn "My reminders". 25 dòng mỗi trang.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| View | Chế độ xem | `Select` "Tasks" (mặc định), "My reminders" | `select-tasks-view` | Không | BR-TSK-05 |
| Assigned To | CaseTask.fkUserToID (lọc) | `Select`: "Everyone" + user (cả đã tắt có `(Inactive)`), mặc định người đăng nhập | `select-tasks-assigned-to` | Không | khoá khi "My reminders" |
| Status | lọc trạng thái | `StatusTabs aria-label="Status"` items All (mặc định), Open, Complete, Overdue, có số đếm | `tasks-status-tabs` (tab `-all`, `-open`, `-complete`, `-overdue`) | Không | D-TSK-02 |
| Due Date | CaseTask.DateDue (lọc) | `DateRangePicker` | `input-tasks-due-range` | Không | khoá khi "My reminders" |
| Search description | TaskDescription (lọc) | `DataTable search={{ searchLabel: "Search description" }}` | `input-tasks-search` | Không | |
| Ticket | Ticket.POT (lọc) | `ComboBox` (nhãn POT, `hint` File # và client) | `input-tasks-ticket` | Không | |
| Show deleted | Task đã xoá | `Checkbox`, chỉ ROLE-ADMIN | `input-tasks-show-deleted` | Không | CBR-21 |
| Description | CaseTask.TaskDescription | cột `isRowHeader`; `Link` mở `?dialog=tasks-task&task=<id>` (task đã xoá thì chữ thường); đã xoá có `Badge` "Deleted" | `tasks-link-description`; `th-tasks-description` | — | |
| Ticket | Ticket.POT | cột `width 144`, `Mono` | `th-tasks-ticket` | — | |
| File | Case.FileNumber | cột `width 100`, `Mono` | `th-tasks-file` | — | |
| Client | Client.FirstName, Lastname | cột `width 200` (`clientName`) | `th-tasks-client` | — | |
| Due | CaseTask.DateDue (+ TimeDue) | cột `width 200`, `allowsSorting`; `DateCell overdue` kèm giờ; `Badge tone="danger"` "Overdue" khi Open quá hạn | `th-tasks-due` | — | |
| Assigned To | CaseTask.fkUserToID | cột `width 200`; tên user, trống thì để trống; `Badge tone="closed"` "Inactive" khi user đã tắt | `th-tasks-assigned-to` | — | EC-TSK-03 |
| Status | CaseTask.DateCompleted | cột `width 168`; `Badge` "Open" (tone open) hoặc "Complete" (tone closed) | `th-tasks-status` | — | |
Bảng `data-testid="tbl-tasks"`, `aria-label="Tasks"`, hàng `data-row="task" data-task-id={id}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Task" (`tasks-btn-new`, primary) | luôn | `?dialog=tasks-task` (+`&ticket=` nếu đã chọn) | |
| ⋯ đầu trang (`tasks-header-btn-more`) "Print Case Tasks" (`tasks-btn-print`) | luôn | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| ⋯ đầu trang "Print Case Tasks by description" (`tasks-btn-print-by-description`) | luôn | `toast.success("PDF ready")` | |
| ⋯ đầu trang "Task descriptions" (`tasks-btn-descriptions`) | luôn | `/tasks/descriptions` | |
| ⋯ đầu trang "Initial Tasks" (`tasks-btn-initial-tasks`) | chỉ ROLE-ADMIN | `/tasks/initial-tasks` | |
| ⋯ đầu trang "Transfer Tasks" (`tasks-btn-transfer`) | chỉ ROLE-ADMIN | `?dialog=tasks-transfer` | |
| Hàng ⋯ (`tasks-btn-more`) "Edit" (`tasks-btn-edit`) | task chưa xoá | `?dialog=tasks-task&task=<id>` | |
| Hàng ⋯ "Complete" (`tasks-btn-complete`) | `taskStatus === "Open"` | `?dialog=tasks-complete&task=<id>` | |
| Hàng ⋯ "Reopen" (`tasks-btn-reopen`) | task Complete, chỉ ROLE-ADMIN | `reopenTask` | `toast.success("Task reopened")` |
| Hàng ⋯ "Delete Task" (`tasks-btn-delete`, danger) | hiện khi `taskStatus === "Open"` (`isHidden` khi Complete); mờ khi còn dòng auto-bill: lý do `msg("MSG_TSK_E08")` (BR-TSK-10) | `useDeleteTask().request(task)` | MSG_TSK_C01, MSG_GLOBAL_E13 |
| Cả hàng | bấm, task chưa xoá | `?dialog=tasks-task&task=<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: usr-0001 có tsk-0006, 0009 (quá hạn), tsk-0007, 0008 (hôm nay); tsk-0041, 0042 (xoá bị MSG_TSK_E08); tsk-0029 (user đã tắt, nhãn "Inactive").

## /tasks?dialog=tasks-task — `page-tasks-task` (dialog trên /tasks) · nguồn SCR-TSK-01
**Thiết kế**
- **Mục đích:** tạo, sửa, giao task trên một ticket; hoàn thành, mở lại, xoá (REQ-TSK-01, 02, 03, 04, 05).
- **Phải thấy ngay:** "Description" và "Due Date" bắt buộc khi Open; MSG_TSK_E01, MSG_TSK_E02; cảnh báo MSG_TSK_W01 khi mô tả không có trong danh mục; MSG_TSK_E04, MSG_TSK_E08 khi xoá bị chặn.
- **Trạng thái màn:** task mới: "Date Entered" = hôm nay (chỉ đọc), "Due Time" 9:00 AM, "Show on case history" tắt; task Open: sửa được mọi ô trừ "Date Entered"; task Complete (BR-TSK-03): chỉ "Notes" và "Show on case history" sửa được, các ô khác `isDisabled` kèm `description` nêu lý do `msg("MSG_TSK_E04")`, hiện thêm "Completed" và "Completed By:" chỉ đọc; task đã xoá: không mở dialog.
- **Nút:** chính ["Save"] · phụ ["Cancel"], ["Complete"] (task Open, `extraActions`), ["Reopen"] (task Complete, chỉ ROLE-ADMIN, `extraActions`) · nguy hiểm ["Delete Task"] (chân form, chỉ task đã lưu) · mờ ["Delete Task"] khi task Complete: lý do `msg("MSG_TSK_E04")` (BR-TSK-03).
- **Chế độ:** sửa liền (dialog).
- **Bố cục:** `FormDialog slug="tasks-task" title="Case Task" size="md" submitLabel="Save" onDelete deleteLabel="Delete Task" isDeleteDisabled deleteDisabledReason extraActions` · một nhóm lưới 6 cột (dưới 12 trường, không tiêu đề nhóm).
**File:** `src/widgets/tasks-task/index.tsx` (`TasksTaskDialog`, đọc `?task=` và `?ticket=`).
**Dữ liệu:** `getCaseTask(id)`; task mới: `createCaseTask({ fkTicketID, TaskDescription: trim, DateEntered: hôm nay, DateDue, TimeDue, ReminderDate: DateDue, fkUserToID, CaseNotes, ynShowOnCaseHistory, ynDeleted:false })`; sửa: `updateCaseTask` và `ReminderDate = DateDue` (BR-TSK-05); không ghi audit khi tạo, sửa (BR-TSK-12). Sau lưu thành công mà mô tả không có trong danh mục: trước khi lưu `ConfirmDialog` `msg("MSG_TSK_W01")` (confirm "Save anyway"). "Complete": nếu form có thay đổi chưa lưu thì lưu trước (kiểm VAL-TSK-01, 02, 06 như Save; lưu lỗi thì không mở `tasks-complete`), rồi `?dialog=tasks-complete&task=<id>`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Ticket | Ticket của task | task mới không có `?ticket=`: `ComboBox` span 6 (nhãn POT, `hint` File # và client) [ĐỀ XUẤT: spec nói mở từ ticket, trang `/tasks` cần chọn ticket]; còn lại `ReadOnlyField` (`mono`) | `input-task-ticket` | Có khi mới | MSG_GLOBAL_E13 |
| Description | CaseTask.TaskDescription | `ComboBox allowsCustomValue maxLength={150}` span 6, nguồn mô tả đang hoạt động; chọn mục thì điền "Assign To" | `input-task-description` | Có | trống: MSG_TSK_E01; ngoài danh mục: MSG_TSK_W01 |
| Date Entered | CaseTask.DateEntered | `ReadOnlyField` span 2 | `input-task-date-entered` | — | hệ thống ghi |
| Due Date | CaseTask.DateDue | `DatePicker` span 2 | `input-task-due-date` | Có khi Open | trống: MSG_TSK_E02 |
| Due Time | CaseTask.TimeDue | `TimeField` span 2, mặc định 9:00 AM [ĐỀ XUẤT: nhãn do plan đặt, spec chỉ ghi "giờ hạn cạnh bên"] | `input-task-due-time` | Không | chỉ để hiển thị và sắp trong ngày |
| Assign To | CaseTask.fkUserToID | `Select` span 3: user đang hoạt động, cộng giá trị hiện tại dù user đã tắt (EC-TSK-03), mục "Unassigned" | `select-task-assign-to` | Không | giá trị mới phải là user đang hoạt động |
| Show on case history | CaseTask.ynShowOnCaseHistory | `Checkbox` span 3 | `input-task-show-on-case-history` | Không | sửa được cả khi Complete |
| Notes | CaseTask.CaseNotes | `TextField multiline maxLength={250}` span 6 | `input-task-notes` | Không | VAL-TSK-08; sửa được cả khi Complete |
| Completed | CaseTask.DateCompleted, TimeCompleted | `ReadOnlyField` span 3, chỉ khi Complete | `input-task-completed` | — | |
| Completed By: | CaseTask.fkUserID | `ReadOnlyField` span 3, chỉ khi Complete (cả khi Open nhưng từng Complete: giữ tên người) | `input-task-completed-by` | — | BR-TSK-04 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`tasks-task-btn-save`, primary) | luôn | kiểm VAL-TSK-01, 02, BR-TSK-06 → lưu | MSG_TSK_E01, MSG_TSK_E02, MSG_TSK_W01, MSG_GLOBAL_E13; `toast.success("Task saved")` |
| "Complete" (`tasks-task-btn-complete`, secondary) | task đã lưu và Open | lưu trước nếu đổi, rồi `?dialog=tasks-complete&task=<id>` | |
| "Reopen" (`tasks-task-btn-reopen`, secondary) | task Complete, chỉ ROLE-ADMIN (ẩn với ROLE-STAFF) | `reopenTask` | `toast.success("Task reopened")` |
| "Delete Task" (`tasks-task-btn-delete`, danger, `deleteLabel="Delete Task"`) | task đã lưu; mờ khi Complete: `msg("MSG_TSK_E04")` (BR-TSK-03); mờ khi còn dòng auto-bill: `msg("MSG_TSK_E08")` (BR-TSK-10) | `useDeleteTask().request` → `ReasonDialog` `tasks-task-delete` | MSG_TSK_C01, MSG_GLOBAL_E13 |
| "Cancel" (`tasks-task-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô và tóm tắt `tasks-task-errors-<field>`. Task Complete: chỉ sửa "Notes" và "Show on case history".

## /tasks?dialog=tasks-complete — `page-tasks-complete` (dialog trên /tasks) · nguồn SCR-TSK-02
**Thiết kế**
- **Mục đích:** đánh dấu task Open là Complete (REQ-TSK-03).
- **Phải thấy ngay:** "Date Completed", "Time Completed", "Completed By:"; MSG_TSK_E03, MSG_TSK_E10, MSG_GLOBAL_E13; hộp MSG_TSK_C02.
- **Trạng thái màn:** điền sẵn: ngày hôm nay, giờ hiện tại, "Completed By:" = `fkUserID` còn giữ từ lần Complete trước nếu user còn hoạt động, không thì người đăng nhập, "Show on case history" bật (BR-TSK-02); mở bằng `?task=` không phải task Open: đóng dialog và `toast.error(msg("MSG_TSK_E04"))`.
- **Nút:** chính ["Complete"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="tasks-complete" title="Complete Task" size="md" submitLabel="Complete"` · một nhóm lưới 6 cột, `meta` đầu thân: mô tả task (`text-fg-muted`).
**File:** `src/widgets/tasks-complete/index.tsx` (`TasksCompleteDialog`, đọc `?task=`).
**Dữ liệu:** `getCaseTask(id)`; lưu `updateCaseTask` (ghi `DateCompleted`, `TimeCompleted`, `fkUserID`, `ynShowOnCaseHistory`, `CaseNotes`) + `logAudit`; nếu task chưa có dòng auto-bill còn hiệu lực và mô tả không có trong danh mục: trước khi lưu `ConfirmDialog` `msg("MSG_TSK_C02")` (confirm "Complete anyway"; Cancel quay lại dialog); khớp danh mục mà mục không có BillableItem thì không hỏi. Sau khi lưu Complete: tạo dòng auto-bill bằng `planAutoBillLine` + `createTicketBillable`, rồi phát hành riêng dòng đó bằng `planInvoiceIssue` (REQ-BIL-03; chi tiết và đoạn mã ở "Logic giả" → **Complete**). Dialog này là widget (ruling P19).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Date Completed | CaseTask.DateCompleted | `DatePicker` span 3, mặc định hôm nay | `input-complete-date` | Có | sau hôm nay: MSG_TSK_E03; trước `DateEntered`: MSG_TSK_E10; trống: MSG_GLOBAL_E13 |
| Time Completed | CaseTask.TimeCompleted | `TimeField` span 3, mặc định giờ hiện tại | `input-complete-time` | Có | MSG_GLOBAL_E13 |
| Completed By: | CaseTask.fkUserID | `Select` span 6: user đang hoạt động | `select-complete-by` | Có | MSG_GLOBAL_E13 (user đã tắt không chọn được) |
| Show on case history | ynShowOnCaseHistory | `Checkbox` span 6, mặc định bật | `input-complete-show-on-case-history` | Không | BR-TSK-02 |
| Notes | CaseTask.CaseNotes | `TextField multiline maxLength={250}` span 6 | `input-complete-notes` | Không | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Complete" (`tasks-complete-btn-save`, primary) | luôn | kiểm VAL-TSK-03, 07 → (MSG_TSK_C02) → lưu | MSG_TSK_E03, MSG_TSK_E10, MSG_GLOBAL_E13, MSG_TSK_C02, MSG_GLOBAL_E16 (thuế không hợp lệ khi auto-bill, task vẫn Complete), MSG_GLOBAL_E25, MSG_GLOBAL_E05, MSG_GLOBAL_E15 (lỗi phát hành invoice, task vẫn Complete); `toast.success("Task completed")`; đóng dialog (bỏ `dialog`, `task`) |
| "Cancel" (`tasks-complete-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô; tóm tắt `tasks-complete-errors-<field>`. Mẫu: tsk-0002 (Open của usr-0001), tsk-0041 (mở lại, có dòng auto-bill).

## /tasks?dialog=tasks-transfer — `page-tasks-transfer` (dialog trên /tasks) · nguồn SCR-TSK-03
**Thiết kế**
- **Mục đích:** chuyển mọi task Open của user A sang user B, nhất là khi tắt user (REQ-TSK-11, REQ-TSK-12).
- **Phải thấy ngay:** "From User", "To User"; số task đã chuyển sau khi bấm "Transfer".
- **Trạng thái màn:** ROLE-STAFF: không hiện nút mở, URL trực tiếp thì trang `/tasks` không dựng dialog (bỏ qua `?dialog=tasks-transfer`); `?from=<userId>` chọn sẵn "From User" (lối dẫn từ cảnh báo MSG_FIRM_W02 của firm-setup); `Banner tone="warning" data-testid="banner-tasks-transfer-count"` nêu "<n> open task(s) will be transferred." [ĐỀ XUẤT: chữ do plan đặt] khi đã chọn "From User".
- **Nút:** chính ["Transfer"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="tasks-transfer" title="Transfer Tasks" size="md" submitLabel="Transfer"` · một nhóm lưới 6 cột.
**File:** `src/widgets/tasks-transfer/index.tsx` (`TasksTransferDialog`, đọc `?from=`).
**Dữ liệu:** "From User" = user là `fkUserToID` của ít nhất một task Open chưa xoá thuộc ticket chưa xoá (cả user đã tắt, nhãn `(Inactive)`); "To User" = user đang hoạt động. Lưu: xem "Logic giả" (Chuyển hàng loạt).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| From User | User A | `Select` span 3 | `select-transfer-from` | Có | trống: MSG_GLOBAL_E13 |
| To User | User B | `Select` span 3 | `select-transfer-to` | Có | trống, trùng A, hoặc đã tắt: MSG_GLOBAL_E13 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Transfer" (`tasks-transfer-btn-save`, primary) | chỉ ROLE-ADMIN | đổi người được giao | MSG_GLOBAL_E13; `toast.success("<n> task(s) transferred")`; đóng dialog |
| "Cancel" (`tasks-transfer-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** mẫu: `from=usr-0011` (user đã tắt, tsk-0029, 0030, 0031).

## /tasks/descriptions — `page-tasks-descriptions` (trang) · nguồn entity:CaseTaskDescription
**Thiết kế**
- **Mục đích:** duy trì danh mục mô tả task, gắn BillableItem và người được giao mặc định (REQ-TSK-09).
- **Phải thấy ngay:** "Description", "Billable Item" (kèm giá cố định), "Default User", "Status".
- **Trạng thái màn:** chưa có mô tả: `EmptyState title="No task descriptions yet."` (nút `secondary` "New Description"); mục đã tắt hiện `Badge` "Inactive"; mục đã xoá mềm không hiện; mục đã dùng không xoá được. Cả hai vai dùng được. [ĐỀ XUẤT: màn dựng từ entity, không có SCR]
- **Nút:** chính ["New Description"] · phụ — · ⋯ của hàng ["Edit", "Deactivate" hoặc "Activate", "Delete"] · nguy hiểm ["Delete"] · mờ — .
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs [Tasks › Task descriptions], title "Task Descriptions", primary "New Description") · `DataTable fillHeight` (`toolbarStart` = `StatusTabs aria-label="Status"` [All, Active, Inactive] có số đếm; `search`).
**File:** `app/tasks/descriptions/page.tsx` · `src/pages/tasks-descriptions/index.tsx` · mount `TasksDescriptionDialog`.
**Dữ liệu:** `useCaseTaskDescriptions().filter(!ynDeleted)` sắp theo `CaseTaskDescription` tăng dần; Billable Item qua `useBillableItems` (mục đã tắt vẫn hiện theo id); Default User qua `useUsers`. "Delete" (hàng ⋯): mục đã được task dùng (so chữ như `descriptionInCatalog`, mọi task kể cả đã xoá) → `toast.error(msg("MSG_TSK_E07"))`; chưa dùng → hộp lý do rồi `ynDeleted:true`, `logAudit(... "Soft-deleted", reason)`. "Deactivate"/"Activate": `ynActive` đảo, `toast.success("Description deactivated" / "Description activated")`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Search | ô tìm | `DataTable search={{ searchLabel: "Search" }}` | `input-tasks-descriptions-search` | Không | |
| Status | lọc | `StatusTabs` All, Active, Inactive | `tasks-descriptions-status-tabs` | Không | |
| Description | CaseTaskDescription | cột `isRowHeader` | `th-tasks-descriptions-description` | — | |
| Billable Item | fkBillableDescriptionID | cột `width 240`, `<Description> ($<FlatRate>)` hoặc trống | `th-tasks-descriptions-billable-item` | — | |
| Default User | fkDefaultUserID | cột `width 200` | `th-tasks-descriptions-default-user` | — | |
| Status | ynActive | cột `width 112`, `Badge` "Active" (tone open) / "Inactive" (tone closed) | `th-tasks-descriptions-status` | — | |
Bảng `tbl-tasks-descriptions`, hàng `data-row="task-description" data-description-id={id}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Description" (`tasks-descriptions-btn-new`, primary) | luôn | `?dialog=tasks-description&id=new` | |
| Hàng ⋯ (`tasks-descriptions-btn-more`) "Edit" (`tasks-descriptions-btn-edit`) | luôn | `?dialog=tasks-description&id=<id>` | |
| Hàng ⋯ "Deactivate" (`tasks-descriptions-btn-deactivate`) / "Activate" (`tasks-descriptions-btn-activate`) | theo `ynActive` | đảo `ynActive` | toast |
| Hàng ⋯ "Delete" (`tasks-descriptions-btn-delete`, danger) | mờ khi mục đã được task dùng: lý do `msg("MSG_TSK_E07")` (BR-TSK-09) | `ReasonDialog` `tasks-description-delete` | MSG_GLOBAL_E13; `toast.success("Description deleted")` |
| Cả hàng | bấm | `?dialog=tasks-description&id=<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: ctd-0001..0014 (ctd-0010 và 0013 đã tắt, ctd-0011 có user mặc định đã tắt).

## /tasks/descriptions?dialog=tasks-description — `page-tasks-description` (dialog trên /tasks/descriptions) · nguồn entity:CaseTaskDescription
**Thiết kế**
- **Mục đích:** thêm hoặc sửa một mô tả task chuẩn (REQ-TSK-09).
- **Phải thấy ngay:** "Description" bắt buộc; MSG_TSK_E05 khi trùng; MSG_TSK_W02 khi đổi chữ mục đang được task Open dùng.
- **Trạng thái màn:** `&id=new` form trống ("Active" bật); `&id=<id>` điền sẵn; ánh xạ đang trỏ BillableItem đã tắt vẫn hiện (đọc theo id) và giữ khi lưu (D-TSK-28); mục đã được task dùng: "Delete" mờ với lý do `msg("MSG_TSK_E07")`.
- **Nút:** chính ["Save"] · phụ ["Cancel"] · ⋯ — · nguy hiểm ["Delete"] (chân form, chỉ mục đã lưu) · mờ ["Delete"] khi mục đã dùng: lý do `msg("MSG_TSK_E07")` (BR-TSK-09).
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="tasks-description" title="Task Description" size="md" submitLabel="Save" onDelete isDeleteDisabled deleteDisabledReason` · một nhóm lưới 6 cột.
**File:** `src/widgets/tasks-description/index.tsx` (`TasksDescriptionDialog`, đọc `?id=`).
**Dữ liệu:** lưu `createCaseTaskDescription` / `updateCaseTaskDescription` (cắt khoảng trắng hai đầu); kiểm trùng (VAL-TSK-04): so chữ sau khi cắt, không phân biệt hoa thường, với mục chưa xoá khác → MSG_TSK_E05; khi đổi chữ và có task Open dùng chữ cũ: `ConfirmDialog` `msg("MSG_TSK_W02")` (confirm "Save anyway"). Xoá: như trang cha.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Description | CaseTaskDescription | `TextField maxLength={150}` span 6 | `input-task-description-text` | Có | trống: MSG_GLOBAL_E13; trùng: MSG_TSK_E05 |
| Billable Item | fkBillableDescriptionID | `Select` span 6: BillableItem chưa tắt, chưa xoá (`hint` giá cố định), cộng mục đang chọn dù đã tắt | `select-task-description-billable-item` | Không | trống = không tự lập phí |
| Default User | fkDefaultUserID | `Select` span 3: user đang hoạt động | `select-task-description-default-user` | Không | |
| Active | ynActive | `Checkbox` span 3, mặc định bật | `input-task-description-active` | Không | mục đã dùng chỉ tắt, không xoá |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`tasks-description-btn-save`, primary) | luôn | kiểm VAL-TSK-04, BR-TSK-08 → lưu | MSG_GLOBAL_E13, MSG_TSK_E05, MSG_TSK_W02; `toast.success("Description saved")` |
| "Delete" (`tasks-description-btn-delete`, danger) | mục đã lưu; mờ khi đã dùng: `msg("MSG_TSK_E07")` | hộp lý do | MSG_GLOBAL_E13; `toast.success("Description deleted")` |
| "Cancel" (`tasks-description-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô, tóm tắt `tasks-description-errors-<field>`.

## /tasks/initial-tasks — `page-tasks-initial-tasks` (trang) · nguồn entity:InitialTasks
**Thiết kế**
- **Mục đích:** ROLE-ADMIN duy trì mẫu task khởi tạo theo phần của ticket (REQ-TSK-10).
- **Phải thấy ngay:** "Ticket Part", "Description", "Number of Days".
- **Trạng thái màn:** chưa có mẫu: `EmptyState title="No initial tasks yet."` (nút `secondary` "New Initial Task"); ROLE-STAFF: `PageHeader` chỉ có tiêu đề + `<NoAccess backHref="/tasks" backLabel="Back to Tasks" />`; mẫu đã xoá mềm không hiện. [ĐỀ XUẤT: màn dựng từ entity, không có SCR]
- **Nút:** chính ["New Initial Task"] · phụ — · ⋯ của hàng ["Edit", "Delete"] · nguy hiểm ["Delete"] · mờ — .
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs [Tasks › Initial Tasks], title "Initial Tasks", primary "New Initial Task") · `DataTable fillHeight` (`search`; không có tab vì thực thể chỉ có `ynDeleted`, không có trường trạng thái).
**File:** `app/tasks/initial-tasks/page.tsx` · `src/pages/tasks-initial-tasks/index.tsx` · mount `TasksInitialTaskDialog`.
**Dữ liệu:** `useInitialTasks().filter(!ynDeleted)` sắp theo thứ tự Part (part1, part3, mto, appeal, reopening, quebec, usa, criminal, other) rồi `TaskDescription`. Xoá: hộp lý do rồi `ynDeleted:true`, `logAudit(... "Soft-deleted", reason)`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Search | ô tìm | `DataTable search={{ searchLabel: "Search" }}` | `input-tasks-initial-search` | Không | |
| Ticket Part | TicketType | cột `width 160`, nhãn `InitialTasksTicketTypeLabels` | `th-tasks-initial-ticket-part` | — | |
| Description | TaskDescription | cột `isRowHeader` | `th-tasks-initial-description` | — | |
| Number of Days | NumberDays | cột `width 160`, `align:"right"` | `th-tasks-initial-number-of-days` | — | |
Bảng `tbl-tasks-initial`, hàng `data-row="initial-task" data-initial-task-id={id}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Initial Task" (`tasks-initial-btn-new`, primary) | chỉ ROLE-ADMIN | `?dialog=tasks-initial-task&id=new` | |
| Hàng ⋯ (`tasks-initial-btn-more`) "Edit" (`tasks-initial-btn-edit`) | chỉ ROLE-ADMIN | `?dialog=tasks-initial-task&id=<id>` | |
| Hàng ⋯ "Delete" (`tasks-initial-btn-delete`, danger) | chỉ ROLE-ADMIN | hộp lý do | MSG_GLOBAL_E13; `toast.success("Initial task deleted")` |
| Cả hàng | bấm | `?dialog=tasks-initial-task&id=<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: itk-0001..0014 (Part không có mẫu: other, reopening, quebec, usa, criminal, MSG_TSK_I01 ở cases).

## /tasks/initial-tasks?dialog=tasks-initial-task — `page-tasks-initial-task` (dialog trên /tasks/initial-tasks) · nguồn entity:InitialTasks
**Thiết kế**
- **Mục đích:** thêm hoặc sửa một mẫu task khởi tạo (REQ-TSK-10).
- **Phải thấy ngay:** "Ticket Part", "Description", "Number of Days" bắt buộc; MSG_TSK_E05 (trùng), MSG_TSK_E06 (số ngày âm).
- **Trạng thái màn:** `&id=new` form trống ("Number of Days" mặc định 0); `&id=<id>` điền sẵn; mẫu trỏ mô tả đã tắt hoặc đã đổi chữ vẫn sinh task theo chữ lưu trong mẫu (BR-TSK-01).
- **Nút:** chính ["Save"] · phụ ["Cancel"] · ⋯ — · nguy hiểm ["Delete"] (chân form, chỉ mẫu đã lưu) · mờ — .
- **Chế độ:** sửa liền.
- **Bố cục:** `FormDialog slug="tasks-initial-task" title="Initial Task" size="md" submitLabel="Save" onDelete` · một nhóm lưới 6 cột.
**File:** `src/widgets/tasks-initial-task/index.tsx` (`TasksInitialTaskDialog`, đọc `?id=`).
**Dữ liệu:** lưu `createInitialTasks` / `updateInitialTasks`; `TaskDescription` lưu đúng chữ của mục danh mục đã chọn (tối đa 150 ký tự). Trùng (VAL-TSK-06): đã có mẫu chưa xoá khác cùng "Ticket Part" và cùng "Description" (cắt hai đầu, không phân biệt hoa thường) → MSG_TSK_E05. "Number of Days" âm hoặc không phải số nguyên: MSG_TSK_E06; trống: MSG_GLOBAL_E13.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Ticket Part | InitialTasks.TicketType | `Select` span 3: Part1, Part3, MTO, Appeal, Reopening, Quebec, USA, Criminal, Other | `select-initial-task-ticket-part` | Có | MSG_GLOBAL_E13 |
| Description | InitialTasks.TaskDescription | `Select` span 3 (nguồn mô tả đang hoạt động, cộng chữ hiện tại của mẫu dù mục đã tắt) | `select-initial-task-description` | Có | MSG_GLOBAL_E13; trùng: MSG_TSK_E05 |
| Number of Days | InitialTasks.NumberDays | `NumberField minValue` không đặt (kiểm khi lưu) span 2, mặc định 0, `formatOptions` số nguyên | `input-initial-task-number-of-days` | Có | âm: MSG_TSK_E06 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`tasks-initial-task-btn-save`, primary) | chỉ ROLE-ADMIN | kiểm VAL-TSK-05, 06 → lưu | MSG_GLOBAL_E13, MSG_TSK_E05, MSG_TSK_E06; `toast.success("Initial task saved")` |
| "Delete" (`tasks-initial-task-btn-delete`, danger) | mẫu đã lưu | hộp lý do | MSG_GLOBAL_E13; `toast.success("Initial task deleted")` |
| "Cancel" (`tasks-initial-task-btn-cancel`) | luôn | đóng | |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô, tóm tắt `tasks-initial-task-errors-<field>`.

## Trang đầu
Khối "My tasks", vai ROLE-STAFF và ROLE-ADMIN, đăng ký trong `TODAY` (`src/pages/home/today.ts`) một dòng: `{ id: "tasks-my-tasks", source: "REQ-TSK-08, BR-TSK-05", Widget: TasksTodayMine }`.
- Widget `src/widgets/tasks-today/index.tsx`, dựng bằng `TodayCard` (`data-testid="card-tasks-my-tasks"`, `title="My tasks"`, `href="/tasks?view=reminders"`, `linkLabel="Open my tasks"`).
- Đếm (`count`): số task của "My reminders" (`useReminders(người đăng nhập)`: Open, chưa xoá, ticket chưa xoá, `DateDue` không sau hôm nay, giao cho mình hoặc chưa giao). `tone="danger"` khi có task Overdue, không thì `"default"`.
- Tối đa 5 dòng `TodayLine`: dòng đầu `Overdue` với `aside` là số task quá hạn (chỉ khi > 0); các dòng sau (tối đa 4, hoặc 5 khi không có dòng "Overdue") theo `DateDue` tăng dần: chữ chính `<mô tả>, <POT>`, `aside` = "Overdue" khi quá hạn, "Today" khi đến hạn hôm nay.
- Không có task: `count={0}`, không dòng con.
- [ĐỀ XUẤT: đích là `/tasks?view=reminders` thay vì `/tasks` để số trên khối khớp danh sách mở ra; overview ghi đích `/tasks`]

## Tìm toàn cục
Không có.

## Đợt 1
Dựng trước: `/tasks`, `/tasks?dialog=tasks-task` (không cần tham số mẫu: không có route động). Chờ người dùng duyệt ảnh trước khi dựng các trang còn lại.

## Đề xuất cho spec
- `[ĐỀ XUẤT]` SCR-TSK-01 mở từ danh sách task của một ticket (không có ô "Ticket"); trang `/tasks` có "New Task" không biết ticket, plan thêm ô "Ticket" (bắt buộc) khi tạo mới mà không có `?ticket=`.
- `[ĐỀ XUẤT]` Khi vào `/tasks` từ Case (`?case=`), "Assigned To" mặc định "Everyone" (REQ-TSK-08 nói danh sách task của cả Case); vào từ menu mặc định người đăng nhập.
- `[ĐỀ XUẤT]` `/tasks/descriptions` và `/tasks/initial-tasks` không có SCR: màn dựng từ entity theo mẫu danh sách + dialog; thực thể không có trường trạng thái (InitialTasks) thì không có tab.
- `[ĐỀ XUẤT]` Đích của khối "My tasks" là `/tasks?view=reminders` (overview ghi `/tasks`).
