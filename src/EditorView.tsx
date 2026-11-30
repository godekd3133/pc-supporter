// Editor route view. Loaded lazily for the /build route.
import type { BuildHistoryEntry } from "../shared/build-history";
import { type BuildPreflight, buildPreflightFor } from "../shared/build-preflight";
import { buildPriceSnapshotFor } from "../shared/build-price-summary";
import { LOCAL_IMPORT_MAX_BYTES } from "../shared/file-import-limits";
import type { RefreshTarget } from "../shared/refresh-targets";
import { type AccessoryItem, type BuildSelection, type Part, type PartCategory, type RecommendationPreferences, type ServiceMeta, CATEGORY_LABELS, PART_CATEGORIES, isKnownPrice } from "../shared/types";
import { BuildPriceSummaryPanel } from "./BuildPriceSummary";
import { partSummary } from "./app-format";
import { accessorySelections, removeSelection, replaceSelectionAt, selectionList, unknownPriceItemsFor, updateQuantity } from "./build-edit";
import { partStepFor } from "./editor-part-steps";
import { ChangeHistoryPanel, RequestErrorNotice } from "./notices";
import { AccessoryVisual, CATEGORY_META, PartEvidence, PartVisual } from "./part-visuals";
import { api } from "./api";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { FiActivity, FiArrowRight, FiArrowLeft, FiCheck, FiCheckCircle, FiChevronDown, FiChevronUp, FiDatabase, FiDownload, FiHardDrive, FiInfo, FiLoader, FiMinus, FiMonitor, FiPlus, FiRefreshCw, FiRepeat, FiSearch, FiTrash2 } from "react-icons/fi";
import { RecommendationControls } from "./RecommendationControls";

const LazyCompatibilityCheckProgress = lazy(() => import("./CompatibilityCheckProgress").then((module) => ({ default: module.CompatibilityCheckProgress })));
const LazyAccessoryCartPanel = lazy(() => import("./AccessoryCartPanel").then((module) => ({ default: module.AccessoryCartPanel })));

