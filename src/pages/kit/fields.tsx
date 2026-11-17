"use client";

import { parseDate, parseDateTime, Time } from "@internationalized/date";
import { msg } from "@/shared/lib/messages";
import {
	CAD,
	Checkbox,
	CheckboxGroup,
	ComboBox,
	DatePicker,
	DateRangePicker,
	FileField,
	MultiSelect,
	NumberField,
	Radio,
	RadioGroup,
	ReadOnlyField,
	SearchField,
	Select,
	Switch,
	TextField,
	TimeField,
} from "@/shared/ui";
import { CLIENT_OPTIONS, COURT_OPTIONS, OFFICES } from "./sample";
import { KitSection, Specimen } from "./section";

const STATES = ["Default", "Focus", "Error", "Disabled", "Read-only"];

function Head() {
	return (
		<>
			<span />
			{STATES.map((s) => (
				<span className="text-caption text-fg-muted" key={s}>
					{s}
				</span>
			))}
		</>
	);
}

function RowLabel({ children }: { children: string }) {
	return <span className="text-body text-fg-2 pt-6">{children}</span>;
}

/** Every field type in every state. Labels sit above, help and errors below; `*` marks required. */
export function KitFields() {
	return (
		<KitSection
			id="kit-fields"
			note="Inputs, buttons and select triggers are 36px. Labels sit above the field (13px); errors sit below in danger; read-only fields use the rail background. Required marks stay outside the label so accessible names match the spec word for word."
			title="Fields"
		>
			<div className="grid grid-cols-[7rem_repeat(5,minmax(0,1fr))] items-start gap-x-5 gap-y-6">
				<Head />
				<RowLabel>TextField</RowLabel>
				<TextField
					data-testid="kit-input-default"
					label="Last Name"
					placeholder="e.g. Raman"
				/>
				<TextField
					data-testid="kit-input-focus"
					defaultValue="Raman"
					forceState="focus"
					label="Last Name"
				/>
				<TextField
					data-testid="kit-input-error"
					defaultValue="priya@"
					error={`Email ${msg("MSG_GLOBAL_E31")}`}
					label="Email"
				/>
				<TextField
					data-testid="kit-input-disabled"
					defaultValue="Raman"
					isDisabled
					label="Last Name"
				/>
				<TextField
					data-testid="kit-input-readonly"
					defaultValue="24117"
					isReadOnly
					label="File #"
				/>

				<RowLabel>NumberField</RowLabel>
				<NumberField
					data-testid="kit-number-default"
					formatOptions={CAD}
					label="Fee"
				/>
				<NumberField
					data-testid="kit-number-focus"
					defaultValue={1200}
					forceState="focus"
					formatOptions={CAD}
					label="Fee"
				/>
				<NumberField
					data-testid="kit-number-error"
					defaultValue={-50}
					error={msg("MSG_CASE_E11")}
					formatOptions={CAD}
					label="Fee"
				/>
				<NumberField
					data-testid="kit-number-disabled"
					defaultValue={1200}
					formatOptions={CAD}
					isDisabled
					label="Fee"
				/>
				<NumberField
					data-testid="kit-number-readonly"
					defaultValue={1356}
					formatOptions={CAD}
					isReadOnly
					label="Total"
				/>

				<RowLabel>Select</RowLabel>
				<Select
					data-testid="kit-select-default"
					isRequired
					label="Office"
					options={OFFICES}
				/>
				<Select
					data-testid="kit-select-focus"
					defaultValue="off-1"
					forceState="focus"
					label="Office"
					options={OFFICES}
				/>
				<Select
					data-testid="kit-select-error"
					isInvalid
					isRequired
					label="Office"
					options={OFFICES}
				/>
				<Select
					data-testid="kit-select-disabled"
					defaultValue="off-2"
					description="Set by the client's office."
					isDisabled
					label="Office"
					options={OFFICES}
				/>
				<ReadOnlyField label="Office">Scarborough</ReadOnlyField>

				<RowLabel>ComboBox</RowLabel>
				<ComboBox
					data-testid="kit-combo-default"
					label="Court"
					options={COURT_OPTIONS}
					placeholder="Type to search"
				/>
				<ComboBox
					data-testid="kit-combo-focus"
					defaultSelectedKey="court-1"
					forceState="focus"
					label="Court"
					options={COURT_OPTIONS}
				/>
				<ComboBox
					data-testid="kit-combo-error"
					isInvalid
					isRequired
					label="Court"
					options={COURT_OPTIONS}
				/>
				<ComboBox
					data-testid="kit-combo-disabled"
					defaultSelectedKey="court-2"
					description="Choose an office first."
					isDisabled
					label="Court"
					options={COURT_OPTIONS}
				/>
				<ComboBox
					data-testid="kit-combo-readonly"
					defaultSelectedKey="court-3"
					isReadOnly
					label="Court"
					options={COURT_OPTIONS}
				/>

				<RowLabel>DatePicker</RowLabel>
				<DatePicker data-testid="kit-date-default" label="Offence Date" />
				<DatePicker
					data-testid="kit-date-focus"
					defaultValue={parseDate("2026-09-15")}
					forceState="focus"
					label="Offence Date"
				/>
				<DatePicker
					data-testid="kit-date-error"
					defaultValue={parseDate("2026-12-02")}
					error={msg("MSG_GLOBAL_E29")}
					label="Offence Date"
				/>
				<DatePicker
					data-testid="kit-date-disabled"
					defaultValue={parseDate("2026-09-15")}
					isDisabled
					label="Offence Date"
				/>
				<DatePicker
					data-testid="kit-date-readonly"
					defaultValue={parseDate("2026-10-22")}
					isReadOnly
					label="Date Opened"
				/>

				<RowLabel>TextField multiline</RowLabel>
				<TextField
					className="col-span-2"
					data-testid="kit-textarea"
					label="Case Notes"
					multiline
				/>
				<TextField
					className="col-span-3"
					data-testid="kit-textarea-filled"
					defaultValue="Client works shifts; contact by email only. Referred by an existing client."
					description="Visible to all staff."
					label="Case Notes"
					multiline
				/>
			</div>

			<div className="mt-10 grid grid-cols-4 gap-x-6 gap-y-8">
				<Specimen label="MultiSelect">
					<MultiSelect
						data-testid="kit-multi"
						defaultValue={["off-1", "off-3"]}
						label="Offices"
						options={OFFICES}
					/>
				</Specimen>
				<Specimen label="SearchField (label is the accessible name)">
					<SearchField
						data-testid="kit-search"
						label="Search"
						placeholder="Search by File # or Closed File #"
					/>
				</Specimen>
				<Specimen label="DatePicker, granularity minute">
					<DatePicker
						data-testid="kit-datetime"
						defaultValue={parseDateTime("2026-11-24T09:00")}
						granularity="minute"
						label="Court Date and Time"
					/>
				</Specimen>
				<Specimen label="TimeField (required: leave it half empty)">
					<TimeField
						data-testid="kit-time"
						defaultValue={new Time(9, 0)}
						isRequired
						label="Time"
					/>
				</Specimen>
				<Specimen className="col-span-2" label="DateRangePicker">
					<DateRangePicker
						data-testid="kit-date-range"
						defaultValue={{
							start: parseDate("2026-11-01"),
							end: parseDate("2026-11-30"),
						}}
						label="Court Date range"
					/>
				</Specimen>
				<Specimen className="col-span-2" label="ComboBox with a long list">
					<ComboBox
						data-testid="kit-combo-client"
						isRequired
						label="Client"
						options={CLIENT_OPTIONS}
					/>
				</Specimen>
				<Specimen label="Checkbox">
					<div className="flex flex-col">
						<Checkbox data-testid="kit-check-default">Accident</Checkbox>
						<Checkbox data-testid="kit-check-selected" defaultSelected>
							CVOR
						</Checkbox>
						<Checkbox data-testid="kit-check-focus" forceState="focus">
							Pro Bono (focus)
						</Checkbox>
						<Checkbox data-testid="kit-check-disabled" isDisabled>
							Disable Capped Billing (disabled)
						</Checkbox>
					</div>
				</Specimen>
				<Specimen label="CheckboxGroup">
					<CheckboxGroup
						data-testid="input-kit-contact"
						defaultValue={["email"]}
						isRequired
						label="Contact Method"
					>
						<Checkbox data-testid="input-kit-contact-email" value="email">
							Email
						</Checkbox>
						<Checkbox data-testid="input-kit-contact-phone" value="phone">
							Phone
						</Checkbox>
						<Checkbox data-testid="input-kit-contact-mail" value="mail">
							Mail
						</Checkbox>
					</CheckboxGroup>
				</Specimen>
				<Specimen label="RadioGroup">
					<RadioGroup
						data-testid="input-kit-sub-contract"
						defaultValue="none"
						isRequired
						label="Sub Contract"
					>
						<Radio data-testid="input-kit-sub-contract-none" value="none">
							None
						</Radio>
						<Radio
							data-testid="input-kit-sub-contract-incoming"
							value="incoming"
						>
							Incoming
						</Radio>
						<Radio
							data-testid="input-kit-sub-contract-outgoing"
							value="outgoing"
						>
							Outgoing
						</Radio>
					</RadioGroup>
				</Specimen>
				<Specimen label="Switch (takes effect at once)">
					<div className="flex flex-col">
						<Switch data-testid="switch-kit-show-closed">
							Show closed files
						</Switch>
						<Switch data-testid="switch-kit-show-history" defaultSelected>
							Show history
						</Switch>
						<Switch data-testid="switch-kit-disabled" isDisabled>
							Disabled
						</Switch>
					</div>
				</Specimen>
				<Specimen className="col-span-2" label="FileField">
					<FileField
						acceptedFileTypes={["image/png", "image/jpeg", "application/pdf"]}
						data-testid="input-kit-file"
						description="PNG, JPEG or PDF."
						label="Letterhead"
					/>
				</Specimen>
				<Specimen className="col-span-2" label="ReadOnlyField in a form">
					<ReadOnlyField label="File #">Assigned on save</ReadOnlyField>
				</Specimen>
			</div>
		</KitSection>
	);
}
