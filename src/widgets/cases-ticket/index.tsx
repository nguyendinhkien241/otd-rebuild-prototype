"use client";

import { parseDate } from "@internationalized/date";
import { ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useAgentCompanies } from "@/entities/agent-company";
import { logAudit } from "@/entities/audit-entry";
import { type Case, updateCase, useCases } from "@/entities/case";
import { useCaseTasks } from "@/entities/case-task";
import { useDispositions } from "@/entities/disposition";
import { useInitialTasks } from "@/entities/initial-tasks";
import { useOffenseSections } from "@/entities/offense-section";
import { useOffenseWordings } from "@/entities/offense-wording";
import { useOffices } from "@/entities/office";
import { useProbations } from "@/entities/probation";
import { useSubPayments } from "@/entities/sub-payment";
import { useSurchargeCalcs } from "@/entities/surcharge-calc";
import { useTaxRates } from "@/entities/tax-rate";
import {
	createTicket,
	type Ticket,
	type TicketInput,
	TicketTicketPartLabels,
	TicketTicketPartValues,
	updateTicket,
	useTickets,
} from "@/entities/ticket";
import {
	type CaseErrors,
	caseDisclosureRequestHref,
	caseFinancialCapHref,
	caseLettersHref,
	defaultTaxRateAt,
	fieldError,
	NO_ERRORS,
	type Prompt,
	partFromPot,
	runInitialTasks,
	useCaseTickets,
	useDeleteBlockers,
	usePromptQueue,
	useTrustBalances,
	victimFineSurcharge,
} from "@/features/cases-core";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Button,
	CAD,
	Checkbox,
	ComboBox,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	FieldSpan,
	FormDialog,
	FormSection,
	focusField,
	Menu,
	MenuItem,
	MenuTrigger,
	NumberField,
	ReadOnlyField,
	ReasonDialog,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "cases-ticket";

interface TicketDraft {
	pot: string;
	part: string | null;
	sectionId: string | null;
	wordingId: string | null;
	speedGoing: string;
	speedInA: string;
	weightOver: number;
	setFine: number;
	notes: string;
	disposition: string | null;
	dispositionNotes: string;
	probationId: string | null;
	finePay: number;
	vfs: number;
	wePay: number;
	dateFinePaid: DateValue | null;
	terms: string;
	guiltySectionId: string | null;
	guiltyWordingId: string | null;
	guiltyGoing: string;
	guiltyInA: string;
	guiltyWeight: number;
	caseId: string;
	officeId: string | null;
	handlingOfficeId: string | null;
	queued: boolean;
}

const NAN = Number.NaN;
const num = (n: number | undefined) => n ?? NAN;
const orUndef = (n: number) => (Number.isNaN(n) ? undefined : n);
const blank = (s: string) => (s.trim() ? s : undefined);

function ticketToDraft(t: Ticket): TicketDraft {
	return {
		pot: t.POT,
		part: t.TicketPart,
		sectionId: t.fkOffenseSectionID ?? null,
		wordingId: t.fkOffenseWordingID ?? null,
		speedGoing: t.SpeedingGoing ?? "",
		speedInA: t.SpeedingInA ?? "",
		weightOver: num(t.WeightOver),
		setFine: num(t.SetFine),
		notes: t.Notes ?? "",
		disposition: t.Disposition ?? null,
		dispositionNotes: t.DispositionNotes ?? "",
		probationId: t.fkProbationID ?? null,
		finePay: num(t.HePays),
		vfs: num(t.VictimFineSurcharge),
		wePay: num(t.WePay),
		dateFinePaid: t.DateFinePaid
			? parseDate(t.DateFinePaid.slice(0, 10))
			: null,
		terms: t.Terms ?? "",
		guiltySectionId: t.fkGuiltyOffenseSectionID ?? null,
		guiltyWordingId: t.fkGuiltyOffenseWordingID ?? null,
		guiltyGoing: t.GuiltySpeedingGoing ?? "",
		guiltyInA: t.GuiltySpeedingInA ?? "",
		guiltyWeight: num(t.GuiltyWeightOver),
		caseId: t.fkTicketFileNumberID,
		officeId: t.fkOfficeLocationID,
		handlingOfficeId: t.fkAgentID ?? null,
		queued: Boolean(t.AutoDisc),
	};
}

const emptyDraft = (caseId: string, officeId: string | null): TicketDraft => ({
	...ticketToDraft({
		id: "",
		fkClientID: "",
		fkTicketFileNumberID: caseId,
		CustomerTicketNumber: 0,
		POT: "",
		TicketPart: "part1",
		fkOfficeLocationID: officeId ?? "",
		Intake: "",
		ynDeleted: false,
		fkTaxRateID: "",
	}),
	part: null,
	officeId,
});

