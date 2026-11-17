// File sinh bởi build-frontend/gen_messages.py từ catalog MSG của spec — không sửa tay.
// Chỉ chứa câu hiển thị tiếng Anh; `{tên}` là chỗ điền giá trị (msg(code, { tên: … })).
export const MESSAGES = {
	MSG_BIL_C01:
		"You have already entered an amount.  Would you like to add the tax amount to it?",
	MSG_BIL_E07: "Select a tax rate for each billing before invoicing.",
	MSG_BNK_E01:
		"It appears that there is an error reconciling the account.  Please confirm that the numbers match before trying to proceed, otherwise, add the appropriate errors. Difference: {so_chenh}.",
	MSG_BNK_E02:
		"Select the month immediately after the last reconciled month ({thang}). Only months that have ended can be reconciled.",
	MSG_BNK_E03:
		"Enter the go-live cut-off date for this account before reconciling it.",
	MSG_BNK_E04:
		"The date you entered is not within the month you are trying to reconcile!",
	MSG_BNK_E05: "You MUST enter an AMOUNT before you continue!",
	MSG_BNK_E06: "You MUST enter a DATE before you continue!",
	MSG_BNK_E07: "You MUST enter a REASON before you continue!",
	MSG_BNK_E08:
		"An opening outstanding item must be dated before the go-live cut-off date ({ngay_cat}).",
	MSG_BNK_E09:
		"Enter a cheque number. It must not already be used by another opening outstanding cheque on this account.",
	MSG_BNK_E10: "This month has already been reconciled for this account.",
	MSG_BNK_E11: "You MUST enter the BALANCE ON STATEMENT before you continue!",
	MSG_BNK_E12:
		"The go-live cut-off date cannot be later than the earliest transaction already recorded for this account ({loai_giao_dich}, {ngay}).",
	MSG_BNK_E13: "The go-live cut-off date cannot be later than today.",
	MSG_BNK_I01:
		"This receipt is not on a trust deposit yet, so it cannot be cleared here. Create the deposit in Trust Accounting first.",
	MSG_BNK_W01:
		"{thang} has ended but has not been reconciled for this account.",
	MSG_CASE_C02: "Would you like to bill for the appearance?",
	MSG_CASE_C03: "Create initial tasks?",
	MSG_CASE_C04:
		"A court date was entered for the first time. Open the Trial Notice letter now?",
	MSG_CASE_C05:
		"Disclosure has been requested for this ticket but not received. Remove this ticket from the disclosure request?",
	MSG_CASE_C06:
		"The new offence section does not use these fields. Clear the values entered?",
	MSG_CASE_C07:
		"the badge number you entered is not in the Database. Would you like to add this badge number?",
	MSG_CASE_C08: "Close this case?",
	MSG_CASE_C09: "Reopen this case? The closed-file number is kept.",
	MSG_CASE_C10: "Delete this ticket? Enter the reason for deleting it.",
	MSG_CASE_C11: "Open the letter now?",
	MSG_CASE_C13: "Set the ticket part to Appeal?",
	MSG_CASE_C14:
		"The Victim Fine Surcharge was changed by hand. Replace it with the calculated amount?",
	MSG_CASE_C15: "Apply the new agent to the other tickets in this case?",
	MSG_CASE_C16:
		"Moving this ticket to the selected case will use that case's information. These fields differ: Move the ticket?",
	MSG_CASE_C17: "Request Full Disclosure for this case now?",
	MSG_CASE_E01: "The POT number you entered already exists in the database!",
	MSG_CASE_E04:
		"This case is closed. Reopen it or create a new case for this ticket.",
	MSG_CASE_E05: "Please enter a Room number first!",
	MSG_CASE_E09:
		"This ticket belongs to a deleted client. Restore the client first.",
	MSG_CASE_E10:
		"The offence date cannot be in the future, and the court date cannot be before the offence date.",
	MSG_CASE_E11: "The amount cannot be negative.",
	MSG_CASE_I01: "{n} ticket(s) with sub payments were left unchanged",
	MSG_CASE_W01: "The date you entered is BEFORE today!",
	MSG_CASE_W02: "The date you entered is a Sunday!",
	MSG_CASE_W03: "The date you entered is a Saturday!",
	MSG_CASE_W05:
		"You will have to add this information in before you can print certain reports",
	MSG_CASE_W06: "NOTE: THIS IS A DISCRETE CLIENT!",
	MSG_CASE_W07:
		"No interpreter request has been issued for this ticket. Generate the cancellation anyway?",
	MSG_CASE_W08: "Be sure to adjust the CAP of this case accordingly!",
	MSG_CASE_W09:
		"Check the agent appearing on this case for the new court date.",
	MSG_CASE_W10:
		"This ticket already has an interpreter request or documents sent with the old court date. Check whether they need to be redone.",
	MSG_CASE_W11: "The date the fine was paid is in the future.",
	MSG_CLI_C01:
		"Sorry, the last name you entered is not in the Database. Would you like to add a new Client?",
	MSG_CLI_C02: "ARE YOU SURE YOU WANT TO DELETE THE CURRENT CLIENT?",
	MSG_CLI_E03: "Please delete ALL tickets before trying to delete this Client.",
	MSG_CLI_E04:
		"Sorry, this client has trust transactions connected to it.  You can not delete it.",
	MSG_CLI_I01: "No conflicts found.",
	MSG_CLI_I02: "No records found.",
	MSG_CLI_W01:
		"You've selected DISCRETE as a contact type.  You can enter details into the Notes field regarding the type of discretion required for this client.",
	MSG_DISC_C01: "Are you sure you wish to RECEIVE DISCLOSURE?",
	MSG_DISC_C02:
		"The following tickets appear to be related: Would you like to mark these tickets as DISCLOSURE READY also?",
	MSG_DISC_C03:
		"The following tickets appear to be related: Would you like to mark these tickets as DISCLOSURE RECEIVED also?",
	MSG_DISC_C04:
		"Mark this request as sent on {ngay}? PDF generated {ngay_gio} by {nguoi}.",
	MSG_DISC_C05: "Remove the Ready date of ticket {POT}?",
	MSG_DISC_C06:
		"Cancel this disclosure request for the selected ticket(s)? Enter a reason:",
	MSG_DISC_C07:
		"Resend this request on {ngay}? These tickets will get the new request date: Skipped:",
	MSG_DISC_E02: "Please enter the Area Code and Fax Number first!",
	MSG_DISC_E04:
		"This request has no up-to-date PDF. Generate the PDF again before marking it as sent.",
	MSG_DISC_E05:
		"The following tickets can no longer be sent on this request. Update the request and generate the PDF again:",
	MSG_DISC_E06:
		"No ticket on this request is still awaiting disclosure. There is nothing to resend.",
	MSG_DISC_E07:
		"Disclosure has already been received for this ticket. Remove the received date first if it was entered by mistake.",
	MSG_DISC_E08:
		"The date is not valid: it cannot be in the future, before the request date, before the received date (for Reviewed), or after the received date (for Ready).",
	MSG_DISC_E09:
		"Disclosure has already been received for this ticket, so it cannot be cancelled from the request. Remove the received date first if it was entered by mistake.",
	MSG_DISC_E11:
		"Please list the missing disclosure items before generating the request.",
	MSG_DISC_E13: "Please select an Agent to display on this Affidavit!",
	MSG_DISC_E14:
		"No disclosure request has been recorded for this ticket. Create and send a request first.",
	MSG_DISC_E15:
		"Please add at least one request date before generating this affidavit.",
	MSG_DISC_E16: "The send date is not valid: it cannot be in the future.",
	MSG_DISC_E17:
		"Disclosure has not been received yet. Record the received date before marking it as reviewed.",
	MSG_DISC_W01:
		"The selected tickets differ in Part or office. The request will use the fax number and office of the first ticket: Continue?",
	MSG_DISC_W02:
		"The following tickets already have a disclosure request in progress. Add them to this request anyway?",
	MSG_DISC_W03:
		"Ticket details have changed since the PDF was generated: Send the existing PDF anyway?",
	MSG_FIRM_E01:
		"You cannot deactivate or change the role of the last active administrator.",
	MSG_FIRM_E02: "This email address is already used by another user.",
	MSG_FIRM_E05:
		"This item is currently set as a default. Choose another default first.",
	MSG_FIRM_E06:
		"This field is locked because the record is already used. Add a new record instead.",
	MSG_FIRM_E07:
		"Choose an active item for this default. A bank account must be active and of the matching type (general or trust).",
	MSG_FIRM_E08:
		"The starting number cannot be changed after the first number has been issued.",
	MSG_FIRM_E11:
		"Enter a set amount or a percentage, but not both and not neither.",
	MSG_FIRM_E12: "This fine range overlaps another surcharge level.",
	MSG_FIRM_E14: "<Field> is outside the allowed range (<range>).",
	MSG_FIRM_E16: "The email, password or code is incorrect.",
	MSG_FIRM_E17: "This account number is already used by another bank account.",
	MSG_FIRM_E18: "The current password is incorrect.",
	MSG_FIRM_W01:
		"An item with this name already exists in this list. Save anyway?",
	MSG_FIRM_W02:
		"This user still has {n} open tasks. Reassign them before deactivating.",
	MSG_GLOBAL_C01:
		"The selected cheque ( ) appears to be post dated.  Are you sure you want to add it to this deposit?",
	MSG_GLOBAL_E01:
		"Sorry, you cannot delete the ticket without specifying a reason.",
	MSG_GLOBAL_E02:
		"Sorry, this ticket has trust transactions connected to it.  You can not delete it.",
	MSG_GLOBAL_E03:
		"This record cannot be deleted. The following items must be voided by an administrator first, or fully refunded if they cannot be voided:",
	MSG_GLOBAL_E04:
		"This ticket cannot be restored because another active ticket has the same POT.",
	MSG_GLOBAL_E05:
		"This record was changed by another user. Reload to see the latest version; your changes were kept for re-entry.",
	MSG_GLOBAL_E06:
		"You can not edit this payment as it has already been included on a deposit sheet.",
	MSG_GLOBAL_E07:
		"This record is locked because it has been issued or reconciled. Void it or record an adjustment instead.",
	MSG_GLOBAL_E08:
		"This action would make the available trust balance of the ticket negative. Available: , requested: , short: .",
	MSG_GLOBAL_E09:
		"This appears to be an OVER PAYMENT.  There is still an unallocated amount of for the payment amount specified.  Either add another billing or disbursement to this payment, or accept only the amount owing of and receive the remainder as a separate Trust Receipt (not available for cheques). If you are unable to add any further billables or disbursements to this payment, you can receive the whole amount as a Trust Receipt and pay the selected items from the trust account.",
	MSG_GLOBAL_E10:
		"This invoice cannot be voided. The following lines have payments or written-off balances:",
	MSG_GLOBAL_E11: "Only files up to can be uploaded.",
	MSG_GLOBAL_E12: "Too many failed sign-in attempts. Try again in 15 minutes.",
	MSG_GLOBAL_E13: "The following REQUIRED fields have not been entered:",
	MSG_GLOBAL_E14:
		"The file could not be generated, saved or opened. Please try again.",
	MSG_GLOBAL_E15:
		"No starting number is set for this numbering sequence. Ask an administrator to set it in Office Settings.",
	MSG_GLOBAL_E16:
		"No valid tax rate exists for this date. Ask an administrator to add one in Tax Rates.",
	MSG_GLOBAL_E17:
		"The disclosure request could not be cancelled, so the disposition was not saved. Please try again.",
	MSG_GLOBAL_E18: "Please select at least one ticket!",
	MSG_GLOBAL_E19:
		"The cash breakdown you entered does not match the total cash amount!",
	MSG_GLOBAL_E20: "Please select at least one cheque!",
	MSG_GLOBAL_E21:
		"Only cheque, credit card or debit payments that are on a deposit can be marked as returned.",
	MSG_GLOBAL_E22:
		"This item has been voided, reversed or returned and cannot be marked as cleared.",
	MSG_GLOBAL_E23: "The amount must be greater than zero.",
	MSG_GLOBAL_E24:
		"This item is already used and cannot be deleted. Deactivate it instead.",
	MSG_GLOBAL_E25: "Select at least one billing or disbursement line.",
	MSG_GLOBAL_E26:
		"The amount owing on one or more lines has changed. Please reload and try again.",
	MSG_GLOBAL_E27:
		"The date you entered is BEFORE the last recorded reconciliation for the selected account.  You must enter a date after .",
	MSG_GLOBAL_E28:
		"This is a system value. You can change its label but you cannot deactivate it, delete it or change its code.",
	MSG_GLOBAL_E29: "The date cannot be later than today.",
	MSG_GLOBAL_E30: "The amounts allocated must add up to the total amount.",
	MSG_GLOBAL_E31: "is not in a valid format.",
	MSG_GLOBAL_W01:
		"Trust shortfall: the trust balance of this ticket is negative. Trust disbursements are blocked until the shortfall is covered.",
	MSG_PAY_C02:
		"Part of this returned payment ( ) has already been refunded and cannot be reversed. It will be recorded as unrecovered. Continue?",
	MSG_PAY_C03:
		"Record the selected items as returned (NSF)? A general receipt marked NSF cannot be undone. A trust receipt recorded in error can be reversed in Trust Accounting.",
	MSG_PAY_E04:
		"This payment cannot be voided because part of it has already been refunded on the following lines:",
	MSG_PAY_E05:
		"The refund for this line cannot exceed the amount paid from general receipts and from trust payments that have cleared or been put on a general deposit:",
	MSG_PAY_E06:
		"The cheque number you entered has already been entered for a record:",
	MSG_PAY_E07:
		"You have already bounced the cheque in the amount of for the client .  This item will be skipped.",
	MSG_PAY_E10: "Please enter the cash breakdown first!",
	MSG_PAY_E13:
		"This payment was made from trust. Reverse it in Trust Accounting.",
	MSG_PAY_E15:
		"The overpayment could not be recorded in trust. Nothing was saved.",
	MSG_PAY_E16: "The allocation exceeds the amount owing on this line:",
	MSG_PAY_E17:
		"This action is not available: the payment has been voided or is not a general receipt.",
	MSG_PAY_E18: "Select at least one deposit line.",
	MSG_SUB_E02:
		"You can not edit this sub payment as it has already been paid. Ask an administrator to void it and enter it again.",
	MSG_SUB_E03:
		"A sub payment can only be recorded for a ticket that is assigned to an agent company and has a sub fee to pay greater than zero.",
	MSG_SUB_E04: "The date paid can not be in the future.",
	MSG_SUB_W01:
		"The total recorded for this ticket is more than the sub fee to pay. Save anyway?",
	MSG_SUB_W02:
		"The sub fee to pay is less than the amount already paid to this agent. Save anyway?",
	MSG_SUB_W03:
		"This ticket has sub payments recorded for the current agent. They stay with that agent: Continue?",
	MSG_SUB_W04:
		"This cheque number has already been used for another sub payment. Save anyway?",
	MSG_TRU_E01: "Please select at least one ticket to show on the receipt!",
	MSG_TRU_E02: "You MUST enter a payment TYPE before you continue!",
	MSG_TRU_E03: "You have NOT selected a ticket for this refund.",
	MSG_TRU_E04:
		"The date you have entered is before the date of your last trust account reconciliation.  You cannot back date a deposit to a date that has already been reconciled.",
	MSG_TRU_E08: "This trust receipt is not in a state that allows this action.",
	MSG_TRU_E13: "This disbursement has cleared the bank and cannot be reversed.",
	MSG_TRU_E14:
		"This disbursement is on an issued general deposit and cannot be reversed. Refund the fee payment in Payments.",
	MSG_TRU_E15:
		"This cheque cannot be added to this deposit: it is already on another deposit, has been reversed, or does not match the deposit's bank account or office.",
	MSG_TRU_E16: "The receiving ticket must be different from the source ticket.",
	MSG_TRU_E18:
		"Please select both the source ticket and the receiving ticket for this transfer.",
	MSG_TRU_E21:
		"You have NOT selected any billables or disbursements to include for this payment.",
	MSG_TRU_E22:
		"The amount to correct is more than what remains of this receipt on the source ticket.",
	MSG_TRU_E23:
		"The adjustment would leave nothing of this receipt on a ticket. Reverse the receipt instead.",
	MSG_TRU_E24:
		"An opening balance has already been recorded for this ticket on this account. Reverse it first to record it again.",
	MSG_TRU_W01: "Funds from this receipt were transferred to:",
	MSG_TRU_W02:
		"The following items could not be added to this transfer due to lack of funds in trust: Please note, you will be able to print invoices for any items that were not added.",
	MSG_TRU_W03:
		"After this disbursement the balance of the selected trust account will be negative. Do you want to continue?",
	MSG_TRU_W04:
		"To correct the wrong ticket or client of a receipt that is already on a deposit, use a trust transfer instead of reversing and re-entering it.",
	MSG_TSK_C01: "Are you sure you wish to delete this task?",
	MSG_TSK_C02:
		"This description is not in the task description list. No fee will be created automatically. Complete anyway?",
	MSG_TSK_E01: "Please specify the task description first!",
	MSG_TSK_E02: "Please specify the due date first!",
	MSG_TSK_E03: "The completed date cannot be later than today.",
	MSG_TSK_E04:
		"This task is complete. An administrator must reopen it before it can be changed or deleted.",
	MSG_TSK_E05: "This task description already exists.",
	MSG_TSK_E06: "Number of days must be 0 or more.",
	MSG_TSK_E07:
		"This task description is used by tasks and cannot be deleted. Deactivate it instead.",
	MSG_TSK_E08:
		"This task has an automatic fee. An administrator must delete the fee in billing (void its invoice first if it was invoiced) before the task can be deleted.",
	MSG_TSK_E09:
		"The initial tasks could not be created. The ticket was saved; run Initial Tasks again from the ticket.",
	MSG_TSK_E10:
		"The completed date cannot be earlier than the date the task was entered.",
	MSG_TSK_I01: "No initial tasks are set up for this ticket part.",
	MSG_TSK_I02:
		"The initial tasks for this ticket already exist. No new task was created.",
	MSG_TSK_W01:
		"This description is not in the task description list. No fee will be created automatically when this task is completed.",
	MSG_TSK_W02:
		"Open tasks use this description. They will keep the old wording and will no longer create fees automatically.",
} as const;