export function MobileEditorSurface({ build, partMap, accessoryMap, checking, checkError, hasLastResult, recommendationPreferences, onRecommendationPreferencesChange, onOpenPicker, onCheck, onExportBuild, onImportBuild, onReset, onRefreshCatalogItem, onRefreshAllCatalogItems, refreshingPartId, onToast }: {
  build: BuildSelection;
  partMap: Map<string, Part>;
  accessoryMap: Map<string, AccessoryItem>;
  checking: boolean;
  checkError: string | null;
  hasLastResult: boolean;
  recommendationPreferences: RecommendationPreferences;
  onRecommendationPreferencesChange: (next: RecommendationPreferences) => void;
  onOpenPicker: (category: PartCategory) => void;
  onCheck: () => void;
  onExportBuild: () => void;
  onImportBuild: (raw: string) => void;
  onReset: () => void;
  onRefreshCatalogItem?: (target: RefreshTarget) => void;
  onRefreshAllCatalogItems?: (targets: RefreshTarget[]) => void;
  refreshingPartId: string | null;
  onToast: (message: string) => void;
}) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const preflight = buildPreflightFor(build, partMap, accessoryMap);
  const selectedCount = preflight.requiredSelectedCount;
  const progress = preflight.requiredTotal > 0 ? Math.round((selectedCount / preflight.requiredTotal) * 100) : 0;

  async function importBuildFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > LOCAL_IMPORT_MAX_BYTES) {
      onToast("견적 JSON 파일은 1MB 이하만 가져올 수 있습니다.");
      return;
    }
    try {
      onImportBuild(await file.text());
    } catch {
      onToast("견적 JSON 파일을 읽지 못했습니다.");
    }
  }

  return <section className="mobile-editor-surface" aria-label="모바일 견적 편집">
    <div className="mobile-editor-heading"><div><h1>견적 구성</h1></div></div>
    <div className="mobile-editor-tools"><input ref={importInputRef} type="file" accept=".json,application/json" aria-label="견적 JSON 파일 가져오기" onChange={(event) => void importBuildFile(event)} disabled={checking} /><button type="button" onClick={() => importInputRef.current?.click()} disabled={checking}><FiDatabase /> 가져오기</button><button type="button" onClick={onExportBuild} disabled={checking}><FiDownload /> 저장</button><button type="button" onClick={onReset} disabled={checking}><FiRefreshCw /> 초기화</button></div>
    <div className="mobile-editor-progress"><div><span>필수 부품</span><strong>{selectedCount} / {preflight.requiredTotal}</strong></div><div className="mobile-progress-track"><span style={{ width: `${progress}%` }} /></div></div>
    <section className="mobile-editor-list" aria-label="부품 선택 목록"><div className="mobile-section-heading"><div><h2>부품 선택</h2></div></div><div className="mobile-editor-rows">{PART_CATEGORIES.map((category) => { const categoryMeta = CATEGORY_META[category]; const selections = selectionList(build, category); const boxedCooler = category === "cooler" && build.cpu ? partMap.get(build.cpu.partId)?.specs.coolerIncluded === true : false; const chosen = selections.length > 0 || boxedCooler; const summary = selections.length === 0 ? boxedCooler ? "선택한 CPU에 기본 포함" : categoryMeta.required ? "필수 부품을 선택해 주세요" : "선택 사항" : selections.map((selection) => `${partMap.get(selection.partId)?.name ?? selection.partId}${selection.quantity > 1 ? ` ×${selection.quantity}` : ""}`).join(", "); const RowIcon = categoryMeta.Icon; return <button className={`mobile-editor-row ${chosen ? "chosen" : ""}`} type="button" key={category} onClick={() => onOpenPicker(category)}><span className="mobile-editor-row-icon"><RowIcon /></span><span className="mobile-editor-row-copy"><strong>{categoryMeta.label}{categoryMeta.required && <em>필수</em>}</strong><small>{summary}</small></span>{!chosen && <span className={`mobile-editor-row-state ${categoryMeta.required ? "required" : "optional"}`}>{categoryMeta.required ? "필수" : "선택"}</span>}<FiArrowRight className="mobile-editor-row-arrow" /></button>; })}</div></section>
    <details className="mobile-editor-advanced"><summary><span><FiActivity /> 추천 조건/가격/부품 정보</span></summary><div className="mobile-editor-advanced-content"><RecommendationControls preferences={recommendationPreferences} onChange={onRecommendationPreferencesChange} disabled={checking} /><BuildPriceSummaryPanel snapshot={buildPriceSnapshotFor(build, partMap, accessoryMap)} budgetWon={recommendationPreferences.budgetWon} unknownItems={unknownPriceItemsFor(build, partMap, accessoryMap)} onRefresh={onRefreshCatalogItem} refreshingItemId={refreshingPartId} /><BuildPreflightPanel preflight={preflight} onRefresh={onRefreshCatalogItem} onRefreshAll={onRefreshAllCatalogItems} refreshingPartId={refreshingPartId} /></div></details>
    {checkError && <RequestErrorNotice message={checkError} onRetry={onCheck} retrying={checking} hasLastResult={hasLastResult} />}
    <div className="mobile-editor-submit"><button className="mobile-primary-action" type="button" onClick={onCheck} disabled={checking || preflight.status !== "ready"}>{checking ? <><FiLoader className="spin" /><span>호환 확인 중...</span></> : <><FiSearch /><span>견적 완성하기</span><FiArrowRight /></>}</button></div>
  </section>;
}

export function UpgradeEntryBanner() {
  return <section className="upgrade-entry-banner" data-testid="upgrade-entry-banner" aria-label="업그레이드 진입 안내">
    <div className="upgrade-entry-banner-copy"><h2>현재 PC 업그레이드</h2><div className="upgrade-entry-banner-steps"><span><b>1</b>현재 부품 선택</span><span><b>2</b>호환 결과</span><span><b>3</b>업그레이드 비교</span></div></div>
  </section>;
}

