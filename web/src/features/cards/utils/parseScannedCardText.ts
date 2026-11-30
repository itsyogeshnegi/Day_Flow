import { CardNetwork, CardType } from "@/types";

export interface ScannedCardData {
  cardNumber?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cardholderName?: string;
  bankName?: string;
  nickname?: string;
  network?: CardNetwork;
  cardType?: CardType;
  cvv?: string;
}

function luhnCheck(num: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let digit = parseInt(num[i], 10);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectNetworkFromNumber(num: string): CardNetwork {
  const clean = num.replace(/\s+/g, "");
  if (clean.startsWith("4")) return "visa";
  if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return "mastercard";
  if (/^3[47]/.test(clean)) return "amex";
  if (/^(60|6521|6522|81|82)/.test(clean)) return "rupay";
  if (/^6(?:011|5)/.test(clean)) return "discover";
  return "other";
}

const KNOWN_BANKS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bHDFC\b/i, label: "HDFC Bank" },
  { pattern: /\bICICI\b/i, label: "ICICI Bank" },
  { pattern: /\bSTATE\s+BANK|\bSBI\b/i, label: "SBI" },
  { pattern: /\bAXIS\b/i, label: "Axis Bank" },
  { pattern: /\bKOTAK\b/i, label: "Kotak Mahindra Bank" },
  { pattern: /\bIDFC\b/i, label: "IDFC First Bank" },
  { pattern: /\bINDUSIND\b/i, label: "IndusInd Bank" },
  { pattern: /\bYES\s*BANK\b/i, label: "Yes Bank" },
  { pattern: /\bRBL\b/i, label: "RBL Bank" },
  { pattern: /\bFEDERAL\b/i, label: "Federal Bank" },
  { pattern: /\bCANARA\b/i, label: "Canara Bank" },
  { pattern: /\bBARODA|\bBOB\b/i, label: "Bank of Baroda" },
  { pattern: /\bPUNJAB\s+NATIONAL|\bPNB\b/i, label: "PNB" },
  { pattern: /\bAU\s+SMALL|\bAU\s+BANK\b/i, label: "AU Small Finance Bank" },
  { pattern: /\bONECARD\b/i, label: "OneCard" },
  { pattern: /\bCHASE\b/i, label: "Chase" },
  { pattern: /\bCITI\b/i, label: "Citibank" },
  { pattern: /\bHSBC\b/i, label: "HSBC" },
  { pattern: /\bAMEX|\bAMERICAN\s+EXPRESS\b/i, label: "American Express" },
  { pattern: /\bSTANDARD\s+CHARTERED\b/i, label: "Standard Chartered" },
  { pattern: /\bPAYTM\b/i, label: "Paytm Payments Bank" },
  { pattern: /\bJUPITER\b/i, label: "Jupiter" },
  { pattern: /\bFI\s+MONEY\b/i, label: "Fi Money" },
];

const IGNORED_NAME_WORDS = new Set([
  "VISA",
  "MASTERCARD",
  "RUPAY",
  "AMEX",
  "AMERICAN",
  "EXPRESS",
  "DISCOVER",
  "CREDIT",
  "DEBIT",
  "CARD",
  "BANK",
  "INDIA",
  "VALID",
  "THRU",
  "FROM",
  "EXP",
  "EXPIRES",
  "EXPIRY",
  "GOOD",
  "PLATINUM",
  "SIGNATURE",
  "TITANIUM",
  "MILLENNIA",
  "REGALIA",
  "CORAL",
  "SAPPHIRO",
  "RUBYX",
  "MAGNUS",
  "SELECT",
  "BUSINESS",
  "CORPORATE",
  "GLOBAL",
  "INTERNATIONAL",
  "DOMESTIC",
  "ONLY",
  "ELECTRONIC",
  "USE",
  "AUTHORIZED",
  "MEMBER",
  "SINCE",
  "CVV",
  "CVC",
  "HDFC",
  "ICICI",
  "SBI",
  "AXIS",
  "KOTAK",
  "IDFC",
  "INDUSIND",
  "CHASE",
  "CITI",
  "HSBC",
]);

