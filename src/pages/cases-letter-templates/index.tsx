"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	type LetterTemplate,
	updateLetterTemplate,
	useLetterTemplates,
} from "@/entities/letter-template";
import { useUsers } from "@/entities/user";
import { casesHref } from "@/features/cases-core";
import { formatDateTime } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import {
	type Column,
	DataTable,
	ErrorSummary,
	FieldSpan,
	FormFooter,
	FormSection,
	NoAccess,
	PageBody,
	PageHeader,
	TextField,
	toast,
} from "@/shared/ui";

function TemplateForm({ template }: { template: LetterTemplate }) {
	const userId = useSession()?.id ?? "";
	const [text, setText] = useState(template.TemplateBody);
	const [missing, setMissing] = useState(false);
	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				if (!text.trim()) {
					setMissing(true);
					return;
				}
				setMissing(false);
				updateLetterTemplate(template.id, {
					TemplateBody: text,
					DateModified: new Date().toISOString().slice(0, 19),
					fkUserID: userId,
				});
				toast.success("Template saved");
			}}
		>
			{missing ? (
				<div className="mb-5">
					<ErrorSummary
						errors={[
							{ field: "input-letter-templates-text", label: "Template Text" },
						]}
						scope="cases-letter-templates"
					/>
				</div>
			) : null}
			<FormSection title="Template">
				<FieldSpan span={6}>
					<TextField
						data-testid="input-letter-templates-text"
						isInvalid={missing}
						isRequired
						label="Template Text"
						multiline
						onChange={setText}
						rows={18}
						value={text}
					/>
				</FieldSpan>
			</FormSection>
			<FormFooter
				onCancel={() => setText(template.TemplateBody)}
				scope="cases-letter-templates"
			/>
		</form>
	);
}

/** `/cases/letter-templates` (SCR-CASE-13): ROLE-ADMIN edits the text of the client letter templates. */
export default function CasesLetterTemplatesPage() {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const role = useSession()?.role;
	const templates = useLetterTemplates();
	const users = useUsers();

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-cases-letter-templates">
				<PageHeader title="Letter Templates" />
				<NoAccess backHref={casesHref} backLabel="Back to Cases" />
			</PageBody>
		);

	const selected =
		templates.find((t) => t.id === params?.get("type")) ?? templates[0];
	const select = (id: string) => {
		const q = new URLSearchParams(params?.toString() ?? "");
		q.set("type", id);
		router.replace(`${pathname}?${q.toString()}`, { scroll: false });
	};
	const columns: Column<LetterTemplate>[] = [
		{
			id: "type",
			name: "Letter Type",
			isRowHeader: true,
			render: (t) => t.ReportType,
		},
		{
			id: "modified",
			name: "Last Modified",
			width: 200,
			render: (t) => formatDateTime(t.DateModified),
		},
		{
			id: "user",
			name: "Modified By",
			width: 200,
			render: (t) => users.find((u) => u.id === t.fkUserID)?.FullName ?? "",
		},
	];

	return (
		<PageBody data-testid="page-cases-letter-templates">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: casesHref },
					{ label: "Letter templates" },
				]}
				title="Letter Templates"
			/>
			<div className="flex flex-col gap-8">
				<DataTable
					aria-label="Letter templates"
					columns={columns}
					data-testid="tbl-cases-letter-templates"
					getRowId={(t) => t.id}
					onRowAction={(t) => select(t.id)}
					pageSize={8}
					rowDataAttrs={(t) => ({
						"data-row": "letter-template",
						"data-template-id": t.id,
					})}
					rows={templates}
				/>
				{selected ? (
					<TemplateForm
						key={`${selected.id}-${selected.DateModified}`}
						template={selected}
					/>
				) : null}
			</div>
		</PageBody>
	);
}
