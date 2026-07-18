import type { Quality, Rule } from "./types";

export interface RuleDraft {
  description: string;
  merchant: string;
  bankCategory: string | null;
  categoryId: number | null;
  quality: Quality | null;
  customLabel: string | null;
  excluded: boolean;
}

function fieldValue(draft: RuleDraft, field: Rule["matchField"]): string {
  if (field === "description") return draft.description;
  if (field === "merchant") return draft.merchant;
  return draft.bankCategory ?? "";
}

export function ruleMatches(rule: Rule, draft: RuleDraft): boolean {
  const value = fieldValue(draft, rule.matchField).toLowerCase();
  const needle = rule.matchValue.toLowerCase();

  if (rule.matchType === "exact") return value === needle;
  if (rule.matchType === "starts_with") return value.startsWith(needle);
  return value.includes(needle);
}

export function applyRulesToDraft(draft: RuleDraft, rules: Rule[]): RuleDraft {
  const next = { ...draft };
  const ordered = [...rules].sort((a, b) => b.priority - a.priority || a.id - b.id);

  for (const rule of ordered) {
    if (!rule.enabled) continue;
    if (!ruleMatches(rule, next)) continue;

    if (rule.categoryId != null) next.categoryId = rule.categoryId;
    if (rule.quality != null) next.quality = rule.quality;
    if (rule.customLabel != null && rule.customLabel !== "") {
      next.customLabel = rule.customLabel;
    }
    if (rule.exclude) next.excluded = true;
  }

  return next;
}
