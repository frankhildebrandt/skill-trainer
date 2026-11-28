import type { DocsLink } from "./docs-links";
import type { TranslationKey } from "./i18n";

/** A glossary entry, addressed by the id Astro gives its heading. */
function glossary(anchor: string): DocsLink {
  return { page: "glossar", anchor };
}

/** A section of the settings reference, addressed by the id Astro gives its heading. */
function settings(anchor: string): DocsLink {
  return { page: "einstellungen", anchor };
}

/** Form and settings page fields that get a help tooltip, each with the documentation that explains it. */
export const FIELD_HELP = {
  targetProvider: { page: "fuer-welches-modell" },
  optimizerProvider: { page: "fuer-welches-modell", anchor: "starker-optimierer-schwächeres-zielmodell" },
  workflow: glossary("workflow"),
  task: glossary("trainingsauftrag"),
  extraTasks: glossary("weitere-aufträge"),
  verification: glossary("prüfung"),
  scenario: glossary("szenario"),
  scope: glossary("ziel"),
  targetModel: glossary("zielmodell"),
  optimizer: glossary("optimierer"),
  steps: glossary("schritt"),
  training: glossary("trainingslauf"),
  gate: glossary("gepaartes-gate"),
  parallel: glossary("parallel"),
  emptyGate: glossary("leeres-gate"),
  slowUpdate: glossary("slow-update"),
  timeouts: glossary("zeitlimits"),
  learningRate: glossary("lernrate"),
  editBudget: glossary("edit-budget"),
  textEdit: glossary("text-edit"),
  fileOperation: glossary("dateioperation"),
  runBudget: glossary("laufbudget"),
  connections: settings("anbieter-und-anmeldung"),
  trainingDefaults: settings("trainings-vorgaben"),
  advanced: settings("erweitert"),
} as const satisfies Record<string, DocsLink>;

export type HelpTopic = keyof typeof FIELD_HELP;

/** The translation key of a topic's tooltip text. */
export function helpTextKey(topic: HelpTopic): TranslationKey {
  return `help.${topic}`;
}
