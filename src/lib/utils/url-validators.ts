// ============================================================
// URL Canonicalization
// Cleans up messy retailer URLs into stable product identifiers.
// Uses non-greedy patterns only — no .* wildcards.
// ============================================================

export interface CanonicalLink {
  retailer: string;       // e.g. "walmart"
  productId: string;      // e.g. "123456789"
  canonicalUrl: string;   // the cleaned URL to store
}

// Each pattern extracts the retailer's stable product identifier.
// Pattern rules (from the architectural blueprint):
//   - No greedy .* — use [^/]+ to match within a URL segment
//   - Use non-capturing groups (?:...) for structure
//   - Use a single capturing group (...) for the product ID
const RETAILER_PATTERNS: Array<{
  retailer: string;
  domain: RegExp;
  idPattern: RegExp;
  buildUrl: (id: string) => string;
}> = [
  {
    retailer: "amazon",
    domain: /amazon\.com/,
    // ASIN: exactly 10 alphanumeric characters after /dp/, /gp/product/, or /exec/obidos/ASIN/
    idPattern: /\/(?:dp|gp\/product|exec\/obidos\/ASIN)\/([A-Z0-9]{10})/i,
    buildUrl: (id) => `https://www.amazon.com/dp/${id}`,
  },
  {
    retailer: "walmart",
    domain: /walmart\.com/,
    // Item ID: numeric, at the end of /ip/ path (past optional slug)
    idPattern: /\/ip\/(?:[^/]+\/)?(\d+)/,
    buildUrl: (id) => `https://www.walmart.com/ip/${id}`,
  },
  {
    retailer: "target",
    domain: /target\.com/,
    // TCIN: digits after /A- in the product path
    idPattern: /\/A-(\d+)/,
    buildUrl: (id) => `https://www.target.com/p/-/-/A-${id}`,
  },
  {
    retailer: "costco",
    domain: /costco\.com/,
    // Item number: digits before .html, after a dot at end of path
    idPattern: /\.product\.(\d+)\.html/,
    buildUrl: (id) => `https://www.costco.com/product.${id}.html`,
  },
  {
    retailer: "meijer",
    domain: /meijer\.com/,
    // Product ID: digits at end of /shopping/product/<slug>/<id>.html
    //             OR digits after /p/ at end of path
    idPattern: /\/(?:shopping\/product\/[^/]+\/|p\/)(\d+)/,
    buildUrl: (id) => `https://www.meijer.com/p/${id}`,
  },
];

/**
 * Attempts to canonicalize a retailer URL.
 * Returns null if the URL is not from a supported retailer or
 * the pattern doesn't match (meaning the URL format is unrecognized).
 */
export function canonicalizeUrl(rawUrl: string): CanonicalLink | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null; // Not a valid URL at all
  }

  for (const { retailer, domain, idPattern, buildUrl } of RETAILER_PATTERNS) {
    if (!domain.test(url.hostname)) continue;

    const match = idPattern.exec(url.pathname + url.search);
    if (!match || !match[1]) continue;

    const productId = match[1];
    return {
      retailer,
      productId,
      canonicalUrl: buildUrl(productId),
    };
  }

  return null; // Supported domain not matched, or unsupported retailer
}

/**
 * Returns true if the URL is from a supported retailer AND the product ID
 * can be extracted. Used in Zod form validation.
 */
export function isValidRetailerUrl(rawUrl: string): boolean {
  return canonicalizeUrl(rawUrl) !== null;
}
