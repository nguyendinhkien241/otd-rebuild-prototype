# Module clients — plan chi tiết (v4)

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (check dùng `get_by_label` exact). Trường mà SCR không đặt nhãn thì dùng nhãn trong bảng "Trường" của khối (đã chọn một lần, builder không đổi).
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; dialog dựng bằng `FormDialog` (tự đặt `dlg-<slug>` và `page-<slug>`), dialog chỉ đọc dựng bằng `Dialog` + `DialogBody` (tự bọc `page-<slug>`). Ô chọn của `Select` → `select-<scope>-<trường>`; ô khác → `input-<scope>-<trường>`. Hàng bảng: `data-row="client" data-client-id={id}` (hàng khác ghi ở từng khối).
- Mọi dialog mở bằng `?dialog=<slug>` qua `useDialogParam("<slug>", { clear: [...] })` (Đợt 0, `plan/_shared.md` §5); đóng bỏ `dialog` và các tham số trong `clear`, giữ tham số khác (`edit`, `tab`, `ticket` của trang chi tiết). Hai dialog của module không có tham số riêng nên `clear: []`: `useDialogParam("clients-conflict-check", { clear: [] })` và `useDialogParam("clients-financial-report", { clear: [] })`. Dialog nhỏ không có dòng trong PROTOTYPE-PLAN (hộp lý do, hộp đính kèm tài liệu, xem ảnh lớn) mở bằng state của trang, không dùng `?dialog=`.
- **Hộp lý do** (xoá client, xoá tài liệu, gỡ ảnh): dùng `ReasonDialog` của `@/shared/ui` (Đợt 0), không viết lại. `<ReasonDialog slug title message confirmLabel tone isOpen onOpenChange onConfirm={(reason) => …} />`; testid `dlg-<slug>`, thân `page-<slug>`, ô `input-<slug>-reason`, nút `<slug>-btn-cancel` và `<slug>-btn-confirm`. Ba hộp: `clients-delete` (title "Delete Client", `message={msg("MSG_CLI_C02")}`, `confirmLabel="Delete Client"`, `tone="danger"`), `clients-document-delete` (title "Delete Document", `confirmLabel="Delete Document"`, `tone="danger"`), `clients-image-remove` (title "Remove Picture", `confirmLabel="Remove Picture"`). Thiếu lý do: MSG_GLOBAL_E13 do `ReasonDialog` tự hiện.
- **Audit**: mọi chỗ ghi dùng `logAudit` của `@/entities/audit-entry` (chữ ký `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })`), `userId = useSession()?.id`; module không có bản `logAudit` riêng. Mọi chỗ ghi trong plan viết `logAudit({...})` đều hiểu là có `userId`.
- Lưu thành công: `toast.success("<Object> saved")` (`<Object>` = tên đối tượng: "Client", "Financial information"…) rồi đóng dialog hoặc về trang xem. Thất bại do kiểm: tóm tắt lỗi (MSG_GLOBAL_E13) cộng lỗi tại ô (MSG_GLOBAL_E31 cho sai định dạng).
- Liên kết "Add New Case" luôn kèm `&returnTo=<pathname hiện tại đã encodeURIComponent>` (`/clients` hoặc `/clients/<id>`) để dialog Create Case của cases, khi Cancel hoặc đóng, quay về trang vừa đến (`client-links.ts: casesCreateHref(clientId, returnTo)`).
- Mục ⋯ của hàng và của `PageHeader.more` sai trạng thái dùng `isDisabled` + `disabledReason` (không chặn bằng toast); mục mà vai không có quyền thì ẩn (`isHidden`).
- In / tạo PDF (Print Sec. 59, Print, PDF, Print Conflict Check Report): INT-PDF không có thật; bấm hiện `toast.success("PDF ready")`, không ghi gì (BR-CLI-11: không lưu PDF, không ghi SnapShot).
- Trang chỉ ROLE-ADMIN (`/clients/deleted`): ROLE-STAFF vào bằng URL thấy `PageBody data-testid="page-clients-deleted"` + `PageHeader` chỉ có tiêu đề + `<NoAccess backHref="/clients" backLabel="Back to Clients" />` (`NoAccess` của `@/shared/ui`, DESIGN §5 Quyền; testid `no-access`, `no-access-btn-back`).
- Bộ lọc (DESIGN §5 Bộ lọc): danh sách client chỉ có **một** ô lọc ("Search by") nên đặt ở `toolbarStart` của `DataTable`, không dùng `FilterBar`. Trang báo cáo `/clients/reports` là form tham số có ô bắt buộc (ô nào hiện tuỳ báo cáo), không phải hàng lọc của danh sách nên giữ lưới 6 cột của form, không dùng `FilterBar`.
- Route `/clients/new` (tạo client, trang mỏng `clients-new`) không có dòng trong PROTOTYPE-PLAN nên `check` không tự đi tới; kiểm bằng kịch bản thử tay (xem "Đợt 1").
- Dải tóm tắt của client không có tiền (CLI không có trường tiền, D-CLI-32, D-CLI-38): không tô đỏ.

