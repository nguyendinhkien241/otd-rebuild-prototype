# Module firm-setup — plan chi tiết (v4)

Nguồn: `specs/modules/01_firm-setup` (SCR-FIRM-01/02 và các thực thể trong `data.md`; REQ-FIRM-01…10, 15, 16; BR-FIRM-*, VAL-FIRM-*, MSG_FIRM_*), `specs/registry/rbac.md` § firm-setup, `PROTOTYPE-PLAN.md` mục `## Module firm-setup` (22 dòng = 22 khối dưới đây; v5 thêm khối Overview ở `/firm-setup` và dời Users sang `/firm-setup/users`). Module không có SCR cho phần lớn trang: mọi màn danh mục và cấu hình suy từ thực thể (`entity:<X>`), nên **toàn bộ thiết kế từng khối đó là `[ĐỀ XUẤT]`** (dựa trên trường của `data.md`); chỉ `/login` và `/account/password` có SCR. Chữ giao diện tiếng Anh; chữ nghiệp vụ lấy bằng `msg("MSG_…")`.

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm, cột = **đúng** nhãn trong bảng của từng khối (SCR-FIRM-01/02: đúng nhãn đầu tiên trong ngoặc kép; các màn còn lại: nhãn `[ĐỀ XUẤT]` ghi ở bảng). `check` tìm bằng `get_by_label(nhãn, exact=True)`.
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; gốc dialog `dlg-<slug>` + thân `page-<slug>` (FormDialog tự đặt cả hai). Ô nhập: `input-<tiền tố>-<trường>` cho TextField, NumberField, DatePicker, ComboBox, Checkbox, FileField, RadioGroup; `select-<tiền tố>-<trường>` cho Select, MultiSelect. Tiền tố của từng dialog ghi ở đầu bảng trường.
- Mỗi trang/dialog tối đa 1 nút `primary`; nút phá dữ liệu `danger`; nút mờ luôn có `disabledReason`; nút không có quyền thì **ẩn**.
- Không dùng gạch ngang dài (—, –) trong chữ hiển thị; ô trống để trống hoặc ghi "None" nếu cần.
- Thông báo lỗi theo trường (đặt ở `error` của trường **và** gom vào `ErrorSummary` của dialog/trang khi Save):
  - thiếu trường bắt buộc: danh sách nhãn trường thiếu dưới tiêu đề `msg("MSG_GLOBAL_E13")` (do `ErrorSummary` tự dựng); tại ô: `` `${msg("MSG_GLOBAL_E13")} ${nhãn}` ``;
  - sai định dạng: `` `${nhãn} ${msg("MSG_GLOBAL_E31")}` ``;
  - ngoài miền (MSG_FIRM_E14; `messages.ts` dùng `<Field>`/`<range>` chứ không có `{biến}` nên chỉ một helper `rangeError(nhãn, i)` trong `model/lifecycle.ts` được thay chữ, mọi nơi khác gọi helper): `msg("MSG_FIRM_E14").replace("<Field>", nhãn).replace("<range>", MESSAGE_VARIANTS.MSG_FIRM_E14[i])` với `i` = chỉ số miền: 1 "0 to 100", 2 "0 to 99", 3 "5 to 480", 4 "0 to 30", 5 "0 or more", 6 "1 or more", 7 "12 or more characters".
- Chữ trạng thái dùng thống nhất: `Badge tone="open"` "Active" / `tone="closed"` "Inactive" / `tone="closed"` "Deleted"; Officer: "Active" / "Retired". Ngày: `DateCell`; tiền: `MoneyCell`.
- Thành công: `toast.success("<câu ngắn>")` (ghi ở từng khối). Ghi dữ liệu qua `create*/update*` của store; xoá mềm = `update` `ynDeleted: true` (không gọi `remove*`). Mất khi tải lại trang là đúng ý demo.
- Không có thao tác khôi phục mục đã xoá mềm (REQ-FIRM-08): muốn dùng lại thì thêm mục mới.

### Phân tầng (FSD)
- `src/features/firm-setup-core/` — **một** feature dùng chung (page import; feature không import feature):
  - `model/auth-mock.ts` (hằng và hàm giả cho đăng nhập, xem khối `/login`), `model/lifecycle.ts` (`isUsed`, `lifecycleBlock`, `findDuplicate`, `rangeError`), `model/catalogs.ts` (cấu hình 26 danh mục ở khối `/firm-setup/catalogs`);
  - `ui/setup-nav.tsx` (`SETUP_SECTIONS`, `SetupNav` dựng `SectionNav` của `@/shared/ui`, `SetupLayout` cho `app/firm-setup/layout.tsx`), `ui/admin-gate.tsx` (`AdminOnly`), `ui/history-url-dialog.tsx` (`HistoryUrlDialog`: chỉ đọc `entity`, `record` từ URL rồi dựng `HistoryDialog` của `@/shared/ui`), `ui/active-badge.tsx` (`ActiveBadge({ active, retired? })`), `ui/duplicate-confirm.tsx` (`ConfirmDialog` MSG_FIRM_W01).
- Pages (mỗi trang một thư mục; dialog mở bằng `?dialog=` nằm trong `ui/` của trang cha, không phải slice riêng):
  - `src/pages/firm-setup-login/`, `firm-setup-password/`, `firm-setup-overview/`, `firm-setup-users/` (+ `ui/user-dialog.tsx`), `firm-setup-settings/`, `firm-setup-offices/` (+ `ui/office-dialog.tsx`), `firm-setup-tax-rates/` (+ `ui/tax-rate-dialog.tsx`), `firm-setup-bank-accounts/` (+ `ui/bank-account-dialog.tsx`), `firm-setup-payment-types/` (+ `ui/payment-type-dialog.tsx`), `firm-setup-number-sequences/` (+ `ui/number-sequence-dialog.tsx`), `firm-setup-surcharge/` (+ `ui/surcharge-tier-dialog.tsx`), `firm-setup-catalogs/` (+ `ui/catalog-item-dialog.tsx`, `ui/court-note-dialog.tsx`).
  - `HistoryUrlDialog` (dòng `/firm-setup/users?dialog=firm-setup-history`) nằm ở feature và được **mọi trang quản trị** mount (không chỉ `/firm-setup/users`).
  - Không có `ReasonDialog`, `HistoryDialog`, `logAudit` riêng: dùng bản của Đợt 0 (`plan/_shared.md`): `ReasonDialog`, `HistoryDialog`, `NoAccess` của `@/shared/ui`; `logAudit`, `historyRows` của `@/entities/audit-entry`.
  - `useDialogParam(slug, { clear })` của từng dialog: `firm-setup-user` `["id"]`; `firm-setup-history` `["entity", "record"]`; `firm-setup-office`, `-tax-rate`, `-bank-account`, `-number-sequence`, `-surcharge-tier` `["id"]`; `firm-setup-payment-type` `["id", "type"]`; `firm-setup-catalog-item` `["id", "tab"]` (giữ `catalog`); `firm-setup-court-note` `["court", "note"]`. Mở kèm tham số bằng `openWith`.
