import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SCHEMA } from "@/store/postgres/store";

const normalize = (sql: string) => sql.replace(/\s+/g, " ").trim();

describe("postgres schema", () => {
  it("schema.sql matches the statements the store runs on first use", () => {
    const file = readFileSync(join(process.cwd(), "src/store/postgres/schema.sql"), "utf8");
    const fromFile = file.replace(/--.*$/gm, "").split(";").map(normalize).filter(Boolean);
    expect(fromFile).toEqual(SCHEMA.map(normalize));
  });
});
