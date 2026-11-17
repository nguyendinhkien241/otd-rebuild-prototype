"use client";

import { Search } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import {
	Autocomplete,
	Header,
	Input,
	ListBox,
	ListBoxItem,
	ListBoxSection,
	Popover,
	TextField,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { controlClass } from "./field";

export interface SearchResultEntry {
	/** Stable business id (client id, file number, POT). */
	id: string;
	href: string;
	title: string;
	/** Short muted fact on the right (e.g. "File # 24117", "Closed"). */
	meta?: string;
}

/** Results of one global-search group. Renders nothing when `items` is empty, so the group disappears.
 *  Each result `<testid>-<id>`; choosing one navigates to `href` and calls `onNavigate` (clears the search). */
export function SearchResultList({
	items,
	onNavigate,
	...rest
}: {
	items: SearchResultEntry[];
	onNavigate: () => void;
	"data-testid": string;
}) {
	const testId = rest["data-testid"];
	if (items.length === 0) return null;
	return (
		<>
			{items.map((it) => (
				<ListBoxItem
					className="rounded-badge text-body text-fg data-[focused]:bg-hover flex h-9 cursor-default items-center gap-3 px-2.5 outline-none"
					data-row="search-result"
					data-testid={`${testId}-${it.id}`}
					href={it.href}
					id={`${testId}-${it.id}`}
					key={it.id}
					onAction={onNavigate}
					textValue={it.title}
				>
					<span className="min-w-0 flex-1 truncate">{it.title}</span>
					{it.meta ? (
						<span className="text-caption text-fg-muted shrink-0 tabular-nums">
							{it.meta}
						</span>
					) : null}
				</ListBoxItem>
			))}
		</>
	);
}

export interface SearchBoxGroup {
	id: string;
	/** Group heading ("Clients", "Cases", "Tickets"). */
	label: string;
	/** Renders the group's results for the query, usually a <SearchResultList>. */
	render: (query: string, onNavigate: () => void) => ReactNode;
}

export interface SearchBoxProps {
	/** Accessible name of the combobox. */
	label: string;
	placeholder?: string;
	groups: SearchBoxGroup[];
	/** Muted last line of the results (what the search matches). */
	hint?: string;
	/** Characters needed before results open (default 2). */
	minChars?: number;
	className?: string;
	/** On the input; results popover `<id>-results`, groups `<id>-group-<group id>`. */
	"data-testid": string;
}

/** Search-as-you-type combobox with grouped results (global search of the header).
 *  Opens from `minChars` characters; arrow keys move through results; Enter or click opens one and clears the box;
 *  Esc closes and the list stays closed until the text changes; Tab leaves the field. */
export function SearchBox({
	label,
	placeholder,
	groups,
	hint,
	minChars = 2,
	className,
	...rest
}: SearchBoxProps) {
	const testId = rest["data-testid"];
	const [query, setQuery] = useState("");
	// closed by Esc or by focus leaving the field; typing again reopens
	const [dismissed, setDismissed] = useState(true);
	const anchor = useRef<HTMLDivElement>(null);
	const results = useRef<HTMLElement>(null);
	const q = query.trim();
	const isOpen = !dismissed && q.length >= minChars;
	const clear = () => {
		setQuery("");
		setDismissed(false);
	};
	// Moving through results is virtual focus: React Aria fires focus/blur on the input with a result as
	// relatedTarget. Only a real focus change (to or from outside the results) opens or closes the list.
	// (The result may already be unmounted, e.g. right after Esc, so its role counts too.)
	const fromResults = (e: { relatedTarget: EventTarget | null }) =>
		e.relatedTarget instanceof Element &&
		(e.relatedTarget.getAttribute("role") === "option" ||
			Boolean(results.current?.contains(e.relatedTarget)));

	return (
		<Autocomplete
			inputValue={query}
			onInputChange={(v) => {
				setQuery(v);
				setDismissed(false);
			}}
		>
			<div className={cn("relative", className)} ref={anchor}>
				<TextField
					aria-label={label}
					className="relative flex items-center"
					data-testid={`${testId}-field`}
					onBlur={(e) => {
						if (!fromResults(e)) setDismissed(true);
					}}
					onFocus={(e) => {
						if (!fromResults(e)) setDismissed(false);
					}}
					onKeyDown={(e) => {
						if (e.key === "Escape") setDismissed(true);
					}}
				>
					<Search
						aria-hidden="true"
						className="text-fg-muted pointer-events-none absolute left-3 size-4"
						strokeWidth={1.75}
					/>
					<Input
						aria-expanded={isOpen}
						aria-haspopup="listbox"
						className={cn(
							controlClass,
							"h-control placeholder:text-fg-muted pr-3 pl-9",
						)}
						data-testid={testId}
						placeholder={placeholder}
						role="combobox"
					/>
				</TextField>
			</div>
			<Popover
				className="group/results rounded-control border-line bg-paper shadow-popover flex w-(--trigger-width) min-w-96 flex-col border outline-none"
				data-testid={`${testId}-results`}
				isNonModal
				isOpen={isOpen}
				offset={4}
				onOpenChange={(open) => {
					if (!open) setDismissed(true);
				}}
				placement="bottom start"
				ref={results}
				triggerRef={anchor}
			>
				<ListBox
					aria-label={`${label}: results`}
					className="max-h-96 overflow-auto p-1 outline-none"
					data-testid={`${testId}-list`}
				>
					{groups.map((g) => (
						<ListBoxSection
							className="py-1 [&:not(:has([role=option]))]:hidden"
							data-testid={`${testId}-group-${g.id}`}
							id={g.id}
							key={g.id}
						>
							<Header className="text-caption text-fg-muted px-2.5 pt-1 pb-1 font-medium">
								{g.label}
							</Header>
							{g.render(q, clear)}
						</ListBoxSection>
					))}
				</ListBox>
				<p className="text-body text-fg-2 px-3.5 pt-1 pb-2 group-has-[[role=option]]/results:hidden">
					No matches for "{q}".
				</p>
				{hint ? (
					<p className="border-line text-caption text-fg-muted border-t px-3.5 py-2">
						{hint}
					</p>
				) : null}
			</Popover>
		</Autocomplete>
	);
}