### Phân tầng (FSD)
- Trang: `src/pages/clients-list`, `clients-detail` (xem và sửa), `clients-new` (tạo, mỏng), `clients-reports`, `clients-history`, `clients-deleted`.
- Dialog là widget, trang cha ghép vào: `src/widgets/clients-conflict-check`, `src/widgets/clients-financial-report`. Thân dialog vẫn mang `page-clients-conflict-check` và `page-clients-financial-report`; không có file `src/pages/<slug>` cho dòng dialog, không có file `app/` cho dòng dialog.
- Khối tổng hợp: `src/widgets/clients-search` (nhóm "Clients" của ô tìm toàn cục).
- Mã dùng chung giữa các trang và widget của module: **một** slice `src/features/clients-core` (tầng features, nên cả pages lẫn widgets import được; widget không import widget, feature không import feature). Chứa:
  - `client-name.ts`: `clientName(c)` = "Lastname, FirstName" (chỉ Lastname khi không có FirstName); `clientFullName(c)` = "FirstName Lastname".
  - `client-form.tsx`: `ClientForm({ client?, defaultLastname?, onDone })` (SCR-CLI-01: tạo và sửa), dùng ở `clients-detail` và `clients-new`.
  - `use-client-options.ts`: các `SelectOption[]` của danh mục (chỉ mục `ynIsActive && !ynDeleted`, cộng mục đang chọn của bản ghi dù đã tắt, CBR-21).
  - `conflict-check.ts`: `runConflictCheck(client): ConflictCheck` (xem "Logic giả"), `latestConflictCheck(clientId)`.
  - `delete-client.tsx`: `deleteBlockers(client): MessageCode[]` (kiểm CBR-02/03), `useDeleteClient()` trả `{ request(client), dialog }` (`dialog` = `ReasonDialog` của Đợt 0). Không có `audit.ts`, `reason-dialog.tsx` hay history riêng: dùng `logAudit`, `ReasonDialog`, `HistoryTable` của Đợt 0.
  - `client-links.ts`: hàm dựng href sang module khác (xem bảng Luồng).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useClients`, `getClient`, `createClient`, `updateClient` (`client`) | danh sách, tổng quan, form, xoá mềm và khôi phục (`ynDeleted`) | có |
| `useConflictChecks`, `createConflictCheck` (`conflict-check`) | SCR-CLI-02 | tạo |
| `useClientDocuments`, `createClientDocuments`, `updateClientDocuments` (`client-documents`) | tab Documents, SCR-CLI-04 | tạo, xoá mềm, khôi phục |
| `useFinancialReports`, `createFinancialReport`, `updateFinancialReport` (`financial-report`) | SCR-CLI-06 | tạo, sửa |
| `useCases`, `updateCase` (`case`) | số Case, tab Cases, tìm File #, báo cáo, xoá và khôi phục kèm client | sửa `ynDeleted` |
| `useTickets`, `updateTicket` (`ticket`) | tab Tickets, tìm POT, báo cáo, SCR-CLI-03 | khôi phục ticket |
| `useWitnesses` (`witness`) | kiểm xung đột (BR-CLI-03) | không |
| `useClientTrustTransactions` (`client-trust-transaction`) | kiểm CBR-02 khi xoá | không |
| `useAuditEntries`, `createAuditEntry` (`audit-entry`) | tab Changes và Cases của SCR-CLI-04; ghi audit | tạo |
| `useSources`, `useContactMethods`, `useInterpreteurs`, `useLicenceTypes`, `useGenders`, `useAgentCompanies`, `useBillingCompanies`, `useDocumentTypes`, `useUsers`, `useProgramSettings`, `useCourts`, `useOffenseSections`, `useOffenseWordings`, `useDispositions` | danh mục, tên | không |

### Nav
Mục "Clients" (`id: "clients"`, `/clients`, nhóm Work, cả hai vai) đã có trong `src/app/nav.ts`; không sửa. `/clients/reports` và `/clients/deleted` không là mục menu: vào từ nút ⋯ của `/clients` (overview §Kiến trúc thông tin).

### Quyền theo vai
`useSession()?.role`. Chỉ ROLE-ADMIN: `/clients/deleted` và mục "Deleted clients and tickets", mục "Duplicate Clients" của báo cáo, ô "Show Deleted" và nút "Restore Document" của `/clients/[id]/history`. ROLE-STAFF thấy mọi thứ còn lại. Client đã xoá: chỉ ROLE-ADMIN mở được `/clients/[id]` (chế độ chỉ xem); ROLE-STAFF mở bằng URL thấy `PageBody data-testid="page-clients-detail"` + `PageHeader` chỉ có tiêu đề "Client" + `<NoAccess backHref="/clients" backLabel="Back to Clients" />`.

### Logic giả (chỉ demo)
- **Khớp tên (SCR-CLI-07, "Name")**: chuẩn hoá chữ thường, bỏ khoảng trắng hai đầu; hàng khớp khi `Lastname` hoặc `FirstName` bắt đầu bằng chuỗi gõ (CBR-21: bỏ client đã xoá). Sắp theo Lastname rồi FirstName.
- **"File #"**: khớp chính xác `Case.FileNumber` (số) của Case chưa xoá, không xét `FileNumberClosed`; hàng là client của Case. **"POT"**: ticket chưa xoá có `POT` chứa chuỗi gõ (không phân biệt hoa thường); hàng là client của ticket, cột "Matching POT" hiện POT khớp. **"Keyword"**: một từ khoá chứa trong FirstName, Lastname, Address, Postal, homephone, businessphone, Cell, Fax, Notes, Email của client hoặc trong POT của ticket chưa xoá; mỗi client một hàng (REQ-CLI-03).
- **Kiểm xung đột (BR-CLI-03)** `runConflictCheck`: với mọi `Witness` (cả witness của ticket hoặc client đã xoá), khớp khi (`Witness.Lastname` chứa `Client.Lastname` VÀ `Witness.FirstName` chứa `Client.FirstName`) HOẶC `Witness.Address`, `homephone`, `Cell`, `Email`, `DriversLicence` chứa giá trị tương ứng của client; chứa một phần, không phân biệt hoa thường; vế trống sau khi bỏ khoảng trắng thì bỏ vế đó; `Client.FirstName` trống thì chỉ đòi Lastname. Mỗi dòng kết quả là một dòng chữ: `Witness <Lastname>, <FirstName> (<Address>) on ticket <POT> of client <Lastname>, <FirstName>.` (thêm ` (Deleted)` cho ticket hoặc client đã xoá, ` DISCRETE` cho client có `fkContactMethod` mang `SystemCode = "discrete"`, BR-CLI-05). Không có dòng: `ResultsOfCheck = msg("MSG_CLI_I01")`. Ghi `createConflictCheck({ fkClientID, DateOfCheck: now, ResultsOfCheck: dòng nối bằng "\n" })`. ConflictCheck chỉ thêm, không sửa, không xoá (BR-CLI-04).
- **Xoá client (BR-CLI-06)** `request(client)`: (1) CBR-02: có `ClientTrustTransaction` nào của client → vi phạm `MSG_CLI_E04`; (2) CBR-03: còn `Ticket` chưa xoá của client → vi phạm `MSG_CLI_E03`. `deleteBlockers(client)` trả danh sách mã vi phạm (cả hai nếu cả hai, EC-CLI-03). Có vi phạm: mục "Delete Client" (⋯ của hàng và ⋯ của đầu trang) **mờ** (`isDisabled`) với `disabledReason` = các câu `msg()` của mọi vi phạm nối bằng một khoảng trắng (báo cùng một lần), không hỏi lý do; `request` vẫn kiểm lại và `return` khi có vi phạm (phòng bấm bằng bàn phím). Không vi phạm: hộp lý do `clients-delete` (dòng đầu `msg("MSG_CLI_C02")`). Xác nhận: `updateClient(id,{ynDeleted:true})`, mọi Case chưa xoá của client `updateCase(id,{ynDeleted:true})`, `logAudit({entity:"Client", recordId:id, action:"Soft-deleted", reason, userId})`, `toast.success("Client deleted")`.
- **Khôi phục client**: `ynDeleted=false` cho client và các Case đã xoá của client; `logAudit(... "Restored")`.
- **Tự kiểm xung đột sau lần lưu đầu (BR-CLI-02)**: sau khi **tạo** client xong, gọi `runConflictCheck`; có dòng khớp thì đi tới `/clients/<id>?dialog=clients-conflict-check`, không khớp thì đi tới `/clients/<id>` và không hiện gì. Chỉ chạy khi client chưa có `ConflictCheck`.
- **Ngày**: hôm nay tính ở trình duyệt; "tháng hiện tại" của báo cáo là tháng dương lịch hiện tại.

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Menu "Clients" | bấm | `/clients` | | Tiếp nhận 1 |
| `/clients` | gõ ở "Search", chọn "Search by" | cùng trang, lọc tại chỗ | không có kết quả: xem khối `/clients` | Tiếp nhận 1 |
| `/clients` | bấm cả hàng hoặc "Last Name" | `/clients/<id>` | | Tiếp nhận 1 |
| `/clients` | nút chính "New Client" (hoặc nút "New Client" của trạng thái rỗng) | `/clients/new` (thêm `?lastname=<chữ ở Search>` khi "Search by" = Name) | Save: `/clients/<id>` kèm toast; có dòng khớp xung đột thì thêm `?dialog=clients-conflict-check`. Cancel: `/clients` | Tiếp nhận 1, 2, 3 |
| `/clients` hàng ⋯ "Open" | bấm | `/clients/<id>` | | |
| `/clients` hàng ⋯ "Add New Case" | bấm | `/cases?dialog=cases-create&client=<id>&returnTo=<trang hiện tại>` | cases lo tiếp (lưu → mở ticket đầu tiên) | Tiếp nhận 4 |
| `/clients` hàng ⋯ "Delete Client" | bấm (mục mờ kèm lý do MSG_CLI_E03 / E04 khi client còn ticket hoặc giao dịch trust) | hộp lý do | xoá xong ở lại `/clients`, hàng biến mất, toast | |
| `/clients` ⋯ đầu trang "Reports" | bấm | `/clients/reports` | breadcrumb "Clients" về `/clients` | |
| `/clients` ⋯ đầu trang "Deleted clients and tickets" (chỉ ROLE-ADMIN) | bấm | `/clients/deleted` | breadcrumb "Clients" về `/clients` | |
| `/clients/<id>` | nút chính "Edit" | `/clients/<id>?edit=1` | Save: `/clients/<id>` kèm toast. Cancel: `/clients/<id>` | |
| `/clients/<id>` | nút phụ "Add New Case" | `/cases?dialog=cases-create&client=<id>&returnTo=<trang hiện tại>` | | Tiếp nhận 4 |
| `/clients/<id>` | nút phụ "Trust Payment" | `/trust-accounting?dialog=trust-accounting-receipt&client=<id>&returnTo=/clients/<id>` | trust-accounting lo tiếp; Save/Cancel quay về `returnTo` | Tiếp nhận 6 |
| `/clients/<id>` ⋯ "Check for conflicts now" | bấm | `/clients/<id>?dialog=clients-conflict-check` (chạy kiểm trước khi mở) | "Close" bỏ `?dialog=` | Tiếp nhận 3 |
| `/clients/<id>` ⋯ "Financial Form" | bấm | `/clients/<id>?dialog=clients-financial-report` | Save: đóng dialog, toast. Cancel: đóng | |
| `/clients/<id>` ⋯ "Client History" | bấm | `/clients/<id>/history` | breadcrumb về `/clients/<id>` | |
| `/clients/<id>` ⋯ "Print Sec. 59" | bấm | toast "PDF ready" | ở lại | |
| `/clients/<id>` ⋯ "Disclosure Affidavit" | bấm | `/disclosure?dialog=disclosure-affidavit&client=<id>` | disclosure lo tiếp | |
| `/clients/<id>` ⋯ "Delete Client" | bấm (mục mờ kèm lý do khi bị chặn) | hộp lý do | xoá xong: `/clients` kèm toast | |
| `/clients/<id>` tab Cases | bấm cả hàng hoặc "File #" | `/cases/<caseId>` | | Chuẩn bị ngày toà 2 |
| `/clients/<id>` tab Tickets | bấm cả hàng hoặc "POT #" | `/cases/<caseId>?dialog=cases-ticket&ticket=<ticketId>&client=<id>` | | |
| `/clients/<id>` tab Documents | bấm cả hàng | `/clients/<id>/history` (tab Documents) | | |
| `/clients/<id>/history` | breadcrumb "Clients" / tên client | `/clients` / `/clients/<id>` | | |
| `/clients/<id>/history` | nút chính "Attach Document from File" | hộp đính kèm (state) | Save: đóng, hàng mới ở tab Documents, toast | |
| `/clients/reports` | breadcrumb "Clients" | `/clients` | | |
| `/clients/reports` (Duplicate Clients) | bấm cả hàng | `/clients/<id>` | | |
| `/clients/deleted` | hàng ⋯ "View Client (Read-only)" | `/clients/<id>` (chế độ chỉ xem) | | |
| `/clients/deleted` | hàng ⋯ "Restore Client" / "Restore Ticket" | ở lại | hàng biến mất, toast | |
| Ô tìm toàn cục, nhóm "Clients" | chọn một kết quả | `/clients/<id>` | | Tiếp nhận 1 |
| Ô tìm toàn cục, nhóm "Tickets" (cases sở hữu) | chọn một kết quả | `/clients/<clientId>?tab=tickets&ticket=<ticketId>` | trang mở tab Tickets và tô hàng đúng ticket | |
| cases: liên kết tên client (`/cases/<id>`, Quick View) | bấm | `/clients/<clientId>` | | |

Mọi liên kết sang module khác kèm `&client=<id>` (module đích không đọc thì bỏ qua), theo ghi chú của PROTOTYPE-PLAN.

## /clients — `page-clients-list` (trang) · nguồn SCR-CLI-07
**Thiết kế**
- **Mục đích:** tìm đúng client rồi mở hồ sơ, hoặc xác nhận chưa có client trước khi tạo mới (REQ-CLI-01, REQ-CLI-03).
- **Phải thấy ngay:** cột "Last Name", "First Name", "Address", "Home Phone" của client chưa xoá; "Matching POT" khi tìm theo "POT" hoặc "Keyword".
- **Trạng thái màn:** chưa có client: `EmptyState` "No clients yet." cộng nút `secondary` "New Client"; "Search by" = Name, không có kết quả: `EmptyState title={msg("MSG_CLI_C01")}` cộng nút `secondary` "New Client" (điền sẵn họ đã gõ, BR-CLI-13); lối khác "Name" không có kết quả: `EmptyState title={msg("MSG_CLI_I02")}`, không có nút tạo; client Deleted không có trong danh sách (CBR-21). Không có quyền: không áp dụng (cả hai vai). Lỗi tải: `DataTable error="Clients could not be loaded. Try again."`.
- **Nút:** chính ["New Client"] · phụ — · ⋯ đầu trang ["Reports", "Deleted clients and tickets" (chỉ ROLE-ADMIN)] · nguy hiểm ["Delete Client"] (⋯ của hàng) · mờ: không có. [ĐỀ XUẤT: hỏi tạo mới theo MSG_CLI_C01 hiện trong trạng thái rỗng kèm nút, không bật hộp xác nhận mỗi lần gõ]
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Clients", primary "New Client", more) · `DataTable fillHeight` (`toolbarStart` = `Select` "Search by"; `search` bên phải; không có `StatusTabs` vì Client chỉ hiện Active, DESIGN §5 Danh sách) · `rowActions` ⋯ ["Open", "Add New Case", "Delete Client"] · `ConfirmDialog` không dùng; hộp lý do xoá của `DeleteClientDialog`.
**File:** `app/clients/page.tsx` (re-export `@/pages/clients-list`) · `src/pages/clients-list/index.tsx` · dùng `features/clients-core` (`useDeleteClient`, `clientName`).
**Dữ liệu:** `useClients()` lọc `!ynDeleted`; `useCases()` (tìm File #); `useTickets()` (tìm POT, Keyword; chỉ `!ynDeleted`). Sắp mặc định `Lastname` rồi `FirstName` tăng dần (cột "Last Name" `allowsSorting`, `sortDescriptor` mặc định). 25 dòng mỗi trang. Cột "Matching POT" chỉ có trong `columns` khi "Search by" là POT hoặc Keyword **và** ô tìm không rỗng.
**Trường** (điều khiển và cột, đúng thứ tự SCR)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Search | ô tìm | `DataTable search={{ searchLabel: "Search", searchPlaceholder: "Name, File #, POT or keyword" }}` | `input-clients-search` (do bảng sinh) | Không | luật khớp theo "Search by" |
| Search by | lối tìm | `Select options Name (mặc định) / File # / POT / Keyword` trong `toolbarStart` | `select-clients-search-by` | Không | MSG_CLI_C01 (Name), MSG_CLI_I02 (lối khác) |
| Last Name | Client.Lastname | cột `isRowHeader`, `width 220`, `allowsSorting`; `render` = `Link` tới `/clients/<id>` | `clients-link-name` ; `th-clients-last-name` | — | — |
| First Name | Client.FirstName | cột `width 180` | `th-clients-first-name` | — | — |
| Address | Client.Address | cột không `width` (chia phần còn lại, cắt "…") | `th-clients-address` | — | — |
| Home Phone | Client.homephone | cột `width 160` | `th-clients-home-phone` | — | — |
| Intake Date | Client.IntakeDate | cột `width 140`, `DateCell` | `th-clients-intake-date` | — | — |
| Matching POT | POT khớp | cột `width 160`, `Mono`; chỉ khi POT/Keyword | `th-clients-matching-pot` | — | — |
Hàng: `rowDataAttrs → data-row="client" data-client-id={id}`; bảng `data-testid="tbl-clients"`, `aria-label="Clients"`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Client" (`clients-btn-new`) | luôn | `router.push("/clients/new" + (mode=Name && q ? "?lastname=" + q : ""))` | không kiểm trùng (BR-CLI-13) |
| ⋯ đầu trang (`clients-header-btn-more`) "Reports" (`clients-btn-reports`) | luôn | `/clients/reports` | |
| ⋯ đầu trang "Deleted clients and tickets" (`clients-btn-deleted`) | chỉ ROLE-ADMIN (ẩn với ROLE-STAFF) | `/clients/deleted` | |
| Hàng ⋯ (`clients-btn-more`) "Open" (`clients-btn-open`) | luôn | `/clients/<id>` | |
| Hàng ⋯ "Add New Case" (`clients-btn-add-case`) | luôn | `/cases?dialog=cases-create&client=<id>&returnTo=<trang hiện tại>` | D-CLI-47 |
| Hàng ⋯ "Delete Client" (`clients-btn-delete`, `danger`) | mờ khi `deleteBlockers(client)` không rỗng: lý do = `msg("MSG_CLI_E04")` và/hoặc `msg("MSG_CLI_E03")` (BR-CLI-06, CBR-02, CBR-03) | `useDeleteClient().request(client)` | MSG_CLI_C02 (hộp lý do), MSG_GLOBAL_E13, toast "Client deleted" |
| Cả hàng | bấm | `/clients/<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Kiểm bằng cli-0040 (xoá được) và cli-0002 (bị chặn cả hai).

## /clients/reports — `page-clients-reports` (trang) · nguồn SCR-CLI-05
**Thiết kế**
- **Mục đích:** chạy Monthly Source Report, Email List, Duplicate Clients (REQ-CLI-12, 13, 14).
- **Phải thấy ngay:** ô "Report" cùng bộ lọc của báo cáo đang chọn; sau "View" thì bảng "Results".
- **Trạng thái màn:** chưa bấm "View": không có bảng, dòng gợi ý `text-fg-muted` "Choose a report and select View."; báo cáo không có dòng: `EmptyState title="No records found."` (MSG_CLI_I02 là "No records found.", dùng `msg("MSG_CLI_I02")`); ROLE-STAFF không thấy mục "Duplicate Clients"; lỗi PDF: `toast.error(msg("MSG_GLOBAL_E14"))` (chỉ khi mô phỏng, mặc định không xảy ra).
- **Nút:** chính ["View"] · phụ ["PDF"] (chỉ Monthly Source Report, sau View) hoặc ["Copy list", "Download CSV"] (chỉ Email List, sau View) · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** —.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Clients, Reports], title "Client Reports", primary "View", secondary theo báo cáo) · hàng bộ lọc lưới 6 cột (không thẻ) · `DataTable` "Results" (không `fillHeight`, cao theo nội dung). Dựng theo mẫu của SCR-SUB-03 (cùng khung tiêu đề, bộ lọc, kết quả).
**File:** `app/clients/reports/page.tsx` · `src/pages/clients-reports/index.tsx`.
**Dữ liệu:** `useClients`, `useTickets`, `useCases`, `useCourts`, `useSources`, `useDispositions` (tên Court và Source theo id). Mặc định "From" = ngày đầu tháng hiện tại, "To" = ngày cuối tháng hiện tại. Đổi "Report": xoá kết quả, đổi bộ lọc.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Report | chọn báo cáo | `Select` span 2; "Monthly Source Report" (mặc định), "Email List", "Duplicate Clients" (ẩn với ROLE-STAFF) | `select-clients-report` | Có | — |
| From | Client.IntakeDate đầu | `DatePicker` span 2, chỉ Monthly Source Report | `input-clients-report-from` | Có | thiếu: MSG_GLOBAL_E13 tại ô |
| To | Client.IntakeDate cuối | `DatePicker` span 2, chỉ Monthly Source Report | `input-clients-report-to` | Có | thiếu: MSG_GLOBAL_E13; From sau To: MSG_GLOBAL_E31 tại ô này |
| Clients | loại client | `Select` "All" (mặc định), "Active", "Not active"; chỉ Email List | `select-clients-report-clients` | Không | — |
| Disposition | bộ lọc | `Select` "Any" (mặc định), "With disposition", "Without disposition"; chỉ Email List | `select-clients-report-disposition` | Không | — |
| Court Date | bộ lọc | `Select` "Any" (mặc định), "With court date", "Without court date"; chỉ Email List | `select-clients-report-court-date` | Không | — |
| Court Date From | Case.1stApp đầu | `DatePicker`, chỉ Email List | `input-clients-report-court-from` | Không | một đầu có, một đầu trống: MSG_GLOBAL_E13 tại ô còn trống |
| Court Date To | Case.1stApp cuối | `DatePicker`, chỉ Email List | `input-clients-report-court-to` | Không | như trên; From sau To: MSG_GLOBAL_E31 tại ô này |
| Results (Monthly Source Report) | bảng | `DataTable`; cột "Intake Date" (`DateCell`), "Last Name", "City", "Client Source", "File #" (`Mono`), "Ticket Intake" (`DateCell`), "Court", "Ticket Source", "Home Phone", "Business Phone", "Cell" | `tbl-clients-report-monthly` | — | một dòng mỗi ticket chưa xoá; client không có ticket chưa xoá: một dòng, cột ticket trống |
| Results (Email List) | bảng | `DataTable` một cột "Email" | `tbl-clients-report-emails` | — | mỗi địa chỉ một lần (không phân biệt hoa thường), bỏ email trống, chỉ client chưa xoá có ticket chưa xoá |
| Results (Duplicate Clients) | bảng | `DataTable` cột "Group", "Last Name", "First Name", "Address", "Intake Date"; bấm hàng mở client | `tbl-clients-report-duplicates` | — | nhóm theo (FirstName, Lastname, Address) bỏ khoảng trắng hai đầu, không phân biệt hoa thường, hai giá trị trống coi là bằng nhau; chỉ client chưa xoá; nhóm có ≥ 2 client |
Hàng: `data-row="report-line" data-client-id={id}` (cộng `data-ticket-id`, `data-email` khi có).
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "View" (`clients-reports-btn-view`) | luôn | kiểm ô, rồi dựng "Results" | MSG_GLOBAL_E13, MSG_GLOBAL_E31 |
| "PDF" (`clients-reports-btn-pdf`) | Monthly Source Report đã View | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| "Copy list" (`clients-reports-btn-copy`) | Email List đã View | `navigator.clipboard.writeText(emails.join("\n"))` rồi `toast.success("List copied")` | |
| "Download CSV" (`clients-reports-btn-csv`) | Email List đã View | tải `emails.csv` (một cột) | |
| Bấm hàng Duplicate Clients | báo cáo Duplicate Clients | `/clients/<id>` | |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /clients/[id] — `page-clients-detail` (trang, chế độ xem) · nguồn SCR-CLI-08
**Thiết kế**
- **Mục đích:** nắm hồ sơ client và các case, ticket, tài liệu trước khi quyết định sửa hoặc mở case.
- **Phải thấy ngay:** 4 ô tóm tắt "Cases", "Tickets", "Intake Date", "Contact Method"; banner `msg("MSG_CLI_W01")` khi `Client.fkContactMethod` mang mã discrete (BR-CLI-12).
- **Trạng thái màn:** client Active: đủ nút. Client Deleted (chỉ ROLE-ADMIN vào được): badge "Deleted", ẩn "Edit", "Add New Case", "Trust Payment", "Check for conflicts now", "Financial Form", "Disclosure Affidavit", "Delete Client"; còn ⋯ ["Client History", "Print Sec. 59"]; chưa có Case hoặc ticket: tab trống `EmptyState title="No cases yet."` / `"No tickets yet."` (ở client Active có thêm nút `secondary` "Add New Case" cho tab Cases); chưa có tài liệu: `EmptyState title="No documents yet."`.
- **Nút:** chính ["Edit"] · phụ ["Add New Case", "Trust Payment"] · ⋯ ["Check for conflicts now", "Client History", "Financial Form", "Print Sec. 59", "Disclosure Affidavit", "Delete Client" (danger)] · mờ: không có.
- **Chế độ:** xem trước, sửa sau (`?edit=1`, dòng kế tiếp).
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Clients › tên], title = `clientFullName`, status `Badge` "Active" (tone open) / "Deleted" (tone closed), primary, secondary, more) · `div.flex.flex-col.gap-6`: `Banner` (khi discrete) · `SummaryStrip` 4 ô · `InfoPanel` 3 nhóm · `Tabs variant="card"` [Cases, Tickets, Documents].
**File:** `app/clients/[id]/page.tsx` (re-export `@/pages/clients-detail`, đọc `useParams`) · `src/pages/clients-detail/index.tsx` (chọn xem hoặc sửa theo `useEditParam`, đọc `?tab=` và `?ticket=`) · `src/pages/clients-detail/overview.tsx` · mount `ClientsConflictCheckDialog`, `ClientsFinancialReportDialog` (widgets) và `DeleteClientDialog`.
**Dữ liệu:** `getClient(id)`; Cases = `useCases().filter(fkClientID === id && !ynDeleted)`; Tickets = `useTickets().filter(fkClientID === id && !ynDeleted)`; Documents = `useClientDocuments().filter(fkClientID === id && !ynDeleted)` sắp `DateCreated` giảm dần. Tên Contact Method, Court Language, Court, Disposition, Offence Section, người upload lấy qua hook danh mục. `?tab=` ∈ cases (mặc định) / tickets / documents; có `?ticket=<id>` thì mở tab tickets, hàng đó `aria-current="true"` và nền `--color-subtle`, cuộn vào khung nhìn.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Cases | số Case chưa xoá | `SummaryStrip` ô `id:"cases"` | `pnl-clients-detail-summary-cases` | — | — |
| Tickets | số ticket chưa xoá | ô `id:"tickets"` | `pnl-clients-detail-summary-tickets` | — | — |
| Intake Date | Client.IntakeDate | ô `id:"intake-date"`, `formatDate` | `pnl-clients-detail-summary-intake-date` | — | — |
| Contact Method | Client.fkContactMethod | ô `id:"contact-method"`, nhãn mục | `pnl-clients-detail-summary-contact-method` | — | MSG_CLI_W01 |
| Name | FirstName, Lastname | `DataField` nhóm "Contact" | `pnl-clients-detail-info-contact` | — | — |
| Phone | Client.homephone | `DataField`, nhóm "Contact" (kèm `Ext` nếu có) | (trong nhóm) | — | — |
| Cell | Client.Cell | `DataField`, nhóm "Contact" | | — | — |
| Email | Client.Email | `DataField`, nhóm "Contact" | | — | — |
| Address | Address, City, Prov, Postal | `DataField` ghép một dòng, nhóm "Contact" | | — | — |
| Authorized Person | CVORNumber | nhóm `id:"authorized"` title "Authorized Person", `DataField` "Name"; chỉ hiện khi `CVORNumber` có giá trị (D-CLI-43) | `pnl-clients-detail-info-authorized` | — | — |
| Relationship | AuthorizedRelationship | `DataField`, nhóm authorized | | — | — |
| Authorized Phone | AuthorizedPhone | `DataField`, nhóm authorized | | — | — |
| Authorized Email | AuthorizedEmail | `DataField`, nhóm authorized | | — | — |
| Court Language | fkLanguageID | `DataField`, nhóm `id:"profile"` title "Profile" | `pnl-clients-detail-info-profile` | — | — |
| Notes | Client.Notes | `DataField`, nhóm profile | | — | — |
| Client Licence/Picture | ClientImageFile | `DataField` hiện tên tệp cộng nút `ghost` "View larger" mở `Dialog` state `slug="clients-image" data-testid="dlg-clients-image"` (khung giữ chỗ cỡ lớn); trống: "No picture" | `clients-detail-btn-view-picture` | — | — |
Tab Cases (`tbl-clients-detail-cases`, hàng `data-row="case" data-file-number={n}`): cột "File #" (`Mono`, `Link` tới `/cases/<id>`, `width 120`), "Status" (`Badge` Open tone open / Closed tone closed, `width 112`), "Court" (tên), "1st Appearance Date" (`DateCell`, `width 200`), "Total Fee" (`MoneyCell`, `width 140`, căn phải). Bấm hàng mở `/cases/<id>`.
Tab Tickets (`tbl-clients-detail-tickets`, hàng `data-row="ticket" data-pot={POT}`): cột "POT #" (`Mono` link), "File #" (`Mono`, số Case), "Part" (nhãn `TicketTicketPartLabels`), "Offence Section", "Offence Wording" (`wrap`), "Disposition". Bấm hàng mở `/cases/<caseId>?dialog=cases-ticket&ticket=<id>&client=<id>`.
Tab Documents (`tbl-clients-detail-documents`, hàng `data-row="client-document" data-document-id={id}`): cột "Name" (ReportName), "Date" (`DateCell`), "Time" (`formatTime`), "Uploaded By". Bấm hàng mở `/clients/<id>/history`.
Thẻ tab: `Tab count`; testid `clients-detail-tab-cases|tickets|documents`; `TabList aria-label="Client sections"`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Edit" (`clients-detail-btn-edit`, primary) | client Active | `startEdit()` → `?edit=1` | |
| "Add New Case" (`clients-detail-btn-add-case`) | client Active | `/cases?dialog=cases-create&client=<id>&returnTo=<trang hiện tại>` | |
| "Trust Payment" (`clients-detail-btn-trust-payment`) | client Active | `/trust-accounting?dialog=trust-accounting-receipt&client=<id>&returnTo=/clients/<id>` | cả hai vai (rbac "Nhận tiền vào trust") |
| ⋯ (`clients-detail-btn-more`) "Check for conflicts now" (`clients-detail-btn-conflicts`) | client Active | `runConflictCheck` rồi `?dialog=clients-conflict-check` | MSG_CLI_I01 (trong dialog khi không khớp) |
| ⋯ "Client History" (`clients-detail-btn-history`) | luôn | `/clients/<id>/history` | |
| ⋯ "Financial Form" (`clients-detail-btn-financial`) | client Active | `?dialog=clients-financial-report` | |
| ⋯ "Print Sec. 59" (`clients-detail-btn-sec59`) | luôn (kể cả client Deleted, D-CLI-33) | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| ⋯ "Disclosure Affidavit" (`clients-detail-btn-affidavit`) | client Active | `/disclosure?dialog=disclosure-affidavit&client=<id>` | |
| ⋯ "Delete Client" (`clients-detail-btn-delete`, danger) | client Active; mờ khi `deleteBlockers(client)` không rỗng: lý do = `msg("MSG_CLI_E04")` và/hoặc `msg("MSG_CLI_E03")` (BR-CLI-06) | `useDeleteClient().request(client)` | MSG_CLI_C02, MSG_GLOBAL_E13; xoá xong `/clients` + toast |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu để kiểm: cli-0001 (đủ), cli-0004 (DISCRETE: banner), cli-0044 (Deleted, ROLE-ADMIN).

## /clients/[id]?edit=1 — `page-clients-detail` (trang, chế độ sửa) · nguồn SCR-CLI-01
**Thiết kế**
- **Mục đích:** nhập hồ sơ client mới hoặc sửa thông tin client rồi lưu.
- **Phải thấy ngay:** "Last Name" (bắt buộc, VAL-CLI-01); lỗi định dạng dưới ô (MSG_GLOBAL_E31); `msg("MSG_CLI_W01")` khi chọn Contact Method mang mã discrete; MSG_GLOBAL_E05 khi người khác đã lưu (không mô phỏng: cần hai người dùng).
- **Trạng thái màn:** tạo mới (`/clients/new`): form trống, "Last Name" điền sẵn từ `?lastname=`, "City" điền sẵn `ProgramSettings.DefaultCity`, "Intake Date" = hôm nay; sửa: điền sẵn từ client; client Deleted không mở form (về chế độ xem, ẩn "Edit").
- **Nút:** chính ["Save"] (chân form) · phụ — · ⋯ — · nguy hiểm — · mờ — . Không có nút ở đầu trang (DESIGN §5: chế độ sửa không có nút chính ở `PageHeader`).
- **Chế độ:** xem trước, sửa sau; tạo mới dùng cùng form ở `/clients/new`.
- **Bố cục:** `FormPage` (slug `clients-detail`, `PageHeader` breadcrumbs [Clients › tên (hoặc "New Client")], title "Edit <tên>" hoặc "New Client", chân dính đáy Cancel và Save) · `RequiredNote` · 5 `FormSection` lưới 6 cột: "Identity", "Contact", "Authorized Person", "Classification", "Picture".
**File:** `src/features/clients-core/client-form.tsx` (`ClientForm`) · `src/pages/clients-detail/edit.tsx` (gọi `ClientForm` với client) · `app/clients/new/page.tsx` (re-export `@/pages/clients-new`) · `src/pages/clients-new/index.tsx` (đọc `?lastname=`, gọi `ClientForm` chế độ tạo; gốc vẫn `data-testid="page-clients-detail"`, `FormPage slug="clients-detail"`).
**Dữ liệu:** `getClient(id)` + `use-client-options`. Lưu: tạo `createClient` / sửa `updateClient(id, patch)`; mỗi trường đổi ghi `logAudit({entity:"Client", action:"Updated", field, oldValue, newValue})`; tạo ghi `action:"Created"`. Tạo xong: chạy tự kiểm xung đột (xem "Logic giả").
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Identity") | | | | | |
| Intake Date | IntakeDate | `DatePicker` span 2 | `input-client-intake-date` | Không | để trống khi lưu thì lấy ngày tạo; cho phép ngày tương lai |
| First Name | FirstName | `TextField maxLength={30}` span 2 | `input-client-first-name` | Không | VAL-CLI-02 |
| Last Name | Lastname | `TextField maxLength={75}` span 2 | `input-client-last-name` | Có | rỗng sau khi bỏ khoảng trắng: MSG_GLOBAL_E13 |
| Business | ynBusiness | `Checkbox` span 2 | `input-client-business` | Không | khi bật, "Last Name" là tên doanh nghiệp (BR-CLI-01); mô tả `description` dưới ô Last Name đổi theo |
| Birthday | Birthday | `DatePicker` span 2 | `input-client-birthday` | Không | sau hôm nay: MSG_GLOBAL_E31 |
| Driver's Licence | DriversLicence | `TextField maxLength={20}` span 2 | `input-client-drivers-licence` | Không | |
| Licence Type | fkLicenceTypeID | `Select` span 2 | `select-client-licence-type` | Không | |
| Gender | fkGenderID | `Select` span 2 | `select-client-gender` | Không | |
| Occupation | Occupation | `TextField maxLength={200}` span 2 | `input-client-occupation` | Không | |
| (nhóm "Contact") | | | | | |
| Address | Address | `TextField maxLength={75}` span 6 | `input-client-address` | Không | |
| City | City | `TextField maxLength={20}` span 2 | `input-client-city` | Không | tạo mới điền sẵn `DefaultCity` |
| Province | Prov | `TextField maxLength={6}` span 2 | `input-client-province` | Không | mã tỉnh Canada (AB, BC, MB, NB, NL, NS, NT, NU, ON, PE, QC, SK, YT) quyết định có kiểm Postal |
| Postal Code | Postal | `TextField maxLength={8}` span 2 | `input-client-postal` | Không | có Postal và Province là mã Canada mà sai dạng A1A 1A1 (dấu cách tuỳ chọn): MSG_GLOBAL_E31 |
| Home Phone | homephone | `TextField type="tel" maxLength={20}` span 2 | `input-client-home-phone` | Không | không kiểm định dạng |
| Business Phone | businessphone | `TextField type="tel"` span 2 | `input-client-business-phone` | Không | |
| Ext | Ext | `TextField maxLength={10}` span 2 | `input-client-ext` | Không | |
| Cell | Cell | `TextField type="tel"` span 2 | `input-client-cell` | Không | |
| Fax | Fax | `TextField type="tel"` span 2 | `input-client-fax` | Không | |
| Email | Email | `TextField type="email" maxLength={75}` span 2 | `input-client-email` | Không | sai cú pháp: MSG_GLOBAL_E31 |
| Contact Method | fkContactMethod | `Select` span 3; chọn mục `SystemCode === "discrete"` thì hiện `Banner tone="warning" data-testid="banner-clients-discrete"` với `msg("MSG_CLI_W01")` ngay dưới nhóm | `select-client-contact-method` | Không | BR-CLI-12, nhận theo mã không theo nhãn |
| Alternate Billing | AltBilling | `TextField multiline` span 3 | `input-client-alt-billing` | Không | chỉ lưu và hiển thị (không in) |
| Notes | Notes | `TextField multiline` span 6 | `input-client-notes` | Không | |
| (nhóm "Authorized Person") | | | | | |
| Authorized Person | CVORNumber | `TextField maxLength={50}` span 3 (tên người được uỷ quyền) | `input-client-authorized-person` | Không | |
| Relationship | AuthorizedRelationship | `TextField maxLength={50}` span 3 | `input-client-authorized-relationship` | Không | |
| Authorized Phone | AuthorizedPhone | `TextField type="tel"` span 3 | `input-client-authorized-phone` | Không | không kiểm định dạng |
| Authorized Email | AuthorizedEmail | `TextField type="email"` span 3 | `input-client-authorized-email` | Không | MSG_GLOBAL_E31 |
| (nhóm "Classification") | | | | | |
| Source | fkSourceID | `Select` span 2 | `select-client-source` | Không | |
| Court Language | fkLanguageID | `Select` span 2 (nguồn Interpreteur) | `select-client-court-language` | Không | để trống khi tạo, không mặc định |
| Referring Company | fkCompanyID | `Select` span 2 (nguồn AgentCompany) [ĐỀ XUẤT: nhãn do plan đặt, spec không có] | `select-client-referring-company` | Không | |
| Billing Company | kBillingCompanyID | `Select` span 3 (nguồn BillingCompany) [ĐỀ XUẤT: nhãn do plan đặt] | `select-client-billing-company` | Không | |
| (nhóm "Picture") | | | | | |
| Client Licence/Picture | ClientImageFile | `FileField acceptedFileTypes={["image/png","image/jpeg"]}` span 6; chọn tệp thì ghi tên tệp vào `ClientImageFile` và `logAudit` tên cũ, mới; nút `ghost` "Remove Picture" (chỉ khi đã có ảnh) mở hộp lý do `clients-image-remove` | `input-client-picture` ; `clients-detail-btn-remove-picture` | Không | tệp sai loại: `msg("MSG_GLOBAL_E11")` tại ô; gỡ không lý do: MSG_GLOBAL_E13 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`clients-detail-btn-save`, primary) | luôn | kiểm VAL-CLI-01, 02, 05 → lưu | lỗi: MSG_GLOBAL_E13 / MSG_GLOBAL_E31; thành công: `toast.success("Client saved")`; sửa → `/clients/<id>`; tạo → `/clients/<newId>` (kèm `?dialog=clients-conflict-check` khi có dòng khớp) |
| "Cancel" (`clients-detail-btn-cancel`) | luôn | bỏ thay đổi | sửa → `stopEdit()` về `/clients/<id>`; tạo → `/clients` |
| "Remove Picture" | đã có ảnh | hộp lý do | `toast.success("Picture removed")`, xoá `ClientImageFile` |
**Rỗng / lỗi / chỉ xem:** lỗi tại ô và tóm tắt có link vào ô (`clients-detail-errors-<field>`).

## /clients/[id]?dialog=clients-conflict-check — `page-clients-conflict-check` (dialog trên /clients/[id]) · nguồn SCR-CLI-02
**Thiết kế**
- **Mục đích:** xem kết quả kiểm xung đột và các lần kiểm trước (REQ-CLI-04).
- **Phải thấy ngay:** từng dòng khớp (tên và địa chỉ witness, client của ticket, POT, nhãn "Deleted", nhãn "DISCRETE"); `msg("MSG_CLI_I01")` khi lần kiểm vừa chạy không khớp.
- **Trạng thái màn:** chưa có lần kiểm nào (mở trực tiếp bằng URL): `EmptyState title="No conflict checks yet."`; client Deleted: dialog vẫn mở được, không có nút chạy lại (chỉ xem, in).
- **Nút:** chính ["Print Conflict Check Report"] · phụ ["Close"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** —.
- **Bố cục:** `Dialog size="lg" slug="clients-conflict-check" data-testid="dlg-clients-conflict-check" title="Conflict Check"` (`Dialog` trần phải ghi cả `data-testid`) · `DialogBody`: khối "Matches" (danh sách dòng của lần kiểm mới nhất, mỗi dòng một hàng `text-body` hairline; không khớp thì dòng `msg("MSG_CLI_I01")`) · khối "Previous checks" `DataTable` (cột "Date of Check", "Result"; bấm hàng thì khối "Matches" đổi sang lần kiểm đó) · `DialogFooter`.
**File:** `src/widgets/clients-conflict-check/index.tsx` (`ClientsConflictCheckDialog({ client })`), gắn vào `pages/clients-detail`.
**Dữ liệu:** `useConflictChecks()` lọc `fkClientID` sắp `DateOfCheck` giảm dần; lần mặc định là mới nhất. `ResultsOfCheck` tách theo `"\n"`; hiển thị đúng bản chụp, không tính lại (D-CLI-31).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Matches | Dòng khớp | danh sách chỉ đọc (`<ul>`), mỗi dòng `data-row="conflict-line"` | `pnl-clients-conflict-matches` | — | MSG_CLI_I01 |
| Previous checks | Lần kiểm trước | `DataTable`, `aria-label="Previous checks"`, cột "Date of Check" (`formatDateTime`, `width 200`), "Result" (dòng đầu của `ResultsOfCheck`, `title` đủ) | `tbl-clients-conflict-checks` | — | không có hàng sửa hay xoá (BR-CLI-04) |
Hàng: `data-row="conflict-check" data-check-id={id}`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Print Conflict Check Report" (`clients-conflict-check-btn-print`, primary) | có ít nhất một lần kiểm | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| "Close" (`clients-conflict-check-btn-close`, secondary) | luôn | `dialog.close()` | |
**Rỗng / lỗi / chỉ xem:** như trên. Mẫu: cli-0002 (hai dòng khớp, một dòng "(Deleted)"), cli-0004 (DISCRETE).

## /clients/[id]?dialog=clients-financial-report — `page-clients-financial-report` (dialog trên /clients/[id]) · nguồn SCR-CLI-06
**Thiết kế**
- **Mục đích:** nhập, lưu và in form thông tin tài chính của client (REQ-CLI-09).
- **Phải thấy ngay:** "Combined Income" và "Total Monthly" tự cập nhật khi gõ; "Date Completed" (ngày lưu gần nhất, trống khi chưa lưu).
- **Trạng thái màn:** chưa có bản lưu (VAL-CLI-04): form trống, "Print" mờ với lý do "Save the form first."; đã có bản: điền sẵn, "Print" bật; không có ở client Deleted (nút mở ẩn).
- **Nút:** chính ["Save"] · phụ ["Print"] (qua `extraActions`) · ⋯ — · nguy hiểm — · mờ ["Print"] khi chưa có bản lưu — lý do "Save the form first." (VAL-CLI-04). Không có nút "Reload" ở prototype (chỉ khi MSG_GLOBAL_E05, không mô phỏng). Footer có thêm "Cancel".
- **Chế độ:** —.
- **Bố cục:** `FormDialog slug="clients-financial-report" title="Client Financial Information" size="lg" submitLabel="Save"` · 4 `FormSection` lưới 6 cột theo thứ tự: "Personal Information", "Income", "Monthly Expenses", "Vehicle and Insurance".
**File:** `src/widgets/clients-financial-report/index.tsx` (`ClientsFinancialReportDialog({ client })`).
**Dữ liệu:** `useFinancialReports().find(fkClientID === id)`. Lưu: có bản thì `updateFinancialReport`, chưa có thì `createFinancialReport`; `DateCompleted` = hôm nay; `CombinedIncome` = `SpousesIncome + NetMonthlyIncome`; `TotalMonthly` = `RentMortgage + SupportPayments + CarPayment + CreditCards + Loans + Other`. Mọi tiền và số nguyên không âm: `NumberField minValue={0}` chặn ngay ở ô.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Date Completed | DateCompleted | `ReadOnlyField` span 2 | `input-financial-date-completed` | — | hệ thống ghi |
| Age | Age | `NumberField minValue={0}` span 2 | `input-financial-age` | Không | nhập tay |
| Marital Status | MaritalStatus | `TextField maxLength={50}` span 2 | `input-financial-marital-status` | Không | |
| Number of Dependants/Children | NumDependantsChildren | `NumberField minValue={0}` span 3 | `input-financial-dependants` | Không | |
| Ages | Ages | `TextField maxLength={50}` span 3 | `input-financial-ages` | Không | |
| Employment Type | EmploymentType | `TextField maxLength={12}` span 3 | `input-financial-employment-type` | Không | tự do |
| Occupation and Position | OccupationAndPosition | `TextField maxLength={100}` span 3 | `input-financial-occupation` | Không | |
| Net Monthly Income | NetMonthlyIncome | `NumberField formatOptions={CAD} minValue={0}` span 2 | `input-financial-net-monthly-income` | Không | mặc định 0 |
| Source of Income | Source | `TextField maxLength={100}` span 4 | `input-financial-source` | Không | tự do |
| Spouse's Income | SpousesIncome | `NumberField CAD` span 2 | `input-financial-spouses-income` | Không | mặc định 0 |
| Spouse's Occupation | SpousesOccupation | `TextField maxLength={100}` span 2 | `input-financial-spouses-occupation` | Không | |
| Combined Income | CombinedIncome | `ReadOnlyField` span 2 (`formatMoney`) | `input-financial-combined-income` | — | tính |
| Rent/Mortgage | RentMortgage | `NumberField CAD` span 2 | `input-financial-rent-mortgage` | Không | |
| Support Payments | SupportPayments | `NumberField CAD` span 2 | `input-financial-support-payments` | Không | |
| Car Payment | CarPayment | `NumberField CAD` span 2 | `input-financial-car-payment` | Không | |
| Credit Cards | CreditCards | `NumberField CAD` span 2 | `input-financial-credit-cards` | Không | |
| Loans | Loans | `NumberField CAD` span 2 | `input-financial-loans` | Không | |
| Other | Other | `NumberField CAD` span 2 | `input-financial-other` | Không | |
| Total Monthly | TotalMonthly | `ReadOnlyField` span 6 (`formatMoney`) | `input-financial-total-monthly` | — | tính |
| Vehicle sold | StatusSold | `Checkbox` span 2 | `input-financial-vehicle-sold` | Không | |
| Vehicle insured | StatusInsured | `Checkbox` span 2 | `input-financial-vehicle-insured` | Không | |
| Vehicle parked | StatusParked | `Checkbox` span 2 | `input-financial-vehicle-parked` | Không | |
| Vehicle Value | VehicleValue | `NumberField CAD` span 3 | `input-financial-vehicle-value` | Không | |
| Client aware insurance was cancelled | ClientAwareInsuranceCancelled | `Checkbox` span 3 | `input-financial-insurance-cancelled` | Không | |
| Insurance History | InsuranceHistory | `TextField multiline` span 6 | `input-financial-insurance-history` | Không | |
| Reason Vehicle Driven | ReasonVehicleDriven | `TextField multiline` span 6 | `input-financial-reason-driven` | Không | |
| Other Information | OtherInformation | `TextField multiline` span 6 | `input-financial-other-information` | Không | |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`clients-financial-report-btn-save`, primary) | luôn | lưu như "Dữ liệu" | `toast.success("Financial information saved")`, đóng dialog |
| "Print" (`clients-financial-report-btn-print`, secondary, `extraActions`) | mờ khi chưa có bản lưu: "Save the form first." | `toast.success("PDF ready")` | MSG_GLOBAL_E14 (không mô phỏng) |
| "Cancel" (`clients-financial-report-btn-cancel`) | luôn | đóng, bỏ thay đổi | |
**Rỗng / lỗi / chỉ xem:** không có ô bắt buộc nên không có tóm tắt lỗi. Mẫu: cli-0001 (có bản), cli-0003 (chưa có).

## /clients/[id]/history — `page-clients-history` (trang) · nguồn SCR-CLI-04
**Thiết kế**
- **Mục đích:** xem và đính kèm tài liệu của client, xem thay đổi của client và các lần mở, đóng Case (REQ-CLI-07, REQ-CLI-11).
- **Phải thấy ngay:** tài liệu chưa xoá (Name, Date, Time, Uploaded By); thay đổi của client mới nhất trước; mỗi Case của client với ngày mở và các lần đóng, mở lại.
- **Trạng thái màn:** tab trống `EmptyState` "No documents yet." / "No changes recorded." / "No cases yet."; client Deleted (ROLE-ADMIN): ẩn "Attach Document from File", "Delete Document", "Restore Document", còn "View / Download" (D-CLI-39); ROLE-STAFF không thấy ô "Show Deleted" và "Restore Document".
- **Nút:** chính ["Attach Document from File"] · phụ — · ⋯ — · nguy hiểm ["Delete Document"] (⋯ của hàng) · mờ — .
- **Chế độ:** —.
- **Bố cục:** `PageBody` · `PageHeader`(breadcrumbs [Clients › tên › History], title "Client History", primary) · `Tabs` kiểu mặc định (không thẻ) với `TabList aria-label="History sections"`: "Documents" (count), "Changes" (count), "Cases" (count).
**File:** `app/clients/[id]/history/page.tsx` · `src/pages/clients-history/index.tsx` · hộp đính kèm là state trong cùng trang (`src/pages/clients-history/attach-dialog.tsx`).
**Dữ liệu:** `useClientDocuments()` lọc client; ROLE-ADMIN bật "Show Deleted" thì gồm `ynDeleted`; `useAuditEntries()` lọc `EntityName==="Client" && RecordID===id` giảm dần; sự kiện Case: với mỗi Case (cả đã xoá) của client: dòng "Opened" tại `DateOpened`, cộng dòng audit `EntityName==="Case" && FieldName==="Status"` của Case đó ("Closed" / "Reopened" theo `NewValue`). Tên người upload, người sửa qua `useUsers`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Show Deleted | bộ lọc | `Checkbox` đặt cạnh ô tìm của bảng Documents, chỉ ROLE-ADMIN | `input-clients-history-show-deleted` | Không | CBR-21 |
| Documents | ClientDocuments | `DataTable` cột "Name" (ReportName, `width` tự chia), "Date" (`DateCell`, 140), "Time" (140), "Uploaded By" (200), "Status" (112, `Badge` "Deleted" khi xoá) | `tbl-clients-history-documents` | — | hàng `data-row="client-document" data-document-id` |
| Changes | audit | `HistoryTable` của `@/shared/ui` (không viết bảng riêng): `rows = historyRows(useAuditEntries(), { entity: "Client", recordIds: [id], userName })`; cột cố định "Date", "User", "Action", "Field", "Old Value", "New Value", "Reason" (cột trống ở mọi dòng thì ẩn); rỗng "No changes recorded." | `tbl-clients-history-changes` (`th-clients-history-changes-date` …) | — | hàng `data-row="audit" data-audit-id` do `HistoryTable` sinh |
| Cases | sự kiện Case | `DataTable` cột "File #" (`Mono` link tới `/cases/<id>`, 140), "Event" (160), "Date" (`DateCell`, 160) | `tbl-clients-history-cases` | — | hàng `data-row="case-event" data-file-number` |
Hộp đính kèm (state, `FormDialog slug="clients-attach" size="md" title="Attach Document from File" submitLabel="Attach"`):
| Nhãn UI | Trường | Component | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| File | FileName | `FileField` | `input-clients-attach-file` | Có | sai loại hoặc quá cỡ: `msg("MSG_GLOBAL_E11")` (chỉ khi chọn tệp không thuộc PDF, PNG, JPEG, hoặc trên 10 MB, đặt `acceptedFileTypes`) |
| Document Type | fkDocumentTypeID | `Select` (DocumentType chọn được) span 3 | `select-clients-attach-type` | Có | MSG_GLOBAL_E13 |
| Document Name | ReportName | `TextField maxLength={50}` span 3, bắt buộc khi loại có `SystemCode === "other"`, ẩn khi loại khác | `input-clients-attach-name` | Có khi OTHER | MSG_GLOBAL_E13 |
| Date Created | DateCreated | `DatePicker` span 3, mặc định hôm nay | `input-clients-attach-date` | Có | |
| Time Created | TimeCreated | `TimeField` span 3, mặc định giờ hiện tại | `input-clients-attach-time` | Có | |
Lưu: `createClientDocuments({... ReportName = tên loại hoặc Document Name, FileNameFull = tên tệp cắt còn 75 ký tự giữ phần mở rộng, fkUploadedByUserID = người đăng nhập, DateTimeUploaded = now})`, `toast.success("Document attached")`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Attach Document from File" (`clients-history-btn-attach`, primary) | client Active | mở hộp đính kèm | MSG_GLOBAL_E11, MSG_GLOBAL_E13, MSG_GLOBAL_E14 (không mô phỏng) |
| Hàng Documents ⋯ (`clients-history-documents-btn-more`) "View / Download" (`clients-history-documents-btn-view`) | tài liệu chưa xoá; có cả với client Deleted | `toast.info("Opening file")` | |
| Hàng ⋯ "Delete Document" (`clients-history-documents-btn-delete`, danger) | tài liệu chưa xoá; client Active | hộp lý do `clients-document-delete` → `updateClientDocuments(id,{ynDeleted:true})` + `logAudit` có lý do | MSG_GLOBAL_E13 (thiếu lý do), `toast.success("Document deleted")`; tài liệu không sửa được sau khi lưu (BR-CLI-08) |
| Hàng ⋯ "Restore Document" (`clients-history-documents-btn-restore`) | chỉ ROLE-ADMIN, tài liệu đã xoá, client Active | `ynDeleted:false` + `logAudit` | `toast.success("Document restored")` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Mẫu: cli-0001 (4 tài liệu), cli-0016 (có tài liệu đã xoá, cần ROLE-ADMIN và "Show Deleted").

## /clients/deleted — `page-clients-deleted` (trang) · nguồn SCR-CLI-03
**Thiết kế**
- **Mục đích:** xem client và ticket đã xoá và khôi phục khi xoá nhầm (REQ-CLI-06, REQ-CASE-08).
- **Phải thấy ngay:** Last Name, First Name, POT, Offence Wording; ticket đã xoá của **mọi** client, kể cả client đang hoạt động (D-CLI-35).
- **Trạng thái màn:** không có bản ghi: `EmptyState title="Nothing has been deleted."`; ROLE-STAFF: `NoAccess` (`backHref="/clients"`, "Back to Clients") dưới `PageHeader` chỉ có tiêu đề; khôi phục ticket bị chặn: mục "Restore Ticket" mờ với lý do `msg("MSG_GLOBAL_E04")` (trùng POT với ticket đang hoạt động) hoặc `msg("MSG_CASE_E09")` (client của ticket đang xoá, khôi phục client trước).
- **Nút:** chính — · phụ — · ⋯ của hàng ["View Client (Read-only)", "Restore Client" hoặc "Restore Ticket"] · nguy hiểm — · mờ — . Trang không có nút ở đầu trang.
- **Chế độ:** —.
- **Bố cục:** `PageBody fill` · `PageHeader`(breadcrumbs [Clients › Deleted], title "Deleted Clients and Tickets") · `DataTable fillHeight`, `toolbarStart` = `StatusTabs aria-label="Records"` ["Clients" (count), "Tickets" (count)], ô tìm `searchLabel="Search"`. [ĐỀ XUẤT: hai tab thay vì một danh sách lẫn, để cột đúng với từng loại]
**File:** `app/clients/deleted/page.tsx` · `src/pages/clients-deleted/index.tsx`.
**Dữ liệu:** Clients = `useClients().filter(ynDeleted)`; Tickets = `useTickets().filter(ynDeleted)` nối client qua `fkClientID`, nối Offence Wording qua `useOffenseWordings`. Sắp Lastname, FirstName. Khôi phục client: xem "Logic giả". Khôi phục ticket: `isDisabled` khi (1) client của ticket đang xoá (lý do `msg("MSG_CASE_E09")`) hoặc (2) có ticket khác chưa xoá cùng `POT` (lý do `msg("MSG_GLOBAL_E04")`); hàm xử lý vẫn kiểm lại và `return`; còn lại `updateTicket(id,{ynDeleted:false})` + `logAudit({ entity:"Ticket", recordId, action:"Restored", userId })`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| Search | ô tìm | `DataTable search`, tìm theo tên hoặc POT | `input-clients-deleted-search` | Không | |
| Records | lọc | `StatusTabs` | `clients-deleted-tabs` (tab `-clients`, `-tickets`) | Không | |
| Last Name | Client.Lastname | cột `width 220` | `th-clients-deleted-last-name` | — | |
| First Name | Client.FirstName | cột `width 180` | `th-clients-deleted-first-name` | — | |
| POT | Ticket.POT | cột `Mono` `width 160`, chỉ tab Tickets | `th-clients-deleted-pot` | — | |
| Offence Wording | wording | cột `wrap`, chỉ tab Tickets | `th-clients-deleted-offence-wording` | — | |
Bảng `tbl-clients-deleted`; hàng `data-row="deleted-client" data-client-id` hoặc `data-row="deleted-ticket" data-ticket-id`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| Hàng ⋯ (`clients-deleted-btn-more`) "View Client (Read-only)" (`clients-deleted-btn-view`) | luôn | `/clients/<id>` | |
| Hàng ⋯ "Restore Client" (`clients-deleted-btn-restore-client`) | tab Clients | khôi phục (xem "Logic giả") | `toast.success("Client restored")` |
| Hàng ⋯ "Restore Ticket" (`clients-deleted-btn-restore-ticket`) | tab Tickets; mờ khi client của ticket đang xoá (lý do `msg("MSG_CASE_E09")`) hoặc có ticket chưa xoá khác cùng POT (lý do `msg("MSG_GLOBAL_E04")`) (BR-CLI-07) | `updateTicket(id,{ynDeleted:false})` + `logAudit` | `toast.success("Ticket restored")` |
**Rỗng / lỗi / chỉ xem:** như trên. Mẫu: cli-0044, cli-0045 (client xoá), tkt-0077/0078 (client đã xoá, MSG_CASE_E09), tkt-0024 (khôi phục được).

## Trang đầu
Không có.

## Tìm toàn cục
Nhóm "Clients" của `SEARCH_GROUPS` (đăng ký một dòng trong `src/app/search.ts`):
- id `clients`, nhãn "Clients", khớp theo họ hoặc tên, khớp phần đầu (REQ-CLI-03; overview §Ô tìm toàn cục), bỏ client đã xoá (CBR-21).
- Widget `src/widgets/clients-search/index.tsx` xuất `ClientsSearchGroup({ query, onNavigate })`: lọc `useClients()` theo `Lastname` hoặc `FirstName` bắt đầu bằng `query` (chuẩn hoá chữ thường), thêm dạng "first last" và "last first"; sắp Lastname, FirstName; tối đa 8 dòng; trả `<SearchResultList data-testid="search-clients" onNavigate items>`.
- Dòng kết quả: `id` = id client; `title` = `clientName(c)`; `meta` = `homephone` (hoặc `Cell`, bỏ trống nếu không có); `href` = `/clients/<id>`. Mỗi kết quả `search-clients-<id>`.

## Đợt 1
Dựng trước: `/clients`, `/clients/[id]` (tham số mẫu cli-0001), `/clients/[id]?edit=1`. Chờ người dùng duyệt ảnh trước khi dựng các trang còn lại. `/clients/new` (cùng `ClientForm`) dựng cùng đợt nhưng `check` không có dòng cho nó: thử tay `/clients/new?lastname=Rao` (form trống, "Last Name" điền sẵn, "City" điền sẵn), Save, rồi thấy `/clients/<newId>` (và dialog kiểm xung đột khi trùng witness).

## Đề xuất cho spec
- `[ĐỀ XUẤT]` Nhãn của các ô SCR-CLI-01 chỉ ghi "Các trường của Client": plan chọn nhãn tiếng Anh theo tên trường (First Name, Last Name, Province, Postal Code, Home Phone, Alternate Billing…); riêng fkCompanyID ("Referring Company") và kBillingCompanyID ("Billing Company") spec không có nhãn. Nên ghi nhãn vào SCR-CLI-01.
- `[ĐỀ XUẤT]` SCR-CLI-07 "hỏi tạo client mới" khi tìm theo Name không có kết quả: plan hiện trong trạng thái rỗng kèm nút "New Client", không bật hộp xác nhận.
- `[ĐỀ XUẤT]` SCR-CLI-03 gộp client và ticket đã xoá trong một danh sách: plan tách hai tab "Clients" và "Tickets" vì cột khác nhau.
- `[ĐỀ XUẤT]` Mở client Deleted bằng URL với ROLE-STAFF: spec chỉ nói client Deleted "chỉ ROLE-ADMIN"; plan hiện `NoAccess` ("You do not have access to this page." do nền, `[ĐỀ XUẤT — spec không có MSG]`). Cần spec ghi câu chữ nếu muốn.