export type MessageCode = keyof typeof MESSAGES;

/** Mã có chỗ chèn danh sách: đoạn chữ theo thứ tự, `null` = vị trí danh sách. */
export const MESSAGE_PARTS: Partial<
	Record<MessageCode, readonly (string | null)[]>
> = {
	MSG_CASE_C02: ["Would you like to bill for the", null, "appearance?"],
	MSG_CASE_C11: ["Open the", null, "letter now?"],
	MSG_CASE_C16: [
		"Moving this ticket to the selected case will use that case's information. These fields differ:",
		null,
		"Move the ticket?",
	],
	MSG_CASE_E01: [
		"The POT number you entered already exists in the database!",
		null,
	],
	MSG_DISC_C02: [
		"The following tickets appear to be related:",
		null,
		"Would you like to mark these tickets as DISCLOSURE READY also?",
	],
	MSG_DISC_C03: [
		"The following tickets appear to be related:",
		null,
		"Would you like to mark these tickets as DISCLOSURE RECEIVED also?",
	],
	MSG_DISC_C04: [
		"Mark this request as sent on {ngay}? PDF generated {ngay_gio} by {nguoi}.",
		null,
	],
	MSG_DISC_C07: [
		"Resend this request on {ngay}? These tickets will get the new request date:",
		null,
		"Skipped:",
		null,
	],
	MSG_DISC_E05: [
		"The following tickets can no longer be sent on this request. Update the request and generate the PDF again:",
		null,
	],
	MSG_DISC_W01: [
		"The selected tickets differ in Part or office. The request will use the fax number and office of the first ticket:",
		null,
		"Continue?",
	],
	MSG_DISC_W02: [
		"The following tickets already have a disclosure request in progress. Add them to this request anyway?",
		null,
	],
	MSG_DISC_W03: [
		"Ticket details have changed since the PDF was generated:",
		null,
		"Send the existing PDF anyway?",
	],
	MSG_GLOBAL_C01: [
		"The selected cheque (",
		null,
		") appears to be post dated.  Are you sure you want to add it to this deposit?",
	],
	MSG_GLOBAL_E03: [
		"This record cannot be deleted. The following items must be voided by an administrator first, or fully refunded if they cannot be voided:",
		null,
	],
	MSG_GLOBAL_E08: [
		"This action would make the available trust balance of the ticket negative. Available:",
		null,
		", requested:",
		null,
		", short:",
		null,
		".",
	],
	MSG_GLOBAL_E09: [
		"This appears to be an OVER PAYMENT.  There is still an unallocated amount of",
		null,
		"for the payment amount specified.  Either add another billing or disbursement to this payment, or accept only the amount owing of",
		null,
		"and receive the remainder as a separate Trust Receipt (not available for cheques). If you are unable to add any further billables or disbursements to this payment, you can receive the whole amount as a Trust Receipt and pay the selected items from the trust account.",
	],
	MSG_GLOBAL_E10: [
		"This invoice cannot be voided. The following lines have payments or written-off balances:",
		null,
	],
	MSG_GLOBAL_E11: ["Only", null, "files up to", null, "can be uploaded."],
	MSG_GLOBAL_E13: [
		"The following REQUIRED fields have not been entered:",
		null,
	],
	MSG_GLOBAL_E27: [
		"The date you entered is BEFORE the last recorded reconciliation for the selected account.  You must enter a date after",
		null,
		".",
	],
	MSG_GLOBAL_E31: [null, "is not in a valid format."],
	MSG_PAY_C02: [
		"Part of this returned payment (",
		null,
		") has already been refunded and cannot be reversed. It will be recorded as unrecovered. Continue?",
	],
	MSG_PAY_E04: [
		"This payment cannot be voided because part of it has already been refunded on the following lines:",
		null,
	],
	MSG_PAY_E05: [
		"The refund for this line cannot exceed the amount paid from general receipts and from trust payments that have cleared or been put on a general deposit:",
		null,
	],
	MSG_PAY_E06: [
		"The cheque number you entered has already been entered for a record:",
		null,
	],
	MSG_PAY_E07: [
		"You have already bounced the cheque in the amount of",
		null,
		"for the client",
		null,
		".  This item will be skipped.",
	],
	MSG_PAY_E15: [
		"The overpayment could not be recorded in trust. Nothing was saved.",
		null,
	],
	MSG_PAY_E16: ["The allocation exceeds the amount owing on this line:", null],
	MSG_SUB_W03: [
		"This ticket has sub payments recorded for the current agent. They stay with that agent:",
		null,
		"Continue?",
	],
	MSG_TRU_W01: ["Funds from this receipt were transferred to:", null],
	MSG_TRU_W02: [
		"The following items could not be added to this transfer due to lack of funds in trust:",
		null,
		"Please note, you will be able to print invoices for any items that were not added.",
	],
};

