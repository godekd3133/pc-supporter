import { describe, expect, it } from "vitest";
import { pruneCssToVocabulary } from "./split-entry-css";

describe("pruneCssToVocabulary", () => {
  const home = new Set(["home", "button", "button-light"]);
  const isHome = (name: string) => home.has(name);

  it("keeps rules whose classes all appear on the home route, in their original order", () => {
    const css = ".home{color:red}.result .button{color:blue}.button-light{color:green}";
    expect(pruneCssToVocabulary(css, isHome)).toBe(".home{color:red}.button-light{color:green}");
  });

  it("drops only the non-home selectors of a selector list and empty at-rules", () => {
    const css = "@media (max-width: 760px){.home,.catalog{margin:0}.catalog-page{padding:0}}";
    expect(pruneCssToVocabulary(css, isHome)).toBe("@media (max-width: 760px){.home{margin:0}}");
  });

  it("keeps element, attribute and keyframe rules that carry no class", () => {
    const css = "body{margin:0}[data-theme=dark] a{color:white}@keyframes spin{from{opacity:0}to{opacity:1}}";
    expect(pruneCssToVocabulary(css, isHome)).toBe(css);
  });
});
