// 첫 화면(홈) CSS 분리 — 빌드에서만 동작한다.
// 진입 CSS(styles/redesign/dark-mode 등)는 900KB가 넘지만 홈에서 맞는 규칙은 일부다.
// 원본 CSS 파일은 그대로 두고, 빌드 결과물에서
//   1) index.html은 홈 모듈이 쓰는 클래스만으로 맞을 수 있는 규칙만 남긴 축약본(index-home-*.css)을 불러오고,
//   2) 원본 그대로의 진입 CSS(index-*.css)는 홈 밖 화면을 그리기 전에 붙인다.
// 앱은 원본 CSS를 축약본 바로 뒤에 붙인 뒤 다른 화면을 그린다(src/full-styles.ts).
// 남긴 규칙은 원래 순서를 지킨 부분집합이고, full CSS가 원본 순서 전체를 다시 적용하므로
// 어느 화면에서든 최종 캐스케이드는 분리 전과 같다.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import postcss from "postcss";
import type { Plugin } from "vite";

/** index.html의 원본 전체 진입 CSS 링크 표시(src/full-styles.ts가 찾는다). */
export const FULL_CSS_ATTRIBUTE = "data-full-styles";

/** 홈 첫 화면을 그리는 모듈(정적 import로 딸려 오는 모듈 포함). */
const HOME_FACADES = [/\/src\/(main|App|AppHeader|HomeView|HomeSpecSheet|HomeStory|quote-fly|native-shell)\.tsx?$/];

type OutputBundle = Parameters<NonNullable<Extract<Plugin["generateBundle"], (...args: never[]) => unknown>>>[1];
type OutputChunk = Extract<OutputBundle[string], { type: "chunk" }>;

function homeChunks(bundle: OutputBundle) {
  const chunks = Object.values(bundle).filter((item): item is OutputChunk => item.type === "chunk");
  const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const picked = new Set<OutputChunk>();
  const visit = (chunk: OutputChunk | undefined) => {
    if (!chunk || picked.has(chunk)) return;
    picked.add(chunk);
    chunk.imports.forEach((file) => visit(byFile.get(file)));
  };
  chunks.filter((chunk) => chunk.isEntry || HOME_FACADES.some((pattern) => pattern.test(chunk.facadeModuleId ?? ""))).forEach(visit);
  return [...picked];
}

/** 홈 모듈 소스에 나오는 식별자 토큰과 `prefix-${...}` 형태의 동적 클래스 접두사. */
function homeClassVocabulary(chunks: OutputChunk[], indexHtml: string) {
  const sources = [indexHtml];
  for (const chunk of chunks) for (const id of chunk.moduleIds) {
    if (id.includes("/node_modules/") || id.startsWith("\0")) continue;
    const file = id.split("?")[0];
    if (/\.(tsx?|jsx?)$/.test(file) && existsSync(file)) sources.push(readFileSync(file, "utf8"));
  }
  const text = sources.join("\n");
  const tokens = new Set(text.match(/[A-Za-z0-9_-]+/g) ?? []);
  const prefixes = [...new Set([...text.matchAll(/([a-z0-9][a-z0-9-]*-)\$\{/g)].map((match) => match[1]))];
  return (className: string) => tokens.has(className) || prefixes.some((prefix) => className.startsWith(prefix));
}

/** 선택자의 모든 클래스가 홈 어휘에 있을 때만 홈에서 맞을 수 있다고 본다. */
export function pruneCssToVocabulary(css: string, isHomeClass: (className: string) => boolean) {
  const root = postcss.parse(css);
  const canMatchHome = (selector: string) => [...selector.matchAll(/\.([A-Za-z_][\w-]*)/g)].every((match) => isHomeClass(match[1]));
  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test((rule.parent as postcss.AtRule).name)) return;
    const keep = rule.selectors.filter(canMatchHome);
    if (keep.length === 0) rule.remove();
    else if (keep.length !== rule.selectors.length) rule.selectors = keep;
  });
  let removedEmpty = true;
  while (removedEmpty) {
    removedEmpty = false;
    root.walkAtRules((atRule) => {
      if (atRule.nodes && atRule.nodes.length === 0) { atRule.remove(); removedEmpty = true; }
    });
  }
  return root.toString();
}

export function splitEntryCssPlugin(): Plugin {
  let base = "/";
  return {
    name: "pc-supporter-split-entry-css",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      base = config.base || "/";
    },
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find((item): item is OutputChunk => item.type === "chunk" && item.isEntry && (item.viteMetadata?.importedCss.size ?? 0) > 0);
      const entryCssFile = entry ? [...(entry.viteMetadata?.importedCss ?? [])][0] : undefined;
      const entryCss = entryCssFile ? bundle[entryCssFile] : undefined;
      if (!entryCssFile || !entryCss || entryCss.type !== "asset") return;
      const fullSource = String(entryCss.source);
      const indexHtmlPath = "index.html";
      const indexHtml = existsSync(indexHtmlPath) ? readFileSync(indexHtmlPath, "utf8") : "";
      const pruned = pruneCssToVocabulary(fullSource, homeClassVocabulary(homeChunks(bundle), indexHtml));
      // 원래 이름(원본 전체 내용의 해시)은 전체 CSS가 그대로 쓴다. 지연 화면 청크의 preload 목록이 이 이름을
      // 가리키므로 JS는 손대지 않아도 되고, /assets 장기 캐시(immutable)와 내용이 어긋나지 않는다.
      // 축약본은 내용 해시로 새 이름을 받아 index.html에서만 참조한다(홈 모듈 소스가 바뀌면 내용도 바뀐다).
      const hashOf = (text: string) => createHash("sha256").update(text).digest("base64url").replace(/[-_]/g, "").slice(0, 8);
      const prunedCssFile = entryCssFile.replace(/[^/]*\.css$/, `index-home-${hashOf(pruned)}.css`);
      this.emitFile({ type: "asset", fileName: prunedCssFile, source: pruned });
      const fullHref = `${base}${entryCssFile}`;
      const prunedHref = `${base}${prunedCssFile}`;
      for (const item of Object.values(bundle)) {
        if (item.type !== "asset" || typeof item.source !== "string" || !/\.html$/.test(item.fileName)) continue;
        if (!item.source.includes(`href="${fullHref}"`)) throw new Error(`${item.fileName}에서 진입 CSS 링크(${fullHref})를 찾지 못했습니다.`);
        // 원본 CSS 링크는 축약본 바로 뒤에 disabled로 둔다. disabled 링크는 내려받지 않고, Vite preload는 같은 href의
        // 링크가 이미 있다고 보고 다시 붙이지 않는다. src/full-styles.ts가 홈 밖 화면 직전에 켠다.
        item.source = item.source.replace(/<link([^>]*?)href="([^"]+)"([^>]*)>/g, (tag, before: string, href: string, after: string) => {
          if (href !== fullHref) return tag;
          return `<link${before}href="${prunedHref}"${after}>\n    <link rel="stylesheet" crossorigin href="${fullHref}" disabled="" ${FULL_CSS_ATTRIBUTE}="">`;
        });
        if (!item.source.includes(FULL_CSS_ATTRIBUTE)) throw new Error(`${item.fileName}에 원본 CSS 링크를 넣지 못했습니다.`);
      }
    }
  };
}
