# Nhánh C — "Focused Workspace"

## Hướng được giao

> Reading this as: internal case-management workspace for law-office staff who jump between cases all day, with a modern SaaS workspace language — dark navigation rail, bright content canvas, search-first — leaning toward Tailwind v4 + React Aria with one teal accent.

Sidebar tối, canvas sáng, một màu nhấn teal; Figtree; chữ thân 14px, hàng bảng 40px, số tóm tắt 24–28px, VISUAL_DENSITY ≈ 5; nút/ô nhập 8px, thẻ/dialog 12px, badge pill; thẻ chỉ viền hoặc chỉ bóng; ô tìm toàn cục rộng có "⌘K".

## Skill thẩm mỹ (tasteskill) khuyên gì — trích

- §0.B "Output a one-line Design Read before generating" → dùng đúng câu Design Read ở trên.
- §4.2 "Max 1 accent color… COLOR CONSISTENCY LOCK: once an accent color is chosen… it is used on the WHOLE page."
- §4.4 "SHAPE CONSISTENCY LOCK… Mixed systems are allowed only when there is a documented rule… and that rule is followed everywhere." và "Use cards ONLY when elevation communicates real hierarchy… When a shadow is used, tint it to the background hue."
- §4.1 "Discouraged as default: Inter" → không Inter, không Sora.
- §4.5 "Always implement full cycles: Loading… Empty States… Error States"; "BUTTON CONTRAST CHECK… WCAG AA"; "CTA BUTTON WRAP BAN"; "NO DUPLICATE CTA INTENT".
- §4.6 "Label ABOVE input… Error text BELOW input… No placeholder-as-label."
- §9.F/§9.G: không em-dash, không chấm trang trí, không eyebrow đếm số.
- §13 "This skill is NOT for: Dashboards / dense product UI / admin panels… Data tables" → chỉ lấy phần áp được (màu, hình khối, trạng thái, tương phản, chữ), bỏ phần landing (hero, ảnh, bento, motion).

## Đã chọn

| Mặt | Chọn | Token |
|---|---|---|
| Màu nền | canvas `#f8fafc`, bề mặt `#ffffff`, viền `#e2e8f0` | `canvas`, `surface`, `line` |
| Sidebar | xám mực `#0f1720`; mục đang chọn nền `#13302f` + vạch trái teal sáng `#2dd4bf` | `nav`, `nav-active`, `nav-accent` |
| Nhấn | teal `#0f766e` (chữ trắng 5.5:1, AA), hover `#115e59`, focus `#0d9488` | `accent`, `accent-hover`, `focus` |
| Trạng thái | Open = xanh lá dịu, Closed = xám; "Balance Owing" > 0 = đỏ trạng thái `#b42318` (khác đỏ logo `#ec1f27`, chỉ còn trong logo) | `success-*`, `neutral-*`, `danger` |
| Font | Figtree (`next/font/google`); tiền, ngày, File # dùng `tabular-nums` | `--font-sans` |
| Cỡ | thân 14/20, nhãn 13, tiêu đề trang 24, số tóm tắt 26, micro 12 | `text-body`, `text-label`, `text-title`, `text-stat` |
| Mật độ | hàng bảng 40px, nút/ô 36px, lề trang 32px, khoảng giữa khối 24px | `h-10`, `h-9` |
| Bo góc | luật: control 8px (nút, ô, mục menu), thẻ/dialog/popover 12px, badge pill; phần tử lồng trong control (nút xoá trong ô tìm, nút lịch, ô lựa chọn của segmented radio) 6px = 8 − khoảng lồng; dấu tick checkbox 4px | `rounded-control`, `rounded-card` |
| Viền/bóng | luật: thẻ = viền 1px, không bóng; lớp phủ (dialog, popover, toast) = bóng nhuộm màu mực, không viền. Không thẻ lồng thẻ: nhóm trong thẻ tách bằng khoảng trắng + một đường kẻ mảnh | `shadow-overlay` |
| Header | ô tìm toàn cục rộng 576px, gợi ý `⌘K` (Ctrl+K hoặc ⌘K đưa focus vào), tên + văn phòng người dùng bên phải | |
| Chuyển động | chỉ fade/slide 160ms khi mở lớp phủ; tắt khi `prefers-reduced-motion` | MOTION ≈ 3 |

## Vì sao

- **Rail tối tách điều hướng khỏi vùng làm việc**: staff nhảy giữa nhiều Case cả ngày; menu luôn cố định, mắt chỉ phải đọc canvas sáng.
- **Tìm đặt lên đầu**: staff hay tìm Case theo File # (REQ-CASE-17); ô tìm lớn nhất trên header, có phím tắt; trên danh sách còn ô tìm riêng ngay cạnh tab trạng thái.
- **Teal một chỗ**: chỉ nút chính, mục menu đang chọn, tab đang chọn, focus và link. Đỏ không dùng làm điểm nhấn để khỏi lặp lỗi bản cũ; đỏ chỉ báo tiền còn nợ.
- **Thẻ tóm tắt rõ số**: 4 ô cao bằng nhau, số 26px tabular, dòng phụ nhỏ (giờ + phòng toà, "Includes HST").
- **Mật độ 5**: 14px/40px đủ thoáng (khắc phục 13px/30px của bản cũ) mà danh sách 1440×900 vẫn thấy 15 Case.
- **Tổng quan Case xếp dọc** (tiêu đề → 4 ô → nhóm trường chỉ đọc → tab Tickets…): bản đầu có cột phải cho chi tiết nhưng cột trái trống khi Case ít ticket; xếp dọc cân hơn và bảng ticket có đủ bề ngang.
