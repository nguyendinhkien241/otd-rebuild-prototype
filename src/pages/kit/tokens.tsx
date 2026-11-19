import { KitSection } from "./section";

const SWATCHES: { name: string; className: string; use: string }[] = [
	{ name: "paper", className: "bg-paper", use: "Page, cards" },
	{
		name: "rail",
		className: "bg-rail",
		use: "Sidebar, section menu, read-only",
	},
	{ name: "hover", className: "bg-hover", use: "Row hover" },
	{ name: "subtle", className: "bg-subtle", use: "Neutral counts, stubs" },
	{ name: "line", className: "bg-line", use: "Hairlines" },
	{ name: "line-strong", className: "bg-line-strong", use: "Input borders" },
	{ name: "fg", className: "bg-fg", use: "Text" },
	{ name: "fg-2", className: "bg-fg-2", use: "Secondary text" },
	{ name: "fg-muted", className: "bg-fg-muted", use: "Labels, meta" },
	{
		name: "brand",
		className: "bg-brand",
		use: "Logo green: nav rule, chart columns, bar segment. Never text",
	},
	{
		name: "primary",
		className: "bg-primary",
		use: "Primary button, checked controls, selected tab",
	},
	{
		name: "primary-fg",
		className: "bg-primary-fg",
		use: "Green text: current nav, brand figures",
	},
	{
		name: "primary-bg",
		className: "bg-primary-bg",
		use: "Current nav fill, brand icon tile and chip",
	},
	{
		name: "primary-line",
		className: "bg-primary-line",
		use: "Border of a brand tinted tile",
	},
	{ name: "ink", className: "bg-ink", use: "Tooltip, toast" },
	{ name: "accent", className: "bg-accent", use: "Text links, focus ring" },
	{ name: "open", className: "bg-open", use: "Status Open, OK checks" },
	{ name: "closed", className: "bg-closed", use: "Status Closed" },
	{ name: "danger", className: "bg-danger", use: "Owing, overdue, errors" },
	{ name: "warning", className: "bg-warning", use: "Warning text" },
	{
		name: "warning-mark",
		className: "bg-warning-mark",
		use: "Amber rule and bar segment. Never text",
	},
	{
		name: "danger-tint",
		className: "bg-danger-tint",
		use: "Danger count chip",
	},
	{
		name: "warning-tint",
		className: "bg-warning-tint",
		use: "Warning count chip, attention note",
	},
	{ name: "open-tint", className: "bg-open-tint", use: "Open count chip" },
];

const TYPE: { token: string; className: string; sample: string }[] = [
	{
		token: "display 36",
		className: "text-display font-semibold",
		sample: "Cases",
	},
	{
		token: "metric 30",
		className: "text-metric font-medium tabular-nums",
		sample: "$1,356.00",
	},
	{
		token: "title 24",
		className: "text-title font-semibold",
		sample: "24117 Priya Raman",
	},
	{
		token: "heading 18",
		className: "text-heading font-semibold",
		sample: "New record",
	},
	{
		token: "lead 15",
		className: "text-lead font-semibold",
		sample: "Court and offence",
	},
	{
		token: "body 14",
		className: "text-body",
		sample: "Client works shifts; email only. Referred by an existing client.",
	},
	{
		token: "caption 13",
		className: "text-caption text-fg-muted",
		sample: "Column headers, field labels, help text",
	},
	{
		token: "mono 14",
		className: "font-mono text-body tabular-nums",
		sample: "24117 · P26-481733",
	},
];

/** Colour, type, radius and elevation tokens (src/styles/globals.css). */
export function KitTokens() {
	return (
		<KitSection
			id="kit-tokens"
			note="One zinc family for text, lines and quiet surfaces; the logo green, deepened to pass AA, for the one primary action, the current nav item, the selected tab and headline figures; cobalt only for text links and focus. Status colours carry meaning only. The logo red and yellow stay in the logo."
			title="Tokens"
		>
			<div className="grid grid-cols-5 gap-x-6 gap-y-6">
				{SWATCHES.map((s) => (
					<div key={s.name}>
						<div
							className={`rounded-control border-line h-12 border ${s.className}`}
						/>
						<div className="text-body text-fg mt-2 font-medium">{s.name}</div>
						<div className="text-caption text-fg-muted">{s.use}</div>
					</div>
				))}
			</div>
			<div className="mt-10 grid grid-cols-[9rem_minmax(0,1fr)] items-baseline gap-x-8 gap-y-4">
				{TYPE.map((t) => (
					<div className="contents" key={t.token}>
						<span className="text-caption text-fg-muted">{t.token}</span>
						<span className={t.className}>{t.sample}</span>
					</div>
				))}
			</div>
			<div className="mt-10 grid grid-cols-4 gap-6">
				<div>
					<div className="rounded-control border-line-strong bg-paper h-16 border" />
					<div className="text-body mt-2">radius control 6px</div>
					<div className="text-caption text-fg-muted">
						Buttons, inputs, menus, dialogs, banners
					</div>
				</div>
				<div>
					<div className="rounded-badge border-line-strong bg-paper h-16 border" />
					<div className="text-body mt-2">radius badge 4px</div>
					<div className="text-caption text-fg-muted">Badges, list options</div>
				</div>
				<div>
					<div className="rounded-surface border-line bg-paper shadow-popover h-16 border" />
					<div className="text-body mt-2">shadow popover</div>
					<div className="text-caption text-fg-muted">
						Menus, popovers, tooltips
					</div>
				</div>
				<div>
					<div className="rounded-surface border-line bg-paper shadow-dialog h-16 border" />
					<div className="text-body mt-2">shadow dialog</div>
					<div className="text-caption text-fg-muted">
						Dialogs, toasts. Never on in-page surfaces
					</div>
				</div>
			</div>
			<div className="text-body mt-10 grid grid-cols-3 gap-6">
				<div>
					<div className="h-row border-line border-y" />
					<div className="mt-2">row 40px</div>
				</div>
				<div>
					<div className="h-control rounded-control border-line-strong border" />
					<div className="mt-2">control 36px</div>
				</div>
				<div>
					<div className="h-menu-item rounded-control bg-primary-bg" />
					<div className="mt-2">menu item 32px</div>
				</div>
			</div>
		</KitSection>
	);
}
