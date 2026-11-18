"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCaseTasks } from "@/entities/case-task";
import { useOffices } from "@/entities/office";
import {
	createUser,
	getUser,
	type User,
	type UserRole,
	UserRoleLabels,
	UserRoleValues,
	updateUser,
	useUsers,
} from "@/entities/user";
import {
	EMAIL_FORMAT,
	type FieldIssue,
	isLastActiveAdmin,
	rangeError,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Checkbox,
	FieldSpan,
	FormDialog,
	FormSection,
	Link,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-user";
const MIN_PASSWORD = 12;

interface Draft {
	email: string;
	fullName: string;
	initials: string;
	signatureLine: string;
	role: string | null;
	office: string | null;
	active: boolean;
	password: string;
}

function draftOf(user: User | undefined, deactivate: boolean): Draft {
	return {
		email: user?.Email ?? "",
		fullName: user?.FullName ?? "",
		initials: user?.Initials ?? "",
		signatureLine: user?.SignatureLine ?? "",
		role: user?.Role ?? "ROLE-STAFF",
		office: user?.fkOfficeID ?? null,
		active: deactivate ? false : (user?.ynIsActive ?? true),
		password: "",
	};
}

/** Add or edit a user (REQ-FIRM-01). `?dialog=firm-setup-user[&id=<usr>][&deactivate=1]`. */
export function UserDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id", "deactivate"] });
	const params = useSearchParams();
	if (!dialog.isOpen) return null;
	const id = params?.get("id") ?? undefined;
	return (
		<UserForm
			close={dialog.close}
			deactivate={params?.get("deactivate") === "1"}
			key={id ?? "new"}
			onOpenChange={dialog.onOpenChange}
			userId={id}
		/>
	);
}

