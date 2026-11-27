import type { ChoiceExercise } from "@/lib/exercises/types";
import type { SkillCategory } from "@/lib/types";

/** Compact constructor for conceptual multiple-choice questions. */
export function mc(
  id: string,
  category: SkillCategory,
  prompt: string,
  options: [string, string][],
  correct: string,
  explanation: string,
  hint = "Re-read the key points above.",
): ChoiceExercise {
  return {
    id,
    kind: "choice",
    category,
    prompt,
    options: options.map(([oid, label]) => ({ id: oid, label })),
    answer: { type: "fixed", optionId: correct },
    hint,
    explanation,
  };
}
