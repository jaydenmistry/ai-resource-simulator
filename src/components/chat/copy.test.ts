import { describe, expect, it } from "vitest";
import { CHAT_COPY } from "./copy";

describe("CHAT_COPY.retryIn", () => {
  it("reads naturally for short, normal and long waits", () => {
    expect(CHAT_COPY.retryIn(1)).toBe("Try again in a second.");
    expect(CHAT_COPY.retryIn(60)).toBe("Try again in about 60 seconds.");
    expect(CHAT_COPY.retryIn(89)).toBe("Try again in about 89 seconds.");
    expect(CHAT_COPY.retryIn(90)).toBe("Try again in about 2 minutes.");
    expect(CHAT_COPY.retryIn(600)).toBe("Try again in about 10 minutes.");
  });
});