export function EditorView({
  build,
  setBuild,
  partMap,
  accessoryMap,
  meta,
  checking,
  checkError,
  hasLastResult,
  upgradeEntry,
  recommendationPreferences,
  changeHistory,
  onRecommendationPreferencesChange,
  onRestoreChange,
  onOpenPicker,
  onChangeAccessoryQuantity,
  onChangeAccessoryTarget,
  onChangeAccessoryHubTarget,
  onChangeRgbController,
  onRemoveAccessory,
  onCheck,
  onExportBuild,
  onImportBuild,
  onToast,
  onRefreshCatalogItem,
  onRefreshAllCatalogItems,
  refreshingPartId,
  onReset,
  onBack
}: {
  build: BuildSelection;
  setBuild: React.Dispatch<React.SetStateAction<BuildSelection>>;
  partMap: Map<string, Part>;
  accessoryMap: Map<string, AccessoryItem>;
  meta: ServiceMeta | null;
  checking: boolean;
  checkError: string | null;
  hasLastResult: boolean;
  upgradeEntry: boolean;
  recommendationPreferences: RecommendationPreferences;
  changeHistory: BuildHistoryEntry[];
  onRecommendationPreferencesChange: (next: RecommendationPreferences) => void;
  onRestoreChange: (entry: BuildHistoryEntry) => void;
  onOpenPicker: (category: PartCategory) => void;
  onChangeAccessoryQuantity: (index: number, quantity: number) => void;
  onChangeAccessoryTarget: (index: number, targetPartId: string | undefined) => void;
  onChangeAccessoryHubTarget: (index: number, targetAccessoryId: string | undefined) => void;
  onChangeRgbController: (targetAccessoryId: string | undefined) => void;
  onRemoveAccessory: (index: number) => void;
  onCheck: () => void;
  onExportBuild: () => void;
  onImportBuild: (raw: string) => void;
  onToast: (message: string) => void;
  onRefreshCatalogItem: (target: RefreshTarget) => void;
  onRefreshAllCatalogItems: (targets: RefreshTarget[]) => void;
  refreshingPartId: string | null;
  onReset: () => void;
  onBack: () => void;
}) {
  const preflight = buildPreflightFor(build, partMap, accessoryMap);
  const buildImportInputRef = useRef<HTMLInputElement>(null);
  async function importBuildFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > LOCAL_IMPORT_MAX_BYTES) {
      onToast("견적 JSON 파일은 1MB 이하만 가져올 수 있습니다.");
      return;
    }
    try {
      onImportBuild(await file.text());
    } catch {
      onToast("견적 JSON 파일을 읽지 못했습니다.");
    }
  }
  const requiredCount = preflight.requiredTotal;
  const selectedCount = preflight.requiredSelectedCount;
  const selectedCategories = PART_CATEGORIES.map((category) => {
    const selections = selectionList(build, category);
    const boxedCooler = category === "cooler" && build.cpu ? partMap.get(build.cpu.partId)?.specs.coolerIncluded === true : false;
    return { category, selections, boxedCooler };
  }).filter(({ selections, boxedCooler }) => selections.length > 0 || boxedCooler);
  const editorSelections = PART_CATEGORIES.flatMap((category) => selectionList(build, category));
  const editorPartsTotal = editorSelections.reduce((total, selection) => { const price = partMap.get(selection.partId)?.priceWon; return isKnownPrice(price) ? total + price * selection.quantity : total; }, 0);
  const editorUnpricedCount = editorSelections.filter((selection) => !isKnownPrice(partMap.get(selection.partId)?.priceWon)).length;
  return (
    <div className="workspace-page">
      {upgradeEntry && <UpgradeEntryBanner />}
      <MobileEditorSurface build={build} partMap={partMap} accessoryMap={accessoryMap} checking={checking} checkError={checkError} hasLastResult={hasLastResult} recommendationPreferences={recommendationPreferences} onRecommendationPreferencesChange={onRecommendationPreferencesChange} onOpenPicker={onOpenPicker} onCheck={onCheck} onExportBuild={onExportBuild} onImportBuild={onImportBuild} onReset={onReset} onRefreshCatalogItem={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true ? onRefreshCatalogItem : undefined} onRefreshAllCatalogItems={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true ? onRefreshAllCatalogItems : undefined} refreshingPartId={refreshingPartId} onToast={onToast} />
      <div className="desktop-editor-surface">
      <div className="workspace-heading">
        <div><button className="back-link" onClick={onBack}><FiArrowLeft /> 홈으로</button><h1>내 견적 구성</h1></div>
        <div className="build-editor-actions"><input ref={buildImportInputRef} className="build-transfer-input" type="file" accept=".json,application/json" aria-label="견적 JSON 파일 가져오기" onChange={(event) => void importBuildFile(event)} disabled={checking} /><button className="button button-light" type="button" onClick={() => buildImportInputRef.current?.click()} disabled={checking}><FiDatabase /> 가져오기</button><button className="button button-light" type="button" onClick={onExportBuild} disabled={checking}><FiDownload /> 내보내기</button><button className="button button-ghost" type="button" onClick={onReset} disabled={checking}><FiRefreshCw /> 초기화</button></div>
      </div>
      <div className="progress-strip"><div><span className="progress-label">필수 부품 선택</span><strong>{selectedCount} / {requiredCount}</strong></div><div className="progress-track"><span style={{ width: `${(selectedCount / requiredCount) * 100}%` }} /></div></div>
      {checking && <Suspense fallback={<div className="compatibility-check-progress" data-testid="compatibility-check-progress" role="status"><FiLoader className="spin" /> 호환 결과를 준비하고 있어요...</div>}><LazyCompatibilityCheckProgress /></Suspense>}
      <div className="editor-layout">
        <section className="component-list">
          <div className="section-title-row"><div><h2>부품 선택</h2></div></div>
          {PART_CATEGORIES.map((category) => (
            <ComponentCard key={category} category={category} build={build} setBuild={setBuild} partMap={partMap} onOpenPicker={onOpenPicker} />
          ))}
          <M2SlotSelectionEditor build={build} setBuild={setBuild} partMap={partMap} />
          <Suspense fallback={<div className="accessory-cart-panel loading" aria-label="주변 부품 목록 로딩" role="status">추가한 주변 부품을 준비하는 중...</div>}><LazyAccessoryCartPanel selections={accessorySelections(build)} accessoryMap={accessoryMap} partMap={partMap} ssdSelections={build.ssd} onChangeQuantity={onChangeAccessoryQuantity} onChangeTarget={onChangeAccessoryTarget} onChangeHubTarget={onChangeAccessoryHubTarget} onChangeRgbController={onChangeRgbController} rgbControllerAccessoryId={build.rgbControllerAccessoryId} rgbDeviceCount={build.case ? partMap.get(build.case.partId)?.specs.rgbDeviceCount : undefined} onRemove={onRemoveAccessory} AccessoryVisual={AccessoryVisual} /></Suspense>
          <ChangeHistoryPanel entries={changeHistory} onRestore={onRestoreChange} restoring={checking} />
        </section>
        <aside className="summary-sidebar">
          <div className="sticky-summary build-editor-summary">
            <div className="summary-header"><h2>핵심 부품</h2><span className="build-editor-summary-count">{selectedCategories.length}종</span></div>
            <div className="build-editor-selected-list" aria-label="선택한 핵심 부품 목록">{selectedCategories.length > 0 ? selectedCategories.map(({ category, selections, boxedCooler }) => { const lineTotal = selections.reduce((total, selection) => { const price = partMap.get(selection.partId)?.priceWon; return isKnownPrice(price) ? total + price * selection.quantity : total; }, 0); return <div className="build-editor-selected-row" key={category}><span>{CATEGORY_LABELS[category]}</span><strong>{selections.length > 0 ? selections.map((selection) => `${partMap.get(selection.partId)?.name ?? "부품 정보 없음"}${selection.quantity > 1 ? ` ×${selection.quantity}` : ""}`).join(", ") : boxedCooler ? "CPU에 기본 포함" : ""}</strong><em>{lineTotal > 0 ? lineTotal.toLocaleString("ko-KR") : boxedCooler && selections.length === 0 ? "포함" : "-"}</em></div>; }) : <p>부품을 선택하면 여기에 표시됩니다.</p>}</div>
            {selectedCategories.length > 0 && <div className="build-editor-total" data-testid="build-editor-total"><span>부품 합계</span><strong>{editorPartsTotal.toLocaleString("ko-KR")}<small>원</small></strong>{editorUnpricedCount > 0 && <small className="build-editor-total-note">가격 정보 없는 부품 {editorUnpricedCount}개 제외</small>}</div>}
            <div className="summary-divider" />
            <div className="graphics-mode"><div><span className="mini-label">그래픽 출력</span><strong>{build.gpu ? "외장 그래픽카드" : build.useIntegratedGraphics ? "CPU 내장 그래픽" : "선택 필요"}</strong></div><FiMonitor /></div>
            <details className="desktop-summary-details">
              <summary><span><FiActivity /> 추천/가격/부품 정보</span><FiChevronDown /></summary>
              <div className="desktop-summary-details-body">
                <RecommendationControls preferences={recommendationPreferences} onChange={onRecommendationPreferencesChange} disabled={checking} />
                <BuildPriceSummaryPanel snapshot={buildPriceSnapshotFor(build, partMap, accessoryMap)} budgetWon={recommendationPreferences.budgetWon} unknownItems={unknownPriceItemsFor(build, partMap, accessoryMap)} onRefresh={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true ? onRefreshCatalogItem : undefined} refreshingItemId={refreshingPartId} />
                <BuildPreflightPanel preflight={preflight} onRefresh={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true ? onRefreshCatalogItem : undefined} onRefreshAll={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true ? onRefreshAllCatalogItems : undefined} refreshingPartId={refreshingPartId} />
              </div>
            </details>
            <button className="button button-primary full-width" onClick={onCheck} disabled={checking}>{checking ? <><FiLoader className="spin" /> 호환 확인 중...</> : <><FiActivity /> 견적 완성하기</>}</button>
            {checkError && <RequestErrorNotice message={checkError} onRetry={onCheck} retrying={checking} hasLastResult={hasLastResult} />}
          </div>
        </aside>
      </div>
      </div>
    </div>
  );
}

