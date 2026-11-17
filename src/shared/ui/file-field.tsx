"use client";

import { FileText, Upload } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { DropZone, FileTrigger, isFileDropItem } from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";

export interface FileFieldProps {
	label: string;
	isRequired?: boolean;
	error?: ReactNode;
	description?: ReactNode;
	/** MIME types, e.g. ["image/png", "image/jpeg"] or ["application/pdf"]. */
	acceptedFileTypes?: string[];
	/** Controlled file; leave out for an uncontrolled field. */
	value?: File | null;
	onChange?: (file: File | null) => void;
	isDisabled?: boolean;
	/** Why the field is disabled (shown on its buttons). */
	disabledReason?: string;
	className?: string;
	/** On the drop zone. Buttons get `<id>-choose` and `<id>-remove`. */
	"data-testid": string;
}

function sizeLabel(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** One file by drag and drop or the "Choose file" button; images show a preview. */
export function FileField({
	label,
	isRequired,
	error,
	description,
	acceptedFileTypes,
	value,
	onChange,
	isDisabled,
	disabledReason,
	className,
	"data-testid": testId,
}: FileFieldProps) {
	const labelId = useId();
	const helpId = useId();
	const [inner, setInner] = useState<File | null>(null);
	const file = value === undefined ? inner : value;
	const [preview, setPreview] = useState<string | null>(null);

	useEffect(() => {
		if (!file?.type.startsWith("image/")) {
			setPreview(null);
			return;
		}
		const url = URL.createObjectURL(file);
		setPreview(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	const pick = (next: File | null) => {
		if (value === undefined) setInner(next);
		onChange?.(next);
	};
	const accepts = (type: string) =>
		!acceptedFileTypes || acceptedFileTypes.includes(type);

	return (
		<div
			className={cn("flex min-w-0 flex-col gap-1.5", className)}
			data-required={isRequired ? "true" : undefined}
		>
			<div className="flex items-baseline gap-1">
				<span className="text-caption text-fg-2 font-medium" id={labelId}>
					{label}
				</span>
				{isRequired ? (
					<span aria-hidden="true" className="text-caption text-fg-muted">
						*
					</span>
				) : null}
			</div>
			<DropZone
				aria-describedby={error || description ? helpId : undefined}
				aria-labelledby={labelId}
				className={cn(
					"rounded-control border-line-strong bg-paper flex min-h-20 items-center gap-4 border border-dashed px-4 py-3 transition-colors outline-none",
					"data-[drop-target]:border-accent data-[drop-target]:bg-hover",
					"data-[focus-visible]:outline-accent data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2",
					error ? "border-danger" : null,
					isDisabled ? "bg-rail cursor-not-allowed" : null,
				)}
				data-testid={testId}
				getDropOperation={(types) =>
					isDisabled ||
					(acceptedFileTypes && !acceptedFileTypes.some((t) => types.has(t)))
						? "cancel"
						: "copy"
				}
				isDisabled={isDisabled}
				onDrop={async (e) => {
					const item = e.items.find(isFileDropItem);
					if (item && accepts(item.type)) pick(await item.getFile());
				}}
			>
				{file ? (
					<>
						{preview ? (
							// biome-ignore lint/performance/noImgElement: blob preview of a local file
							<img
								alt=""
								className="rounded-badge border-line size-14 shrink-0 border object-cover"
								src={preview}
							/>
						) : (
							<FileText
								aria-hidden="true"
								className="text-fg-muted size-6 shrink-0"
								strokeWidth={1.75}
							/>
						)}
						<div className="min-w-0 flex-1">
							<div className="text-body text-fg truncate" title={file.name}>
								{file.name}
							</div>
							<div className="text-caption text-fg-muted">
								{sizeLabel(file.size)}
							</div>
						</div>
						<Button
							data-testid={`${testId}-remove`}
							disabledReason={disabledReason}
							isDisabled={isDisabled}
							onPress={() => pick(null)}
							size="sm"
							variant="ghost"
						>
							Remove
						</Button>
					</>
				) : (
					<>
						<Upload
							aria-hidden="true"
							className="text-fg-muted size-5 shrink-0"
							strokeWidth={1.75}
						/>
						<span className="text-body text-fg-muted flex-1">
							Drop a file here or
						</span>
						<FileTrigger
							acceptedFileTypes={acceptedFileTypes}
							onSelect={(list) => {
								const f = list?.[0];
								if (f) pick(f);
							}}
						>
							<Button
								data-testid={`${testId}-choose`}
								disabledReason={disabledReason}
								isDisabled={isDisabled}
								size="sm"
								variant="secondary"
							>
								Choose file
							</Button>
						</FileTrigger>
					</>
				)}
			</DropZone>
			{error || description ? (
				<div
					className={cn(
						"text-caption",
						error ? "text-danger font-medium" : "text-fg-muted",
					)}
					id={helpId}
				>
					{error || description}
				</div>
			) : null}
		</div>
	);
}
