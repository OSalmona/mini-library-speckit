export type Catalogue = { [key: string]: string | Catalogue };

export function flatten(catalogue: Catalogue, prefix = ""): Map<string, string> {
  return new Map(
    Object.entries(catalogue).flatMap(([key, value]) =>
      typeof value === "string"
        ? [[prefix + key, value] as const]
        : [...flatten(value, `${prefix}${key}.`)],
    ),
  );
}

/** Lists what is wrong between the Arabic and English catalogues (T110-R4, R11). */
export function findProblems(ar: Catalogue, en: Catalogue): string[] {
  const [arabic, english] = [flatten(ar), flatten(en)];
  const problems: string[] = [];
  for (const [name, own, other] of [
    ["ar", arabic, english],
    ["en", english, arabic],
  ] as const) {
    for (const key of other.keys()) {
      if (!own.has(key)) problems.push(`${name}: missing ${key}`);
    }
    for (const [key, text] of own) {
      if (!text.trim()) problems.push(`${name}: empty ${key}`);
    }
  }
  for (const [key, text] of arabic) {
    // Both print Western digits in Arabic. Use a named format instead.
    if (/\{\s*\w+\s*,\s*(number|date|time)\s*\}/.test(text) || text.includes("#")) {
      problems.push(`ar: needs a named format ${key}`);
    }
  }
  return problems;
}
