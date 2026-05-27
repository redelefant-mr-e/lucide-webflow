/** Pinned lucide-static version for stable CDN URLs. Bump in README when updating. */
export const LUCIDE_VERSION = "1.16.0";

const CDN_BASE = `https://cdn.jsdelivr.net/npm/lucide-static@${LUCIDE_VERSION}`;

export type IconEntry = {
  name: string;
  tags: string[];
  searchText: string;
};

let iconEntries: IconEntry[] = [];
const svgCache = new Map<string, string>();

export function getCdnBase(): string {
  return CDN_BASE;
}

export async function loadIconRegistry(): Promise<IconEntry[]> {
  const res = await fetch(`${CDN_BASE}/tags.json`);
  if (!res.ok) {
    throw new Error(`Failed to load icon registry (${res.status})`);
  }

  const tags = (await res.json()) as Record<string, string[]>;

  iconEntries = Object.keys(tags)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const tagList = tags[name] ?? [];
      const searchText = [name, ...tagList].join(" ").toLowerCase();
      return { name, tags: tagList, searchText };
    });

  return iconEntries;
}

export function getAllIcons(): IconEntry[] {
  return iconEntries;
}

export function searchIcons(query: string): IconEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return iconEntries;

  return iconEntries.filter((entry) => entry.searchText.includes(q));
}

export async function fetchIconSvg(name: string): Promise<string> {
  const cached = svgCache.get(name);
  if (cached) return cached;

  const res = await fetch(`${CDN_BASE}/icons/${name}.svg`);
  if (!res.ok) {
    throw new Error(`Failed to load icon "${name}" (${res.status})`);
  }

  let raw = await res.text();
  raw = raw.replace(/<!--[\s\S]*?-->\s*/g, "").trim();

  svgCache.set(name, raw);
  return raw;
}
