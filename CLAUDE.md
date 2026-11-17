# CLAUDE.md — OTD prototype (v4)

Prototype UI (Next App Router + React Aria + Tailwind, Feature-Sliced Design trong `src/`) dựng bằng plugin `build-frontend` từ spec ở `../specs/` (định dạng plugin `ba`). Thiết kế: `DESIGN.md`. Kế hoạch màn: `PROTOTYPE-PLAN.md`, chi tiết `plan/<module>.md`.

v4 dựng lại từ đầu (plan `docs/superpowers/plans/2026-11-17-otd-prototype-v4.md`); bản cũ ở tag `prototype-v1`, `prototype-v2`, `prototype-v3-wip`.

## Quy ước `data-testid` (cho test UI)

App dùng một bộ tên duy nhất — bám theo, đừng phát minh bộ mới:

| Loại | Khuôn | Ví dụ |
|---|---|---|
| trang | `page-<slug>` | `page-appeal-detail` |
| dialog | `dlg-<slug>` | `dlg-appeal-create` |
| bảng | `tbl-<slug>` | `tbl-appeals` |
| khối | `pnl-` · `card-` · `banner-` · `badge-<slug>` | `pnl-stmt-balance-cards` |
| tab | `<scope>-tab-<slug>` | `appeal-detail-tab-docs` |
| nút | `<scope>-btn-<action>` | `appeal-create-btn-cancel` |
| ô nhập | `input-` · `select-` · `switch-<slug>` | `input-bank-search` |
| tiêu đề cột | `th-<slug>` | `th-accounts-currency` |
| hàng | `data-row="<loại>" data-<khoá>={id}` | `data-row="bank-line" data-line-id={l.id}` |
| ô ngày, giờ, số, tiền, hộp tích, tải tệp | `input-<slug>`, gắn ở phần tử mà nhãn trỏ tới: ô nhập; nhóm ô của ngày/giờ; vùng thả của tải tệp; `<label>` của hộp tích | `input-task-due-date` · `input-letterhead-file` · `input-task-show-history` |
| nhóm radio / nhóm hộp tích và từng lựa chọn | nhóm `input-<slug>`; lựa chọn `input-<slug>-<giá-trị>` | `input-ticket-plea` · `input-ticket-plea-guilty` |
| thân dialog | `page-<slug>` nằm trong dialog `dlg-<slug>` | `dlg-case-create` chứa `page-case-create` |
| phần con do component sinh | không tự đặt; có sẵn: `<id>-open` (nút lịch), `<id>-list` (danh sách chọn), `<id>-choose` / `<id>-remove` / `<id>-drop-button` (tải tệp), `tbl-<slug>-empty\|loading\|error`, `th-<slug>-<cột>`, `input-<slug>-search`, `<slug>-btn-first\|prev\|next\|last`, `<slug>-select-all\|row`, `<scope>-btn-save\|cancel\|delete`, `banner-<scope>-errors`, `dialog-btn-close`, `toast-btn-dismiss` | |

Hai luật cứng:

- **Ổn định theo ngữ nghĩa, không theo vị trí.** `bank-stmt-row-3` chết ngay khi thêm một
  dòng; `data-row="bank-statement" data-statement-code={…}` thì không.
- **Không đổi tên testid đã có.** Quy ước chỉ áp cho testid thêm mới.

Thêm cho dự án này:

- Gốc mỗi trang là `data-testid="page-<slug>"`, `<slug>` trùng thư mục `src/pages/<slug>/` và cột "Trang" của `PROTOTYPE-PLAN.md`.
- Thân dialog mang `data-testid="page-<slug>"`, gốc dialog mang `dlg-<slug>`: `check` chờ `page-<slug>` rồi tìm `[role=dialog]` chứa nó. `FormDialog` tự đặt cả hai; dialog dựng bằng `Dialog` trần thì tự bọc thân bằng `<div data-testid="page-<slug>">`. Dòng plan của dialog ghi route `/<trang>?dialog=<slug>`, cột Trang là `page-<slug>` của thân dialog.
- `DataTable`: `tbl-<slug>` nằm ở khối bọc ngoài nên luôn có, kể cả khi bảng rỗng, đang tải hay lỗi (khi đó có thêm `tbl-<slug>-empty|loading|error`). Mặc định bảng cao theo nội dung; trang danh sách truyền `fillHeight` để vùng cuộn lấp đầy chiều cao còn lại.
- Chọn dòng có điều khiển: `selectionMode="multiple"` + `selectedKeys` + `onSelectionChange` (Set giữ thứ tự chọn); ô nhập trong hàng đọc state ngoài `rows` thì khai `dependencies={[…]}`.
- Hàng của bảng/danh sách dùng `data-row="<loại>"` + `data-<khoá>={id}` (khoá là khoá nghiệp vụ của spec, vd `data-pot`, `data-file-number`), không dùng chỉ số.
- Kiểm trước khi báo xong (chạy từ gốc workspace; `BF` = thư mục `scripts/` của plugin `build-frontend`): `python3 $BF/check.py --specs specs --plan prototype/PROTOTYPE-PLAN.md --repo prototype --base http://localhost:3000 --report prototype/.check/report [--module <slug>]`; lỗi lint tĩnh và lượt trình duyệt phải = 0.

## Mock

- Dữ liệu giả của thực thể `<x>` nằm ở `src/entities/<x>/mock.ts`, **chỉ** được import trong `src/entities/<x>/api/use<X>.ts`. UI (pages, widgets, features) chỉ gọi hook; khi nối API thật chỉ đổi thân hook rồi xoá `mock.ts`.
- `check.py` báo `mock-outside` / `mock-import` nếu vi phạm.

## Thông báo

- Mọi câu thông báo hiển thị qua `msg("MSG_…")` từ `src/shared/lib/messages.ts`. File này **sinh** bằng `python3 $BF/gen_messages.py --specs specs -o prototype/src/shared/lib/messages.ts` (chạy từ gốc workspace), không sửa tay; không viết cứng chuỗi thông báo trong component.

## Lệnh

- `pnpm dev` · `pnpm typecheck` (`tsc --noEmit`) · `pnpm check` (Biome)
