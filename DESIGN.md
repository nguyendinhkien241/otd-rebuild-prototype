# DESIGN.md — OTD Legal (v4)

Nguồn sự thật về giao diện cho plugin `build-frontend`. Dòng gắn `[ĐỀ XUẤT — khách chưa nói]` là đề xuất, đổi được khi khách nói. `DESIGN.md` thắng tasteskill và mọi mặc định của plugin khi trái nhau.

## 1. Nguồn

- Khách gửi: logo OTD (`public/logo-dark-text.png`, `public/logo-light-text.png`, `public/favicon.png`). Màu đo từ logo: xanh lá `#2bb24c`, vàng `#f8ef22`, đỏ `#ec1f27`. Không có style guide.
- Người dùng (2026-11-17) chưa ưng bản trước ở bốn mặt, dùng làm tiêu chí loại:
  - chữ 13px, hàng bảng 30px, khung viền lồng nhau;
  - đỏ làm màu chủ đạo, font Sora;
  - luồng giữa các màn không tự nhiên;
  - các trang không đồng đều.
- Hướng đã chọn ở bước khảo sát (◆2, 2026-11-18): **B "Ink Ledger"** cho hệ thiết kế, danh sách, form và kit. Riêng **bố cục trang tổng quan lấy theo C "Focused Workspace"**, thị giác vẫn theo B.
  - Ba hướng khảo sát: A "Calm Green", B "Ink Ledger", C "Focused Workspace". Ảnh và ghi chú ở `design-explore/{A,B,C}/`, trang so sánh ở `design-explore/index.html`.
  - Code tham chiếu (không commit, còn trên đĩa): nền `design-explore/B/src/{styles,shared/ui,widgets/app-shell}`, bố cục tổng quan `design-explore/C/src/pages/cases-detail/`.
- **Khảo sát lại v5 (2026-11-19):** người dùng chê bản v4 gần đen trắng là "đơn điệu, không có điểm nhấn"; Today vốn là dashboard mà chỉ là danh sách; Firm Setup chỉ là bảng. Dựng thử 3 hướng trên Today, Firm Setup, Payments: A "Brand Green Ledger", B "Dark Rail Command", C "Warm Workspace" (ảnh và ghi chú ở `docs/goi6-prototype/v5/huong-thu/{A,B,C}/` của workspace, trang so sánh `huong-thu/index.html`; code ở nhánh `explore-v5-{A,B,C}` của repo prototype). Người dùng chọn **trộn**: hệ thị giác, app shell, danh sách, Payments theo **A**; bố cục Today theo **C**; bố cục Firm Setup (menu con dọc + checklist) theo **B**; thị giác cả ba theo A.
- Design Read (v5): "Reading this as: internal case-management tool for law-office staff tracking money and court dates, keeping the ledger precision (hairlines, tabular numerals, tables without cards) and adding the OTD logo green as the one brand colour plus meaning-coded tints, so urgent work stands out and the dashboard reads as a dashboard." Dial: VARIANCE 4 · MOTION 2 · DENSITY 5.

## 2. Stack

Bỏ trống khối dưới thì dùng profile mặc định React Aria + FSD (`profiles/react-aria-fsd.json` của plugin). Chỉ ghi khoá muốn đổi.

```stack
profile: react-aria-fsd
```

Icon: `lucide-react`, `strokeWidth` 1.75 thống nhất. Font qua `next/font/google`.

## 3. Token

`src/styles/globals.css` là nguồn sự thật (`@theme`). Tên token theo nghĩa (bảng dưới), không theo tên mặc định của template:

| Vai trò | Token | Giá trị | Nguồn |
|---|---|---|---|
| Thương hiệu, chỉ dấu (vạch 2px mục menu đang mở, cột biểu đồ, đoạn thanh "Later"); **không cho chữ** (2,8:1) | `--color-brand` | `#2bb24c` (xanh logo) | v5 hướng A |
| Chính: nút primary, ô tích/switch/radio/ngày đã chọn, gạch chân tab đang chọn; hover, nhấn; chữ trên nền | `--color-primary`, `--color-primary-hover`, `--color-primary-pressed`, `--color-on-primary` | `#15803d` (chữ trắng 5,0:1), `#166534`, `#14532d`, `#ffffff` | v5 hướng A `[ĐỀ XUẤT — khách chưa nói]` |
| Chữ/icon xanh (mục menu đang mở, số tone brand), nền và viền nhạt | `--color-primary-fg`, `--color-primary-bg`, `--color-primary-line` | `#166534` (7,1:1), `#eef8f1`, `#cde9d5` | v5 hướng A |
| Nhấn phụ: **chỉ link chữ và vòng focus** | `--color-accent`, hover `--color-accent-hover` | `#2f5bd3`, `#2349b4` | giữ cobalt: bảng nhiều link, link xanh lá sẽ lẫn badge Open |
| Mực (chỉ bề mặt tối: tooltip, toast) | `--color-ink*`, `--color-on-ink*` | `#18181b`… | |
| Nền / bề mặt | `--color-paper` (nội dung), `--color-rail` (sidebar, ô chỉ đọc), `--color-hover` (hover hàng), `--color-subtle` (nền phụ) | `#ffffff`, `#fafafa`, `#f5f5f6`, `#efeff1` | |
| Chữ / chữ phụ | `--color-fg`, `--color-fg-2`, `--color-fg-muted` (nhãn, meta; 5,2:1), `--color-fg-faint` (chỉ trang trí, không cho chữ cần đọc) | `#18181b`, `#3f3f46`, `#6b6b75`, `#a1a1aa` | |
| Viền / ô nhập | `--color-line` (hairline), `--color-line-strong` (viền ô nhập), `--color-line-hover` | `#e6e6e9`, `#d4d4d8`, `#a1a1aa` | |
| Trạng thái | `--color-open*` (cùng họ xanh thương hiệu), `--color-closed*` (xám), `--color-danger*` (đỏ trầm: nợ > 0, lỗi, quá hạn, gấp), `--color-warning*` (vàng đất: cảnh báo, cần chú ý) | `#166534`/`#eef8f1`, `#52525b`/`#f2f2f3`, `#a8362f`/`#fbf3f2`, `#7a5810`/`#fbf7ea` | dùng đúng nghĩa |
| Nền chip số theo mức (`CountChip`, ô số) | `--color-danger-tint`, `--color-warning-tint`, `--color-open-tint` | `#f9e8e6`, `#f7efd6`, `#e3f3e7` | chữ cùng mức đạt AA |
| Chỉ dấu cảnh báo (vạch trên thẻ Today, đoạn "Due today"); **không cho chữ** | `--color-warning-mark` | `#d69e2e` | v5 |
| Vàng, đỏ logo | — | không có token | chỉ nằm trong ảnh logo; đỏ UI là `danger` |

