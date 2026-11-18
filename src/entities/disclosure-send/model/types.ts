export const DisclosureSendChannelValues = ["fax", "email"] as const;
export type DisclosureSendChannel =
	(typeof DisclosureSendChannelValues)[number];
export const DisclosureSendChannelLabels: Record<
	DisclosureSendChannel,
	string
> = {
	fax: "Fax",
	email: "Email",
};

export interface DisclosureSend {
	id: string;
	fkDisclosureID: string;
	fkTicketID: string;
	DateSent: string;
	ynResend: boolean;
	fkSentByUserID: string;
	DateRecorded: string;
	Channel: DisclosureSendChannel;
	SentTo: string;
	fkDisclosurePdfID: string;
}

export type DisclosureSendInput = Omit<DisclosureSend, "id">;