function UserForm({
	userId,
	deactivate,
	close,
	onOpenChange,
}: {
	userId: string | undefined;
	deactivate: boolean;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const session = useSession();
	const users = useUsers();
	const offices = useOffices();
	const tasks = useCaseTasks();
	const existing = userId ? getUser(userId) : undefined;
	// seeded once, so saving does not redraw the form with the new data before it closes
	const [draft, setDraft] = useState<Draft>(() =>
		draftOf(existing, deactivate),
	);
	const issues = useFieldIssues();
	const [saving, setSaving] = useState(false);
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};

	const isNew = !existing;
	const openTasks = existing
		? tasks.filter(
				(t) => t.fkUserToID === existing.id && !t.DateCompleted && !t.ynDeleted,
			).length
		: 0;
	const lastAdmin = existing ? isLastActiveAdmin(existing.id) : false;
	const showTaskWarning =
		existing?.ynIsActive === true && !draft.active && openTasks > 0;

	const officeOptions = offices
		.filter(
			(o) => (o.ynIsActive && !o.ynDeleted) || o.id === existing?.fkOfficeID,
		)
		.map((o) => ({
			id: o.id,
			label:
				o.ynIsActive && !o.ynDeleted
					? o.OfficeName
					: `${o.OfficeName} (inactive)`,
		}));

	const validate = (): Record<string, FieldIssue> => {
		const e: Record<string, FieldIssue> = {};
		const add = (
			key: string,
			field: string,
			label: string,
			message?: string,
		) => {
			e[key] = { field, label, message };
		};
		const email = draft.email.trim();
		if (!email) add("email", "input-user-email", "Email");
		else if (email.length > 254 || !EMAIL_FORMAT.test(email))
			add(
				"email",
				"input-user-email",
				"Email",
				`Email ${msg("MSG_GLOBAL_E31")}`,
			);
		else if (
			users.some(
				(u) =>
					u.id !== existing?.id &&
					u.Email.toLowerCase() === email.toLowerCase(),
			)
		)
			add("email", "input-user-email", "Email", msg("MSG_FIRM_E02"));
		if (!draft.fullName.trim())
			add("fullName", "input-user-full-name", "Full Name");
		if (!draft.role) add("role", "select-user-role", "Role");
		else if (lastAdmin && draft.role !== "ROLE-ADMIN")
			add("role", "select-user-role", "Role", msg("MSG_FIRM_E01"));
		if (!draft.office) add("office", "select-user-office", "Office");
		if (isNew && !draft.password)
			add("password", "input-user-temporary-password", "Temporary Password");
		else if (draft.password && draft.password.length < MIN_PASSWORD)
			add(
				"password",
				"input-user-temporary-password",
				"Temporary Password",
				rangeError("Temporary Password", 7),
			);
		return e;
	};

	const submit = () => {
		const found = validate();
		issues.replace(found);
		if (Object.keys(found).length) return;
		setSaving(true);
		const userIdForAudit = session?.id ?? "";
		const values = {
			Email: draft.email.trim(),
			FullName: draft.fullName.trim(),
			Initials: draft.initials.trim() || undefined,
			SignatureLine: draft.signatureLine.trim() || undefined,
			Role: draft.role as UserRole,
			fkOfficeID: draft.office as string,
			ynIsActive: draft.active,
		};
		if (existing) {
			const officeName = (id: string) =>
				offices.find((o) => o.id === id)?.OfficeName ?? id;
			const changes: [string, unknown, unknown][] = [
				["Email", existing.Email, values.Email],
				["Full Name", existing.FullName, values.FullName],
				["Initials", existing.Initials, values.Initials],
				["Signature Line", existing.SignatureLine, values.SignatureLine],
				["Role", UserRoleLabels[existing.Role], UserRoleLabels[values.Role]],
				[
					"Office",
					officeName(existing.fkOfficeID),
					officeName(values.fkOfficeID),
				],
				["Active", existing.ynIsActive, values.ynIsActive],
			];
			updateUser(existing.id, {
				...values,
				...(draft.password ? { ynMustChangePassword: true } : {}),
			});
			for (const [field, oldValue, newValue] of changes) {
				if ((oldValue ?? "") === (newValue ?? "")) continue;
				logAudit({
					entity: "User",
					recordId: existing.id,
					action:
						field === "Active"
							? newValue
								? "Reactivated"
								: "Deactivated"
							: "Updated",
					field,
					oldValue: oldValue as string | boolean | undefined,
					newValue: newValue as string | boolean | undefined,
					userId: userIdForAudit,
				});
			}
			if (draft.password)
				logAudit({
					entity: "User",
					recordId: existing.id,
					action: "Updated",
					field: "Password",
					oldValue: "changed",
					newValue: "changed",
					userId: userIdForAudit,
				});
		} else {
			const created = createUser({ ...values, ynMustChangePassword: true });
			logAudit({
				entity: "User",
				recordId: created.id,
				action: "Created",
				userId: userIdForAudit,
			});
		}
		toast.success("User saved");
		close();
	};

	const name = existing?.FullName;
	return (
		<FormDialog
			errors={issues.summary}
			isOpen
			isPending={saving}
			onOpenChange={onOpenChange}
			onSubmit={submit}
			slug={SLUG}
			submitLabel="Save"
			title={name ? `Edit User: ${name}` : "New User"}
		>
			{showTaskWarning ? (
				<div className="mb-5">
					<Banner data-testid="banner-firm-setup-user-w02" tone="warning">
						{msg("MSG_FIRM_W02", { n: openTasks })}{" "}
						<Link
							data-testid="firm-setup-user-link-transfer"
							href={`/tasks?dialog=tasks-transfer&from=${existing?.id}`}
						>
							Transfer Tasks
						</Link>
					</Banner>
				</div>
			) : null}
			<FormSection title="Account">
				<FieldSpan span={3}>
					<TextField
						data-testid="input-user-email"
						{...issues.props("email")}
						isRequired
						label="Email"
						onChange={(v) => set("email", v)}
						type="email"
						value={draft.email}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-user-full-name"
						{...issues.props("fullName")}
						isRequired
						label="Full Name"
						onChange={(v) => set("fullName", v)}
						value={draft.fullName}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-user-initials"
						label="Initials"
						maxLength={5}
						onChange={(v) => set("initials", v)}
						value={draft.initials}
					/>
				</FieldSpan>
				<FieldSpan span={4}>
					<TextField
						data-testid="input-user-signature-line"
						label="Signature Line"
						onChange={(v) => set("signatureLine", v)}
						value={draft.signatureLine}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid="select-user-role"
						{...issues.props("role")}
						isRequired
						label="Role"
						onChange={(k) => set("role", k === null ? null : String(k))}
						options={UserRoleValues.map((r) => ({
							id: r,
							label: UserRoleLabels[r],
						}))}
						value={draft.role}
					/>
				</FieldSpan>
				<FieldSpan span={4}>
					<Select
						data-testid="select-user-office"
						{...issues.props("office")}
						isRequired
						label="Office"
						onChange={(k) => set("office", k === null ? null : String(k))}
						options={officeOptions}
						value={draft.office}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Checkbox
						data-testid="input-user-active"
						isDisabled={lastAdmin}
						isSelected={draft.active}
						onChange={(v) => set("active", v)}
					>
						Active
					</Checkbox>
					{lastAdmin ? (
						<p className="text-caption text-fg-muted">{msg("MSG_FIRM_E01")}</p>
					) : null}
				</FieldSpan>
			</FormSection>
			<FormSection title="Password">
				<FieldSpan span={4}>
					<TextField
						data-testid="input-user-temporary-password"
						description={
							isNew
								? "At least 12 characters. The user must change it at the next sign-in."
								: "At least 12 characters. The user must change it at the next sign-in. Leave blank to keep the current password."
						}
						{...issues.props("password")}
						isRequired={isNew}
						label="Temporary Password"
						onChange={(v) => set("password", v)}
						type="password"
						value={draft.password}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
