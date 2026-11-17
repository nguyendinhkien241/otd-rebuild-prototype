# Nhánh B: Ink Ledger

## Hướng được giao

> Reading this as: internal case-management tool for law-office staff tracking money and court dates, with a precise, ledger-like near-monochrome language (Linear/Stripe dashboard family), leaning toward typography-driven hierarchy, hairlines and tabular numerals.

Nền giấy trắng; một họ xám than (zinc); nút chính màu mực; cobalt chỉ cho link, vòng focus và gạch chân tab đang chọn; Geist; chữ thân 14px, hàng bảng 40px, số tóm tắt 28–32px; bo góc 6px; đường kẻ 1px thay khung; bóng chỉ cho lớp nổi.

## Skill thẩm mỹ khuyên gì (trích `design-taste-frontend`)

- §0.B "Output a one-line Design Read before generating": dùng nguyên câu Design Read ở trên.
- §1.A dials: "trust-first / regulated → VARIANCE 3-4, MOTION 2-3, DENSITY 4-5". Chọn **VARIANCE 3 · MOTION 2 · DENSITY 5**.
- §4.1 "Discouraged as default: Inter. Pick Geist… Pairings: Geist + Geist Mono."
- §4.2 "Max 1 accent color… Use neutral bases (Zinc / Slate / Stone)… COLOR CONSISTENCY LOCK."
- §4.4 "Use cards ONLY when elevation communicates real hierarchy. Otherwise group with border-t, divide-y, or negative space… When a shadow is used, tint it… SHAPE CONSISTENCY LOCK."
- §4.5 trạng thái đủ vòng (loading skeleton, empty có hướng dẫn, lỗi inline), "BUTTON/FORM CONTRAST CHECK", "CTA BUTTON WRAP BAN", `:active` nhích 1px.
- §4.6 "Label ABOVE input… Error text BELOW input… No placeholder-as-label."
- §7 VISUAL_DENSITY 8-10: "No card boxes; 1px lines separate data. font-mono for all numbers" (lấy phần hairline, không lấy mono cho mọi số; xem dưới).
- §9.F/§9.G: không gạch ngang dài, không chấm trạng thái trang trí, không eyebrow chữ hoa giãn chữ.

## Chọn gì

| Mặt | Chọn | Token |
|---|---|---|
| Nền | giấy trắng `#ffffff`; sidebar và ô chỉ đọc `#fafafa`; hover hàng `#f5f5f6`; nền phụ `#efeff1` | `paper`, `rail`, `hover`, `subtle` |
| Đường kẻ | `#e6e6e9` (hairline), `#d4d4d8` (viền ô nhập) | `line`, `line-strong` |
| Chữ | `#18181b` / `#3f3f46` / `#6b6b75` (nhãn, meta; 5,2:1 trên trắng) | `fg`, `fg-2`, `fg-muted` |
| Nút chính | mực `#18181b`, chữ `#fafafa`; hover `#2e2e33` | `ink`, `on-ink` |
| Cobalt | `#2f5bd3`: link, File #/POT # dạng link, vòng focus, gạch chân tab đang chọn. Không ở chỗ khác | `accent` |
| Trạng thái | Open xanh rêu `#2d6a4f` trên `#eef5f1`; Closed xám; nợ/lỗi đỏ trầm `#a8362f`; banner Closed vàng đất `#7a5810` trên `#fbf7ea` | `open*`, `closed*`, `danger*`, `warning*` |
| Đỏ logo | chỉ trong ảnh logo; không có token | — |
| Font | Geist (`next/font/google`) cho chữ giao diện; **Geist Mono chỉ cho mã định danh** (File #, Closed File #, POT #); tiền và ngày dùng Geist + `tabular-nums` | `font-sans`, `font-mono` |
| Cỡ chữ | caption 13 (nhãn cột, nhãn trường, chú thích) · body 14 · lead 15 · heading 18 · title 24 · metric 30 · display 36 | `text-*` |
| Mật độ | hàng bảng 40px, ô nhập/nút 36px, nav 32px; lề nội dung 32px | `h-row`, `h-control` |
| Bo góc | 6px cho nút, ô nhập, menu, dialog, banner; 4px cho badge và mục trong danh sách chọn (luật ghi rõ) | `rounded-control`, `rounded-surface`, `rounded-badge` |
| Bóng | chỉ popover, dialog, toast; pha màu zinc | `shadow-popover`, `shadow-dialog` |

Dải tóm tắt: 4 ô giữa 2 hairline ngang, ngăn bằng hairline dọc, không thẻ. Bảng: 1 hairline dưới mỗi hàng, tiền căn phải, hover cả hàng, bấm cả hàng mở tổng quan. Nhóm trường chỉ đọc: cột nhãn + cột giá trị, ngăn bằng khoảng trắng. Form: nhóm có tiêu đề, ngăn bằng 1 hairline; lưới 6 cột.

## Vì sao

- **Mono chỉ cho mã định danh:** File # và POT # là mã người dùng dò từng ký tự với hồ sơ giấy, mono giúp so ký tự. Tiền ở cỡ 30px bằng mono trông rộng và "terminal"; `tabular-nums` của Geist đã thẳng cột mà vẫn gọn.
- **Mực cho nút chính, cobalt cho link:** mỗi trang chỉ một vệt mực đậm nên nút chính tự nổi; cobalt tách hẳn "đi tới đâu đó" (link) khỏi "làm gì đó" (nút).
- **Tiền và ngày toà đọc như sổ cái:** số lớn tabular, đường kẻ mảnh, ít màu; màu chỉ còn mang nghĩa (nợ > 0, trạng thái, lỗi).
- **Bảng màu trung tính** đỡ mỏi mắt khi làm cả ngày với danh sách và form (brand.md).
- Sidebar 272px để "Monthly Account Reconciliation" hiện đủ một dòng ở 14px.