- `app/login/page.tsx`, `app/account/password/page.tsx`, `app/firm-setup/page.tsx`, `app/firm-setup/{settings,offices,tax-rates,bank-accounts,payment-types,number-sequences,surcharge,catalogs}/page.tsx` chỉ re-export `export { default } from "@/pages/<slug>"`.

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useUsers` | danh sách người dùng, đăng nhập, người viết ghi chú | `createUser`, `updateUser` |
| `useProgramSettings` | `/firm-setup/settings`, bốn tài khoản mặc định, thuế mặc định, `fkCompanyInstallID` | `updateProgramSettings` (một bản ghi `pgs-0001`) |
| `useOffices`, `useTaxRates`, `useBankAccounts`, `useBankTypes`, `usePaymentTypes`, `useNumberSequences`, `useSurchargeCalcs` | các trang cấu hình | `create/update<…>` tương ứng |
| 25 hook danh mục nghiệp vụ: `useCourts`, `useIcons`, `useOfficers`, `useProsecutors`, `useAgents`, `useAgentCompanies`, `useAgentCourts`, `useAgentStatuses`, `useBillingCompanies`, `useOffenseSections`, `useOffenseWordings`, `useOffenseSectionActs`, `useDispositions`, `useTicketTypes`, `useInterpreteurs`, `useSources`, `useGenders`, `useLicenceTypes`, `useContactMethods`, `useDocumentTypes`, `useProbations`, `useClientInstructions`, `useMotionReasons`, `useReopenReasons`, `useAppealGrounds`, `useAppealOthers`, `useAppealReliefs` | `/firm-setup/catalogs` | `create/update` (`createCourt`, `createAgentCompany`, `createOffenseSectionAct`, `createInterpreteur`, `createAppealOther`, …) |
| `useCourtNotes` | tab "Notes" của Court, dialog ghi chú | `createCourtNote`, `updateCourtNote` |
| `useAuditEntries` | `HistoryDialog` (`historyRows`) | `logAudit` (`@/entities/audit-entry`) |
| `useCaseTasks` | đếm task đang mở của user (MSG_FIRM_W02) | chỉ đọc |
| `isUsed` quét: `useClients`, `useCases`, `useTickets`, `useTicketBillables`, `useCosts`, `usePayments`, `useClientTrustTransactions`, `useDeposits`, `useDepositTrusts`, `useBankAccountReconcileds`, `useSnapShots`, `useCaseTasks`, `useSubPayments`, `useDisclosures`… | BR-FIRM-12 (xem "Logic giả") | chỉ đọc |
| `useSession`, `signIn`, `signOut` (`@/shared/lib/session`) | vai, đăng nhập/đăng xuất | — |

### Nav
Mục `Firm Setup` (`id: "firm-setup"`, `/firm-setup`, nhóm Admin, **cả hai vai** theo controller ruling R18) đã có trong `src/app/nav.ts`, không sửa. `/login` là route trần (`BARE_ROUTES`); `/account/password` mở từ menu người dùng của shell (mục "Change password" đã có), không có mục menu.
Điều hướng trong module (v5): mục menu chỉ có một cửa vào, nên mọi trang của module (trừ `/login`, `/account/password`) nằm trong layout chung `app/firm-setup/layout.tsx` (`SetupLayout`): **menu con dọc bên trái** trong vùng nội dung (`SetupNav` = `SectionNav` 224px, nền `rail`, kẻ `line` bên phải, tiêu đề nhóm "Firm Setup"), trang ở cột phải tự cuộn. `<nav aria-label="Firm setup sections">` (testid `firm-setup-nav`), mỗi mục là `NavLink` có icon (`firm-setup-nav-<id>`), mục đang xem `aria-current="page"` theo kiểu mục sidebar đang mở (nền `primary-bg`, chữ và icon `primary-fg`, vạch `brand` 2px). Thứ tự: "Overview" `/firm-setup` (chỉ ROLE-ADMIN) · "Users" `/firm-setup/users` · "Settings" `/firm-setup/settings` · "Offices" `/firm-setup/offices` · "Tax Rates" `/firm-setup/tax-rates` · "Bank Accounts" `/firm-setup/bank-accounts` · "Payment Types" `/firm-setup/payment-types` · "Number Sequences" `/firm-setup/number-sequences` · "Surcharge" `/firm-setup/surcharge` · "Catalogs" `/firm-setup/catalogs`. ROLE-STAFF chỉ thấy "Surcharge" và "Catalogs".
Vì sao có Overview và menu dọc: trình bày lại dữ liệu đã có, người dùng chọn ở khảo sát v5 2026-11-19 (bố cục hướng B "Dark Rail Command", thị giác hướng A "Brand Green Ledger"). Không thêm trường, luật, trạng thái hay MSG.

### Quyền theo vai
`useSession()?.role` (rbac § firm-setup):
- ROLE-ADMIN: mọi trang và nút.
- ROLE-STAFF: chỉ `/firm-setup/catalogs` (kể cả dialog `catalog-item`), `/firm-setup/surcharge` (kể cả `surcharge-tier`) và thêm ghi chú Court (`court-note` chỉ thêm). **Ẩn** với STAFF: users, settings, offices, tax-rates, bank-accounts, payment-types, number-sequences, history; mục "Deleted" của mọi tab trạng thái; nút/mục "History" ở mọi hàng; nút sửa và xoá ghi chú Court.
- Vào thẳng URL trang quản trị bằng vai STAFF (kể cả `/firm-setup`): `AdminOnly` chạy `router.replace("/firm-setup/catalogs")` và không dựng gì: **ngoại lệ có chủ ý** so với `NoAccess` của DESIGN §5 Quyền (controller ruling R18, vì STAFF có trang để về trong cùng module). `HistoryUrlDialog` không dựng gì với STAFF.
- Không có vai nào thấy mục menu "Firm Setup" bị ẩn.

### Logic giả (chỉ demo)
Trong `model/lifecycle.ts` và `model/auth-mock.ts`:
- **F1 `isUsed(id)`** (BR-FIRM-12): quét `all<X>()` của các hook ở dòng "`isUsed` quét" ở trên cộng `ProgramSettings` và `Users`; một mục "đã dùng" khi có bản ghi **khác chính nó** mà một thuộc tính chuỗi bằng đúng `id` (id có tiền tố riêng nên so bằng nhau đủ chính xác). Bỏ qua `AuditEntry`. Cha còn con chưa xoá mềm cũng là "đã dùng" (BR-FIRM-32): `OffenseWording.fkOffenseID`, `Agent.fkCompanyID`.
- **F2 `lifecycleBlock(entityName, row)`** trả `{ deactivate?: string; delete?: string; locked?: boolean }` (chuỗi = lý do đã qua `msg`):
  - mục có `SystemCode` (PaymentType, BankType, TaxRate, Gender, ContactMethod, Disposition, TicketType, DocumentType, Source) → `deactivate` và `delete` đều `msg("MSG_GLOBAL_E28")` (BR-FIRM-04);
  - mặc định hiện hành (BR-FIRM-08): TaxRate = `ProgramSettings.fkTaxRateID`; BankAccount ∈ bốn tài khoản mặc định; AgentCompany = `fkCompanyInstallID`; Office là `fkOfficeID` của một user đang hoạt động → cả hai `msg("MSG_FIRM_E05")`;
  - `isUsed` → `delete = msg("MSG_GLOBAL_E24")`, `deactivate` vẫn cho;
  - `locked` (BR-FIRM-09/10/31): TaxRate đã dùng khoá `TaxRate`, `DateEffective`; BankAccount đã có bản ghi nghiệp vụ (không tính ProgramSettings, User) khoá loại, số tài khoản, số dư đầu; PaymentType tự thêm đã dùng khoá `ynRefund` → ô mờ kèm chữ gợi ý `msg("MSG_FIRM_E06")`.
- **F3 ghi audit** = `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry` (`userId` = `useSession()?.id`; mỗi trường đổi một lần gọi; không có hàm bọc riêng), `action` ∈ "Created", "Updated", "Deactivated", "Reactivated", "Soft-deleted". Mọi chỗ dưới ghi "`writeAudit(...)`" hay "audit" nghĩa là gọi `logAudit` theo đúng chữ ký này. Phạm vi (BR-FIRM-23): ProgramSettings, NumberSequence (`StartNumber`), TaxRate, BankAccount, BankType, PaymentType, Office, User, SurchargeCalc, BillingCompany ghi mọi lần tạo/sửa/tắt/bật/xoá mềm, mỗi trường đổi một dòng; các danh mục nghiệp vụ khác chỉ ghi tắt, bật lại, xoá mềm; CourtNote ghi sửa (kèm nội dung cũ) và xoá mềm; AgentCourt ghi xoá mềm. Mật khẩu và secret MFA ghi `OldValue`/`NewValue` = "changed".
- **F4 `findDuplicate(entity, row)`** (BR-FIRM-07, MSG_FIRM_W01): tên (không phân biệt hoa thường, bỏ khoảng trắng hai đầu) trùng mục khác đang hoạt động trong cùng danh mục; Officer: trùng đồng thời `BadgeNumber` và `DivisionNumber`. Không áp cho Office, TaxRate, BankAccount, PaymentType. Trùng → `ConfirmDialog` "Save anyway" (MSG_FIRM_W01), vẫn lưu được.
- **F5 danh sách chọn** (BR-FIRM-06) cho các ô Select trong module: bỏ mục `ynDeleted`, bỏ mục không hoạt động (Officer `ynRetired`; Agent theo `AgentStatus.ynIsAgentActive`), giữ mục đang được bản ghi hiện tại tham chiếu (kèm nhãn " (inactive)").
- **F6 đăng nhập giả** (`auth-mock.ts`): mật khẩu đúng của mọi user là `"OtdDemo!2026"`; mã TOTP đúng là `"123456"`; mã dự phòng đúng là `"BACKUP-0001"`…`"BACKUP-0008"` (mỗi mã một lần); admin đã đăng ký MFA: `usr-0001`, `usr-0010` (`usr-0012` chưa đăng ký nên phải đăng ký). Đếm lần sai theo email (không phân biệt hoa thường, kể cả email không có), sai lần thứ 5 khoá 15 phút (`lockedUntil`), khi khoá trả `MSG_GLOBAL_E12`. `Unlock` ở khối users xoá khoá. Không lưu mật khẩu (mock chỉ nhận mật khẩu đúng ở trên; đổi mật khẩu chỉ ghi audit "changed" và bỏ `ynMustChangePassword`).

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình |
|---|---|---|---|---|
| Sidebar "Firm Setup" | bấm | `/firm-setup` (ADMIN) hoặc `/firm-setup/catalogs` (STAFF, qua `AdminOnly`) | — | — |
| `SetupNav` (menu dọc, mọi trang quản trị) | bấm mục | trang tương ứng | — | — |
| `/firm-setup` (Overview) | bấm ô số có link hoặc một dòng checklist | trang của mục | — | — |
| Sidebar user menu "Sign out" | bấm | `/login` | phiên xoá | — |
| `/login` | "Sign in" đúng | `/` (trang đầu) hoặc bước kế (đổi mật khẩu, MFA) | `signIn(...)` | — |
| User menu "Change password" | bấm | `/account/password` | "Change password" → toast, `router.back()`; "Cancel" → `router.back()` | — |
| `/firm-setup/users` | "New User" | `?dialog=firm-setup-user` | lưu → toast, đóng dialog | — |
| `/firm-setup/users` | bấm cả hàng hoặc ⋯ "Edit" | `?dialog=firm-setup-user&id=<usr>` | lưu → toast, đóng dialog | — |
| mọi trang quản trị | ⋯ "History" (ADMIN) | `?dialog=firm-setup-history&entity=<Tên>&record=<id>` | đóng bỏ cả ba tham số | — |
| dialog `firm-setup-user` | cảnh báo MSG_FIRM_W02, link "Transfer Tasks" | `/tasks?dialog=tasks-transfer&from=<userId>` (module tasks) | — | — |
| `/firm-setup/<trang cấu hình>` | "New …" hoặc bấm cả hàng | `?dialog=<slug>[&id=<id>]` | lưu → toast, đóng dialog | — |
| `/firm-setup/payment-types` | bấm cả hàng của bảng "Account Types" | `?dialog=firm-setup-payment-type&type=bank-type&id=<bkt>` | lưu → toast, đóng | — |
| `/firm-setup/catalogs` | ô "Catalog" | `?catalog=<tên>` (cùng trang, bỏ `dialog`) | — | — |
| `/firm-setup/catalogs` | "New …" / bấm cả hàng | `?dialog=firm-setup-catalog-item&catalog=<tên>[&id=<id>]` | lưu → toast, đóng | — |
| `/firm-setup/catalogs` (Court) | ⋯ "Notes" | `?dialog=firm-setup-catalog-item&catalog=court&id=<crt>&tab=notes` | — | — |
| dialog Court, tab Notes | "Add Note" / ADMIN "Edit" | `?dialog=firm-setup-court-note&court=<crt>[&note=<cnt>]` | lưu/huỷ → quay về `?dialog=firm-setup-catalog-item&catalog=court&id=<crt>&tab=notes` | — |
| Subcontracting `/subcontracting/[id]` | "Agent Companies" | `/firm-setup/catalogs?catalog=agent-company` | — | — |

Quy ước: bấm cả hàng mở dialog sửa; nút chính ở đầu trang; dialog mở bằng `?dialog=`, đóng bỏ mọi tham số của dialog (`dialog`, `id`, `type`, `tab`, `court`, `note`, `entity`, `record`; giữ `catalog`); lưu → toast; không có trang con riêng cho bản ghi.

### Mẫu trang danh sách quản trị (dùng cho users, offices, tax-rates, bank-accounts, payment-types, surcharge, catalogs)
- `PageBody fill` · `PageHeader` (`breadcrumbs=[{label:"Firm Setup", href:"/firm-setup"}, {label:<tên mục>}]` ở mọi trang con (kể cả `/firm-setup/users`); title = tên mục, `primary` = nút "New …") · `DataTable fillHeight` (menu `SetupNav` nằm ở layout bên trái, không trong trang).
- `toolbarStart` = `StatusTabs aria-label="Status"`: "All" (chưa xoá mềm, mặc định), "Active", "Inactive", và **"Deleted" chỉ ROLE-ADMIN** (bộ lọc "hiện mục đã xoá", CBR-21); mỗi tab có số đếm. Ô tìm `searchLabel="Search"` khi trang có cột chữ.
- Cột đầu là tên (`Link` mở dialog sửa, `isRowHeader`); cột "Status" cuối (`ActiveBadge`). Bấm cả hàng = mở dialog sửa. Hàng đã xoá mềm (tab "Deleted") chỉ còn ⋯ "History".
- ⋯ hàng (`<tbl>-btn-<id>`): "Edit"; "Deactivate" hoặc "Activate" (theo trạng thái). Bị chặn theo BR (F2) thì mục **mờ**: `RowAction.isDisabled: (r) => !!lifecycleBlock(...).deactivate`, `disabledReason: (r) => lifecycleBlock(...).deactivate` (chữ của MSG_GLOBAL_E28 / MSG_FIRM_E05 / MSG_FIRM_E01…), không dùng toast. Thành công `toast.success("<Tên> deactivated")` / `"... activated"` + `logAudit`. "History" (`isHidden` với ROLE-STAFF, rbac).
- Rỗng: `EmptyState` title `No <tên mục thường> yet.` + nút `secondary` "New …" (vì header đã có `primary`); lọc/tìm không ra: `No <tên> matches "{query}".`
- Hàng: `data-row="<loại>" data-<khoá>={id}`; bảng `tbl-firm-setup-<x>`.

### Mẫu dialog thêm/sửa (dùng cho mọi `?dialog=firm-setup-*` trừ history)
- `FormDialog` (size nêu ở từng khối), `slug` = đúng slug dialog, title "New X" khi không có `id`, "Edit X" khi có. Trường lưới 6 cột (`FieldSpan`), trên 12 trường chia nhóm `FormSection`. `submitLabel="Save"`; `ErrorSummary` gom lỗi; ô lỗi dùng `error`.
- Chỉ mục đã có `id` mới có nút "Delete" (`danger`, trái footer; `onDelete`): mở `ReasonDialog` của `@/shared/ui` (`slug="firm-setup-delete"`, title "Delete Item", `confirmLabel="Delete"`, `tone="danger"`, mở bằng state; ô `input-firm-setup-delete-reason`, nút `firm-setup-delete-btn-confirm`; trống → MSG_GLOBAL_E13 do component hiện, VAL-FIRM-13); `isDeleteDisabled` + `deleteDisabledReason` = `lifecycleBlock(...).delete`. `onConfirm(reason)` → `update` `ynDeleted: true`, `logAudit({ entity, recordId, action: "Soft-deleted", reason, userId })`, `toast.success("<Tên> deleted")`, đóng dialog.
- Ô "Active" là `Checkbox`; khi `lifecycleBlock(...).deactivate` có giá trị thì ô `isDisabled` và dưới ô có chữ `<p class="text-caption text-fg-muted">` = lý do.
- Ô bị khoá (`locked`) `isDisabled` kèm `description = msg("MSG_FIRM_E06")`.
- Lưu: kiểm trường → F4 (cảnh báo trùng tên) → ghi → `logAudit` → `toast.success("<Tên> saved")` → đóng dialog. Hủy: Cancel đóng và bỏ tham số.

## /login — `page-firm-setup-login` (trang trần, không shell) · nguồn SCR-FIRM-01
**Thiết kế**
- **Mục đích:** đăng nhập bằng email và mật khẩu, qua các bước bắt buộc: đổi mật khẩu tạm, đăng ký MFA (ROLE-ADMIN chưa đăng ký) và nhập mã TOTP (REQ-FIRM-15).
- **Phải thấy ngay:** chỉ các ô và nút của **bước đang mở**; lỗi hiện ngay trên form.
- **Trạng thái màn:** bước "Sign in" (email, mật khẩu) → "Set new password" (nếu `ynMustChangePassword`) → "Set up two-step verification" (ADMIN chưa đăng ký MFA) → "Save your backup codes" → vào ứng dụng; hoặc ADMIN đã đăng ký → "Verify" (kèm "Use a backup code"). Sai email/mật khẩu/mã → `Banner tone="danger"` `msg("MSG_FIRM_E16")`; sai 5 lần → `Banner tone="danger"` `msg("MSG_GLOBAL_E12")` (không còn nhận mật khẩu trong 15 phút); mật khẩu mới dưới 12 ký tự → lỗi tại ô `MSG_FIRM_E14` "12 or more characters"; user đã tắt → như sai (MSG_FIRM_E16).
- **Nút:** mỗi lúc chỉ nút của bước, nút chính duy nhất đổi theo bước: ["Sign in"] / ["Set password"] / ["Activate"] / ["Continue"] / ["Verify"] · phụ ["Use a backup code" (chỉ bước verify; sau khi bấm đổi nhãn thành "Use authenticator code"), "Back to sign in" (mọi bước sau bước đầu)] · nguy hiểm — · mờ —.
- **Chế độ:** —
- **Bố cục:** trang đầy màn hình không `PageBody`, không shell: `<main data-testid="page-firm-setup-login">` nền `bg-paper`, cột giữa rộng 384px căn giữa dọc ngang · ảnh logo `/logo-dark-text.png` (cao 40px, `alt="OTD Legal"`) · `<h1>` tiêu đề bước (`text-title`) · `<form noValidate>` (các ô một cột, khoảng cách 16px) · nút chính `w-full` dưới cùng (lớp `w-full` đặt ở phần tử cha của Button) · nút phụ là `Button variant="ghost"` căn giữa dưới nút chính · chú thích `text-caption text-fg-muted` ở đáy: "Prototype: password OtdDemo!2026, code 123456." `[ĐỀ XUẤT]`.
- **Không chuyển hướng** khi đã có phiên: trình duyệt mới mặc định đã đăng nhập `usr-0001`, và `check` mở thẳng `/login`; trang luôn hiện form.

**File:** `app/login/page.tsx` (re-export) · `src/pages/firm-setup-login/index.tsx` (state máy bước `"credentials" | "new-password" | "mfa-enroll" | "backup-codes" | "verify"`) · dùng `features/firm-setup-core/model/auth-mock.ts`.
**Dữ liệu:** `useUsers()` tìm theo email (không phân biệt hoa thường); sau khi qua mọi bước: `signIn({ id, name: User.FullName, role: User.Role, email })` rồi `router.replace("/")`. Bước đổi mật khẩu: `updateUser(id, { ynMustChangePassword: false })` + `logAudit({ entity: "User", recordId: id, action: "Updated", field: "Password", oldValue: "changed", newValue: "changed", userId: id })`. Bước đăng ký MFA hiện "Setup key" cố định `JBSWY3DPEHPK3PXP` và 8 mã dự phòng `BACKUP-0001…0008` (mock).
**Trường** (đúng nhãn SCR-FIRM-01; thứ tự theo bước)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Email" | `User.Email` | `TextField type="email"` `autoComplete="username"` | `input-login-email` | Có | không có/đã tắt → MSG_FIRM_E16 |
| "Password" | mật khẩu | `TextField type="password"` | `input-login-password` | Có | sai → MSG_FIRM_E16; lần 5 → MSG_GLOBAL_E12 |
| "New password" (bước đổi mật khẩu) | mật khẩu mới | `TextField type="password"` | `input-login-new-password` | Có | dưới 12 ký tự → MSG_FIRM_E14 (miền "12 or more characters") |
| "Setup key" (bước MFA) | khoá TOTP | `ReadOnlyField mono` | `input-login-setup-key` | — (chỉ đọc) | BR-FIRM-03 |
| "Authentication code" (bước MFA và verify) | mã TOTP 6 số | `TextField inputMode="numeric"` `maxLength={6}` | `input-login-code` | Có | sai/hết hạn → MSG_FIRM_E16 |
| "Backup code" (thay ô trên sau "Use a backup code") | mã dự phòng | `TextField` | `input-login-backup-code` | Có | sai hoặc đã dùng → MSG_FIRM_E16 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Sign in" (`login-btn-sign-in`) | bước credentials, `type="submit"` | kiểm F6; đúng → bước kế hoặc `signIn` | MSG_FIRM_E16, MSG_GLOBAL_E12 |
| "Set password" (`login-btn-set-password`) | bước new-password | kiểm độ dài ≥ 12; đúng → bước MFA (ADMIN) hoặc vào ứng dụng | MSG_FIRM_E14 |
| "Activate" (`login-btn-activate`) | bước mfa-enroll | mã đúng → bước backup-codes | MSG_FIRM_E16 |
| "Continue" (`login-btn-continue`) | bước backup-codes (hiện 8 mã trong `<ul class="font-mono">`) | `signIn`, `router.replace("/")` | — |
| "Verify" (`login-btn-verify`) | bước verify | mã (hoặc mã dự phòng chưa dùng) đúng → `signIn` | MSG_FIRM_E16 |
| "Use a backup code" / "Use authenticator code" (`login-btn-backup-toggle`) | chỉ bước verify | đổi ô giữa "Authentication code" và "Backup code" | — |
| "Back to sign in" (`login-btn-back`) | mọi bước sau bước đầu | về bước 1, xoá ô và lỗi | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Tài khoản demo cho người xem: `paolo.ricci@otd.example` (ADMIN, MFA), `karen.whitfield@otd.example` (STAFF), `nadia.hosseini@otd.example` (`usr-0012`, ADMIN phải đổi mật khẩu và đăng ký MFA).

## /account/password — `page-firm-setup-password` (trang) · nguồn SCR-FIRM-02
**Thiết kế**
- **Mục đích:** user đã đăng nhập tự đổi mật khẩu (REQ-FIRM-15/ALT-1).
- **Phải thấy ngay:** hai ô và nút "Change password".
- **Trạng thái màn:** mật khẩu hiện tại sai → lỗi tại ô `msg("MSG_FIRM_E18")`; mật khẩu mới dưới 12 ký tự → `MSG_FIRM_E14` "12 or more characters"; ô trống → MSG_GLOBAL_E13; hai vai như nhau.
- **Nút:** chính ["Change password"] (nút lưu của `FormPage`, `submitLabel="Change password"`) · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ —.
- **Chế độ:** sửa liền.
- **Bố cục:** `FormPage slug="firm-setup-password"` (title "Change Password", không breadcrumbs) · một `FormSection` "Password" (hai ô, span 3 mỗi ô).

**File:** `app/account/password/page.tsx` (re-export) · `src/pages/firm-setup-password/index.tsx`.
**Dữ liệu:** `useSession()`; không có entity. Mật khẩu hiện tại đúng = `"OtdDemo!2026"` (F6). Thành công: `logAudit({ entity: "User", recordId: user.id, action: "Updated", field: "Password", oldValue: "changed", newValue: "changed", userId: user.id })`.
**Trường** (đúng thứ tự SCR-FIRM-02)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Current password" | mật khẩu hiện tại | `TextField type="password"` | `input-password-current` | Có | sai → MSG_FIRM_E18; trống → MSG_GLOBAL_E13 |
| "New password" | mật khẩu mới | `TextField type="password"` | `input-password-new` | Có | dưới 12 ký tự → MSG_FIRM_E14; trống → MSG_GLOBAL_E13 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Change password" (`firm-setup-password-btn-save`) | luôn | kiểm; ghi audit | toast "Password changed"; `router.back()` |
| "Cancel" (`firm-setup-password-btn-cancel`) | luôn | không đổi gì | `router.back()` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /firm-setup — `page-firm-setup-overview` (trang) · nguồn entity:ProgramSettings
**Thiết kế** `[ĐỀ XUẤT]` (v5, người dùng chọn ở khảo sát 2026-11-19; trình bày lại dữ liệu đã có)
- **Mục đích:** ROLE-ADMIN nhìn một lượt cấu hình của hãng và mở mục cần sửa.
- **Phải thấy ngay:** `PageHeader` breadcrumb "Firm Setup", title "Overview". Dải 4 `StatTile` (`pnl-firm-setup-overview-kpis`, ô `pnl-firm-setup-overview-kpis-<id>`): "Needs attention" (số mục checklist cần chú ý; warning có vạch khi > 0, brand khi 0), "Active users" (`User.ynIsActive`; gợi ý số tài khoản khoá `useLockedEmails`), "Bank accounts" (`BankAccount.ynIsActive` và chưa xoá; trust/general theo `BankType.SystemCode`), "Payment types" (`PaymentType.ynIsActive`, `ynRefund`). Dưới đó `Checklist` "Configuration checklist" (`pnl-firm-setup-overview-checklist`, tóm tắt "N of 9 ok"): mỗi mục một `ChecklistRow` (`data-row="setup-section" data-section=<id>`, link `firm-setup-overview-link-<id>`), cả dòng là link sang trang của mục.
- **Số liệu từng dòng:** Users: active/inactive, cần chú ý khi có tài khoản khoá. Settings: `CompanyName`, `DaysChequeClears`, `LoginTimeoutMin`; cần chú ý khi thiếu `LetterHeadFile`/`SignatureFile`. Offices: active/inactive (bỏ `ynDeleted`). Tax Rates: số active, thuế mặc định `ProgramSettings.fkTaxRateID`; cần chú ý khi không có. Bank Accounts: active, trust/general. Payment Types: active, cho receipt/refund. Number Sequences: next receipt #, next file # (`nextSequenceNumber`, BR-FIRM-14), số dãy; cần chú ý khi có dãy chưa có số bắt đầu. Surcharge: bậc active/inactive. Catalogs: số danh mục và 4 tên đầu (`CATALOGS`).
- **Trạng thái màn:** chỉ ROLE-ADMIN; STAFF mở `/firm-setup` bị `AdminOnly` chuyển sang `/firm-setup/catalogs` (R18).
- **Nút:** không có nút; ô số (trừ "Needs attention") và dòng checklist là link.
**Rỗng / lỗi / chỉ xem:** chỉ đọc.

## /firm-setup/users — `page-firm-setup-users` (trang) · nguồn entity:User
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN tạo, sửa, tắt người dùng, mở khoá và đặt lại MFA (REQ-FIRM-01).
- **Phải thấy ngay:** `User.FullName`, `Email`, `Role`, office mặc định, trạng thái `ynIsActive`; user trùng `FullName` hiện kèm `(Initials)` (BR-FIRM-02).
- **Trạng thái màn:** rỗng → "No users yet." (không xảy ra với mock); ROLE-STAFF không thấy trang (chuyển sang `/firm-setup/catalogs`).
- **Nút:** chính ["New User"] · phụ — · ⋯ — · hàng ⋯ ["Edit", "Deactivate"/"Activate", "Unlock", "Reset MFA", "History"] · nguy hiểm — (user không xoá, chỉ tắt) · mờ (`isDisabled` + `disabledReason`): "Unlock" khi tài khoản không bị khoá (lý do "This account is not locked."); "Deactivate" khi chặn theo BR-FIRM-01 (lý do `msg("MSG_FIRM_E01")`); ẩn (`isHidden`): "Unlock" và "Reset MFA" với chính mình (REQ-FIRM-01 EARS), "Reset MFA" với user không phải ADMIN, "History" với STAFF.
- **Chế độ:** —
- **Bố cục:** theo "Mẫu trang danh sách quản trị"; title "Users"; ô tìm khớp tên, email, initials.

**File:** `app/firm-setup/page.tsx` (re-export) · `src/pages/firm-setup-users/index.tsx` · `ui/user-dialog.tsx` (khối kế).
**Dữ liệu:** `useUsers()` ghép `useOffices()` (tên office). Sắp mặc định `FullName` tăng. Tab đếm theo `ynIsActive`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search` | `input-firm-setup-users-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive" | `firm-setup-users-tabs` | — | — |
| "Full Name" | `FullName` | cột 1, `Link`, `Mono` không | `th-firm-setup-users-full-name` | — | kèm `(Initials)` khi trùng tên |
| "Email" | `Email` | cột | `th-firm-setup-users-email` | — | — |
| "Role" | `Role` | cột, width 112, "Admin"/"Staff" (`UserRoleLabels`) | `th-firm-setup-users-role` | — | — |
| "Office" | `fkOfficeID` | cột, width 200 | `th-firm-setup-users-office` | — | — |
| "Status" | `ynIsActive` | cột `ActiveBadge`, width 112 | `th-firm-setup-users-status` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New User" (`firm-setup-users-btn-new`) | luôn | mở `?dialog=firm-setup-user` | — |
| ⋯ "Edit" (`firm-setup-users-btn-edit`) | luôn | mở `?dialog=firm-setup-user&id=<id>` | — |
| ⋯ "Deactivate"/"Activate" (`firm-setup-users-btn-toggle`) | `isDisabled` khi là ADMIN hoạt động cuối cùng, `disabledReason` `msg("MSG_FIRM_E01")` (BR-FIRM-01) | tắt user còn task mở → mở dialog sửa (thấy cảnh báo W02) thay vì tắt thẳng; còn lại đổi `ynIsActive`, `logAudit` | toast "User deactivated"/"User activated" |
| ⋯ "Unlock" (`firm-setup-users-btn-unlock`) | mờ khi không bị khoá | xoá khoá F6; `logAudit({ entity: "User", recordId, action: "Updated", field: "Lock", newValue: "changed", userId })` | toast "Account unlocked" |
| ⋯ "Reset MFA" (`firm-setup-users-btn-reset-mfa`) | chỉ user ADMIN, không phải mình | bỏ `usr` khỏi danh sách đã đăng ký MFA (F6); audit "changed" | toast "Two-step verification reset" |
| ⋯ "History" (`firm-setup-users-btn-history`) | `isHidden` với ROLE-STAFF (rbac) | `openWith({ entity: "User", record: id })` của `firm-setup-history` | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /firm-setup/users?dialog=firm-setup-user — `page-firm-setup-user` (dialog trên /firm-setup/users) · nguồn entity:User
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** tạo hoặc sửa một tài khoản (REQ-FIRM-01 bước 2).
- **Phải thấy ngay:** `Email`, `FullName`, `Initials`, `SignatureLine`, `Role`, office, `ynIsActive`, mật khẩu tạm; khi tắt user còn task mở: `Banner` MSG_FIRM_W02.
- **Trạng thái màn:** không có `&id` = tạo (mật khẩu tạm bắt buộc); có `&id` = sửa (mật khẩu tạm tuỳ chọn, trống là giữ nguyên); `id` không có → coi như tạo.
- **Nút:** chính ["Save"] · phụ ["Cancel"] · ⋯ — · nguy hiểm — (không xoá user) · mờ — .
- **Chế độ:** sửa liền trong dialog.
- **Bố cục:** `FormDialog size="lg"` slug `firm-setup-user`, title "New User"/"Edit User" · `FormSection` "Account" (Email, Full Name, Initials, Signature Line, Role, Office, Active) · `FormSection` "Password" (Temporary Password) · `Banner tone="warning"` (`banner-firm-setup-user-w02`) trên các nhóm khi cần.

**File:** `src/pages/firm-setup-users/ui/user-dialog.tsx` (mount trong `index.tsx`, `useDialogParam("firm-setup-user", { clear: ["id"] })`, đọc `id`).
**Dữ liệu:** `getUser(id)`; Office options = F5 của `useOffices()` (hoạt động, chưa xoá; giữ office hiện tại của user nếu đã tắt). Số task mở = `useCaseTasks()` có `fkUserToID === id`, `!DateCompleted`, `!ynDeleted` (chỉ tính khi ô "Active" đang bỏ chọn trong lúc user đang hoạt động).
**Trường** (tiền tố `user`; thứ tự theo `data.md`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Email" | `Email` | `TextField type="email"` (span 4) | `input-user-email` | Có | VAL-FIRM-01: định dạng, ≤ 254 → E31; trùng user khác kể cả đã tắt (không phân biệt hoa thường) → `msg("MSG_FIRM_E02")` (BR-FIRM-02) |
| "Full Name" | `FullName` | `TextField` (span 4) | `input-user-full-name` | Có | VAL-FIRM-02 → MSG_GLOBAL_E13 |
| "Initials" | `Initials` | `TextField maxLength={5}` (span 2) | `input-user-initials` | Không | tối đa 5 ký tự |
| "Signature Line" | `SignatureLine` | `TextField` (span 6) | `input-user-signature-line` | Không | một dòng; chỉ ROLE-ADMIN sửa (dialog chỉ ADMIN thấy) |
| "Role" | `Role` | `Select` "Admin", "Staff" (span 2) | `select-user-role` | Có | BR-FIRM-01: hạ ADMIN hoạt động cuối cùng → `msg("MSG_FIRM_E01")` tại ô |
| "Office" | `fkOfficeID` | `Select` (span 4) | `select-user-office` | Có | VAL-FIRM-02; không có office hoạt động → không tạo được |
| "Active" | `ynIsActive` | `Checkbox` | `input-user-active` | Không | tắt ADMIN cuối → MSG_FIRM_E01 tại ô; tắt user còn task mở → `Banner` `msg("MSG_FIRM_W02", { n })` kèm `Link` "Transfer Tasks" → `/tasks?dialog=tasks-transfer&from=<id>`, **không chặn** lưu |
| "Temporary Password" | mật khẩu tạm | `TextField type="password"` (span 4), `description` "At least 12 characters. The user must change it at the next sign-in." | `input-user-temporary-password` | Có khi tạo | VAL-FIRM-14: dưới 12 ký tự → MSG_FIRM_E14 "12 or more characters" |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-user-btn-save`) | luôn | kiểm; tạo: `createUser({..., ynMustChangePassword: true})` + audit "Created"; sửa: `updateUser`, mỗi trường đổi một audit; có mật khẩu tạm mới → `ynMustChangePassword: true` + audit "Password changed" | toast "User saved"; MSG_GLOBAL_E13, E31, FIRM_E01, E02, E14, W02 |
| "Cancel" (`firm-setup-user-btn-cancel`) | luôn | đóng, bỏ nháp | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Lỗi khoá lạc quan (MSG_GLOBAL_E05) không mô phỏng.

