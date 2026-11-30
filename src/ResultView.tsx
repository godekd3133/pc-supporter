import "./result-page.css";
import { GamingTargetAssessmentPanel } from "./GamingTargetAssessmentPanel";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { FiActivity, FiAlertTriangle, FiArrowLeft, FiArrowRight, FiCheckCircle, FiCopy, FiCpu, FiDownload, FiEdit3, FiExternalLink, FiGitBranch, FiInfo, FiLoader, FiMoreHorizontal, FiMinus, FiPlus, FiPrinter, FiRefreshCw, FiSave, FiShare2, FiTool, FiTrash2, FiXCircle, FiZap } from "react-icons/fi";
import type { AccessoryItem, AccessorySelection, BuildGenerationRequest, BuildGenerationResult, BuildSelection, CompatibilityResult, Finding, Part, PartCategory, PartSelection, RecommendationPlan, RecommendationPreferences, SavedBuild, SavedBuildCheckSnapshot, SavedBuildPurchasePriceHistory, SavedBuildPurchaseProgress, SimilarityEvidence, UpgradeBudgetEvidence, UpgradeBundleRecommendation, UpgradeCompatibilityEvidence, UpgradeRecommendation } from "../shared/types";
import { CpuGpuBalanceRow, GeneratorBalanceControls } from "./GeneratorBalanceControls";
import type { BuildHistoryEntry } from "../shared/build-history";
import type { BuildTransferDiffRow } from "../shared/build-transfer-diff";
import type { SavedBuildVersionDelta } from "../shared/saved-build-version-delta";
import type { BuildPriceSnapshot } from "../shared/build-price-summary";
import type { FindingFilter } from "../shared/finding-filters";
import type { AssemblyVerificationSurfaceSummary } from "../shared/assembly-verification";
import type { PurchaseChecklistProgress } from "../shared/purchase-checklist";
import type { PurchaseListExecutionProgress } from "../shared/purchase-list-progress";
import type { PurchaseItemStatus } from "../shared/purchase-list-status";
import type { PurchaseListRow } from "../shared/purchase-list";
import type { PurchaseListWatchTarget } from "../shared/purchase-list-watch";
import type { CatalogRefreshReport } from "../shared/catalog-refresh-report";
import type { RefreshTarget } from "../shared/refresh-targets";
import type { AlternativeComparisonCandidate } from "../shared/alternative-comparison-export";
import type { ResultFindingSuggestion } from "./ResultFindings";
import type { CandidateApplicationEvidence } from "../shared/candidate-application";
import type { BuildChangeResultComparison } from "../shared/build-change-result";
import type { SavedBuildOrigin } from "../shared/saved-build-origin";
import { savedBuildOriginDetailFor, savedBuildOriginLabelFor } from "../shared/saved-build-origin";
import { BuildChangeResultSummary } from "./BuildChangeResultSummary";
import { BuildPriceTrendPanel } from "./BuildPriceTrendPanel";
import type { UpgradeBundleScenarioPreviewState } from "./UpgradeBundleScenarioPreview";
import { resultFindingRuleFromSearch, type ResultSection } from "./result-view-state";
import { ResultNextSteps } from "./ResultNextSteps";
import type { UnknownPriceItem } from "./BuildPriceSummary";
import { PartVisual } from "./part-visuals";
import { AccessoryRecommendationPanel, BuildHealthPanel, BuildScenarioPreviewPanel, BuildWatchlistPanel, CompatibilityMap, M2SlotAssignmentPanel, PerformanceIndexPanel, RepairPlanPanel, StaleResultView, UpgradeRecommendationDetail, UpgradeRecommendationPanel, upgradeBudgetText, upgradeCompatibilityStatus, upgradeCompatibilityText } from "./ResultPanels";
import { SavedBuildCheckTimeline } from "./SavedCheckTimeline";
import { api } from "./api";
import { applyCheckedPartPriceSnapshot, checkedPartPriceSnapshotFromUnknown } from "../shared/checked-part-price-snapshot";
import { isKnownPrice } from "../shared/types";
import { GENERATOR_VARIANTS_LOCAL_SHARES_STORAGE_KEY } from "../shared/generator-variants-local-share";
import { compatibilityDisplayStatusFor } from "../shared/compatibility-display-status";

type BuildScenarioPreviewState = {
  status: "loading" | "ready" | "error";
  title: string;
  summary: string;
  category: PartCategory;
  part: Part;
  quantity?: number;
  affectedPartIds: string[];
  nextBuild: BuildSelection;
  candidateEvidence?: CandidateApplicationEvidence;
  result?: CompatibilityResult;
  error?: string;
};

type AlternativeComparisonShareContext = {
  name?: string;
  category?: string;
  currentPartName?: string;
  currentPartSummary?: string;
  currentPartPrice?: string;
  catalogSnapshotAt?: string;
  engineVersion?: string;
};

type AlternativeComparisonShareResult = {
  id: string;
  url: string;
  ownerToken?: string;
  owned?: boolean;
  ownerManaged?: boolean;
  expiresAt?: string;
};

type AlternativeComparisonShareHandler = (candidates: AlternativeComparisonCandidate[], context?: AlternativeComparisonShareContext) => Promise<AlternativeComparisonShareResult | undefined>;
type AlternativeComparisonRevokeHandler = (share: AlternativeComparisonShareResult) => Promise<boolean>;

type ResultViewComponent = (props: any) => ReactNode;

