import { describe, expect, it } from "vitest";
import { translate } from "@shared/i18n";
import { opLabel, phaseLabel } from "./labels";

const t = (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => translate("en", key, values);

describe("labels", () => {
  it("names fixed phases and keeps the step number of numbered ones", () => {
    expect(phaseLabel("ready", t)).toBe(translate("en", "app.ready"));
    expect(phaseLabel("checks", t)).toBe(translate("en", "app.testScript"));
    expect(phaseLabel("train:2", t)).toBe(translate("en", "app.trainingNumber", { n: "2" }));
    expect(phaseLabel("optimize:3", t)).toBe(translate("en", "app.optimizerNumber", { n: "3" }));
    expect(phaseLabel("gate:1", t)).toBe(translate("en", "app.gateNumber", { n: "1" }));
  });

  it("names edit and file operations and leaves unknown ones as they are", () => {
    expect(opLabel("insert_after", t)).toBe(translate("en", "app.insert"));
    expect(opLabel("write", t)).toBe(translate("en", "app.write"));
    expect(opLabel("rename", t)).toBe("rename");
    expect(opLabel("toString", t)).toBe("toString");
  });
});