export function parseScannedCardText(rawText: string): ScannedCardData {
  const result: ScannedCardData = {};
  if (!rawText || !rawText.trim()) return result;

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const fullUpper = rawText.toUpperCase();

  // 1. Detect Card Number (13-19 digits, allowing spaces or hyphens)
  const digitCandidates: string[] = [];
  for (const line of lines) {
    // Replace common OCR digit lookalikes in mostly-numeric lines
    const mostlyDigits = (line.match(/\d/g) || []).length >= 8;
    const normalizedLine = mostlyDigits
      ? line.replace(/[OoQD]/g, "0").replace(/[Il|]/g, "1").replace(/S/g, "5").replace(/B/g, "8")
      : line;

    const groups = normalizedLine.match(/(?:\d[\s-]?){13,19}/g);
    if (groups) {
      for (const g of groups) {
        const clean = g.replace(/\D/g, "");
        if (clean.length >= 13 && clean.length <= 19) {
          digitCandidates.push(clean);
        }
      }
    }
  }

  // Also check concatenated digits across adjacent lines if split
  if (digitCandidates.length === 0) {
    const allGroups = rawText.replace(/[Oo]/g, "0").match(/\b\d{4}\b/g);
    if (allGroups && allGroups.length >= 4) {
      digitCandidates.push(allGroups.slice(0, 4).join(""));
    }
  }

  if (digitCandidates.length > 0) {
    const luhnValid = digitCandidates.find((c) => luhnCheck(c));
    result.cardNumber = luhnValid || digitCandidates[0];
    const detectedNet = detectNetworkFromNumber(result.cardNumber);
    if (detectedNet !== "other") {
      result.network = detectedNet;
    }
  }

  // 2. Detect Network from text if still unset
  if (!result.network) {
    if (/\bVISA\b/.test(fullUpper)) result.network = "visa";
    else if (/\bMASTER\s*CARD\b/.test(fullUpper)) result.network = "mastercard";
    else if (/\bRUPAY\b/.test(fullUpper)) result.network = "rupay";
    else if (/\bAMEX\b|\bAMERICAN\s+EXPRESS\b/.test(fullUpper)) result.network = "amex";
    else if (/\bDISCOVER\b/.test(fullUpper)) result.network = "discover";
  }

  // 3. Detect Card Type
  if (/\bDEBIT\b/.test(fullUpper)) result.cardType = "debit";
  else if (/\bCREDIT\b/.test(fullUpper)) result.cardType = "credit";

  // 4. Detect Expiry Date (MM/YY or MM/YYYY)
  const expMatches = Array.from(rawText.matchAll(/\b(0[1-9]|1[0-2])\s*[\/\-\.]\s*(\d{2,4})\b/g));
  if (expMatches.length > 0) {
    // Prefer the last match (usually VALID THRU comes after VALID FROM)
    const chosen = expMatches[expMatches.length - 1];
    result.expiryMonth = chosen[1];
    const rawYr = chosen[2];
    result.expiryYear = rawYr.length === 4 ? rawYr.slice(-2) : rawYr;
  }

  // 5. Detect CVV/CVC if explicitly labeled (e.g. back of card)
  const cvvMatch = rawText.match(/\b(?:CVV|CVC|CSC)\s*[:#-]?\s*(\d{3,4})\b/i);
  if (cvvMatch) {
    result.cvv = cvvMatch[1];
  }

  // 6. Detect Bank / Issuer
  for (const bank of KNOWN_BANKS) {
    if (bank.pattern.test(fullUpper)) {
      result.bankName = bank.label;
      break;
    }
  }

  // 7. Detect Cardholder Name (uppercase alphabetic line with 2-4 words, excluding card keywords)
  for (const line of lines) {
    const clean = line.replace(/[^A-Za-z\s.]/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
    const words = clean.split(" ").filter((w) => w.length >= 2);
    if (words.length >= 2 && words.length <= 4) {
      const hasIgnored = words.some((w) => IGNORED_NAME_WORDS.has(w));
      if (!hasIgnored && clean.length >= 5 && clean.length <= 32) {
        result.cardholderName = clean;
        break;
      }
    }
  }

  // 8. Suggest Nickname if bank & network are known
  if (result.bankName) {
    const shortBank = result.bankName.replace(/\s+Bank$/i, "");
    const netLabel = result.network
      ? result.network.charAt(0).toUpperCase() + result.network.slice(1)
      : "";
    result.nickname = netLabel ? `${shortBank} ${netLabel}` : shortBank;
  }

  return result;
}