export type ResultViewDependencies = {
  RequestErrorNotice: ResultViewComponent;
  LazyResultQuickNav: ResultViewComponent;
  LazySavedBuildRecheckDiffPanel: ResultViewComponent;
  LazyPurchaseReadinessPanel: ResultViewComponent;
  LazyBuildActionCenterPanel: ResultViewComponent;
  LazyAssemblyPlanPanel: ResultViewComponent;
  LazyUpgradeBundleScenarioPreviewPanel: ResultViewComponent;
  LazyPurchaseChecklistPanel: ResultViewComponent;
  LazyAssemblyVerificationPanel: ResultViewComponent;
  LazyRecommendationSearchNotice: ResultViewComponent;
  LazyBuildResourceSummaryPanel: ResultViewComponent;
  LazyBuildConnectivityPanel: ResultViewComponent;
  LazyGpuFitSummaryPanel: ResultViewComponent;
  LazyPurchaseListPanel: ResultViewComponent;
  LazyUpgradeBundlePanel: ResultViewComponent;
  LazyAccessoryCartPanel: ResultViewComponent;
  ResultFindingCard: ResultViewComponent;
  BuildPriceSummaryPanel: ResultViewComponent;
  RecommendationControls: ResultViewComponent;
  ChangeHistoryPanel: ResultViewComponent;
  AccessoryVisual: ResultViewComponent;
  PartEvidence: ResultViewComponent;
  CategoryIcon: ResultViewComponent;
  purchaseListRowsFor: (build: BuildSelection, partMap: Map<string, Part>, accessoryMap: Map<string, AccessoryItem>) => PurchaseListRow[];
  selectionList: (build: BuildSelection, category: PartCategory) => PartSelection[];
  accessorySelections: (build: BuildSelection) => AccessorySelection[];
  unknownPriceItemsFor: (build: BuildSelection, partMap: ReadonlyMap<string, Part>, accessoryMap: ReadonlyMap<string, AccessoryItem>) => UnknownPriceItem[];
  buildPriceSnapshotFor: (build: BuildSelection, partMap: ReadonlyMap<string, Part>, accessoryMap: ReadonlyMap<string, AccessoryItem>, extraParts?: Part[]) => BuildPriceSnapshot;
  upgradeBundlesFromPayload: (...args: any[]) => any;
  formatWon: (value: number | undefined) => string;
  formatPriceDelta: (value: number | undefined) => string;
  formatSignedPercent: (value: number) => string;
  formatSpecValue: (value: unknown) => string;
  partSummary: (part: Part | undefined) => string;
  similarityEvidenceText: (evidence?: SimilarityEvidence) => string;
  suggestionSpecRows: (part: Part) => Array<[string, unknown]>;
  resultFindingFilterFromSearch: (search: string) => FindingFilter;
  resultSectionFromHash: (hash: string) => ResultSection | undefined;
  resultSectionTargetIds: Record<ResultSection, string>;
  resultViewUrlFor: (pathname: string, search: string, filter: FindingFilter, section: ResultSection) => string;
  findingFilterCounts: (findings: Finding[]) => Record<FindingFilter, number>;
  filteredFindingsFor: (findings: Finding[], filter: FindingFilter) => Finding[];
  FINDING_FILTERS: readonly FindingFilter[];
  RULE_GUIDES: Readonly<Record<string, string>>;
  CATEGORY_LABELS: Readonly<Record<PartCategory, string>>;
  LISTING_TYPE_LABELS: Readonly<Record<string, string>>;
  PART_CATEGORIES: readonly PartCategory[];
};
const ADJUSTABLE_PART_CATEGORIES = ["cpu", "gpu", "motherboard", "cooler", "case", "psu", "memory", "ssd", "hdd"] as const;
export type ResultViewSavedVersionContext = { versionNumber: number; parentName?: string; derivedFromBuildId?: string; versionGroupId?: string; delta?: SavedBuildVersionDelta; selectionChanges?: Array<Pick<BuildTransferDiffRow, "label" | "before" | "after">> };
type ContextualProgress<T> = { contextKey: string; value: T };
export type ResultViewProps = { build: BuildSelection; result: CompatibilityResult | null; resultIsStale: boolean; savedCheckHistory: SavedBuildCheckSnapshot[] | null; changeHistory: BuildHistoryEntry[]; onRestoreChange: (entry: BuildHistoryEntry) => void; partMap: Map<string, Part>; accessoryMap: Map<string, AccessoryItem>; shareId: string | null; decisionNote?: string; origin?: SavedBuildOrigin; savedVersionContext?: ResultViewSavedVersionContext; onOpenHistory?: () => void; savedBuildCount?: number; onOpenWatchlist?: () => void; shareExpiresAt: string | null; shareOwnerToken?: string | null; shareOwnerTokenAvailable: boolean; recordingSavedCheck: boolean; revokingShare: boolean; checking: boolean; checkError: string | null; scenarioPreview: BuildScenarioPreviewState | null; buildChangeResultComparison?: BuildChangeResultComparison | null; onCopyBuildChangeResultComparison?: () => void; onDownloadBuildChangeResultComparison?: () => void; onSaveBuildChangeResultAsDecisionNote?: () => void; purchaseChecklistKey: string; upgradeBundleScenarioPreview: UpgradeBundleScenarioPreviewState | null; onPreviewSuggestion: (category: PartCategory, part: Part, quantity?: number, affectedPartIds?: string[], evidence?: CandidateApplicationEvidence) => void; onCompareSuggestions?: (suggestions: ResultFindingSuggestion[], affectedPartIds: string[]) => void; onDismissScenarioPreview: () => void; onDismissBuildChangeResultComparison?: () => void; onPreviewUpgradeBundle: (bundle: UpgradeBundleRecommendation) => void; onDismissUpgradeBundleScenarioPreview: () => void; onEdit: () => void; upgradeEntry?: boolean; onCloneSharedBuild: () => void; onStartNew?: () => void; onBack: () => void; onCheck: () => void; initialFindingRuleId?: string | null; onInitialFindingFocus?: () => void; onRecordSavedCheck?: () => void; onAssemblyVerificationSynced?: (saved: SavedBuild) => void; onPurchaseProgressSynced?: (progress?: SavedBuildPurchaseProgress) => void; onPurchasePriceHistorySynced?: (history?: SavedBuildPurchasePriceHistory) => void; onWatchEntry: (target: PurchaseListWatchTarget, targetPriceWon?: number) => boolean; isWatchedEntry: (target: Pick<PurchaseListWatchTarget, "kind" | "itemId">) => boolean; onRevokeShare: () => void; onSave: () => void; onCopyReport: () => void; onCopyResultLink: () => void; onDownloadReport: () => void; catalogRefreshReport?: CatalogRefreshReport | null; catalogRefreshAllowed?: boolean; onRefreshCatalogItem: (target: RefreshTarget) => void; onRefreshAll: (targets: RefreshTarget[]) => void; refreshingPartId: string | null; onOpenPicker: (category: PartCategory, findingRuleId?: string, findingTitle?: string, affectedPartIds?: string[]) => void; onApplySuggestion: (category: PartCategory, part: Part, quantity?: number, affectedPartIds?: string[], evidence?: CandidateApplicationEvidence) => void; onAdjustPart?: (category: PartCategory, direction: "upgrade" | "downgrade") => void; adjustingPartKey?: string | null; onApplyUpgradeBundle: (bundle: UpgradeBundleRecommendation) => void; onCopyPurchaseList: (checkedIds?: ReadonlySet<string>, rows?: PurchaseListRow[]) => void; onDownloadPurchaseList: (checkedIds?: ReadonlySet<string>, rows?: PurchaseListRow[]) => void; onOpenCatalogItem: (row: PurchaseListRow) => void; onApplyRepairPlan: (plan: RecommendationPlan) => void; onSavePlan: (build: BuildSelection, preferences: RecommendationPreferences, label: string, parentBuildId?: string) => void; onAddAccessory: (item: AccessoryItem) => void; onChangeAccessoryQuantity: (index: number, quantity: number) => void; onChangeAccessoryTarget: (index: number, targetPartId: string | undefined) => void; onChangeAccessoryHubTarget: (index: number, targetAccessoryId: string | undefined) => void; onChangeRgbController: (targetAccessoryId: string | undefined) => void; onRemoveAccessory: (index: number) => void; onToast: (message: string) => void; onShareComparison: AlternativeComparisonShareHandler; onRevokeComparison: AlternativeComparisonRevokeHandler; recommendationPreferences: RecommendationPreferences; onRecommendationPreferencesChange: (next: RecommendationPreferences) => void; onRecommendationPreferencesCommit: (next: RecommendationPreferences) => void
  generatedDraft?: BuildGenerationResult | null;
  onEditGamingConditions?: () => void;
  onAdjustGenerated?: (request: BuildGenerationRequest) => Promise<void>;
  generatedAdjusting?: boolean;
  dependencies: ResultViewDependencies;
};

function signedResultDelta(value: number | undefined) {
  if (value === undefined) return "정보 부족";
  return value === 0 ? "변화 없음" : `${value > 0 ? "+" : ""}${value}`;
}

function resultFindingChangeLabel(change: NonNullable<SavedBuildVersionDelta["findingChanges"]>[number]["change"]) {
  return change === "resolved" ? "해결" : change === "new" ? "신규" : change === "severity_changed" ? "중요도 변경" : "내용 변경";
}

function ResultVersionChangeDetails({ context, partMap, accessoryPurchaseRows, onFocusSection, onFocusAccessoryPurchase }: { context: ResultViewSavedVersionContext; partMap: ReadonlyMap<string, Part>; accessoryPurchaseRows: PurchaseListRow[]; onFocusSection: (targetId: string) => void; onFocusAccessoryPurchase: (accessoryId: string) => void }) {
  const coreFindingChanges = context.delta?.findingChanges ?? [];
  const accessoryFindingChanges = context.delta?.accessoryFindingChanges ?? [];
  return <section className="result-version-change-details" data-testid="result-version-change-details" aria-label="이전 저장본과 달라진 항목">
    <div className="result-version-change-column">
      <strong>변경된 구성</strong>
      {(context.selectionChanges?.length ?? 0) > 0 ? context.selectionChanges?.slice(0, 3).map((change) => <span key={change.label}><b>{change.label}</b>{change.before} → {change.after}</span>) : <span className="empty">구성 변화 없음</span>}
    </div>
    <div className="result-version-change-column">
      <strong>변경된 호환성 결과</strong>
      {coreFindingChanges.length > 0 ? coreFindingChanges.slice(0, 3).map((change) => <span key={`${change.change}-${change.title}`}><em className={change.change}>{resultFindingChangeLabel(change.change)}</em>{change.title}{change.affectedPartIds.length > 0 && <small>영향 부품 / {change.affectedPartIds.slice(0, 3).map((partId) => partMap.get(partId)?.name ?? partId).join(", ")}{change.affectedPartIds.length > 3 ? ` 외 ${change.affectedPartIds.length - 3}개` : ""}</small>}</span>) : accessoryFindingChanges.length === 0 && <span className="empty">변경 없음</span>}
      {accessoryFindingChanges.length > 0 && <div className="result-version-accessory-findings"><strong>주변 부품 결과</strong>{accessoryFindingChanges.slice(0, 3).map((change, index) => <span key={`${change.change}-${change.accessoryId}-${change.title}`}><em className={change.change}>{resultFindingChangeLabel(change.change)}</em>{change.title}<small>{change.accessoryName}{change.relatedPartIds.length > 0 ? ` / 연결 부품 ${change.relatedPartIds.slice(0, 3).map((partId) => partMap.get(partId)?.name ?? partId).join(", ")}` : ""}{accessoryPurchaseRows.some((row) => row.sourceId === change.accessoryId) ? " / 구매 목록 항목 확인 가능" : ""}</small><div className="result-version-accessory-actions"><button className="text-button" type="button" data-testid={`result-version-accessory-purchase-${change.accessoryId}-${index}`} onClick={() => onFocusAccessoryPurchase(change.accessoryId)}>구매 목록 보기 <FiExternalLink /></button><button className="text-button" type="button" data-testid={`result-version-accessory-connection-${change.accessoryId}-${index}`} onClick={() => onFocusSection("build-connectivity-panel")}>연결 자원 보기 <FiTool /></button></div></span>)}</div>}
    </div>
  </section>;
}

