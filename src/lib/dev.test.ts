import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { isDevBypassEnabled } from "@/lib/dev";

const env = process.env as Record<string, string | undefined>;
const original = { NODE_ENV: env.NODE_ENV, flag: env.NEXT_PUBLIC_DEV_BYPASS };

/** Sets NODE_ENV and the bypass flag for one assertion. */
function setEnv(nodeEnv: string, flag?: string) {
  env.NODE_ENV = nodeEnv;
  if (flag === undefined) delete env.NEXT_PUBLIC_DEV_BYPASS;
  else env.NEXT_PUBLIC_DEV_BYPASS = flag;
}

describe("isDevBypassEnabled", () => {
  afterEach(() => {
    env.NODE_ENV = original.NODE_ENV;
    if (original.flag === undefined) delete env.NEXT_PUBLIC_DEV_BYPASS;
    else env.NEXT_PUBLIC_DEV_BYPASS = original.flag;
  });

  it("is false in production even when the flag is true", () => {
    setEnv("production", "true");
    assert.equal(isDevBypassEnabled(), false);
  });
  it("is false in development without the flag", () => {
    setEnv("development");
    assert.equal(isDevBypassEnabled(), false);
  });
  it("is true only in development with the flag", () => {
    setEnv("development", "true");
    assert.equal(isDevBypassEnabled(), true);
  });
});
