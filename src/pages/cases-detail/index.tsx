"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { caseLettersHref } from "@/features/cases-core";
import { msg } from "@/shared/lib/messages";
import { useEditParam } from "@/shared/lib/use-edit-param";
import { ConfirmDialog, EmptyState, PageBody, PageHeader } from "@/shared/ui";
import { CasesDetailEdit } from "./edit";
import { CasesDetailOverview } from "./overview";

/** `/cases/[id]` (SCR-CASE-16) and `/cases/[id]?edit=1` (SCR-CASE-01): view first, edit after. */
export default function CasesDetailPage() {
	const router = useRouter();
	const params = useParams<{ id: string }>();
	const id = params?.id;
	const cases = useCases();
	const clients = useClients();
	const { isEditing, stopEdit } = useEditParam();
	const [letterFor, setLetterFor] = useState<string | null>(null);

	const kase = cases.find((c) => c.id === id && !c.ynDeleted);
	if (!kase || clients.find((c) => c.id === kase.fkClientID)?.ynDeleted) {
		return (
			<PageBody data-testid="page-cases-detail">
				<PageHeader
					breadcrumbs={[{ label: "Cases", href: "/cases" }]}
					title="Case"
				/>
				<EmptyState
					data-testid="cases-detail-unavailable"
					title="This case is not available."
				/>
			</PageBody>
		);
	}

	return (
		<>
			{isEditing ? (
				<CasesDetailEdit
					kase={kase}
					onSaved={({ askLetter }) => {
						stopEdit();
						if (askLetter) setLetterFor(kase.id);
					}}
				/>
			) : (
				<CasesDetailOverview kase={kase} />
			)}
			<ConfirmDialog
				confirmLabel="Open letter"
				data-testid="dlg-cases-trial-notice"
				isOpen={letterFor !== null}
				message={msg("MSG_CASE_C04")}
				onConfirm={() => {
					if (letterFor)
						router.push(caseLettersHref(letterFor, "Trial Notice"));
				}}
				onOpenChange={(open) => {
					if (!open) setLetterFor(null);
				}}
				title={`Trial Notice: Case ${kase.FileNumber}`}
			/>
		</>
	);
}