export function BuildPreflightPanel({ preflight, onRefresh, onRefreshAll, refreshingPartId }: { preflight: BuildPreflight; onRefresh?: (target: RefreshTarget) => void; onRefreshAll?: (targets: RefreshTarget[]) => void; refreshingPartId: string | null }) {
  const statusCopy: Record<BuildPreflight["status"], string> = {
    ready: "견적 준비 완료",
    needs_selection: "필수 부품 선택 필요",
    needs_data_review: "부품 정보가 부족해요"
  };
  const issueKindCopy: Record<BuildPreflight["issues"][number]["kind"], string> = {
    selection: "선택",
    catalog: "부품",
    data: "사양",
    price: "가격"
  };
  return <section className={`build-preflight ${preflight.status}`} aria-label="견적에 필요한 부품 정보">
    <div className="build-preflight-heading"><div><strong>부품 정보</strong></div><div className="build-preflight-heading-actions"><span className="build-preflight-status">{statusCopy[preflight.status]}</span>{onRefreshAll && preflight.refreshTargets.length > 0 && <button className="text-button build-preflight-refresh-all" type="button" onClick={() => onRefreshAll(preflight.refreshTargets)} disabled={refreshingPartId !== null}>{refreshingPartId !== null ? <><FiLoader className="spin" /> 불러오는 중...</> : <><FiRefreshCw /> 가격/사양 새로 불러오기 {preflight.refreshTargets.length}개</>}</button>}</div></div>
    <div className="build-preflight-stats"><div><span>필수 선택</span><strong>{preflight.requiredSelectedCount} / {preflight.requiredTotal}</strong></div><div><span>선택 부품</span><strong>{preflight.selectedPartCount + preflight.selectedAccessoryCount}개</strong></div><div><span>사양 정보 부족</span><strong>{preflight.dataReviewCount}개</strong></div><div><span>가격 없는 부품</span><strong>{preflight.unpricedCount}개</strong></div></div>
    {preflight.issues.length > 0 ? <div className="build-preflight-issues">{preflight.issues.slice(0, 4).map((issue) => <div className="build-preflight-issue" key={issue.id}><span>{issueKindCopy[issue.kind]}</span><div><strong>{issue.label}</strong><small>{issue.message}</small></div>{onRefresh && issue.target && <button className="text-button build-preflight-refresh" type="button" onClick={() => onRefresh(issue.target!)} disabled={refreshingPartId !== null}>{refreshingPartId === issue.target.id ? <><FiLoader className="spin" /> 불러오는 중...</> : <><FiRefreshCw /> 가격/사양 업데이트</>}</button>}</div>)}</div> : <p className="build-preflight-clear"><FiCheckCircle /> 선택한 부품 정보를 불러왔어요.</p>}
  </section>;
}

