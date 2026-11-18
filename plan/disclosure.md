# Module disclosure — plan chi tiết (v4)

Nguồn: `specs/modules/04_disclosure` (SCR-DISC-01…09, REQ-DISC-01…19, BR-DISC-*, MSG_DISC_*), `PROTOTYPE-PLAN.md` mục `## Module disclosure` (9 dòng = 9 khối dưới đây). Mọi chữ hiện trên giao diện là tiếng Anh; chữ nghiệp vụ lấy bằng `msg("MSG_…")`.

## Dùng chung trong module

### Luật (đọc kỹ)
- Tên truy cập của trường, tab, ô tìm, cột = **đúng** nhãn đầu tiên trong ngoặc kép của dòng SCR (`check` dùng `get_by_label` exact). Nhãn mà SCR không đặt trong ngoặc kép là `[ĐỀ XUẤT]` (đã chọn sẵn ở từng khối).
- testid theo `CLAUDE.md`. Gốc trang `page-<slug>`; gốc dialog `dlg-<slug>` + thân `page-<slug>` (FormDialog tự đặt cả hai; dialog dựng bằng `Dialog` trần thì bọc thân bằng `DialogBody slug`). Ô nhập: `input-<trang>-<trường>`; `Select`/`MultiSelect`: `select-<trang>-<trường>`.
- Mỗi trang/dialog tối đa 1 nút `primary`; nút phá dữ liệu `danger`; nút mờ luôn có `disabledReason`; nút không có quyền thì ẩn (module này không ẩn gì theo vai, xem "Quyền").
- Nhãn trạng thái dùng thống nhất (không tự đặt chữ khác):
  - trạng thái disclosure của ticket (BR-DISC-16): `"Awaiting"` (Badge `warning`), `"Ready for Pickup"` (`open`), `"Received"` (`open`), `"Reviewed"` (`closed`); ticket chưa có ngày yêu cầu: ô trống (không hiện trạng thái);
  - trạng thái request (SCR-DISC-09): `"Unsent"` (`warning`), `"Sent"` (`open`), `"Cancelled"` (`closed`);
  - loại request: `"Full"` / `"Additional"` (chữ thường trong ô, không Badge);
  - trạng thái dòng DisclosureTickets: dùng `DisclosureTicketsLineStatusLabels` ("Not sent", "Sent", "Cancelled").
- Ngày: `DateCell`; "Court Date" quá hôm nay tô `overdue`. Hôm nay: `localDate()` (`@/shared/lib/format`, ngày giờ văn phòng, không dùng `toISOString` UTC); ngày giờ ghi vào store theo giờ địa phương.
- Chữ có danh sách chèn (MSG có chỗ `null` trong `MESSAGE_PARTS`, vd MSG_DISC_W01/W02/W03/C07/E05): render từng đoạn của `MESSAGE_PARTS[code]`, thay `null` bằng danh sách `<ul>`; mã nhiều biến thể (MSG_DISC_C05, C06) lấy `MESSAGE_VARIANTS[code][i]`. Chữ có biến (`{ngay}`, `{POT}`) đi qua `msg(code, {…})`.
- Thiếu lý do (VAL-DISC-07): ô lý do hiện lỗi `` `${msg("MSG_GLOBAL_E13")} Reason` ``.
- Thành công: `toast.success("<câu ngắn>")` (câu chữ ghi ở từng hành động).
- Mọi nút ghi dữ liệu ghi qua `create*/update*` của store (mất khi tải lại trang, đúng ý demo).

### Phân tầng (FSD)
- `src/features/disclosure-flow/` — **một** feature chứa mọi logic và UI dùng chung (feature không import feature; widget và page import nó):
  - `model/derive.ts` (hàm thuần L1…L11 ở "Logic giả"), `model/queues.ts` (hook `useOverdueRows`, `useReadyRows`, `useUnsentRows`, `useQueuedRows`, `useRequestRows`), `model/actions.ts` (hàm ghi: `saveRequest`, `generatePdf`, `markSent`, `resend`, `cancelRequest`, `markReady`, `markReceived`, `markReviewed`, `editDates`, `clearDate`, `cancelFromRequest`);
  - `ui/badges.tsx` (`RequestStatusBadge`, `DisclosureStateBadge`), `ui/ticket-dates.tsx` (bảng ngày của ticket dùng ở trang ticket và ô "Requests of Ticket"), `ui/state-dialogs.tsx` (các hộp thoại mở bằng state, bảng bên dưới). Không có `ReasonDialog`, `HistoryDialog`, `openSnapshot`, `logAudit` riêng: dùng bản của Đợt 0 (`plan/_shared.md`); disclosure không ghi audit (CBR-05, D-GLOBAL-51).
- `src/widgets/disclosure-today/` — ba khối Today (mục "Trang đầu").
- Pages (mỗi trang một thư mục; dialog mở bằng `?dialog=` nằm trong thư mục `ui/` của trang cha, không phải slice riêng):
  - `src/pages/disclosure-list/` (+ `ui/affidavit-dialog.tsx`), `src/pages/disclosure-request/` (+ `ui/missing-items-dialog.tsx`), `src/pages/disclosure-case/` (+ `ui/ticket-dialog.tsx`), `src/pages/disclosure-overdue/`, `src/pages/disclosure-ready/`, `src/pages/disclosure-unsent/`.
  - `app/disclosure/page.tsx`, `app/disclosure/[id]/page.tsx`, `app/disclosure/cases/[id]/page.tsx`, `app/disclosure/overdue/page.tsx`, `app/disclosure/ready/page.tsx`, `app/disclosure/unsent/page.tsx` chỉ re-export `export { default } from "@/pages/<slug>"`. Không có `app/disclosure/new`: `[id]` nhận `id === "new"` (chế độ tạo, xem khối `/disclosure/[id]`).

### Entities dùng
| Hook (import từ `@/entities/<x>`) | Dùng cho | Ghi |
|---|---|---|
| `useDisclosures`, `getDisclosure` | mọi trang | `createDisclosure`, `updateDisclosure` |
| `useDisclosureTickets` | dòng ticket của request; trạng thái dòng Additional | `createDisclosureTickets`, `updateDisclosureTickets` |
| `useAdditionalDisclosureItems` | danh sách "Missing Items" | `create/update/removeAdditionalDisclosureItem` (xoá mềm = `update` `ynDeleted`) |
| `useDisclosurePdfs`, `useDisclosurePdfTickets` | danh sách PDF, so sánh BR-DISC-13, cờ "PDF" | `createDisclosurePdf`, `createDisclosurePdfTicket` |
| `useDisclosureSends` | nhật ký gửi (affidavit, BR-DISC-25/26) | `createDisclosureSend` |
| `useTickets` | ngày disclosure, TicketPart, POT, Disposition | `updateTicket` (qua REQ-CASE-23: chỉ các trường `fkDisclosureID`, `ynDisclosureRequested`, `DateDisclosure*`) |
| `useCases`, `useClients` | Client, Case, ngày xử `1stApp`, court, ICON, officer | chỉ đọc |
| `useCourts`, `useIcons`, `useOfficers`, `useOffices` | số fax (BR-DISC-06), cột "Court", kiểm trường bắt buộc, so office (W01) | chỉ đọc |
| `useAgents`, `useAgentStatuses`, `useProgramSettings` | "Agent" của affidavit (BR-DISC-25), `SignatureFile`, `11BDefaultAgentName`, `fkCompanyInstallID` | chỉ đọc |
| `useUsers`, `useSession` (từ `@/shared/lib/session`) | tên người lập/gửi; id người ghi | — |

### Nav
Mục `Disclosure` (`id: "disclosure"`, `/disclosure`, nhóm Work, cả hai vai) đã có trong `src/app/nav.ts`, không sửa. `/disclosure/overdue|ready|unsent` không có mục menu riêng: vào từ ba liên kết dưới tiêu đề của `/disclosure` và từ ba khối Today. `/disclosure/cases/[id]` và `/disclosure/[id]` vào từ module cases (liên kết) hoặc từ danh sách.

### Quyền theo vai
Mọi trang và nút dành cho ROLE-STAFF và ROLE-ADMIN như nhau (rbac § disclosure, D-REG-85). Không có nút ẩn theo vai. Disclosure không ghi audit nên không có nút History.

### Logic giả (chỉ demo)
Hàm thuần trong `model/derive.ts` (`today` = ngày hôm nay):
- **L1 `ticketState(t)`** (BR-DISC-16, request FULL, ngày trên Ticket): không có `DateDisclosureRequested` → `null`; có `DateDisclosureReviewed` → "Reviewed"; có `DateDisclosureReceived` → "Received"; có `DateDisclosureReady` → "Ready for Pickup"; còn lại → "Awaiting". **`lineState(line)`** (Additional, ngày trên dòng): không `DateRequested` → `null`; `DateReviewed` → "Reviewed"; `DateReceived` → "Received"; còn lại "Awaiting" (Additional không có "Ready for Pickup").
- **L2 `requestStatus(d, lines)`**: `d.ynDeleted` hoặc mọi dòng `Cancelled` → "Cancelled"; có dòng `Sent` → "Sent"; còn lại → "Unsent".
- **L3 PDF**: `latestPdf(d)` = `DisclosurePdf` của `d` có `DateGenerated` lớn nhất; `hasPdf = !!latestPdf`; `pdfUpToDate = hasPdf && d.LastEditedAt <= latestPdf.DateGenerated` (BR-DISC-11).
- **L4 hàng đợi** (đều loại ticket `ynDeleted`, có `Disposition`; bỏ dòng `Cancelled`; request `ynDeleted`):
  - *Overdue* (BR-DISC-17): (a) FULL: dòng `Sent` của request `d` mà `ticket.fkDisclosureID === d.id`, `ticketState(t) === "Awaiting"`; số ngày = `today − DateDisclosureRequested`; (b) Additional: dòng `Sent` có `lineState === "Awaiting"`; số ngày = `today − line.DateRequested`. Mỗi hàng: `{ key, ticket, case, client, court, type: "Full"|"Additional", requested, days, disclosureId, lineId }`.
  - *Ready* (BR-DISC-27): `Ticket.DateDisclosureReady` có và `DateDisclosureReceived` trống, và dòng `Sent` của `ticket.fkDisclosureID` chưa `Cancelled`; sắp theo `Case.1stApp` tăng.
  - *Unsent* (BR-DISC-28): `Disclosure.ynDeleted = false` còn dòng `NotSent` của ticket chưa xoá mềm; kèm `hasPdf`.
  - *Queued Reports* (REQ-DISC-13): ticket `!ynDeleted && AutoDisc && !Disposition && !DateDisclosureRequested`; ngày nên gửi = `Case.1stApp − 63 ngày`, trống nếu không có `1stApp` (xếp cuối); sắp theo `Case.1stApp`, rồi `Client.Lastname`.
