"use client";

import type { ReactNode } from "react";
import { ErrorSummary, type FieldErrorRef } from "./error-summary";
import { FormFooter } from "./form-footer";
import { RequiredNote } from "./form-section";
import { PageBody } from "./page-body";
import { PageHeader, type PageHeaderProps } from "./page-header";

export interface FormPageProps {
	/** `page-<slug>` on the page root; buttons `<slug>-btn-save|cancel|delete`; errors `banner-<slug>-errors`. */
	slug: string;
	title: ReactNode;
	breadcrumbs?: PageHeaderProps["breadcrumbs"];
	status?: ReactNode;
	meta?: ReactNode;
	/** Header buttons other than the primary (Save in the footer is the page's primary). */
	secondary?: ReactNode[];
	more?: PageHeaderProps["more"];
	/** Above the form, under the header: SummaryStrip and Banner of an "edit in place" overview. */
	before?: ReactNode;
	onSubmit: () => void;
	onCancel: () => void;
	errors?: FieldErrorRef[];
	submitLabel?: string;
	isPending?: boolean;
	onDelete?: () => void;
	/** Label of the Delete button (default "Delete"); test id stays `<slug>-btn-delete`. */
	deleteLabel?: string;
	isDeleteDisabled?: boolean;
	deleteDisabledReason?: string;
	extraActions?: ReactNode;
	requiredNote?: boolean;
	/** FormSection children. */
	children: ReactNode;
}

/** Form on its own page (SCR marked "(trang)"): PageHeader, error summary, titled FormSections,
 *  and a button bar that sticks to the bottom of the scroll area. */
export function FormPage({
	slug,
	title,
	breadcrumbs,
	status,
	meta,
	secondary,
	more,
	before,
	onSubmit,
	onCancel,
	errors,
	submitLabel,
	isPending,
	onDelete,
	deleteLabel,
	isDeleteDisabled,
	deleteDisabledReason,
	extraActions,
	requiredNote = true,
	children,
}: FormPageProps) {
	return (
		<PageBody className="pb-0" data-testid={`page-${slug}`}>
			<PageHeader
				breadcrumbs={breadcrumbs}
				meta={meta}
				more={more}
				moreTestId={`${slug}-btn-more`}
				secondary={secondary}
				status={status}
				title={title}
			/>
			{before ? <div className="mb-8 flex flex-col gap-6">{before}</div> : null}
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					onSubmit();
				}}
			>
				<div className="max-w-5xl">
					{errors?.length ? (
						<div className="mb-6">
							<ErrorSummary errors={errors} scope={slug} />
						</div>
					) : null}
					{requiredNote ? <RequiredNote /> : null}
					{children}
				</div>
				<FormFooter
					deleteDisabledReason={deleteDisabledReason}
					deleteLabel={deleteLabel}
					extraActions={extraActions}
					isDeleteDisabled={isDeleteDisabled}
					isPending={isPending}
					onCancel={onCancel}
					onDelete={onDelete}
					scope={slug}
					submitLabel={submitLabel}
				/>
			</form>
		</PageBody>
	);
}
