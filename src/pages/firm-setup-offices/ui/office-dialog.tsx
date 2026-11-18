"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	createOffice,
	getOffice,
	type Office,
	updateOffice,
	useOffices,
} from "@/entities/office";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	ConfigDialog,
	EMAIL_FORMAT,
	type FieldIssue,
	lifecycleBlock,
	normalizePhone,
	normalizePostal,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Checkbox,
	FieldSpan,
	FormSection,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-office";
const E31 = msg("MSG_GLOBAL_E31");

interface Draft {
	name: string;
	shortForm: string;
	address1: string;
	address2: string;
	city: string;
	province: string;
	postal: string;
	phone: string;
	fax: string;
	email: string;
	active: boolean;
}

function draftOf(o: Office | undefined): Draft {
	return {
		name: o?.OfficeName ?? "",
		shortForm: o?.ShortForm ?? "",
		address1: o?.Address1 ?? "",
		address2: o?.Address2 ?? "",
		city: o?.City ?? "",
		province: o?.Province ?? "ON",
		postal: o?.PostalCode ?? "",
		phone: o?.Phone ?? "",
		fax: o?.Fax ?? "",
		email: o?.Email ?? "",
		active: o?.ynIsActive ?? true,
	};
}

/** Add or edit an office (REQ-FIRM-03). `?dialog=firm-setup-office[&id=<off>]`. */
export function OfficeDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = useSearchParams()?.get("id") ?? undefined;
	if (!dialog.isOpen) return null;
	return (
		<OfficeForm
			close={dialog.close}
			key={id ?? "new"}
			officeId={id}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function OfficeForm({
	officeId,
	close,
	onOpenChange,
}: {
	officeId: string | undefined;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	useOffices();
	const existing = officeId ? getOffice(officeId) : undefined;
	const [draft, setDraft] = useState<Draft>(() => draftOf(existing));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};
	const block = existing ? lifecycleBlock("Office", existing) : {};

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		const need = (key: keyof Draft, field: string, label: string) => {
			if (!String(draft[key]).trim()) found[key] = { field, label };
		};
		need("name", "input-office-name", "Office Name");
		need("address1", "input-office-address1", "Address 1");
		need("city", "input-office-city", "City");
		need("province", "input-office-province", "Province");
		need("postal", "input-office-postal-code", "Postal Code");
		const postal = draft.postal.trim()
			? normalizePostal(draft.postal)
			: undefined;
		if (draft.postal.trim() && !postal)
			found.postal = {
				field: "input-office-postal-code",
				label: "Postal Code",
				message: `Postal Code ${E31}`,
			};
		const phone = draft.phone.trim() ? normalizePhone(draft.phone) : undefined;
		if (draft.phone.trim() && !phone)
			found.phone = {
				field: "input-office-phone",
				label: "Phone",
				message: `Phone ${E31}`,
			};
		const fax = draft.fax.trim() ? normalizePhone(draft.fax) : undefined;
		if (draft.fax.trim() && !fax)
			found.fax = {
				field: "input-office-fax",
				label: "Fax",
				message: `Fax ${E31}`,
			};
		const email = draft.email.trim();
		if (email && !EMAIL_FORMAT.test(email))
			found.email = {
				field: "input-office-email",
				label: "Email",
				message: `Email ${E31}`,
			};
		issues.replace(found);
		if (Object.keys(found).length) return;

		setSaving(true);
		const values = {
			OfficeName: draft.name.trim(),
			ShortForm: draft.shortForm.trim() || undefined,
			Address1: draft.address1.trim(),
			Address2: draft.address2.trim() || undefined,
			City: draft.city.trim(),
			Province: draft.province.trim(),
			PostalCode: postal ?? "",
			Phone: phone,
			Fax: fax,
			Email: email || undefined,
			ynIsActive: draft.active,
		};
		if (existing) {
			updateOffice(existing.id, values);
			auditChanges("Office", existing.id, userId, [
				["Office Name", existing.OfficeName, values.OfficeName],
				["Short Form", existing.ShortForm, values.ShortForm],
				["Address 1", existing.Address1, values.Address1],
				["Address 2", existing.Address2, values.Address2],
				["City", existing.City, values.City],
				["Province", existing.Province, values.Province],
				["Postal Code", existing.PostalCode, values.PostalCode],
				["Phone", existing.Phone, values.Phone],
				["Fax", existing.Fax, values.Fax],
				["Email", existing.Email, values.Email],
				["Active", existing.ynIsActive, values.ynIsActive],
			]);
		} else {
			const created = createOffice({ ...values, ynDeleted: false });
			auditCreated("Office", created.id, userId);
		}
		toast.success("Office saved");
		close();
	};

	return (
		<ConfigDialog
			errors={issues.summary}
			isPending={saving}
			onOpenChange={onOpenChange}
			onSubmit={submit}
			remove={
				existing
					? {
							noun: "Office",
							name: existing.OfficeName,
							blocked: block.delete,
							onConfirm: (reason) => {
								updateOffice(existing.id, { ynDeleted: true });
								auditSoftDeleted("Office", existing.id, userId, reason);
								toast.success("Office deleted");
								close();
							},
						}
					: undefined
			}
			slug={SLUG}
			title={existing ? `Edit Office: ${existing.OfficeName}` : "New Office"}
		>
			<FormSection title="Office">
				<FieldSpan span={4}>
					<TextField
						data-testid="input-office-name"
						{...issues.props("name")}
						isRequired
						label="Office Name"
						onChange={(v) => set("name", v)}
						value={draft.name}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-short-form"
						label="Short Form"
						onChange={(v) => set("shortForm", v)}
						value={draft.shortForm}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-office-address1"
						{...issues.props("address1")}
						isRequired
						label="Address 1"
						onChange={(v) => set("address1", v)}
						value={draft.address1}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-office-address2"
						label="Address 2"
						onChange={(v) => set("address2", v)}
						value={draft.address2}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-city"
						{...issues.props("city")}
						isRequired
						label="City"
						onChange={(v) => set("city", v)}
						value={draft.city}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-province"
						{...issues.props("province")}
						isRequired
						label="Province"
						onChange={(v) => set("province", v)}
						value={draft.province}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-postal-code"
						{...issues.props("postal")}
						isRequired
						label="Postal Code"
						onChange={(v) => set("postal", v)}
						value={draft.postal}
					/>
				</FieldSpan>
			</FormSection>
			<FormSection title="Contact">
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-phone"
						{...issues.props("phone")}
						label="Phone"
						onChange={(v) => set("phone", v)}
						type="tel"
						value={draft.phone}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-fax"
						{...issues.props("fax")}
						label="Fax"
						onChange={(v) => set("fax", v)}
						type="tel"
						value={draft.fax}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-office-email"
						{...issues.props("email")}
						label="Email"
						onChange={(v) => set("email", v)}
						type="email"
						value={draft.email}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Checkbox
						data-testid="input-office-active"
						isDisabled={Boolean(block.deactivate)}
						isSelected={draft.active}
						onChange={(v) => set("active", v)}
					>
						Active
					</Checkbox>
					{block.deactivate ? (
						<p className="text-caption text-fg-muted">{block.deactivate}</p>
					) : null}
				</FieldSpan>
			</FormSection>
		</ConfigDialog>
	);
}
