"use client";

import { ChevronDown, KeyRound, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { ROLE_LABEL, type SessionUser, signOut } from "@/shared/lib/session";
import { Avatar, Button, Menu, MenuItem, MenuTrigger } from "@/shared/ui";

/** Signed-in user at the right of the header: name, role, "Change password", "Sign out". */
export function UserMenu({ user }: { user: SessionUser }) {
	const router = useRouter();
	return (
		<MenuTrigger>
			<Button
				className="-mr-2 gap-2.5 pr-2 pl-2.5"
				data-testid="shell-btn-user"
				variant="ghost"
			>
				<span className="flex flex-col items-end leading-tight">
					<span className="text-body text-fg">{user.name}</span>
					<span className="text-caption text-fg-muted font-normal">
						{ROLE_LABEL[user.role]}
					</span>
				</span>
				<Avatar name={user.name} />
				<ChevronDown
					aria-hidden="true"
					className="text-fg-muted size-4"
					strokeWidth={1.75}
				/>
			</Button>
			<Menu
				aria-label="Account"
				data-testid="shell-user-menu"
				onAction={(key) => {
					if (key === "sign-out") {
						signOut();
						router.push("/login");
					}
				}}
			>
				<MenuItem
					data-testid="shell-user-change-password"
					href="/account/password"
					icon={<KeyRound />}
					id="change-password"
				>
					Change password
				</MenuItem>
				<MenuItem
					data-testid="shell-user-sign-out"
					icon={<LogOut />}
					id="sign-out"
				>
					Sign out
				</MenuItem>
			</Menu>
		</MenuTrigger>
	);
}
