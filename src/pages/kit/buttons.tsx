"use client";

import { Ellipsis, Plus } from "lucide-react";
import { useState } from "react";
import { Button, ConfirmDialog, IconButton, Link, toast } from "@/shared/ui";
import { KitSection } from "./section";

const VARIANTS = ["primary", "secondary", "ghost", "danger"] as const;
const REASON = "This case is closed. Reopen it first.";

/** Button variants × states; danger-solid lives only in the ConfirmDialog behind "Delete sample". */
export function KitButtons() {
	const [confirmOpen, setConfirmOpen] = useState(false);
	return (
		<KitSection
			id="kit-buttons"
			note="One primary per page or dialog, in ink. Secondary is outlined, ghost is quiet, danger is an outlined destructive action placed at the left of a footer. A disabled button always says why (hover for the tooltip; read by screen readers)."
			title="Buttons"
		>
			<div className="grid grid-cols-[7rem_repeat(5,minmax(0,1fr))] items-center gap-x-4 gap-y-4">
				<span />
				{["Default", "Hover", "Focus", "Disabled with reason", "Pending"].map(
					(h) => (
						<span className="text-caption text-fg-muted" key={h}>
							{h}
						</span>
					),
				)}
				{VARIANTS.map((v) => (
					<div className="contents" key={v}>
						<span className="text-body text-fg-2">{v}</span>
						<div>
							<Button data-testid={`kit-btn-${v}`} variant={v}>
								Save
							</Button>
						</div>
						<div>
							<Button
								data-testid={`kit-btn-${v}-hover`}
								forceState="hover"
								variant={v}
							>
								Save
							</Button>
						</div>
						<div>
							<Button
								data-testid={`kit-btn-${v}-focus`}
								forceState="focus"
								variant={v}
							>
								Save
							</Button>
						</div>
						<div>
							<Button
								data-testid={`kit-btn-${v}-disabled`}
								disabledReason={REASON}
								isDisabled
								variant={v}
							>
								Save
							</Button>
						</div>
						<div>
							<Button
								data-testid={`kit-btn-${v}-pending`}
								isPending
								variant={v}
							>
								Saving
							</Button>
						</div>
					</div>
				))}
			</div>
			<div className="mt-8 flex flex-wrap items-center gap-3">
				<Button data-testid="kit-btn-icon-text" variant="secondary">
					<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
					New ticket
				</Button>
				<Button data-testid="kit-btn-small" size="sm" variant="secondary">
					Small 32px
				</Button>
				<IconButton
					data-testid="kit-btn-icon"
					icon={<Ellipsis />}
					label="More actions"
				/>
				<IconButton
					data-testid="kit-btn-icon-disabled"
					disabledReason={REASON}
					icon={<Ellipsis />}
					isDisabled
					label="More actions"
				/>
				<span className="bg-line mx-3 h-6 w-px" />
				<Button
					data-testid="kit-btn-delete-sample"
					onPress={() => setConfirmOpen(true)}
					variant="danger"
				>
					Delete sample
				</Button>
				<span className="text-body ml-6 flex items-center gap-6">
					<Link data-testid="kit-link-accent" href="#kit-buttons">
						Text link
					</Link>
					<Link
						data-testid="kit-link-hover"
						forceState="hover"
						href="#kit-buttons"
					>
						Hovered link
					</Link>
					<Link data-testid="kit-link-plain" href="#kit-buttons" tone="plain">
						Plain link
					</Link>
					<Link data-testid="kit-link-mono" href="#kit-buttons">
						<span className="font-mono tabular-nums">24117</span>
					</Link>
				</span>
			</div>
			<ConfirmDialog
				confirmLabel="Delete"
				data-testid="dlg-kit-delete"
				isOpen={confirmOpen}
				message="The sample record and its history will be removed. This cannot be undone."
				onConfirm={() => toast.success("Sample deleted")}
				onOpenChange={setConfirmOpen}
				title="Delete this sample?"
				tone="danger"
			/>
		</KitSection>
	);
}