function UpgradeEntryResultSummary({ result, bundleCount }: { result: CompatibilityResult; bundleCount: number }) {
  const recommendationCount = result.upgradeRecommendations?.length ?? 0;
  const issueCount = result.blockerCount + result.warningCount + result.unknownCount;
  const issueText = result.blockerCount > 0
    ? `호환을 막는 문제 ${result.blockerCount}개를 먼저 해결해야 해요.`
    : issueCount > 0
      ? `현재 구성에서 확인할 항목 ${issueCount}개를 찾았어요.`
      : "현재 구성에서 호환 불가 항목을 찾지 못했어요.";
  const focusRecommendations = () => {
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>("[data-testid=upgrade-recommendation-panel]");
      revealResultTarget(target);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      target?.focus({ preventScroll: true });
    }, 0);
  };
  return <section className="upgrade-entry-result-summary" data-testid="upgrade-entry-result-summary" aria-label="업그레이드 안내">
    <div className="upgrade-entry-result-summary-heading"><div><h2>업그레이드 요약</h2><p>현재 구성의 호환 문제와 교체 후보를 확인하세요.</p></div><FiRefreshCw /></div>
    <div className="upgrade-entry-result-summary-steps"><div className={issueCount > 0 ? "review" : "done"}><span><FiAlertTriangle /></span><div><strong>현재 상태</strong><small>{issueText}</small></div><em>{issueCount > 0 ? "정보 부족" : "문제 없음"}</em></div><div className={recommendationCount > 0 ? "ready" : "empty"}><span><FiZap /></span><div><strong>교체 후보</strong><small>{recommendationCount > 0 ? `부품 단위 추천 ${recommendationCount}개${bundleCount > 0 ? ` / 조합 추천 ${bundleCount}개` : ""}` : "현재 부품 정보로 교체 후보를 찾지 못했어요."}</small></div><em>{recommendationCount > 0 ? "후보 확인" : "추천 없음"}</em></div><div className="next"><span><FiCheckCircle /></span><div><strong>원하는 부품 적용</strong><small>선택한 부품을 견적에 반영해요.</small></div></div></div>{recommendationCount > 0 && <button className="button button-secondary upgrade-entry-result-summary-cta" type="button" onClick={focusRecommendations}><FiArrowRight /> 업그레이드 후보 바로 보기</button>}<p className="upgrade-entry-result-summary-note"><FiInfo /> 선택한 부품과 가격을 확인해 주세요.</p>
  </section>;
}

export type ResultTab = "purchase" | "compatibility" | "assembly" | "upgrade" | "all";
const RESULT_TABS: Array<{ id: ResultTab; label: string }> = [
  { id: "purchase", label: "구매" },
  { id: "compatibility", label: "호환 상세" },
  { id: "assembly", label: "조립" },
  { id: "upgrade", label: "업그레이드" },
  { id: "all", label: "전체" }
];
/** 호환 문제가 있으면 호환 상세부터, 없으면 바로 구매 준비로 연다. */
export function defaultResultTabFor(result: Pick<CompatibilityResult, "blockerCount" | "warningCount" | "unknownCount">): ResultTab {
  return result.blockerCount + result.warningCount + result.unknownCount > 0 ? "compatibility" : "purchase";
}
let resultTabRevealer: ((tab: ResultTab) => void) | null = null;
/** 다른 탭에 숨은 대상으로 이동할 때 그 탭을 먼저 연다(바로 스크롤할 수 있게 동기 렌더). */
export function revealResultTarget(target: Element | null | undefined) {
  const panel = target?.closest<HTMLElement>("[data-result-tab-panel]");
  const tab = panel?.dataset.resultTabPanel as ResultTab | undefined;
  if (!panel?.hidden || !tab || !resultTabRevealer) return;
  const reveal = resultTabRevealer;
  flushSync(() => reveal(tab));
}

