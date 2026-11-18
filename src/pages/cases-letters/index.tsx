"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCourts } from "@/entities/court";
import { useLetterTemplates } from "@/entities/letter-template";
import {
	createSavedLetter,
	type SavedLetter,
	useSavedLetters,
} from "@/entities/saved-letter";
import { useUsers } from "@/entities/user";
import {
	type CaseErrors,
	caseHref,
	fieldError,
	issuePaper,
	NO_ERRORS,
	partFromPot,
	useCaseTickets,
	useIsDiscrete,
} from "@/features/cases-core";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Banner,
	Button,
	Checkbox,
	type Column,
	DataTable,
	EmptyState,
	ErrorSummary,
	FieldSpan,
	FormSection,
	Mono,
	MultiSelect,
	PageBody,
	PageHeader,
	Radio,
	RadioGroup,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const PROSECUTOR_LETTERS = [
	"Accept Offer to Prosecutor",
	"Plea Resolution",
	"Not Attending",
	"Letter to Prosecutor",
];
const OTHER_PARTS = ["quebec", "usa", "criminal", "other"];

/** `/cases/[id]/letters` (SCR-CASE-06): write a client letter from a template, save its text, print it. */
export default function CasesLettersPage() {
	const id = useParams<{ id: string }>()?.id;
	const params = useSearchParams();
	const session = useSession();
	const kase = useCases().find((c) => c.id === id && !c.ynDeleted);
	const client = useClients().find((c) => c.id === kase?.fkClientID);
	const discrete = useIsDiscrete(client);
	const tickets = useCaseTickets(id);
	const templates = useLetterTemplates();
	const saved = useSavedLetters();
	const courts = useCourts();
	const users = useUsers();

	const [type, setType] = useState<string | null>(params?.get("type") ?? null);
	const [ticketIds, setTicketIds] = useState<Set<string>>(() => {
		const t = params?.get("ticket");
		return new Set(t ? [t] : []);
	});
	const [part, setPart] = useState<string | null>(null);
	const [recipient, setRecipient] = useState("");
	const [text, setText] = useState("");
	const [autoSave, setAutoSave] = useState(false);
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);

	// opened from a suggestion (`?type=&ticket=`): write the letter text at once
	const autoGenerate = useRef<() => void>(() => undefined);
	const autoDone = useRef(false);
	const fromSuggestion = Boolean(params?.get("type") && params?.get("ticket"));
	const ready = templates.length > 0 && tickets.length > 0;
	useEffect(() => {
		if (!fromSuggestion || autoDone.current || !ready) return;
		autoDone.current = true;
		autoGenerate.current();
	}, [fromSuggestion, ready]);

	if (!kase)
		return (
			<PageBody data-testid="page-cases-letters">
				<PageHeader
					breadcrumbs={[{ label: "Cases", href: "/cases" }]}
					title="Client Letters"
				/>
				<EmptyState
					data-testid="cases-letters-unavailable"
					title="This case is not available."
				/>
			</PageBody>
		);

	const chosen = tickets.filter((t) => ticketIds.has(t.id));
	const showPart =
		type !== null &&
		PROSECUTOR_LETTERS.includes(type) &&
		chosen.some((t) => OTHER_PARTS.includes(t.TicketPart));
	const rows = saved
		.filter((l) => tickets.some((t) => t.id === l.fkTicketID))
		.sort((a, b) => b.DateTimeStamp.localeCompare(a.DateTimeStamp));
	const potOf = (ticketId: string) =>
		tickets.find((t) => t.id === ticketId)?.POT ?? "";

	const toggleTickets = (keys: "all" | Iterable<unknown>) => {
		const next = new Set<string>(
			keys === "all" ? tickets.map((t) => t.id) : [...keys].map(String),
		);
		setTicketIds(next);
		const first = tickets.find((t) => next.has(t.id));
		if (first && OTHER_PARTS.includes(first.TicketPart))
			setPart(partFromPot(first.POT) === "part1" ? "part-1" : "part-3");
	};

	const generate = () => {
		const missing = [];
		if (!type)
			missing.push({ field: "select-letters-type", label: "Letter Type" });
		if (chosen.length === 0) {
			toast.error(msg("MSG_GLOBAL_E18"));
			missing.push({ field: "input-letters-tickets", label: "Tickets" });
		}
		if (missing.length > 0) {
			setErrors({ missing, invalid: {} });
			return;
		}
		const template = templates.find((t) => t.ReportType === type);
		const first = chosen[0];
		const court = courts.find((c) => c.id === kase.fkCourtID);
		const me = users.find((u) => u.id === session?.id);
		const values: Record<string, string> = {
			"Client Name":
				recipient.trim() ||
				[client?.FirstName, client?.Lastname].filter(Boolean).join(" "),
			POT: chosen.map((t) => t.POT).join(", "),
			"File Number": String(kase.FileNumber),
			"Court Name": court?.CourtName ?? "",
			"Court Date": formatDate(kase["1stApp"]),
			"User Signature Line": me?.SignatureLine ?? me?.FullName ?? "",
		};
		setText(
			(template?.TemplateBody ?? "").replace(
				/\[([^\]]+)\]/g,
				(whole, name: string) =>
					values[name] ? (values[name] as string) : whole,
			),
		);
		void first;
		setErrors(NO_ERRORS);
	};
	autoGenerate.current = generate;

	const persist = () => {
		const first = chosen[0];
		if (!first || !type) return;
		createSavedLetter({
			fkTicketID: first.id,
			fkClientID: kase.fkClientID,
			DateTimeStamp: new Date().toISOString().slice(0, 19),
			ReportType: type,
			LetterBody: text,
			fkUserID: session?.id ?? "",
		});
	};

	const validate = (): boolean => {
		const missing = [];
		if (!type)
			missing.push({ field: "select-letters-type", label: "Letter Type" });
		if (chosen.length === 0) {
			missing.push({ field: "input-letters-tickets", label: "Tickets" });
			toast.error(msg("MSG_GLOBAL_E18"));
		}
		if (showPart && !part)
			missing.push({
				field: "input-letters-effective-part",
				label: "Effective Part",
			});
		if (!text.trim())
			missing.push({ field: "input-letters-text", label: "Letter Text" });
		setErrors({ missing, invalid: {} });
		return missing.length === 0;
	};

	const save = () => {
		if (!validate()) return;
		persist();
		toast.success("Letter saved");
	};

	const print = () => {
		if (!validate() || !type) return;
		for (const t of chosen)
			issuePaper({
				ticketId: t.id,
				reportName: type,
				userId: session?.id ?? "",
				userName: session?.name ?? "",
			});
		if (autoSave) persist();
		toast.success("PDF ready");
	};

	const load = (l: SavedLetter) => {
		setType(l.ReportType);
		setTicketIds(new Set([l.fkTicketID]));
		setText(l.LetterBody);
	};

	const columns: Column<SavedLetter>[] = [
		{
			id: "saved-on",
			name: "Saved On",
			width: 200,
			isRowHeader: true,
			render: (l) => formatDateTime(l.DateTimeStamp),
		},
		{ id: "letter-type", name: "Letter Type", render: (l) => l.ReportType },
		{
			id: "ticket",
			name: "Ticket",
			width: 160,
			render: (l) => <Mono>{potOf(l.fkTicketID)}</Mono>,
		},
	];

	const noText = !text.trim();
	return (
		<PageBody data-testid="page-cases-letters">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber), href: caseHref(kase.id) },
					{ label: "Letters" },
				]}
				primary={
					<Button
						data-testid="cases-letters-btn-print"
						disabledReason={
							noText ? "Generate the letter text first." : undefined
						}
						isDisabled={noText}
						onPress={print}
						variant="primary"
					>
						Print
					</Button>
				}
				secondary={[
					<Button
						data-testid="cases-letters-btn-save"
						disabledReason={
							noText ? "Generate the letter text first." : undefined
						}
						isDisabled={noText}
						key="save"
						onPress={save}
						variant="secondary"
					>
						Save
					</Button>,
				]}
				title="Client Letters"
			/>
			{tickets.length === 0 ? (
				<EmptyState
					data-testid="cases-letters-empty"
					title="No tickets on this case."
				/>
			) : (
				<div className="flex flex-col gap-8">
					<form noValidate onSubmit={(e) => e.preventDefault()}>
						{discrete ? (
							<div className="mb-5">
								<Banner
									data-testid="banner-cases-letters-discrete"
									tone="warning"
								>
									{msg("MSG_CASE_W06")}
								</Banner>
							</div>
						) : null}
						{errors.missing.length ? (
							<div className="mb-5">
								<ErrorSummary errors={errors.missing} scope="cases-letters" />
							</div>
						) : null}
						<FormSection title="Letter">
							<FieldSpan span={3}>
								<Select
									data-testid="select-letters-type"
									isRequired
									label="Letter Type"
									onChange={(k) => setType(k === null ? null : String(k))}
									options={templates.map((t) => ({
										id: t.ReportType,
										label: t.ReportType,
									}))}
									value={type}
									{...fieldError(errors, "select-letters-type")}
								/>
							</FieldSpan>
							<FieldSpan span={3}>
								<MultiSelect
									data-testid="input-letters-tickets"
									isRequired
									label="Tickets"
									onChange={(keys) =>
										toggleTickets(keys as "all" | Iterable<unknown>)
									}
									options={tickets.map((t) => ({ id: t.id, label: t.POT }))}
									value={[...ticketIds]}
									{...fieldError(errors, "input-letters-tickets")}
								/>
							</FieldSpan>
							{showPart ? (
								<FieldSpan span={3}>
									<RadioGroup
										data-testid="input-letters-effective-part"
										isRequired
										label="Effective Part"
										onChange={setPart}
										value={part ?? ""}
									>
										<Radio
											data-testid="input-letters-effective-part-part-1"
											value="part-1"
										>
											Part I
										</Radio>
										<Radio
											data-testid="input-letters-effective-part-part-3"
											value="part-3"
										>
											Part III
										</Radio>
									</RadioGroup>
								</FieldSpan>
							) : null}
							<FieldSpan span={3}>
								<TextField
									data-testid="input-letters-recipient"
									label="Recipient Name"
									onChange={setRecipient}
									value={recipient}
								/>
							</FieldSpan>
							<FieldSpan span={6}>
								<div className="mb-2">
									<Button
										data-testid="cases-letters-btn-generate"
										onPress={generate}
										variant="secondary"
									>
										Generate The Letter Text
									</Button>
								</div>
								<TextField
									data-testid="input-letters-text"
									isRequired
									label="Letter Text"
									multiline
									onChange={setText}
									rows={16}
									value={text}
									{...fieldError(errors, "input-letters-text")}
								/>
							</FieldSpan>
							<FieldSpan span={6}>
								<Checkbox
									data-testid="input-letters-auto-save"
									isSelected={autoSave}
									onChange={setAutoSave}
								>
									Auto save text on print
								</Checkbox>
							</FieldSpan>
						</FormSection>
					</form>
					<section aria-label="Saved letters">
						<h2 className="text-body text-fg mb-3 font-semibold">
							Saved letters
						</h2>
						<DataTable
							aria-label="Saved letters"
							columns={columns}
							data-testid="tbl-cases-letters-saved"
							empty={
								<EmptyState
									data-testid="cases-letters-saved-empty"
									title="No saved letters yet."
								/>
							}
							getRowId={(l) => l.id}
							onRowAction={load}
							pageSize={5}
							rowDataAttrs={(l) => ({
								"data-row": "saved-letter",
								"data-letter-id": l.id,
							})}
							rows={rows}
						/>
					</section>
				</div>
			)}
		</PageBody>
	);
}
