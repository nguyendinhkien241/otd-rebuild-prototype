import { Badge } from "@/shared/ui";

/** Status chip of Firm Setup lists: Active / Inactive, Deleted, or Retired for an Officer. */
export function ActiveBadge({
	active,
	deleted,
	retired,
}: {
	active: boolean;
	deleted?: boolean;
	retired?: boolean;
}) {
	if (deleted) return <Badge tone="closed">Deleted</Badge>;
	if (retired !== undefined)
		return (
			<Badge tone={retired ? "closed" : "open"}>
				{retired ? "Retired" : "Active"}
			</Badge>
		);
	return (
		<Badge tone={active ? "open" : "closed"}>
			{active ? "Active" : "Inactive"}
		</Badge>
	);
}
