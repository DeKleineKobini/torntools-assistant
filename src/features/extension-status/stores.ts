export const STORES = ["chrome", "firefox", "edge"] as const;
export type Store = (typeof STORES)[number];

export const STATUSES = ["awaiting", "live", "cancelled", "on_hold"] as const;
export type Status = (typeof STATUSES)[number];

/** Statuses a manager can set by hand; `live` is only ever detected from the store. */
export type ManualStatus = "awaiting" | "cancelled" | "on_hold";

export const STORE_LABELS: Record<Store, string> = {
    chrome: "Chrome Web Store",
    edge: "Microsoft Edge Add-ons",
    firefox: "Firefox Add-ons",
};

export const STATUS_LABELS: Record<Status, string> = {
    awaiting: "Awaiting approval",
    live: "Live",
    cancelled: "Cancelled",
    on_hold: "On hold",
};

export const STATUS_EMOJIS: Record<Status, string> = {
    awaiting: ":hourglass_flowing_sand:",
    live: ":white_check_mark:",
    cancelled: ":no_entry_sign:",
    on_hold: ":pause_button:",
};

const CHROME_LISTING_URL =
    "https://chromewebstore.google.com/detail/torntools/hjpaapdjcgbmeikfnahipphknonhlhib";
const EDGE_DETAILS_URL =
    "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/jpjcipoihjdechmeakebibhfhnmgflhj";
const FIREFOX_VERSION_URL = "https://addons.mozilla.org/api/v5/addons/addon/torn-tools/versions";

const HEADERS = {
    "user-agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
};

/** The public listing embeds the live version in its manifest JSON (and in the Version row). */
export function parseChromeVersion(html: string): string | null {
    const manifest = /"version":"([^"]+)"/.exec(html);
    if (manifest) return manifest[1];

    const row = />Version<\/div><div[^>]*>([^<]+)<\/div>/.exec(html);
    return row ? row[1].trim() : null;
}

async function fetchLiveVersion(store: Store, version: string): Promise<string | null> {
    if (store === "chrome") {
        const response = await fetch(CHROME_LISTING_URL, { headers: HEADERS });
        if (!response.ok) throw new Error(`Chrome listing returned ${response.status}`);

        return parseChromeVersion(await response.text());
    }

    if (store === "edge") {
        const response = await fetch(EDGE_DETAILS_URL, { headers: HEADERS });
        if (!response.ok) throw new Error(`Edge details returned ${response.status}`);

        const data = (await response.json()) as { version?: string };
        return data.version ?? null;
    }

    const response = await fetch(`${FIREFOX_VERSION_URL}/${encodeURIComponent(version)}/`, {
        headers: HEADERS,
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Firefox AMO returned ${response.status}`);

    const data = (await response.json()) as { file?: { status?: string } };
    return data.file?.status === "public" ? version : null;
}

/** True when the store's publicly live version is the given version. Throws on check failure. */
export async function isVersionLive(store: Store, version: string): Promise<boolean> {
    return (await fetchLiveVersion(store, version)) === version;
}
