import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { computeReceipt } from "@/lib/receipt/compute";
import { exampleReceipt } from "@/lib/receipt/example";
import ReceiptView from "./ReceiptView";

const usage = { promptTokens: 40, outputTokens: 150, totalTokens: 190 };

describe("ReceiptView", () => {
  const html = renderToStaticMarkup(createElement(ReceiptView, { receipt: computeReceipt({ usage, model: "gemini-test" }) }));

  it("prints every category, value and range", () => {
    for (const s of ["Usage", "Electricity", "Water", "Minerals", "190 tokens", "0.072 Wh", "0.015–0.12 Wh", "gemini-test"]) {
      expect(html).toContain(s);
    }
  });

  it("shows evidence badges with kind colors and a legend", () => {
    for (const cls of ["bg-kind-provider", "bg-kind-reference", "bg-kind-modelled", "bg-kind-qualitative"]) expect(html).toContain(cls);
    expect(html).toContain("Reported by Google&#x27;s API for this answer");
  });

  it("links lines to /sources anchors and keeps the reference separate", () => {
    expect(html).toContain('href="/sources#google-2025-gemini-footprint"');
    expect(html).toContain('href="/sources#crawford-2021-atlas"');
    expect(html).toContain("For context, not this answer");
    expect(html).toContain("<details");
  });

  it("labels example receipts", () => {
    const ex = renderToStaticMarkup(createElement(ReceiptView, { receipt: exampleReceipt("gemini-test") }));
    expect(ex).toContain("Example only · not a live answer");
    expect(html).not.toContain("Example only");
  });
});