// Up/downgrade needs the neighbours of a selected part, which the bootstrap list may not hold.
const categoryStepPartsCache = new Map<PartCategory, Promise<Part[]>>();
function categoryStepParts(category: PartCategory) {
  let pending = categoryStepPartsCache.get(category);
  if (!pending) {
    // Both ends of the price range, so the top models are reachable in large categories.
    const page = (sort: string) => api<{ items: Part[] }>(`/api/parts?category=${category}&sort=${sort}&priceStatus=known&limit=500`, { retry: 1 }).then((payload) => payload.items);
    pending = Promise.all([page("price_asc"), page("price_desc")]).then(([low, high]) => [...low, ...high]).catch(() => {
      categoryStepPartsCache.delete(category);
      return [];
    });
    categoryStepPartsCache.set(category, pending);
  }
  return pending;
}

/** Overrides the client-side tier step for one line, e.g. with an engine-aware rebuild. */
export type PartStepOverride = { target?: Part; apply?: () => void; reason?: string };

export function ComponentCard({ category, build, setBuild, partMap, onOpenPicker, stepOverride }: { category: PartCategory; build: BuildSelection; setBuild: React.Dispatch<React.SetStateAction<BuildSelection>>; partMap: Map<string, Part>; onOpenPicker: (category: PartCategory) => void; stepOverride?: (category: PartCategory, index: number, direction: "up" | "down") => PartStepOverride | undefined }) {
  const meta = CATEGORY_META[category];
  const selections = selectionList(build, category);
  const Icon = meta.Icon;
  const boxedCooler = category === "cooler" && build.cpu ? partMap.get(build.cpu.partId)?.specs.coolerIncluded === true : false;
  const [expandedPartId, setExpandedPartId] = useState<string | null>(null);
  const [categoryParts, setCategoryParts] = useState<Part[]>([]);
  const hasSelection = selections.length > 0;
  useEffect(() => {
    if (!hasSelection) return undefined;
    let active = true;
    void categoryStepParts(category).then((items) => { if (active) setCategoryParts(items); });
    return () => { active = false; };
  }, [category, hasSelection]);
  const parts = useMemo(() => {
    const merged = new Map(partMap);
    for (const part of categoryParts) if (!merged.has(part.id)) merged.set(part.id, part);
    return [...merged.values()];
  }, [partMap, categoryParts]);
  return (
    <article className={selections.length > 0 || boxedCooler ? "component-card selected" : "component-card"}>
      <div className="component-card-top"><div className="component-heading"><span className="component-icon"><Icon /></span><div><div className="component-label-row"><h3>{meta.label}</h3>{meta.required && !boxedCooler ? <span className="required-badge">필수</span> : <span className="optional-badge">선택</span>}</div><p>{meta.helper}</p></div></div><span className={selections.length > 0 || boxedCooler ? "selection-state selected-state" : "selection-state"}>{selections.length > 0 ? <FiCheck /> : boxedCooler ? <><FiCheck /> CPU 기본 포함</> : "미선택"}</span></div>
      <div className="component-card-body">
        {selections.length === 0 ? boxedCooler ? <div className="included-selection"><FiCheck /><span>선택한 CPU에 기본 쿨러가 포함되어 있습니다.</span><button className="text-button" onClick={() => onOpenPicker(category)}>별도 쿨러 선택 <FiPlus /></button></div> : <div className="empty-selection"><span>선택된 부품이 없습니다.</span><button className="button button-small button-light" onClick={() => onOpenPicker(category)}><FiPlus /> {meta.multiple ? "부품 추가" : "부품 선택"}</button></div> : <div className="selected-lines">{selections.map((selection, index) => { const part = partMap.get(selection.partId); const expanded = expandedPartId === selection.partId; const quantityLabel = category === "memory" && (part?.specs.memoryModuleCountPerKit ?? 1) > 1 ? "킷 수량" : "수량"; const unitPrice = isKnownPrice(part?.priceWon) ? part!.priceWon! : undefined; const steps = part ? { down: partStepFor(parts, build, part, "down"), up: partStepFor(parts, build, part, "up") } : { down: undefined, up: undefined }; const setQuantity = (quantity: number) => setBuild((current) => updateQuantity(current, category, index, Math.min(99, Math.max(1, quantity)))); return <div className={expanded ? "selected-line expanded" : "selected-line"} key={`${selection.partId}-${index}`}><div className="selected-line-main">{part && <span className="selected-line-thumb" aria-hidden="true"><PartVisual part={part} /></span>}<div className="selected-line-info"><strong>{part?.name ?? selection.partId}</strong><span>{partSummary(part)}</span>{part && <button className="text-button part-detail-toggle" type="button" aria-expanded={expanded} onClick={() => setExpandedPartId(expanded ? null : selection.partId)}>{expanded ? "상세 스펙 닫기" : "상세 스펙 보기"} <FiChevronDown /></button>}</div><div className="selected-line-price" aria-label={`${meta.label} 가격`}><span>{unitPrice !== undefined ? `단가 ${unitPrice.toLocaleString("ko-KR")}원` : "가격 정보 없음"}</span><b>{unitPrice !== undefined ? `${(unitPrice * selection.quantity).toLocaleString("ko-KR")}원` : "-"}</b></div></div><div className="selected-line-controls">{part && <div className="part-step" role="group" aria-label={`${meta.label} 등급 조정`}>{(["down", "up"] as const).map((direction) => { const override = stepOverride?.(category, index, direction); const target = override ? override.target : steps[direction]; const delta = target && unitPrice !== undefined && isKnownPrice(target.priceWon) ? target.priceWon - unitPrice : undefined; return <button key={direction} type="button" className={`part-step-button ${direction}`} disabled={override ? !override.apply : !target} onClick={() => override ? override.apply?.() : target && setBuild((current) => replaceSelectionAt(current, category, index, target.id))} title={override?.reason ?? (target ? `${target.name}로 변경` : direction === "up" ? "더 높은 단계 부품이 없어요" : "더 낮은 단계 부품이 없어요")}>{direction === "up" ? <FiChevronUp aria-hidden="true" /> : <FiChevronDown aria-hidden="true" />}<span>{direction === "up" ? "업그레이드" : "다운그레이드"}</span>{delta !== undefined && <small>{delta > 0 ? "+" : "−"}{Math.abs(delta).toLocaleString("ko-KR")}</small>}</button>; })}</div>}{/* CPU·메인보드처럼 한 개만 쓰는 부품은 수량 조절을 숨긴다(이미 2개 이상이면 줄일 수 있게 남긴다). */}{(meta.multiple || selection.quantity > 1) && <label className="quantity-control"><span>{quantityLabel}</span><span className="quantity-stepper"><button type="button" onClick={() => setQuantity(selection.quantity - 1)} disabled={selection.quantity <= 1} aria-label={`${meta.label} ${quantityLabel} 줄이기`}><FiMinus /></button><input type="number" inputMode="numeric" min="1" max="99" value={selection.quantity} onChange={(event) => setBuild((current) => updateQuantity(current, category, index, Number(event.target.value)))} aria-label={`${meta.label} ${quantityLabel}`} /><button type="button" onClick={() => setQuantity(selection.quantity + 1)} disabled={selection.quantity >= 99} aria-label={`${meta.label} ${quantityLabel} 늘리기`}><FiPlus /></button></span></label>}{!meta.multiple && <button className="button button-small button-light part-change-button" type="button" onClick={() => onOpenPicker(category)}><FiRepeat aria-hidden="true" /> <span className="visually-hidden">다른 부품으로 </span>변경</button>}<button className="icon-button danger-button" onClick={() => setBuild((current) => removeSelection(current, category, index))} aria-label={`${part?.name ?? meta.label} 삭제`}><FiTrash2 /></button></div>{part && expanded && <PartEvidence part={part} />}</div>; })}{meta.multiple && <button className="text-button" onClick={() => onOpenPicker(category)}><FiPlus /> 다른 부품 추가</button>}</div>}
        {category === "gpu" && <label className={build.gpu ? "graphics-toggle disabled" : "graphics-toggle"}><input type="checkbox" checked={build.useIntegratedGraphics} disabled={Boolean(build.gpu)} onChange={(event) => setBuild((current) => ({ ...current, useIntegratedGraphics: event.target.checked }))} /><span className="toggle-ui" /><span><strong>CPU 내장 그래픽만 사용</strong><small>{build.gpu ? "외장 그래픽카드가 선택되어 있습니다." : "외장 그래픽카드 없이 화면을 출력합니다."}</small></span></label>}
      </div>
    </article>
  );
}

