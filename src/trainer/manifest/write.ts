import { Document, isSeq, parseDocument, type YAMLMap } from "yaml";
import { LocalizedError } from "../../shared/localized-error";
import { MANIFEST_FILE } from "../../shared/manifest/paths";
import { describeIssues, manifestSchema, MANIFEST_VERSION } from "../../shared/manifest/schema";
import type { ManifestScenario, ManifestSettings, ManifestSource } from "../../shared/manifest/types";
import { readManifestText } from "./load";
import { writeProjectFile } from "./project-file";

/** Published JSON Schema of the manifest; editors use it for completion and validation. */
export const SCHEMA_URL = "https://frankhildebrandt.github.io/skill-trainer/schema/project.schema.json";

/** Creates `.skill-trainer/project.yaml` with the given sources and defaults; refuses to replace one. */
export async function initManifest(root: string, content: { sources: ManifestSource[]; defaults: ManifestSettings }): Promise<void> {
  if ((await readManifestText(root)) !== null) throw new LocalizedError("project.manifestExists");
  const document = newDocument();
  if (content.sources.length > 0) document.set("sources", content.sources);
  document.set("defaults", content.defaults);
  await writeManifest(root, document);
}

/**
 * Adds a scenario to a skill, or replaces the skill's scenario with the same ID. The rest of
 * the manifest keeps its content, order and comments; a missing manifest is created.
 */
export async function saveScenario(root: string, skillKey: string, scenario: ManifestScenario): Promise<void> {
  const text = await readManifestText(root);
  const document = text === null ? newDocument() : parseDocument(text);
  assertValid(document);
  const path = ["skills", skillKey, "scenarios"];
  const scenarios = document.getIn(path);
  const index = isSeq<YAMLMap>(scenarios) ? scenarios.items.findIndex((item) => item.get("id") === scenario.id) : -1;
  if (!isSeq(scenarios)) document.setIn(path, document.createNode([scenario]));
  else if (index >= 0) document.setIn([...path, index], document.createNode(scenario));
  else document.addIn(path, document.createNode(scenario));
  await writeManifest(root, document);
}

function newDocument(): Document {
  const document = new Document({ version: MANIFEST_VERSION });
  document.commentBefore = ` yaml-language-server: $schema=${SCHEMA_URL}`;
  return document;
}

/** Validates a document against the manifest schema and writes it. */
async function writeManifest(root: string, document: Document): Promise<void> {
  assertValid(document);
  await writeProjectFile(root, MANIFEST_FILE, document.toString({ lineWidth: 0 }));
}

function assertValid(document: Document): void {
  const syntax = document.errors[0];
  if (syntax) throw new LocalizedError("project.manifestInvalid", { reason: syntax.message });
  const result = manifestSchema.safeParse(document.toJS());
  if (!result.success) throw new LocalizedError("project.manifestInvalid", { reason: describeIssues(result.error) });
}
