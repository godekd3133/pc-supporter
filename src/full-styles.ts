import { lazy, type ComponentType } from "react";

// 빌드에서 index.html은 홈 첫 화면에 맞는 규칙만 남긴 축약 CSS를 불러오고, 원본 전체 진입 CSS는 그 바로 뒤에
// <link data-full-styles disabled>로 둔다(build-tools/split-entry-css.ts). 개발 서버에는 이 링크가 없고
// 진입 CSS가 원본 전체이므로 아무것도 하지 않는다.
const FULL_STYLES_TIMEOUT_MS = 8_000;
let pending: Promise<void> | undefined;

/**
 * 원본 전체 CSS를 켠다. 링크가 축약본 바로 뒤, 화면 전용 CSS 앞에 있어서 원래 캐스케이드 순서가 된다.
 * 불러오기에 실패하거나 오래 걸려도 화면은 그린다(축약본 + 화면 전용 CSS).
 */
export function ensureFullStyles(): Promise<void> {
  if (pending) return pending;
  const link = typeof document === "undefined" ? null : document.querySelector<HTMLLinkElement>("link[data-full-styles]");
  if (!link || !link.disabled) {
    pending = Promise.resolve();
    return pending;
  }
  pending = new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => resolve(), FULL_STYLES_TIMEOUT_MS);
    const done = () => { window.clearTimeout(timer); resolve(); };
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", done, { once: true });
    link.disabled = false;
    link.removeAttribute("disabled");
    // 이미 받아 둔 브라우저는 load를 다시 보내지 않을 수 있다.
    if (link.sheet) done();
  });
  return pending;
}

/** React.lazy와 같지만, 홈 밖 화면을 그리기 전에 원본 전체 CSS를 켠다. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- React.lazy와 같은 제약
export function lazyWithFullStyles<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy<T>(() => Promise.all([load(), ensureFullStyles()]).then(([module]) => module));
}