- **L5 `eligibleTickets(caseId, type)`**: ticket của case, `!ynDeleted`, `!Disposition`, case có `1stApp` (BR-DISC-01); FULL thêm `!DateDisclosureReceived` (BR-DISC-04); Additional thêm `!!DateDisclosureReviewed` (BR-DISC-05). Ticket đang nằm trên request này (dòng chưa `Cancelled`) luôn giữ trong lưới dù không còn đạt (để BR-DISC-12 báo MSG_DISC_E05 lúc "Mark as Sent").
- **L6 `prefillFax(firstTicket)`** (BR-DISC-06): `TicketPart` = `part3` → `Court.Part3Fax`; `mto` → `Court.MTOFax`; mã khác → `Court.Part1Fax` (Court = `Case.fkCourtID`). Tách `FaxArea` = 3 ký tự số đầu, `FaxNum` = phần còn lại bỏ dấu `-`/khoảng trắng đầu; không tách được thì để trống. Hiển thị gộp `"416-555-0231"`; lưu tách ngược lại bằng cùng quy tắc.
- **L7 `missingForPdf(d)`** (BR-DISC-08/09): danh sách tên trường thiếu: của Case — "ICON" (`fkIconID`), "Court", "Offence Date" (`TicketDate`), "Officer", "Next Appearance Date" (`1stApp`), "Court Time" (`Time`); của từng ticket — "Offence #" (POT), "Offence Section", "Charge" (`fkOffenseWordingID`); của Officer — "Officer Last Name", "Officer Division Number"; của văn phòng — "Signature" (`ProgramSettings.SignatureFile`), "Signer Name" (`11BDefaultAgentName`). Ghép tên ticket kèm POT khi thiếu ở ticket.
- **L8 `diffSincePdf(d)`** (BR-DISC-13): so từng ticket với `DisclosurePdfTicket` của lần sinh mới nhất: `TicketPart`↔`PrintedTicketPart`, `fkOfficeLocationID`↔`fkOfficeID`, offence (`fkOffenseWordingID`), officer, `1stApp`/`Time`/`Rm`↔`Appearance*`; trả mảng chuỗi `"<POT>: <tên trường>"`.
- **L9 `partOfficeDiffs(tickets)`** (BR-DISC-10, MSG_DISC_W01): các ticket khác `TicketPart` hoặc `fkOfficeLocationID` so với ticket đầu → chuỗi `"<POT>: Part <x> / office <tên>"`.
- **L10 `otherRequests(ticketId, type, excludeId)`** (BR-DISC-03): các request khác cùng loại mà ticket đang `Awaiting`, hoặc nằm ở dòng `NotSent`, hoặc (FULL) có `DateDisclosureReady` chưa `DateDisclosureReceived`; trả `{ pot, status }[]` để lập danh sách MSG_DISC_W02.
- **L11 `relatedTickets(ticket|line)`** (BR-DISC-19, MSG_DISC_C02/C03): ticket khác cùng request, dòng chưa `Cancelled`, đang `Awaiting` (FULL: `fkDisclosureID` còn trỏ đúng request); loại ticket có request mới hơn.

### Hộp thoại mở bằng state (trong `features/disclosure-flow/ui`)
Không có `?dialog=`; chỉ dùng `FormDialog`/`ConfirmDialog` điều khiển bằng `useState`. Nút xác nhận của `FormDialog` là `primary`; mọi hộp có Cancel.
| slug (`dlg-<slug>`) | Tiêu đề / nút chính | Trường (nhãn, testid `input-<slug>-…`) | Kiểm / MSG | Ai mở |
|---|---|---|---|---|
| `disclosure-mark-ready` | "Mark as Ready for Pickup" / "Save" | "Ready for Pickup" DatePicker, mặc định hôm nay, bắt buộc (`-date`) | E08 (ngày tương lai, trước ngày yêu cầu, sau ngày nhận); E07 nếu đã nhận; E14 nếu chưa có ngày yêu cầu. Lưu xong, nếu L11 có ticket: mở `disclosure-related` (kind ready, MSG_DISC_C02) | ticket dialog |
| `disclosure-mark-received` | "Mark as Received" / "Save" | thân hiện `msg("MSG_DISC_C01")`; "Date Received" DatePicker, mặc định hôm nay (`-date`) | E08/VAL-DISC-03…05 (FULL) hoặc VAL-DISC-11 (Additional); E14 chưa có ngày yêu cầu. Lưu xong mở `disclosure-related` (kind received, MSG_DISC_C03) nếu L11 có ticket | ticket dialog, tab của case, `/disclosure/ready` |
| `disclosure-mark-reviewed` | "Mark as Reviewed" / "Save" | "Date Reviewed" DatePicker (`-date`) | E17 nếu chưa nhận; E08 | ticket dialog, tab của case |
| `disclosure-related` | "Related Tickets" / "Apply" | `CheckboxGroup` "Tickets" mỗi lựa chọn là POT, chọn sẵn hết (`-tickets`); thân là `MESSAGE_PARTS` của C02 hoặc C03 | dùng đúng ngày vừa nhập, không sửa riêng từng ticket; Cancel = bỏ qua | sau hai hộp trên |
| `disclosure-edit-date` | "Edit / Clear Date" / "Save" | một DatePicker mỗi ngày áp dụng: "Date of Request", "Ready for Pickup" (chỉ FULL), "Date Received", "Date Reviewed" (`-requested`, `-ready`, `-received`, `-reviewed`); cạnh mỗi ô sẵn-để-lấy/đã nhận/đã xem xét đang có giá trị có nút `ghost` "Clear" (`-clear-ready`…), **không** có "Clear" cho "Date of Request" | E08 (VAL-DISC-03…05, 11); "Clear" mở `ConfirmDialog` (`dlg-disclosure-clear-date`) với `MESSAGE_VARIANTS.MSG_DISC_C05[i]` (Ready/Received/Reviewed) → xoá ngày; bỏ ngày nhận khi còn ngày xem xét bị E08 | ticket dialog, tab của case |
| `disclosure-cancel-ticket` | "Cancel from Request" / nút lưu "Cancel Ticket" (nút `primary` của `FormDialog`) | `MESSAGE_VARIANTS.MSG_DISC_C06[0]` + "Reason" TextField multiline bắt buộc (`-reason`) | E09 nếu đã nhận (nút mở hộp đã mờ, xem khối); VAL-DISC-07 | ticket dialog, tab của case, hàng ⋯ |
| `disclosure-cancel-request` | "Cancel Request" / "Cancel Request" (`ReasonDialog` `tone="danger"`) | `message={MESSAGE_VARIANTS.MSG_DISC_C06[1]}` + "Reason" bắt buộc (`input-disclosure-cancel-request-reason`) | VAL-DISC-07; không chạm ticket | footer `/disclosure/[id]` (`deleteLabel`), ⋯ của `/disclosure` và `/disclosure/unsent` |
| `disclosure-mark-sent` | "Mark as Sent" / "Mark as Sent" | thân `msg("MSG_DISC_C04", {ngay, ngay_gio, nguoi})` + (FULL) danh sách ticket sẽ mất ngày "Ready for Pickup"; "Date Sent" (mặc định hôm nay, `-date`), "Sent Via" Select `Fax`/`Email` (`DisclosureSendChannelLabels`, `-channel`), "Sent To" TextField bắt buộc (`-sent-to`; điền sẵn số fax của request, hoặc email của court theo `TicketPart` khi chọn Email: `part3`→`Part3Email`, `mto`→`MTOEmail`, khác→`Part1Email`; sửa được) | E16 (ngày tương lai); VAL-DISC-10 → `${msg("MSG_GLOBAL_E13")} Sent To` | `/disclosure/[id]` |
| `disclosure-resend` | "Resend" / "Resend" | thân `MESSAGE_PARTS.MSG_DISC_C07`: dòng 1 có `{ngay}`, danh sách ticket sẽ được ghi ngày, rồi "Skipped:" + danh sách (POT và lý do ngắn "No longer awaiting disclosure"); thêm dòng cảnh báo khi court hoặc `TicketPart` đã đổi so với PDF (BR-DISC-15) `[ĐỀ XUẤT]` "The court or Part has changed since the PDF was generated. Consider creating a new request."; "Date Sent", "Sent Via", "Sent To" như hộp trên | E06 chặn (không mở hộp): `toast.error(msg("MSG_DISC_E06"))`; E16; VAL-DISC-10 | `/disclosure/[id]`, `/disclosure`, `/disclosure/overdue` |
| `disclosure-w01` / `-w02` / `-w03` | tiêu đề "Check before continuing" / nút "Continue" (`ConfirmDialog`, tone default) | `MESSAGE_PARTS` của MSG_DISC_W01 (khác Part/office), W02 (ticket đang có request khác), W03 (dữ liệu ticket đã đổi sau PDF) kèm danh sách L9/L10/L8 | Cancel = không làm gì | form request |
| `disclosure-e05` | "Cannot Send" (`ConfirmDialog` có một nút "Close"; dùng `Dialog` trần size sm) | `MESSAGE_PARTS.MSG_DISC_E05` + danh sách `POT: lý do` (lý do: "Has a disposition", "Already received", "Court changed", "Not reviewed", "Removed"…) | chặn cả thao tác | form request |

