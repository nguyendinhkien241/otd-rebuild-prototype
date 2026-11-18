"use client";

import { useState } from "react";
import type { Client } from "@/entities/client";
import type { ConflictCheck } from "@/entities/conflict-check";
import { useTickets } from "@/entities/ticket";
import {
	clientFullName,
	clientHref,
	conflictLines,
	parseConflictLine,
	ticketHref,
	useClientConflictChecks,
} from "@/features/clients-core";
import { formatDateTime } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	Link,
	toast,
} from "@/shared/ui";

const columns: Column<ConflictCheck>[] = [
	{
		id: "date",
		name: "Date of Check",
		width: 220,
		isRowHeader: true,
		render: (c) => formatDateTime(c.DateOfCheck),
	},
	{
		id: "result",
		name: "Result",
		wrap: true,
		render: (c) => c.ResultsOfCheck.split("\n")[0] ?? "",
	},
];

/** One stored line; the POT links to the ticket's case and the client name to the client. */
function MatchLine({ line }: { line: string }) {
	const tickets = useTickets();
	const parsed = parseConflictLine(line);
	const ticket = parsed
		? (tickets.find((t) => t.POT === parsed.pot && !t.ynDeleted) ??
			tickets.find((t) => t.POT === parsed.pot))
		: undefined;
	if (!parsed || !ticket) return <>{line}</>;
	return (
		<span>
			{parsed.before}
			<Link
				data-testid="clients-conflict-link-ticket"
				href={ticketHref(
					ticket.fkTicketFileNumberID,
					ticket.id,
					ticket.fkClientID,
				)}
			>
				{parsed.pot}
			</Link>
			{parsed.middle}
			<Link
				data-testid="clients-conflict-link-client"
				href={clientHref(ticket.fkClientID)}
			>
				{parsed.owner}
			</Link>
			{parsed.after}
		</span>
	);
}

/** SCR-CLI-02: result of the conflict check and the earlier checks, opened by `?dialog=clients-conflict-check`. */
export function ClientsConflictCheckDialog({ client }: { client: Client }) {
	const d = useDialogParam("clients-conflict-check", { clear: [] });
	const checks = useClientConflictChecks(client.id);
	const [pickedId, setPickedId] = useState<string>();
	const shown = checks.find((c) => c.id === pickedId) ?? checks[0];
	const lines = shown ? conflictLines(shown) : [];
	const others = shown ? checks.filter((c) => c.id !== shown.id) : [];

	return (
		<Dialog
			data-testid="dlg-clients-conflict-check"
			isOpen={d.isOpen}
			onOpenChange={d.onOpenChange}
			size="lg"
			slug="clients-conflict-check"
			title={`Conflict Check: ${clientFullName(client)}`}
		>
			<DialogBody slug="clients-conflict-check">
				{shown ? (
					<div className="flex flex-col gap-6">
						<section>
							<h3 className="text-body text-fg mb-2 font-semibold">
								Matches
								<span className="text-fg-muted ml-2 font-normal">
									{formatDateTime(shown.DateOfCheck)}
								</span>
							</h3>
							<ul
								className="border-line -mx-3 border-t"
								data-testid="pnl-clients-conflict-matches"
							>
								{lines.length === 0 ? (
									<li
										className="text-body border-line min-h-row flex items-center border-b px-3"
										data-row="conflict-line"
									>
										{msg("MSG_CLI_I01")}
									</li>
								) : (
									lines.map((line) => (
										<li
											className="text-body border-line min-h-row flex items-center border-b px-3 py-2"
											data-row="conflict-line"
											key={line}
										>
											<MatchLine line={line} />
										</li>
									))
								)}
							</ul>
						</section>
						<section>
							<h3 className="text-body text-fg mb-2 font-semibold">
								Previous checks
							</h3>
							{others.length === 0 ? (
								<p
									className="text-body text-fg-muted"
									data-testid="clients-conflict-no-earlier"
								>
									No earlier checks.
								</p>
							) : (
								<DataTable
									aria-label="Previous checks"
									columns={columns}
									data-testid="tbl-clients-conflict-checks"
									getRowId={(c) => c.id}
									onRowAction={(c) => setPickedId(c.id)}
									rowDataAttrs={(c) => ({
										"data-row": "conflict-check",
										"data-check-id": c.id,
									})}
									rows={others}
								/>
							)}
						</section>
					</div>
				) : (
					<EmptyState
						data-testid="clients-conflict-check-empty"
						title="No conflict checks yet."
					/>
				)}
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid="clients-conflict-check-btn-close"
					onPress={d.close}
					variant="secondary"
				>
					Close
				</Button>
				{shown ? (
					<Button
						data-testid="clients-conflict-check-btn-print"
						onPress={() => toast.success("PDF ready")}
						variant="primary"
					>
						Print Conflict Check Report
					</Button>
				) : null}
			</DialogFooter>
		</Dialog>
	);
}
