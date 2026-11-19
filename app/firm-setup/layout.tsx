"use client";

import type { ReactNode } from "react";
import { SetupLayout } from "@/features/firm-setup-core";

/** Every Firm Setup route: section menu on the left, the page on the right. */
export default function FirmSetupLayout({ children }: { children: ReactNode }) {
	return <SetupLayout>{children}</SetupLayout>;
}