export function M2SlotSelectionEditor({ build, setBuild, partMap }: { build: BuildSelection; setBuild: React.Dispatch<React.SetStateAction<BuildSelection>>; partMap: Map<string, Part> }) {
  const motherboard = build.motherboard ? partMap.get(build.motherboard.partId) : undefined;
  const profiles = motherboard?.specs.m2SlotProfiles?.slice().sort((left, right) => left.slotId.localeCompare(right.slotId)) ?? [];
  const selectedM2Parts = [...new Map(
    build.ssd
      .map((selection) => ({ selection, part: partMap.get(selection.partId) }))
      .filter(({ part }) => part?.specs.formFactor?.toLowerCase().includes("m.2"))
      .map(({ selection, part }) => [part!.id, { part: part!, quantity: selection.quantity }] as const)
  ).values()];
  if (!motherboard || profiles.length === 0 || selectedM2Parts.length === 0) return null;

  const selection = build.m2SlotSelection ?? {};
  const assignedSlotCount = Object.keys(selection).length;
  const m2UnitCount = selectedM2Parts.reduce((total, item) => total + item.quantity, 0);
  const interfaceLabel = (part: Part) => part.specs.interface ?? "인터페이스 확인";
  const capacityLabel = (part: Part) => part.specs.capacityGb !== undefined ? `${part.specs.capacityGb}GB` : "용량 확인";
  function updateSlot(slotId: string, partId: string) {
    setBuild((current) => {
      const nextSelection = { ...(current.m2SlotSelection ?? {}) };
      if (partId) nextSelection[slotId] = partId;
      else delete nextSelection[slotId];
      return {
        ...current,
        m2SlotSelection: Object.keys(nextSelection).length > 0 ? nextSelection : undefined
      };
    });
  }
  function useAutomaticPlacement() {
    setBuild((current) => {
      const next = { ...current };
      delete next.m2SlotSelection;
      return next;
    });
  }
  return <section className={assignedSlotCount > 0 ? "m2-selection-editor selected" : "m2-selection-editor"} aria-label="M.2 슬롯 배치 선택">
    <div className="m2-selection-heading"><div><p className="eyebrow">M.2 슬롯</p><h2>SSD 슬롯 배치</h2><p>{motherboard.name}의 M.2 슬롯에 SSD 연결 위치를 지정할 수 있어요.</p></div><span className="m2-selection-icon"><FiHardDrive /></span></div>
    <div className="m2-selection-toolbar"><span className={assignedSlotCount === m2UnitCount ? "m2-selection-count complete" : "m2-selection-count"}>{assignedSlotCount > 0 ? `수동 지정 ${assignedSlotCount} / ${m2UnitCount}개` : "자동 배치"}</span><button className="text-button" type="button" onClick={useAutomaticPlacement} disabled={assignedSlotCount === 0}><FiRefreshCw /> 자동 배치</button></div>
    <div className="m2-selection-list">{profiles.map((profile) => <label className="m2-selection-row" key={profile.slotId}><span className="m2-selection-slot">{profile.slotId}</span><span className="m2-selection-spec">{profile.interfaces?.join(" / ") ?? "인터페이스 확인"}{profile.pcieGeneration !== undefined ? ` / PCIe ${profile.pcieGeneration.toFixed(1)}` : " / 세대 확인"}{profile.connection === "cpu" ? " / CPU 직결" : profile.connection === "chipset" ? " / 칩셋" : " / 연결 확인"}</span><select aria-label={`${profile.slotId} SSD 배치`} value={selection[profile.slotId] ?? ""} onChange={(event) => updateSlot(profile.slotId, event.target.value)}><option value="">자동 배치</option>{selectedM2Parts.map(({ part, quantity }) => <option value={part.id} key={part.id}>{part.name} / {interfaceLabel(part)} / {capacityLabel(part)}{quantity > 1 ? ` ×${quantity}` : ""}</option>)}</select></label>)}</div>
    <p className="m2-selection-note"><FiInfo /> 모든 슬롯을 비워 두면 성능/연결 조건에 맞춰 자동으로 배치해요. 하나라도 직접 지정하면 선택한 M.2 SSD 수량만큼 슬롯을 모두 지정해야 하고, SSD 수량이나 메인보드를 바꾸면 안전을 위해 자동 배치로 돌아갑니다.</p>
  </section>;
}
