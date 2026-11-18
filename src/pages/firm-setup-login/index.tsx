"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type User, updateUser, useUsers } from "@/entities/user";
import {
	clearFailedSignIns,
	consumeBackupCode,
	DEMO_BACKUP_CODES,
	DEMO_PASSWORD,
	DEMO_SETUP_KEY,
	DEMO_TOTP,
	enrollMfa,
	type FieldIssue,
	isBackupCodeUsed,
	isLockedNow,
	isMfaEnrolled,
	rangeError,
	recordFailedSignIn,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { signIn } from "@/shared/lib/session";
import {
	Banner,
	Button,
	ErrorSummary,
	ReadOnlyField,
	TextField,
} from "@/shared/ui";

type Step =
	| "credentials"
	| "new-password"
	| "mfa-enroll"
	| "backup-codes"
	| "verify";

const TITLES: Record<Step, string> = {
	credentials: "Sign in",
	"new-password": "Set new password",
	"mfa-enroll": "Set up two-step verification",
	"backup-codes": "Save your backup codes",
	verify: "Verify your identity",
};

const SUBMIT: Record<Step, { label: string; testid: string }> = {
	credentials: { label: "Sign in", testid: "login-btn-sign-in" },
	"new-password": { label: "Set password", testid: "login-btn-set-password" },
	"mfa-enroll": { label: "Activate", testid: "login-btn-activate" },
	"backup-codes": { label: "Continue", testid: "login-btn-continue" },
	verify: { label: "Verify", testid: "login-btn-verify" },
};

const MIN_PASSWORD = 12;

/** Sign in (SCR-FIRM-01): email and password, then the steps that apply: new password, two-step enrolment, code. */
export default function FirmSetupLoginPage() {
	const router = useRouter();
	const users = useUsers();
	const [step, setStep] = useState<Step>("credentials");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [code, setCode] = useState("");
	const [backup, setBackup] = useState(false);
	const [banner, setBanner] = useState<string | null>(null);
	const [pending, setPending] = useState<User | null>(null);
	const issues = useFieldIssues();

	const finish = (user: User) => {
		signIn({
			id: user.id,
			name: user.FullName,
			role: user.Role,
			email: user.Email,
		});
		router.replace("/");
	};

	const afterPassword = (user: User) => {
		setCode("");
		setBackup(false);
		if (user.Role !== "ROLE-ADMIN") finish(user);
		else setStep(isMfaEnrolled(user.id) ? "verify" : "mfa-enroll");
	};

	const back = () => {
		setStep("credentials");
		setPassword("");
		setNewPassword("");
		setCode("");
		setBackup(false);
		setBanner(null);
		setPending(null);
		issues.replace({});
	};

	const submit = () => {
		setBanner(null);
		const found: Record<string, FieldIssue> = {};
		if (step === "credentials") {
			if (!email.trim())
				found.email = { field: "input-login-email", label: "Email" };
			if (!password)
				found.password = { field: "input-login-password", label: "Password" };
			issues.replace(found);
			if (Object.keys(found).length) return;
			const user = users.find(
				(u) => u.Email.toLowerCase() === email.trim().toLowerCase(),
			);
			if (isLockedNow(email)) return setBanner(msg("MSG_GLOBAL_E12"));
			if (!user?.ynIsActive || password !== DEMO_PASSWORD)
				return setBanner(
					recordFailedSignIn(email)
						? msg("MSG_GLOBAL_E12")
						: msg("MSG_FIRM_E16"),
				);
			clearFailedSignIns(email);
			setPending(user);
			if (user.ynMustChangePassword) return setStep("new-password");
			return afterPassword(user);
		}
		if (!pending) return back();
		if (step === "new-password") {
			if (!newPassword)
				found.newPassword = {
					field: "input-login-new-password",
					label: "New password",
				};
			else if (newPassword.length < MIN_PASSWORD)
				found.newPassword = {
					field: "input-login-new-password",
					label: "New password",
					message: rangeError("New password", 7),
				};
			issues.replace(found);
			if (Object.keys(found).length) return;
			updateUser(pending.id, { ynMustChangePassword: false });
			logAudit({
				entity: "User",
				recordId: pending.id,
				action: "Updated",
				field: "Password",
				oldValue: "changed",
				newValue: "changed",
				userId: pending.id,
			});
			return afterPassword(pending);
		}
		if (step === "backup-codes") return finish(pending);
		// mfa-enroll and verify take a code
		const label = backup ? "Backup code" : "Authentication code";
		const field = backup ? "input-login-backup-code" : "input-login-code";
		if (!code.trim()) {
			issues.replace({ code: { field, label } });
			return;
		}
		issues.replace({});
		const okBackup =
			DEMO_BACKUP_CODES.includes(code.trim()) && !isBackupCodeUsed(code.trim());
		const ok = backup ? okBackup : code.trim() === DEMO_TOTP;
		if (!ok) return setBanner(msg("MSG_FIRM_E16"));
		if (backup) consumeBackupCode(code.trim());
		if (step === "mfa-enroll") {
			enrollMfa(pending.id);
			setStep("backup-codes");
			return;
		}
		finish(pending);
	};

	const needsCode = step === "mfa-enroll" || step === "verify";
	const codeLabel = backup ? "Backup code" : "Authentication code";

	return (
		<main
			className="bg-paper flex min-h-screen items-start justify-center px-4 pt-[20vh]"
			data-testid="page-firm-setup-login"
		>
			<title>Sign in · OTD</title>
			<div className="flex w-96 max-w-full flex-col gap-6">
				{/* biome-ignore lint/performance/noImgElement: static logo */}
				<img
					alt="OTD Legal"
					className="h-10 w-auto self-start"
					src="/logo-dark-text.png"
				/>
				<h1 className="text-title text-fg font-semibold">{TITLES[step]}</h1>
				<form
					className="flex flex-col gap-4"
					noValidate
					onSubmit={(e) => {
						e.preventDefault();
						submit();
					}}
				>
					{banner ? (
						<Banner data-testid="banner-login-error" role="alert" tone="danger">
							{banner}
						</Banner>
					) : null}
					{issues.summary.length ? (
						<ErrorSummary errors={issues.summary} scope="login" />
					) : null}
					{step === "credentials" ? (
						<>
							<TextField
								autoComplete="username"
								data-testid="input-login-email"
								{...issues.props("email")}
								isRequired
								label="Email"
								onChange={(v) => {
									setEmail(v);
									issues.clear("email");
								}}
								type="email"
								value={email}
							/>
							<TextField
								autoComplete="current-password"
								data-testid="input-login-password"
								{...issues.props("password")}
								isRequired
								label="Password"
								onChange={(v) => {
									setPassword(v);
									issues.clear("password");
								}}
								type="password"
								value={password}
							/>
						</>
					) : null}
					{step === "new-password" ? (
						<TextField
							autoComplete="new-password"
							data-testid="input-login-new-password"
							description="At least 12 characters."
							{...issues.props("newPassword")}
							label="New password"
							onChange={(v) => {
								setNewPassword(v);
								issues.clear("newPassword");
							}}
							type="password"
							value={newPassword}
						/>
					) : null}
					{step === "mfa-enroll" ? (
						<>
							<p className="text-body text-fg-2">
								Add this key to your authenticator app, then enter the code it
								shows.
							</p>
							<ReadOnlyField label="Setup key" mono>
								<span data-testid="input-login-setup-key">
									{DEMO_SETUP_KEY}
								</span>
							</ReadOnlyField>
						</>
					) : null}
					{step === "verify" ? (
						<p className="text-body text-fg-2">
							{backup
								? "Enter one of your unused backup codes."
								: "Enter the 6-digit code from your authenticator app."}
						</p>
					) : null}
					{needsCode ? (
						backup ? (
							<TextField
								data-testid="input-login-backup-code"
								{...issues.props("code")}
								label="Backup code"
								onChange={(v) => {
									setCode(v);
									issues.clear("code");
								}}
								value={code}
							/>
						) : (
							<TextField
								data-testid="input-login-code"
								{...issues.props("code")}
								inputMode="numeric"
								label={codeLabel}
								maxLength={6}
								onChange={(v) => {
									setCode(v);
									issues.clear("code");
								}}
								value={code}
							/>
						)
					) : null}
					{step === "backup-codes" ? (
						<>
							<p className="text-body text-fg-2">
								Keep these codes somewhere safe. Each one works once if you lose
								access to your authenticator app.
							</p>
							<ul
								className="text-body text-fg grid grid-cols-2 gap-x-6 gap-y-1 font-mono"
								data-testid="login-backup-codes"
							>
								{DEMO_BACKUP_CODES.map((c) => (
									<li key={c}>{c}</li>
								))}
							</ul>
						</>
					) : null}
					<div className="w-full pt-2 [&>*]:w-full">
						<Button
							data-testid={SUBMIT[step].testid}
							type="submit"
							variant="primary"
						>
							{SUBMIT[step].label}
						</Button>
					</div>
					<div className="flex flex-col items-center gap-1">
						{step === "verify" ? (
							<Button
								data-testid="login-btn-backup-toggle"
								onPress={() => {
									setBackup((b) => !b);
									setCode("");
									setBanner(null);
									issues.replace({});
								}}
								variant="ghost"
							>
								{backup ? "Use authenticator code" : "Use a backup code"}
							</Button>
						) : null}
						{step !== "credentials" ? (
							<Button
								data-testid="login-btn-back"
								onPress={back}
								variant="ghost"
							>
								Back to sign in
							</Button>
						) : null}
					</div>
				</form>
				<p className="text-caption text-fg-muted">
					Prototype: password OtdDemo!2026, code 123456.
				</p>
			</div>
		</main>
	);
}
