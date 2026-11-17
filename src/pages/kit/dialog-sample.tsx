"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	CAD,
	Checkbox,
	ComboBox,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	NumberField,
	ReadOnlyField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";
import { COURT_OPTIONS, OFFICES } from "./sample";
import { KitSection } from "./section";

const SLUG = "kit-form";

interface Draft {
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	office: Key | null;
	court: Key | null;
	offenceDate: DateValue | null;
	fee: number;
	proBono: boolean;
	notes: string;
}

const EMPTY: Draft = {
	firstName: "",
	lastName: "",
	email: "",
	phone: "",
	office: null,
	court: null,
	offenceDate: null,
	fee: Number.NaN,
	proBono: false,
	notes: "",
};

const REQUIRED: { key: keyof Draft; field: string; label: string }[] = [
	{ key: "lastName", field: "input-kit-form-last-name", label: "Last Name" },
	{ key: "firstName", field: "input-kit-form-first-name", label: "First Name" },
	{ key: "office", field: "select-kit-form-office", label: "Office" },
	{ key: "court", field: "input-kit-form-court", label: "Court" },
	{
		key: "offenceDate",
		field: "input-kit-form-offence-date",
		label: "Offence Date",
	},
];

function isEmpty(v: unknown): boolean {
	return (
		v === null || v === undefined || (typeof v === "string" && v.trim() === "")
	);
}

/** Pattern "Dialog form": two titled groups on the 6-column grid, error summary on Save, footer always visible.
 *  Opens from the button or directly with `/_kit?dialog=kit-form`. */
export function KitDialogSample() {
	const dialog = useDialogParam(SLUG);
	const [draft, setDraft] = useState<Draft>(EMPTY);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		const missing = REQUIRED.filter((r) => isEmpty(draft[r.key])).map(
			({ field, label }) => ({ field, label }),
		);
		setErrors(missing);
		if (missing.length) return;
		toast.success("Record created");
		setDraft(EMPTY);
		dialog.close();
	};

	return (
		<KitSection
			id="kit-dialog"
			note="Pattern: add/edit in a dialog. Only the body scrolls; Cancel and Save stay visible. Save with empty required fields shows the error summary (MSG_GLOBAL_E13) with links into the fields."
			title="Dialog form pattern"
		>
			<Button
				data-testid="kit-dialog-btn-open"
				onPress={dialog.open}
				variant="secondary"
			>
				<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
				New record
			</Button>
			<FormDialog
				errors={errors}
				isOpen={dialog.isOpen}
				onOpenChange={(open) => {
					if (!open) setErrors([]);
					dialog.onOpenChange(open);
				}}
				onSubmit={submit}
				slug={SLUG}
				submitLabel="Save"
				title="New record"
			>
				<FormSection title="Client">
					<FieldSpan span={3}>
						<TextField
							data-testid="input-kit-form-last-name"
							isInvalid={invalid("input-kit-form-last-name")}
							isRequired
							label="Last Name"
							onChange={(v) => set("lastName", v)}
							value={draft.lastName}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-kit-form-first-name"
							isInvalid={invalid("input-kit-form-first-name")}
							isRequired
							label="First Name"
							onChange={(v) => set("firstName", v)}
							value={draft.firstName}
						/>
					</FieldSpan>
					<FieldSpan span={4}>
						<TextField
							data-testid="input-kit-form-email"
							label="Email"
							onChange={(v) => set("email", v)}
							type="email"
							value={draft.email}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-kit-form-phone"
							label="Phone"
							onChange={(v) => set("phone", v)}
							type="tel"
							value={draft.phone}
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="Case">
					<FieldSpan span={2}>
						<ReadOnlyField label="File #">Assigned on save</ReadOnlyField>
					</FieldSpan>
					<FieldSpan span={4}>
						<Select
							data-testid="select-kit-form-office"
							isInvalid={invalid("select-kit-form-office")}
							isRequired
							label="Office"
							onChange={(k) => set("office", k)}
							options={OFFICES}
							value={draft.office}
						/>
					</FieldSpan>
					<FieldSpan span={4}>
						<ComboBox
							data-testid="input-kit-form-court"
							isInvalid={invalid("input-kit-form-court")}
							isRequired
							label="Court"
							onSelectionChange={(k) => set("court", k)}
							options={COURT_OPTIONS}
							selectedKey={draft.court}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-kit-form-offence-date"
							isInvalid={invalid("input-kit-form-offence-date")}
							isRequired
							label="Offence Date"
							onChange={(v) => set("offenceDate", v)}
							value={draft.offenceDate}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid="input-kit-form-fee"
							formatOptions={CAD}
							label="Fee"
							onChange={(v) => set("fee", v)}
							value={draft.fee}
						/>
					</FieldSpan>
					<FieldSpan span={4}>
						<div className="pt-6">
							<Checkbox
								data-testid="input-kit-form-pro-bono"
								isSelected={draft.proBono}
								onChange={(v) => set("proBono", v)}
							>
								Pro Bono
							</Checkbox>
						</div>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-kit-form-notes"
							label="Case Notes"
							multiline
							onChange={(v) => set("notes", v)}
							value={draft.notes}
						/>
					</FieldSpan>
				</FormSection>
			</FormDialog>
		</KitSection>
	);
}
