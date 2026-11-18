import type { Client } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
/** A day of the current calendar month, never in the future (k = 0 is today). */
const inMonth = (k: number) => d(-(k % new Date().getDate()));

// Lookup ids of firm-setup (read from its mock): gnd-0001 male / gnd-0002 female; ctm-0001 DISCRETE (code `discrete`),
// ctm-0002..0005 others; lct-0001..0006 licence types; src-0001..0006 sources; ipr-0001..0008 languages;
// blc-0001 billing company; agc-0001..0005 agent companies.
const CITY: Record<string, [string, string]> = {
	Toronto: ["M5V", "Spadina Ave"],
	Scarborough: ["M1B", "Kingston Rd"],
	"North York": ["M2N", "Yonge St"],
	Brampton: ["L6P", "Queen St E"],
	Mississauga: ["L5B", "Hurontario St"],
	Markham: ["L3R", "Warden Ave"],
	Oshawa: ["L1H", "Simcoe St N"],
	Hamilton: ["L8P", "King St W"],
	Vaughan: ["L4K", "Dufferin St"],
	"Richmond Hill": ["L4C", "Major Mackenzie Dr"],
	Newmarket: ["L3Y", "Davis Dr"],
	Whitby: ["L1N", "Brock St S"],
};

// [first name, last name, city, gender (m/f/-)]
const ROWS: [string, string, string, string][] = [
	["Priya", "Raman", "Toronto", "f"],
	["Samuel", "Okonkwo", "Scarborough", "m"],
	["Wei", "Zhang", "North York", "m"],
	["Jean-Luc", "Tremblay", "Brampton", "m"],
	["", "Gill Brothers Transport Inc.", "Mississauga", "-"],
	["Sarah", "MacDonald", "Markham", "f"],
	["Mohammed", "Al-Rashid", "Oshawa", "m"],
	["Olivia", "Bennett", "Hamilton", "f"],
	["Luca", "Rossi", "Vaughan", "m"],
	["Fatima", "Hussain", "Richmond Hill", "f"],
	["Kwame", "Mensah", "Toronto", "m"],
	["Emily", "Johnston", "Scarborough", "f"],
	["Dmitri", "Volkov", "North York", "m"],
	["Nadia", "Haddad", "Brampton", "f"],
	["Ryan", "O'Connor", "Mississauga", "m"],
	["Sunita", "Patel", "Markham", "f"],
	["Tyler", "Brooks", "Oshawa", "m"],
	["Yuki", "Tanaka", "Hamilton", "f"],
	["Grace", "Nguyen", "Vaughan", "f"],
	["Marcus", "Williams", "Richmond Hill", "m"],
	["Isabelle", "Gagnon", "Toronto", "f"],
	["Harpreet", "Sandhu", "Scarborough", "m"],
	["Andrew", "Kowalski", "North York", "m"],
	["Leila", "Karimi", "Brampton", "f"],
	["Benjamin", "Cohen", "Mississauga", "m"],
	["Chloe", "Fraser", "Markham", "f"],
	["Tomasz", "Nowak", "Oshawa", "m"],
	["Aisha", "Abdi", "Hamilton", "f"],
	["Victor", "Alvarez", "Toronto", "m"],
	["Hannah", "Lindqvist", "Newmarket", "f"],
	["Jamal", "Robinson", "Brampton", "m"],
	["Elena", "Marchetti", "Vaughan", "f"],
	["Sarah", "Macdonald", "Markham", "f"], // 33: duplicate of 6 (same address)
	["Mohammed", "Al-Rashid", "Oshawa", "m"], // 34: duplicate of 7 (same address)
	["Priyanka", "Sharma", "Mississauga", "f"],
	["Oliver", "Wright", "Whitby", "m"],
	["Noor", "Rahimi", "Scarborough", "f"],
	["Kevin", "O'Brien", "Whitby", "m"],
	["Zainab", "Yusuf", "Toronto", "f"],
	["Liam", "Baker", "Hamilton", "m"], // 40: no case, no ticket: can be deleted
	["Mina", "Park", "North York", "f"], // 41: case without ticket
	["Henry", "Dubois", "Toronto", "m"], // 42: every ticket already deleted
	["Rosa", "Fernandez", "Toronto", "f"],
	["Gordon", "Pryce", "Brampton", "m"], // 44: deleted client
	["Sunita", "Patel", "Markham", "f"], // 45: deleted client, same name as 16 (EC-CLI-02)
];

const SAME_ADDRESS: Record<number, number> = { 33: 6, 34: 7, 45: 16 };
const NO_EMAIL = new Set([3, 12, 21, 27, 41]);