## /firm-setup/users?dialog=firm-setup-history — `page-firm-setup-history` (dialog trên /firm-setup/users và mọi trang quản trị) · nguồn entity:AuditEntry
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** xem lịch sử thay đổi của một bản ghi cấu hình hoặc danh mục (REQ-FIRM-10).
- **Phải thấy ngay:** các `AuditEntry` của bản ghi, mới nhất trước: ai, khi nào, hành động, trường, giá trị cũ và mới, lý do.
- **Trạng thái màn:** không có dòng → "No changes recorded." (chữ rỗng của `HistoryTable` chung); chỉ ROLE-ADMIN (STAFF: không dựng).
- **Nút:** chính — · phụ — · ⋯ — · nguy hiểm — · mờ — (chỉ có nút đóng X và Esc).
- **Chế độ:** chỉ xem.
- **Bố cục:** `Dialog size="lg"` slug `firm-setup-history`, title "History" · `DialogBody slug` (dòng mô tả `<Mono>{id}</Mono> · {tên thực thể}`; `DataTable` không có ô tìm).

**File:** `src/features/firm-setup-core/ui/history-url-dialog.tsx` (mount trong mọi trang quản trị; `useDialogParam("firm-setup-history", { clear: ["entity", "record"] })`; đọc `entity`, `record` bằng `useSearchParams`; thân là `HistoryDialog` của `@/shared/ui` với `slug="firm-setup-history"`, `title="History"`, `rows = historyRows(...)`).
**Dữ liệu:** `useAuditEntries()` lọc `EntityName === entity && RecordID === record`, sắp `DateTimeStamp` giảm dần. Thiếu tham số → mặc định `entity=ProgramSettings`, `record=pgs-0001` (để dòng bảng không tham số mở được). Tên người = `useUsers()` theo `fkUserID`.
**Trường** (cột cố định của `HistoryTable` chung — không tự định nghĩa cột; cột rỗng ở mọi dòng tự ẩn; `tbl-firm-setup-history`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Date" | `DateTimeStamp` | `formatDateTime` (cột của `HistoryTable` chung) | `th-firm-setup-history-date` | — | — |
| "User" | `fkUserID` | `User.FullName`, width 176 | `th-firm-setup-history-user` | — | — |
| "Action" | `Action` | chữ, width 128 | `th-firm-setup-history-action` | — | — |
| "Field" | `FieldName` | chữ, width 160 | `th-firm-setup-history-field` | — | — |
| "Old Value" | `OldValue` | chữ cắt | `th-firm-setup-history-old-value` | — | mật khẩu: "changed" |
| "New Value" | `NewValue` | chữ cắt | `th-firm-setup-history-new-value` | — | — |
| "Reason" | `Reason` | chữ cắt | `th-firm-setup-history-reason` | — | — |
**Hành động:** không có (nút X `dialog-btn-close`). Mở từ ⋯ "History" của mọi hàng và từ `PageHeader.more` "History" của `/firm-setup/settings` (`entity=ProgramSettings&record=pgs-0001`). Tên thực thể (`entity`) là tên PascalCase của thực thể (`User`, `Office`, `TaxRate`, `BankAccount`, `PaymentType`, `BankType`, `NumberSequence`, `SurchargeCalc`, `Court`, …).
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /firm-setup/settings — `page-firm-setup-settings` (trang) · nguồn entity:ProgramSettings
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN sửa bản ghi cấu hình văn phòng duy nhất (REQ-FIRM-02): thông tin công ty, letterhead và chữ ký, tham số nghiệp vụ, tài khoản và thuế mặc định.
- **Phải thấy ngay:** các nhóm trường; ảnh letterhead/chữ ký có xem trước.
- **Trạng thái màn:** luôn có bản ghi `pgs-0001` (không tạo, không xoá); STAFF không thấy.
- **Nút:** chính ["Save"] (nút lưu của `FormPage`) · phụ ["Cancel"] · ⋯ đầu trang ["History"] · nguy hiểm — · mờ —.
- **Chế độ:** sửa liền.
- **Bố cục:** `FormPage slug="firm-setup-settings"` (breadcrumbs `[{label:"Firm Setup", href:"/firm-setup"}, {label:"Settings"}]`, title "Settings", `more`=History) · `SetupNav` ngay dưới header (đặt trong `before`) · 6 `FormSection`: "Company", "Letterhead and signature", "Session and cheques", "Card fees", "Defaults", "Letters". "Cancel" = bỏ thay đổi và nạp lại giá trị đã lưu (không điều hướng).

**File:** `app/firm-setup/settings/page.tsx` (re-export) · `src/pages/firm-setup-settings/index.tsx`.
**Dữ liệu:** `useProgramSettings()[0]`. Options: Thuế mặc định = `useTaxRates()` hoạt động, chưa xoá, **không** mang `SystemCode` (BR-FIRM-25); bốn tài khoản = `useBankAccounts()` hoạt động chưa xoá, "Default General Account" và "Default General Account (Credit Card)" chỉ BankType `general`, hai ô trust chỉ BankType `trust` (BR-FIRM-11); "Agent Company of This Office" = `useAgentCompanies()` hoạt động chưa xoá (BR-FIRM-08). Ô tuỳ chọn có nút xoá giá trị (option đầu "None").
**Trường** (tiền tố `settings`; nhóm theo dòng đầu)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Company") "Company Name" | `CompanyName` | `TextField` (span 3) | `input-settings-company-name` | Không | — |
| "Legal Company Name" | `CompanyNameLegal` | `TextField` (span 3) | `input-settings-company-name-legal` | Không | — |
| "Customer" | `Customer` | `TextField` (span 3) | `input-settings-customer` | Không | — |
| "GST/HST Number" | `CompanyGST` | `TextField` (span 3), `description` "Format: 123456789RT0001" | `input-settings-gst` | Không | VAL-FIRM-09: dạng 9 số + "RT" + 4 số → E31 |
| "City for Affidavits" | `CompanyCityForAff` | `TextField` (span 3) | `input-settings-city-for-aff` | Không | — |
| "Default City" | `DefaultCity` | `TextField maxLength={20}` (span 3) | `input-settings-default-city` | Không | tối đa 20 ký tự |
| "Bank Name for Trust Documents" | `CompanyBankName` | `TextField` (span 3) | `input-settings-company-bank-name` | Không | — |
| "Agent Company of This Office" | `fkCompanyInstallID` | `ComboBox` (span 3) | `input-settings-company-install` | Không | BR-FIRM-08 |
| (nhóm "Letterhead and signature") "Letterhead Image" | `LetterHeadFile` | `FileField acceptedFileTypes={["image/png","image/jpeg"]}`, xem trước ảnh, nút gỡ; lưu tên file | `input-settings-letterhead-file` | Không | sai loại/quá 25 MB → `MESSAGE_PARTS.MSG_GLOBAL_E11` ("Only PNG, JPG files up to 25 MB can be uploaded.") |
| "Signature Image" | `SignatureFile` | như trên | `input-settings-signature-file` | Không | như trên |
| "Signer Name" | `11BDefaultAgentName` | `TextField` (span 3) | `input-settings-signer-name` | Không | — |
| "Letterhead Footer" | `LetterHeadBottom` | `TextField multiline rows={3}` (span 6) | `input-settings-letterhead-bottom` | Không | — |
| "Client Letter Footer" | `ClientLetterBottom` | `TextField multiline rows={3}` (span 6) | `input-settings-client-letter-bottom` | Không | — |
| "Invoice Payment Instructions" | `InvoiceBottomPayable` | `TextField multiline rows={4}` (span 6) | `input-settings-invoice-bottom` | Không | — |
| (nhóm "Session and cheques") "Session Timeout (minutes)" | `LoginTimeoutMin` | `NumberField` nguyên (span 2) | `input-settings-login-timeout` | Có | VAL-FIRM-12: 5 đến 480 → MSG_FIRM_E14 (miền 3); trống → MSG_GLOBAL_E13 |
| "Days for Cheques to Clear" | `DaysChequeClears` | `NumberField` nguyên (span 2) | `input-settings-days-cheque-clears` | Có | VAL-FIRM-15: 0 đến 30 → MSG_FIRM_E14 (miền 4) |
| "Current Court Costs" | `CurrentCourtCosts` | `NumberField formatOptions={CAD}` (span 2) | `input-settings-court-costs` | Không | VAL-FIRM-08: ≥ 0 → MSG_FIRM_E14 (miền 5) |
| (nhóm "Card fees") "Visa Fee (%)" | `VisaPercent` | `NumberField` (span 2) | `input-settings-visa-percent` | Không | VAL-FIRM-07: 0 đến 100 → MSG_FIRM_E14 (miền 1); quá 2 chữ số thập phân → E31 |
| "Mastercard Fee (%)" | `MCPercent` | như trên | `input-settings-mc-percent` | Không | như trên |
| "Amex Fee (%)" | `AmexPercent` | như trên | `input-settings-amex-percent` | Không | như trên |
| (nhóm "Defaults") "Default Tax Rate" | `fkTaxRateID` | `Select` (span 3) | `select-settings-tax-rate` | Không | BR-FIRM-25 → MSG_FIRM_E07 |
| "Default General Account" | `DefaultGen` | `Select` (span 3) | `select-settings-default-gen` | Không | BR-FIRM-11 → MSG_FIRM_E07 |
| "Default General Account (Credit Card)" | `DefaultGenAccountCreditCard` | `Select` (span 3) | `select-settings-default-gen-credit-card` | Không | như trên |
| "Default Trust Account" | `DefaultTrust` | `Select` (span 3) | `select-settings-default-trust` | Không | như trên |
| "Default Trust Account (Credit Card)" | `DefaultTrustAccountCreditCard` | `Select` (span 3) | `select-settings-default-trust-credit-card` | Không | như trên |
| (nhóm "Letters") "Greet by first name on non-engagement letters" | `ynPaoloLetterStyle` | `Checkbox` (span 6) | `input-settings-first-name-greeting` | Không | — |
| "Show file number on non-engagement letters" | `ynShowFileNumber` | `Checkbox` (span 6) | `input-settings-show-file-number` | Không | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-settings-btn-save`) | luôn | kiểm tất cả → `updateProgramSettings("pgs-0001", ...)`; mỗi trường đổi một lần `logAudit({ entity: "ProgramSettings", recordId: "pgs-0001", action: "Updated", field, oldValue, newValue, userId })` | toast "Settings saved"; MSG_GLOBAL_E13, E31, E11, FIRM_E07, E14 |
| "Cancel" (`firm-setup-settings-btn-cancel`) | luôn | nạp lại giá trị đã lưu | — |
| ⋯ "History" (`firm-setup-settings-btn-history`) | trang chỉ ADMIN | `openWith({ entity: "ProgramSettings", record: "pgs-0001" })` của `firm-setup-history` | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Gỡ file letterhead/chữ ký: nút "Remove" của `FileField` làm trống trường khi Save, có audit.

## /firm-setup/offices — `page-firm-setup-offices` (trang) · nguồn entity:Office
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN thêm, sửa, tắt, xoá mềm office (REQ-FIRM-03).
- **Phải thấy ngay:** `OfficeName`, địa chỉ ngắn, `Phone`, `Email`, trạng thái.
- **Trạng thái màn:** theo "Mẫu trang danh sách quản trị"; tab "Deleted" hiện office đã xoá mềm; STAFF không thấy.
- **Nút:** chính ["New Office"] · phụ — · hàng ⋯ ["Edit", "Deactivate"/"Activate", "History"] · nguy hiểm — (Delete nằm trong dialog) · mờ — (chặn bằng toast, BR-FIRM-08).
- **Chế độ:** —
- **Bố cục:** mẫu danh sách; title "Offices"; ô tìm khớp tên, thành phố, email.

**File:** `app/firm-setup/offices/page.tsx` (re-export) · `src/pages/firm-setup-offices/index.tsx` · `ui/office-dialog.tsx`.
**Dữ liệu:** `useOffices()`; sắp `OfficeName` tăng.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search` | `input-firm-setup-offices-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", "Deleted" | `firm-setup-offices-tabs` | — | — |
| "Office Name" | `OfficeName` | cột 1 `Link` | `th-firm-setup-offices-office-name` | — | — |
| "Address" | `Address1`, `City` | cột chữ (`Address1, City`) | `th-firm-setup-offices-address` | — | — |
| "Phone" | `Phone` | cột, width 160 | `th-firm-setup-offices-phone` | — | — |
| "Email" | `Email` | cột | `th-firm-setup-offices-email` | — | — |
| "Status" | `ynIsActive` | `ActiveBadge`, width 112 | `th-firm-setup-offices-status` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Office" (`firm-setup-offices-btn-new`) | luôn | `?dialog=firm-setup-office` | — |
| ⋯ "Edit", "Deactivate"/"Activate", "History" (`firm-setup-offices-btn-edit|toggle|history`) | như mẫu | "Deactivate" `isDisabled` khi office là `fkOfficeID` của user hoạt động, `disabledReason` `msg("MSG_FIRM_E05")` (F2) | MSG_FIRM_E05 |
**Rỗng / lỗi / chỉ xem:** "No offices yet."

## /firm-setup/offices?dialog=firm-setup-office — `page-firm-setup-office` (dialog trên /firm-setup/offices) · nguồn entity:Office
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** thêm/sửa một office (REQ-FIRM-03 bước 2). **Phải thấy ngay:** tên, địa chỉ, liên hệ, hoạt động. **Trạng thái màn:** không `&id` = tạo (`Province` mặc định "ON", `Active` chọn sẵn); có `&id` = sửa; office đã dùng: Delete mờ `msg("MSG_GLOBAL_E24")`; office mặc định của user hoạt động: "Active" mờ và Delete mờ `msg("MSG_FIRM_E05")`. **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="lg"` slug `firm-setup-office`, title "New Office"/"Edit Office" · `FormSection` "Office" (tên, địa chỉ) · `FormSection` "Contact" (Phone, Fax, Email) · "Active".

**File:** `src/pages/firm-setup-offices/ui/office-dialog.tsx`.
**Dữ liệu:** `getOffice(id)`; chuẩn hoá khi Save: `PostalCode` → viết hoa, bỏ khoảng trắng thừa, dạng `A1A 1A1`; `Phone`, `Fax` → bỏ ký tự không phải số, 10 chữ số, cho đuôi `x123`, lưu `416-555-0123` hoặc `416-555-0123 x45`.
**Trường** (tiền tố `office`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Office Name" | `OfficeName` | `TextField` (span 4) | `input-office-name` | Có | VAL-FIRM-03 → MSG_GLOBAL_E13 |
| "Short Form" | `ShortForm` | `TextField` (span 2) | `input-office-short-form` | Không | — |
| "Address 1" | `Address1` | `TextField` (span 6) | `input-office-address1` | Có | VAL-FIRM-03 |
| "Address 2" | `Address2` | `TextField` (span 6) | `input-office-address2` | Không | — |
| "City" | `City` | `TextField` (span 3) | `input-office-city` | Có | VAL-FIRM-03 |
| "Province" | `Province` | `TextField` (span 1), mặc định "ON" | `input-office-province` | Có | VAL-FIRM-03 |
| "Postal Code" | `PostalCode` | `TextField` (span 2) | `input-office-postal-code` | Có | VAL-FIRM-04 → `` `Postal Code ${msg("MSG_GLOBAL_E31")}` `` |
| "Phone" | `Phone` | `TextField type="tel"` (span 2) | `input-office-phone` | Không | VAL-FIRM-05 → E31 |
| "Fax" | `Fax` | `TextField type="tel"` (span 2) | `input-office-fax` | Không | VAL-FIRM-05 |
| "Email" | `Email` | `TextField type="email"` (span 2) | `input-office-email` | Không | VAL-FIRM-05 |
| "Active" | `ynIsActive` | `Checkbox` | `input-office-active` | Không | BR-FIRM-08 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-office-btn-save`) | luôn | theo "Mẫu dialog"; audit mọi trường đổi | toast "Office saved"; MSG_GLOBAL_E13, E31 |
| "Delete" (`firm-setup-office-btn-delete`) | chỉ khi sửa; mờ như trên | `ReasonDialog` rồi xoá mềm | toast "Office deleted"; MSG_GLOBAL_E24, FIRM_E05, GLOBAL_E13 |
| "Cancel" (`firm-setup-office-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/tax-rates — `page-firm-setup-tax-rates` (trang) · nguồn entity:TaxRate
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN thêm dòng thuế có tên và ngày hiệu lực, tắt hoặc xoá mềm dòng không dùng nữa (REQ-FIRM-04).
- **Phải thấy ngay:** tên, thuế suất, ngày hiệu lực, mã hệ thống (Exempt/Mixed), trạng thái.
- **Trạng thái màn:** theo mẫu; dòng mang mã hệ thống: tắt/xoá bị chặn `msg("MSG_GLOBAL_E28")`; dòng đang là thuế mặc định: `msg("MSG_FIRM_E05")`.
- **Nút:** chính ["New Tax Rate"] · phụ — · hàng ⋯ ["Edit", "Deactivate"/"Activate", "History"] · nguy hiểm — · mờ — (toast).
- **Chế độ:** —
- **Bố cục:** mẫu danh sách; title "Tax Rates"; ô tìm khớp tên; sắp mặc định `DateEffective` giảm dần.

**File:** `app/firm-setup/tax-rates/page.tsx` (re-export) · `src/pages/firm-setup-tax-rates/index.tsx` · `ui/tax-rate-dialog.tsx`.
**Dữ liệu:** `useTaxRates()`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search` | `input-firm-setup-tax-rates-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", "Deleted" | `firm-setup-tax-rates-tabs` | — | — |
| "Tax Rate Name" | `TaxRateName` | cột 1 `Link` | `th-firm-setup-tax-rates-name` | — | — |
| "Tax Rate" | `TaxRate` | cột `align:"right"`, `13%` (tabular), width 112 | `th-firm-setup-tax-rates-rate` | — | — |
| "Effective" | `DateEffective` | `DateCell`, width 136 | `th-firm-setup-tax-rates-effective` | — | — |
| "Code" | `SystemCode` | "Exempt"/"Mixed"/trống, width 112 | `th-firm-setup-tax-rates-code` | — | — |
| "Status" | `ynIsActive` | `ActiveBadge`, width 112 | `th-firm-setup-tax-rates-status` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Tax Rate" (`firm-setup-tax-rates-btn-new`) | luôn | `?dialog=firm-setup-tax-rate` | — |
| ⋯ "Edit", "Deactivate"/"Activate", "History" (`firm-setup-tax-rates-btn-edit|toggle|history`) | như mẫu | F2 (MSG_GLOBAL_E28, MSG_FIRM_E05) | — |
**Rỗng / lỗi / chỉ xem:** "No tax rates yet."

## /firm-setup/tax-rates?dialog=firm-setup-tax-rate — `page-firm-setup-tax-rate` (dialog trên /firm-setup/tax-rates) · nguồn entity:TaxRate
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** thêm/sửa một dòng thuế (REQ-FIRM-04). **Phải thấy ngay:** tên, thuế suất, ngày hiệu lực, mã hệ thống (chỉ đọc). **Trạng thái màn:** dòng đã dùng: "Tax Rate" và "Date Effective" mờ (`description = msg("MSG_FIRM_E06")`); dòng hệ thống: chỉ sửa tên (Active mờ, Delete mờ `msg("MSG_GLOBAL_E28")`); mặc định: Active mờ `msg("MSG_FIRM_E05")`. **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="md"` slug `firm-setup-tax-rate`, title "New Tax Rate"/"Edit Tax Rate".

**File:** `src/pages/firm-setup-tax-rates/ui/tax-rate-dialog.tsx`.
**Dữ liệu:** `getTaxRate(id)`; `SystemCode` hiện bằng `ReadOnlyField` "System Code" ("Exempt"/"Mixed") chỉ khi có.
**Trường** (tiền tố `tax-rate`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Tax Rate Name" | `TaxRateName` | `TextField` (span 6) | `input-tax-rate-name` | Có | VAL-FIRM-06 → MSG_GLOBAL_E13 |
| "Tax Rate (%)" | `TaxRate` | `NumberField` (span 3) | `input-tax-rate-rate` | Có | VAL-FIRM-06: 0 đến 100 → MSG_FIRM_E14 (miền 1); khoá khi đã dùng → MSG_FIRM_E06 |
| "Date Effective" | `DateEffective` | `DatePicker` (span 3) | `input-tax-rate-date-effective` | Có | VAL-FIRM-06; khoá khi đã dùng → MSG_FIRM_E06 |
| "System Code" | `SystemCode` | `ReadOnlyField` (span 3), chỉ khi có mã | `input-tax-rate-system-code` | — (chỉ đọc) | BR-FIRM-04 |
| "Active" | `ynIsActive` | `Checkbox` | `input-tax-rate-active` | Không | BR-FIRM-04, BR-FIRM-08 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-tax-rate-btn-save`) | luôn | theo "Mẫu dialog"; audit mọi trường đổi | toast "Tax rate saved"; MSG_GLOBAL_E13, FIRM_E14, E06 |
| "Delete" (`firm-setup-tax-rate-btn-delete`) | chỉ khi sửa; mờ khi hệ thống/mặc định/đã dùng | `ReasonDialog` rồi xoá mềm | toast "Tax rate deleted"; MSG_GLOBAL_E28, FIRM_E05, GLOBAL_E24 |
| "Cancel" (`firm-setup-tax-rate-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/bank-accounts — `page-firm-setup-bank-accounts` (trang) · nguồn entity:BankAccount
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN khai tài khoản ngân hàng general và trust (REQ-FIRM-05).
- **Phải thấy ngay:** tên, ngân hàng, số tài khoản, loại, số dư đầu, ngày cắt đối chiếu, trạng thái.
- **Trạng thái màn:** theo mẫu; tài khoản đang là một trong bốn mặc định: tắt/xoá bị chặn `msg("MSG_FIRM_E05")`.
- **Nút:** chính ["New Bank Account"] · phụ — · hàng ⋯ ["Edit", "Deactivate"/"Activate", "History"] · nguy hiểm — · mờ — (toast).
- **Chế độ:** —
- **Bố cục:** mẫu danh sách; title "Bank Accounts"; ô tìm khớp tên, ngân hàng, số tài khoản.

**File:** `app/firm-setup/bank-accounts/page.tsx` (re-export) · `src/pages/firm-setup-bank-accounts/index.tsx` · `ui/bank-account-dialog.tsx`.
**Dữ liệu:** `useBankAccounts()` ghép `useBankTypes()`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search` | `input-firm-setup-bank-accounts-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", "Deleted" | `firm-setup-bank-accounts-tabs` | — | — |
| "Account Name" | `AccountName` | cột 1 `Link` | `th-firm-setup-bank-accounts-name` | — | — |
| "Bank Name" | `BankName` | cột | `th-firm-setup-bank-accounts-bank` | — | — |
| "Account Number" | `AccountNumber` | `Mono`, width 176 | `th-firm-setup-bank-accounts-number` | — | — |
| "Type" | `fkBankTypeID` | "General"/"Trust" (`BankType.BankType`), width 112 | `th-firm-setup-bank-accounts-type` | — | — |
| "Starting Balance" | `StartingBalance` | `MoneyCell`, `align:"right"`, width 144 | `th-firm-setup-bank-accounts-balance` | — | — |
| "Cut-off Date" | `DateTimeStamp` | `DateCell`, width 136, trống với general | `th-firm-setup-bank-accounts-cut-off` | — | chỉ đọc |
| "Status" | `ynIsActive` | `ActiveBadge`, width 112 | `th-firm-setup-bank-accounts-status` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Bank Account" (`firm-setup-bank-accounts-btn-new`) | luôn | `?dialog=firm-setup-bank-account` | — |
| ⋯ "Edit", "Deactivate"/"Activate", "History" (`firm-setup-bank-accounts-btn-edit|toggle|history`) | như mẫu | F2 | MSG_FIRM_E05 |
**Rỗng / lỗi / chỉ xem:** "No bank accounts yet."

## /firm-setup/bank-accounts?dialog=firm-setup-bank-account — `page-firm-setup-bank-account` (dialog trên /firm-setup/bank-accounts) · nguồn entity:BankAccount
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** thêm/sửa một tài khoản (REQ-FIRM-05). **Phải thấy ngay:** tên, ngân hàng, chủ tài khoản, số, loại, số dư đầu. **Trạng thái màn:** tài khoản trust: "Starting Balance" = 0 và mờ (`description` "A trust account always starts at $0.00."); đã có giao dịch: "Type", "Account Number", "Starting Balance" mờ `msg("MSG_FIRM_E06")`; mặc định: "Active" và Delete mờ `msg("MSG_FIRM_E05")`; "Cut-off Date" không có trong form (chỉ ghi qua bank-reconciliation). **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="lg"` slug `firm-setup-bank-account`, title "New Bank Account"/"Edit Bank Account".

**File:** `src/pages/firm-setup-bank-accounts/ui/bank-account-dialog.tsx`.
**Dữ liệu:** `getBankAccount(id)`; "Type" options = `useBankTypes()` (nhãn `BankType`, giá trị là id).
**Trường** (tiền tố `bank-account`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Account Name" | `AccountName` | `TextField` (span 3) | `input-bank-account-name` | Có | VAL-FIRM-18 → MSG_GLOBAL_E13 |
| "Bank Name" | `BankName` | `TextField` (span 3) | `input-bank-account-bank-name` | Có | VAL-FIRM-18 |
| "Account Holder" | `AccountHolder` | `TextField` (span 3) | `input-bank-account-holder` | Không | — |
| "Account Number" | `AccountNumber` | `TextField` (span 3) | `input-bank-account-number` | Có | VAL-FIRM-18; trùng tài khoản khác kể cả đã tắt/xoá mềm (so sau bỏ khoảng trắng hai đầu) → `msg("MSG_FIRM_E17")` tại ô (VAL-FIRM-20); khoá khi đã dùng → MSG_FIRM_E06 |
| "Type" | `fkBankTypeID` | `Select` "General", "Trust" (span 3) | `select-bank-account-type` | Có | khoá khi đã dùng → MSG_FIRM_E06 |
| "Starting Balance" | `StartingBalance` | `NumberField formatOptions={CAD}` (span 3); trust: giá trị 0, `isDisabled` | `input-bank-account-starting-balance` | Có | VAL-FIRM-18; general cho số âm; khoá khi đã dùng → MSG_FIRM_E06 |
| "Active" | `ynIsActive` | `Checkbox` | `input-bank-account-active` | Không | BR-FIRM-08 → MSG_FIRM_E05 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-bank-account-btn-save`) | luôn | theo "Mẫu dialog"; audit mọi trường đổi | toast "Bank account saved"; MSG_GLOBAL_E13, FIRM_E17, E06 |
| "Delete" (`firm-setup-bank-account-btn-delete`) | chỉ khi sửa; mờ khi mặc định/đã dùng | `ReasonDialog` rồi xoá mềm | toast "Bank account deleted"; MSG_FIRM_E05, GLOBAL_E24 |
| "Cancel" (`firm-setup-bank-account-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/payment-types — `page-firm-setup-payment-types` (trang) · nguồn entity:PaymentType
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** sửa nhãn hình thức thanh toán, thêm loại mới; sửa nhãn hai loại tài khoản (BankType) (REQ-FIRM-06).
- **Phải thấy ngay:** bảng PaymentType (nhãn, loại refund, mã hệ thống, trạng thái) và bảng "Account Types" (BankType: nhãn, mã).
- **Trạng thái màn:** loại có mã hệ thống: chỉ sửa nhãn, tắt/xoá bị chặn `msg("MSG_GLOBAL_E28")`; BankType không thêm, không tắt, không xoá.
- **Nút:** chính ["New Payment Type"] · phụ — · hàng ⋯ (PaymentType) ["Edit", "Deactivate"/"Activate", "History"]; (BankType) ["Edit", "History"] · nguy hiểm — · mờ — (toast).
- **Chế độ:** —
- **Bố cục:** `PageBody` (không `fill`, vì có hai bảng) · `PageHeader` (title "Payment Types", `primary`) · `SetupNav` · bảng PaymentType (mẫu: tab + ô tìm) · `<section>` `<h2>` "Account Types" + `DataTable` BankType (không tab, không tìm).

**File:** `app/firm-setup/payment-types/page.tsx` (re-export) · `src/pages/firm-setup-payment-types/index.tsx` · `ui/payment-type-dialog.tsx`.
**Dữ liệu:** `usePaymentTypes()`, `useBankTypes()` (2 dòng). Sắp PaymentType theo `Description`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm (PaymentType) | `DataTable.search` | `input-firm-setup-payment-types-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", "Deleted" | `firm-setup-payment-types-tabs` | — | — |
| "Description" | `Description` | cột 1 `Link` | `th-firm-setup-payment-types-description` | — | — |
| "Refund" | `ynRefund` | "Yes"/"No", width 96 | `th-firm-setup-payment-types-refund` | — | — |
| "System Code" | `SystemCode` | nhãn `PaymentTypeSystemCodeLabels`, trống với loại tự thêm, width 176 | `th-firm-setup-payment-types-code` | — | — |
| "Status" | `ynIsActive` | `ActiveBadge`, width 112 | `th-firm-setup-payment-types-status` | — | — |
| Bảng "Account Types": "Account Type" (`BankType`), "System Code" (`BankTypeSystemCodeLabels`) | BankType | `DataTable aria-label="Account Types"`, `tbl-firm-setup-bank-types` | `th-firm-setup-bank-types-label`, `-code` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Payment Type" (`firm-setup-payment-types-btn-new`) | luôn | `?dialog=firm-setup-payment-type` | — |
| ⋯ "Edit", "Deactivate"/"Activate", "History" (`firm-setup-payment-types-btn-edit|toggle|history`) | "Deactivate"/"Activate" ẩn với loại có mã hệ thống (chặn bằng toast MSG_GLOBAL_E28 nếu vẫn gọi) | F2 | MSG_GLOBAL_E28 |
| bảng "Account Types": bấm cả hàng / ⋯ "Edit" (`firm-setup-bank-types-btn-edit`), "History" (`firm-setup-bank-types-btn-history`) | luôn | `?dialog=firm-setup-payment-type&type=bank-type&id=<bkt>` | — |
**Rỗng / lỗi / chỉ xem:** "No payment types yet."

## /firm-setup/payment-types?dialog=firm-setup-payment-type — `page-firm-setup-payment-type` (dialog trên /firm-setup/payment-types) · nguồn entity:PaymentType
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** thêm/sửa PaymentType; với `&type=bank-type` sửa nhãn BankType (hai mã hệ thống) trong cùng dialog. **Phải thấy ngay:** nhãn, loại refund, mã hệ thống. **Trạng thái màn:** PaymentType có mã hệ thống: "Refund" mờ (BR-FIRM-04, `description = msg("MSG_GLOBAL_E28")`), Active và Delete mờ; loại tự thêm đã dùng: "Refund" mờ `msg("MSG_FIRM_E06")` (BR-FIRM-31); `&type=bank-type`: chỉ ô "Account Type", không "Refund", không "Active", không Delete. **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ loại tự thêm chưa dùng). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="md"` slug `firm-setup-payment-type`, title "New Payment Type"/"Edit Payment Type"/"Edit Account Type".

**File:** `src/pages/firm-setup-payment-types/ui/payment-type-dialog.tsx`.
**Dữ liệu:** `getPaymentType(id)` hoặc `getBankType(id)` khi `type=bank-type`.
**Trường** (tiền tố `payment-type`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Description" (BankType: "Account Type") | `Description` / `BankType.BankType` | `TextField` (span 6) | `input-payment-type-description` | Có | MSG_GLOBAL_E13 |
| "Refund" | `ynRefund` | `Checkbox` (span 6), chỉ PaymentType | `input-payment-type-refund` | Không | BR-FIRM-04 → MSG_GLOBAL_E28; BR-FIRM-31 → MSG_FIRM_E06 |
| "System Code" | `SystemCode` | `ReadOnlyField`, chỉ khi có mã | `input-payment-type-system-code` | — (chỉ đọc) | — |
| "Active" | `ynIsActive` | `Checkbox`, chỉ PaymentType | `input-payment-type-active` | Không | BR-FIRM-04 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-payment-type-btn-save`) | luôn | theo "Mẫu dialog"; audit mọi trường đổi | toast "Payment type saved" (BankType: "Account type saved") |
| "Delete" (`firm-setup-payment-type-btn-delete`) | chỉ khi sửa PaymentType tự thêm; mờ khi đã dùng | `ReasonDialog` rồi xoá mềm | toast "Payment type deleted"; MSG_GLOBAL_E28, E24 |
| "Cancel" (`firm-setup-payment-type-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/number-sequences — `page-firm-setup-number-sequences` (trang) · nguồn entity:NumberSequence
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** ROLE-ADMIN nhập số bắt đầu của từng dãy số trước khi dùng (REQ-FIRM-07).
- **Phải thấy ngay:** tên dãy, số bắt đầu, số đã cấp gần nhất, số kế tiếp.
- **Trạng thái màn:** dãy đã cấp số: số bắt đầu bị khoá (BR-FIRM-13); không thêm, không xoá dãy (seed tạo đủ sáu dãy).
- **Nút:** chính — (không có thao tác tạo) · phụ — · hàng ⋯ ["Edit", "History"] · nguy hiểm — · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader` (title "Number Sequences") · `SetupNav` · `DataTable fillHeight` không tab, không ô tìm.

**File:** `app/firm-setup/number-sequences/page.tsx` (re-export) · `src/pages/firm-setup-number-sequences/index.tsx` · `ui/number-sequence-dialog.tsx`.
**Dữ liệu:** `useNumberSequences()` (6 dòng); "Next Number" = `LastIssuedNumber === undefined ? StartNumber : LastIssuedNumber + 1`, trống nếu chưa có `StartNumber`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Sequence" | `SequenceCode` | cột 1 `Link` (`NumberSequenceCodeLabels`) | `th-firm-setup-number-sequences-sequence` | — | — |
| "Start Number" | `StartNumber` | `align:"right"`, tabular, width 144 | `th-firm-setup-number-sequences-start` | — | — |
| "Last Issued Number" | `LastIssuedNumber` | `align:"right"`, width 176 | `th-firm-setup-number-sequences-last` | — | — |
| "Next Number" | tính | `align:"right"`, width 144 | `th-firm-setup-number-sequences-next` | — | BR-FIRM-14 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| bấm cả hàng / ⋯ "Edit" (`firm-setup-number-sequences-btn-edit`) | luôn | `?dialog=firm-setup-number-sequence&id=<nsq>` | — |
| ⋯ "History" (`firm-setup-number-sequences-btn-history`) | trang chỉ ADMIN | `openWith({ entity: "NumberSequence", record: id })` của `firm-setup-history` | — |
**Rỗng / lỗi / chỉ xem:** không có trạng thái rỗng.

## /firm-setup/number-sequences?dialog=firm-setup-number-sequence — `page-firm-setup-number-sequence` (dialog trên /firm-setup/number-sequences) · nguồn entity:NumberSequence
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** nhập hoặc sửa số bắt đầu của một dãy chưa cấp số (REQ-FIRM-07). **Phải thấy ngay:** tên dãy (chỉ đọc), số bắt đầu, số đã cấp. **Trạng thái màn:** thiếu `&id` → dãy đầu tiên (`nsq-0001`); dãy đã cấp số → "Start Number" mờ với `description = msg("MSG_FIRM_E08")`, "Save" không ghi gì và báo `toast.error(msg("MSG_FIRM_E08"))`. **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm — (dãy không xoá). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="md"` slug `firm-setup-number-sequence`, title "Edit Number Sequence".

**File:** `src/pages/firm-setup-number-sequences/ui/number-sequence-dialog.tsx`.
**Dữ liệu:** `getNumberSequence(id)`.
**Trường** (tiền tố `number-sequence`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Sequence" | `SequenceCode` | `ReadOnlyField` (span 6) | `input-number-sequence-code` | — (chỉ đọc) | — |
| "Last Issued Number" | `LastIssuedNumber` | `ReadOnlyField` (span 3) | `input-number-sequence-last` | — (chỉ đọc) | — |
| "Start Number" | `StartNumber` | `NumberField` nguyên (span 3) | `input-number-sequence-start` | Không | VAL-FIRM-10: nguyên ≥ 1 → MSG_FIRM_E14 (miền 6); đã cấp số → MSG_FIRM_E08 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-number-sequence-btn-save`) | luôn | `updateNumberSequence`, `logAudit({ entity: "NumberSequence", recordId: id, action: "Updated", field: "StartNumber", oldValue, newValue, userId })` | toast "Start number saved"; MSG_FIRM_E14, E08 |
| "Cancel" (`firm-setup-number-sequence-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/surcharge — `page-firm-setup-surcharge` (trang) · nguồn entity:SurchargeCalc
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** khai các bậc tiền phạt và mức Victim Fine Surcharge để cases tính surcharge (REQ-FIRM-09); ROLE-STAFF và ROLE-ADMIN.
- **Phải thấy ngay:** khoảng tiền phạt (`LowerRange` đến `UpperRange`, trống là không giới hạn), số cố định hoặc phần trăm, trạng thái.
- **Trạng thái màn:** theo mẫu (STAFF không có tab "Deleted" và không có ⋯ "History"); khe hở giữa hai bậc được phép (EC-FIRM-03), không báo.
- **Nút:** chính ["New Tier"] · phụ — · hàng ⋯ ["Edit", "Deactivate"/"Activate", "History" (ADMIN)] · nguy hiểm — · mờ —.
- **Chế độ:** —
- **Bố cục:** mẫu danh sách; title "Surcharge"; không có ô tìm (cột toàn số); sắp mặc định `LowerRange` tăng.

**File:** `app/firm-setup/surcharge/page.tsx` (re-export) · `src/pages/firm-setup-surcharge/index.tsx` · `ui/surcharge-tier-dialog.tsx`.
**Dữ liệu:** `useSurchargeCalcs()`.
**Trường**
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", ("Deleted" chỉ ADMIN) | `firm-setup-surcharge-tabs` | — | — |
| "Lower Range" | `LowerRange` | `MoneyCell`, `align:"right"`, cột 1 `Link`, width 144 | `th-firm-setup-surcharge-lower` | — | — |
| "Upper Range" | `UpperRange` | `MoneyCell` hoặc "No limit", `align:"right"`, width 144 | `th-firm-setup-surcharge-upper` | — | BR-FIRM-18 |
| "Set Amount" | `SetAmount` | `MoneyCell`, `align:"right"`, trống khi dùng phần trăm | `th-firm-setup-surcharge-set-amount` | — | — |
| "Percent" | `PercentAmount` | `12.5%`, `align:"right"`, trống khi dùng số cố định | `th-firm-setup-surcharge-percent` | — | — |
| "Status" | `ynIsActive` | `ActiveBadge`, width 112 | `th-firm-setup-surcharge-status` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New Tier" (`firm-setup-surcharge-btn-new`) | luôn | `?dialog=firm-setup-surcharge-tier` | — |
| ⋯ "Edit", "Deactivate"/"Activate", "History" (`firm-setup-surcharge-btn-edit|toggle|history`) | "History" `isHidden` với STAFF; "Activate" `isDisabled` khi bật lại làm chồng bậc đang hoạt động, `disabledReason` `msg("MSG_FIRM_E12")` | khoảng ngày không đổi | MSG_FIRM_E12 |
**Rỗng / lỗi / chỉ xem:** "No surcharge tiers yet."

## /firm-setup/surcharge?dialog=firm-setup-surcharge-tier — `page-firm-setup-surcharge-tier` (dialog trên /firm-setup/surcharge) · nguồn entity:SurchargeCalc
**Thiết kế** `[ĐỀ XUẤT]` — **Mục đích:** thêm/sửa một bậc (REQ-FIRM-09). **Phải thấy ngay:** khoảng, số cố định hoặc phần trăm. **Trạng thái màn:** nhập cả hai hoặc không nhập ô nào trong "Set Amount"/"Percent Amount (%)" → MSG_FIRM_E11; khoảng chồng bậc đang hoạt động khác (kể cả chung đầu mút) → MSG_FIRM_E12. **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa, cả hai vai). **Chế độ:** sửa liền trong dialog. **Bố cục:** `FormDialog size="md"` slug `firm-setup-surcharge-tier`, title "New Tier"/"Edit Tier".

**File:** `src/pages/firm-setup-surcharge/ui/surcharge-tier-dialog.tsx`.
**Dữ liệu:** `getSurchargeCalc(id)`; kiểm chồng bậc so các bậc `ynIsActive && !ynDeleted` khác, `UpperRange` trống = vô cùng; "có" = khác rỗng, kể cả 0.
**Trường** (tiền tố `surcharge`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Lower Range" | `LowerRange` | `NumberField formatOptions={CAD}` (span 3) | `input-surcharge-lower` | Có | VAL-FIRM-11: ≥ 0 và ≤ `UpperRange` → MSG_FIRM_E14 (miền 5) |
| "Upper Range" | `UpperRange` | `NumberField formatOptions={CAD}` (span 3), `description` "Leave empty for no upper limit." | `input-surcharge-upper` | Không | VAL-FIRM-11 |
| "Set Amount" | `SetAmount` | `NumberField formatOptions={CAD}` (span 3) | `input-surcharge-set-amount` | Một trong hai | BR-FIRM-19 → MSG_FIRM_E11; ≥ 0 → MSG_FIRM_E14 |
| "Percent Amount (%)" | `PercentAmount` | `NumberField` (span 3) | `input-surcharge-percent` | Một trong hai | BR-FIRM-19; 0 đến 100 → MSG_FIRM_E14 (miền 1) |
| "Active" | `ynIsActive` | `Checkbox` | `input-surcharge-active` | Không | BR-FIRM-20 khi bật lại |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-surcharge-tier-btn-save`) | luôn | theo "Mẫu dialog"; audit mọi trường đổi | toast "Tier saved"; MSG_FIRM_E11, E12, E14 |
| "Delete" (`firm-setup-surcharge-tier-btn-delete`) | chỉ khi sửa | `ReasonDialog` rồi xoá mềm | toast "Tier deleted"; MSG_GLOBAL_E13 |
| "Cancel" (`firm-setup-surcharge-tier-btn-cancel`) | luôn | đóng | — |
**Rỗng / lỗi / chỉ xem:** như trên.

## /firm-setup/catalogs — `page-firm-setup-catalogs` (trang) · nguồn entity:Court
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** một màn danh mục chung để duy trì 26 danh mục nghiệp vụ của REQ-FIRM-08 (Court, Icon, Officer, …); ROLE-STAFF và ROLE-ADMIN. `?catalog=<tên>` chọn danh mục (mặc định `court`); `?catalog=agent-company` là đích của nút "Agent Companies" bên subcontracting.
- **Phải thấy ngay:** ô "Catalog", bảng của danh mục đang chọn (cột theo bảng cấu hình), tab trạng thái có số đếm.
- **Trạng thái màn:** theo mẫu; Officer dùng "Active"/"Retired" (`ynRetired`); Agent bị tắt theo `AgentStatus`; STAFF không có tab "Deleted" và ⋯ "History".
- **Nút:** chính ["New {Singular}"] (đổi theo danh mục, ví dụ "New Court") · phụ — · hàng ⋯ ["Edit", "Deactivate"/"Activate" (hoặc "Retire"/"Reinstate" cho Officer), "Notes" (chỉ Court), "History" (ADMIN)] · nguy hiểm — · mờ — (toast).
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader` (title "Catalogs", `children` = `ComboBox` "Catalog") · `SetupNav` · `DataTable fillHeight` (aria-label = tên danh mục) với `StatusTabs` + ô tìm.

**File:** `app/firm-setup/catalogs/page.tsx` (re-export) · `src/pages/firm-setup-catalogs/index.tsx` · `ui/catalog-item-dialog.tsx`, `ui/court-note-dialog.tsx` (hai khối kế) · `features/firm-setup-core/model/catalogs.ts`.
**Dữ liệu:** `CATALOGS` là mảng `{ slug, title, singular, entityName, useRows, create, update, nameKey, columns, fields }` (mỗi mục một dòng trong bảng cấu hình dưới); trang chọn danh mục theo `?catalog` (không hợp lệ → `court`) và gọi `useRows()`. Nhóm hiển thị của ô "Catalog" theo thứ tự bảng. Trạng thái: `Active` = `ynIsActive` (Officer: `!ynRetired`; Agent: `fkAgentStatusID` trống hoặc `AgentStatus.ynIsAgentActive`); "Inactive" ngược lại; "Deleted" = `ynDeleted`. Mỗi danh mục dùng hook `use<…>` của slice cùng tên (xem bảng "Entities dùng").
Bảng cấu hình danh mục (cột đầu là cột tên, luôn là `Link` mở dialog; cột "Status" cuối luôn có). Trường dialog: nhãn → trường (`*` bắt buộc):
| `catalog` | Title / Singular | Cột bảng (ngoài "Status") | Trường dialog (nhãn → trường) |
|---|---|---|---|
| `court` | Courts / Court | "Court Name", "City", "ICON", "Fax", "Template" | xem khối dialog (nhiều nhóm, tab) |
| `icon` | Icons / Icon | "ICON" | "ICON"* → `ICON` |
| `officer` | Officers / Officer | "Name" (`LastName, FirstName`), "Badge #" (Mono), "Division #" | "First Name" → `FirstName`; "Last Name"* → `LastName`; "Badge #"* → `BadgeNumber`; "Division #" → `DivisionNumber`; "ICON Number" → `iconnumber`; "Comments" (multiline) → `comments`; "Retired" Checkbox → `ynRetired` (thay "Active") |
| `prosecutor` | Prosecutors / Prosecutor | "Prosecutor" | "Prosecutor"* → `Description` |
| `agent` | Agents / Agent | "Name", "Company", "Cell", "Agent Status" | "Name"* → `Name`; "Company" (text, ẩn khi có "Agent Company") → `Company`; "Agent Company" ComboBox → `fkCompanyID`; "Home Address" (multiline) → `FullHomeAddress`; "Cell" → `Cel`; "Agent Status" Select → `fkAgentStatusID` |
| `agent-company` | Agent Companies / Agent Company | "Company Name", "City", "Email", "Fax", "Primary Contact" | "Company Name"* → `CompanyName`; "Address" → `Address`; "Address 2" → `Address2`; "City" → `City`; "Province" → `Province`; "Postal Code" → `Postal`; "Email" → `Email`; "Fax" → `Fax`; "Primary Contact" Select (Agent của công ty này, để trống được khi tạo) → `fkPrimaryContact`; "Available Courts" MultiSelect → các dòng `AgentCourt` của công ty (xem dưới) |
| `agent-status` | Agent Statuses / Agent Status | "Description", "Counts as Active Agent" | "Description"* → `Description`; "Counts as Active Agent" Checkbox → `ynIsAgentActive` |
| `billing-company` | Billing Companies / Billing Company | "Company Name", "Contact Name", "Phone" | "Company Name"* → `CompanyName`; "Address" (multiline) → `CompanyAddress`; "Contact Name" → `ContactName`; "Phone" → `Phone`; "Ext" → `Ext`; "Fax" → `Fax`; "CVOR Number" → `CVORNumber`; "Notes" (multiline) → `Notes`. **Mọi thay đổi ghi audit** (BR-FIRM-23) |
| `offense-section` | Offence Sections / Offence Section | "Section Number", "Short Form", "Points", "CVOR Points", "Act" | "Section Number"* → `SectionNumber`; "Short Form" → `ShortForm`; "Points" (0 đến 99) → `Points`; "CVOR Points" (0 đến 99) → `CVORPoints`; "Act" Select (`useOffenseSectionActs`) → `fkOffenceSectionActID`; "Field Group" Select "Speeding"/"Weight"/"None" → `FieldGroupCode` |
| `offense-wording` | Offence Wordings / Offence Wording | "Offence Section", "Description" | "Offence Section"* Select (F5 của `useOffenseSections`) → `fkOffenseID`; "Description"* (multiline) → `Description` |
| `offense-section-act` | Offence Acts / Offence Act | "Act Name" | "Act Name"* → `ActName` |
| `disposition` | Dispositions / Disposition | "Description", "System Code" | "Description"* → `Description`; "System Code" `ReadOnlyField` (khi có) |
| `ticket-type` | Ticket Types / Ticket Type | "Description", "System Code" | như `disposition` |
| `interpreteur` | Interpreter Languages / Interpreter Language | "Language" | "Language"* → `Language` |
| `source` | Sources / Source | "Source", "System Code" | "Source"* → `Source`; "System Code" chỉ đọc |
| `gender` | Genders / Gender | "Gender", "System Code" | "Gender"* → `Gender`; "System Code" chỉ đọc |
| `licence-type` | Licence Types / Licence Type | "Description" | "Description"* → `Description` |
| `contact-method` | Contact Methods / Contact Method | "Description", "System Code" | "Description"* → `Description`; "System Code" chỉ đọc |
| `document-type` | Document Types / Document Type | "Document Type", "System Code" | "Document Type"* → `DocumentType`; "System Code" chỉ đọc |
| `probation` | Probations / Probation | "Probation" | "Probation"* → `ProbationDesc` |
| `client-instruction` | Client Instructions / Client Instruction | "Instruction" | "Instruction"* → `Instruction` |
| `motion-reason` | Motion Reasons / Motion Reason | "Reason", "Short Form" | "Reason"* → `Reason`; "Short Form" → `ShortForm` |
| `reopen-reason` | Reopening Reasons / Reopening Reason | "Reason" | "Reason"* → `Reason` |
| `appeal-grounds` | Appeal Grounds / Appeal Ground | "Appeal Grounds" | "Appeal Grounds"* → `AppealGrounds` |
| `appeal-other` | Appeal Other Items / Appeal Item | "Appeal Other" | "Appeal Other"* → `AppealOther` |
| `appeal-relief` | Appeal Relief / Appeal Relief Item | "Appeal Relief" | "Appeal Relief"* → `AppealRelief` |
Mọi danh mục (trừ Officer, AgentStatus ngoài `ynIsAgentActive`) có thêm "Active" Checkbox → `ynIsActive` ở cuối dialog; mục có `SystemCode` theo F2 (chỉ sửa nhãn).
**Trường** (của trang)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Catalog" | chọn danh mục | `ComboBox` option = `title` của 26 danh mục (trong `PageHeader.children`, width 280) | `input-firm-setup-catalogs-catalog` | Có | đổi → `router.replace("?catalog=<slug>")` |
| "Search" | ô tìm | `DataTable.search`, khớp mọi cột chữ | `input-firm-setup-catalogs-search` | — | — |
| "Status" | lọc | `StatusTabs`: "All", "Active", "Inactive", ("Deleted" chỉ ADMIN) | `firm-setup-catalogs-tabs` | — | — |
Cột bảng theo bảng cấu hình (nhãn cột = chữ trong cột "Cột bảng"; `th-firm-setup-catalogs-<kebab nhãn>`); hàng `data-row="catalog-item" data-catalog data-id`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "New {Singular}" (`firm-setup-catalogs-btn-new`) | luôn | `?catalog=<slug>&dialog=firm-setup-catalog-item` | — |
| ⋯ "Edit" (`firm-setup-catalogs-btn-edit`) | luôn | `?catalog=<slug>&dialog=firm-setup-catalog-item&id=<id>` | — |
| ⋯ "Deactivate"/"Activate" (`firm-setup-catalogs-btn-toggle`; Officer "Retire"/"Reinstate") | `isDisabled` theo F2 (`disabledReason`: AgentCompany mặc định `msg("MSG_FIRM_E05")`; mục có mã hệ thống `msg("MSG_GLOBAL_E28")`) | đổi trạng thái; `logAudit` ("Deactivated"/"Reactivated") | toast "<Singular> deactivated"/"activated" |
| ⋯ "Notes" (`firm-setup-catalogs-btn-notes`) | chỉ danh mục Court | `?catalog=court&dialog=firm-setup-catalog-item&id=<id>&tab=notes` | — |
| ⋯ "History" (`firm-setup-catalogs-btn-history`) | `isHidden` với ROLE-STAFF (rbac) | `openWith({ entity: <entityName>, record: id })` của `firm-setup-history` | — |
**Rỗng / lỗi / chỉ xem:** `No <title thường> yet.` + nút `secondary` "New {Singular}"; lọc/tìm không ra: `No <title thường> matches "{query}".`

## /firm-setup/catalogs?dialog=firm-setup-catalog-item — `page-firm-setup-catalog-item` (dialog trên /firm-setup/catalogs) · nguồn entity:Court
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** thêm/sửa một mục của danh mục đang chọn (REQ-FIRM-08). Dòng PROTOTYPE-PLAN mô tả bản **Court** (thực thể đại diện, nhiều trường nhất); các danh mục khác dùng cùng dialog với trường ở bảng cấu hình.
- **Phải thấy ngay:** với Court: ba tab "Details", "Notes", "Available Companies".
- **Trạng thái màn:** thiếu `&catalog` → `court`; không có `&id` = tạo (Court: `Province` mặc định "ON", `Appeal Province` mặc định "ON", "Active" chọn sẵn); có `&id` = sửa; `&tab=notes|companies` mở sẵn tab (chỉ Court). Mục có mã hệ thống: chỉ sửa nhãn, "Active" và Delete mờ `msg("MSG_GLOBAL_E28")`. Tên trùng mục hoạt động khác (F4) → hộp `ConfirmDialog` MSG_FIRM_W01 "Save anyway". Danh mục con có cha đã tắt: option cha hiện kèm " (inactive)" (F5).
- **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa; mờ khi đã dùng `msg("MSG_GLOBAL_E24")`, có mã hệ thống `msg("MSG_GLOBAL_E28")`, AgentCompany mặc định `msg("MSG_FIRM_E05")`, cha còn con `msg("MSG_GLOBAL_E24")`) · ở tab "Notes" thêm nút `secondary` "Add Note".
- **Chế độ:** sửa liền trong dialog.
- **Bố cục:** `FormDialog size="lg"` slug `firm-setup-catalog-item`, title "New {Singular}"/"Edit {Singular}". Court: `Tabs` (kiểu mặc định, testid `firm-setup-catalog-item-tab-details|notes|companies`) với panel "Details" = năm `FormSection` ("Court", "Appeal address", "MTO", "Part 1", "Part 3"), panel "Notes" = bảng ghi chú, panel "Available Companies" = `MultiSelect`. Các danh mục khác: một `FormSection` không tiêu đề (các trường theo bảng cấu hình, lưới 6 cột; ô tên span 6 hoặc 4).

**File:** `src/pages/firm-setup-catalogs/ui/catalog-item-dialog.tsx` (dựng ô từ cấu hình `CATALOGS[].fields`; phần Court, Agent Company viết riêng trong cùng file hoặc `ui/court-form.tsx`).
**Dữ liệu:** `get<Entity>(id)`; Court: ICON options = F5 của `useIcons()`; ghi chú = `useCourtNotes()` của court, `!ynDeleted`, mới nhất trước (`DateEntered`); "Available Companies" = `useAgentCompanies()` hoạt động chưa xoá (F5) và các dòng `useAgentCourts()` `fkCourtID === court.id && !ynDeleted`; Save: thêm `AgentCourt` cho công ty mới chọn (không trùng cặp chưa xoá), xoá mềm dòng bỏ chọn (`logAudit({ entity: "AgentCourt", recordId: id, action: "Soft-deleted", userId })`). Agent Company: "Available Courts" tương tự theo `fkCompanyID`.
**Trường** (tiền tố `catalog-item`; ô tên luôn `input-catalog-item-name`; ô khác `input-catalog-item-<kebab trường>`; Select `select-catalog-item-<…>`) — **Court**, thứ tự theo `data.md`:
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| (nhóm "Court") "Court Name" | `CourtName` | `TextField` (span 4) | `input-catalog-item-name` | Có | VAL-FIRM-17 → MSG_GLOBAL_E13; BR-FIRM-07 trùng → W01 |
| "ICON" | `fkIconID` | `Select` (span 2) | `select-catalog-item-icon` | Có | VAL-FIRM-17 |
| "Address 1" | `Address1` | `TextField` (span 3) | `input-catalog-item-address1` | Có | VAL-FIRM-17 |
| "Address 2" | `Address2` | `TextField` (span 3) | `input-catalog-item-address2` | Không | — |
| "City" | `City` | `TextField` (span 2) | `input-catalog-item-city` | Có | VAL-FIRM-17 |
| "Province" | `fkProvinceID` | `TextField` (span 1), mặc định "ON" | `input-catalog-item-province` | Không | BR-FIRM-30 (ô chữ) |
| "Postal Code" | `PostalCode` | `TextField` (span 1) | `input-catalog-item-postal-code` | Không | VAL-FIRM-17 → E31 |
| "Region" | `Region` | `TextField` (span 2) | `input-catalog-item-region` | Không | — |
| "Fax" | `Fax` | `TextField type="tel"` (span 2) | `input-catalog-item-fax` | Không | VAL-FIRM-17 → E31 |
| "Court Travel Amount" | `CourtTravelAmount` | `NumberField formatOptions={CAD}` (span 2) | `input-catalog-item-travel-amount` | Không | VAL-FIRM-16: ≥ 0 → MSG_FIRM_E14 (miền 5) |
| "Fine Website" | `FineWebsite` | `TextField` (span 4) | `input-catalog-item-fine-website` | Không | — |
| "Template" | `TemplateCode` | `Select` "None", "Toronto", "York" (span 2) | `select-catalog-item-template` | Không | D-FIRM-66 |
| "Default Filing Form" | `DefaultFilingForm` | `Select` "None", "NIA", "Form 3", "Form 4" (span 2) | `select-catalog-item-filing-form` | Không | D-FIRM-78 |
| (nhóm "Appeal address") "Appeal Address 1", "Appeal Address 2", "Appeal City", "Appeal Province" (mặc định "ON"), "Appeal Postal Code" | `AppealAddress1`, `AppealAddress2`, `AppealCity`, `AppealfkProvinceID`, `AppealPostalCode` | `TextField` (span 3,3,2,1,1) | `input-catalog-item-appeal-address1`, `-address2`, `-city`, `-province`, `-postal-code` | Không | Postal → E31 |
| (nhóm "MTO") "MTO Contact", "MTO Phone", "MTO Fax", "MTO Email" | `MTOContact`, `MTOPhone`, `MTOFax`, `MTOEmail` | `TextField` (span 3 mỗi ô; phone/fax `type="tel"`, email `type="email"`) | `input-catalog-item-mto-contact`, `-phone`, `-fax`, `-email` | Không | VAL-FIRM-17 → E31 |
| (nhóm "Part 1") "Part 1 Contact", "Part 1 Address", "Part 1 City", "Part 1 Province", "Part 1 Postal Code", "Part 1 Phone", "Part 1 Fax", "Part 1 Email" | `Part1Contact` … `Part1Email` | `TextField` (span 3,3,2,1,1,2,2,2,… lưới 6) | `input-catalog-item-part1-contact`, `-address`, `-city`, `-province`, `-postal`, `-phone`, `-fax`, `-email` | Không | Postal/Phone/Fax/Email → E31 |
| (nhóm "Part 3") "Part 3 Contact" … "Part 3 Email" | `Part3Contact` … `Part3Email` | như Part 1 | `input-catalog-item-part3-contact`, `-address`, `-city`, `-province`, `-postal`, `-phone`, `-fax`, `-email` | Không | như Part 1 |
| "Active" | `ynIsActive` | `Checkbox` | `input-catalog-item-active` | Không | BR-FIRM-06 |
| (tab "Notes") bảng "Notes" | `CourtNote` | `DataTable aria-label="Notes"`, cột "Note" (`wrap`), "Entered By", "Date Entered"; ⋯ hàng "Edit" **chỉ ADMIN** | `tbl-catalog-item-notes` | — | BR-FIRM-34 |
| (tab "Available Companies") "Available Companies" | `AgentCourt` | `MultiSelect` options = AgentCompany | `select-catalog-item-available-companies` | Không | D-FIRM-81; cùng bảng nối với màn Agent Company |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-catalog-item-btn-save`) | luôn | theo "Mẫu dialog" (F4 cảnh báo trùng tên) | toast "<Singular> saved"; MSG_GLOBAL_E13, E31, FIRM_E14, W01 |
| "Delete" (`firm-setup-catalog-item-btn-delete`) | chỉ khi sửa; mờ như "Thiết kế" | `ReasonDialog`; xoá mềm; ghi audit "Soft-deleted" | toast "<Singular> deleted"; MSG_GLOBAL_E24, E28, E13, FIRM_E05 |
| "Cancel" (`firm-setup-catalog-item-btn-cancel`) | luôn | đóng, bỏ `catalog` giữ nguyên | — |
| "Add Note" (`firm-setup-catalog-item-btn-add-note`) | tab "Notes"; mờ khi đang tạo Court (lý do "Save the court first to add notes.") | điều hướng | `?dialog=firm-setup-court-note&court=<id>` |
**Rỗng / lỗi / chỉ xem:** Notes rỗng → "No notes for this court yet."

## /firm-setup/catalogs?dialog=firm-setup-court-note — `page-firm-setup-court-note` (dialog trên /firm-setup/catalogs) · nguồn entity:CourtNote
**Thiết kế** `[ĐỀ XUẤT]`
- **Mục đích:** thêm một ghi chú của Court (ROLE-STAFF và ROLE-ADMIN); ROLE-ADMIN sửa hoặc xoá mềm ghi chú đã có (REQ-FIRM-16, BR-FIRM-34).
- **Phải thấy ngay:** nội dung ghi chú; khi sửa: người viết và ngày giờ (chỉ đọc).
- **Trạng thái màn:** không `&note` = thêm mới (ai cũng thấy); có `&note` = sửa, **chỉ ROLE-ADMIN** (STAFF vào URL này thì `router.replace` về `?dialog=firm-setup-catalog-item&catalog=court&id=<court>&tab=notes`); thiếu `&court` → `crt-0001`.
- **Nút:** chính ["Save"] · phụ ["Cancel"] · nguy hiểm ["Delete"] (chỉ khi sửa, chỉ ADMIN; xoá mềm không cần lý do) · mờ —.
- **Chế độ:** sửa liền trong dialog.
- **Bố cục:** `FormDialog size="md"` slug `firm-setup-court-note`, title "Add Note"/"Edit Note" · một ô "Note" · khi sửa thêm hai `ReadOnlyField` "Entered By", "Date Entered".

**File:** `src/pages/firm-setup-catalogs/ui/court-note-dialog.tsx`.
**Dữ liệu:** `getCourtNote(note)`; thêm: `createCourtNote({ fkCourtID, NoteText, fkUserID: user.id, DateEntered: bây giờ, ynDeleted: false })`; sửa: `updateCourtNote(id, { NoteText })` + `logAudit({ entity: "CourtNote", recordId: id, action: "Updated", field: "NoteText", oldValue: <nội dung cũ>, newValue, userId })`; xoá mềm: `update({ynDeleted:true})` + `logAudit({ entity: "CourtNote", recordId: id, action: "Soft-deleted", oldValue: <nội dung cũ>, userId })`. Sau Save/Cancel/Delete: `router.replace("?dialog=firm-setup-catalog-item&catalog=court&id=<court>&tab=notes")`.
**Trường** (tiền tố `court-note`)
| Nhãn UI | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Note" | `NoteText` | `TextField multiline rows={5}` (span 6) | `input-court-note-text` | Có | VAL-FIRM-21: không rỗng và không chỉ khoảng trắng → MSG_GLOBAL_E13 |
| "Entered By" | `fkUserID` | `ReadOnlyField` (span 3), chỉ khi sửa | `input-court-note-user` | — (chỉ đọc) | BR-FIRM-34 |
| "Date Entered" | `DateEntered` | `ReadOnlyField` (span 3), chỉ khi sửa | `input-court-note-date` | — (chỉ đọc) | BR-FIRM-34 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`firm-setup-court-note-btn-save`) | luôn | thêm hoặc sửa như "Dữ liệu" | toast "Note saved"; MSG_GLOBAL_E13 |
| "Delete" (`firm-setup-court-note-btn-delete`) | chỉ khi sửa, chỉ ADMIN | `ConfirmDialog` `dlg-court-note-delete` (tone danger, "Delete this note?", nút "Delete"); xác nhận → xoá mềm | toast "Note deleted" |
| "Cancel" (`firm-setup-court-note-btn-cancel`) | luôn | quay về tab Notes của court | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## Trang đầu
Không có (`specs/overview.md` §Trang đầu theo vai không giao khối nào cho firm-setup).

## Tìm toàn cục
Không có.

## Đợt 1
`/firm-setup` và `/firm-setup?dialog=firm-setup-user`. Dựng trước hai trang này cùng `features/firm-setup-core` (`SetupNav`, `AdminOnly`, `HistoryUrlDialog`, `lifecycle.ts`; `ReasonDialog`, `HistoryDialog` lấy từ `@/shared/ui`) và chờ người dùng duyệt ảnh; các trang còn lại dùng lại đúng mẫu.

## Đề xuất cho spec
1. Module không có SCR cho các màn danh mục và cấu hình: toàn bộ nhãn, cột, bố cục của 19 khối `entity:<X>` là `[ĐỀ XUẤT]` suy từ `data.md`.
2. `/firm-setup/catalogs`: chọn danh mục bằng ô "Catalog" (ComboBox) trong tiêu đề thay vì danh sách bên trái (26 danh mục; giữ bố cục danh sách thống nhất).
3. Điều hướng giữa các trang quản trị bằng thanh `SetupNav` (menu chính chỉ có một mục "Firm Setup", ruling R18) — spec chưa mô tả; tạm: thanh liên kết ngang dưới tiêu đề.
4. REQ-FIRM-08 nói liên kết AgentCourt sửa "ở màn Agent (theo AgentCompany)": tạm: ô "Available Courts" nằm ở dialog Agent Company, ô "Available Companies" ở dialog Court (cùng bảng nối).
5. Cách xoá mềm: nút "Delete" của `FormFooter` trong dialog sửa (hộp lý do `ReasonDialog`); "Deactivate"/"Activate" làm ở ⋯ của hàng, mục mờ kèm lý do theo BR khi bị chặn.
6. `/login` hiện chú thích demo "Prototype: password OtdDemo!2026, code 123456." (mật khẩu/mã giả cho mock, không có trong spec).
7. Mở `?dialog=firm-setup-history` không tham số: mặc định `entity=ProgramSettings&record=pgs-0001`; `?dialog=firm-setup-catalog-item` không tham số: danh mục `court`, tạo mới; `?dialog=firm-setup-court-note` không tham số: court `crt-0001`.
8. Nhãn nhiều trường ProgramSettings (ví dụ "Signer Name" cho `11BDefaultAgentName`, "Greet by first name on non-engagement letters" cho `ynPaoloLetterStyle`) là cách đọc `[ĐỀ XUẤT]` của chú thích trong `data.md`; cần khách xác nhận cách gọi.
