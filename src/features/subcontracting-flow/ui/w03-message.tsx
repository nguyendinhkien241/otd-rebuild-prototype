import { MESSAGE_PARTS } from "@/shared/lib/messages";

/** MSG_SUB_W03: the sentence with the list of payments put in its slot, then "Continue?". */
export function W03Message({ items }: { items: string[] }) {
	const parts = MESSAGE_PARTS.MSG_SUB_W03 ?? [];
	return (
		<div className="flex flex-col gap-2">
			{parts.map((part) =>
				part === null ? (
					<ul className="text-fg list-disc pl-5 tabular-nums" key="list">
						{items.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				) : (
					<p key={part}>{part}</p>
				),
			)}
		</div>
	);
}