export const mockClients: Client[] = ROWS.map(([first, last, city, g], idx) => {
	const n = idx + 1;
	const base = SAME_ADDRESS[n] ?? n;
	const [fsa, street] = CITY[city] ?? ["M5V", "Main St"];
	const ba = base - 1;
	const postal = `${fsa} ${1 + (ba % 9)}${"ABCEGHJK".charAt(ba % 8)}${1 + ((ba * 3) % 9)}`;
	const biz = n === 5;
	const slug = `${first}.${last}`
		.toLowerCase()
		.replace(/[^a-z.]/g, "")
		.replace(/^\./, "");
	const c: Client = {
		id: `cli-${String(n).padStart(4, "0")}`,
		// Clients 36-39 and 40 are new this month (Monthly Source Report), the rest are older.
		IntakeDate: n >= 36 && n <= 40 ? inMonth(n - 36) : d(-(380 - 2 * n)),
		...(first ? { FirstName: first } : {}),
		Lastname: last,
		ynBusiness: biz,
		Address: `${100 + ba * 7} ${street}`,
		City: city,
		Prov: "ON",
		Postal: postal,
		homephone: `416-555-${String(1000 + n * 13).slice(-4)}`,
		Cell: `647-555-${String(2000 + n * 17).slice(-4)}`,
		fkContactMethod: `ctm-000${2 + (n % 4)}`,
		fkSourceID: `src-000${1 + (n % 6)}`,
		fkLanguageID: `ipr-000${1 + (n % 8)}`,
		ynDeleted: n === 44 || n === 45,
	};
	if (!biz) {
		c.Birthday = d(-365 * (22 + (n % 38)) - n * 11);
		c.DriversLicence = `R${1000 + n * 37}-${String(40000 + n * 913).slice(-5)}-${String(10000 + n * 71).slice(-5)}`;
		c.fkLicenceTypeID = `lct-000${1 + (n % 6)}`;
		c.fkGenderID = g === "m" ? "gnd-0001" : "gnd-0002";
		if (n % 3 === 0)
			c.Occupation = [
				"Teacher",
				"Electrician",
				"Nurse",
				"Driver",
				"Accountant",
			][n % 5];
	}
	if (!NO_EMAIL.has(n))
		c.Email = biz ? "dispatch@gillbrothers.example" : `${slug}@example.com`;
	if (n % 4 === 0)
		c.businessphone = `905-555-${String(3000 + n * 19).slice(-4)}`;
	if (n % 8 === 0) c.Ext = String(100 + n);
	if (n % 9 === 0) c.Fax = `905-555-${String(4000 + n * 23).slice(-4)}`;
	if (n % 6 === 0) c.kBillingCompanyID = "blc-0001";
	if (n % 11 === 0) c.fkCompanyID = `agc-000${1 + (n % 5)}`;
	if (n % 10 === 0)
		c.ClientImageFile = `licence-${String(n).padStart(4, "0")}.jpg`;
	return c;
});

function patch(n: number, extra: Partial<Client>) {
	const c = mockClients[n - 1];
	if (c) Object.assign(c, extra);
}

// Authorized person group (shown only when CVORNumber has a value)
patch(4, {
	CVORNumber: "Hassan Chen",
	AuthorizedRelationship: "Brother",
	AuthorizedPhone: "905-555-0188",
	AuthorizedEmail: "hassan.chen@example.com",
	fkContactMethod: "ctm-0001", // DISCRETE -> MSG_CLI_W01, MSG_CASE_W06
	Notes:
		"Client asks that no voicemail is left and no mail is sent to the home address.",
	AltBilling: "Send invoices to the authorized person.",
});
patch(7, {
	CVORNumber: "Rami Al-Rashid",
	AuthorizedRelationship: "Father",
	AuthorizedPhone: "905-555-0142",
});
patch(13, {
	CVORNumber: "Irina Volkov",
	AuthorizedRelationship: "Spouse",
	AuthorizedEmail: "irina.volkov@example.com",
});
patch(17, {
	CVORNumber: "Anil Patel",
	AuthorizedRelationship: "Employer",
	AuthorizedPhone: "905-555-0177",
});
patch(24, {
	CVORNumber: "Michael Cohen",
	AuthorizedRelationship: "Lawyer",
	AuthorizedPhone: "416-555-0160",
});
patch(1, {
	Notes: "Prefers email. Available after 5 pm.",
	ClientImageFile: "licence-0001.jpg",
	Occupation: "Software developer",
});
patch(2, {
	Notes: "Has open tickets and money held in trust: cannot be deleted.",
});
patch(3, {
	Notes:
		"Has open tickets only: cannot be deleted until the tickets are removed.",
});
// A discrete contact method whose label looks the same but has no system code is not a client of this mock (EC-CLI-06 is a firm-setup item).
patch(5, {
	Notes:
		"Fleet of four commercial vehicles. CVOR matters handled by the dispatch manager.",
});
patch(44, { Notes: "Client deleted at the request of the office manager." });
patch(45, { Notes: "Deleted: created twice by mistake." });
