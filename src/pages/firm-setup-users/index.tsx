"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCaseTasks } from "@/entities/case-task";
import { useOffices } from "@/entities/office";
import {
	type User,
	UserRoleLabels,
	updateUser,
	useUsers,
} from "@/entities/user";
import {
	ActiveBadge,
	AdminOnly,
	HistoryUrlDialog,
	isLastActiveAdmin,
	isMfaEnrolled,
	resetMfa,
	unlockAccount,
	useLockedEmails,
	useMfaEnrolled,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	EmptyState,
	Link,
	PageBody,
	PageHeader,
	type SortDescriptor,
	StatusTabs,
	toast,
} from "@/shared/ui";
import { UserDialog } from "./ui/user-dialog";

type Filter = "all" | "active" | "inactive";

interface UserRow {
	id: string;
	user: User;
	name: string;
	officeName: string;
}

/** Users of the firm (REQ-FIRM-01): ROLE-ADMIN adds, edits, deactivates, unlocks and resets two-step verification. */
export default function FirmSetupUsersPage() {
	return (
		<AdminOnly>
			<UsersList />
		</AdminOnly>
	);
}

function UsersList() {
	const session = useSession();
	const me = session?.id ?? "";
	const users = useUsers();
	const offices = useOffices();
	const tasks = useCaseTasks();
	const locked = useLockedEmails();
	const mfa = useMfaEnrolled();
	const dialog = useDialogParam("firm-setup-user", {
		clear: ["id", "deactivate"],
	});
	const history = useDialogParam("firm-setup-history", {
		clear: ["entity", "record"],
	});
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "full-name",
		direction: "ascending",
	});

	const rows = useMemo<UserRow[]>(() => {
		const nameCount = new Map<string, number>();
		for (const u of users) {
			const k = u.FullName.trim().toLowerCase();
			nameCount.set(k, (nameCount.get(k) ?? 0) + 1);
		}
		return users.map((u) => ({
			id: u.id,
			user: u,
			// BR-FIRM-02: two users with the same name are told apart by their initials
			name:
				(nameCount.get(u.FullName.trim().toLowerCase()) ?? 0) > 1 && u.Initials
					? `${u.FullName} (${u.Initials})`
					: u.FullName,
			officeName: offices.find((o) => o.id === u.fkOfficeID)?.OfficeName ?? "",
		}));
	}, [users, offices]);

	const counts = {
		all: rows.length,
		active: rows.filter((r) => r.user.ynIsActive).length,
		inactive: rows.filter((r) => !r.user.ynIsActive).length,
	};
	const q = query.trim().toLowerCase();
	const shown = useMemo(() => {
		const dir = sort.direction === "ascending" ? 1 : -1;
		return rows
			.filter(
				(r) =>
					(filter === "all" || (filter === "active") === r.user.ynIsActive) &&
					(!q ||
						r.name.toLowerCase().includes(q) ||
						r.user.Email.toLowerCase().includes(q) ||
						(r.user.Initials ?? "").toLowerCase().includes(q)),
			)
			.sort((a, b) => dir * a.name.localeCompare(b.name));
	}, [rows, filter, q, sort]);

	const openTaskCount = (userId: string) =>
		tasks.filter(
			(t) => t.fkUserToID === userId && !t.DateCompleted && !t.ynDeleted,
		).length;

	const toggle = (r: UserRow) => {
		const active = r.user.ynIsActive;
		if (active && openTaskCount(r.id) > 0) {
			// BR-FIRM-01 EARS: the warning about open tasks is in the dialog, not here
			dialog.openWith({ id: r.id, deactivate: "1" });
			return;
		}
		updateUser(r.id, { ynIsActive: !active });
		logAudit({
			entity: "User",
			recordId: r.id,
			action: active ? "Deactivated" : "Reactivated",
			field: "Active",
			oldValue: active,
			newValue: !active,
			userId: me,
		});
		toast.success(active ? "User deactivated" : "User activated");
	};

	const unlock = (r: UserRow) => {
		unlockAccount(r.user.Email);
		logAudit({
			entity: "User",
			recordId: r.id,
			action: "Updated",
			field: "Lock",
			newValue: "changed",
			userId: me,
		});
		toast.success("Account unlocked");
	};

	const reset = (r: UserRow) => {
		resetMfa(r.id);
		logAudit({
			entity: "User",
			recordId: r.id,
			action: "Updated",
			field: "Two-step Verification",
			newValue: "changed",
			userId: me,
		});
		toast.success("Two-step verification reset");
	};

	const columns: Column<UserRow>[] = [
		{
			id: "full-name",
			name: "Full Name",
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="firm-setup-users-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{r.name}
				</Link>
			),
		},
		{ id: "email", name: "Email", render: (r) => r.user.Email },
		{
			id: "role",
			name: "Role",
			width: 112,
			render: (r) => UserRoleLabels[r.user.Role],
		},
		{ id: "office", name: "Office", width: 200, render: (r) => r.officeName },
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.user.ynIsActive} />,
		},
	];

	const newButton = (variant: "primary" | "secondary") => (
		<Button
			data-testid="firm-setup-users-btn-new"
			onPress={() => dialog.open()}
			variant={variant}
		>
			<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
			New User
		</Button>
	);

	return (
		<PageBody data-testid="page-firm-setup-users" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Firm Setup", href: "/firm-setup" },
					{ label: "Users" },
				]}
				className="pt-0"
				primary={newButton("primary")}
				title="Users"
			/>
			<DataTable
				aria-label="Users"
				columns={columns}
				data-testid="tbl-firm-setup-users"
				dependencies={[sort, locked, mfa, me]}
				empty={
					<EmptyState
						action={users.length === 0 ? newButton("secondary") : undefined}
						data-testid="firm-setup-users-empty"
						title={
							q
								? `No user matches "${query.trim()}".`
								: users.length === 0
									? "No users yet."
									: `No ${filter} users.`
						}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => dialog.openWith({ id: r.id })}
				onSortChange={setSort}
				rowActions={[
					{
						id: "edit",
						label: "Edit",
						"data-testid": "firm-setup-users-btn-edit",
						onAction: (r) => dialog.openWith({ id: r.id }),
					},
					{
						id: "toggle",
						label: (r) => (r.user.ynIsActive ? "Deactivate" : "Activate"),
						"data-testid": "firm-setup-users-btn-toggle",
						isDisabled: (r) => r.user.ynIsActive && isLastActiveAdmin(r.id),
						disabledReason: () => msg("MSG_FIRM_E01"),
						onAction: toggle,
					},
					{
						id: "unlock",
						label: "Unlock",
						"data-testid": "firm-setup-users-btn-unlock",
						isHidden: (r) => r.id === me,
						isDisabled: (r) => !locked.has(r.user.Email.toLowerCase()),
						disabledReason: () => "This account is not locked.",
						onAction: unlock,
					},
					{
						id: "reset-mfa",
						label: "Reset MFA",
						"data-testid": "firm-setup-users-btn-reset-mfa",
						isHidden: (r) => r.id === me || r.user.Role !== "ROLE-ADMIN",
						isDisabled: (r) => !isMfaEnrolled(r.id),
						disabledReason: () =>
							"Two-step verification is not set up for this user.",
						onAction: reset,
					},
					{
						id: "history",
						label: "History",
						"data-testid": "firm-setup-users-btn-history",
						isHidden: () => session?.role !== "ROLE-ADMIN",
						onAction: (r) => history.openWith({ entity: "User", record: r.id }),
					},
				]}
				rowDataAttrs={(r) => ({ "data-row": "user", "data-user-id": r.id })}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Name, email or initials",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="firm-setup-users-tabs"
						items={[
							{ id: "all", label: "All", count: counts.all },
							{ id: "active", label: "Active", count: counts.active },
							{ id: "inactive", label: "Inactive", count: counts.inactive },
						]}
						onSelectionChange={(id) => setFilter(id as Filter)}
						selectedKey={filter}
					/>
				}
			/>
			<UserDialog />
			<HistoryUrlDialog />
		</PageBody>
	);
}
