"use client";

import { useMemo } from "react";
import { type Office, updateOffice, useOffices } from "@/entities/office";
import {
	ActiveBadge,
	AdminOnly,
	auditToggled,
	ConfigList,
	type ConfigRow,
	lifecycleBlock,
} from "@/features/firm-setup-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, Link, toast } from "@/shared/ui";
import { OfficeDialog } from "./ui/office-dialog";

interface OfficeRow extends ConfigRow {
	office: Office;
}

/** Offices of the firm (REQ-FIRM-03). */
export default function FirmSetupOfficesPage() {
	return (
		<AdminOnly>
			<OfficesList />
		</AdminOnly>
	);
}

function OfficesList() {
	const userId = useSession()?.id ?? "";
	const offices = useOffices();
	const dialog = useDialogParam("firm-setup-office", { clear: ["id"] });
	const rows = useMemo<OfficeRow[]>(
		() =>
			offices.map((o) => ({
				id: o.id,
				active: o.ynIsActive,
				deleted: o.ynDeleted,
				office: o,
			})),
		[offices],
	);

	const columns: Column<OfficeRow>[] = [
		{
			id: "office-name",
			name: "Office Name",
			isRowHeader: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="firm-setup-offices-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{r.office.OfficeName}
				</Link>
			),
		},
		{
			id: "address",
			name: "Address",
			render: (r) => `${r.office.Address1}, ${r.office.City}`,
		},
		{
			id: "phone",
			name: "Phone",
			width: 160,
			render: (r) => r.office.Phone,
		},
		{ id: "email", name: "Email", render: (r) => r.office.Email },
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.active} />,
		},
	];

	return (
		<ConfigList<OfficeRow>
			columns={columns}
			compare={(a, b) => a.office.OfficeName.localeCompare(b.office.OfficeName)}
			historyEntity="Office"
			newLabel="New Office"
			noun="offices"
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			searchPlaceholder="Name, city or email"
			searchText={(r) =>
				`${r.office.OfficeName} ${r.office.City} ${r.office.Email ?? ""}`
			}
			slug="firm-setup-offices"
			title="Offices"
			toggle={{
				block: (r) =>
					r.active ? lifecycleBlock("Office", r.office).deactivate : undefined,
				onToggle: (r) => {
					updateOffice(r.id, { ynIsActive: !r.active });
					auditToggled("Office", r.id, userId, !r.active);
					toast.success(r.active ? "Office deactivated" : "Office activated");
				},
			}}
		>
			<OfficeDialog />
		</ConfigList>
	);
}