export function ResultView(props: ResultViewProps) {
  const { dependencies, ...view } = props;
  const { build, result, resultIsStale, savedCheckHistory, changeHistory, onRestoreChange, partMap: livePartMap, accessoryMap, shareId, decisionNote, origin, savedVersionContext, onOpenHistory, savedBuildCount, onOpenWatchlist, shareExpiresAt, shareOwnerToken, shareOwnerTokenAvailable, recordingSavedCheck, revokingShare, checking, checkError, scenarioPreview, buildChangeResultComparison, onCopyBuildChangeResultComparison, onDownloadBuildChangeResultComparison, onSaveBuildChangeResultAsDecisionNote, purchaseChecklistKey, upgradeBundleScenarioPreview, onPreviewSuggestion, onCompareSuggestions, onDismissScenarioPreview, onDismissBuildChangeResultComparison, onPreviewUpgradeBundle, onDismissUpgradeBundleScenarioPreview, onEdit, upgradeEntry, onCloneSharedBuild, onStartNew, onBack, onCheck, initialFindingRuleId, onInitialFindingFocus, onRecordSavedCheck, onAssemblyVerificationSynced, onPurchaseProgressSynced, onPurchasePriceHistorySynced, onWatchEntry, isWatchedEntry, onRevokeShare, onSave, onCopyReport, onCopyResultLink, onDownloadReport, catalogRefreshReport, catalogRefreshAllowed = true, onRefreshCatalogItem, onRefreshAll, refreshingPartId, onOpenPicker, onApplySuggestion, onAdjustPart, adjustingPartKey, generatedDraft: originalGeneratedDraft, onAdjustGenerated, generatedAdjusting = false, onApplyUpgradeBundle, onCopyPurchaseList, onDownloadPurchaseList, onOpenCatalogItem, onApplyRepairPlan, onSavePlan, onAddAccessory, onChangeAccessoryQuantity, onChangeAccessoryTarget, onChangeAccessoryHubTarget, onChangeRgbController, onRemoveAccessory, onToast, onShareComparison, onRevokeComparison, recommendationPreferences, onRecommendationPreferencesChange, onRecommendationPreferencesCommit } = view;
  const checkedPrices = useMemo(() => checkedPartPriceSnapshotFromUnknown(result?.partPriceSnapshot), [result?.partPriceSnapshot]);
  const partMap = useMemo(() => checkedPrices ? new Map(applyCheckedPartPriceSnapshot([...livePartMap.values()], checkedPrices).map((part) => [part.id, part])) : livePartMap, [livePartMap, checkedPrices]);
  const generatedDraft = useMemo(() => {
    if (!originalGeneratedDraft || !result || !checkedPrices) return originalGeneratedDraft;
    const pricesById = new Map(checkedPrices.map((entry) => [entry.partId, entry.priceWon]));
    if (originalGeneratedDraft.lines.some((line) => !isKnownPrice(pricesById.get(line.partId)))) return null;
    const lines = originalGeneratedDraft.lines.map((line) => ({ ...line, priceWon: pricesById.get(line.partId)! }));
    const totalPriceWon = lines.reduce((total, line) => total + line.priceWon * line.quantity, 0);
    return { ...originalGeneratedDraft, gamingSupportRequirements: result.gamingSupportRequirements ?? originalGeneratedDraft.gamingSupportRequirements, partTierSuitability: result.partTierSuitability ?? originalGeneratedDraft.partTierSuitability, lines, totalPriceWon, budgetDeltaWon: totalPriceWon - originalGeneratedDraft.budgetWon, withinBudget: totalPriceWon <= originalGeneratedDraft.budgetWon };
  }, [originalGeneratedDraft, result, checkedPrices]);
  const { RequestErrorNotice, LazyResultQuickNav, LazySavedBuildRecheckDiffPanel, LazyPurchaseReadinessPanel, LazyBuildActionCenterPanel, LazyAssemblyPlanPanel, LazyUpgradeBundleScenarioPreviewPanel, LazyPurchaseChecklistPanel, LazyAssemblyVerificationPanel, LazyRecommendationSearchNotice, LazyBuildResourceSummaryPanel, LazyBuildConnectivityPanel, LazyGpuFitSummaryPanel, LazyPurchaseListPanel, LazyUpgradeBundlePanel, LazyAccessoryCartPanel, ResultFindingCard, BuildPriceSummaryPanel, RecommendationControls, ChangeHistoryPanel, AccessoryVisual, PartEvidence, CategoryIcon, purchaseListRowsFor, selectionList, accessorySelections, unknownPriceItemsFor, buildPriceSnapshotFor, upgradeBundlesFromPayload, formatWon, formatPriceDelta, formatSignedPercent, formatSpecValue, partSummary, similarityEvidenceText, suggestionSpecRows, resultFindingFilterFromSearch, resultSectionFromHash, resultSectionTargetIds, resultViewUrlFor, findingFilterCounts, filteredFindingsFor, FINDING_FILTERS, RULE_GUIDES, CATEGORY_LABELS, LISTING_TYPE_LABELS, PART_CATEGORIES } = dependencies;

const [findingFilter, setFindingFilter] = useState<FindingFilter>(() => resultFindingFilterFromSearch(window.location.search));
const [purchaseChecklistProgressState, setPurchaseChecklistProgressState] = useState<ContextualProgress<PurchaseChecklistProgress> | null>(null);
const [purchaseListProgressState, setPurchaseListProgressState] = useState<ContextualProgress<PurchaseListExecutionProgress> | null>(null);
const [purchaseListFocusStatus, setPurchaseListFocusStatus] = useState<PurchaseItemStatus | null>(null);
const [purchaseFocusRowKey, setPurchaseFocusRowKey] = useState<string | undefined>(undefined);
  const [assemblyVerificationSummaryState, setAssemblyVerificationSummaryState] = useState<ContextualProgress<AssemblyVerificationSurfaceSummary> | null>(null);
const initialFindingFocusAckRef = useRef(onInitialFindingFocus);
initialFindingFocusAckRef.current = onInitialFindingFocus;
  const [originAvailability, setOriginAvailability] = useState<"none" | "checking" | "active" | "unavailable">("none");
  const originSourceShareId = origin?.kind === "shared_generator_variants" ? origin.sourceShareId : undefined;
const progressContextKey = JSON.stringify([purchaseChecklistKey, result?.checkedAt ?? null]);
const purchaseChecklistProgress = purchaseChecklistProgressState?.contextKey === progressContextKey ? purchaseChecklistProgressState.value : null;
const purchaseListProgress = purchaseListProgressState?.contextKey === progressContextKey ? purchaseListProgressState.value : null;
const assemblyVerificationSummary = assemblyVerificationSummaryState?.contextKey === progressContextKey ? assemblyVerificationSummaryState.value : null;
const onPurchaseChecklistProgressChange = useCallback((value: PurchaseChecklistProgress) => {
  setPurchaseChecklistProgressState({ contextKey: progressContextKey, value });
}, [progressContextKey]);
const onPurchaseListProgressChange = useCallback((progress: PurchaseListExecutionProgress) => {
  setPurchaseListProgressState({ contextKey: progressContextKey, value: progress });
}, [progressContextKey]);
const onAssemblyVerificationSummaryChange = useCallback((value: AssemblyVerificationSurfaceSummary) => {
  setAssemblyVerificationSummaryState({ contextKey: progressContextKey, value });
}, [progressContextKey]);
const savedVerificationHistory = useMemo(() => {
  const latestSnapshot = savedCheckHistory?.at(-1);
  return latestSnapshot?.assemblyVerificationHistory ?? (latestSnapshot?.assemblyVerification ? [latestSnapshot.assemblyVerification] : undefined);
}, [savedCheckHistory]);
useEffect(() => { setFindingFilter(resultFindingFilterFromSearch(window.location.search)); }, [result?.checkedAt]);
  useEffect(() => { setPurchaseListFocusStatus(null); }, [purchaseChecklistKey, result?.checkedAt]);
  useEffect(() => {
    if (!originSourceShareId) {
      setOriginAvailability("none");
      return;
    }
    let cancelled = false;
    const refresh = () => {
      setOriginAvailability("checking");
      void api(`/api/generator-variants/${encodeURIComponent(originSourceShareId)}`, { retry: 0 })
        .then(() => { if (!cancelled) setOriginAvailability("active"); })
        .catch(() => { if (!cancelled) setOriginAvailability("unavailable"); });
    };
    const onStorage = (event: StorageEvent) => { if (event.key === GENERATOR_VARIANTS_LOCAL_SHARES_STORAGE_KEY) refresh(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60_000);
    refresh();
    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
    };
  }, [originSourceShareId]);
const moreToolsRef = useRef<HTMLDetailsElement | null>(null);
const [resultTab, setResultTab] = useState<ResultTab>(() => result ? defaultResultTabFor(result) : "purchase");
useEffect(() => {
  resultTabRevealer = setResultTab;
  return () => { if (resultTabRevealer === setResultTab) resultTabRevealer = null; };
}, []);
useEffect(() => {
  const closeOnOutsidePointer = (event: PointerEvent) => {
    const details = moreToolsRef.current;
    if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
  };
  const closeOnEscape = (event: KeyboardEvent) => {
    const details = moreToolsRef.current;
    if (event.key === "Escape" && details?.open) details.open = false;
  };
  document.addEventListener("pointerdown", closeOnOutsidePointer);
  document.addEventListener("keydown", closeOnEscape);
  return () => {
    document.removeEventListener("pointerdown", closeOnOutsidePointer);
    document.removeEventListener("keydown", closeOnEscape);
  };
}, []);
useEffect(() => {
  if (!scenarioPreview) return;
  const timer = window.setTimeout(() => {
    const preview = document.querySelector<HTMLElement>('[data-testid="build-scenario-preview"]');
    revealResultTarget(preview);
    preview?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 0);
  return () => window.clearTimeout(timer);
}, [scenarioPreview?.title]);
useEffect(() => {
  if (!result || resultIsStale) return;
  const focusHashTarget = () => {
    const section = resultSectionFromHash(window.location.hash);
    const targetId = section ? resultSectionTargetIds[section] : undefined;
    const routeFindingRuleId = resultFindingRuleFromSearch(window.location.search);
    const requestedFindingMatchesCurrentResult = section === "findings"
      && Boolean(routeFindingRuleId)
      && result.findings.some((finding) => finding.ruleId === routeFindingRuleId);
    if (targetId && !requestedFindingMatchesCurrentResult) focusSection(targetId);
  };
  const onPopState = () => {
    setFindingFilter(resultFindingFilterFromSearch(window.location.search));
    focusHashTarget();
  };
  window.addEventListener("popstate", onPopState);
  focusHashTarget();
  return () => window.removeEventListener("popstate", onPopState);
}, [initialFindingRuleId, result, resultIsStale]);
useEffect(() => {
  if (!result || resultIsStale || !initialFindingRuleId) return;
  if (!result.findings.some((finding) => finding.ruleId === initialFindingRuleId)) {
    // The requested rule is absent from this result snapshot, so its card cannot mount.
    initialFindingFocusAckRef.current?.();
    return;
  }
  selectFindingFilter("all");
  const routePath = window.location.pathname;
  const routeSearch = new URLSearchParams(window.location.search);
  routeSearch.delete("finding");
  const routeContextSearch = routeSearch.toString();
  const routeHash = window.location.hash;
  const hasCurrentRouteIntent = () => {
    if (window.location.pathname !== routePath || window.location.hash !== routeHash) return false;
    const currentSearch = new URLSearchParams(window.location.search);
    currentSearch.delete("finding");
    return currentSearch.toString() === routeContextSearch;
  };
  return focusInitialFinding(initialFindingRuleId, hasCurrentRouteIntent, () => {
    if (hasCurrentRouteIntent()) initialFindingFocusAckRef.current?.();
  });
}, [initialFindingRuleId, result, resultIsStale]);
const findingCounts = result ? findingFilterCounts(result.findings) : { all: 0, blocker: 0, warning: 0, unknown: 0, info: 0 };
const visibleFindings = result ? filteredFindingsFor(result.findings, findingFilter) : [];
const findingFilterLabels: Record<FindingFilter, string> = { all: "전체", blocker: "호환 불가", warning: "주의", unknown: "정보 부족", info: "참고" };
function syncResultLocation(filter: FindingFilter, section: ResultSection) {
  const nextUrl = resultViewUrlFor(window.location.pathname, window.location.search, filter, section);
  const currentUrl = window.location.pathname + window.location.search + window.location.hash;
  if (currentUrl !== nextUrl) window.history.pushState(window.history.state, "", nextUrl);
}
function selectFindingFilter(filter: FindingFilter) {
  setFindingFilter(filter);
  syncResultLocation(filter, "findings");
}
function focusFindingFilter(filter: Exclude<FindingFilter, "all">) {
  selectFindingFilter(filter);
  focusSection("result-findings");
}
function focusFinding(ruleId: string) {
  selectFindingFilter("all");
  let attempts = 0;
  const focusTarget = () => {
    const target = document.getElementById(`finding-${ruleId}`);
    if (target) {
      revealResultTarget(target);
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
      return;
    }
    if (attempts >= 40) return;
    attempts += 1;
    window.setTimeout(focusTarget, 50);
  };
  window.setTimeout(focusTarget, 0);
}

function focusInitialFinding(ruleId: string, hasCurrentRouteIntent: () => boolean, onFocused: () => void) {
  let cancelled = false;
  let animationFrame = 0;
  let observer: MutationObserver | undefined;

  const cleanup = () => {
    if (cancelled) return;
    cancelled = true;
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    observer?.disconnect();
    document.removeEventListener("pointerdown", cancelForUserInput, true);
    document.removeEventListener("keydown", cancelForUserInput, true);
    document.removeEventListener("wheel", cancelForUserInput, true);
  };
  const cancelForUserInput = () => cleanup();
  const scheduleFocusAttempt = () => {
    if (cancelled || animationFrame) return;
    animationFrame = window.requestAnimationFrame(focusTarget);
  };
  const focusTarget = () => {
    animationFrame = 0;
    if (cancelled) return;
    if (!hasCurrentRouteIntent()) {
      cleanup();
      return;
    }

    const target = document.getElementById(`finding-${ruleId}`);
    if (target) {
      revealResultTarget(target);
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
      if (document.activeElement === target) {
        cleanup();
        onFocused();
        return;
      }
    }

    if (!observer) {
      const targetRoot = document.querySelector<HTMLElement>('[data-testid="result-findings"]') ?? document.body;
      observer = new MutationObserver(scheduleFocusAttempt);
      observer.observe(targetRoot, { childList: true, subtree: true });
    }
  };

  document.addEventListener("pointerdown", cancelForUserInput, true);
  document.addEventListener("keydown", cancelForUserInput, true);
  document.addEventListener("wheel", cancelForUserInput, true);
  focusTarget();
  return cleanup;
}
function focusResultSection(targetId: string) {
  const section = (Object.entries(resultSectionTargetIds).find(([, candidate]) => candidate === targetId)?.[0] ?? undefined) as ResultSection | undefined;
  if (section) syncResultLocation(findingFilter, section);
  focusSection(targetId);
}
function openAncestorDetails(target: HTMLElement) {
  let details = target.closest("details");
  while (details) {
    if (!details.open) details.open = true;
    details = details.parentElement?.closest("details") ?? null;
  }
}
function focusSection(targetId: string) {
  let attempts = 0;
  let timer: number | undefined;
  const focusTarget = () => {
    const target = document.querySelector<HTMLElement>(`[data-testid="${targetId}"]`);
    if (target) {
      openAncestorDetails(target);
      revealResultTarget(target);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      target.focus({ preventScroll: true });
      return;
    }
    if (attempts >= 40) return;
    attempts += 1;
    timer = window.setTimeout(focusTarget, 50);
  };
  timer = window.setTimeout(focusTarget, 0);
}
function focusAccessoryPurchase(accessoryId: string) {
  const rowIndex = accessoryPurchaseRows.findIndex((row) => row.sourceKind === "accessory" && row.sourceId === accessoryId);
  const purchaseRow = rowIndex >= 0 ? accessoryPurchaseRows[rowIndex] : undefined;
  setPurchaseFocusRowKey(purchaseRow?.id);
  focusResultSection("purchase-list-panel");
  if (rowIndex < 0) return;
  let attempts = 0;
  const focusTarget = () => {
    const target = [...document.querySelectorAll<HTMLElement>('[data-testid="purchase-list-row"]')].find((row) => row.dataset.purchaseRowKey === purchaseRow?.id) ?? [...document.querySelectorAll<HTMLElement>('[data-testid="purchase-list-row"]')].find((row) => row.querySelector("strong")?.textContent?.trim() === purchaseRow?.name) ?? document.getElementById(`purchase-list-row-${rowIndex}`);
    if (target) {
      revealResultTarget(target);
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
      return;
    }
    if (attempts >= 40) return;
    attempts += 1;
    window.setTimeout(focusTarget, 50);
  };
  window.setTimeout(focusTarget, 0);
}
async function addAccessoryAndFocus(item: AccessoryItem) {
  try {
    // The app-level handler rechecks the build before the result view receives
    // the updated selection. Keep this component compatible with existing
    // void callbacks while still awaiting that runtime Promise when present.
    const pending = onAddAccessory(item) as unknown;
    if (pending && typeof (pending as PromiseLike<void>).then === "function") {
      await pending;
    }
  } finally {
    focusSection("accessory-cart-panel");
  }
}
function focusRepairPlans() {
  const repairPlans = document.querySelector<HTMLElement>(".repair-plan-panel");
  if (repairPlans) {
    openAncestorDetails(repairPlans);
    revealResultTarget(repairPlans);
    repairPlans.scrollIntoView({ behavior: "smooth", block: "start" });
    repairPlans.focus({ preventScroll: true });
    return;
  }
  onEdit();
}
if (!result) return <div className="empty-result"><FiActivity /><h1>호환 결과가 없어요.</h1><p>부품을 선택한 뒤 호환 결과를 확인해 주세요.</p><button className="button button-primary" onClick={onEdit}>견적 작성하기</button></div>;
if (resultIsStale) return <StaleResultView build={build} partMap={partMap} lastCheckedAt={result.checkedAt} checking={checking} checkError={checkError} entries={changeHistory} onRestore={onRestoreChange} onBack={onBack} onEdit={onEdit} onCheck={onCheck} />;
const displayStatus = compatibilityDisplayStatusFor(result);
const statusCopy = displayStatus === "incompatible"
  ? result.status === "incompatible" ? "호환되지 않는 부품이 있습니다." : "주변 부품의 호환 확인이 필요합니다."
  : displayStatus === "needs_review"
    ? result.status === "needs_review" ? "호환 여부를 확인하지 못한 부품이 있습니다." : "주변 부품 정보가 부족합니다."
    : result.warningCount > 0 ? "호환되지만 추가 확인 항목이 있습니다." : "모든 선택 부품이 호환됩니다.";
const statusDescription = displayStatus === "incompatible"
  ? result.status === "incompatible" ? "호환 불가 항목을 확인하세요." : "주변 부품의 장착 규격을 확인하세요."
  : displayStatus === "needs_review"
    ? result.status === "needs_review" ? "부품 사양이 부족해 호환 여부를 알 수 없어요." : "주변 부품의 규격과 수량을 확인해 주세요."
    : result.warningCount > 0 ? `구매 전에 확인할 항목이 ${result.warningCount}개 있습니다.` : "선택한 부품은 함께 사용할 수 있습니다.";
const coreTotalPriceWon = result.coreTotalPriceWon ?? Math.max(0, result.totalPriceWon - (result.accessoryTotalPriceWon ?? 0));
const corePriceComplete = result.corePriceComplete ?? result.priceComplete;
const accessoryTotalPriceWon = result.accessoryTotalPriceWon ?? 0;
const accessoryPriceComplete = result.accessoryPriceComplete ?? true;
const localPriceSnapshot = buildPriceSnapshotFor(build, partMap, accessoryMap);
const resultPriceSnapshot: BuildPriceSnapshot = {
  ...localPriceSnapshot,
  coreTotalPriceWon,
  corePriceComplete,
  accessoryTotalPriceWon,
  accessoryPriceComplete,
  totalPriceWon: result.totalPriceWon,
  priceComplete: result.priceComplete,
  unknownPriceCount: result.dataHealth?.unpricedCount ?? Math.max(localPriceSnapshot.unknownPriceCount, result.priceComplete ? 0 : 1)
};
const upgradeBundles = upgradeBundlesFromPayload(result.upgradeBundlePayload) ?? result.upgradeBundles;
const accessoryPurchaseRows = purchaseListRowsFor(build, partMap, accessoryMap).filter((row) => row.sourceKind === "accessory");
  const metricCards: Array<{ filter: Exclude<FindingFilter, "all">; tone: "danger" | "warning" | "unknown"; label: string; count: number }> = [
  { filter: "blocker", tone: "danger", label: "호환 불가", count: result.blockerCount },
  { filter: "warning", tone: "warning", label: "주의", count: result.warningCount },
  { filter: "unknown", tone: "unknown", label: "정보 부족", count: result.unknownCount }
];
// 상단 행동은 하나만: 호환 불가가 있으면 해결이 먼저, 공유 견적(남의 것)은 복제, 나머지는 저장.
const heroPrimaryAction = displayStatus === "incompatible" && result.blockerCount > 0
  ? <button className="button button-primary result-hero-action" type="button" data-testid="result-fix-primary" onClick={() => focusFindingFilter("blocker")}><FiAlertTriangle /> 호환 문제 해결하기</button>
  : shareId && !shareOwnerTokenAvailable
    ? <button className="button button-primary result-hero-action" type="button" onClick={onCloneSharedBuild}><FiCopy /> 내 견적으로 복제</button>
    : <button className="button button-primary result-hero-action result-save-primary" type="button" data-testid="result-save-primary" onClick={onSave}><FiSave /> 견적 저장·공유</button>;
const showTab = (tab: Exclude<ResultTab, "all">) => resultTab === "all" || resultTab === tab;
const selectResultTab = (tab: ResultTab) => {
  setResultTab(tab);
  window.requestAnimationFrame(() => document.querySelector<HTMLElement>(".result-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" }));
};
return (
  <div className="result-page">
    <div className="mobile-result-toolbar"><button className="mobile-result-back" type="button" onClick={onBack} aria-label="홈으로"><FiArrowLeft /></button><div><strong>호환 결과</strong></div><button className="mobile-result-share" type="button" onClick={onCopyResultLink} aria-label="견적 링크 복사"><FiShare2 /></button></div>
    <div className="result-toolbar">
      <button className="back-link" onClick={onBack}><FiArrowLeft /> 홈으로</button>
      <div className="result-actions">
        {onStartNew && <button className="button button-ghost" type="button" data-testid="result-new-build" onClick={onStartNew}><FiPlus /> 새 견적</button>}
        <button className="button button-secondary" data-testid={shareId && !shareOwnerTokenAvailable ? "shared-build-clone" : undefined} onClick={shareId && !shareOwnerTokenAvailable ? onCloneSharedBuild : onEdit}>{shareId && !shareOwnerTokenAvailable ? <><FiCopy /> 내 견적으로 복제</> : <><FiEdit3 /> 견적 수정</>}</button>
        <details className="result-more-tools" ref={moreToolsRef}>
          <summary><FiMoreHorizontal /> 더 보기</summary>
          <div onClick={() => { if (moreToolsRef.current) moreToolsRef.current.open = false; }}>
            {shareId && shareOwnerTokenAvailable && <button className="button button-light" type="button" onClick={onRevokeShare} disabled={revokingShare}>{revokingShare ? <><FiLoader className="spin" /> 취소 중...</> : <><FiTrash2 /> 공유 링크 취소</>}</button>}
            <button className="button button-light result-link-copy-button" type="button" onClick={onCopyResultLink}><FiShare2 /> 견적 링크 복사</button>
            <button className="button button-light" onClick={onCopyReport}><FiCopy /> 견적 정보 복사</button>
            <button className="button button-light" onClick={onDownloadReport}><FiDownload /> 내보내기</button>
            <button className="button button-light result-print-button" type="button" onClick={() => window.print()}><FiPrinter /> 인쇄/PDF</button>
          </div>
        </details>
      </div>
    </div>
    {checkError && <RequestErrorNotice message={checkError} onRetry={onCheck} retrying={checking} hasLastResult />}
    <section className={`result-hero ${displayStatus}`} data-testid="result-summary">
      <div className="result-hero-main"><span className="result-status-icon">{displayStatus === "compatible" ? <FiCheckCircle /> : displayStatus === "needs_review" ? <FiAlertTriangle /> : <FiXCircle />}</span><div><h1>{statusCopy}</h1><p>{statusDescription}</p>{decisionNote && <div className="result-decision-note" data-testid="result-decision-note"><FiInfo /><div><span>선택 메모</span><strong>{decisionNote}</strong></div></div>}</div></div>
      <div className="result-hero-summary">
        <div className="result-hero-total" data-testid="result-hero-total">
          <span>{resultPriceSnapshot.priceComplete ? "견적 합계" : "확인된 금액 합계"}</span>
          <strong>{resultPriceSnapshot.totalPriceWon > 0 ? formatWon(resultPriceSnapshot.totalPriceWon) : "가격 확인 필요"}</strong>
          {!resultPriceSnapshot.priceComplete && resultPriceSnapshot.totalPriceWon > 0 && <small>가격 미확인 {resultPriceSnapshot.unknownPriceCount}개 제외</small>}
        </div>
        {heroPrimaryAction}
      </div>
    </section>
    {savedVersionContext && <section className="result-version-context" data-testid="result-version-context" aria-label="저장 견적 버전 정보"><FiGitBranch /><div><span>저장 견적 버전</span><strong>v{savedVersionContext.versionNumber} / {savedVersionContext.parentName ? `${savedVersionContext.parentName}에서 파생` : "첫 저장 견적"}</strong></div>{onOpenHistory && <button className="text-button" type="button" data-testid="result-version-context-open-history" onClick={onOpenHistory}>버전 비교 열기 <FiExternalLink /></button>}</section>}
    {savedVersionContext?.delta && (() => { const delta = savedVersionContext.delta; const transition = delta.transition; return <section className={`result-version-delta ${transition?.direction ?? "unknown"}`} data-testid="result-version-delta" aria-label="이전 저장본과 비교"><div><span>이전 저장본과 비교</span><strong>{delta.selectionChangedCategoryCount > 0 ? `구성 ${delta.selectionChangedCategoryCount}개 범주 변경` : "구성 변화 없음"}{transition ? ` / 호환 불가 ${signedResultDelta(transition.blockerDelta)} / 주의 ${signedResultDelta(transition.warningDelta)} / 정보 부족 ${signedResultDelta(transition.unknownDelta)}` : " / 이전 결과 없음"}</strong><small>{transition?.priceDeltaWon !== undefined ? `금액 ${signedResultDelta(transition.priceDeltaWon)}원` : "금액 정보 없음"}{delta.resolvedFindingCount !== undefined ? ` / 항목 해결 ${delta.resolvedFindingCount} / 신규 ${delta.newFindingCount} / 변경 ${delta.changedFindingCount}` : ""}</small></div><FiActivity /></section>; })()}
    {savedVersionContext?.delta && <ResultVersionChangeDetails context={savedVersionContext} partMap={partMap} accessoryPurchaseRows={accessoryPurchaseRows} onFocusSection={focusResultSection} onFocusAccessoryPurchase={focusAccessoryPurchase} />}
    {upgradeEntry && <UpgradeEntryResultSummary result={result} bundleCount={upgradeBundles?.length ?? 0} />}
    <div className="mobile-result-metric-strip" aria-label="호환 결과 요약">{metricCards.map((metric) => <button className={`mobile-result-metric ${metric.tone}`} type="button" aria-label={`${metric.label} ${metric.count}개. 해당 상세 결과 보기`} aria-pressed={findingFilter === metric.filter} disabled={metric.count === 0} onClick={() => focusFindingFilter(metric.filter)} key={metric.filter}><span>{metric.label}</span><strong>{metric.count}</strong></button>)}</div>
    <div className="mobile-result-actions"><button className="mobile-secondary-action" type="button" onClick={onEdit}><FiEdit3 /><span>견적 수정하기</span><FiArrowRight className="mobile-result-action-arrow" /></button><details className="mobile-result-tools"><summary><FiShare2 /> 저장·내보내기</summary><div><button className="button button-light" type="button" onClick={onCopyReport}><FiCopy /> 견적 정보 복사</button><button className="button button-light" type="button" onClick={onDownloadReport}><FiDownload /> 내보내기</button><button className="button button-light result-print-button" type="button" onClick={() => window.print()}><FiPrinter /> 인쇄/PDF</button>{shareId && shareOwnerTokenAvailable && <button className="button button-light" type="button" onClick={onRevokeShare} disabled={revokingShare}>{revokingShare ? "취소 중..." : "공유 링크 취소"}</button>}</div></details></div>
    <div className="result-layout">
      <section className="findings-section">
        <div className="result-tabs" role="tablist" aria-label="결과 보기">{RESULT_TABS.map((tab) => <button className={resultTab === tab.id ? "result-tab selected" : "result-tab"} type="button" role="tab" id={`result-tab-${tab.id}`} aria-selected={resultTab === tab.id} aria-controls={tab.id === "all" ? undefined : `result-tab-panel-${tab.id}`} data-testid={`result-tab-${tab.id}`} onClick={() => selectResultTab(tab.id)} key={tab.id}>{tab.label}{tab.id === "compatibility" && result.blockerCount + result.warningCount + result.unknownCount > 0 && <b>{result.blockerCount + result.warningCount + result.unknownCount}</b>}</button>)}</div>
        <div className="result-tab-panel" role="tabpanel" id="result-tab-panel-compatibility" aria-labelledby="result-tab-compatibility" data-result-tab-panel="compatibility" hidden={!showTab("compatibility")}>
          <div className="result-metrics">{metricCards.map((metric) => <button className={`metric-card ${metric.tone}${findingFilter === metric.filter ? " selected" : ""}`} type="button" aria-label={`${metric.label} ${metric.count}개. 해당 상세 결과 보기`} aria-pressed={findingFilter === metric.filter} disabled={metric.count === 0} onClick={() => focusFindingFilter(metric.filter)} key={metric.filter}><span>{metric.label}</span><strong>{metric.count}</strong></button>)}</div>
          {result.findings.length === 0 ? <div className="success-empty" data-testid="result-findings" tabIndex={-1}><FiCheckCircle /><h2>호환 문제가 없어요.</h2><button className="button button-secondary" onClick={onEdit}>부품 구성 다시 보기</button></div> : <div className="findings-list" data-testid="result-findings" tabIndex={-1}><div className="section-title-row"><div><p className="eyebrow">호환 상세</p><h2>호환 결과 상세</h2></div><span className="muted-count">{visibleFindings.length} / {result.findings.length}개 항목</span></div><div className="finding-filter-controls" role="group" aria-label="호환 결과 필터">{FINDING_FILTERS.map((filter: FindingFilter) => <button className={findingFilter === filter ? "finding-filter-button selected" : "finding-filter-button"} type="button" aria-pressed={findingFilter === filter} disabled={filter !== "all" && findingCounts[filter] === 0} onClick={() => selectFindingFilter(filter)} key={filter}>{findingFilterLabels[filter]} <strong>{findingCounts[filter]}</strong></button>)}</div>{visibleFindings.length === 0 ? <div className="finding-filter-empty"><FiInfo /><span>선택한 중요도의 결과 항목이 없습니다.</span><button className="text-button" type="button" onClick={() => selectFindingFilter("all")}>전체 보기</button></div> : visibleFindings.map((finding: Finding) => <Suspense key={`${result.checkedAt}-${finding.id}`} fallback={<div className="finding-card-loading" aria-busy="true"><FiLoader className="spin" /> 결과 상세를 불러오는 중...</div>}><ResultFindingCard finding={finding} partMap={partMap} onOpenPicker={onOpenPicker} onEdit={onEdit} onApplySuggestion={onApplySuggestion} onPreviewSuggestion={onPreviewSuggestion} onCompareSuggestions={onCompareSuggestions} onFocusRepairPlans={focusRepairPlans} onToast={onToast} onShareComparison={onShareComparison} onRevokeComparison={onRevokeComparison} disabled={checking} ruleGuides={RULE_GUIDES} partSummary={partSummary} formatWon={formatWon} formatPriceDelta={formatPriceDelta} formatSignedPercent={formatSignedPercent} formatSpecValue={formatSpecValue} similarityEvidenceText={similarityEvidenceText} suggestionSpecRows={suggestionSpecRows} PartVisual={PartVisual} /></Suspense>)}</div>}
          {scenarioPreview && <BuildScenarioPreviewPanel preview={scenarioPreview} currentResult={result} onApply={() => onApplySuggestion(scenarioPreview.category, scenarioPreview.part, scenarioPreview.quantity, scenarioPreview.affectedPartIds, scenarioPreview.candidateEvidence)} onRetry={() => onPreviewSuggestion(scenarioPreview.category, scenarioPreview.part, scenarioPreview.quantity, scenarioPreview.affectedPartIds, scenarioPreview.candidateEvidence)} onClose={onDismissScenarioPreview} />}
          {buildChangeResultComparison && <BuildChangeResultSummary comparison={buildChangeResultComparison} onDismiss={onDismissBuildChangeResultComparison ?? (() => undefined)} onCopy={onCopyBuildChangeResultComparison ?? (() => undefined)} onDownloadJson={onDownloadBuildChangeResultComparison ?? (() => undefined)} onSaveWithDecisionNote={onSaveBuildChangeResultAsDecisionNote} onFocusFinding={focusFinding} decisionSaveLabel={shareId && shareOwnerTokenAvailable ? "새 버전으로 저장" : "선택 이유에 첨부해 저장"} />}
          {result.repairPlans && result.repairPlans.length > 0 && <details className="result-tab-more result-repair-plans" data-result-tab-more="repair-plans" open={result.blockerCount > 0 && result.repairPlans.length === 1 ? true : undefined}><summary><span>해결안 비교</span><small>부품을 함께 바꾸는 해결안 {result.repairPlans.length}개</small></summary><div className="result-tab-more-body"><RepairPlanPanel plans={result.repairPlans} build={build} currentResult={result} partMap={partMap} onApply={onApplyRepairPlan} onSavePlan={(nextBuild: BuildSelection, nextPreferences: RecommendationPreferences, label: string) => onSavePlan(nextBuild, nextPreferences, label, shareOwnerTokenAvailable && shareId ? shareId : undefined)} onFocusFinding={(ruleId: string) => { setFindingFilter("all"); window.setTimeout(() => document.getElementById("finding-" + ruleId)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0); }} /></div></details>}
          <details className="result-tab-more" data-result-tab-more="compatibility">
            <summary><span>더 보기</span><small>전력·연결·장착 상세와 검사 기록</small></summary>
            <div className="result-tab-more-body">
            <Suspense fallback={null}><LazyResultQuickNav result={result} onFocusSection={focusResultSection} /></Suspense>
            <CpuGpuBalanceRow assessment={result.analysis?.cpuGpuBalance} hasGpu={Boolean(build.gpu)} />
            {recommendationPreferences.gamingMode === "target_fps" && <GamingTargetAssessmentPanel onEditConditions={view.onEditGamingConditions} assessment={result.gamingTargetAssessment} targetFps={recommendationPreferences.gamingTargetFps ?? 144} gameIds={recommendationPreferences.gamingGameIds ?? []} />}
            {shareId && savedCheckHistory && savedCheckHistory.length > 0 && <Suspense fallback={null}><LazySavedBuildRecheckDiffPanel snapshot={savedCheckHistory[savedCheckHistory.length - 1]} result={result} partMap={partMap} onFocusFinding={focusFinding} onPreviewSuggestion={onPreviewSuggestion} onFocusRepairPlans={focusRepairPlans} onFocusSection={focusResultSection} /></Suspense>}
            {savedCheckHistory && savedCheckHistory.length > 0 && <SavedBuildCheckTimeline history={savedCheckHistory} partMap={partMap} accessoryMap={accessoryMap} canRecord={shareOwnerTokenAvailable && Boolean(shareId)} recording={recordingSavedCheck} onRecordCheck={onRecordSavedCheck} />}
            {result.recommendationSearch && <Suspense fallback={null}><LazyRecommendationSearchNotice search={result.recommendationSearch} findings={result.findings} onOpenPicker={onOpenPicker} /></Suspense>}
            <BuildHealthPanel metrics={result.metrics} gpuSelected={Boolean(build.gpu)} psuSelected={Boolean(build.psu)} caseSelected={Boolean(build.case)} />
            <Suspense fallback={<div className="build-resource-summary-panel loading" aria-label="전력/냉각 여유 로딩" role="status"><FiLoader className="spin" /> 전력/냉각 여유를 계산하는 중...</div>}><LazyBuildResourceSummaryPanel metrics={result.metrics} /></Suspense>
            <Suspense fallback={<div className="build-connectivity-panel loading" aria-label="팬/RGB 연결 로딩" role="status"><FiLoader className="spin" /> 팬/RGB 연결을 준비하는 중...</div>}><LazyBuildConnectivityPanel motherboard={build.motherboard ? partMap.get(build.motherboard.partId)?.specs : undefined} computerCase={build.case ? partMap.get(build.case.partId)?.specs : undefined} findings={result.findings} onFocusFinding={focusFinding} /></Suspense>
            {result.gpuFit && build.gpu && partMap.has(build.gpu.partId) && <Suspense fallback={<div className="gpu-fit-summary-panel loading" aria-label="GPU 장착/전원 요약 로딩" role="status">GPU 장착/전원 요약을 준비하는 중...</div>}><LazyGpuFitSummaryPanel fit={result.gpuFit} gpu={partMap.get(build.gpu.partId)!} computerCase={build.case ? partMap.get(build.case.partId) : undefined} psu={build.psu ? partMap.get(build.psu.partId) : undefined} /></Suspense>}
            {result.metrics.m2SlotAssignments && result.metrics.m2SlotAssignments.length > 0 && <M2SlotAssignmentPanel assignments={result.metrics.m2SlotAssignments} mode={result.metrics.m2SlotAssignmentMode} />}
            {result.links.length > 0 && <CompatibilityMap links={result.links} findings={result.findings} onFocusFinding={focusFinding} />}
            </div>
          </details>
        </div>
        <div className="result-tab-panel" role="tabpanel" id="result-tab-panel-purchase" aria-labelledby="result-tab-purchase" data-result-tab-panel="purchase" hidden={!showTab("purchase")}>
          <Suspense fallback={<div className="purchase-list-panel loading" aria-label="구매 목록 로딩" role="status"><FiLoader className="spin" /> 구매 목록을 준비하는 중...</div>}><LazyPurchaseListPanel rows={purchaseListRowsFor(build, partMap, accessoryMap)} storageKey={`pc-supporter-purchase-list:${purchaseChecklistKey}:${result.engineVersion}:${result.catalogSnapshotAt}`} inputFingerprint={purchaseChecklistKey} budgetWon={recommendationPreferences.budgetWon} savedBuildId={shareId ?? undefined} savedBuildOwnerToken={shareOwnerToken ?? undefined} onCopy={onCopyPurchaseList} onDownload={onDownloadPurchaseList} focusStatus={purchaseListFocusStatus ?? undefined} focusRowKey={purchaseFocusRowKey} onProgressChange={onPurchaseListProgressChange} onServerProgressChange={onPurchaseProgressSynced} onServerPriceHistoryChange={onPurchasePriceHistorySynced} isWatchedEntry={isWatchedEntry} onOpenCatalogItem={onOpenCatalogItem} onRefreshAll={onRefreshAll} refreshingItemId={refreshingPartId} catalogRefreshReport={catalogRefreshReport} /></Suspense>
          <details className="result-tab-more" data-result-tab-more="purchase">
            <summary><span>더 보기</span><small>구매 전 확인·체크리스트·가격 추이·주변 부품</small></summary>
            <div className="result-tab-more-body">
            <Suspense fallback={<div className="purchase-readiness-panel loading" aria-label="구매 전 확인 정보 로딩" role="status"><FiLoader className="spin" /> 구매 전 확인 정보를 준비하는 중...</div>}><LazyPurchaseReadinessPanel result={result} onEdit={onEdit} build={build} onChangeAccessoryHubTarget={onChangeAccessoryHubTarget} checklistProgress={purchaseChecklistProgress ?? undefined} purchaseProgress={purchaseListProgress ?? undefined} assemblyVerification={assemblyVerificationSummary ?? undefined} onFocusChecklist={() => focusResultSection("purchase-checklist")} onFocusPurchaseList={(status: PurchaseItemStatus | undefined) => { setPurchaseListFocusStatus(status ?? null); focusResultSection("purchase-list-panel"); }} onFocusAssemblyVerification={() => focusResultSection("assembly-verification-panel")} /></Suspense>
            <Suspense fallback={<div className="purchase-checklist-panel loading" aria-label="구매 전 체크리스트 로딩" role="status"><FiLoader className="spin" /> 구매 전 체크리스트를 준비하는 중...</div>}><LazyPurchaseChecklistPanel build={build} result={result} partMap={partMap} storageKey={`pc-supporter-purchase-checklist:${purchaseChecklistKey}:${result.engineVersion}:${result.catalogSnapshotAt}`} onFocusFinding={focusFinding} onFocusSection={focusResultSection} onProgressChange={onPurchaseChecklistProgressChange} /></Suspense>
            <div id="build-price-trend"><BuildPriceTrendPanel build={build} partMap={partMap} accessoryMap={accessoryMap} snapshot={resultPriceSnapshot} /></div>
            <BuildWatchlistPanel build={build} partMap={partMap} accessoryMap={accessoryMap} onToast={onToast} />
            <Suspense fallback={<div className="accessory-cart-panel loading" aria-label="주변 부품 목록 로딩" role="status">추가한 주변 부품을 준비하는 중...</div>}><LazyAccessoryCartPanel selections={accessorySelections(build)} accessoryMap={accessoryMap} partMap={partMap} ssdSelections={build.ssd} onChangeQuantity={onChangeAccessoryQuantity} onChangeTarget={onChangeAccessoryTarget} onChangeHubTarget={onChangeAccessoryHubTarget} onChangeRgbController={onChangeRgbController} rgbControllerAccessoryId={build.rgbControllerAccessoryId} rgbDeviceCount={build.case ? partMap.get(build.case.partId)?.specs.rgbDeviceCount : undefined} onRemove={onRemoveAccessory} AccessoryVisual={AccessoryVisual} /></Suspense>
            {result.accessoryRecommendations && result.accessoryRecommendations.length > 0 && <AccessoryRecommendationPanel recommendations={result.accessoryRecommendations} selectedAccessories={accessorySelections(build)} onAddAccessory={addAccessoryAndFocus} onWatchAccessory={(item: AccessoryItem, targetPriceWon?: number) => onWatchEntry({ itemId: item.id, itemName: item.name, category: item.category, kind: "accessory" }, targetPriceWon)} isAccessoryWatched={(item: AccessoryItem) => isWatchedEntry({ itemId: item.id, kind: "accessory" })} />}
            </div>
          </details>
        </div>
        <div className="result-tab-panel" role="tabpanel" id="result-tab-panel-assembly" aria-labelledby="result-tab-assembly" data-result-tab-panel="assembly" hidden={!showTab("assembly")}>
          <Suspense fallback={<div className="assembly-plan-panel loading" aria-label="구매/조립 순서 로딩" role="status"><FiLoader className="spin" /> 구매/조립 순서를 준비하는 중...</div>}><LazyAssemblyPlanPanel build={build} result={result} checklistProgress={purchaseChecklistProgress ?? undefined} purchaseProgress={purchaseListProgress ?? undefined} assemblyVerification={assemblyVerificationSummary ?? undefined} onFocusSection={focusResultSection} onFocusRepairPlans={focusRepairPlans} /></Suspense>
          <details className="result-tab-more" data-result-tab-more="assembly">
            <summary><span>더 보기</span><small>조립 확인 기록</small></summary>
            <div className="result-tab-more-body">
            <Suspense fallback={<div className="assembly-verification-panel loading" aria-label="조립 확인 기록 로딩" role="status"><FiLoader className="spin" /> 조립 확인 기록을 준비하는 중...</div>}><LazyAssemblyVerificationPanel storageKey={`pc-supporter-assembly-verification:${purchaseChecklistKey}`} savedBuildId={shareId ?? undefined} savedBuildOwnerToken={shareOwnerToken ?? undefined} savedVerificationHistory={savedVerificationHistory} onServerSync={onAssemblyVerificationSynced} onSummaryChange={onAssemblyVerificationSummaryChange} /></Suspense>
            </div>
          </details>
        </div>
        <div className="result-tab-panel" role="tabpanel" id="result-tab-panel-upgrade" aria-labelledby="result-tab-upgrade" data-result-tab-panel="upgrade" hidden={!showTab("upgrade")}>
          <PerformanceIndexPanel build={build} partMap={partMap} />
          {result.upgradeRecommendations && result.upgradeRecommendations.length > 0 && <UpgradeRecommendationPanel recommendations={result.upgradeRecommendations} onApply={(recommendation: UpgradeRecommendation) => onApplySuggestion(recommendation.category, recommendation.part, undefined, [recommendation.currentPartId])} onPreview={(recommendation: UpgradeRecommendation) => onPreviewSuggestion(recommendation.category, recommendation.part, undefined, [recommendation.currentPartId])} />}
          {upgradeBundles && upgradeBundles.length > 0 && <Suspense fallback={<div className="upgrade-bundle-panel loading" aria-label="업그레이드 조합 패널 로딩" role="status"><FiLoader className="spin" /> 업그레이드 조합을 준비하는 중...</div>}><LazyUpgradeBundlePanel bundles={upgradeBundles} searchSummary={result.upgradeBundleSearch} catalogSnapshotAt={result.catalogSnapshotAt} onApply={onApplyUpgradeBundle} onPreview={onPreviewUpgradeBundle} formatPriceDelta={formatPriceDelta} upgradeCompatibilityStatus={upgradeCompatibilityStatus} upgradeCompatibilityText={upgradeCompatibilityText} upgradeBudgetText={upgradeBudgetText} Detail={UpgradeRecommendationDetail} /></Suspense>}
          {upgradeBundleScenarioPreview && <Suspense fallback={<div className="upgrade-bundle-scenario-preview loading" aria-label="업그레이드 조합 미리 확인 로딩" role="status"><FiLoader className="spin" /> 업그레이드 조합을 미리 확인하는 중...</div>}><LazyUpgradeBundleScenarioPreviewPanel state={upgradeBundleScenarioPreview} currentResult={result} onApply={() => onApplyUpgradeBundle(upgradeBundleScenarioPreview.bundle)} onRetry={() => onPreviewUpgradeBundle(upgradeBundleScenarioPreview.bundle)} onClose={onDismissUpgradeBundleScenarioPreview} formatWon={formatWon} /></Suspense>}
          <RecommendationControls preferences={recommendationPreferences} onChange={onRecommendationPreferencesChange} onCommit={onRecommendationPreferencesCommit} commitOnChange={false} compact disabled={checking} />
          <ChangeHistoryPanel entries={changeHistory} onRestore={onRestoreChange} restoring={checking} />
        </div>
      </section>
      <aside className="result-sidebar"><div className="sticky-summary"><div className="summary-header"><div><p className="eyebrow">현재 견적</p><h2>선택한 견적</h2></div><span className="summary-pulse"><FiCpu /></span></div>{generatedDraft && onAdjustGenerated ? <GeneratorBalanceControls draft={generatedDraft} loading={generatedAdjusting || checking} onGenerate={onAdjustGenerated} /> : <div className="build-mini-list">{PART_CATEGORIES.map((category: PartCategory) => { const selections = selectionList(build, category) as PartSelection[]; const adjustable = onAdjustPart !== undefined && selections.length > 0 && (ADJUSTABLE_PART_CATEGORIES as readonly string[]).includes(category); return <div className="build-mini-row" key={category}><span className="mini-category-icon"><CategoryIcon category={category} /></span><div><strong>{CATEGORY_LABELS[category]}</strong><span>{selections.length === 0 ? "미선택" : selections.map((selection: PartSelection) => `${partMap.get(selection.partId)?.name ?? selection.partId}${selection.quantity > 1 ? ` ×${selection.quantity}` : ""}`).join(", ")}</span></div>{adjustable && <div className="build-mini-adjust" data-testid={`adjust-${category}`}><button type="button" className="build-mini-adjust-btn" aria-label={`${CATEGORY_LABELS[category]} 하향`} disabled={adjustingPartKey !== null && adjustingPartKey !== undefined} onClick={() => onAdjustPart(category, "downgrade")}>{adjustingPartKey === `${category}:downgrade` ? <FiLoader className="spin" /> : <FiMinus />}</button><button type="button" className="build-mini-adjust-btn" aria-label={`${CATEGORY_LABELS[category]} 상향`} disabled={adjustingPartKey !== null && adjustingPartKey !== undefined} onClick={() => onAdjustPart(category, "upgrade")}>{adjustingPartKey === `${category}:upgrade` ? <FiLoader className="spin" /> : <FiPlus />}</button></div>}</div>; })}{accessorySelections(build).length > 0 && <div className="build-mini-row"><span className="mini-category-icon"><FiTool /></span><div><strong>주변 부품</strong><span>{accessorySelections(build).length}종 / {accessorySelections(build).reduce((total: number, selection: AccessorySelection) => total + selection.quantity, 0)}개</span></div></div>}</div>}<div className="summary-divider" /><BuildPriceSummaryPanel snapshot={resultPriceSnapshot} budgetWon={recommendationPreferences.budgetWon} unknownItems={unknownPriceItemsFor(build, partMap, accessoryMap)} onRefresh={catalogRefreshAllowed ? onRefreshCatalogItem : undefined} refreshingItemId={refreshingPartId} compact testId="result-price-summary" /><button className="button button-primary full-width" onClick={onEdit}><FiEdit3 /> 견적 수정하기</button><button className="button button-light full-width" onClick={onCheck} disabled={checking}>{checking ? <><FiLoader className="spin" /> 호환 결과 계산 중...</> : <><FiRefreshCw /> 호환 결과 새로 보기</>}</button></div></aside>
    </div>
    <ResultNextSteps saved={Boolean(shareId)} savedBuildCount={savedBuildCount ?? 0} onSave={onSave} onStartNew={onStartNew} onOpenHistory={onOpenHistory} onOpenWatchlist={onOpenWatchlist} />
  </div>
);
}