Ba hộp có lý do (`disclosure-cancel-ticket`, `disclosure-cancel-request`, `disclosure-item-delete`) dùng `ReasonDialog` của `@/shared/ui` (`{ slug, title, message, confirmLabel, tone?, isOpen, onOpenChange, onConfirm(reason) }`; ô `input-<slug>-reason`; nút `<slug>-btn-confirm` và `<slug>-btn-cancel`; trống → `MSG_GLOBAL_E13` do component tự hiện). Hai hộp huỷ dùng `tone="danger"`; "Delete item" cũng `tone="danger"`. Khi viết bảng trên, cột "Trường" của ba hộp này chỉ là ô "Reason" của component, không tự dựng.

`useDialogParam(slug, { clear })` cho ba dialog `?dialog=`: `disclosure-affidavit` `clear: ["mode", "client"]`; `disclosure-missing-items` `clear: []`; `disclosure-ticket` `clear: ["ticket"]`. Mở kèm tham số bằng `openWith` (vd `openWith({ ticket: id })`).

## Luồng
| Từ (trang/nút) | Thao tác | Tới | Sau khi lưu / xong | Hành trình (overview §Hành trình chính) |
|---|---|---|---|---|
| Case (cases): nút "Disclosure Request" | bấm | `/disclosure/new?case=<caseId>` | lưu → toast "Request saved", đi `/disclosure/<newId>` (cùng trang, chế độ sửa) | Chuẩn bị ngày toà, disclosure: bước 3 |
| Case (cases): tab/nút "Disclosure" | bấm | `/disclosure/cases/<caseId>` | — | bước 3 |
| `/disclosure/cases/[id]` | nút chính "Disclosure Request" | `/disclosure/new?case=<id>` | như trên | bước 3 |
| `/disclosure/cases/[id]` | nút phụ "New Additional Request" | `/disclosure/new?case=<id>&additional=1` | như trên | — |
| `/disclosure/cases/[id]` | bấm cả hàng | `/disclosure/<disclosureId>` | — | bước 3 |
| `/disclosure/cases/[id]` | ⋯ "Ticket Panel" | `?dialog=disclosure-ticket&ticket=<id>` (cùng trang) | đóng bỏ `dialog`, `ticket` | bước 5 |
| `/disclosure` | bấm cả hàng hoặc link Client | `/disclosure/<id>` | — | — |
| `/disclosure` | nút chính "Disclosure Affidavit" | `?dialog=disclosure-affidavit` | Generate PDF → toast, đóng dialog | — |
| `/disclosure` | ⋯ đầu trang | `?dialog=disclosure-affidavit&mode=multiple` | như trên | — |
| `/disclosure` | liên kết dưới tiêu đề | `/disclosure/overdue`, `/disclosure/ready`, `/disclosure/unsent` | breadcrumb "Disclosure" quay về `/disclosure` | bước 4, 5 |
| `/disclosure/[id]` | "Save" (tạo) | cùng trang với id mới | toast "Request saved" | bước 3 |
| `/disclosure/[id]` | "Save" (sửa) | ở lại | toast "Request saved" | — |
| `/disclosure/[id]` | "Generate PDF" | ở lại | toast "PDF generated"; mục "PDF Documents" thêm một dòng | bước 3 |
| `/disclosure/[id]` | "Mark as Sent" → `disclosure-mark-sent` | ở lại, trang chuyển sang chế độ đã gửi (chỉ đọc, nút chính "Resend") | toast "Request marked as sent" | bước 3 |
| `/disclosure/[id]` | footer "Cancel Request" (`deleteLabel`) → `disclosure-cancel-request` | `/disclosure` | toast "Request cancelled" | — |
| `/disclosure/[id]` | footer "Cancel" | tạo mới (`id=new`): `/disclosure/cases/<caseId>` (case của `?case=`); sửa: `router.back()`, không có lịch sử thì `/disclosure` | bỏ thay đổi chưa lưu | — |
| `/disclosure/[id]` | nút "Manage Items" (chỉ Additional) | `?dialog=disclosure-missing-items` | đóng → lưới "Missing Items" nạp lại | — |
| `/disclosure/overdue` | bấm cả hàng hoặc ⋯ "Open Ticket" | `/disclosure/cases/<caseId>?dialog=disclosure-ticket&ticket=<ticketId>` | — | bước 4 |
| `/disclosure/overdue` | ⋯ "Resend" → `disclosure-resend` | ở lại | toast "Request resent"; cột ngày yêu cầu và số ngày cập nhật | bước 4 |
| `/disclosure/ready` | ⋯ "Mark as Received" → `disclosure-mark-received` | ở lại | toast "Marked as received"; hàng rời danh sách | bước 5 |
| `/disclosure/unsent` | bấm cả hàng hoặc ⋯ "Open" | `/disclosure/<id>` | — | bước 3 |
| ticket dialog (`/disclosure/cases/[id]`) | dòng "Requests of Ticket" → "Open" | `/disclosure/<disclosureId>` | — | — |
| Trang đầu (`/`) | link của ba khối Today | `/disclosure/overdue`, `/disclosure/ready`, `/disclosure/unsent` | — | bước 4, 5 |
| Client (clients): nút "Disclosure Affidavit" | bấm | `/disclosure?dialog=disclosure-affidavit&client=<clientId>` (bản thường) | đóng → ở `/disclosure` | — |

Quy ước chung: bấm cả hàng mở trang chi tiết; nút chính ở đầu trang; dialog mở bằng `?dialog=`, đóng bỏ tham số (`useDialogParam`); lưu → toast; breadcrumb luôn về trang cha.