/** Mã nhiều biến thể (nhiều câu trong một ô): MESSAGES giữ biến thể đầu. */
export const MESSAGE_VARIANTS: Partial<Record<MessageCode, readonly string[]>> =
	{
		MSG_BNK_E02: [
			"Select the month immediately after the last reconciled month ({thang}). Only months that have ended can be reconciled.",
			"Select the month that contains the go-live cut-off date ({thang}). Only months that have ended can be reconciled.",
		],
		MSG_DISC_C05: [
			"Remove the Ready date of ticket {POT}?",
			"Remove the Received date of ticket {POT}?",
			"Remove the Reviewed date of ticket {POT}?",
		],
		MSG_DISC_C06: [
			"Cancel this disclosure request for the selected ticket(s)? Enter a reason:",
			"Cancel this disclosure request? Enter a reason:",
		],
		MSG_FIRM_E14: [
			"<Field> is outside the allowed range (<range>).",
			"0 to 100",
			"0 to 99",
			"5 to 480",
			"0 to 30",
			"0 or more",
			"1 or more",
			"12 or more characters",
		],
	};

export function fill(
	text: string,
	values?: Record<string, string | number>,
): string {
	return values
		? text.replace(/\{(\w+)\}/g, (m, k: string) =>
				k in values ? String(values[k]) : m,
			)
		: text;
}

export function msg(
	code: MessageCode,
	values?: Record<string, string | number>,
): string {
	return fill(MESSAGES[code], values);
}
