import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { computeReceipt } from "@/lib/receipt/compute";
import { exampleReceipt } from "@/lib/receipt/example";
import ReceiptView, { type ReceiptViewProps } from "./ReceiptView";

const usage = { promptTokens: 40, outputTokens: 150, totalTokens: 190 };
const receipt = computeReceipt({ usage, model: "gemini-test" });
const render = (p: Partial<ReceiptViewProps> = {}) => renderToStaticMarkup(createElement(ReceiptView, { receipt, ...p }));

describe("ReceiptView", () => {
  const closed = render();
  const open = render({ defaultMathOpen: true });

  it("shows four total tiles with their kind badges without opening anything", () => {
    for (const s of ["Tokens", "Electricity", "Water", "Minerals", ">190<", ">0.072<", "About 2.6 seconds of TV", "Cooling plus power plants"]) {
      expect(closed).toContain(s);
    }
    expect(closed).toContain("chips made from mined materials");
    for (const cls of ["bg-kind-provider", "bg-kind-modelled", "bg-kind-qualitative"]) expect(closed).toContain(cls);
  });

  it("keeps the math closed by default on the server (phones), with a toggle", () => {
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).toContain("Show the math");
    expect(closed).not.toContain("0.015–0.12 Wh");
  });

  it("shows itemized lines, ranges and source anchors when the math is open", () => {
    expect(open).toContain('aria-expanded="true"');
    expect(open).toContain("Hide the math");
    for (const s of ["0.015–0.12 Wh", 'href="/sources#crawford-2021-atlas"', "Georgia&#x27;s power grid", "<details"]) expect(open).toContain(s);
  });

  it("keeps the published reference separate, plus legend and source links", () => {
    expect(closed).toContain("For context, not this answer");
    expect(closed).toContain('href="/sources#google-2025-gemini-footprint"');
    expect(closed).toContain("bg-kind-reference");
    expect(closed).toContain("Reported by Google&#x27;s API for this answer");
  });

  it("names the region and labels examples with a banner and watermark", () => {
    expect(closed).toContain('aria-label="Resource receipt for this answer"');
    const ex = renderToStaticMarkup(createElement(ReceiptView, { receipt: exampleReceipt("gemini-test") }));
    expect(ex).toContain('aria-label="Example resource receipt"');
    expect(ex).toContain("Example only · not a live answer");
    expect(ex).toContain(">EXAMPLE<");
    expect(closed).not.toContain("Example only");
  });
});
