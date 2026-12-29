// CIN (Corporate Identification Number) checker — pure validation logic.
// No DOM access here, so the same module runs in the browser and in tests.
//
// A CIN is 21 characters in six blocks:
//   1      listing status   L = listed, U = unlisted
//   2-6    industry code    5-digit NIC code of the main activity
//   7-8    state code       state/UT of the registered office
//   9-12   year             year of incorporation
//   13-15  company type     e.g. PTC (private), PLC (public)
//   16-21  registration no. 6-digit serial allotted by the Registrar
//
// This checks the *format and internal consistency* of the number only.
// A well-formed CIN does not prove the company exists or is active;
// that needs a lookup against MCA / a company-data provider.

export const STATE_CODES = {
  AN: "Andaman & Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CG: "Chhattisgarh",
  CH: "Chandigarh",
  CT: "Chhattisgarh",
  DD: "Daman & Diu",
  DL: "Delhi",
  DN: "Dadra & Nagar Haveli",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu & Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OD: "Odisha",
  OR: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TG: "Telangana",
  TN: "Tamil Nadu",
  TR: "Tripura",
  TS: "Telangana",
  UA: "Uttarakhand",
  UP: "Uttar Pradesh",
  UR: "Uttarakhand",
  WB: "West Bengal",
};

// Older/alternate spellings that still appear on CINs issued years ago.
// Recognised, but flagged so the reader knows the code is a legacy one.
export const LEGACY_STATE_CODES = {
  CG: "Chhattisgarh is usually written CT in a CIN",
  OD: "Odisha is usually written OR in a CIN",
  TS: "Telangana is usually written TG in a CIN",
  UA: "Uttarakhand is usually written UR in a CIN",
};

export const COMPANY_TYPES = {
  FLC: "Financial lease company (public)",
  FTC: "Private company that is a subsidiary of a foreign company",
  GAP: "Guarantee and association company (public)",
  GAT: "Guarantee and association company (private)",
  GOI: "Company owned by the Government of India",
  NPL: "Not-for-profit company (Section 8)",
  OPC: "One Person Company",
  PLC: "Public limited company",
  PTC: "Private limited company",
  SGC: "State Government company",
  ULL: "Public company with unlimited liability",
  ULT: "Private company with unlimited liability",
};

// Company types that are private in nature: they cannot be listed,
// so a CIN starting with L plus one of these does not add up.
const PRIVATE_TYPES = new Set(["PTC", "OPC", "FTC", "GAT", "ULT"]);

// Broad NIC sections, keyed by the first two digits (the division).
// We explain the industry at section level instead of pretending to
// decode all five digits: older CINs can carry codes from earlier
// NIC versions that no longer match today's tables.
const NIC_SECTIONS = [
  [1, 3, "Agriculture, forestry and fishing"],
  [5, 9, "Mining and quarrying"],
  [10, 33, "Manufacturing"],
  [35, 35, "Electricity, gas, steam and air-conditioning supply"],
  [36, 39, "Water supply, sewerage and waste management"],
  [41, 43, "Construction"],
  [45, 47, "Wholesale and retail trade; repair of motor vehicles"],
  [49, 53, "Transportation and storage"],
  [55, 56, "Accommodation and food service"],
  [58, 63, "Information and communication"],
  [64, 66, "Financial and insurance activities"],
  [68, 68, "Real estate activities"],
  [69, 75, "Professional, scientific and technical activities"],
  [77, 82, "Administrative and support service activities"],
  [84, 84, "Public administration and defence"],
  [85, 85, "Education"],
  [86, 88, "Human health and social work"],
  [90, 93, "Arts, entertainment and recreation"],
  [94, 96, "Other service activities"],
  [97, 98, "Household employers / own-use production"],
  [99, 99, "Extraterritorial organisations"],
];

export function industrySection(code) {
  const division = Number(code.slice(0, 2));
  const match = NIC_SECTIONS.find(([lo, hi]) => division >= lo && division <= hi);
  return match ? match[2] : null;
}

// First Companies Act in India was 1850; a CIN year before that is not
// plausible. (A warning band is used for very old but possible years.)
export const EARLIEST_YEAR = 1850;

