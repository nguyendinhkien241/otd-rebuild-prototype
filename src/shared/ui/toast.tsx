"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import {
	Button as RACButton,
	UNSTABLE_Toast as RACToast,
	Text,
	UNSTABLE_ToastContent as ToastContent,
	UNSTABLE_ToastQueue as ToastQueue,
	UNSTABLE_ToastRegion as ToastRegion,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

type ToastTone = "success" | "info" | "warning" | "error";

interface ToastData {
	tone: ToastTone;
	title: string;
	description?: string;
}

const queue = new ToastQueue<ToastData>({ maxVisibleToasts: 3 });

function add(tone: ToastTone, title: string, description?: string) {
	queue.add(
		{ tone, title, description },
		{ timeout: tone === "error" ? 8000 : 5000 },
	);
}

/** Transient message, bottom right, raised above a sticky FormFooter. Text through msg("MSG_…") where the spec has one.
 *  `toast.success("Case 24238 created")`. */
export const toast = {
	success: (title: string, description?: string) =>
		add("success", title, description),
	info: (title: string, description?: string) =>
		add("info", title, description),
	warning: (title: string, description?: string) =>
		add("warning", title, description),
	error: (title: string, description?: string) =>
		add("error", title, description),
};

const ICONS: Record<ToastTone, ReactNode> = {
	success: (
		<CircleCheck
			aria-hidden="true"
			className="mt-0.5 size-4 shrink-0"
			strokeWidth={1.75}
		/>
	),
	info: (
		<Info
			aria-hidden="true"
			className="mt-0.5 size-4 shrink-0"
			strokeWidth={1.75}
		/>
	),
	warning: (
		<TriangleAlert
			aria-hidden="true"
			className="mt-0.5 size-4 shrink-0"
			strokeWidth={1.75}
		/>
	),
	error: (
		<CircleAlert
			aria-hidden="true"
			className="mt-0.5 size-4 shrink-0"
			strokeWidth={1.75}
		/>
	),
};

export const toastClass =
	"flex w-96 items-start gap-3 rounded-surface bg-ink py-3 pr-2 pl-4 text-on-ink shadow-dialog outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-accent data-[focus-visible]:outline-offset-2";

/** The toast region; rendered once in the app providers. */
export function ToastRegionHost() {
	return (
		<ToastRegion
			className="fixed right-6 bottom-24 z-50 flex flex-col gap-2 outline-none"
			queue={queue}
		>
			{({ toast: t }) => (
				<RACToast className={toastClass} data-tone={t.content.tone} toast={t}>
					<ToastContent className="flex min-w-0 flex-1 items-start gap-3">
						{ICONS[t.content.tone]}
						<div className="min-w-0 flex-1">
							<Text className="text-body block font-medium" slot="title">
								{t.content.title}
							</Text>
							{t.content.description ? (
								<Text
									className="text-caption text-on-ink-muted mt-0.5 block"
									slot="description"
								>
									{t.content.description}
								</Text>
							) : null}
						</div>
					</ToastContent>
					<RACButton
						aria-label="Dismiss"
						className="rounded-badge text-on-ink-muted data-[focus-visible]:outline-accent data-[hovered]:bg-ink-hover data-[hovered]:text-on-ink flex size-7 shrink-0 items-center justify-center outline-none data-[focus-visible]:outline-2"
						data-testid="toast-btn-dismiss"
						slot="close"
					>
						<X aria-hidden="true" className="size-4" strokeWidth={1.75} />
					</RACButton>
				</RACToast>
			)}
		</ToastRegion>
	);
}

/** Static toast for /_kit. */
export function ToastPreview({
	tone = "success",
	title,
	description,
}: Partial<ToastData> & { title: string }) {
	return (
		<div className={cn(toastClass, "max-w-full pr-4")}>
			{ICONS[tone]}
			<div className="min-w-0 flex-1">
				<div className="text-body font-medium">{title}</div>
				{description ? (
					<div className="text-caption text-on-ink-muted mt-0.5">
						{description}
					</div>
				) : null}
			</div>
		</div>
	);
}