## /disclosure — `page-disclosure-list` (trang) · nguồn SCR-DISC-09
**Thiết kế**
- **Mục đích:** tìm một request đã lập (FULL hay Additional; chưa gửi, đã gửi hay đã huỷ) để mở lên sửa, gửi lại hoặc huỷ; từ đây sang ba hàng đợi theo dõi (SCR-DISC-09).
- **Phải thấy ngay:** cột loại request (`Disclosure.ynAdditional`), cột "Status" (BR-DISC-28, BR-DISC-21, BR-DISC-11), các POT còn trên request (dòng khác `Cancelled`), ngày gửi gần nhất (`Disclosure.DateRequested`), cờ có PDF; ba liên kết "Overdue", "Ready for Pickup", "Unsent requests" kèm số đếm.
- **Trạng thái màn:** chưa có request → bảng rỗng "No disclosure requests yet." (mô tả "Requests are created from a case."; không có nút tạo vì tạo bắt đầu từ Case); lọc/tìm không ra → "No request matches your filters." ; hai vai như nhau; request chưa gửi mở sửa được, đã gửi mở chỉ đọc (BR-DISC-22).
- **Nút:** chính ["Disclosure Affidavit"] · phụ — · ⋯ đầu trang ["Disclosure Affidavit for Multiple Faxed Requests"] · ⋯ hàng ["Open", "Resend" (mờ khi Status ≠ Sent), "Cancel Request" (mờ khi Status ≠ Unsent; danh sách này không có nút nguy hiểm nổi)] · không có nút mờ.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader`(title "Disclosure", primary, more, `children` = hàng ba liên kết) · `DataTable fillHeight` (`toolbarStart` = `StatusTabs` "Status" + `Select` "Type"; ô tìm "Search").

**File:** `app/disclosure/page.tsx` (re-export) · `src/pages/disclosure-list/index.tsx` · `src/pages/disclosure-list/ui/affidavit-dialog.tsx` (khối dưới) · dùng `features/disclosure-flow` (`useRequestRows`, `RequestStatusBadge`, `disclosure-resend`, `disclosure-cancel-request`).
**Dữ liệu:** `useRequestRows()` ghép mỗi `Disclosure` với `Client` (`Lastname, FirstName`), `Case.FileNumber`, dòng `DisclosureTickets` (POT các dòng khác `Cancelled`, nối bằng ", "), `requestStatus` (L2), `hasPdf` (L3). Mặc định hiện cả request đã huỷ trong tab "All". Sắp mặc định `Created` giảm dần. Số đếm tab theo từng trạng thái; ô tìm khớp tên client, File #, POT (không phân biệt hoa thường). Số đếm ba liên kết = `useOverdueRows().length`, `useReadyRows().length`, `useUnsentRows().length`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Search" | ô tìm | `DataTable.search.searchLabel="Search"`, placeholder "Client, file # or POT" | `input-disclosure-requests-search` | — | — |
| "Status" | lọc trạng thái | `StatusTabs aria-label="Status"` tab "All", "Unsent", "Sent", "Cancelled" kèm số đếm | `disclosure-list-tabs` (`-all|unsent|sent|cancelled`) | — | định nghĩa như cột trạng thái |
| "Type" | lọc loại | `Select label="Type"` option "All" (mặc định), "Full", "Additional" `[ĐỀ XUẤT]` đặt trong `toolbarStart` cạnh tab, `className="w-40"` | `select-disclosure-list-type` | — | `Disclosure.ynAdditional` |
| "Client" | `fkClientID` | cột 1, `Link` tới `/disclosure/<id>`, width 208 | `th-disclosure-requests-client` | — | `Lastname, FirstName` |
| "Case" | `fkTicketFileNumberID` | cột, `Mono` File #, width 96 | `th-disclosure-requests-case` | — | — |
| "Type" | `ynAdditional` | cột, width 112 | `th-disclosure-requests-type` | — | "Full"/"Additional" |
| "Tickets" | các POT | cột (chuỗi, cắt "…"), không `width` | `th-disclosure-requests-tickets` | — | dòng khác `Cancelled` |
| "Status" | trạng thái request | cột, `RequestStatusBadge`, width 112 | `th-disclosure-requests-status` | — | BR-DISC-28/21/11 |
| "Date Sent" | `DateRequested` | cột `DateCell`, width 136, trống khi chưa gửi | `th-disclosure-requests-date-sent` | — | D-DISC-21 |
| "Created" | `DateCreated` | cột `DateCell`, width 136, sắp được | `th-disclosure-requests-created` | — | sắp mặc định giảm dần |
| "PDF" | có PDF | cột "Yes"/"No", width 80 | `th-disclosure-requests-pdf` | — | BR-DISC-28 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Disclosure Affidavit" (`disclosure-list-btn-affidavit`) | luôn | mở `?dialog=disclosure-affidavit` | khối dưới |
| ⋯ đầu trang (`disclosure-list-btn-more`) → "Disclosure Affidavit for Multiple Faxed Requests" (`disclosure-list-btn-affidavit-multiple`) | luôn | mở `?dialog=disclosure-affidavit&mode=multiple` | khối dưới |
| liên kết "Overdue" / "Ready for Pickup" / "Unsent requests" (`disclosure-list-link-overdue`, `-ready`, `-unsent`) | luôn; số đếm là `<span class="tabular-nums text-fg-muted">` ngoài `Link` (không nằm trong tên liên kết) | điều hướng | `/disclosure/overdue`, `/ready`, `/unsent` |
| bấm cả hàng / ⋯ "Open" (`disclosure-requests-btn-open`) | luôn | điều hướng | `/disclosure/<id>` |
| ⋯ "Resend" (`disclosure-requests-btn-resend`) | `isDisabled` khi Status ≠ Sent, `disabledReason` "This request has not been sent yet." (BR-DISC-15) | mở `disclosure-resend`; hết ticket đạt BR-DISC-15 thì `toast.error(msg("MSG_DISC_E06"))` | MSG_DISC_E06, C07, E16 |
| ⋯ "Cancel Request" (`disclosure-requests-btn-cancel`, `danger`) | `isDisabled` khi Status ≠ Unsent, `disabledReason` "A sent request cannot be cancelled. Cancel its tickets instead." (BR-DISC-21) | mở `disclosure-cancel-request` | MSG_DISC_C06 (biến thể 2); toast "Request cancelled" |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Lỗi tải: `DataTable error="Requests could not be loaded. Try again."`.

## /disclosure?dialog=disclosure-affidavit&mode=multiple — `page-disclosure-affidavit` (dialog trên /disclosure) · nguồn SCR-DISC-07
**Thiết kế**
- **Mục đích:** lập Disclosure Affidavit (DOC-DISC-03) cho các ticket của một client; bản `mode=multiple` (DOC-DISC-04) thêm danh sách ngày các lần gửi (REQ-DISC-17, REQ-DISC-18).
- **Phải thấy ngay:** danh sách "Tickets" của client (ticket có ít nhất một `DisclosureSend`, kể cả ticket đã huỷ khỏi request hay đã disposition, BR-DISC-25), "Agent", ba ô tuỳ chọn, và (bản multiple) "Faxed Request Dates" gợi ý từ `DisclosureSend.DateSent` (BR-DISC-26).
- **Trạng thái màn:** chưa có client → danh sách "Tickets" rỗng "Choose a client to list its tickets."; client không có ticket đã gửi → "This client has no ticket with a recorded disclosure request."; hai bản khác nhau ở một trường duy nhất ("Faxed Request Dates").
- **Nút:** chính ["Generate PDF"] (nút lưu của `FormDialog`, `submitLabel="Generate PDF"`) · phụ ["Cancel"] · ⋯ — · nguy hiểm — · mờ — .
- **Chế độ:** —
- **Bố cục:** `FormDialog size="lg"` slug `disclosure-affidavit`, title "Disclosure Affidavit" (hoặc "Disclosure Affidavit for Multiple Faxed Requests" khi `mode=multiple`) · `FormSection` "Client and tickets" (ComboBox "Client" `[ĐỀ XUẤT]` chỉ hiện khi URL không có `&client=`; khi có thì `ReadOnlyField` "Client"; DataTable chọn nhiều "Tickets") · `FormSection` "Affidavit" ("Agent", "Date Served", "Person Served", "Served By") · `FormSection` "Faxed request dates" (chỉ multiple).

**File:** `src/pages/disclosure-list/ui/affidavit-dialog.tsx` (mount trong `src/pages/disclosure-list/index.tsx`, `useDialogParam("disclosure-affidavit")`; đọc `mode` và `client` bằng `useSearchParams`).
**Dữ liệu:** client = `?client` hoặc ô "Client" (ComboBox `useClients()` chưa xoá mềm); tickets = `useTickets()` của client chưa `ynDeleted` mà `useDisclosureSends()` có dòng `fkTicketID`; mỗi hàng: POT, "Case" File #, "Last Sent" = max `DateSent`. Agents = `useAgents()` bỏ `ynDeleted`, bỏ Agent có `AgentStatus.ynIsAgentActive = false`, và nếu `ProgramSettings.fkCompanyInstallID` có giá trị thì chỉ `fkCompanyID === fkCompanyInstallID` (BR-DISC-25). "Faxed Request Dates" khởi tạo = hợp không trùng của `DateSent` các ticket đã chọn, tính lại khi đổi lựa chọn ticket (BR-DISC-26).
**Trường** (đúng thứ tự SCR-DISC-07)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Client" `[ĐỀ XUẤT]` | (chọn client; SCR mở từ màn client) | `ComboBox` / `ReadOnlyField` | `input-disclosure-affidavit-client` | Có khi không có `&client` | — |
| "Tickets" | ticket của client | `DataTable selectionMode="multiple"`, cột "POT", "Case", "Last Sent" | `tbl-disclosure-affidavit-tickets` | Có | VAL-DISC-08 → `error=msg("MSG_GLOBAL_E18")` dưới bảng |
| "Agent" | Agent | `ComboBox` options = agents ở trên | `input-disclosure-affidavit-agent` | Có | BR-DISC-25 → MSG_DISC_E13 |
| "Date Served" | ngày | `DatePicker` | `input-disclosure-affidavit-date-served` | Không | D-DISC-23 |
| "Person Served" | text | `TextField` | `input-disclosure-affidavit-person-served` | Không | — |
| "Served By" | cách gửi | `Select` option "Personally Served", "Faxed" | `select-disclosure-affidavit-served-by` | Không | — |
| "Faxed Request Dates" (chỉ `mode=multiple`) | danh sách ngày | một danh sách các ngày (mỗi ngày là hàng chữ + `IconButton label="Remove date"`), dưới có `DatePicker` "Add date" + nút `secondary` "Add" | `input-disclosure-affidavit-faxed-dates` (nhóm), `-add` | Có ít nhất một ngày | BR-DISC-25 → MSG_DISC_E15 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Generate PDF" (`disclosure-affidavit-btn-save`) | luôn | kiểm VAL-DISC-08, BR-DISC-25 (cộng dồn lỗi vào `ErrorSummary` + lỗi tại ô); hợp lệ thì `toast.success("Affidavit PDF generated")`, đóng dialog | MSG_GLOBAL_E18, MSG_DISC_E13, MSG_DISC_E15, MSG_GLOBAL_E14 (không dùng, mock không lỗi) |
| "Cancel" (`disclosure-affidavit-btn-cancel`) | luôn | đóng, bỏ `dialog` và `mode` | — |
| "Add" (`disclosure-affidavit-btn-add`) | `DatePicker` "Add date" có giá trị và chưa trùng | thêm ngày vào danh sách (sắp tăng) | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Danh sách ngày rỗng sau khi bỏ hết: lỗi `msg("MSG_DISC_E15")` dưới nhóm khi bấm Generate PDF.

## /disclosure/[id] — `page-disclosure-request` (trang; id `new` = chế độ tạo) · nguồn SCR-DISC-01
**Thiết kế**
- **Mục đích:** lập hoặc sửa một request, kiểm số fax, sinh PDF rồi đánh dấu đã gửi (hoặc gửi lại); huỷ cả request nếu lập nhầm (SCR-DISC-01).
- **Phải thấy ngay:** Client và Case; loại request và trạng thái chưa gửi/đã gửi (BR-DISC-11); lưới "Tickets" kèm POT, "Offence Date", ngày xử, toà, trạng thái disclosure của ticket (BR-DISC-16); số fax "Confirm Fax #" điền sẵn (BR-DISC-06); với Additional: "Missing Items" và nội dung (BR-DISC-23); danh sách bản PDF đã sinh. Cảnh báo/lỗi hiện tại nơi bấm: MSG_DISC_E02, E11 (sinh PDF); E04, E05, W02, W03 (đánh dấu gửi); E06 (gửi lại); W01 (khác Part/office).
- **Trạng thái màn:**
  - request chưa gửi (hoặc tạo mới) → form sửa liền (`FormPage`): mọi ô sửa được, có "Save", "Generate PDF", "Mark as Sent" và "Cancel Request" (nút Delete của footer đổi chữ bằng `deleteLabel`);
  - request đã gửi → trang chỉ đọc (cùng gốc `page-disclosure-request`): nút chính "Resend"; "Generate PDF" và "Mark as Sent" mờ, `disabledReason` "This request has already been sent. Create a new request to change it." (BR-DISC-11/22) `[ĐỀ XUẤT]`; không có "Cancel Request" (BR-DISC-21);
  - request đã huỷ (`ynDeleted`) → như đã gửi nhưng không có "Resend", thêm `Banner tone="danger"` "Cancelled on {date}: {DeleteReason}";
  - không có ticket nào chọn được → lưới rỗng "No ticket on this case can be added to a request." , "Save" bị chặn bởi VAL-DISC-08 (EC-DISC-06);
  - chưa sinh PDF → mục "PDF Documents" rỗng, "Mark as Sent" bị chặn bởi MSG_DISC_E04;
  - id không có → `EmptyState` "This request does not exist." + `Link` "Back to Disclosure"; `id=new` thiếu `?case` → `EmptyState` "Open a case and choose Disclosure Request to start a request." + `Link` "Go to Cases" (`/cases`).
- **Nút:** chính: chưa gửi/tạo = "Save" (nút lưu của `FormPage` ở chân form; `PageHeader` không có `primary`), đã gửi = ["Resend"] (đặt ở `PageHeader.primary`) · phụ ["Generate PDF", "Mark as Sent"] (`PageHeader.secondary`) · ⋯ — · nguy hiểm ["Cancel Request"]: nút `danger` sát trái chân form của `FormPage` (`deleteLabel="Cancel Request"`, `onDelete` mở `ReasonDialog`), chỉ truyền `onDelete` khi request chưa gửi và đã lưu (đã gửi: không có, theo SCR) · mờ: "Generate PDF" khi form có thay đổi chưa lưu — lý do "Save your changes first." (giữ BR-DISC-11); "Generate PDF" và "Mark as Sent" khi đang tạo mới (chưa có id) — lý do "Save the request first."
- **Chế độ:** sửa liền (không có `?edit=1`).
- **Bố cục:**
  - chưa gửi/tạo: `FormPage slug="disclosure-request"` (breadcrumbs "Disclosure › {Client}", title "Disclosure Request" hoặc "Additional Disclosure Request" + client, `status`=`RequestStatusBadge`, `before` = `SummaryStrip`) · `FormSection` "Request" (Client, Case, Type) · `FormSection` "Tickets" · `FormSection` "Delivery" ("Confirm Fax #") · (Additional) `FormSection` "Missing items" · `FormSection` "PDF Documents";
  - đã gửi/huỷ: `PageBody` · `PageHeader` · `Banner` (nếu huỷ) · `SummaryStrip` · `InfoPanel` (nhóm "Request": Client, Case, Type; "Delivery": Confirm Fax #, Date Sent; "Missing items": nội dung, chỉ Additional) · `Tabs variant="card"` ("Tickets", "PDF Documents", đều có `count`).
- `SummaryStrip data-testid="pnl-disclosure-request-summary"` (4 ô, `[ĐỀ XUẤT]` từ trường có sẵn): "Type" (`type`), "Tickets" (`tickets`, số dòng chưa Cancelled), "Date Sent" (`date-sent`, `DateRequested` hoặc trống), "PDF" (`pdf`: "Up to date" / "Out of date" / "None" theo L3; `tone="danger"` khi "Out of date").

**File:** `app/disclosure/[id]/page.tsx` (re-export) · `src/pages/disclosure-request/index.tsx` (đọc `useParams().id`, `?case`, `?additional`) · `ui/request-form.tsx` (chưa gửi/tạo) · `ui/request-view.tsx` (đã gửi/huỷ) · `ui/missing-items-dialog.tsx` (khối dưới).
**Dữ liệu:** `getDisclosure(id)`; dòng = `useDisclosureTickets()` lọc `fkDisclosureID`; request mới: `fkClientID` và `fkTicketFileNumberID` lấy từ `?case` (client của case), `ynAdditional = additional === "1"`. Lưới "Tickets" (form) = L5 `eligibleTickets` cộng ticket đang trên request; chọn sẵn các ticket đang là dòng chưa `Cancelled`; tạo mới thì chưa chọn gì. `DataTable selectionMode="multiple" selectedKeys onSelectionChange` (Set giữ thứ tự chọn = `SortOrder`), `dependencies={[selected]}`. Cột lưới: "POT" (`Mono`), "Offence Date" (`Case.TicketDate`, `DateCell`), "Court Date" `[ĐỀ XUẤT]` (`Case.1stApp`), "Court" (`Court.CourtName`), "Disclosure" `[ĐỀ XUẤT]` (`DisclosureStateBadge` L1/L1-line). Dưới lưới `<p class="text-caption text-fg-muted">` "The first ticket selected sets the fax number and office." `[ĐỀ XUẤT]` (BR-DISC-10). "PDF Documents" = `useDisclosurePdfs()` của request, cột "Generated" (`DateGenerated`), "Generated By" (`fkGeneratedByUserID` → `User.FullName`), "Court" (`fkCourtID`), "Fax #" (`PrintedFaxArea-PrintedFaxNum`), cột cuối nút `ghost` "Open" gọi `openSnapshot(pdf.fkSnapshotID)` của `@/entities/snap-shot` (toast "Opened <ReportName>"). Ô fax tạo mới: `prefillFax` của ticket đầu mỗi khi ticket đầu đổi **và** người dùng chưa gõ vào ô; sửa thì giữ số đã lưu.
**Trường** (đúng thứ tự SCR-DISC-01)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Client" | `fkClientID` | `ReadOnlyField` chứa `Link` tới `/clients/<id>` | `input-disclosure-request-client` | Có (chỉ đọc) | theo màn Case mở |
| "Case" | `fkTicketFileNumberID` | `ReadOnlyField mono` chứa `Link` tới `/cases/<id>` (File #) | `input-disclosure-request-case` | Có (chỉ đọc) | D-DISC-05 |
| "Type" `[ĐỀ XUẤT]` | `ynAdditional` | `ReadOnlyField` "Full"/"Additional" | `input-disclosure-request-type` | — | không đổi sau khi lập |
| "Tickets" | dòng DisclosureTickets | `DataTable selectionMode="multiple"` (xem "Dữ liệu"), `aria-label="Tickets"` | `tbl-disclosure-tickets` | Có | VAL-DISC-08 → `Banner tone="danger"` `banner-disclosure-request-tickets` với `msg("MSG_GLOBAL_E18")` khi Save; chọn ticket đang có request khác → hộp `disclosure-w02` (BR-DISC-03); bỏ ticket đã lưu khỏi request → hộp `disclosure-cancel-ticket` (lý do) khi Save (BR-DISC-21) |
| "Confirm Fax #" | `FaxArea`, `FaxNum` | `TextField` một ô, `description="Area code and number, e.g. 416-555-0231"` | `input-disclosure-request-fax` | Trước khi sinh PDF | VAL-DISC-01 → MSG_DISC_E02 khi Generate PDF; lưu được để trống |
| "Missing Items" (chỉ Additional) | chọn `AdditionalDisclosureItem` | `Select` options = mục `ynActive && !ynDeleted` (nhãn = `ShortForm`, trống thì 40 ký tự đầu của `Description`); chọn một mục thì nối `Description` vào "Items requested" (nếu chưa có) rồi trả `Select` về trống (BR-DISC-23); cạnh đó nút `secondary` "Manage Items" | `select-disclosure-request-missing-items`, `disclosure-request-btn-manage-items` | Trước khi sinh PDF | VAL-DISC-06 |
| "Items requested" `[ĐỀ XUẤT]` (chỉ Additional) | `AdditionalText` | `TextField multiline rows={4}`, mỗi mục một dòng | `input-disclosure-request-additional-text` | Trước khi sinh PDF | VAL-DISC-06 → MSG_DISC_E11 khi Generate PDF |
| "PDF Documents" `[ĐỀ XUẤT]` | `DisclosurePdf` | `DataTable aria-label="PDF Documents"` chỉ đọc | `tbl-disclosure-pdfs` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`disclosure-request-btn-save`, nút lưu của `FormPage`) | chỉ chưa gửi/tạo | kiểm VAL-DISC-08; `saveRequest`: tạo/sửa `Disclosure` (`LastEditedAt` = bây giờ; `DateCreated`, `fkCreatedByUserID` khi tạo), thêm dòng `NotSent` cho ticket mới theo thứ tự chọn, đặt `Cancelled` (kèm lý do, người, ngày) cho ticket bị bỏ | toast "Request saved"; tạo mới → `/disclosure/<newId>`; MSG_GLOBAL_E18 |
| "Cancel" (`disclosure-request-btn-cancel`) | chỉ chưa gửi/tạo | bỏ thay đổi; đích như bảng "Luồng" | — |
| "Generate PDF" (`disclosure-request-btn-generate-pdf`) | chỉ chưa gửi/tạo; mờ khi chưa lưu hoặc form có thay đổi chưa lưu | thứ tự kiểm: fax (E02), Additional text (E11), L7 `missingForPdf` (tất cả các trường thiếu gom một lần bằng `Banner tone="danger"` `banner-disclosure-request-errors` với `msg("MSG_GLOBAL_E13")` + danh sách); rồi L9 khác Part/office → `disclosure-w01`; xác nhận → `createDisclosurePdf` (`fkSnapshotID` = `fkSnapshotID` của PDF mới nhất của request, nếu chưa có thì `"snp-0024"` — mock; `fkCourtID` = court hiện tại; `PrintedFax*` = số fax) và `createDisclosurePdfTicket` cho từng ticket (giá trị hiện tại của ticket/case) | toast "PDF generated"; MSG_DISC_E02, E11, GLOBAL_E13, W01 |
| "Mark as Sent" (`disclosure-request-btn-mark-sent`) | chỉ chưa gửi, đã lưu; mờ khi tạo mới / đã gửi | thứ tự: (1) `pdfUpToDate` sai → `toast.error(msg("MSG_DISC_E04"))`; (2) kiểm lại từng ticket BR-DISC-01/04/05 và court đổi so với `latestPdf.fkCourtID` → `disclosure-e05`; (3) L10 → `disclosure-w02`; (4) L8 không rỗng → `disclosure-w03`; (5) `disclosure-mark-sent`; xác nhận → `markSent` (BR-DISC-14): `Disclosure.DateRequested`, dòng `NotSent`→`Sent`; FULL: mỗi ticket `updateTicket({ fkDisclosureID, DateDisclosureRequested, ynDisclosureRequested: true, DateDisclosureReady: undefined })`; Additional: `DateRequested` của từng dòng, không chạm Ticket; `createDisclosureSend` mỗi ticket (`ynResend:false`, `fkSentByUserID` = user hiện tại, `fkDisclosurePdfID` = PDF mới nhất) | toast "Request marked as sent"; trang chuyển sang chế độ đã gửi; MSG_DISC_E04, E05, W02, W03, C04, E16, GLOBAL_E13 |
| "Resend" (`disclosure-request-btn-resend`, `PageHeader.primary`) | chỉ đã gửi | không còn ticket đạt BR-DISC-15 → `toast.error(msg("MSG_DISC_E06"))`; còn thì `disclosure-resend`; xác nhận → `resend`: `Disclosure.DateRequested`; FULL: `updateTicket({DateDisclosureRequested})` cho ticket đạt; Additional: `DateRequested` dòng; `createDisclosureSend` (`ynResend:true`) | toast "Request resent"; MSG_DISC_E06, C07, E16 |
| "Cancel Request" (`disclosure-request-btn-delete`, `danger`, chân form, `deleteLabel`) | chỉ chưa gửi và đã lưu (không truyền `onDelete` ở trường hợp khác) | mở `disclosure-cancel-request`; xác nhận → `cancelRequest`: `Disclosure.ynDeleted=true` + `DeleteReason`, `fkDeletedByUserID`, `DateDeleted`; dòng `NotSent`→`Cancelled` (cùng lý do); không chạm Ticket | toast "Request cancelled" → `/disclosure`; MSG_DISC_C06 |
| "Manage Items" (`disclosure-request-btn-manage-items`) | chỉ Additional chưa gửi | `?dialog=disclosure-missing-items` | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Lưu trùng thời điểm với người khác (MSG_GLOBAL_E05) và lỗi PDF (MSG_GLOBAL_E14) không mô phỏng được ở mock — không dựng.

## /disclosure/[id]?dialog=disclosure-missing-items — `page-disclosure-missing-items` (dialog trên /disclosure/[id]) · nguồn SCR-DISC-06
**Thiết kế**
- **Mục đích:** thêm, sửa, tắt, xoá danh mục mục còn thiếu ngay từ màn lập Additional (REQ-DISC-16).
- **Phải thấy ngay:** danh sách mục (nhãn ngắn, nội dung, đang dùng) và form của mục đang chọn; mục đã dùng chỉ tắt được.
- **Trạng thái màn:** chưa có mục → bảng rỗng "No missing items yet." + nút `secondary` "New item"; mục đã dùng (`ynUsed`) → "Delete" mờ, `deleteDisabledReason` `msg("MSG_GLOBAL_E24")`; không phân quyền theo vai.
- **Nút:** chính ["Save"] · phụ ["New item" (đầu danh sách), "Deactivate"/"Activate" (`extraActions`)] · nguy hiểm ["Delete"] (nút `danger` của `FormFooter`, chỉ mục chưa dùng) · "Close" = Cancel/nút đóng của dialog.
- **Chế độ:** sửa liền trong dialog.
- **Bố cục:** `FormDialog size="lg"` slug `disclosure-missing-items`, title "Missing Items" · `DataTable` nhỏ ("Items", chọn một hàng để sửa; `tbl-disclosure-items`) · `FormSection` "Item" (ba trường).

**File:** `src/pages/disclosure-request/ui/missing-items-dialog.tsx` (mount trong trang cha, `useDialogParam("disclosure-missing-items")`).
**Dữ liệu:** `useAdditionalDisclosureItems()` chưa `ynDeleted`; cột "Short Form" (trống thì để trống ô), "Full text" (cắt), "Status" (Badge "Active"/"Inactive"), "Used" (Yes/No). Chọn hàng → nạp vào form; "New item" → form trống, `ynActive` = true. Đóng dialog: lưới "Missing Items" của trang cha tự nạp lại (cùng store).
**Trường** (đúng thứ tự SCR-DISC-06)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Short Form (As it appears in the List)" | `ShortForm` | `TextField` (span 6) | `input-disclosure-items-short-form` | Không | — |
| "Full text to be added to the Request" | `Description` | `TextField multiline rows={4}` | `input-disclosure-items-description` | Có | VAL-DISC-09 → MSG_GLOBAL_E13 |
| "Active" | `ynActive` | `Checkbox` | `input-disclosure-items-active` | Không | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Save" (`disclosure-missing-items-btn-save`) | luôn | tạo/sửa mục; mục mới `ynUsed=false`, `ynActive` theo ô | toast "Item saved"; MSG_GLOBAL_E13 |
| "Deactivate" / "Activate" (`disclosure-missing-items-btn-toggle`, `extraActions`) | chỉ mục đã chọn; chữ theo `ynActive` | đổi `ynActive` | toast "Item deactivated"/"Item activated" |
| "Delete" (`disclosure-missing-items-btn-delete`) | mục đã chọn; mờ khi `ynUsed` (lý do `msg("MSG_GLOBAL_E24")`) | mở `ReasonDialog` slug `disclosure-item-delete` ("Delete item", nút "Delete"); xác nhận → `update` `ynDeleted/DeleteReason/fkDeletedByUserID/DateDeleted` | toast "Item deleted"; VAL-DISC-07 |
| "New item" (`disclosure-missing-items-btn-new`) | luôn | xoá chọn, form trống | — |
| "Cancel" (`disclosure-missing-items-btn-cancel`) | luôn | đóng dialog | — |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /disclosure/cases/[id] — `page-disclosure-case` (trang) · nguồn SCR-DISC-08
**Thiết kế**
- **Mục đích:** xem mọi request FULL và Additional của một Case theo từng ticket, mở request để gửi/gửi lại, ghi đã nhận, đã xem xét, sửa/bỏ ngày, huỷ ticket khỏi request (tab "Disclosure" của Case Details, REQ-DISC-08/09/10/19).
- **Phải thấy ngay:** Request FULL: mỗi ticket một dòng — POT, ngày yêu cầu, sẵn để lấy, đã nhận, đã xem xét, trạng thái, `LineStatus`; Additional: POT, mục thiếu, ngày yêu cầu, đã nhận, đã xem xét, trạng thái, `LineStatus`.
- **Trạng thái màn:** không có request FULL → vùng FULL rỗng "No full disclosure request on this case yet." + nút `secondary` "Disclosure Request"; không có Additional → "No additional request yet." (mô tả "An additional request needs a ticket whose full request has been reviewed."); hai vai như nhau; case không có → `EmptyState` "This case does not exist.".
- **Nút:** chính ["Disclosure Request"] · phụ ["New Additional Request"] · ⋯ — · hàng ⋯ ["Open Request", "Ticket Panel", "Mark as Received", "Mark as Reviewed", "Edit / Clear Date", "Cancel from Request"] · mờ: mục ⋯ sai trạng thái dùng `RowAction.isDisabled` + `disabledReason` (bảng "Hành động"); "Mark as Reviewed" ẩn hẳn khi đã có ngày xem xét (SCR-DISC-02 ghi "ẩn").
- **Chế độ:** —
- **Bố cục:** `PageBody` · `PageHeader` (breadcrumbs "Cases" → `/cases`, "{File #}" → `/cases/<id>`, "Disclosure"; title "Disclosure" + `Mono` File # + tên client; `primary`, `secondary`) · hai khối xếp dọc, mỗi khối là `<section>` có `<h2>` "Full Request" / "Additional" và một `DataTable` không thẻ.

**File:** `app/disclosure/cases/[id]/page.tsx` (re-export) · `src/pages/disclosure-case/index.tsx` · `src/pages/disclosure-case/ui/ticket-dialog.tsx` (khối dưới) · dùng `features/disclosure-flow` (hộp thoại state).
**Dữ liệu:** `getCase(id)`, `useClients`; dòng FULL = `useDisclosureTickets()` mà `fkDisclosureID` thuộc `Disclosure` của case, `!ynDeleted`, `ynAdditional=false`, ghép `Ticket` (POT, 4 ngày). Ngày chỉ hiện ở dòng mà `ticket.fkDisclosureID === dòng.fkDisclosureID` (request FULL hiện hành); dòng của request FULL cũ để trống các ngày và `Status` (D-DISC-50). Dòng Additional = các dòng của request `ynAdditional=true`, ngày lấy từ dòng. Sắp: ngày yêu cầu giảm dần. Số hàng nhỏ nên không cần ô tìm/tab (SCR không có).
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "POT" `[ĐỀ XUẤT]` | `Ticket.POT` | cột 1 (FULL và Additional), `Link` tới request, `Mono`, width 136 | `th-disclosure-full-pot`, `th-disclosure-additional-pot` | — | — |
| "Date of Request" `[ĐỀ XUẤT]` (mượn nhãn SCR-DISC-02; SCR-DISC-08 không quote) | `Ticket.DateDisclosureRequested` / `DisclosureTickets.DateRequested` | cột `DateCell` width 136 | `th-…-requested` | — | — |
| "Ready for Pickup" `[ĐỀ XUẤT]` | `Ticket.DateDisclosureReady` | chỉ bảng FULL, `DateCell` width 136 | `th-disclosure-full-ready` | — | — |
| "Date Received" `[ĐỀ XUẤT]` | `DateDisclosureReceived` / `DateReceived` | `DateCell` width 136 | `th-…-received` | — | — |
| "Date Reviewed" `[ĐỀ XUẤT]` | `DateDisclosureReviewed` / `DateReviewed` | `DateCell` width 136 | `th-…-reviewed` | — | — |
| "Missing Items" `[ĐỀ XUẤT]` | `Disclosure.AdditionalText` | chỉ bảng Additional, cột chữ (cắt, đủ ở `title`) | `th-disclosure-additional-missing-items` | — | BR-DISC-23 |
| "Status" `[ĐỀ XUẤT]` | trạng thái (BR-DISC-16) | `DisclosureStateBadge`, width 144 | `th-…-status` | — | L1 |
| "Line" `[ĐỀ XUẤT]` | `LineStatus` | chữ "Not sent"/"Sent"/"Cancelled", width 104 | `th-…-line` | — | — |
Bảng FULL: `tbl-disclosure-full`, `data-row="disclosure-line" data-pot`; Additional: `tbl-disclosure-additional`.
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Disclosure Request" (`disclosure-case-btn-request`) | luôn | điều hướng | `/disclosure/new?case=<id>` |
| "New Additional Request" (`disclosure-case-btn-additional`) | luôn | điều hướng | `/disclosure/new?case=<id>&additional=1` |
| bấm cả hàng / ⋯ "Open Request" (`disclosure-full-btn-open`, `disclosure-additional-btn-open`) | luôn | điều hướng | `/disclosure/<disclosureId>` |
| ⋯ "Ticket Panel" (`…-btn-ticket`) | chỉ dòng FULL | `?dialog=disclosure-ticket&ticket=<ticketId>` | — |
| ⋯ "Mark as Received" (`…-btn-received`) | `isDisabled` khi dòng chưa `Sent` (lý do `msg("MSG_DISC_E14")`) hoặc đã có ngày nhận (lý do "Disclosure has already been received for this ticket." `[ĐỀ XUẤT]`) | `disclosure-mark-received` | toast "Marked as received"; MSG_DISC_C01, C03, E14, E08 |
| ⋯ "Mark as Reviewed" (`…-btn-reviewed`) | `isHidden` khi đã có ngày xem xét (BR-DISC-31); `isDisabled` khi chưa nhận (lý do `msg("MSG_DISC_E17")`) | `disclosure-mark-reviewed` | toast "Marked as reviewed"; MSG_DISC_E17 |
| ⋯ "Edit / Clear Date" (`…-btn-edit-date`) | dòng `Sent` | `disclosure-edit-date` | toast "Dates updated"; MSG_DISC_C05, E08 |
| ⋯ "Cancel from Request" (`…-btn-cancel-ticket`, `danger`) | dòng `Sent`; `isDisabled` khi đã có ngày nhận (lý do `msg("MSG_DISC_E09")`) | `disclosure-cancel-ticket`; ghi theo BR-DISC-20 (dòng → `Cancelled`; nếu là dòng `Sent` của request mà `Ticket.fkDisclosureID` trỏ thì xoá `fkDisclosureID`, `DateDisclosureRequested`, `DateDisclosureReady`, `ynDisclosureRequested=false`; dòng Additional không chạm Ticket) | toast "Ticket removed from request"; MSG_DISC_C06 |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /disclosure/cases/[id]?dialog=disclosure-ticket — `page-disclosure-ticket` (dialog trên /disclosure/cases/[id]) · nguồn SCR-DISC-02
**Thiết kế**
- **Mục đích:** bảng điều khiển disclosure của một ticket: bốn ngày của request FULL, trạng thái, mọi request chứa ticket, và các thao tác ghi ngày (REQ-DISC-07/08/09/10/19).
- **Phải thấy ngay:** "Date of Request", "Ready for Pickup", "Date Received", "Date Reviewed" (của request FULL, trên Ticket), trạng thái (BR-DISC-16), "Requests of Ticket" (mọi dòng của ticket kèm loại, `LineStatus`, và với Additional ba ngày).
- **Trạng thái màn:** ticket chưa có request → bốn ngày trống, Status trống, "Requests of Ticket" rỗng "This ticket is not on any request yet."; thiếu `&ticket` → ticket đầu của case (id nhỏ nhất chưa xoá, theo SCR-DISC-02 "thiếu thì ticket đầu của Case"); ticket không thuộc case → `EmptyState` "This ticket is not on this case.".
- **Nút:** chính: một nút duy nhất theo bước kế tiếp: ["Mark as Received"] khi Status = Awaiting hoặc Ready for Pickup, ["Mark as Reviewed"] khi Status = Received, không có nút chính khi Reviewed hoặc chưa có request · phụ ["Mark as Ready for Pickup", "Edit / Clear Date", và nút còn lại trong hai nút Received/Reviewed nếu không phải chính] · nguy hiểm ["Cancel from Request"] (đặt trái footer) · mờ: "Mark as Ready for Pickup" khi chưa có ngày yêu cầu (lý do `msg("MSG_DISC_E14")`) hoặc đã nhận (`msg("MSG_DISC_E07")`), ẩn hẳn khi đã có `DateDisclosureReady` (BR-DISC-18); "Mark as Received" khi chưa có ngày yêu cầu (`msg("MSG_DISC_E14")`); "Mark as Reviewed" khi chưa nhận (`msg("MSG_DISC_E17")`), ẩn hẳn khi đã có `DateDisclosureReviewed` (BR-DISC-31); "Cancel from Request" khi đã nhận (`msg("MSG_DISC_E09")`).
- **Chế độ:** —
- **Bố cục:** `Dialog size="lg"` slug `disclosure-ticket`, title "Ticket Disclosure" · `DialogBody slug` (dòng đầu `Mono` POT + `DisclosureStateBadge`; lưới 2×2 `DataField` bốn ngày; mục "Requests of Ticket" là `DataTable` nhỏ) · `DialogFooter` (nút theo trên).

**File:** `src/pages/disclosure-case/ui/ticket-dialog.tsx` (mount trong `index.tsx` của trang cha, `useDialogParam("disclosure-ticket")`, đọc `ticket`); dùng `ui/ticket-dates.tsx`.
**Dữ liệu:** ticket = `?ticket` hoặc ticket đầu (id nhỏ nhất, chưa xoá) của case; bốn ngày từ `Ticket`; dòng của ticket = `useDisclosureTickets()` lọc `fkTicketID` kèm `Disclosure` (loại Full/Additional). Cột "Requests of Ticket": "Type", "Line" (`LineStatus`), "Date of Request", "Date Received", "Date Reviewed" (ba ngày chỉ với Additional), cột cuối `Link` "Open" tới `/disclosure/<id>`.
**Trường** (đúng thứ tự SCR-DISC-02)
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Date of Request" | `Ticket.DateDisclosureRequested` | `DataField` + `DateCell` (sửa qua "Edit / Clear Date") | `pnl-disclosure-ticket-requested` | Không | VAL-DISC-03/04 |
| "Ready for Pickup" | `Ticket.DateDisclosureReady` | `DataField` + `DateCell` | `pnl-disclosure-ticket-ready` | Không | VAL-DISC-03…05 |
| "Date Received" | `Ticket.DateDisclosureReceived` | `DataField` + `DateCell` | `pnl-disclosure-ticket-received` | Không | VAL-DISC-03…05 |
| "Date Reviewed" | `Ticket.DateDisclosureReviewed` | `DataField` + `DateCell` | `pnl-disclosure-ticket-reviewed` | Không | VAL-DISC-11 |
| "Status" `[ĐỀ XUẤT]` | trạng thái | `DisclosureStateBadge` | `badge-disclosure-ticket-status` | — | BR-DISC-16 |
| "Requests of Ticket" | mọi dòng | `DataTable aria-label="Requests of Ticket"` | `tbl-disclosure-ticket-requests` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Mark as Received" (`disclosure-ticket-btn-received`) | như "Nút" | `disclosure-mark-received` (FULL, ghi `Ticket.DateDisclosureReceived`, giữ `DateDisclosureReady`) | toast "Marked as received"; MSG_DISC_C01, C03, E14, E08 |
| "Mark as Ready for Pickup" (`disclosure-ticket-btn-ready`) | như "Nút" | `disclosure-mark-ready` (ghi `Ticket.DateDisclosureReady`) | toast "Marked as ready for pickup"; MSG_DISC_C02, E07, E14, E08 |
| "Mark as Reviewed" (`disclosure-ticket-btn-reviewed`) | như "Nút" | `disclosure-mark-reviewed` | toast "Marked as reviewed"; MSG_DISC_E17 |
| "Edit / Clear Date" (`disclosure-ticket-btn-edit-date`) | có ngày yêu cầu | `disclosure-edit-date` | toast "Dates updated"; MSG_DISC_C05, E08 |
| "Cancel from Request" (`disclosure-ticket-btn-cancel-ticket`, `danger`) | có ngày yêu cầu; mờ khi đã nhận | `disclosure-cancel-ticket` | toast "Ticket removed from request"; MSG_DISC_C06, E09 |
| "Open" (`disclosure-ticket-link-open`) | mỗi dòng "Requests of Ticket" | điều hướng | `/disclosure/<id>` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn". Dialog đóng bằng nút X (`dialog-btn-close`) hoặc Esc, bỏ `dialog` và `ticket`.

## /disclosure/overdue — `page-disclosure-overdue` (trang) · nguồn SCR-DISC-03
**Thiết kế**
- **Mục đích:** theo dõi ticket đã gửi request mà chưa có disclosure và gửi lại khi cần (REQ-DISC-13).
- **Phải thấy ngay:** mỗi dòng: Client, POT, toà, ngày xử, ngày yêu cầu, số ngày kể từ ngày yêu cầu, loại request ("Full"/"Additional"); không có ngưỡng ngày, ticket đã qua ngày xử vẫn nằm trong danh sách (BR-DISC-17); vùng "Queued Reports" chỉ đọc (AutoDisc chưa yêu cầu).
- **Trạng thái màn:** không có ticket quá hạn → bảng rỗng "Nothing is overdue." ; "Queued Reports" rỗng → "No reports are queued."; hai vai như nhau.
- **Nút:** chính — · phụ ["Print List by ICON"] · ⋯ — · hàng ⋯ ["Resend", "Open Ticket"] · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody` (không `fill`, vì có hai bảng) · `PageHeader` (breadcrumbs "Disclosure" → `/disclosure`, "Overdue"; title "Overdue Disclosure"; `secondary`) · `DataTable` chính (`toolbarStart` = `Select` "Sort By") · `<section>` "Queued Reports" (`<h2>` + `DataTable` chỉ đọc).

