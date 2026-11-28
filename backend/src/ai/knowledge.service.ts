import { Injectable } from "@nestjs/common";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type KnowledgeEntry = {
  id: string;
  title: string;
  content: string;
  version: string;
  keywords: string[];
};

@Injectable()
export class KnowledgeService {
  private readonly entries: KnowledgeEntry[];
  constructor() {
    const text = readFileSync(
      join(__dirname, "../../knowledge/manual.md"),
      "utf8",
    );
    this.entries = [
      ...text.matchAll(
        /^### ([A-Z]+-[A-Z]+-\d+)｜([^\r\n]+)\r?\n([\s\S]*?)(?=^### |^## |$(?![\s\S]))/gm,
      ),
    ].map((match) => ({
      id: match[1],
      title: match[2],
      content: match[3].replace(/\n---\s*$/, "").trim(),
      version: "0.2",
      keywords: (match[3].match(/检索关键词：([^\r\n]+)/)?.[1] ?? "")
        .split(/[、，,]/)
        .map((word) => word.trim())
        .filter(Boolean),
    }));
    if (!this.entries.length) throw new Error("No knowledge entries found");
  }
  search(query: string, ids: string[] = []) {
    const normalized = query.toLowerCase();
    return this.entries
      .map((entry) => ({
        entry,
        score:
          (ids.includes(entry.id) ? 100 : 0) +
          (normalized.includes(entry.id.toLowerCase()) ? 100 : 0) +
          entry.keywords.reduce(
            (score, word) =>
              score +
              (normalized.includes(word.toLowerCase()) ? word.length : 0),
            0,
          ),
      }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((result) => result.entry);
  }
}
