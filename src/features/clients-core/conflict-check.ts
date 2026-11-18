import { allClients, type Client } from "@/entities/client";
import {
	type ConflictCheck,
	createConflictCheck,
	useConflictChecks,
} from "@/entities/conflict-check";
import { allContactMethods } from "@/entities/contact-method";
import { allTickets } from "@/entities/ticket";
import { allWitnesses, type Witness } from "@/entities/witness";
import { msg } from "@/shared/lib/messages";
import { clientName } from "./client-name";

const norm = (v: string | undefined) => (v ?? "").trim().toLowerCase();

/** `big` contains `small`, partial and case-insensitive; an empty side drops the clause (BR-CLI-03). */
function contains(big: string | undefined, small: string | undefined) {
	const s = norm(small);
	return s !== "" && norm(big).includes(s);
}

function witnessMatches(w: Witness, c: Client): boolean {
	const byName =
		contains(w.Lastname, c.Lastname) &&
		(norm(c.FirstName) === "" || contains(w.FirstName, c.FirstName));
	return (
		byName ||
		contains(w.Address, c.Address) ||
		contains(w.homephone, c.homephone) ||
		contains(w.Cell, c.Cell) ||
		contains(w.Email, c.Email) ||
		contains(w.DriversLicence, c.DriversLicence)
	);
}

/** Lines of text for every Witness (also of deleted tickets and clients) that matches the client (BR-CLI-03). */
export function findConflictLines(client: Client): string[] {
	const tickets = allTickets();
	const clients = allClients();
	const discrete = new Set(
		allContactMethods()
			.filter((m) => m.SystemCode === "discrete")
			.map((m) => m.id),
	);
	const lines: string[] = [];
	for (const w of allWitnesses()) {
		if (!witnessMatches(w, client)) continue;
		const ticket = tickets.find((t) => t.id === w.fkTicketID);
		const owner = clients.find((c) => c.id === ticket?.fkClientID);
		if (!ticket || !owner) continue;
		const who = `${w.Lastname ?? ""}, ${w.FirstName ?? ""}`;
		let line = `Witness ${who} (${w.Address ?? ""}) on ticket ${ticket.POT} of client ${clientName(owner)}.`;
		if (ticket.ynDeleted || owner.ynDeleted) line += " (Deleted)";
		if (owner.fkContactMethod && discrete.has(owner.fkContactMethod))
			line += " DISCRETE";
		lines.push(line);
	}
	return lines;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local "YYYY-MM-DDTHH:mm:ss". */
export function nowStamp(d: Date = new Date()): string {
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Run the check and keep the result as a new ConflictCheck (only ever added, never edited, BR-CLI-04). */
export function runConflictCheck(client: Client): ConflictCheck {
	const lines = findConflictLines(client);
	return createConflictCheck({
		fkClientID: client.id,
		DateOfCheck: nowStamp(),
		ResultsOfCheck: lines.length ? lines.join("\n") : msg("MSG_CLI_I01"),
	});
}

/** Result lines of a stored check; empty when it found nothing. */
export function conflictLines(check: ConflictCheck): string[] {
	if (check.ResultsOfCheck === msg("MSG_CLI_I01")) return [];
	return check.ResultsOfCheck.split("\n").filter((l) => l.trim() !== "");
}

export interface ParsedConflictLine {
	/** Text before the POT: "Witness Brooks, Anita (…) on ticket ". */
	before: string;
	pot: string;
	/** " of client ". */
	middle: string;
	owner: string;
	/** ".", then " (Deleted)" and " DISCRETE" when present. */
	after: string;
}

/** Splits a stored line (see `findConflictLines`) so the POT and the client name can be shown as links. */
export function parseConflictLine(line: string): ParsedConflictLine | null {
	const m =
		/^(Witness .*? on ticket )(\S+)( of client )(.+?)(\.(?: \(Deleted\))?(?: DISCRETE)?)$/.exec(
			line,
		);
	if (!m) return null;
	return {
		before: m[1] ?? "",
		pot: m[2] ?? "",
		middle: m[3] ?? "",
		owner: m[4] ?? "",
		after: m[5] ?? "",
	};
}

/** Checks of one client, newest first. */
export function useClientConflictChecks(clientId: string): ConflictCheck[] {
	return useConflictChecks()
		.filter((c) => c.fkClientID === clientId)
		.sort((a, b) => b.DateOfCheck.localeCompare(a.DateOfCheck));
}
