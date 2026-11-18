import type { ClientDocuments } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// fkDocumentTypeID (firm-setup mock): dct-0001 OTHER (system code `other`, ReportName typed by the user),
// dct-0004 Driver Abstract, dct-0005 Retainer Agreement, dct-0006 Correspondence.
type Row = [
	string, // client
	string, // document type
	string, // report name
	string, // original file name
	number, // days ago (document date)
	string, // time
	string, // uploaded by
	boolean, // deleted
];

const ROWS: Row[] = [
	[
		"cli-0001",
		"dct-0004",
		"Driver Abstract",
		"raman-licence-front.jpg",
		-150,
		"10:15",
		"usr-0002",
		false,
	],
	[
		"cli-0001",
		"dct-0005",
		"Retainer Agreement",
		"raman-retainer-signed.pdf",
		-150,
		"10:40",
		"usr-0002",
		false,
	],
	[
		"cli-0001",
		"dct-0001",
		"Photo of the intersection",
		"intersection-queen-spadina.jpg",
		-120,
		"16:05",
		"usr-0001",
		false,
	],
	[
		"cli-0001",
		"dct-0001",
		"Scan of old notice (wrong file)",
		"notice-scan-0412.pdf",
		-140,
		"09:20",
		"usr-0003",
		true,
	],
	[
		"cli-0002",
		"dct-0001",
		"Authorization to Act",
		"okonkwo-authorization.pdf",
		-300,
		"14:00",
		"usr-0004",
		false,
	],
	[
		"cli-0002",
		"dct-0004",
		"Driver Abstract",
		"okonkwo-licence.pdf",
		-300,
		"14:05",
		"usr-0004",
		false,
	],
	[
		"cli-0003",
		"dct-0005",
		"Retainer Agreement",
		"zhang-retainer.pdf",
		-270,
		"11:30",
		"usr-0005",
		false,
	],
	[
		"cli-0004",
		"dct-0001",
		"Authorization to Act (Hassan Chen)",
		"tremblay-authorization-hc.pdf",
		-360,
		"13:10",
		"usr-0002",
		false,
	],
	[
		"cli-0005",
		"dct-0001",
		"Vehicle registration list",
		"gill-fleet-registration.pdf",
		-340,
		"15:45",
		"usr-0006",
		false,
	],
	[
		"cli-0007",
		"dct-0001",
		"Authorization to Act (Rami Al-Rashid)",
		"alrashid-authorization.pdf",
		-200,
		"09:50",
		"usr-0007",
		false,
	],
	[
		"cli-0011",
		"dct-0006",
		"Email from client about the court date",
		"mensah-email-2.pdf",
		-45,
		"17:22",
		"usr-0008",
		false,
	],
	[
		"cli-0016",
		"dct-0004",
		"Driver Abstract",
		"patel-licence.jpg",
		-220,
		"12:00",
		"usr-0003",
		false,
	],
	[
		"cli-0016",
		"dct-0001",
		"Duplicate upload",
		"patel-licence-copy.jpg",
		-219,
		"12:02",
		"usr-0003",
		true,
	],
	[
		"cli-0036",
		"dct-0005",
		"Retainer Agreement",
		"wright-retainer.pdf",
		-2,
		"10:30",
		"usr-0002",
		false,
	],
];

export const mockClientDocuments: ClientDocuments[] = ROWS.map(
	([client, type, name, file, ago, time, by, deleted], i) => ({
		id: `cdc-${String(i + 1).padStart(4, "0")}`,
		fkClientID: client,
		fkDocumentTypeID: type,
		ReportName: name,
		FileName: String(738_200 + i * 37),
		FileNameFull: file,
		DateCreated: d(ago),
		TimeCreated: time,
		fkUploadedByUserID: by,
		DateTimeUploaded: `${d(ago)}T${time}:30`,
		ynDeleted: deleted,
	}),
);
