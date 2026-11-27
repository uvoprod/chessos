import type { SkillCategory } from "@/lib/types";

/** The program day that teaches each skill, for "go practise this" links. */
export const SKILL_TO_DAY: Record<SkillCategory, number> = {
  "piece-movement": 1,
  "attack-detection": 2,
  "piece-safety": 2,
  "hanging-pieces": 3,
  "checks-captures-threats": 4,
  forks: 5,
  pins: 6,
  "discovered-attacks": 6,
  "double-attacks": 8,
  skewers: 9,
  "removing-defender": 10,
  checkmate: 11,
  calculation: 12,
  "threat-detection": 13,
  openings: 15,
  "king-safety": 17,
  "piece-activity": 18,
  "pawn-structure": 19,
  endgames: 20,
};

/** One-line, plain-language description of what a weak skill costs you. */
export const SKILL_WHY: Record<SkillCategory, string> = {
  "piece-movement": "Knowing exactly where every piece can go is the base everything else stands on.",
  "attack-detection": "Missing what is attacked is how most pieces are lost below 1000.",
  "piece-safety": "Loose pieces are the targets of nearly every tactic.",
  "hanging-pieces": "Free material decides more beginner games than anything else.",
  "checks-captures-threats": "Scanning forcing moves finds wins and stops blunders.",
  forks: "Forks are the most common way to win material.",
  pins: "Pins freeze defenders and set up winning attacks.",
  skewers: "Skewers win material from a king or queen in a line.",
  "discovered-attacks": "Hidden attacks create two threats at once.",
  "double-attacks": "Two threats in one move usually win something.",
  "removing-defender": "Knowing what holds a position together shows what to attack.",
  checkmate: "Recognising mating patterns ends games you are winning.",
  calculation: "Seeing a move ahead turns ideas into reliable wins.",
  "threat-detection": "Spotting your opponent's threat first prevents most losses.",
  openings: "A sound start avoids early disasters.",
  "king-safety": "A safe king lets you play without fear.",
  "piece-activity": "Active pieces win the middlegame.",
  "pawn-structure": "Pawn moves are permanent; structure shapes the whole game.",
  endgames: "Endgame technique converts advantages into wins.",
};