**File:** `app/disclosure/overdue/page.tsx` (re-export) · `src/pages/disclosure-overdue/index.tsx` · dùng `useOverdueRows`, `useQueuedRows`, `disclosure-resend`.
**Dữ liệu:** `useOverdueRows()` (L4). Sắp theo "Sort By", mặc định "Date of Request" tăng (cũ nhất trước). Queued Reports: `useQueuedRows()`.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Sort By" | Sắp theo | `Select` option "Date of Request", "Court Date", "Client", "ICON" (`ICON` = `Icon.ICON` của `Case.fkIconID`) | `select-disclosure-overdue-sort-by` | Không | BR-DISC-17 |
| "Client" `[ĐỀ XUẤT]` | Client | cột 1 (`Lastname, FirstName`), width 200 | `th-disclosure-overdue-client` | — | — |
| "POT" `[ĐỀ XUẤT]` | `Ticket.POT` | cột `Mono`, width 136 | `th-disclosure-overdue-pot` | — | — |
| "Court" `[ĐỀ XUẤT]` | toà | cột, không `width` | `th-disclosure-overdue-court` | — | — |
| "Court Date" `[ĐỀ XUẤT]` | `Case.1stApp` | `DateCell overdue={ngày < hôm nay}`, width 136 | `th-disclosure-overdue-court-date` | — | — |
| "Date of Request" `[ĐỀ XUẤT]` | ngày yêu cầu | `DateCell`, width 136 | `th-disclosure-overdue-requested` | — | — |
| "Days Since Request" `[ĐỀ XUẤT]` | số ngày | số căn phải, width 144 | `th-disclosure-overdue-days` | — | BR-DISC-17 |
| "Type" | loại request | cột "Full"/"Additional", width 112 | `th-disclosure-overdue-type` | — | `ynAdditional` |
Vùng "Queued Reports" (`tbl-disclosure-queued`, aria-label "Queued Reports"): cột "Client" (`Lastname, FirstName`), "POT", "Trial Date" (`Case.1stApp`), "Send By" `[ĐỀ XUẤT]` (`1stApp − 9 tuần`, trống khi không có `1stApp`).
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Print List by ICON" (`disclosure-overdue-btn-print`) | luôn | `toast.info("Printing the list by ICON")` (DOC-DISC-05; mock không có file) | MSG_GLOBAL_E14 không dùng |
| bấm cả hàng / ⋯ "Open Ticket" (`disclosure-overdue-btn-open-ticket`) | luôn | điều hướng | `/disclosure/cases/<caseId>?dialog=disclosure-ticket&ticket=<ticketId>` |
| ⋯ "Resend" (`disclosure-overdue-btn-resend`) | luôn | `disclosure-resend` cho request của dòng; E06 như `/disclosure` | toast "Request resent"; MSG_DISC_C07, E06, E16 |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /disclosure/ready — `page-disclosure-ready` (trang) · nguồn SCR-DISC-04
**Thiết kế**
- **Mục đích:** ticket có disclosure sẵn để lấy, lọc theo toà, để sắp xếp đi lấy (REQ-DISC-14).
- **Phải thấy ngay:** Client, POT, toà, ngày xử, ngày sẵn để lấy; sắp theo ngày xử (BR-DISC-27).
- **Trạng thái màn:** không có ticket → "Nothing is ready for pickup."; lọc toà không có kết quả → "No ticket is ready at this court."; hai vai như nhau.
- **Nút:** chính — · phụ ["Print Report"] · ⋯ — · hàng ⋯ ["Mark as Received", "Open Ticket"] · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader` (breadcrumbs "Disclosure" → `/disclosure`, "Ready for Pickup"; title "Disclosure Ready for Pickup"; `secondary`) · `DataTable fillHeight` (`toolbarStart` = `Select` "Court").

**File:** `app/disclosure/ready/page.tsx` (re-export) · `src/pages/disclosure-ready/index.tsx` · `useReadyRows`, `disclosure-mark-received`.
**Dữ liệu:** `useReadyRows()` (L4), sắp `Case.1stApp` tăng; ô "Court" = các toà có trong kết quả (không dùng danh mục court còn hoạt động), option đầu "All courts".
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Court" | lọc toà | `Select` | `select-disclosure-ready-court` | Không | D-DISC-49 |
| "Client" `[ĐỀ XUẤT]` | Client | cột 1, width 200 | `th-disclosure-ready-client` | — | — |
| "POT" `[ĐỀ XUẤT]` | POT | `Mono`, width 136 | `th-disclosure-ready-pot` | — | — |
| "Court Name" `[ĐỀ XUẤT]` | toà | cột | `th-disclosure-ready-court` | — | — |
| "Court Date" `[ĐỀ XUẤT]` | ngày xử | `DateCell overdue={…}`, width 136 | `th-disclosure-ready-court-date` | — | — |
| "Ready for Pickup" `[ĐỀ XUẤT]` | `Ticket.DateDisclosureReady` | `DateCell`, width 144 | `th-disclosure-ready-ready` | — | — |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| "Print Report" (`disclosure-ready-btn-print`) | luôn | `toast.info("Printing the report")` (DOC-DISC-06) | — |
| ⋯ "Mark as Received" (`disclosure-ready-btn-received`) | luôn | `disclosure-mark-received`; xong hàng rời danh sách | toast "Marked as received"; MSG_DISC_C01, C03, E08 |
| bấm cả hàng / ⋯ "Open Ticket" (`disclosure-ready-btn-open-ticket`) | luôn | điều hướng | `/disclosure/cases/<caseId>?dialog=disclosure-ticket&ticket=<ticketId>` |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## /disclosure/unsent — `page-disclosure-unsent` (trang) · nguồn SCR-DISC-05
**Thiết kế**
- **Mục đích:** thấy các request đã lập mà chưa đánh dấu gửi để không bỏ sót request chưa fax (REQ-DISC-15).
- **Phải thấy ngay:** Client, case, loại request, các POT, ngày lập, cờ đã có/chưa có PDF (BR-DISC-28).
- **Trạng thái màn:** không có request chưa gửi → "No unsent requests."; request đã huỷ không hiện; hai vai như nhau.
- **Nút:** chính — · phụ — · ⋯ — · hàng ⋯ ["Open", "Cancel Request"] · mờ —.
- **Chế độ:** —
- **Bố cục:** `PageBody fill` · `PageHeader` (breadcrumbs "Disclosure" → `/disclosure`, "Unsent"; title "Unsent Requests") · `DataTable fillHeight`.

**File:** `app/disclosure/unsent/page.tsx` (re-export) · `src/pages/disclosure-unsent/index.tsx` · `useUnsentRows`, `disclosure-cancel-request`.
**Dữ liệu:** `useUnsentRows()` (L4); sắp `Created` giảm dần.
**Trường**
| Nhãn UI (nguyên văn) | Trường spec | Component + props chính | testid | Bắt buộc | Kiểm / MSG |
|---|---|---|---|---|---|
| "Client" `[ĐỀ XUẤT]` | Client | cột 1, `Link` tới request, width 208 | `th-disclosure-unsent-client` | — | — |
| "Case" `[ĐỀ XUẤT]` | File # | `Mono`, width 96 | `th-disclosure-unsent-case` | — | — |
| "Type" `[ĐỀ XUẤT]` | loại request | "Full"/"Additional", width 112 | `th-disclosure-unsent-type` | — | — |
| "Tickets" `[ĐỀ XUẤT]` | các POT | chuỗi | `th-disclosure-unsent-tickets` | — | — |
| "Created" `[ĐỀ XUẤT]` | `DateCreated` | `DateCell`, width 136 | `th-disclosure-unsent-created` | — | — |
| "PDF" `[ĐỀ XUẤT]` | cờ PDF | "Yes"/"No", width 80 | `th-disclosure-unsent-pdf` | — | BR-DISC-28 |
**Hành động**
| Nút / mục (testid) | Điều kiện hiện / mờ (lý do) | Kết quả | MSG / toast / điều hướng |
|---|---|---|---|
| bấm cả hàng / ⋯ "Open" (`disclosure-unsent-btn-open`) | luôn | điều hướng | `/disclosure/<id>` |
| ⋯ "Cancel Request" (`disclosure-unsent-btn-cancel`, `danger`) | luôn | `disclosure-cancel-request` | toast "Request cancelled"; MSG_DISC_C06 |
**Rỗng / lỗi / chỉ xem:** như "Trạng thái màn".

## Trang đầu
Ba khối do module sở hữu, đăng ký trong `src/pages/home/today.ts` (`TODAY`), vai: cả hai (bỏ `roles`), widget `src/widgets/disclosure-today/` xuất `OverdueDisclosureToday`, `ReadyForPickupToday`, `UnsentRequestsToday`. Mỗi khối là `TodayCard` tối đa 5 `TodayLine`.
| id | `source` | Tên khối (nguyên văn) | Đếm | Dòng (tối đa 5) | Link (`linkLabel` → href) | testid |
|---|---|---|---|---|---|---|
| `disclosure-overdue` | `REQ-DISC-13, BR-DISC-17` | "Overdue disclosure" | `useOverdueRows().length` (ticket FULL + dòng Additional); `tone="danger"` khi > 0 | cũ nhất trước: chữ chính "`Lastname` · `POT`", `aside` "{n} days" | "Open overdue list" → `/disclosure/overdue` | `card-disclosure-overdue` |
| `disclosure-ready` | `REQ-DISC-14, BR-DISC-27` | "Ready for pickup" | `useReadyRows().length`; `tone="default"` | theo ngày xử gần nhất: "`Lastname` · `POT`", `aside` = ngày xử (`formatDate`) | "Open ready list" → `/disclosure/ready` | `card-disclosure-ready` |
| `disclosure-unsent` | `REQ-DISC-15, BR-DISC-28` | "Unsent disclosure requests" | `useUnsentRows().length`; `tone="warning"` khi > 0 | mới lập trước: "`Lastname` · File #", `aside` "No PDF" nếu chưa có PDF, ngược lại "{n}d old" | "Open unsent requests" → `/disclosure/unsent` | `card-disclosure-unsent` |
Danh sách rỗng: `count=0`, không có dòng (vẫn giữ link).

## Tìm toàn cục
Không có.

## Đợt 1
`/disclosure` và `/disclosure/[id]` (param `dsc-0036`: request Additional chưa gửi, đã có PDF mới nhất; thấy đủ "Missing Items"). Dựng trước hai trang này (cùng `features/disclosure-flow`) và chờ người dùng duyệt ảnh. `/disclosure/[id]` mở `dsc-0030` (FULL chưa gửi, PDF còn mới) để thử "Mark as Sent" thành công; `dsc-0031…0037` thử các lỗi (xem `src/entities/README.md` mục disclosure).

## Đề xuất cho spec
1. SCR-DISC-07 không có trường chọn client (mở từ màn client) nhưng `/disclosure` cũng mở dialog này → thêm "Client" `[ĐỀ XUẤT]`; tạm: ô chỉ hiện khi URL không có `&client`.
2. SCR-DISC-01 gom "Số fax (FaxArea, FaxNum)" thành một nhãn "Confirm Fax #" → tạm: một ô, tách theo quy tắc BR-DISC-06 khi lưu.
3. "Cancel Request" của SCR-DISC-01 đặt ở chân form (`deleteLabel`, sát trái, `danger`), tách khỏi nút chính "Save".
4. SCR-DISC-02 ghi "ticket đầu" khi thiếu `&ticket` mà không định nghĩa thứ tự; tạm: id nhỏ nhất chưa xoá.
5. SCR-DISC-05 chỉ ghi "Open", BR-DISC-28 nói huỷ được → tạm: thêm "Cancel Request" vào ⋯ của dòng.
6. SCR-DISC-03/04 ghi cột không có nhãn trong ngoặc kép ("POT", "Court Date", "Days Since Request", "Court Name"…) → tạm đặt nhãn như bảng trên.
7. Nhãn trạng thái "Awaiting" cho "Chờ" (BR-DISC-16) chưa có trong spec tiếng Anh.
