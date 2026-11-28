import { z } from "zod";
import { manifestSchema } from "./schema";

/** The manifest format as JSON Schema, for completion and validation in editors. */
export function manifestJsonSchema(): Record<string, unknown> {
  return {
    ...z.toJSONSchema(manifestSchema, { target: "draft-7", io: "input" }),
    title: "Skill Trainer project manifest",
    description: "Where a project's skills live and how each one is trained. File: .skill-trainer/project.yaml",
  };
}
