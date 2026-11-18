"use client";

import { Paperclip } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { historyRows, logAudit, useAuditEntries } from "@/entities/audit-entry";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import {
	type ClientDocuments,
	updateClientDocuments,
	useClientDocuments,
} from "@/entities/client-documents";
import { useUsers } from "@/entities/user";
import { caseHref, clientFullName } from "@/features/clients-core";
import { formatTime } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import {
	Badge,
	Button,
	Checkbox,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	HistoryTable,
	Link,
	Mono,
	PageBody,
	PageHeader,
	ReasonDialog,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import { AttachDialog } from "./attach-dialog";

type TabId = "documents" | "changes" | "cases";

interface CaseEvent {
	id: string;
	caseId: string;
	fileNumber: number;
	event: string;
	date: string;
}

/** SCR-CLI-04: documents, changes and case events of one client. */
export default function ClientsHistory() {
	const params = useParams<{ id: string }>();
	const id = params?.id ?? "";
	const search = useSearchParams();
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const client = useClients().find((c) => c.id === id);
	const users = useUsers();
	const documents = useClientDocuments();
	const audit = useAuditEntries();
	const cases = useCases();
	const [tab, setTab] = useState<TabId>(
		(["documents", "changes", "cases"] as const).find(
			(t) => t === search?.get("tab"),
		) ?? "documents",
	);
	const [query, setQuery] = useState("");
	const [showDeleted, setShowDeleted] = useState(false);
	const [attaching, setAttaching] = useState(false);
	const [deleting, setDeleting] = useState<ClientDocuments | null>(null);

	const userName = (uid: string) =>
		users.find((u) => u.id === uid)?.FullName ?? "";

	const docs = useMemo(() => {
		const q = query.trim().toLowerCase();
		return documents
			.filter(
				(d) =>
					d.fkClientID === id &&
					(showDeleted || !d.ynDeleted) &&
					(!q || d.ReportName.toLowerCase().includes(q)),
			)
			.sort((a, b) => b.DateCreated.localeCompare(a.DateCreated));
	}, [documents, id, showDeleted, query]);
	const liveDocCount = documents.filter(
		(d) => d.fkClientID === id && !d.ynDeleted,
	).length;

	const changes = historyRows(audit, {
		entity: "Client",
		recordIds: [id],
		userName,
	});

	const events = useMemo<CaseEvent[]>(() => {
		const mine = cases.filter((c) => c.fkClientID === id);
		const out: CaseEvent[] = [];
		for (const c of mine) {
			out.push({
				id: `${c.id}:opened`,
				caseId: c.id,
				fileNumber: c.FileNumber,
				event: "Opened",
				date: c.DateOpened,
			});
			for (const a of audit) {
				if (
					a.EntityName === "Case" &&
					a.RecordID === c.id &&
					a.FieldName === "Status"
				)
					out.push({
						id: `${c.id}:${a.id}`,
						caseId: c.id,
						fileNumber: c.FileNumber,
						event: a.NewValue === "Closed" ? "Closed" : "Reopened",
						date: a.DateTimeStamp.slice(0, 10),
					});
			}
		}
		return out.sort((a, b) => b.date.localeCompare(a.date));
	}, [cases, audit, id]);

	if (!client) {
		return (
			<PageBody data-testid="page-clients-history">
				<PageHeader
					breadcrumbs={[{ label: "Clients", href: "/clients" }]}
					title="Client History"
				/>
				<EmptyState title="This client was not found." />
			</PageBody>
		);
	}

	const isActive = !client.ynDeleted;
	const userId = session?.id ?? "";

	const docColumns: Column<ClientDocuments>[] = [
		{
			id: "name",
			name: "Name",
			isRowHeader: true,
			render: (d) => d.ReportName,
		},
		{
			id: "date",
			name: "Date",
			width: 140,
			render: (d) => <DateCell value={d.DateCreated} />,
		},
		{
			id: "time",
			name: "Time",
			width: 140,
			render: (d) => formatTime(d.TimeCreated),
		},
		{
			id: "uploaded-by",
			name: "Uploaded By",
			width: 200,
			render: (d) => userName(d.fkUploadedByUserID),
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (d) =>
				d.ynDeleted ? <Badge tone="closed">Deleted</Badge> : null,
		},
	];

	const eventColumns: Column<CaseEvent>[] = [
		{
			id: "file",
			name: "File #",
			width: 140,
			isRowHeader: true,
			render: (e) => (
				<Link data-testid="clients-history-link-case" href={caseHref(e.caseId)}>
					<Mono>{e.fileNumber}</Mono>
				</Link>
			),
		},
		{ id: "event", name: "Event", width: 160, render: (e) => e.event },
		{
			id: "date",
			name: "Date",
			width: 160,
			render: (e) => <DateCell value={e.date} />,
		},
	];

	return (
		<PageBody data-testid="page-clients-history">
			<PageHeader
				breadcrumbs={[
					{ label: "Clients", href: "/clients" },
					{ label: clientFullName(client), href: `/clients/${client.id}` },
					{ label: "History" },
				]}
				primary={
					isActive ? (
						<Button
							data-testid="clients-history-btn-attach"
							onPress={() => setAttaching(true)}
							variant="primary"
						>
							<Paperclip
								aria-hidden="true"
								className="-ml-0.5 size-4"
								strokeWidth={1.75}
							/>
							Attach Document from File
						</Button>
					) : undefined
				}
				status={
					client.ynDeleted ? <Badge tone="closed">Deleted</Badge> : undefined
				}
				title="Client History"
			/>

			<Tabs
				data-testid="clients-history-tabs"
				onSelectionChange={(k) => setTab(String(k) as TabId)}
				selectedKey={tab}
			>
				<TabList aria-label="History sections">
					<Tab
						count={liveDocCount}
						data-testid="clients-history-tab-documents"
						id="documents"
					>
						Documents
					</Tab>
					<Tab
						count={changes.length}
						data-testid="clients-history-tab-changes"
						id="changes"
					>
						Changes
					</Tab>
					<Tab
						count={events.length}
						data-testid="clients-history-tab-cases"
						id="cases"
					>
						Cases
					</Tab>
				</TabList>
				<TabPanel id="documents">
					<DataTable
						aria-label="Documents"
						columns={docColumns}
						data-testid="tbl-clients-history-documents"
						dependencies={[isActive, isAdmin]}
						empty={<EmptyState title="No documents yet." />}
						getRowId={(d) => d.id}
						rowActions={[
							{
								id: "view",
								label: "View / Download",
								isHidden: (d) => d.ynDeleted,
								onAction: () => toast.info("Opening file"),
							},
							{
								id: "delete",
								label: "Delete Document",
								danger: true,
								isHidden: () => !isActive,
								isDisabled: (d) => d.ynDeleted,
								disabledReason: () => "This document is already deleted.",
								onAction: (d) => setDeleting(d),
							},
							{
								id: "restore",
								label: "Restore Document",
								isHidden: () => !isAdmin || !isActive,
								isDisabled: (d) => !d.ynDeleted,
								disabledReason: () =>
									"Only a deleted document can be restored.",
								onAction: (d) => {
									updateClientDocuments(d.id, { ynDeleted: false });
									logAudit({
										entity: "ClientDocuments",
										recordId: d.id,
										action: "Restored",
										userId,
									});
									toast.success("Document restored");
								},
							},
						]}
						rowDataAttrs={(d) => ({
							"data-row": "client-document",
							"data-document-id": d.id,
						})}
						rows={docs}
						search={{
							value: query,
							onChange: setQuery,
							searchLabel: "Search",
							searchPlaceholder: "Document name",
						}}
						toolbarStart={
							isAdmin ? (
								<div className="mb-1">
									<Checkbox
										data-testid="input-clients-history-show-deleted"
										isSelected={showDeleted}
										onChange={setShowDeleted}
									>
										Show Deleted
									</Checkbox>
								</div>
							) : undefined
						}
					/>
				</TabPanel>
				<TabPanel id="changes">
					{changes.length === 0 ? (
						<EmptyState title="No changes recorded." />
					) : (
						<HistoryTable
							aria-label="Changes"
							data-testid="tbl-clients-history-changes"
							rows={changes}
						/>
					)}
				</TabPanel>
				<TabPanel id="cases">
					<DataTable
						aria-label="Cases"
						columns={eventColumns}
						data-testid="tbl-clients-history-cases"
						empty={<EmptyState title="No cases yet." />}
						getRowId={(e) => e.id}
						rowDataAttrs={(e) => ({
							"data-row": "case-event",
							"data-file-number": String(e.fileNumber),
						})}
						rows={events}
					/>
				</TabPanel>
			</Tabs>

			<AttachDialog
				clientId={client.id}
				clientName={clientFullName(client)}
				isOpen={attaching}
				onClose={() => setAttaching(false)}
			/>
			<ReasonDialog
				confirmLabel="Delete Document"
				isOpen={deleting !== null}
				onConfirm={(reason) => {
					if (!deleting) return false;
					updateClientDocuments(deleting.id, { ynDeleted: true });
					logAudit({
						entity: "ClientDocuments",
						recordId: deleting.id,
						action: "Soft-deleted",
						reason,
						userId,
					});
					toast.success("Document deleted");
				}}
				onOpenChange={(o) => {
					if (!o) setDeleting(null);
				}}
				slug="clients-document-delete"
				title="Delete Document"
				tone="danger"
			/>
		</PageBody>
	);
}
