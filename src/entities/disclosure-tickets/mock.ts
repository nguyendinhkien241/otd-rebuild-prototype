import type {
	DisclosureTickets,
	DisclosureTicketsLineStatus,
} from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const dt = (n: number, time: string) => `${d(n)}T${time}`;

// Disclosure ids dsc-0001..0040 (disclosure mock), ticket ids from the cases mock.
// FULL requests that were sent: every ticket line is Sent; the dates live on Ticket (D-DISC-67).
const SENT_FULL: [number, number[]][] = [
	[1, [1, 2]],
	[2, [4, 5]],
	[3, [7]],
	[4, [8]],
	[5, [10]],
	[6, [11]],
	[7, [13]],
	[8, [14, 15]],
	[9, [17]],
	[10, [20]],
	[11, [22]],
	[12, [23, 24]],
	[13, [25]],
	[14, [28]],
	[15, [30]],
	[16, [32, 34]],
	[17, [37, 38]],
	[18, [39]],
	[19, [43, 44]],
	[20, [45, 46]],
	[21, [47]],
	[22, [51]],
	[23, [52, 54]],
	[24, [56]],
	[25, [58]],
	[27, [63]],
	[28, [66, 67]],
	[29, [69, 70]],
];

const tkt = (n: number) => `tkt-${String(n).padStart(4, "0")}`;
const dsc = (n: number) => `dsc-${String(n).padStart(4, "0")}`;

type Line = Omit<DisclosureTickets, "id">;
const lines: Line[] = [];
const add = (
	dis: number,
	ticket: number,
	order: number,
	status: DisclosureTicketsLineStatus,
	extra: Partial<Line> = {},
) =>
	lines.push({
		fkDisclosureID: dsc(dis),
		fkTicketID: tkt(ticket),
		SortOrder: order,
		LineStatus: status,
		...extra,
	});

for (const [dis, tickets] of SENT_FULL) {
	for (const [i, t] of tickets.entries()) add(dis, t, i + 1, "Sent");
}

// 26: the only ticket got a disposition after the request was sent (BR-DISC-20, reason filled in automatically).
add(26, 60, 1, "Cancelled", {
	CancelReason: "Ticket already has a disposition",
	fkCancelledByUserID: "usr-0003",
	DateCancelled: dt(-9, "14:10:00"),
});
// 30: ticket added, removed ("Added by mistake") and added again -> a new NotSent line (D-REG-81).
add(30, 12, 1, "Cancelled", {
	CancelReason: "Added by mistake",
	fkCancelledByUserID: "usr-0002",
	DateCancelled: dt(-3, "09:10:00"),
});
add(30, 12, 2, "NotSent");
add(31, 16, 1, "NotSent");
add(32, 6, 1, "NotSent");
add(33, 33, 1, "NotSent");
add(34, 57, 1, "NotSent");
add(34, 58, 2, "NotSent");
add(35, 29, 1, "Cancelled", {
	CancelReason: "Request cancelled: created by mistake.",
	fkCancelledByUserID: "usr-0002",
	DateCancelled: dt(-8, "13:05:00"),
});
add(36, 52, 1, "NotSent");
add(37, 32, 1, "NotSent");
add(38, 15, 1, "Sent", { DateRequested: d(-8) });
add(39, 38, 1, "Sent", { DateRequested: d(-9), DateReceived: d(-4) });
add(40, 32, 1, "Sent", {
	DateRequested: d(-10),
	DateReceived: d(-7),
	DateReviewed: d(-5),
});

export const mockDisclosureTickets: DisclosureTickets[] = lines.map((l, i) => ({
	id: `dkt-${String(i + 1).padStart(4, "0")}`,
	...l,
}));