const LLPIN_RE = /^[A-Z]{3}-?\d{4}$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Clean up messy pasting: trim, uppercase, drop spaces. Keep hyphens
 *  only long enough to recognise an LLPIN, then report what changed. */
export function normaliseInput(raw) {
  const original = String(raw ?? "");
  const notes = [];
  let value = original.trim();
  if (value !== original) notes.push("removed spaces at the start/end");
  if (/[a-z]/.test(value)) notes.push("converted lowercase letters to uppercase");
  value = value.toUpperCase();
  if (/\s/.test(value)) notes.push("removed spaces inside the number");
  value = value.replace(/\s+/g, "");
  return { value, notes };
}

function segment(key, label, positions, value, meaning, status = "ok") {
  return { key, label, positions, value, meaning, status };
}

/**
 * Check a pasted identifier.
 * Returns { status, cleaned, notes, headline, summary, segments, problems }
 * status: "valid" | "invalid" | "llpin" | "other-id" | "empty"
 * problems: [{ title, detail }] — specific, plain-language reasons.
 */
export function checkCin(raw, { currentYear = new Date().getFullYear() } = {}) {
  const { value, notes } = normaliseInput(raw);
  const base = { cleaned: value, notes, segments: [], problems: [] };

  if (!value) {
    return {
      ...base,
      status: "empty",
      headline: "Paste a CIN to check it",
      summary:
        "A CIN is the 21-character code on a company's letterhead, invoice or certificate of incorporation — for example L17110MH1973PLC019786.",
    };
  }

  // An LLPIN is a different identifier, not a broken CIN. Say so helpfully.
  if (LLPIN_RE.test(value)) {
    const pretty = `${value.slice(0, 3)}-${value.slice(-4)}`;
    return {
      ...base,
      cleaned: pretty,
      status: "llpin",
      headline: "That's an LLPIN, not a CIN",
      summary:
        `${pretty} is in the format of an LLPIN — the number given to a Limited Liability Partnership (three letters, a hyphen, four digits). ` +
        "LLPs don't get a CIN, and an LLPIN doesn't encode a state, year or company type, so there is nothing to break down. " +
        "To check the LLP itself, look this number up in MCA master data.",
    };
  }

  if (PAN_RE.test(value)) {
    return {
      ...base,
      status: "other-id",
      headline: "That looks like a PAN, not a CIN",
      summary:
        "Five letters, four digits and a letter is the shape of a PAN (the tax ID). A company's CIN is 21 characters and starts with L or U.",
    };
  }

  if (GSTIN_RE.test(value)) {
    return {
      ...base,
      status: "other-id",
      headline: "That looks like a GSTIN, not a CIN",
      summary:
        "This 15-character code is in GSTIN format (it contains a PAN in the middle). A company's CIN is 21 characters and starts with L or U.",
    };
  }

  const problems = [];
  const segments = [];

  if (/[^A-Z0-9-]/.test(value)) {
    const bad = [...new Set(value.replace(/[A-Z0-9-]/g, ""))].join(" ");
    problems.push({
      title: "Unexpected characters",
      detail: `A CIN uses only letters and digits. Remove: ${bad}`,
    });
  }
  const cin = value.replace(/-/g, "");
  if (cin.includes("-") === false && value.includes("-")) {
    notes.push("removed hyphens (a CIN has none)");
  }

  if (cin.length !== 21) {
    problems.push({
      title: cin.length < 21 ? "Too short" : "Too long",
      detail:
        `A CIN is exactly 21 characters. This one has ${cin.length}` +
        (cin.length < 21
          ? ` — ${21 - cin.length} short. Check you copied the whole number, including the last six digits.`
          : ` — ${cin.length - 21} too many. Check nothing extra was pasted before or after it.`),
    });
    // With the wrong length the blocks no longer line up, so a segment
    // breakdown would mislead. Stop here with the one clear reason.
    return {
      ...base,
      cleaned: cin,
      status: "invalid",
      headline: "This isn't a valid CIN",
      summary: "The length is wrong, so the parts can't be read reliably yet.",
      problems,
    };
  }

  const listing = cin[0];
  const industry = cin.slice(1, 6);
  const state = cin.slice(6, 8);
  const yearText = cin.slice(8, 12);
  const type = cin.slice(12, 15);
  const regNo = cin.slice(15, 21);

  // 1 — listing status
  if (listing === "L" || listing === "U") {
    segments.push(
      segment("listing", "Listing status", "Character 1", listing,
        listing === "L"
          ? "Listed — its securities are listed on a recognised stock exchange in India."
          : "Unlisted — not listed on a stock exchange."),
    );
  } else {
    problems.push({
      title: "First character must be L or U",
      detail: `It starts with “${listing}”. L means listed on a stock exchange, U means unlisted — no other letter is used.`,
    });
    segments.push(segment("listing", "Listing status", "Character 1", listing,
      "Should be L (listed) or U (unlisted).", "bad"));
  }

  // 2-6 — industry (NIC) code
  if (!/^\d{5}$/.test(industry)) {
    problems.push({
      title: "Industry code must be 5 digits",
      detail: `Characters 2–6 are “${industry}”. They should be the 5-digit NIC code of the company's main activity — digits only. Watch for the letter O typed instead of zero.`,
    });
    segments.push(segment("industry", "Industry code (NIC)", "Characters 2–6", industry,
      "Should be 5 digits.", "bad"));
  } else if (industry === "00000" || !industrySection(industry)) {
    problems.push({
      title: "Industry code not recognised",
      detail: `“${industry}” doesn't fall in any NIC industry division. Check these five digits against the original document.`,
    });
    segments.push(segment("industry", "Industry code (NIC)", "Characters 2–6", industry,
      "Not a recognised NIC division.", "bad"));
  } else {
    segments.push(segment("industry", "Industry code (NIC)", "Characters 2–6", industry,
      `Main activity declared at incorporation, in: ${industrySection(industry)}.`));
  }

  // 7-8 — state code
  if (!/^[A-Z]{2}$/.test(state)) {
    problems.push({
      title: "State code must be 2 letters",
      detail: `Characters 7–8 are “${state}”. They should be the two-letter code of the state where the registered office is, like MH or TN.`,
    });
    segments.push(segment("state", "State of registered office", "Characters 7–8", state,
      "Should be 2 letters.", "bad"));
  } else if (!STATE_CODES[state]) {
    problems.push({
      title: `“${state}” is not a state code used in CINs`,
      detail:
        "Characters 7–8 should be a state or union territory code — for example MH (Maharashtra), DL (Delhi), KA (Karnataka) or TN (Tamil Nadu). " +
        "This pair doesn't match any of them, so a letter is probably mistyped.",
    });
    segments.push(segment("state", "State of registered office", "Characters 7–8", state,
      "Not a recognised state code.", "bad"));
  } else {
    const legacy = LEGACY_STATE_CODES[state];
    segments.push(segment("state", "State of registered office", "Characters 7–8", state,
      `${STATE_CODES[state]}${legacy ? ` (${legacy})` : ""}.`,
      legacy ? "warn" : "ok"));
    if (legacy) {
      problems.push({
        title: `“${state}” is an older spelling`,
        detail: `${legacy}. It can still be genuine on an older CIN — worth double-checking against the source document.`,
        warning: true,
      });
    }
  }

  // 9-12 — incorporation year
  const year = Number(yearText);
  if (!/^\d{4}$/.test(yearText)) {
    problems.push({
      title: "Year must be 4 digits",
      detail: `Characters 9–12 are “${yearText}”. They should be the year of incorporation, like 2015. Watch for the letter O typed instead of zero.`,
    });
    segments.push(segment("year", "Year of incorporation", "Characters 9–12", yearText,
      "Should be a 4-digit year.", "bad"));
  } else if (year > currentYear) {
    problems.push({
      title: "Year is in the future",
      detail: `It says the company was incorporated in ${year}, which hasn't happened yet. A digit in characters 9–12 is probably wrong.`,
    });
    segments.push(segment("year", "Year of incorporation", "Characters 9–12", yearText,
      "In the future — not possible.", "bad"));
  } else if (year < EARLIEST_YEAR) {
    problems.push({
      title: "Year is implausibly old",
      detail: `It says ${year}, before India's first Companies Act of ${EARLIEST_YEAR}. A digit in characters 9–12 is probably wrong.`,
    });
    segments.push(segment("year", "Year of incorporation", "Characters 9–12", yearText,
      "Before companies were registered in India.", "bad"));
  } else {
    const age = currentYear - year;
    segments.push(segment("year", "Year of incorporation", "Characters 9–12", yearText,
      age === 0 ? "Incorporated this year." : `Incorporated in ${year} — about ${age} year${age === 1 ? "" : "s"} ago.`));
  }

  // 13-15 — company type
  if (!/^[A-Z]{3}$/.test(type)) {
    problems.push({
      title: "Company type must be 3 letters",
      detail: `Characters 13–15 are “${type}”. They should be a three-letter type code like PTC (private) or PLC (public).`,
    });
    segments.push(segment("type", "Company type", "Characters 13–15", type,
      "Should be 3 letters.", "bad"));
  } else if (!COMPANY_TYPES[type]) {
    problems.push({
      title: `“${type}” is not a company-type code used in CINs`,
      detail:
        "Common codes are PTC (private limited), PLC (public limited), OPC (One Person Company) and NPL (Section 8 not-for-profit). " +
        "This one doesn't match any recognised code, so a letter is probably mistyped.",
    });
    segments.push(segment("type", "Company type", "Characters 13–15", type,
      "Not a recognised company-type code.", "bad"));
  } else {
    segments.push(segment("type", "Company type", "Characters 13–15", type,
      `${COMPANY_TYPES[type]}.`));
  }

  // 16-21 — registration number
  if (!/^\d{6}$/.test(regNo)) {
    problems.push({
      title: "Registration number must be 6 digits",
      detail: `The last six characters are “${regNo}”. They should be digits only — the serial number the Registrar allotted.`,
    });
    segments.push(segment("reg", "Registration number", "Characters 16–21", regNo,
      "Should be 6 digits.", "bad"));
  } else if (regNo === "000000") {
    problems.push({
      title: "Registration number can't be 000000",
      detail: "The last six digits are the serial number allotted by the Registrar; 000000 is a placeholder, not a real allotment.",
    });
    segments.push(segment("reg", "Registration number", "Characters 16–21", regNo,
      "000000 is not allotted.", "bad"));
  } else {
    segments.push(segment("reg", "Registration number", "Characters 16–21", regNo,
      "Serial number allotted by the Registrar of Companies."));
  }

  // Cross-checks: parts that are fine alone but don't add up together.
  if (listing === "L" && PRIVATE_TYPES.has(type)) {
    problems.push({
      title: "Listed, but a private company type",
      detail: `It starts with L (listed) but ${type} is a private company type, and private companies can't list shares. One of the two is probably copied wrong.`,
    });
  }
  if (type === "OPC" && /^\d{4}$/.test(yearText) && year < 2014) {
    problems.push({
      title: "One Person Company before OPCs existed",
      detail: `OPCs were introduced by the Companies Act, 2013, so an OPC incorporated in ${year} doesn't add up. Check the year or the type code.`,
    });
  }

  const errors = problems.filter((p) => !p.warning);
  if (errors.length > 0) {
    return {
      ...base,
      cleaned: cin,
      status: "invalid",
      headline: "This isn't a valid CIN",
      summary:
        errors.length === 1
          ? "One part doesn't check out — see below."
          : `${errors.length} parts don't check out — see below.`,
      segments,
      problems,
    };
  }

  return {
    ...base,
    cleaned: cin,
    status: "valid",
    headline: "Valid CIN format",
    summary:
      `This reads as ${listing === "L" ? "a listed" : "an unlisted"} ${COMPANY_TYPES[type].toLowerCase()}, ` +
      `registered in ${STATE_CODES[state]} in ${year}, in ${industrySection(industry).toLowerCase()}. ` +
      "The format checks out — that alone doesn't prove the company exists or is active; confirm it against MCA master data or a company-data lookup before relying on it.",
    segments,
    problems,
  };
}
