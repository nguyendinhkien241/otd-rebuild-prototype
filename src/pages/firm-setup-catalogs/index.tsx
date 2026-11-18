"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import {
	ActiveBadge,
	auditToggled,
	CATALOGS,
	type CatalogRow,
	ConfigList,
	type ConfigRow,
	catalogBySlug,
	isCatalogRowActive,
	lifecycleBlock,
	useCatalogLookups,
} from "@/features/firm-setup-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, ComboBox, Link, Mono, toast } from "@/shared/ui";
import { CatalogItemDialog } from "./ui/catalog-item-dialog";
import { CourtNoteDialog } from "./ui/court-note-dialog";

interface ItemRow extends ConfigRow {
	row: CatalogRow;
}

/** One list for the 26 business catalogs of REQ-FIRM-08; `?catalog=<slug>` picks the catalog (default Courts).
 *  Both roles (ROLE-STAFF has no "Deleted" tab and no History). */
export default function FirmSetupCatalogsPage() {
	const router = useRouter();
	const pathname = usePathname() ?? "/firm-setup/catalogs";
	const userId = useSession()?.id ?? "";
	const def = catalogBySlug(useSearchParams()?.get("catalog"));
	const l = useCatalogLookups();
	// one hook per catalog: the same single store subscription whichever catalog is on screen
	const source = def.useRows();
	const dialog = useDialogParam("firm-setup-catalog-item", {
		clear: ["id", "tab"],
	});
	const rows = useMemo<ItemRow[]>(
		() =>
			source.map((r) => ({
				id: r.id,
				active: isCatalogRowActive(def, r, l),
				deleted: r.ynDeleted === true,
				row: r,
			})),
		[source, def, l],
	);

	const columns: Column<ItemRow>[] = [
		...def.columns.map<Column<ItemRow>>((c, i) => ({
			id: c.id,
			name: c.name,
			width: c.width,
			isRowHeader: i === 0,
			render: (r) =>
				i === 0 ? (
					<Link
						className="block truncate"
						data-testid="firm-setup-catalogs-link-name"
						onPress={() => dialog.openWith({ id: r.id })}
					>
						{c.value(r.row, l)}
					</Link>
				) : c.mono ? (
					<Mono>{c.value(r.row, l)}</Mono>
				) : (
					c.value(r.row, l)
				),
		})),
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => (
				<ActiveBadge
					active={r.active}
					retired={def.active === "ynRetired" ? !r.active : undefined}
				/>
			),
		},
	];

	const retire = def.active === "ynRetired";

	return (
		<ConfigList<ItemRow>
			aria-label={def.title}
			belowNav={
				<div className="w-72">
					<ComboBox
						data-testid="input-firm-setup-catalogs-catalog"
						label="Catalog"
						onSelectionChange={(k) => {
							if (k && String(k) !== def.slug)
								router.replace(`${pathname}?catalog=${String(k)}`);
						}}
						options={CATALOGS.map((c) => ({ id: c.slug, label: c.title }))}
						selectedKey={def.slug}
					/>
				</div>
			}
			columns={columns}
			compare={(a, b) =>
				def
					.nameOf(a.row)
					.localeCompare(def.nameOf(b.row), undefined, { numeric: true })
			}
			extraActions={[
				{
					id: "notes",
					label: "Notes",
					"data-testid": "firm-setup-catalogs-btn-notes",
					isHidden: () => def.slug !== "court",
					onAction: (r) => dialog.openWith({ id: r.id, tab: "notes" }),
				},
			]}
			historyEntity={def.entityName}
			newLabel={`New ${def.singular}`}
			noun={def.title.toLowerCase()}
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			searchPlaceholder="Type to search"
			searchText={(r) => def.columns.map((c) => c.value(r.row, l)).join(" ")}
			slug="firm-setup-catalogs"
			title="Catalogs"
			toggle={
				def.active === "none"
					? undefined
					: {
							labels: retire
								? ["Retire", "Reinstate"]
								: ["Deactivate", "Activate"],
							block: (r) =>
								r.active
									? lifecycleBlock(def.entityName, r.row as never).deactivate
									: undefined,
							onToggle: (r) => {
								def.update(
									r.id,
									retire ? { ynRetired: r.active } : { ynIsActive: !r.active },
								);
								auditToggled(def.entityName, r.id, userId, !r.active);
								toast.success(
									`${def.singular} ${
										retire
											? r.active
												? "retired"
												: "reinstated"
											: r.active
												? "deactivated"
												: "activated"
									}`,
								);
							},
						}
			}
		>
			<CatalogItemDialog def={def} />
			<CourtNoteDialog />
		</ConfigList>
	);
}