Dark mode: không `[ĐỀ XUẤT — khách chưa nói]`. Token đã tách theo nghĩa nên thêm được sau.

## 4. Chữ, mật độ, bo góc, đổ bóng, chuyển động

| Mục | Giá trị |
|---|---|
| Font tiêu đề / thân / số | Geist / Geist / `tabular-nums` của Geist cho tiền và ngày; **Geist Mono chỉ cho mã định danh** người dùng dò từng ký tự (File #, Closed File #, POT #) |
| Cỡ chữ (token `text-*`) | caption 13 (chỉ nhãn cột, nhãn trường, chú thích) · body 14 · lead 15 · heading 18 · title 24 (tiêu đề trang) · metric 30 (số của dải tóm tắt) · display 36 |
| Hàng bảng / ô nhập và nút / mục menu | 40px (`--spacing-row`) / 36px (`--spacing-control`) / 32px |
| Lề | nội dung trang 32px hai bên; khoảng cách giữa các khối lớn 24–32px |
| Thang bo góc | 6px cho nút, ô nhập, menu, dialog, banner (`--radius-control`, `--radius-surface`); 4px cho badge và mục trong danh sách chọn (`--radius-badge`) |
| Đổ bóng | chỉ cho lớp nổi (popover, dialog, toast), nhuộm zinc (`--shadow-popover`, `--shadow-dialog`). Bề mặt trong trang không có bóng; thẻ viền 1px (nền `--color-paper`, viền `--color-line`, `--radius-surface`) chỉ ở: trang tổng quan thực thể (`Card`), thẻ Today (`TodayCard`), ô số (`StatTile`), khung checklist; danh sách và form nhóm bằng hairline và khoảng trắng, không thẻ |
| Chuyển động | thấp: chỉ transition hover/focus (≤ 150ms), `:active` nhích 1px; tôn trọng `prefers-reduced-motion` |
| Icon (v5) | có nghĩa, ở: mục menu, tiêu đề thẻ Today và ô số (trong ô 32px tô nhạt theo mức), dòng checklist, nút tạo ("+"). Không icon trong ô bảng hay nhãn trường |
| Màu theo mức (v5) | số đếm, số lớn, vạch của khối gấp tô theo mức: danger (quá hạn, thiếu hụt, trả lại), warning (cần làm, chưa nộp), brand (bình thường có việc), neutral (0). Số 0 luôn neutral |

## 5. Mẫu màn

Luật có số; `check` và vòng tự soi đối chiếu mục này.

- **CRUD:** thêm và sửa dùng dialog, trừ khi SCR ghi "(trang)". Dựng bằng `FormDialog` (gốc `dlg-<slug>`, mở được bằng `?dialog=<slug>` qua `useDialogParam("<slug>")`). Trên 12 trường thì chia nhóm theo spec, lưới 6 cột (ô rộng 2, 3 hoặc 6 cột tuỳ trường).
- **Danh sách:** DataTable của nền; ở 1440×900 thấy ≥ 15 dòng (≥ 12 khi trang có dải tóm tắt hoặc banner; ≥ 9 khi có cả dải tóm tắt, banner và `FilterBar`, vd Trust Accounting); bấm cả hàng mở chi tiết (hover cả hàng, con trỏ tay); hành động của hàng gom vào menu ⋯. Thực thể có trường trạng thái thì có tab (hoặc nút lọc) theo giá trị trạng thái, kèm số đếm. Cột: mã và tên (link), badge trạng thái, các trường tiền của thực thể (căn phải, `tabular-nums`, tô `--color-danger` khi còn nợ), ngày hạn gần nhất (tô `--color-danger` khi quá hạn). Trạng thái rỗng có câu gợi ý và nút tạo khi trang có quyền tạo. Chỉ dùng trường và trạng thái đã có trong entity hoặc SCR.
  - Ở dự án này:
    - bảng không nằm trong thẻ: một hairline dưới mỗi hàng;
    - tab trạng thái bên trái, ô tìm bên phải, cùng một hàng ngay trên bảng (`toolbarStart` / ô tìm của DataTable);
    - 25 dòng mỗi trang `[ĐỀ XUẤT — khách chưa nói]`;
    - trang danh sách truyền `fillHeight`;
    - ô tiền `MoneyCell`, ô ngày `DateCell`;
    - số đếm của tab trạng thái tô theo mức (`StatusTab.tone`): giá trị là hàng đợi cần xử lý (vd Undeposited, Unsent) = warning, giá trị xấu (Returned, Overdue, Bounced) = danger, còn lại neutral (v5).
  - **Dải tóm tắt trên danh sách** (v5): trang danh sách của module tiền có hàng đợi (Payments, Billing, Trust Accounting) đặt `StatStrip` cỡ `sm` (3–4 `StatTile`) ngay dưới `PageHeader`, trên tab: tổng tiền và số bản ghi của các trạng thái đã có; ô là hàng đợi cần xử lý có `emphasis` (tô nền mức). Bấm ô chọn tab tương ứng hoặc mở trang đích. Chỉ gộp số đã có (cộng `amount`, đếm), không viết lại công thức tiền. Danh sách khác không có dải này.
- **Bộ lọc** (một chỗ cho mỗi loại, mọi trang như nhau):
  - một ô lọc ngang hàng tab hoặc ô tìm (vd "Type", "Search by", "Sort By"): trong `toolbarStart` của DataTable, sau `StatusTabs`;
  - từ hai ô lọc trở lên (khoảng ngày, nhiều `Select`, hộp tích "… only"): trong `FilterBar`, một hàng riêng ngay trên DataTable (dưới `PageHeader` và `Banner`), mỗi ô rộng 256px, không thẻ;
  - chọn thực thể hoặc danh mục cho cả trang (tài khoản, tháng, danh mục): trong `PageHeader.children`; liên kết sang các hàng đợi cùng module (điều hướng, không phải lọc, vd ba hàng đợi của disclosure) cũng đặt ở đây.
- **Quyền:**
  - mục menu, nút và mục ⋯ mà vai không có quyền (rbac `X`) thì ẩn hẳn: không render nút, mục ⋯ dùng `isHidden`;
  - mục ⋯ vai có quyền nhưng bản ghi không ở trạng thái cho phép: mờ kèm lý do (`isDisabled` + `disabledReason` của `RowAction`), trừ khi SCR ghi rõ "ẩn" thì theo SCR;
  - mở thẳng URL trang mà vai không có quyền: `PageBody data-testid="page-<slug>"` + `PageHeader` chỉ có tiêu đề + `<NoAccess backHref backLabel />` (câu "You do not have access to this page." `[ĐỀ XUẤT — spec không có MSG]`, một nút secondary về trang đầu của module; module chỉ ADMIN về Today: "Back to Today", `/`);
  - ngoại lệ: Firm Setup chuyển hướng về `/firm-setup/catalogs` thay vì `NoAccess` (R18); `/firm-setup` (Overview) chỉ ADMIN, STAFF mở cũng bị chuyển hướng.
- **Hộp lý do, lịch sử, audit, PDF** (mỗi việc một cách):
  - thao tác phá dữ liệu cần lý do (void, xoá mềm có lý do, NSF, đảo, Cancel Request): `ReasonDialog` mở bằng state, `tone="danger"` khi phá dữ liệu; câu hỏi của spec đặt ở `message` qua `msg("MSG_…")`; không cần lý do thì `ConfirmDialog`. Không tự dựng hộp lý do bằng `FormDialog`;
  - nút hoặc mục ⋯ "History": `HistoryDialog` với `rows = historyRows(useAuditEntries(), { entity, recordIds, userName })` của `@/entities/audit-entry`; lịch sử nằm trong trang: `HistoryTable`;
  - ghi audit: `logAudit({ entity, recordId, action, field?, oldValue?, newValue?, reason?, userId })` của `@/entities/audit-entry`, ngay sau lệnh ghi nó mô tả;
  - mở PDF đã lưu: `openSnapshot(snapshotId)` của `@/entities/snap-shot` (toast "Opened <ReportName>", không thấy thì `MSG_GLOBAL_E14`).
- **Tiền:** số còn nợ (REQ-BIL-09), trust (sổ sách/khả dụng), CAP, phát hành invoice, dòng phí tự lập (REQ-BIL-03/04) và số đối chiếu chỉ tính qua `@/shared/lib/ticket-money`, `@/shared/lib/trust-balance`, `@/shared/lib/reconcile`; trang, widget, feature không viết lại các công thức đó. Công thức chỉ một màn dùng (vd CAP gồm HST khi nhập Fee, BR-CASE-44) được viết tại module, ghi nguồn BR. Chữ ký đầy đủ và ví dụ: `plan/_shared.md`.

  | Hàm | Trả | Nguồn |
  |---|---|---|
  | `feeOwing`, `costOwing`, `costPaid`, `feeAmount`, `isBeforeCap`, `isInvoiced` | số, cờ của một dòng | BR-BIL-17, REQ-BIL-09 |
  | `ticketOwing`, `ticketPaid`, `ticketWriteOff`, `ticketFee(fees, costs)` (người gọi lọc một ticket) | số | BR-BIL-17, REQ-BIL-09 |
  | `owingByTicket`, `caseMoney`, `caseIssuedTotal`, `invoiceTotal` (tự lọc) | `Map`, `{ feeTotal, inTrust, owing, beforeCap }`, số | REQ-BIL-09, D-GLOBAL-46, D-CASE-66, BR-BIL-09, BR-BIL-15 |
  | `roundHalfEven`, `lineTax`, `lineSubTotal`, `lineTaxRateFor` | số, thuế suất | CBR-14, BR-BIL-03, BR-FIRM-15 |
  | `capDiscount` | `{ id, DiscountAmount, Total, TaxReal }[]` | BR-BIL-09 |
  | `planInvoiceIssue` | bản ghi cần tạo, sửa hoặc lỗi MSG | BR-BIL-08, 10, 15, 21, REQ-BIL-06, 07 |
  | `planAutoBillLine`, `planAppearanceFee`, `appearanceFeeCode` | bản nháp `TicketBillable` hoặc lý do | REQ-BIL-03, 04, BR-BIL-01, 18, BR-CASE-13, CBR-22 |
  | `trustBalances`, `shortfallTickets`, `trustLiabilities` | `Map<ticket, { book, available, hasUnavailable }>`, danh sách, số | CBR-15, CBR-17, BR-TRU-04, REQ-TRU-12, 15, 28, BR-BNK-03 |
  | `reconcileDepositInputs` | `{ deposits, unfiledReceipts }` tại cuối tháng cho `computeReconcile` | BR-BNK-08 |
  | `receiptState`, `effectiveAmounts`, `entryCode`, `transferState`, `transferReversedOn` | trạng thái, `{ total, byTicket }` | BR-TRU-09, 10, 11, 13, 14, 18 |
  | `monthKey`, `monthStart`, `monthEnd`, `formatMonth`, `addMonths`, `isMonthEnded`, `nextMonthToReconcile`, `lastReconciledDate`, `monthsToReconcile`, `computeReconcile` | tháng, ngày, sáu số | BR-BNK-01…05, 07…09, 15, 19, REQ-BNK-09 |
- **Dialog cần thao tác của module khác** (ruling P19): dựng thành widget `src/widgets/<module>-<dialog>`, vì widget import được feature còn feature không import feature. Hàm tính dùng chung nằm ở `shared/lib`; hàm ghi dữ liệu dùng chung (`logAudit`, `openSnapshot`) nằm ở entity slice.
- **Dialog mở bằng URL:** `useDialogParam(slug, { clear: [...] })`; `clear` liệt kê mọi tham số riêng của dialog (`ticket`, `task`, `line`, `entry`…). Đóng bỏ `dialog` và các tham số đó, giữ tham số của trang (`edit`, `tab`, `case`, `account`, `month`). Mở kèm tham số bằng `openWith({ ticket: id })`.
- **Tổng quan thực thể** (trang chi tiết một bản ghi của thực thể chính), bố cục theo hướng C, xếp dọc, toàn chiều rộng:
  1. đường về danh sách (breadcrumb, ví dụ "Cases › 24117") trên tiêu đề;
  2. đầu trang: mã (mono) và tên, badge trạng thái, 1 nút chính, tối đa 2 nút phụ, phần còn lại vào menu ⋯;
  3. dải tóm tắt (`SummaryStrip`) tối đa 4 ô, lấy từ trường tiền, ngày, số đếm của entity;
  4. `Banner` khi một BR mức `Chặn` hoặc một MSG cảnh báo đang đúng với bản ghi (đặt trên dải tóm tắt);
  5. khối thông tin (`InfoPanel`): các nhóm trường chỉ đọc theo spec, xếp ngang tối đa 3 nhóm, ngăn bằng hairline dọc; mỗi nhóm có tiêu đề và cặp nhãn/giá trị; không đặt cột bên phải trang;
  6. danh sách con nằm trong tab, toàn chiều rộng, dưới khối thông tin;
  7. không đặt ô tìm trên trang chi tiết.

  Thẻ viền 1px (`Card`, bo 6px, không bóng) cho dải tóm tắt (4 thẻ rời), khối thông tin và khối tab — người dùng chốt ở ◆B 2026-11-18; danh sách và form vẫn không thẻ.

  Ghép: banner, dải tóm tắt, thẻ thông tin và thẻ tab cách nhau 24px (`flex flex-col gap-6`); khối tab dùng `<Tabs variant="card">` (DataTable trong panel tự lấp thẻ, không thêm khung).

  Chế độ chọn theo dòng **Chế độ** của SCR. SCR không ghi thì mặc định: sửa liền `[ĐỀ XUẤT — khách chưa nói]`. Client và Case: theo dòng Chế độ của SCR (xem trước, sửa sau).
  - *Xem trước, sửa sau:* trang mặc định chỉ đọc. Nút "Edit" mở chế độ sửa bằng `?edit=1` (đọc và ghi bằng `useEditParam()` ở `src/shared/lib/use-edit-param.ts`); Save hoặc Cancel đưa về chế độ xem. Plan ghi hai dòng cùng `page-<slug>`. Dòng gốc ghi SCR tổng quan nếu spec có (mọi trường Sửa được = Không), không thì `entity:<Tên>`. Dòng `…?edit=1` ghi SCR có trường sửa được. Không ghi SCR có trường sửa được vào dòng gốc: ở chế độ xem các ô chưa hiện nên `check` sẽ báo `missing`.
  - *Sửa liền:* form theo mẫu "Form ở trang riêng", dải tóm tắt và banner đặt trên đầu form.
- **Trang đầu (`/`), mẫu Dashboard** (v5, bố cục hướng C): khối "Today" theo vai (`specs/overview.md` §Trang đầu theo vai), chỉ ghép từ hàng đợi spec đã có. Mỗi khối có số đếm, dẫn sang trang đã có, và ghi REQ hoặc BR nguồn trong plan. Module đăng ký khối vào `src/pages/home/today.ts` (`id`, `source`, `roles`, `wide?`, `Widget`). Không đặt link `/_kit` trên trang người dùng thấy.
  - `PageHeader` "Today", meta "<ngày dài> · Signed in as <tên>".
  - Lưới bento 12 cột (`pnl-today-blocks`, gap 16px): khối thường 4 cột, khối `wide` 8 cột; hàng thiếu chia đều; thẻ cùng hàng cao bằng nhau. Thứ tự theo mức gấp: hàng đầu là các khối gấp (ADMIN: My tasks · Trust shortfalls · Overdue disclosure; STAFF: My tasks · Overdue disclosure · Unsent requests), phải nằm trọn trong màn đầu 1440×900.
  - Mỗi khối là `TodayCard`: icon trong ô tô theo mức, tiêu đề, **số lớn cỡ `metric`** tô theo mức kèm chữ giải thích, số phụ bên phải, tối đa 5 dòng `TodayLine`, link ở chân. Khối gấp còn việc có vạch 3px mép trên (danger hoặc `warning-mark`).
  - Hình chỉ khi dữ liệu có chiều thời gian hoặc phân bố: "Upcoming court dates" là khối rộng có `ColumnChart` số phiên toà theo ngày 14 ngày tới cạnh "Next up"; "My tasks" có `SegmentBar` Overdue / Due today / Later / No due date. Không thêm biểu đồ cho số không có trong spec.
  - Chưa module nào đăng ký thì trang hiện `EmptyState` "Nothing needs your attention today." (`home-empty`).
- **Khu cấu hình nhiều mục** (v5, bố cục hướng B; dự án này: Firm Setup):
  - layout chung `app/firm-setup/layout.tsx`: menu con dọc `SectionNav` 224px bên trái vùng nội dung (mục đầu "Overview", mỗi mục có icon, mục đang mở như mục sidebar đang mở), trang ở cột phải; không thanh tab ngang các mục; menu con chỉ hiện mục vai được vào;
  - `/firm-setup` là Overview (`page-firm-setup-overview`, chỉ ADMIN): `StatStrip` 4 ô số rồi `Checklist` "Configuration checklist", mỗi mục một `ChecklistRow` (trạng thái ok/attention, icon, tên, tóm tắt số liệu đã có, cả dòng là link). "attention" chỉ theo điều kiện suy từ dữ liệu có sẵn (tài khoản khoá, thiếu letterhead/signature, không có thuế mặc định, dãy số chưa có số bắt đầu);
  - bảng Users ở `/firm-setup/users`.
- **Form:** nhãn trên ô, đúng chữ trong spec; nhóm theo spec, mỗi nhóm có tiêu đề, ngăn nhóm bằng 1 hairline; `*` cho trường bắt buộc và dòng "Fields marked * are required"; lỗi tại trường và tóm tắt lỗi (banner MSG_GLOBAL_E13) có link vào ô; nút lưu luôn nhìn thấy. Trường bị mờ vì phụ thuộc trường khác thì có chữ gợi ý nói lý do. Ô chỉ đọc trong form (vd "File #" khi tạo) nền `--color-rail`.
- **Form ở trang riêng** (SCR ghi "(trang)"): dùng `FormPage`: `PageHeader`, tóm tắt lỗi, các nhóm `FormSection` có tiêu đề ngăn bằng hairline, thanh nút dính đáy vùng cuộn (Delete danger bên trái, Cancel, Save).
- **Chân form** (dialog và trang): Cancel (`secondary`) và Save (`primary`) luôn có, nút lưu bên phải; `onDelete` thêm nút Delete (`danger` viền, sát trái, mở `ConfirmDialog` hoặc `ReasonDialog`); `deleteLabel` đổi chữ nút đó (vd "Cancel Request"), testid vẫn `<slug>-btn-delete`; `isDeleteDisabled` + `deleteDisabledReason` cho Delete mờ có lý do; `extraActions` thêm nút khác (Complete, Reopen…) đặt trước Cancel.
- **Chọn thành phần** `[ĐỀ XUẤT — khách chưa nói]`: `Có/Không` trong form = `Checkbox`; `Switch` chỉ cho bật/tắt có hiệu lực ngay. `Danh sách chọn` tới khoảng 10 mục = `Select`; danh mục dài hoặc cần gõ để tìm (Client, Court, Officer, Offence) = `ComboBox`; chọn nhiều = `MultiSelect`, hoặc `CheckboxGroup` khi dưới 6 mục. 2–4 lựa chọn loại trừ nhau, cần thấy hết = `RadioGroup`. Số tiền = `NumberField` với `formatOptions` CAD. Tệp/ảnh = `FileField`.
- **Bảng có ô nhập hoặc chọn dòng** (trả tiền, chọn ticket, đánh dấu): `DataTable` với `selectionMode="multiple"`, `selectedKeys` + `onSelectionChange` (Set giữ thứ tự chọn), `dependencies` cho ô đọc state ngoài; tổng và nút hành động nằm ngoài bảng.
- **Nút:**
  - mỗi trang hoặc dialog tối đa 1 nút `primary`; nút phụ là `secondary` hoặc `ghost`;
  - nút phá dữ liệu là `danger` (viền), đặt bên trái footer; `danger-solid` chỉ dùng trong `ConfirmDialog` và `ReasonDialog tone="danger"` (cả hai `role=alertdialog`);
  - nút không bấm được theo trạng thái thì disabled kèm `disabledReason`; không có quyền theo vai thì ẩn;
  - nút trong `EmptyState` là `secondary` khi đầu trang đã có nút chính;
  - ở chế độ sửa, `PageHeader` không có nút chính; Save ở chân form là nút chính;
  - `check` báo `multi-primary`, `danger-solid`, `disabled-no-reason`.
- **Thông báo:** toast cho thành công; hộp xác nhận cho thao tác phá dữ liệu; chữ qua `msg("MSG_…")`.
- **App shell:**
  - sidebar rộng 272px (`--spacing-sidebar`), nền `--color-rail`, logo `logo-dark-text.png` trên cùng; mục đang mở nền `primary-bg`, chữ và icon `primary-fg`, vạch `brand` 2px bên trái; mục nhóm theo `specs/overview.md` §Kiến trúc thông tin (`NAV_GROUPS` trong `src/app/nav.ts`): "Today" `/` trên cùng, rồi "Work", "Finance", "Admin"; mục không có quyền theo `rbac` thì ẩn hẳn;
  - header cao 56px (`--spacing-header`): ô tìm toàn cục bên trái, tên người dùng và avatar chữ tắt bên phải;
  - tìm kiếm toàn cục: có. Một ô `shell-search` dạng combobox (React Aria; Esc đóng, không mở lại), ba nhóm kết quả đăng ký ở `src/app/search.ts`: "Clients" (họ/tên, REQ-CLI-03), "Cases" (File # gồm closed-file number, REQ-CASE-17), "Tickets" (POT, REQ-CASE-29); bỏ client và ticket đã xoá (CBR-21);
  - chuông thông báo: không; dark mode: không `[ĐỀ XUẤT — khách chưa nói]`;
  - gốc cuộn là `<main>`, sidebar đứng yên.

## 6. Component

Bộ component của nền ở `src/shared/ui/` (React Aria đã có style); trang `/_kit` hiện mọi component ở mọi trạng thái và một ví dụ cho mỗi mẫu màn ở mục 5.

Hợp đồng mà `check` đọc (chi tiết ở `references/stack-react-aria-fsd.md` của plugin, mục "Hợp đồng component nền"):
- `Button`: `variant` ∈ primary · secondary · ghost · danger · danger-solid, render `data-variant`; `disabledReason`.
- `PageHeader`: `primary` (1 nút), `secondary` (tối đa 2), `more` (vào menu ⋯). Không có prop `actions`.
- `EmptyState`: `action`.
- `SummaryStrip`: tối đa 4 ô `{ label, value, tone }`.
- `Banner`: `tone` (warning / danger), `action`.
- `ConfirmDialog`: `role=alertdialog`.
- `ReasonDialog`: `tone="danger"` thì `role=alertdialog` và nút xác nhận `danger-solid`; còn lại `role=dialog` và nút `primary`.
- Phân trang của DataTable: `data-part="pagination"`.
- Mục ⋯ mờ của DataTable (`RowAction.isDisabled`): `aria-disabled` kèm lý do nối `aria-describedby` (như `MenuItem`).

| Component | Dùng khi |
|---|---|
| Button, IconButton | hành động; `variant` primary (xanh `--color-primary`) / secondary (viền) / ghost / danger (viền đỏ trầm) / danger-solid (chỉ trong ConfirmDialog và ReasonDialog `tone="danger"`), render `data-variant`; `size` sm 32 · md 36 (Button còn `icon` 36×36, `icon-sm` 32×32); `isPending` cho nút đang lưu; `disabledReason` cho nút mờ theo trạng thái (thẻ bọc mang `title`, chữ ẩn thị giác nối bằng `aria-describedby`); IconButton nhận `label` (tooltip + aria-label), `icon` (phần tử lucide), `size` md · sm, mặc định `ghost`, `hideTooltip` |
| TextField (`multiline` cho ô nhiều dòng), NumberField (`formatOptions={CAD}` cho tiền), SearchField (`label` là tên truy cập, nút xoá tên "Clear"), Select, MultiSelect, ComboBox (ba loại nhận `options: SelectOption[]` = `{ id, label, hint?, isDisabled? }`), DatePicker (`granularity="minute"` cho ngày giờ), DateRangePicker, TimeField, Checkbox / CheckboxGroup, RadioGroup / Radio, Switch, FileField (kéo thả + chọn tệp, xem trước ảnh), ReadOnlyField (ô chỉ đọc trong form, nền rail), RequiredNote | trường nhập; nhãn trên ô, `isRequired` thêm `*`, `error` tại trường (cũng đánh dấu ô lỗi; chỉ tô ô mà không có chữ thì dùng `isInvalid`), `description` cho chữ gợi ý; mọi trường nhận `data-testid`, nằm trên phần tử mà nhãn trỏ tới (ô nhập, nút của Select, nhóm ô của ngày/giờ, nhóm của RadioGroup/CheckboxGroup, vùng thả của FileField); Select hiện giá trị bằng chữ đã chọn (không render cả option); `Radio` và `Checkbox` trong nhóm tự mang `data-testid="<id nhóm>-<giá trị>"`; ngày/giờ bỏ dở segment thì bắt buộc báo MSG_GLOBAL_E31 tại ô, không bắt buộc thì `incomplete` = "revert" (mặc định) hoặc "clear" |
| DataTable | danh sách (React Aria Table): đầu bảng dính, sắp xếp, tìm (`searchLabel` + nút xoá ô tìm), chọn nhiều + thao tác hàng loạt, phân trang (`data-part="pagination"`), trạng thái đang tải (skeleton) / lỗi / rỗng, hàng `data-row` + `data-<khoá>`, menu hàng (`rowActions`, cột riêng không cắt chữ; mỗi `RowAction` có `isHidden(row)` cho mục vai không có quyền, `isDisabled(row)` + `disabledReason(row)` cho mục mờ theo trạng thái, lý do dưới nhãn), chọn dòng có điều khiển + `dependencies`; `fillHeight` cho trang danh sách; `table-fixed`, không cuộn ngang: chữ dài cắt `…` và hiện đủ ở `title`; cột `align: "right"` căn phải và `tabular-nums`; cột `wrap` cho chữ dài cần xuống dòng (vd Offence Wording) |
| StatusTabs | tab trạng thái của trang danh sách, mỗi tab có số đếm (`<testid>-<id>`), `StatusTab.tone?` (neutral · warning · danger) tô số đếm theo mức; gạch chân tab đang chọn màu `primary`; đặt ở `toolbarStart` của DataTable |
| CountChip | số đếm tô nền theo mức `{ count, tone?: neutral·brand·open·warning·danger, size?: sm·md, suffix? }` (vd "2 overdue"); số 0 luôn neutral. Tab, thẻ Today dùng nó |
| StatTile, StatStrip | ô số: `{ id, label, value, icon?, tone, hint?, href?, emphasis?, size: lg·md·sm }`; lg cỡ `metric` (Overview), sm một hàng ~60px (dải tóm tắt trên danh sách); `emphasis` = vạch trái mức, ở sm thêm nền tô; `href` biến cả ô thành link; số danger/warning = 0 về neutral. `StatStrip` xếp 3–4 ô ngang |
| ColumnChart | biểu đồ cột dựng bằng `div` `{ data: { id, label, sublabel?, value, description, emphasis? }[], height?, aria-label, data-testid }`; cột `brand/55`, cột nhấn `primary`, 0 là gạch 2px; mỗi cột `<testid>-<id>` có `data-value`. Chỉ cho dữ liệu theo ngày của trang đầu |
| SegmentBar | thanh phân bố 8px `{ segments: { id, label, value, tone: danger·warning·brand·neutral }[], aria-label, data-testid }` + chú giải 2 cột; mục `<testid>-<id>` có `data-value` |
| Checklist, ChecklistRow | khung checklist `{ title, summary?, children, data-testid }`; dòng `{ href, state: ok·attention, icon, label, summary, note?, data-testid }`: icon trạng thái (`CircleCheck` open / `CircleAlert` warning), icon + tên, tóm tắt, chip chú ý, chevron; cao ≥ 48px, cả dòng là link |
| SectionNav | menu con dọc của khu cấu hình `{ title?, items: { id, label, href, icon }[], currentHref?, aria-label, data-testid }`: cột 224px nền `rail`, mục là `NavLink` (`<testid>-<id>`) |
| MoneyCell, DateCell | ô tiền (CAD, căn phải, `owing` tô `--color-danger` khi > 0) và ô ngày (`overdue` tô `--color-danger`); rỗng để trống theo spec |
| Dialog (DialogBody, DialogFooter), FormDialog, FormPage, FormFooter, ConfirmDialog | `FormDialog` cho thêm/sửa: dialog (`dlg-<slug>`) + `<form noValidate>` (`page-<slug>`) + ErrorSummary trên thân + chân luôn thấy (Cancel/Save, `onDelete`, `deleteLabel` (mặc định "Delete", testid vẫn `<slug>-btn-delete`), `isDeleteDisabled`, `extraActions`); chỉ thân dialog cuộn; `FormPage` cho form ở trang riêng (cũng có `deleteLabel`); `ConfirmDialog` xác nhận thao tác phá dữ liệu không cần lý do (tên truy cập từ `title`); `useDialogParam(slug, { clear })` (shared/lib) lo `?dialog=<slug>`: `isOpen`, `onOpenChange`, `open()`, `openWith({ … })`, `close()`; đóng bỏ `dialog` và các tham số trong `clear`, giữ tham số khác |
| ReasonDialog | xác nhận cần lý do (void, xoá mềm, NSF, đảo, Cancel Request): `{ slug, title, message?, confirmLabel, tone?, isOpen, onOpenChange, onConfirm(reason), notice?, requiredMessage? }`; một ô "Reason" bắt buộc (`input-<slug>-reason`), focus đầu ở ô đó; trống thì tóm tắt lỗi `MSG_GLOBAL_E13` (hoặc `requiredMessage`, vd `MSG_GLOBAL_E01` khi xoá ticket); `notice` (Banner) trên ô; `onConfirm` nhận lý do đã cắt khoảng trắng, hộp tự đóng trừ khi trả `false`; Esc và nút đóng huỷ, bấm nền không huỷ; mở bằng state |
| HistoryTable, HistoryDialog | lịch sử thay đổi: `HistoryTable` nhận `rows: { id, date, user, action, field?, oldValue?, newValue?, reason? }[]` (dựng bằng `historyRows` của `@/entities/audit-entry`, mới nhất trước); cột cố định "Date", "User", "Action", "Field", "Old Value", "New Value", "Reason", cột trống ở mọi dòng thì ẩn; rỗng "No changes recorded."; hàng `data-row="audit" data-audit-id`. `HistoryDialog` `{ slug, title, isOpen, onOpenChange, rows }`: dialog chỉ đọc (lg) bọc `HistoryTable` (`tbl-<slug>`) với một nút "Close" cho mọi nút và mục ⋯ "History" |
| NoAccess | trang mà vai không có quyền, mở bằng URL: `{ backHref, backLabel }` → `EmptyState` "You do not have access to this page." `[ĐỀ XUẤT — spec không có MSG]` + nút secondary về; đặt dưới `PageHeader` chỉ có tiêu đề. Firm Setup không dùng (chuyển hướng, R18) |
| FilterBar | hàng lọc từ hai ô trở lên ngay trên DataTable của trang danh sách: `<FilterBar data-testid="pnl-<slug>-filters">` chứa các ô lọc (Select, DateRangePicker, ComboBox, Checkbox), mỗi ô 256px, canh đáy, xuống dòng khi hẹp; một ô lọc thì để ở `toolbarStart` |
| Toast (`toast.success/info/warning/error`) | thông báo thành công, lỗi nhẹ |
| EmptyState, ErrorSummary, Banner | trạng thái rỗng (nút ở `action`); tóm tắt lỗi form có link vào ô (tiêu đề mặc định `MSG_GLOBAL_E13`); thông báo nằm sẵn trong trang (`banner-<slug>`, `tone`, `action`) |
| FormSection (FieldSpan), InfoPanel, DataField | nhóm trường của form; khối thông tin chỉ đọc của trang tổng quan (một `Card`, nhóm xếp ngang tối đa 3, hairline dọc trong thẻ); một cặp nhãn/giá trị chỉ đọc |
| Card | thẻ viền 1px của trang tổng quan thực thể (◆B): `<Card data-testid? aria-label? className? padding?: "none" \| "md">`; nền paper, viền `line`, bo `--radius-surface` 6px, không bóng; `padding="md"` 20px trên dưới · 24px hai bên, `"none"` cho bảng và khối tab (DataTable, TabList bên trong tự lùi 24px và bỏ đường viền ngoài trùng viền thẻ); có `aria-label` thì render `<section>`; Card đặt trong Card chỉ còn là khối thường (không thẻ lồng thẻ). Không dùng cho danh sách và form |
| PageHeader, PageBody, Breadcrumbs, Tabs (TabList, Tab `count?`, TabPanel), MenuTrigger + Menu (MenuItem, MenuGroup), Link (`tone` accent · plain), Mono | đầu trang: breadcrumbs ở trên tiêu đề, tiêu đề, `status` (badge cạnh tiêu đề), `meta`, bên phải `more` (menu ⋯, testid `moreTestId`, mặc định `header-btn-more`) · `secondary` (tối đa 2) · `primary` (1 nút, sát phải); MenuItem nhận `isDisabled` + `disabledReason` (chữ lý do dưới nhãn, nối `aria-describedby`), `danger`, `icon`; `<MenuTrigger>` bọc nút mở và `<Menu>` (Menu `standalone` chỉ cho /_kit); số đếm của Tab nằm ngoài tên tab (`aria-describedby`); `Tabs variant="card"` đặt cả khối tab (danh sách tab trên cùng, hairline dưới, panel bên dưới) trong một `Card` không padding: danh sách con của trang tổng quan dùng nó; panel không phải bảng tự thêm `className="p-6"`; `Mono` cho mã định danh |
| SummaryStrip | dải tóm tắt của trang tổng quan thực thể: tối đa 4 thẻ rời (`Card`, cách nhau 16px, đệm 20px) `{ id, label, value, tone?: default·neutral·brand·success·warning·danger, icon?, valueKind?: figure·text, hint, href }` (`<testid>-<id>`); `icon` (lucide) trong ô 32px tô theo tone, trái nhãn; `tone` tô số và ô icon theo mức (v5: nợ > 0 danger, ngày toà kế tiếp trong 7 ngày warning, còn lại neutral); nhãn caption, số cỡ metric tabular, giá trị chữ không có chữ số tự cỡ heading (`valueKind`); `hint` tối đa 2 dòng (`line-clamp-2` + `title`) |
| TodayCard | một khối của trang đầu `{ title, count, tone?: neutral·brand·warning·danger, icon?, caption?, aside?, href, linkLabel, children?, data-testid }`: thẻ viền 1px, đệm 20px; ô icon 32px tô theo mức; số `metric` theo mức (`<testid>-count`) + `caption`; `aside` số phụ bên phải; vạch 3px mép trên khi count > 0 và tone danger/warning; tối đa 5 dòng; link ở chân sau hairline (`<testid>-link`); count 0 → neutral |
| GlobalSearch (widget app-shell), SearchBox, SearchResultList | ô tìm toàn cục ở header (combobox `shell-search`, nhóm đăng ký ở `SEARCH_GROUPS` của `src/app/search.ts`, nhóm không có kết quả thì ẩn). `SearchBox` là phần combobox của nền mà GlobalSearch dùng; module chỉ viết `Group` trả `<SearchResultList items onNavigate data-testid>` (mỗi kết quả `<testid>-<id>`) |
| TodayLine | một dòng tóm tắt trong TodayCard (chữ chính trái, sự kiện ngắn phải; `asideTone` muted · danger) |
| NavLink | mục của sidebar và của `SectionNav` |
| `useEditParam` (shared/lib) | chế độ sửa `?edit=1` của trang "xem trước, sửa sau": `isEditing`, `startEdit`, `stopEdit` |
| Badge (`tone` neutral · open · closed · danger · warning), Tooltip (`content`), Popover (`trigger`), Avatar (`name`), Spinner, Skeleton, Separator | trạng thái, gợi ý, lớp phủ, tiện ích |

Lưu ý cho builder:
- Tên truy cập phải khớp từng chữ với nhãn đầu tiên trong ngoặc kép của dòng SCR (`check` tìm bằng `get_by_label(nhãn, exact=True)`):
  - `DataTable` `searchLabel` = nhãn của dòng ô tìm trong SCR (mặc định "Search"); `searchPlaceholder` chỉ là chữ gợi ý;
  - `StatusTabs` `aria-label` = nhãn dòng lọc trong SCR; nhãn tab = giá trị lọc (vd "All"), số đếm không nằm trong tên tab.
- `DataTable` là `table-fixed`: cột không khai `width` chia đều phần còn lại, chữ dài cắt "…". Cột có nội dung JSX (Badge, link, nút, ô nhập) phải khai `width`, vì `title` tự thêm chỉ khi ô trả về chuỗi.
- `Button` (và `IconButton`) có `disabledReason` khi đang mờ được bọc trong một `span`. Lớp bố cục của caller (`mr-auto`, `ml-auto`, `w-full`, `self-start`, `flex-1`…) đặt ở phần tử cha.
- Select hoặc DatePicker bị mờ (`isDisabled`) thì truyền `description` nói lý do: nút của Select là `button[disabled]`, lý do tới nó qua `aria-describedby`. ComboBox mờ hoặc chỉ đọc không có nút mở danh sách.
- Test id do component sinh: DataTable `th-<slug>-<cột>`, `input-<slug>-search` (+ `-clear`), `<slug>-btn-more` (menu hàng, mục `<slug>-btn-<id>`), `<slug>-btn-first|prev|next|last`, `<slug>-select-all|row`; ConfirmDialog `data-testid="dlg-<scope>"` → `<scope>-btn-cancel|confirm`; ReasonDialog `dlg-<slug>` (thân `page-<slug>`) → `input-<slug>-reason`, `<slug>-btn-cancel|confirm`; HistoryDialog `dlg-<slug>` → `tbl-<slug>`, `<slug>-btn-close`; HistoryTable `th-<slug>-date|user|action|field|old-value|new-value|reason`; NoAccess `no-access`, `no-access-btn-back`; ErrorSummary `banner-<scope>-errors`, link `<scope>-errors-<field>` (`field` = `data-testid` của ô); StatusTabs đặt testid trên tablist, tab `<testid>-<id>`; Breadcrumbs `crumb-<nhãn>`; SummaryStrip và InfoPanel `<testid>-<id>` cho từng ô/nhóm; dialog `modal-<slug>` (lớp Modal), `dialog-btn-close`.
- Trang: gốc là `<PageBody data-testid="page-<slug>">` (lề 32px), không render `<main>` (shell đã có). Trang danh sách: `<PageBody fill>` + DataTable `fillHeight`. `FormFooter` nhận thêm `placement` ("page" dính đáy, "dialog").
- Phiên: `useSession()` đọc `sessionStorage["otd-session"]` (`SESSION_KEY`); ghi một `SessionUser` vai ROLE-STAFF vào khoá đó rồi tải lại trang là đổi vai khi kiểm. `ROLE_LABEL` cho chữ "Admin"/"Staff". Đăng xuất về `/login` (route trần, `BARE_ROUTES` trong `src/app/nav.ts`, module firm-setup dựng).
- `useEntityStore(store)` trả mảng bản ghi; ghi qua `store.create/update/remove`.
- `AppShell` bọc vùng trang trong đúng một `<Suspense>`: trang dùng `useDialogParam`/`useEditParam` (đọc `useSearchParams`) không tự thêm Suspense.
- `ConfirmDialog` đặt focus đầu ở Cancel cho mọi `tone`: Enter không tự xác nhận thao tác phá dữ liệu. `ReasonDialog` đặt focus đầu ở ô "Reason" (Enter trong ô nhiều dòng xuống dòng, không xác nhận).
- `Dialog` trần (dialog chỉ đọc không phải lịch sử) ghi cả `slug` lẫn `data-testid="dlg-<slug>"` (đúng giá trị mặc định): static lint của `check` tìm chữ `data-testid` trên thẻ `<Dialog>`. Lịch sử dùng `HistoryDialog`, form dùng `FormDialog`, xác nhận có lý do dùng `ReasonDialog`.
- `DataTable` về trang 1 khi tập hàng đổi (lọc, tab) hoặc chữ tìm đổi; đổi sắp xếp giữ trang hiện tại.
- Sau khi sửa file nền, khởi động lại dev server (Next có thể phục vụ SSR cũ, gây hydration mismatch). Máy hết giới hạn file watcher: chạy dev với `WATCHPACK_POLLING=true`.

## 7. Cấm

- Màu, bo góc, cỡ chữ ngoài token; gradient; emoji; icon ngoài các chỗ ở §4 "Icon".
- Màu nhấn ngoài hai màu: xanh thương hiệu (`primary*`, `brand`) và cobalt (`accent`, chỉ link chữ và vòng focus); sắc màu riêng theo module hay nhóm module; nền canvas tô màu cho vùng nội dung.
- `brand` và `warning-mark` làm màu chữ; màu mức (danger, warning) cho thứ không mang nghĩa mức; vàng, đỏ logo ngoài ảnh logo.
- Bảng danh sách hay form bọc trong thẻ; biểu đồ ngoài trang đầu (trừ khi DESIGN.md thêm mẫu).
- Font Sora; chữ nội dung dưới 14px (13px chỉ cho nhãn cột, nhãn trường, chú thích); hàng bảng dưới 40px.
- Thẻ lồng thẻ, khung trong khung; bóng cho bề mặt trong trang.
- Gạch ngang dài (—, –) trong chữ hiển thị.
- Thêm mẫu lint riêng của dự án (mỗi dòng `tên: regex`):

```lint
```

<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (◆B plan 3) @7f755cd -->
<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (◆C plan 3, Đợt 0) @ffa88df -->
<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (sau đợt 1 plan 3: tab aria-label, History xl, MultiSelect) @a4720a6 -->
<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (sau đợt 2 plan 3: app-shell chờ hydrate + skip link, toast trên FormFooter) @f18982f -->
<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (sau đợt 3 plan 3: DataTable Column.headerWrap) @96416b5 -->
<!-- FOUNDATION-CONFIRMED: 2026-11-18 người dùng (sau review cuối plan 3: locale en-US, tiêu đề tab theo trang, sidebar) @cca48ec -->
<!-- FOUNDATION-CONFIRMED: 2026-11-19 người dùng (khảo sát lại v5: trộn A + Today C + Firm Setup B) @a897453 -->
<!-- FOUNDATION-CONFIRMED: 2026-11-19 người dùng (sau mắt mới v5: NavLink không đậm, SummaryStrip icon/tone/valueKind, FormPage đủ bề rộng) @064bd3a -->
