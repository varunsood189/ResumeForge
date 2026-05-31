const SECTION_RE = /\\cvsection\{([^}]+)\}/g;
const SUBSECTION_RE = /\\cvsubsection\{([^}]+)\}/g;
const EVENT_RE = /\\cvevent\{([^}]+)\}/g;

export type OutlineItem = {
  title: string;
  level: "section" | "subsection" | "event";
  line: number;
};

export function parseLatexOutline(content: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  const lines = content.split("\n");

  lines.forEach((line, index) => {
    const lineNum = index + 1;

    for (const match of line.matchAll(SECTION_RE)) {
      items.push({ title: match[1], level: "section", line: lineNum });
    }
    for (const match of line.matchAll(SUBSECTION_RE)) {
      items.push({ title: match[1], level: "subsection", line: lineNum });
    }
    for (const match of line.matchAll(EVENT_RE)) {
      items.push({ title: match[1], level: "event", line: lineNum });
    }
  });

  return items;
}