const fid = (kind: "input" | "select", slug: string) =>
	`${kind}-ticket-${slug}`;

/** Ticket fields as saved (Ticket field names of data.md), from a draft. */
function draftToPatch(d: TicketDraft): Partial<TicketInput> {
	return {
		POT: d.pot.trim(),
		TicketPart: (d.part ?? "part1") as TicketInput["TicketPart"],
		fkOffenseSectionID: d.sectionId ?? undefined,
		fkOffenseWordingID: d.wordingId ?? undefined,
		SpeedingGoing: blank(d.speedGoing),
		SpeedingInA: blank(d.speedInA),
		WeightOver: orUndef(d.weightOver),
		SetFine: orUndef(d.setFine),
		Notes: blank(d.notes),
		Disposition: d.disposition ?? undefined,
		DispositionNotes: blank(d.dispositionNotes),
		fkProbationID: d.probationId ?? undefined,
		HePays: orUndef(d.finePay),
		VictimFineSurcharge: orUndef(d.vfs),
		WePay: orUndef(d.wePay),
		DateFinePaid: d.dateFinePaid ? d.dateFinePaid.toString() : undefined,
		Terms: blank(d.terms),
		fkGuiltyOffenseSectionID: d.guiltySectionId ?? undefined,
		fkGuiltyOffenseWordingID: d.guiltyWordingId ?? undefined,
		GuiltySpeedingGoing: blank(d.guiltyGoing),
		GuiltySpeedingInA: blank(d.guiltyInA),
		GuiltyWeightOver: orUndef(d.guiltyWeight),
		fkTicketFileNumberID: d.caseId,
		fkOfficeLocationID: d.officeId ?? "",
		fkAgentID: d.handlingOfficeId ?? undefined,
		AutoDisc: d.queued,
	};
}

type Group = "speeding" | "weight" | undefined;

interface FormProps {
	caseRow: Case;
	ticket: Ticket | null;
	officeParam: string | null;
	ask: (prompts: Prompt[]) => void;
	onClose: () => void;
}

