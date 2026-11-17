"use client";

import { Archive, ChevronDown, Eye, Info, Printer } from "lucide-react";
import { msg } from "@/shared/lib/messages";
import {
	Avatar,
	Badge,
	Banner,
	Breadcrumbs,
	Button,
	EmptyState,
	ErrorSummary,
	IconButton,
	Menu,
	MenuGroup,
	MenuItem,
	MenuTrigger,
	Popover,
	SearchBox,
	type SearchResultEntry,
	SearchResultList,
	Separator,
	Skeleton,
	Spinner,
	ToastPreview,
	Tooltip,
	toast,
} from "@/shared/ui";
import { KIT_RECORDS } from "./sample";
import { KitSection, Specimen } from "./section";

/** Menus, badges, banners, toasts, tooltips, empty and error states, loading. */
export function KitFeedback() {
	return (
		<KitSection
			id="kit-feedback"
			note="Shadows only on things that float (menus, popovers, dialogs, toasts). A disabled menu item shows its reason under the label."
			title="Menus, status and feedback"
		>
			<div className="grid grid-cols-3 gap-x-10 gap-y-10">
				<Specimen label="Menu (open), one item disabled with its reason">
					<Menu
						aria-label="Case actions"
						data-testid="kit-menu"
						disabledKeys={["close"]}
						standalone
					>
						<MenuGroup title="View">
							<MenuItem
								data-testid="kit-menu-history"
								icon={<Eye />}
								id="history"
							>
								History
							</MenuItem>
							<MenuItem
								data-testid="kit-menu-print"
								icon={<Printer />}
								id="print"
							>
								Print Work Sheet
							</MenuItem>
						</MenuGroup>
						<MenuGroup>
							<MenuItem
								data-testid="kit-menu-close"
								disabledReason="Close File needs every ticket to have a disposition."
								icon={<Archive />}
								id="close"
								isDisabled
							>
								Close File
							</MenuItem>
							<MenuItem danger data-testid="kit-menu-delete" id="delete">
								Delete
							</MenuItem>
						</MenuGroup>
					</Menu>
				</Specimen>
				<Specimen label="Menu button, tooltip, popover">
					<div className="flex items-center gap-3">
						<MenuTrigger>
							<Button data-testid="kit-btn-menu" variant="secondary">
								Reports
								<ChevronDown
									aria-hidden="true"
									className="text-fg-muted -mr-1 size-4"
									strokeWidth={1.75}
								/>
							</Button>
							<Menu
								aria-label="Reports"
								data-testid="kit-btn-menu-list"
								placement="bottom start"
							>
								<MenuItem data-testid="kit-menu-report-aging" id="aging">
									Aging Report
								</MenuItem>
								<MenuItem data-testid="kit-menu-report-trust" id="trust">
									Trust Listing
								</MenuItem>
							</Menu>
						</MenuTrigger>
						<Tooltip content="Print the work sheet">
							<IconButton
								data-testid="kit-btn-print"
								hideTooltip
								icon={<Printer />}
								label="Print"
							/>
						</Tooltip>
						<Popover
							aria-label="About capped billing"
							data-testid="kit-popover"
							trigger={
								<IconButton
									data-testid="kit-btn-popover"
									hideTooltip
									icon={<Info />}
									label="About capped billing"
								/>
							}
						>
							<p className="font-medium">Capped billing</p>
							<p className="text-fg-2 mt-1">
								Fees stop at the cap set for the ticket type unless capped
								billing is disabled.
							</p>
						</Popover>
					</div>
					<div className="mt-6 flex flex-wrap items-center gap-2">
						<Badge tone="open">Open</Badge>
						<Badge tone="closed">Closed</Badge>
						<Badge tone="neutral">Draft</Badge>
						<Badge tone="warning">Pending</Badge>
						<Badge tone="danger">Overdue</Badge>
					</div>
					<div className="mt-6 flex items-center gap-4">
						<Avatar name="Paolo Ricci" />
						<Avatar name="Karen Whitfield" size="sm" />
						<Spinner label="Loading cases" />
						<div className="flex w-40 flex-col gap-2">
							<Skeleton className="w-full" />
							<Skeleton className="w-2/3" />
						</div>
					</div>
				</Specimen>
				<Specimen label="Breadcrumbs and separator">
					<Breadcrumbs
						items={[
							{ label: "Cases", href: "#kit-feedback" },
							{ label: "24117" },
						]}
					/>
					<Separator className="my-5" />
					<div className="flex flex-col gap-2">
						<Button
							data-testid="kit-btn-toast-success"
							onPress={() =>
								toast.success(
									"Case 24238 created",
									"Add the first ticket to continue.",
								)
							}
							size="sm"
							variant="secondary"
						>
							Show success toast
						</Button>
						<div className="flex gap-2">
							<Button
								data-testid="kit-btn-toast-info"
								onPress={() => toast.info("Statement queued")}
								size="sm"
								variant="ghost"
							>
								Info
							</Button>
							<Button
								data-testid="kit-btn-toast-warning"
								onPress={() => toast.warning("Some lines were skipped")}
								size="sm"
								variant="ghost"
							>
								Warning
							</Button>
							<Button
								data-testid="kit-btn-toast-error"
								onPress={() => toast.error("Could not save. Try again.")}
								size="sm"
								variant="ghost"
							>
								Error
							</Button>
						</div>
					</div>
				</Specimen>

				<Specimen
					className="col-span-2"
					label="Banner: warning with action, danger, info"
				>
					<div className="flex flex-col gap-3">
						<Banner
							action={
								<Button
									data-testid="kit-banner-btn-view"
									size="sm"
									variant="secondary"
								>
									View trust ledger
								</Button>
							}
							data-testid="banner-kit-warning"
							tone="warning"
						>
							{msg("MSG_GLOBAL_W01")}
						</Banner>
						<Banner
							data-testid="banner-kit-danger"
							title={msg("MSG_CASE_E04")}
							tone="danger"
						/>
						<Banner data-testid="banner-kit-info" tone="info">
							Search matches a full File # or Closed File #.
						</Banner>
					</div>
				</Specimen>
				<Specimen label="Toast">
					<div className="flex flex-col gap-2">
						<ToastPreview
							description="Add the first ticket to continue."
							title="Case 24238 created"
						/>
						<ToastPreview title="Could not save. Try again." tone="error" />
					</div>
				</Specimen>

				<Specimen
					className="col-span-2"
					label="ErrorSummary (top of a form, links move to the field)"
				>
					<ErrorSummary
						autoFocus={false}
						errors={[
							{ field: "kit-input-default", label: "Last Name" },
							{ field: "kit-select-default", label: "Office" },
						]}
						scope="kit-sample"
					/>
				</Specimen>
				<Specimen label="EmptyState">
					<EmptyState
						action={
							<Button
								data-testid="kit-empty-btn-clear"
								size="sm"
								variant="secondary"
							>
								Clear search
							</Button>
						}
						className="py-6"
						data-testid="kit-empty"
						description="Search matches a full File # or Closed File #."
						title="No case with File # 99999"
					/>
				</Specimen>
				<Specimen
					className="col-span-2"
					label='SearchBox with demo groups (the header search uses the same part). Type "ra" or "242", then arrow keys and Enter'
				>
					<SearchBox
						className="max-w-md"
						data-testid="kit-search-box"
						groups={[
							{
								id: "clients",
								label: "Clients",
								render: (q, onNavigate) => (
									<SearchResultList
										data-testid="kit-search-client"
										items={clientResults(q)}
										onNavigate={onNavigate}
									/>
								),
							},
							{
								id: "cases",
								label: "Cases",
								render: (q, onNavigate) => (
									<SearchResultList
										data-testid="kit-search-case"
										items={caseResults(q)}
										onNavigate={onNavigate}
									/>
								),
							},
						]}
						hint="Search by client name, File # or POT."
						label="Search the kit sample"
						placeholder="Search the kit sample"
					/>
				</Specimen>
			</div>
		</KitSection>
	);
}

function clientResults(q: string): SearchResultEntry[] {
	const s = q.toLowerCase();
	const names = [...new Set(KIT_RECORDS.map((r) => r.client))];
	return names
		.filter((n) =>
			n
				.toLowerCase()
				.split(/\s+/)
				.some((part) => part.startsWith(s)),
		)
		.slice(0, 5)
		.map((n) => ({
			id: n.toLowerCase().replace(/[^a-z]+/g, "-"),
			href: "/_kit#kit-overview",
			title: n,
		}));
}

function caseResults(q: string): SearchResultEntry[] {
	return KIT_RECORDS.filter((r) => r.fileNumber.startsWith(q))
		.slice(0, 5)
		.map((r) => ({
			id: r.fileNumber,
			href: "/_kit#kit-overview",
			title: `${r.fileNumber} ${r.client}`,
			meta: r.status,
		}));
}
