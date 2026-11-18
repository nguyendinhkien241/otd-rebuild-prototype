"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { updateCaseTask } from "@/entities/case-task";
import { useUsers } from "@/entities/user";
import { useTaskRows } from "@/features/tasks-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	Select,
	type SelectOption,
	toast,
} from "@/shared/ui";

const SLUG = "tasks-transfer";
const FROM = "select-transfer-from";
const TO = "select-transfer-to";

function TransferForm({
	initialFrom,
	onClose,
}: {
	initialFrom: string | null;
	onClose: () => void;
}) {
	const userId = useSession()?.id ?? "";
	const users = useUsers();
	const rows = useTaskRows();
	const [from, setFrom] = useState<string | null>(initialFrom);
	const [to, setTo] = useState<string | null>(null);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [saving, setSaving] = useState(false);

	// BR-TSK-13: the open tasks of A on tickets that are not deleted
	const openOf = (id: string | null) =>
		rows.filter((r) => r.status === "Open" && r.task.fkUserToID === id);

	const fromOptions: SelectOption[] = useMemo(() => {
		const owners = new Set(
			rows
				.filter((r) => r.status === "Open" && r.task.fkUserToID)
				.map((r) => r.task.fkUserToID),
		);
		return users
			.filter((u) => owners.has(u.id) || u.id === initialFrom)
			.map((u) => ({
				id: u.id,
				label: u.ynIsActive ? u.FullName : `${u.FullName} (Inactive)`,
			}));
	}, [rows, users, initialFrom]);
	const toOptions: SelectOption[] = users
		.filter((u) => u.ynIsActive)
		.map((u) => ({ id: u.id, label: u.FullName }));

	const count = from ? openOf(from).length : 0;

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		if (!from) missing.push({ field: FROM, label: "From User" });
		if (!to) missing.push({ field: TO, label: "To User" });
		else if (to === from) missing.push({ field: TO, label: "To User" });
		else if (!users.find((u) => u.id === to)?.ynIsActive)
			missing.push({ field: TO, label: "To User" });
		setErrors(missing);
		if (missing.length > 0 || !from || !to) return;
		setSaving(true);
		const moved = openOf(from);
		for (const r of moved) {
			updateCaseTask(r.id, { fkUserToID: to });
			logAudit({
				entity: "CaseTask",
				recordId: r.id,
				action: "Transferred",
				field: "fkUserToID",
				oldValue: from,
				newValue: to,
				userId,
			});
		}
		toast.success(`${moved.length} task(s) transferred`);
		onClose();
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			isPending={saving}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={submit}
			size="md"
			slug={SLUG}
			submitLabel="Transfer"
			title={`Transfer Tasks${
				initialFrom
					? `: ${users.find((u) => u.id === initialFrom)?.FullName ?? ""}`
					: ""
			}`}
		>
			<FormSection>
				<FieldSpan span={3}>
					<Select
						data-testid={FROM}
						isInvalid={errors.some((e) => e.field === FROM)}
						isRequired
						label="From User"
						onChange={(k) => {
							setFrom(k === null ? null : String(k));
							setErrors((e) => e.filter((x) => x.field !== FROM));
						}}
						options={fromOptions}
						value={from}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={TO}
						isInvalid={errors.some((e) => e.field === TO)}
						isRequired
						label="To User"
						onChange={(k) => {
							setTo(k === null ? null : String(k));
							setErrors((e) => e.filter((x) => x.field !== TO));
						}}
						options={toOptions}
						value={to}
					/>
				</FieldSpan>
				{from ? (
					<div className="col-span-6">
						<Banner data-testid="banner-tasks-transfer-count" tone="warning">
							{count} open task(s) will be transferred.
						</Banner>
					</div>
				) : null}
			</FormSection>
		</FormDialog>
	);
}

/** Transfer Tasks (SCR-TSK-03, ROLE-ADMIN): moves every Open task of user A to user B in one go, nothing else.
 *  Opens with `?dialog=tasks-transfer` (`&from=<userId>` pre-selects A); ROLE-STAFF never gets it. */
export function TasksTransferDialog() {
	const params = useSearchParams();
	const role = useSession()?.role;
	const dialog = useDialogParam(SLUG, { clear: ["from"] });
	if (!dialog.isOpen || role !== "ROLE-ADMIN") return null;
	return (
		<TransferForm
			initialFrom={params?.get("from") ?? null}
			onClose={dialog.close}
		/>
	);
}