function TicketForm({ caseRow, ticket, officeParam, ask, onClose }: FormProps) {
	const router = useRouter();
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const isNew = ticket === null;

	const allTickets = useTickets();
	const caseTickets = useCaseTickets(caseRow.id);
	const cases = useCases();
	const sections = useOffenseSections();
	const wordings = useOffenseWordings();
	const dispositions = useDispositions();
	const probations = useProbations();
	const surcharges = useSurchargeCalcs();
	const offices = useOffices();
	const companies = useAgentCompanies();
	const taxRates = useTaxRates();
	const subPayments = useSubPayments();
	const tasks = useCaseTasks();
	const initial = useInitialTasks();
	const trust = useTrustBalances();
	const blockers = useDeleteBlockers(ticket?.id);

	const [draft, setDraft] = useState<TicketDraft>(() =>
		ticket ? ticketToDraft(ticket) : emptyDraft(caseRow.id, officeParam),
	);
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);
	const [showDisposition, setShowDisposition] = useState(!isNew);
	const [deleting, setDeleting] = useState(false);
	const pendingDisclosure = useRef<(() => void) | null>(null);
	const [askDisclosure, setAskDisclosure] = useState(false);
	const set = <K extends keyof TicketDraft>(key: K, value: TicketDraft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const patchDraft = (p: Partial<TicketDraft>) =>
		setDraft((d) => ({ ...d, ...p }));

	const groupOf = (id: string | null): Group =>
		sections.find((s) => s.id === id)?.FieldGroupCode;
	const rootGroup = groupOf(draft.sectionId);
	const guiltyGroup = groupOf(draft.guiltySectionId ?? draft.sectionId);
	const section = sections.find((s) => s.id === draft.sectionId);
	const code = dispositions.find((x) => x.id === draft.disposition)?.SystemCode;

	const sectionOptions = sections
		.filter((s) => (s.ynIsActive && !s.ynDeleted) || s.id === draft.sectionId)
		.map((s) => ({
			id: s.id,
			label: [s.SectionNumber, s.ShortForm].filter(Boolean).join(" "),
		}));
	const guiltySectionOptions = sections
		.filter(
			(s) => (s.ynIsActive && !s.ynDeleted) || s.id === draft.guiltySectionId,
		)
		.map((s) => ({
			id: s.id,
			label: [s.SectionNumber, s.ShortForm].filter(Boolean).join(" "),
		}));
	const wordingOptionsFor = (
		sectionId: string | null,
		selected: string | null,
	) =>
		wordings
			.filter(
				(w) =>
					w.fkOffenseID === sectionId &&
					((w.ynIsActive && !w.ynDeleted) || w.id === selected),
			)
			.map((w) => ({ id: w.id, label: w.Description }));
	const dispositionOptions = dispositions
		.filter((x) => (x.ynIsActive && !x.ynDeleted) || x.id === draft.disposition)
		.map((x) => ({ id: x.id, label: x.Description }));
	const probationOptions = probations
		.filter((x) => (x.ynIsActive && !x.ynDeleted) || x.id === draft.probationId)
		.map((x) => ({ id: x.id, label: x.ProbationDesc }));
	const officeOptions = offices
		.filter((o) => (o.ynIsActive && !o.ynDeleted) || o.id === draft.officeId)
		.map((o) => ({ id: o.id, label: o.OfficeName }));
	const handlingOptions = companies
		.filter(
			(c) => (c.ynIsActive && !c.ynDeleted) || c.id === draft.handlingOfficeId,
		)
		.map((c) => ({ id: c.id, label: c.CompanyName }));
	const fileOptions = cases
		.filter(
			(c) =>
				!c.ynDeleted &&
				c.fkClientID === caseRow.fkClientID &&
				(c.Status === "Open" || c.id === caseRow.id),
		)
		.map((c) => ({ id: c.id, label: String(c.FileNumber) }));

	// --- changes that cascade --------------------------------------------------------------------------------
	const changePot = (v: string) => {
		setDraft((d) => {
			const hint = partFromPot(d.pot);
			const part =
				v.trim() && (d.part === null || d.part === hint)
					? partFromPot(v)
					: d.part;
			return { ...d, pot: v, part };
		});
	};

	const changeSection = (kind: "root" | "guilty", id: string | null) => {
		const apply = (clear: boolean) =>
			setDraft((d) =>
				kind === "root"
					? {
							...d,
							sectionId: id,
							wordingId: null,
							...(clear
								? { speedGoing: "", speedInA: "", weightOver: NAN }
								: {}),
						}
					: {
							...d,
							guiltySectionId: id,
							guiltyWordingId: null,
							...(clear
								? { guiltyGoing: "", guiltyInA: "", guiltyWeight: NAN }
								: {}),
						},
			);
		const next = groupOf(id);
		const hasSpeed =
			kind === "root"
				? draft.speedGoing || draft.speedInA
				: draft.guiltyGoing || draft.guiltyInA;
		const hasWeight = !Number.isNaN(
			kind === "root" ? draft.weightOver : draft.guiltyWeight,
		);
		const loses =
			(Boolean(hasSpeed) && next !== "speeding") ||
			(hasWeight && next !== "weight");
		if (loses)
			ask([
				{
					id: "cases-ticket-clear-values",
					title: "Clear Values",
					message: msg("MSG_CASE_C06"),
					confirmLabel: "Clear values",
					onConfirm: () => apply(true),
				},
			]);
		else apply(false);
	};

	const changeFine = (v: number) => {
		const oldCalc = victimFineSurcharge(draft.finePay, surcharges);
		const handEdited = !Number.isNaN(draft.vfs) && draft.vfs !== oldCalc;
		const fresh = victimFineSurcharge(v, surcharges);
		if (handEdited && !Number.isNaN(v))
			ask([
				{
					id: "cases-ticket-replace-vfs",
					title: "Victim Fine Surcharge",
					message: msg("MSG_CASE_C14"),
					confirmLabel: "Replace",
					onConfirm: () => set("vfs", fresh),
				},
			]);
		patchDraft({
			finePay: v,
			...(handEdited ? {} : { vfs: Number.isNaN(v) ? NAN : fresh }),
		});
	};

	const changeDisposition = (id: string | null) => {
		const c = dispositions.find((x) => x.id === id)?.SystemCode;
		const p: Partial<TicketDraft> = { disposition: id };
		if ((c === "guilty-at-trial" || c === "sia") && draft.sectionId !== null) {
			if (!draft.guiltySectionId) p.guiltySectionId = draft.sectionId;
			if (!draft.guiltyWordingId) p.guiltyWordingId = draft.wordingId;
			if (
				groupOf(draft.sectionId) === "speeding" &&
				!draft.guiltyGoing &&
				!draft.guiltyInA
			) {
				p.guiltyGoing = draft.speedGoing;
				p.guiltyInA = draft.speedInA;
			}
		}
		patchDraft(p);
	};

	const changeCase = (id: string) => {
		if (id === draft.caseId) return;
		const target = cases.find((c) => c.id === id);
		if (!target) return;
		const fields: [keyof Case, string][] = [
			["fkCourtID", "Court"],
			["fkOfficerID", "Charging Officer"],
			["1stApp", "1st Appearance Date"],
			["Time", "Time"],
			["Rm", "Court Room"],
			["TicketDate", "Offence Date"],
		];
		const differ = fields
			.filter(([k]) => (caseRow[k] ?? "") !== (target[k] ?? ""))
			.map(([, label]) => label);
		if (differ.length === 0) {
			set("caseId", id);
			return;
		}
		const parts = MESSAGE_PARTS.MSG_CASE_C16 ?? [];
		ask([
			{
				id: "cases-ticket-move",
				title: "Move Ticket",
				message: [parts[0], differ.join(", "), parts[2]].join(" "),
				confirmLabel: "Move ticket",
				onConfirm: () => set("caseId", id),
			},
		]);
	};

	// --- save --------------------------------------------------------------------------------------------------
	const validate = (): CaseErrors => {
		const missing = [];
		const invalid: Record<string, string> = {};
		if (!draft.pot.trim())
			missing.push({ field: fid("input", "pot"), label: "POT #" });
		if (!draft.part)
			missing.push({ field: fid("select", "part"), label: "Part" });
		if (!draft.caseId)
			missing.push({ field: fid("select", "file-number"), label: "File #" });
		if (!draft.officeId)
			missing.push({ field: fid("select", "office"), label: "Office" });
		const dup = allTickets.find(
			(t) =>
				!t.ynDeleted &&
				t.id !== ticket?.id &&
				t.POT.trim().toLowerCase() === draft.pot.trim().toLowerCase(),
		);
		if (dup) {
			const file = cases.find(
				(c) => c.id === dup.fkTicketFileNumberID,
			)?.FileNumber;
			invalid[fid("input", "pot")] =
				`${msg("MSG_CASE_E01")} File # ${file ?? ""}, POT ${dup.POT}`;
		}
		if (isNew && caseRow.Status === "Closed")
			invalid[fid("select", "file-number")] = msg("MSG_CASE_E04");
		for (const [n, slug] of [
			[draft.setFine, "set-fine"],
			[draft.finePay, "fine-to-pay"],
			[draft.vfs, "victim-fine-surcharge"],
			[draft.wePay, "we-pay"],
		] as const)
			if (!Number.isNaN(n) && n < 0)
				invalid[fid("input", slug)] = msg("MSG_CASE_E11");
		return { missing, invalid };
	};

	const commit = (removeDisclosure: boolean) => {
		const patch = draftToPatch(draft);
		const today = localDate();
		const dispChanged = (ticket?.Disposition ?? null) !== draft.disposition;
		const promptList: Prompt[] = [];
		if (dispChanged && draft.disposition) {
			patch.DateDispositionEntered = today;
			if (code === "not-retained" || code === "no-go") {
				patch.Notes = [
					patch.Notes,
					`CAP ${formatMoney(caseRow.FeeTotal)} on ${today}`,
				]
					.filter(Boolean)
					.join("\n");
				promptList.push({
					id: "cases-ticket-adjust-cap",
					title: "Adjust CAP",
					message: msg("MSG_CASE_W08"),
					confirmLabel: "Adjust CAP",
					onConfirm: () => router.push(caseFinancialCapHref(caseRow.id)),
				});
			}
			if (
				(code === "cnf" || code === "not-retained" || code === "no-go") &&
				!caseRow["1stApp"]
			)
				updateCase(caseRow.id, { "1stApp": today });
		}
		if (removeDisclosure) {
			patch.ynDisclosureRequested = false;
			patch.DateDisclosureRequested = undefined;
		}
		if (draft.dateFinePaid && draft.dateFinePaid.toString() > today)
			toast.warning(msg("MSG_CASE_W11"));
		if (
			(rootGroup === "speeding" &&
				!draft.speedGoing.trim() &&
				!draft.speedInA.trim()) ||
			(rootGroup === "weight" && Number.isNaN(draft.weightOver))
		)
			toast.warning(msg("MSG_CASE_W05"));

		const handlingChanged =
			(ticket?.fkAgentID ?? null) !== draft.handlingOfficeId;
		if (
			ticket &&
			handlingChanged &&
			subPayments.some((s) => s.fkTicketID === ticket.id && !s.ynDeleted)
		)
			toast.warning(msg("MSG_SUB_W03"));

		if (ticket) {
			const before = ticket as unknown as Record<string, unknown>;
			for (const [field, value] of Object.entries(patch)) {
				const old = before[field];
				if ((old ?? "") === (value ?? "")) continue;
				logAudit({
					entity: "Ticket",
					recordId: ticket.id,
					action: "Updated",
					field,
					oldValue: old as string | number | boolean | undefined,
					newValue: value as string | number | boolean | undefined,
					userId,
				});
			}
			updateTicket(ticket.id, patch);
			if (handlingChanged) {
				const others = caseTickets.filter((t) => t.id !== ticket.id);
				if (others.length > 0)
					promptList.push({
						id: "cases-ticket-apply-agent",
						title: "Handling Office",
						message: msg("MSG_CASE_C15"),
						confirmLabel: "Apply to all",
						onConfirm: () => {
							let skipped = 0;
							for (const o of others) {
								if (
									subPayments.some((s) => s.fkTicketID === o.id && !s.ynDeleted)
								) {
									skipped += 1;
									continue;
								}
								updateTicket(o.id, {
									fkAgentID: draft.handlingOfficeId ?? undefined,
								});
							}
							if (skipped > 0) toast.info(msg("MSG_CASE_I01", { n: skipped }));
						},
					});
			}
		} else {
			const rate = defaultTaxRateAt(taxRates, today);
			if (!rate) {
				toast.error(msg("MSG_GLOBAL_E16"));
				return;
			}
			const created = createTicket({
				...(patch as TicketInput),
				fkClientID: caseRow.fkClientID,
				fkTicketFileNumberID: draft.caseId,
				CustomerTicketNumber:
					caseTickets.reduce((m, t) => Math.max(m, t.CustomerTicketNumber), 0) +
					1,
				Intake: today,
				ynDeleted: false,
				fkTaxRateID: rate.id,
			});
			logAudit({
				entity: "Ticket",
				recordId: created.id,
				action: "Created",
				userId,
			});
			const first = caseTickets.length === 0;
			promptList.unshift({
				id: "cases-ticket-initial-tasks",
				title: "Initial Tasks",
				message: msg("MSG_CASE_C03"),
				confirmLabel: "Create tasks",
				onConfirm: () => reportInitial(created),
			});
			if (first && caseRow["1stApp"])
				promptList.push({
					id: "cases-ticket-trial-notice",
					title: "Trial Notice",
					message: msg("MSG_CASE_C04"),
					confirmLabel: "Open letter",
					onConfirm: () =>
						router.push(
							`${caseLettersHref(caseRow.id, "Trial Notice")}&ticket=${created.id}`,
						),
				});
			if (first)
				promptList.push({
					id: "cases-ticket-request-disclosure",
					title: "Request Disclosure",
					message: msg("MSG_CASE_C17"),
					confirmLabel: "Request disclosure",
					onConfirm: () => router.push(caseDisclosureRequestHref(caseRow.id)),
				});
		}
		toast.success("Ticket saved");
		onClose();
		ask(promptList);
	};

	const reportInitial = (t: Pick<Ticket, "id" | "TicketPart">) => {
		const out = runInitialTasks(t, initial, tasks);
		if (out.kind === "no-template") toast.info(msg("MSG_TSK_I01"));
		else if (out.kind === "all-exist") toast.info(msg("MSG_TSK_I02"));
		else toast.success(`${out.count} task(s) created`);
	};

	const submit = () => {
		const result = validate();
		setErrors(result);
		const firstInvalid = Object.keys(result.invalid)[0];
		if (result.missing.length > 0 || firstInvalid) {
			if (result.missing.length === 0 && firstInvalid) focusField(firstInvalid);
			return;
		}
		const requested =
			ticket?.DateDisclosureRequested && !ticket.DateDisclosureReceived;
		const dispChanged = (ticket?.Disposition ?? null) !== draft.disposition;
		if (ticket && requested && dispChanged && draft.disposition) {
			pendingDisclosure.current = () => undefined;
			setAskDisclosure(true);
			return;
		}
		commit(false);
	};

	const answerDisclosure = (yes: boolean) => {
		if (!pendingDisclosure.current) return;
		pendingDisclosure.current = null;
		setAskDisclosure(false);
		commit(yes);
	};

	// --- menu --------------------------------------------------------------------------------------------------
	const tid = ticket?.id;
	const caseId = caseRow.id;
	const returnTo = `returnTo=/cases/${caseId}`;
	const menu: {
		id: string;
		label: string;
		href?: string;
		onAction?: () => void;
		hidden?: boolean;
		disabled?: string;
	}[] = [
		{
			id: "witnesses",
			label: "Witnesses",
			href: `/cases/${caseId}/witnesses?ticket=${tid}`,
		},
		{
			id: "ticket-history",
			label: "Ticket History",
			href: `/cases/${caseId}/ticket-history?ticket=${tid}`,
		},
		{
			id: "history",
			label: "History",
			href: `/cases/${caseId}?dialog=cases-history&ticket=${tid}`,
		},
		{
			id: "initial-tasks",
			label: "Initial Tasks",
			disabled: isNew ? "Save the ticket first." : undefined,
			onAction: () =>
				ticket &&
				ask([
					{
						id: "cases-ticket-initial-tasks-now",
						title: "Initial Tasks",
						message: msg("MSG_CASE_C03"),
						confirmLabel: "Create tasks",
						onConfirm: () => reportInitial(ticket),
					},
				]),
		},
		{
			id: "sub-fee",
			label: "Sub Contract Fee",
			href: `/subcontracting?dialog=subcontracting-payments&ticket=${tid}&client=${caseRow.fkClientID}`,
		},
		{
			id: "payment",
			label: "Payment",
			href: `/payments?dialog=payments-payment&ticket=${tid}&${returnTo}`,
		},
		{
			id: "refund",
			label: "Refund",
			hidden: !isAdmin,
			href: `/payments?dialog=payments-refund&ticket=${tid}&${returnTo}`,
		},
		{
			id: "trust-payment",
			label: "Trust Payment",
			href: `/trust-accounting?dialog=trust-accounting-receipt&ticket=${tid}&${returnTo}`,
		},
		{
			id: "trust-disbursement",
			label: "Trust Disbursement",
			hidden: !isAdmin,
			href: `/trust-accounting?dialog=trust-accounting-disbursement&ticket=${tid}&${returnTo}`,
		},
		{ id: "billing", label: "Billing", href: `/billing/${tid}` },
	];
	const shown = menu
		.filter((m) => !m.hidden)
		// everything except "Initial Tasks" needs a saved ticket; hide rather than offer dead links
		.filter((m) => !isNew || m.id === "initial-tasks");

	const common = (id: string) => fieldError(errors, id);
	const potId = fid("input", "pot");
	const trustAvailable = ticket ? (trust.get(ticket.id)?.available ?? 0) : 0;

	return (
		<>
			<FormDialog
				deleteDisabledReason={blockers.join(" ")}
				errors={errors.missing}
				extraActions={
					shown.length > 0 ? (
						<MenuTrigger>
							<Button data-testid="cases-ticket-btn-more" variant="secondary">
								More
								<ChevronDown
									aria-hidden="true"
									className="-mr-1 size-4"
									strokeWidth={1.75}
								/>
							</Button>
							<Menu
								aria-label="More ticket actions"
								data-testid="cases-ticket-btn-more-list"
								disabledKeys={shown.filter((m) => m.disabled).map((m) => m.id)}
								onAction={(key) =>
									shown.find((m) => m.id === key)?.onAction?.()
								}
								placement="top end"
							>
								{shown.map((m) => (
									<MenuItem
										data-testid={`cases-ticket-btn-${m.id}`}
										disabledReason={m.disabled}
										href={m.href}
										id={m.id}
										isDisabled={Boolean(m.disabled)}
										key={m.id}
									>
										{m.label}
									</MenuItem>
								))}
							</Menu>
						</MenuTrigger>
					) : null
				}
				isDeleteDisabled={blockers.length > 0}
				isOpen
				onDelete={isNew ? undefined : () => setDeleting(true)}
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				size="lg"
				slug={SLUG}
				submitLabel="Save"
				title={
					ticket
						? `Ticket ${ticket.POT}: Case ${caseRow.FileNumber}`
						: `New Ticket: Case ${caseRow.FileNumber}`
				}
			>
				{blockers.length > 0 ? (
					<div className="mb-5">
						<Banner
							data-testid="banner-cases-ticket-delete-blocked"
							tone="warning"
						>
							{blockers.join(" ")}
						</Banner>
					</div>
				) : null}
				<FormSection title="Offence">
					<FieldSpan span={2}>
						<TextField
							data-testid={potId}
							isRequired
							label="POT #"
							onChange={changePot}
							value={draft.pot}
							{...common(potId)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={fid("select", "part")}
							isRequired
							label="Part"
							onChange={(k) => set("part", k === null ? null : String(k))}
							options={TicketTicketPartValues.map((v) => ({
								id: v,
								label: TicketTicketPartLabels[v],
							}))}
							value={draft.part}
							{...common(fid("select", "part"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<ComboBox
							data-testid={fid("input", "offence-section")}
							label="Offence Section"
							onSelectionChange={(k) =>
								changeSection("root", k === null ? null : String(k))
							}
							options={sectionOptions}
							placeholder="Select"
							selectedKey={draft.sectionId}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<ComboBox
							data-testid={fid("input", "offence-wording")}
							label="Offence Wording"
							onSelectionChange={(k) =>
								set("wordingId", k === null ? null : String(k))
							}
							options={wordingOptionsFor(draft.sectionId, draft.wordingId)}
							placeholder={
								draft.sectionId ? "Select" : "Choose an offence section first"
							}
							selectedKey={draft.wordingId}
						/>
					</FieldSpan>
					{rootGroup === "speeding" ? (
						<>
							<FieldSpan span={2}>
								<TextField
									data-testid={fid("input", "speed-going")}
									label="Speed Going"
									onChange={(v) => set("speedGoing", v)}
									value={draft.speedGoing}
								/>
							</FieldSpan>
							<FieldSpan span={2}>
								<TextField
									data-testid={fid("input", "speed-in-a")}
									label="Speed In A"
									onChange={(v) => set("speedInA", v)}
									value={draft.speedInA}
								/>
							</FieldSpan>
						</>
					) : null}
					{rootGroup === "weight" ? (
						<FieldSpan span={2}>
							<NumberField
								data-testid={fid("input", "weight-over")}
								label="Weight Over"
								onChange={(v) => set("weightOver", v)}
								value={draft.weightOver}
							/>
						</FieldSpan>
					) : null}
					{section ? (
						<FieldSpan span={2}>
							<div data-testid={fid("input", "demerit-points")}>
								<ReadOnlyField label="Demerit Points">
									{section.Points ?? ""}
								</ReadOnlyField>
							</div>
						</FieldSpan>
					) : null}
					<FieldSpan span={2}>
						<NumberField
							data-testid={fid("input", "set-fine")}
							formatOptions={CAD}
							label="Set Fine"
							onChange={(v) => set("setFine", v)}
							value={draft.setFine}
							{...common(fid("input", "set-fine"))}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid={fid("input", "notes")}
							label="Notes"
							multiline
							onChange={(v) => set("notes", v)}
							value={draft.notes}
						/>
					</FieldSpan>
				</FormSection>

				{showDisposition ? (
					<FormSection title="Disposition">
						<FieldSpan span={3}>
							<Select
								data-testid={fid("select", "disposition")}
								label="Disposition"
								onChange={(k) =>
									changeDisposition(k === null ? null : String(k))
								}
								options={dispositionOptions}
								value={draft.disposition}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<TextField
								data-testid={fid("input", "disposition-notes")}
								label="Disposition Notes"
								onChange={(v) => set("dispositionNotes", v)}
								value={draft.dispositionNotes}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid={fid("select", "probation")}
								label="Probation"
								onChange={(k) =>
									set("probationId", k === null ? null : String(k))
								}
								options={probationOptions}
								value={draft.probationId}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<NumberField
								data-testid={fid("input", "fine-to-pay")}
								formatOptions={CAD}
								label="Fine to Pay"
								onChange={changeFine}
								value={draft.finePay}
								{...common(fid("input", "fine-to-pay"))}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<NumberField
								data-testid={fid("input", "victim-fine-surcharge")}
								formatOptions={CAD}
								label="Victim Fine Surcharge"
								onChange={(v) => set("vfs", v)}
								value={draft.vfs}
								{...common(fid("input", "victim-fine-surcharge"))}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<NumberField
								data-testid={fid("input", "we-pay")}
								formatOptions={CAD}
								label="We Pay"
								onChange={(v) => set("wePay", v)}
								value={draft.wePay}
								{...common(fid("input", "we-pay"))}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid={fid("input", "date-fine-paid")}
								label="Date Fine Paid"
								onChange={(v) => set("dateFinePaid", v)}
								value={draft.dateFinePaid}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<TextField
								data-testid={fid("input", "terms")}
								label="Terms"
								onChange={(v) => set("terms", v)}
								value={draft.terms}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<ComboBox
								data-testid={fid("input", "guilty-offence-section")}
								label="Guilty Offence Section"
								onSelectionChange={(k) =>
									changeSection("guilty", k === null ? null : String(k))
								}
								options={guiltySectionOptions}
								placeholder="Select"
								selectedKey={draft.guiltySectionId}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<ComboBox
								data-testid={fid("input", "guilty-offence-wording")}
								label="Guilty Offence Wording"
								onSelectionChange={(k) =>
									set("guiltyWordingId", k === null ? null : String(k))
								}
								options={wordingOptionsFor(
									draft.guiltySectionId,
									draft.guiltyWordingId,
								)}
								placeholder="Select"
								selectedKey={draft.guiltyWordingId}
							/>
						</FieldSpan>
						{guiltyGroup === "speeding" ? (
							<>
								<FieldSpan span={2}>
									<TextField
										data-testid={fid("input", "guilty-speed-going")}
										label="Guilty Speed Going"
										onChange={(v) => set("guiltyGoing", v)}
										value={draft.guiltyGoing}
									/>
								</FieldSpan>
								<FieldSpan span={2}>
									<TextField
										data-testid={fid("input", "guilty-speed-in-a")}
										label="Guilty Speed In A"
										onChange={(v) => set("guiltyInA", v)}
										value={draft.guiltyInA}
									/>
								</FieldSpan>
							</>
						) : null}
						<FieldSpan span={2}>
							<NumberField
								data-testid={fid("input", "guilty-weight-over")}
								description={
									guiltyGroup === "weight"
										? undefined
										: "Only for weight offences"
								}
								isDisabled={guiltyGroup !== "weight"}
								label="Guilty Weight Over"
								onChange={(v) => set("guiltyWeight", v)}
								value={draft.guiltyWeight}
							/>
						</FieldSpan>
					</FormSection>
				) : (
					<div className="border-line mt-6 border-t pt-5">
						<Button
							data-testid="cases-ticket-btn-show-disposition"
							onPress={() => setShowDisposition(true)}
							variant="ghost"
						>
							Add disposition details
						</Button>
					</div>
				)}

				<FormSection title="Case and handling">
					<FieldSpan span={2}>
						<Select
							data-testid={fid("select", "file-number")}
							isRequired
							label="File #"
							onChange={(k) => k !== null && changeCase(String(k))}
							options={fileOptions}
							value={draft.caseId}
							{...common(fid("select", "file-number"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={fid("select", "office")}
							isRequired
							label="Office"
							onChange={(k) => set("officeId", k === null ? null : String(k))}
							options={officeOptions}
							value={draft.officeId}
							{...common(fid("select", "office"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={fid("select", "handling-office")}
							label="Handling Office"
							onChange={(k) =>
								set("handlingOfficeId", k === null ? null : String(k))
							}
							options={handlingOptions}
							value={draft.handlingOfficeId}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid={fid("input", "amount-in-trust")}>
							<ReadOnlyField label="Amount in Trust">
								{formatMoney(trustAvailable)}
							</ReadOnlyField>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div className="pt-6">
							<Checkbox
								data-testid={fid("input", "queued")}
								isSelected={draft.queued}
								onChange={(v) => set("queued", v)}
							>
								Queued
							</Checkbox>
						</div>
					</FieldSpan>
					{ticket ? (
						<>
							<FieldSpan span={2}>
								<div data-testid={fid("input", "disclosure-requested")}>
									<ReadOnlyField label="Disclosure Requested">
										{formatDate(ticket.DateDisclosureRequested) || "Not yet"}
									</ReadOnlyField>
								</div>
							</FieldSpan>
							<FieldSpan span={2}>
								<div data-testid={fid("input", "disclosure-received")}>
									<ReadOnlyField label="Disclosure Received">
										{formatDate(ticket.DateDisclosureReceived) || "Not yet"}
									</ReadOnlyField>
								</div>
							</FieldSpan>
							<FieldSpan span={2}>
								<div data-testid={fid("input", "disclosure-reviewed")}>
									<ReadOnlyField label="Disclosure Reviewed">
										{formatDate(ticket.DateDisclosureReviewed) || "Not yet"}
									</ReadOnlyField>
								</div>
							</FieldSpan>
						</>
					) : null}
				</FormSection>
			</FormDialog>

			<ReasonDialog
				confirmLabel="Delete Ticket"
				isOpen={deleting}
				message={msg("MSG_CASE_C10")}
				onConfirm={(reason) => {
					if (!ticket) return;
					if (blockers.length > 0) return false;
					updateTicket(ticket.id, { ynDeleted: true });
					logAudit({
						entity: "Ticket",
						recordId: ticket.id,
						action: "Soft-deleted",
						reason,
						userId,
					});
					toast.success("Ticket deleted");
					onClose();
				}}
				onOpenChange={setDeleting}
				requiredMessage={msg("MSG_GLOBAL_E01")}
				slug="cases-ticket-delete"
				title={`Delete Ticket${ticket ? `: ${ticket.POT}` : ""}`}
				tone="danger"
			/>
			{/* MSG_CASE_C05: before saving a disposition on a ticket whose disclosure was requested but not received */}
			<ConfirmDialog
				confirmLabel="Remove from request"
				data-testid="dlg-cases-ticket-disclosure"
				isOpen={askDisclosure}
				message={msg("MSG_CASE_C05")}
				onConfirm={() => answerDisclosure(true)}
				onOpenChange={(open) => {
					if (!open) answerDisclosure(false);
				}}
				title="Disclosure Request"
			/>
		</>
	);
}

/** Ticket dialog (SCR-CASE-02): add, edit, record the disposition of, and delete a ticket of the Case. Opened by
 *  `?dialog=cases-ticket&ticket=<id|new>[&office=<id>]`; a missing or foreign `ticket` opens the first ticket, or a
 *  new one when the Case has none. The yes/no questions after saving a new ticket run one after another. */
export function CasesTicketDialog({ caseRow }: { caseRow: Case }) {
	const params = useSearchParams();
	const dialog = useDialogParam(SLUG, { clear: ["ticket", "office"] });
	const tickets = useCaseTickets(caseRow.id);
	const queue = usePromptQueue();
	const wanted = params?.get("ticket");
	const ticket =
		wanted === "new"
			? null
			: (tickets.find((t) => t.id === wanted) ?? tickets[0] ?? null);
	const key = ticket ? ticket.id : "new";
	return (
		<>
			{dialog.isOpen ? (
				<TicketForm
					ask={queue.ask}
					caseRow={caseRow}
					key={key}
					officeParam={params?.get("office") || null}
					onClose={dialog.close}
					ticket={ticket}
				/>
			) : null}
			{queue.node}
		</>
	);
}
