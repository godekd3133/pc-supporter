import { BrandMark } from "./BrandMark";
import { getLocalStorageHealth, safeLocalStorage, safeSessionStorage, subscribeLocalStorageHealth } from "./safe-storage";
import { usePersistToLocalStorage, useStorageKeyListener } from "./hooks/use-local-storage-sync";
import "./mobile-navigation.css";
import "./motion.css";
import { installButtonRipple, useMotionChoreography, withViewTransition } from "./motion";
import { lazyWithFullStyles, ensureFullStyles } from "./full-styles";
import { Fragment, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import type { IconType } from "react-icons";
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowRight,
  FiArrowLeft,
  FiBox,
  FiCheck,
  FiCheckCircle,
  FiChevronDown,
  FiClock,
  FiCopy,
  FiCpu,
  FiDatabase,
  FiDownload,
  FiEdit3,
  FiExternalLink,
  FiHardDrive,
  FiHome,
  FiInfo,
  FiKey,
  FiLayers,
  FiLoader,
  FiBookmark,
  FiMenu,
  FiMonitor,
  FiMoreHorizontal,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
  FiSave,
  FiSearch,
  FiServer,
  FiShare2,
  FiShield,
  FiTrash2,
  FiTool,
  FiXCircle,
  FiZap
} from "react-icons/fi";
import type {
  AccessoryCategory,
  AccessoryCrawlStatus,
  AccessoryItem,
  AccessoryPriceFilter,
  AccessoryRecommendation,
  AccessoryRefreshResponse,
  AccessorySelection,
  AlternativeRiskCounts,
  BenchmarkOverride,
  BenchmarkOverrideOperation,
  BenchmarkReviewQueue,
  BenchmarkScoreKey,
  BenchmarkSourceKind,
  BuildAnalysis,
  BuildAnalysisBalance,
  BuildAnalysisInsight,
  BuildDataHealth,
  BuildGenerationRequest,
  BuildGenerationDiagnostic,
  BuildGenerationRecoveryOption,
  BuildGenerationResult,
  BuildSelection,
  BuildMetrics,
  CatalogChangeKind,
  CatalogChangeValueDiff,
  CatalogChangeRecord,
  CompatibilityLink,
  CompatibilityResult,
  CrawlStatus,
  DataFreshness,
  DataQuality,
  Finding,
  GamingResolution,
  GamingRefreshRate,
  ListingPolicy,
  M2SlotCoverage,
  M2SlotOverride,
  M2SlotReviewTemplate,
  M2SlotReviewTemplateItem,
  M2SlotAssignment,
  M2SlotProfile,
  Part,
  PartCategory,
  PartRefreshResponse,
  PartSelection,
  PhysicalEvidenceSource,
  RecommendationPlan,
  RecommendationProfile,
  RecommendationPriority,
  RecommendationPreferences,
  RecommendationTrustEvidence,
  SavedBuildPurchasePriceHistory,
  SavedBuild,
  SavedBuildCheckFindingSummary,
  SavedBuildCheckSnapshot,
  ServiceMeta,
  SimilarityEvidence,
  UpgradeCompatibilityEvidence,
  UpgradeExpansionEvidence,
  UpgradeBudgetEvidence,
  UpgradeBundleRecommendation,
  UpgradeRecommendation
} from "../shared/types";
import { ACCESSORY_CATEGORIES, ACCESSORY_CATEGORY_LABELS, ACCESSORY_PRICE_FILTER_LABELS, BENCHMARK_SOURCE_KIND_LABELS, CATEGORY_LABELS, DATA_FRESHNESS_LABELS, DATA_QUALITY_LABELS, GAMING_REFRESH_RATE_LABELS, GAMING_RESOLUTION_LABELS, GAMING_RESOLUTION_VRAM_TARGETS, isCatalogDataQualityChangeField, isKnownPrice, LISTING_POLICY_LABELS, LISTING_TYPE_LABELS, PART_CATEGORIES, RECOMMENDATION_PRIORITY_DESCRIPTIONS, RECOMMENDATION_PRIORITY_LABELS, RECOMMENDATION_PROFILE_LABELS, RECOMMENDATION_VARIANT_PRIORITIES } from "../shared/types";
import { m2ReviewTemplatesToCsv, parseM2ReviewCsv } from "../shared/m2-csv";
import { trackUsageEvent } from "./usage-events";
import type { JourneyActionKind } from "./user-journey";
import { benchmarkOverridesToCsv, benchmarkReviewItemsToCsv, parseBenchmarkOverridesCsv } from "../shared/benchmark-csv";
import { similarityBasisLabelFor, similarityReferenceUsedCategoryFor } from "../shared/similarity-evidence";
import { CATALOG_PRICE_EVIDENCE_LABELS, catalogPriceEvidenceDescriptionFor, catalogPriceEvidenceFor, catalogPriceEvidenceLabelFor } from "../shared/catalog-price-evidence";
import { catalogChangeFieldLabelFor, catalogMissingFieldLabelFor } from "../shared/catalog-spec-coverage";
import { purchaseListCsvFor, purchaseListTextFor, purchaseListTotals } from "../shared/purchase-list";
import type { PurchaseListRow } from "../shared/purchase-list";
import type { PurchaseListWatchTarget } from "../shared/purchase-list-watch";
import { purchaseListCheckedIdsFromJson, purchaseListCheckedIdsToJson, purchaseListCheckedIdsToggle, purchaseListProgressFor, purchaseListRowKeysFor } from "../shared/purchase-list-progress";
import type { PurchaseListExecutionProgress } from "../shared/purchase-list-progress";
import { savedBuildPurchaseProgressMatchesFilter, savedBuildPurchaseProgressSummaryFor } from "../shared/saved-build-purchase-progress";
import type { SavedBuildPurchaseProgressFilter } from "../shared/saved-build-purchase-progress";
import type { SavedBuildPurchaseProgress } from "../shared/types";
import type { PurchaseChecklistProgress } from "../shared/purchase-checklist";
import type { AssemblyVerificationSurfaceSummary } from "../shared/assembly-verification";
import { buildPriceSnapshotFor } from "../shared/build-price-summary";
import type { BuildPriceSnapshot } from "../shared/build-price-summary";
import type { CatalogRefreshReport, CatalogRefreshReportFailure, CatalogRefreshReportItem } from "../shared/catalog-refresh-report";
import { buildCompatibilityInputFingerprint } from "../shared/build-fingerprint";
import { engineConditionTagsFor } from "../shared/recommendation-preference-tags";
import { GENERATED_DRAFT_CONTEXT_KEY, generatedDraftContextFromJson, recommendationPreferencesForGeneratedDraft, generatedDraftWithoutPersistedFpsAssessment, generatorPresetConfigForGeneratedDraft } from "./generated-draft-context";
import { appendBuildHistoryEntry, buildInputChangeLabel } from "../shared/build-history";
import type { BuildHistoryEntry, BuildInputSnapshot } from "../shared/build-history";
import { buildPreflightFor } from "../shared/build-preflight";
import type { BuildPreflight } from "../shared/build-preflight";
import { buildTransferJsonFor, parseBuildTransfer } from "../shared/build-transfer";
import type { BuildTransferEnvelope } from "../shared/build-transfer";
import { buildTransferDiffFor } from "../shared/build-transfer-diff";
import type { BuildTransferDiffRow } from "../shared/build-transfer-diff";
import { buildDraftSyncFor, parseBuildDraftStorage, recommendationPreferencesSyncFor, type BuildDraftLoadResult } from "../shared/build-draft";
import { buildScenarioComparisonFor } from "../shared/build-scenario";
import { catalogRefreshFindingImpactsFor } from "../shared/catalog-refresh-impact";
import { classifyDataFreshness } from "../shared/data-freshness";
import { isQuoteBrandAllowed, isQuoteSelectable, quoteBrandOptionsFor, quoteBrandPolicyLabelFor } from "../shared/domain/listing";
import { mergeCatalogRecords } from "../shared/catalog-record-merge";
import { applyCheckedPartPriceSnapshot, checkedPartPriceSnapshotFromUnknown } from "../shared/checked-part-price-snapshot";
import type { SampleBuildsPayload } from "../shared/sample-builds";
import { loadSampleBuilds } from "./sample-builds-client";
import type { ActiveSampleContext } from "./SampleBuildPanels";
import type { OnboardingSampleFinish } from "./QuoteOnboardingView";
import { valueScoreText } from "../shared/value-score";
import { repairPlanBuildFor } from "../shared/repair-plan-build";
import { repairPlanPerformanceRetentionFor } from "../shared/repair-plan-performance";
import { savedBuildCheckDiffFor, savedBuildCheckFindingDiffFor, savedBuildCheckSnapshotDiffFor, savedBuildCheckTransitionSummaryFor } from "../shared/saved-build-check";
import type { SavedBuildCheckFindingDiff, SavedBuildCheckTransitionSummary } from "../shared/saved-build-check";
import { buildBenchmarkDecisionImpactText, buildBenchmarkImpactStatusText, buildBenchmarkSnapshotStatusText } from "../shared/build-benchmark-snapshot";
import { savedBuildComparisonRowDiffFor } from "../shared/saved-build-comparison-diff";
import { upgradeBundlePartNeedsHydration, upgradeBundlesFromPayload } from "../shared/upgrade-bundle-transport";
import { hydrateBuildSelection } from "../shared/build-selection-hydration";
import { savedBuildMonitorAssessmentFor } from "../shared/saved-build-monitor";
import type { SavedBuildMonitorItem, SavedBuildMonitorResponse } from "../shared/saved-build-monitor";
import { savedBuildPriorityMatches, savedBuildPriorityRowsFor } from "../shared/saved-build-priority";
import type { SavedBuildPriorityFilter, SavedBuildPriorityRow } from "../shared/saved-build-priority";
import { savedBuildNextActionFor } from "../shared/saved-build-priority-action";
import type { SavedBuildPriorityAction } from "../shared/saved-build-priority-action";
import { savedBuildVersionGroupsFor, savedBuildVersionLabelFor } from "../shared/saved-build-version";
import type { SavedBuildVersionGroup } from "../shared/saved-build-version";
import { savedBuildVersionDeltaFor } from "../shared/saved-build-version-delta";
import { dismissSavedBuildMonitorAlerts, markSavedBuildMonitorAlertsRead, mergeSavedBuildMonitorAlerts, savedBuildMonitorAlertFor, savedBuildMonitorAlertMatches } from "../shared/saved-build-monitor-alerts";
import type { SavedBuildMonitorAlert, SavedBuildMonitorAlternative } from "../shared/saved-build-monitor-alerts";
import { savedBuildMonitorSummaryForDisplay, savedBuildMonitorTitleForDisplay } from "../shared/saved-build-monitor-copy";
import { SAVED_BUILD_SERVER_MONITOR_ALERT_POLICIES, SAVED_BUILD_SERVER_MONITOR_INTERVALS, savedBuildMonitorAlertAllowed } from "../shared/saved-build-monitor-subscription";
import type { SavedBuildMonitorSubscriptionResponse, SavedBuildServerMonitorAlertPolicy, SavedBuildServerMonitorInterval } from "../shared/saved-build-monitor-subscription";
import { savedBuildCatalogChangeValueDiffsFor } from "../shared/saved-build-change-causes";
import { catalogChangeImpactsFor } from "../shared/catalog-change-impact";
import type { CatalogChangeImpact } from "../shared/catalog-change-impact";
import { compatibilityReportJsonFor, compatibilityReportTextFor } from "../shared/compatibility-report";
import type { CompatibilityReportViewState } from "../shared/compatibility-report";
import { publicCompatibilityResultFromStoredJson } from "./compatibility-result-storage";
import { buildChangeResultDecisionNoteFor, buildChangeResultExportFor, buildChangeResultTextFor } from "../shared/build-change-result";
import type { BuildChangeResultComparison } from "../shared/build-change-result";
import { budgetLadderLocalShareRemember, budgetLadderLocalShareRemove, budgetLadderLocalSharesFromJson, budgetLadderLocalSharesToJson } from "../shared/budget-ladder-local-history";
import type { BudgetLadderLocalShareEntry } from "../shared/budget-ladder-local-history";
import { uniqueRefreshTargets } from "../shared/refresh-targets";
import type { RefreshTarget } from "../shared/refresh-targets";
import { catalogChangeDashboardSummary, catalogChangeMatches, catalogChangeMissingIncreased, catalogChangeQualityDegraded, prioritizedCatalogChanges } from "../shared/catalog-change-filters";
import type { CatalogChangeFilter, CatalogChangeKindFilter } from "../shared/catalog-change-filters";
import { filteredFindingsFor, findingFilterCounts, FINDING_FILTERS } from "../shared/finding-filters";
import type { FindingFilter } from "../shared/finding-filters";
import { catalogChangeCsvFor, catalogChangeJsonFor } from "../shared/catalog-change-export";
import type { CatalogChangeExportFilters } from "../shared/catalog-change-export";
import { catalogChangePriceHistoryFor, catalogChangePriceHistoryWithinWindowFor, catalogChangePriceNearLowRankingsFor, catalogChangePriceOpportunitiesFor, catalogChangePriceVolatilityRankingsFor, catalogChangePriceWatchSignalsFor, catalogChangePriceWindowSummaryFor, catalogChangeTrendFor } from "../shared/catalog-change-analytics";
import { priceWatchDecisionFor } from "../shared/price-watch-decision";
import type { PriceWatchDecisionHistory } from "../shared/price-watch-decision";
import type { CatalogChangePriceWatchSignal } from "../shared/catalog-change-analytics";
import { CATALOG_WATCHLIST_STORAGE_KEY, addCatalogWatchEntry, catalogWatchEntryKey, catalogWatchlistContains, catalogWatchlistFromJson, mergeCatalogWatchEntries, removeCatalogWatchEntry, catalogWatchlistToJson } from "../shared/catalog-watchlist";
import type { CatalogWatchEntry } from "../shared/catalog-watchlist";
import { catalogWatchlistCsvFor, catalogWatchlistJsonFor } from "../shared/catalog-watchlist-export";
import type { CatalogWatchSnapshot } from "../shared/catalog-watchlist-export";
import { catalogWatchlistEntriesFromCsv, catalogWatchlistEntriesFromJson } from "../shared/catalog-watchlist-import";
import { catalogWatchlistShareHashFor, catalogWatchlistSharePayloadFromHash } from "../shared/catalog-watchlist-share";
import { catalogWatchSnapshotMatches, sortCatalogWatchSnapshots } from "../shared/catalog-watchlist-view";
import type { CatalogWatchlistSort, CatalogWatchlistStatusFilter } from "../shared/catalog-watchlist-view";
import { alternativeComparisonLocalShareRemember, alternativeComparisonLocalShareRemove, alternativeComparisonLocalSharesFromJson, alternativeComparisonLocalSharesToJson } from "../shared/alternative-comparison-local-history";
import type { AlternativeComparisonLocalShareEntry } from "../shared/alternative-comparison-local-history";
import { savedBuildVersionLocalShareRemember, savedBuildVersionLocalShareRemove, savedBuildVersionLocalSharesFromJson, savedBuildVersionLocalSharesToJson } from "../shared/saved-build-version-local-history";
import type { SavedBuildVersionLocalShareEntry } from "../shared/saved-build-version-local-history";
import { alternativeComparisonShareCandidatesFor } from "../shared/alternative-comparison-export";
import type { AlternativeComparisonCandidate } from "../shared/alternative-comparison-export";
import type { AlternativeComparisonSnapshot } from "../shared/alternative-comparison-share";
import type { SavedBuildVersionComparisonShareSnapshot } from "../shared/saved-build-version-share";
import { ApiError, api, apiStatusDetailsSnapshot, subscribeApiStatus } from "./api";
import type { ApiStatusDetails } from "./api";
import type { CatalogRefreshProgress } from "./AppHeader";
import { useModalAccessibility } from "./use-modal-accessibility";
import { RetryAfterButton } from "./RetryAfterButton";
import { resultFindingFilterFromSearch, resultFindingRuleFromSearch, resultSectionFromHash, resultViewUrlFor } from "./result-view-state";
import type { ResultSection } from "./result-view-state";
import { savedBuildShareUrlFor } from "./saved-build-share-url";
import { browserNotificationEnabledFromStorage, browserNotificationIdsFromJson, browserNotificationIdsToJson, browserNotificationPermissionFromUnknown, browserNotificationPermissionLabel, mergeBrowserNotificationIds } from "./browser-notification";
import type { BrowserNotificationPermission } from "./browser-notification";
import { safeExternalUrl, safeHttpsUrl } from "./safe-source-url";
import { savedBuildMonitorAlertsFromJson, savedBuildMonitorAlertsToJson, savedBuildMonitorAutoRefreshEnabledFromStorage, savedBuildMonitorAutoRefreshMinutesFromStorage } from "./saved-build-monitor-storage";
import { savedWatchlistLinksFromJson } from "./watchlist-link-storage";
import type { SavedWatchlistLink } from "./watchlist-link-storage";
import type { GeneratorBudgetResult, GeneratorVariantResult } from "./BuildGeneratorView";
import { ONBOARDING_STORAGE_KEY, onboardingStateForGeneratorPreset, onboardingStateToJson } from "./quote-onboarding";
import type { SavedGeneratorPreset } from "../shared/generator-preset";
import { generatorPresetConfigFromUnknown } from "../shared/generator-preset";
import { GENERATOR_VARIANTS_DRAFT_TRANSFER_KEY, generatorVariantsDraftTransferFromUnknown, type GeneratorVariantsDraftTransferOrigin } from "../shared/generator-variants-share";
import type { SavedBuildOrigin } from "../shared/saved-build-origin";
import type { PickerCandidateMode, PickerPart } from "./PartPicker";
import type { CatalogPart } from "./CatalogView";
import type { SavedBuildMetadataHistoryEntry } from "../shared/saved-build-decision-note";
import type { PurchaseItemStatus, PurchaseListItemStatus } from "../shared/purchase-list-status";
import type { RepairPlanComparisonViewState } from "./RepairPlanComparison";
import type { CandidateScenarioCompareItem, CandidateScenarioCompareState, CandidateScenarioInput } from "./CandidateScenarioComparison";
import type { ResultFindingSuggestion } from "./ResultFindings";
import type { PendingBuildChange } from "./BuildChangeDecisionDialog";
import { candidateApplicationBlockedFor, candidateApplicationReviewFor, type CandidateApplicationEvidence } from "../shared/candidate-application";
import { BuildPriceSummaryPanel, type UnknownPriceItem } from "./BuildPriceSummary";
import { PurchaseListCatalogRefreshReport } from "./PurchaseListCatalogRefreshReport";
import type { ResultViewDependencies } from "./ResultView";
import type { SavedBuildLiveCheck } from "./SavedBuildComparisonDecision";
import type { UpgradeBundleScenarioPreviewState } from "./UpgradeBundleScenarioPreview";
import type { SavedCatalogWatchlist } from "./SharedWatchlistView";
import { eul, eun } from "../shared/josa";
import { formatPriceDelta, formatSignedPercent, formatSpecValue, formatWon, partSummary, similarityEvidenceText, suggestionSpecRows } from "./app-format";
import { RecommendationControls } from "./RecommendationControls";
import { type SavedBuildOpenFocus, type BuildScenarioPreviewState } from "./app-types";
import { accessorySelections, addAccessoryToBuild, catalogRefreshReportForInput, defaultAccessoryTargetAccessoryId, defaultAccessoryTargetPartId, purchaseListRowsFor, removeAccessoryFromBuild, removeSelection, replaceAffectedPartsInBuild, selectionList, unknownPriceItemsFor, updateAccessoryHubTarget, updateAccessoryQuantity, updateAccessoryTarget, updateQuantity, updateRgbControllerTarget, upgradeBundleBuildFor, withSelectedPart } from "./build-edit";
import { ChangeHistoryPanel, RequestErrorNotice } from "./notices";
import { AccessoryVisual, CATEGORY_META, CategoryIcon, PartEvidence, accessoryIsWatched, PartVisual } from "./part-visuals";
import { readSavedBuildOwnerTokens, writeSavedBuildOwnerTokens, rememberSavedBuildOwnerToken, readSavedBuildOwnerToken, readSavedBuildIds, writeSavedBuildIds, SAVED_BUILD_OWNER_TOKENS_STORAGE_KEY, SAVED_BUILD_IDS_STORAGE_KEY, LOCAL_SAVED_STATE_LIMIT } from "./saved-build-storage";
import { ALTERNATIVE_COMPARISON_LOCAL_SHARES_STORAGE_KEY, BUDGET_LADDER_LOCAL_SHARES_STORAGE_KEY, hasStoredOwnerCredentials, initializeOwnerSession, hasOwnerSessionResource, markOwnerSessionResource, ownerCredentialAvailable, ownerRequestOptions, ownerSessionCreateOptions, ownerSessionModeSupported, ownerSessionResourcesSnapshot, OWNER_SESSION_STORAGE_KEYS, removeOwnerSessionResource, retryOwnerSessionMigration, subscribeOwnerSessionResources, SAVED_BUILD_VERSION_LOCAL_SHARES_STORAGE_KEY, SAVED_WATCHLIST_LINK_STORAGE_KEY, SAVED_WATCHLIST_OWNER_TOKENS_STORAGE_KEY } from "./owner-session";


const PriceWatchlistView = lazyWithFullStyles(() => import("./PriceWatchlistView").then((module) => ({ default: module.PriceWatchlistView })));
const LazyBuildWorkspaceView = lazyWithFullStyles(() => import("./BuildWorkspaceView").then((module) => ({ default: module.BuildWorkspaceView })));
const PartPicker = lazyWithFullStyles(() => import("./PartPicker").then((module) => ({ default: module.PartPicker })));
const ResultFindingCard = lazyWithFullStyles(() => import("./ResultFindings").then((module) => ({ default: module.ResultFindingCard })));
const AdminView = lazyWithFullStyles(() => import("./AdminView").then((module) => ({ default: module.AdminView })));
const LazyRepairPlanComparisonPanel = lazyWithFullStyles(() => import("./RepairPlanComparison").then((module) => ({ default: module.RepairPlanComparisonPanel })));
const LazyRepairPlanSummaryTable = lazyWithFullStyles(() => import("./RepairPlanSummary").then((module) => ({ default: module.RepairPlanSummaryTable })));
const LazyRecommendationSearchNotice = lazyWithFullStyles(() => import("./RecommendationSearchNotice").then((module) => ({ default: module.RecommendationSearchNotice })));
const LazyAppHeader = lazy(() => import("./AppHeader").then((module) => ({ default: module.AppHeader })).catch(() => ({ default: AppHeaderLoadingFallback })));
const LazyCatalogView = lazyWithFullStyles(() => import("./CatalogView").then((module) => ({ default: module.CatalogView })));
const LazyCandidateScenarioComparisonPanel = lazyWithFullStyles(() => import("./CandidateScenarioComparison").then((module) => ({ default: module.CandidateScenarioComparisonPanel })));
const LazySavedBuildPriorityPanel = lazyWithFullStyles(() => import("./SavedBuildInsights").then((module) => ({ default: module.SavedBuildPriorityPanel })));
const LazySavedBuildVersionPanel = lazyWithFullStyles(() => import("./SavedBuildInsights").then((module) => ({ default: module.SavedBuildVersionPanel })));
const LazyPurchaseChecklistPanel = lazyWithFullStyles(() => import("./PurchaseChecklist").then((module) => ({ default: module.PurchaseChecklistPanel })));
const LazyPurchaseListPanel = lazyWithFullStyles(() => import("./PurchaseListPanel").then((module) => ({ default: module.PurchaseListPanel })));
const LazySavedBuildPurchaseProgressComparison = lazyWithFullStyles(() => import("./SavedBuildPurchaseProgressComparison").then((module) => ({ default: module.SavedBuildPurchaseProgressComparison })));
const LazySavedBuildPurchasePriceHistoryComparison = lazyWithFullStyles(() => import("./SavedBuildPurchasePriceHistoryComparison").then((module) => ({ default: module.SavedBuildPurchasePriceHistoryComparison })));
const LazySavedBuildPurchasePriceHistoryPanel = lazyWithFullStyles(() => import("./SavedBuildPurchasePriceHistoryPanel").then((module) => ({ default: module.SavedBuildPurchasePriceHistoryPanel })));
const LazyPurchaseReadinessPanel = lazyWithFullStyles(() => import("./PurchaseReadinessPanel").then((module) => ({ default: module.PurchaseReadinessPanel })));
const LazyAccessoryCartPanel = lazyWithFullStyles(() => import("./AccessoryCartPanel").then((module) => ({ default: module.AccessoryCartPanel })));
const LazyGpuFitSummaryPanel = lazyWithFullStyles(() => import("./GpuFitSummaryPanel").then((module) => ({ default: module.GpuFitSummaryPanel })));
const LazyBuildConnectivityPanel = lazyWithFullStyles(() => import("./BuildConnectivityPanel").then((module) => ({ default: module.BuildConnectivityPanel })));
const LazyBuildResourceSummaryPanel = lazyWithFullStyles(() => import("./BuildResourceSummaryPanel").then((module) => ({ default: module.BuildResourceSummaryPanel })));
const LazyBuildActionCenterPanel = lazyWithFullStyles(() => import("./BuildActionCenter").then((module) => ({ default: module.BuildActionCenterPanel })));
const LazyAssemblyPlanPanel = lazyWithFullStyles(() => import("./AssemblyPlanPanel").then((module) => ({ default: module.AssemblyPlanPanel })));
const LazyAssemblyVerificationPanel = lazyWithFullStyles(() => import("./AssemblyVerificationPanel").then((module) => ({ default: module.AssemblyVerificationPanel })));
const LazyUpgradeBundleScenarioPreviewPanel = lazyWithFullStyles(() => import("./UpgradeBundleScenarioPreview").then((module) => ({ default: module.UpgradeBundleScenarioPreviewPanel })));
const LazyUpgradeBundlePanel = lazyWithFullStyles(() => import("./UpgradeBundlePanel").then((module) => ({ default: module.UpgradeBundlePanel })));
const LazySharedBudgetLadderView = lazyWithFullStyles(() => import("./SharedBudgetLadderView").then((module) => ({ default: module.SharedBudgetLadderView })));
const LazySharedGeneratorVariantsView = lazyWithFullStyles(() => import("./SharedGeneratorVariantsView").then((module) => ({ default: module.SharedGeneratorVariantsView })));
const LazyHomeView = lazy(() => import("./HomeView").then((module) => ({ default: module.HomeView })));
const LazySaveBuildDialog = lazyWithFullStyles(() => import("./SavedBuildDialogs").then((module) => ({ default: module.SaveBuildDialog })));
const LazyEditSavedBuildMetadataDialog = lazyWithFullStyles(() => import("./SavedBuildDialogs").then((module) => ({ default: module.EditSavedBuildMetadataDialog })));
const LazyRecoveryCodeDialog = lazyWithFullStyles(() => import("./SavedBuildDialogs").then((module) => ({ default: module.RecoveryCodeDialog })));
const LazyRecoverOwnershipDialog = lazyWithFullStyles(() => import("./SavedBuildDialogs").then((module) => ({ default: module.RecoverOwnershipDialog })));
const LazyHistoryView = lazyWithFullStyles(() => import("./HistoryView").then((module) => ({ default: module.HistoryView })));
const ACTIVE_SAMPLE_STORAGE_KEY = "pc-supporter-active-sample";

function readActiveSampleContext(): ActiveSampleContext | null {
  try {
    const parsed: unknown = JSON.parse(safeLocalStorage.getItem(ACTIVE_SAMPLE_STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<ActiveSampleContext>;
    if (typeof candidate.sampleId !== "string" || candidate.sampleId.length > 80) return null;
    return { sampleId: candidate.sampleId, preferX3d: candidate.preferX3d === true, usecase: candidate.usecase === "office" || candidate.usecase === "work" ? candidate.usecase : "gaming" };
  } catch {
    return null;
  }
}

function writeActiveSampleContext(context: ActiveSampleContext | null) {
  try {
    if (context) safeLocalStorage.setItem(ACTIVE_SAMPLE_STORAGE_KEY, JSON.stringify(context));
    else safeLocalStorage.removeItem(ACTIVE_SAMPLE_STORAGE_KEY);
  } catch {
    // 저장소가 막혀 있어도 현재 화면의 견본견적은 그대로 쓴다.
  }
}

const LazyQuoteOnboardingView = lazyWithFullStyles(() => import("./QuoteOnboardingView").then((module) => ({ default: module.QuoteOnboardingView })));
function flyToQuoteFrom(trigger: Element | null) {
  void import("./quote-fly").then((module) => module.flyToQuote(trigger)).catch(() => undefined);
}

const LazyAccessoryView = lazyWithFullStyles(() => import("./AccessoryView").then((module) => ({ default: module.AccessoryView })));
const LazyHomeSavedBuildVersionSharePanel = lazyWithFullStyles(() => import("./HomeSavedBuildVersionSharePanel").then((module) => ({ default: module.HomeSavedBuildVersionSharePanel })));
const LazySharedAlternativeComparisonView = lazyWithFullStyles(() => import("./SharedAlternativeComparisonView").then((module) => ({ default: module.SharedAlternativeComparisonView })));
const LazySharedSavedBuildVersionView = lazyWithFullStyles(() => import("./SharedSavedBuildVersionView").then((module) => ({ default: module.SharedSavedBuildVersionView })));
const LazySharedWatchlistView = lazyWithFullStyles(() => import("./SharedWatchlistView").then((module) => ({ default: module.SharedWatchlistView })));
const LazyResultQuickNav = lazyWithFullStyles(() => import("./ResultQuickNav").then((module) => ({ default: module.ResultQuickNav })));
const LazyResultView = lazyWithFullStyles(() => import("./ResultView").then((module) => ({ default: module.ResultView })));
const LazySavedBuildRecheckDiffPanel = lazyWithFullStyles(() => import("./SavedBuildRecheckDiffPanel").then((module) => ({ default: module.SavedBuildRecheckDiffPanel })));
const LazySavedBuildMonitorAlertsPanel = lazyWithFullStyles(() => import("./SavedBuildMonitorAlertsPanel").then((module) => ({ default: module.SavedBuildMonitorAlertsPanel })));

type View = "home" | "start" | "generator" | "editor" | "result" | "history" | "admin" | "accessories" | "catalog" | "pricewatchlist" | "watchlist" | "budget" | "generator-variants" | "comparison" | "version-comparison";
type BuildChangeDialogProps = { change: PendingBuildChange; checking: boolean; onClose: () => void; onConfirm: () => void; formatPriceDelta: (value: number | undefined) => string };

const CATALOG_WATCH_THRESHOLD_STORAGE_KEY = "pc-supporter-catalog-watch-threshold";
const SAVED_BUILD_METADATA_SYNC_STORAGE_KEY = "pc-supporter-saved-build-metadata-sync";
const SAVED_BUILD_MONITOR_ALERTS_STORAGE_KEY = "pc-supporter-saved-build-monitor-alerts";
const SAVED_BUILD_SERVER_ALERT_SYNC_INTERVAL_MS = 5 * 60 * 1000;
const BROWSER_NOTIFICATION_ENABLED_STORAGE_KEY = "pc-supporter-browser-notification-enabled";
const BROWSER_NOTIFICATION_DELIVERED_STORAGE_KEY = "pc-supporter-browser-notification-delivered";
type OwnerSessionCreateResponse = { ownerManaged: true; ownerToken?: never } | { ownerManaged?: false; ownerToken: string };

type SavedBuildCreateResponse = SavedBuild & OwnerSessionCreateResponse & {
  recoveryCode?: string;
};

type SavedWatchlistLinkState = {
  id: string;
  expiresAt?: string;
};

type SavedWatchlistExpiryDays = "never" | 7 | 30;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function currentBrowserNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return browserNotificationPermissionFromUnknown(window.Notification.permission);
}

function recoveryOptionsFromError(error: unknown): BuildGenerationRecoveryOption[] {
  if (!(error instanceof ApiError) || !isRecord(error.details) || !Array.isArray(error.details.recoveryOptions)) return [];
  return error.details.recoveryOptions.filter((value): value is BuildGenerationRecoveryOption => {
    if (!isRecord(value) || typeof value.id !== "string" || typeof value.label !== "string" || typeof value.summary !== "string" || !Array.isArray(value.changedFields) || !value.changedFields.every((field) => typeof field === "string") || !isRecord(value.request) || !isRecord(value.preview)) return false;
    const request = value.request;
    const preview = value.preview;
    return ["general", "gaming", "creator", "development", "office"].includes(String(request.profile))
      && Number.isInteger(request.budgetWon) && Number(request.budgetWon) > 0
      && typeof request.includeGpu === "boolean"
      && [16, 32, 64, 128].includes(Number(request.memoryCapacityGb))
      && Number.isInteger(request.storageCapacityGb) && Number(request.storageCapacityGb) > 0
      && Number.isInteger(request.hddCount) && Number(request.hddCount) >= 0 && Number(request.hddCount) <= 8
      && Number.isInteger(request.hddCapacityGb) && Number(request.hddCapacityGb) > 0
      && ["retail_only", "include_bulk", "all"].includes(String(request.listingPolicy))
      && typeof preview.totalPriceWon === "number" && typeof preview.budgetDeltaWon === "number"
      && typeof preview.withinBudget === "boolean" && typeof preview.priceComplete === "boolean"
      && ["compatible", "incompatible", "needs_review"].includes(String(preview.status))
      && Number.isInteger(preview.blockerCount) && Number.isInteger(preview.warningCount) && Number.isInteger(preview.unknownCount);
  }).slice(0, 6);
}

function requestIdFromError(error: unknown): string | null {
  return error instanceof ApiError && error.requestId ? error.requestId : null;
}

function diagnosticsFromError(error: unknown): BuildGenerationDiagnostic[] {
  if (!(error instanceof ApiError) || !isRecord(error.details) || !Array.isArray(error.details.diagnostics)) return [];
  return error.details.diagnostics.filter((value): value is BuildGenerationDiagnostic => {
    if (!isRecord(value) || typeof value.id !== "string" || typeof value.title !== "string" || typeof value.summary !== "string" || !Array.isArray(value.facts)) return false;
    return value.facts.every((fact) => isRecord(fact) && typeof fact.label === "string" && typeof fact.value === "string")
      && (value.recommendation === undefined || typeof value.recommendation === "string");
  }).slice(0, 3);
}

type AlternativeComparisonShareContext = {
  name?: string;
  category?: string;
  currentPartName?: string;
  currentPartSummary?: string;
  currentPartPrice?: string;
  catalogSnapshotAt?: string;
  engineVersion?: string;
};

type AlternativeComparisonCreateResponse = AlternativeComparisonSnapshot & OwnerSessionCreateResponse;

type AlternativeComparisonShareResult = {
  id: string;
  url: string;
  ownerToken?: string;
  ownerManaged?: boolean;
  owned?: boolean;
  expiresAt?: string;
};

type AlternativeComparisonShareHandler = (candidates: AlternativeComparisonCandidate[], context?: AlternativeComparisonShareContext) => Promise<AlternativeComparisonShareResult | undefined>;
type AlternativeComparisonRevokeHandler = (share: AlternativeComparisonShareResult) => Promise<boolean>;
type PickerState = {
  category: PartCategory;
  findingRuleId?: string;
  findingTitle?: string;
  affectedPartIds?: string[];
  initialCandidateMode?: PickerCandidateMode;
};

type SaveBuildTarget = {
  build: BuildSelection;
  preferences: RecommendationPreferences;
  label: string;
  kind?: "repair_plan" | "candidate" | "generated";
  parentBuildId?: string;
  origin?: SavedBuildOrigin;
};

function savedBuildOriginForGeneratorVariantsTransfer(origin: GeneratorVariantsDraftTransferOrigin, priority: RecommendationPriority): SavedBuildOrigin {
  return {
    kind: "shared_generator_variants",
    sourceShareId: origin.shareId,
    ...(origin.shareName ? { sourceShareName: origin.shareName } : {}),
    sourcePriority: priority,
    sourceCatalogSnapshotAt: origin.catalogSnapshotAt,
    ...(origin.currentRecheckedAt ? { currentRecheckedAt: origin.currentRecheckedAt } : {})
  };
}

type BootstrapResource = "parts" | "meta" | "savedBuilds";

type BootstrapIssue = {
  resource: BootstrapResource;
  label: string;
  message: string;
};

type M2SlotBatchValidationItem = {
  partId: string;
  partName?: string;
  valid: boolean;
  complete: boolean;
  errors: string[];
};

type M2SlotBatchValidationResponse = {
  validCount: number;
  invalidCount: number;
  completeCount: number;
  incompleteCount: number;
  items: M2SlotBatchValidationItem[];
};

type BenchmarkOverrideValidationItem = {
  partId: string;
  partName?: string;
  category?: PartCategory;
  valid: boolean;
  errors: string[];
  operation?: BenchmarkOverrideOperation;
  changedFields?: string[];
};

type BenchmarkOverrideValidationResponse = {
  validCount: number;
  invalidCount: number;
  items: BenchmarkOverrideValidationItem[];
};

type BenchmarkOverrideListItem = BenchmarkOverride & {
  partName?: string;
  category?: PartCategory;
};

const DEFAULT_RECOMMENDATION_PREFERENCES: RecommendationPreferences = {
  priority: "balanced",
  profile: "general",
  listingPolicy: "retail_only",
  gamingResolution: "1440p"
};

const RULE_GUIDES: Record<string, string> = {
  "required-cpu": "검사를 시작하려면 CPU가 선택되어 있는지 확인합니다.",
  "required-cooler": "CPU를 냉각할 쿨러가 선택되어 있는지 확인합니다. CPU에 기본 쿨러가 포함된 경우에는 예외로 처리합니다.",
  "required-motherboard": "CPU와 메모리의 연결 기준이 되는 메인보드가 선택되어 있는지 확인합니다.",
  "required-memory": "운영에 필요한 메모리 모듈이 하나 이상 선택되어 있는지 확인합니다.",
  "required-case": "부품의 실제 장착 공간을 계산하려면 케이스가 선택되어 있는지 확인합니다.",
  "required-psu": "CPU와 그래픽카드에 전력을 공급할 파워서플라이가 선택되어 있는지 확인합니다.",
  "cpu-motherboard-socket": "CPU 소켓과 메인보드 소켓이 동일한지 비교합니다. 소켓이 다르면 물리적으로 장착할 수 없습니다.",
  "cpu-motherboard-power": "CPU 최대 전력과 메인보드 전원부가 공급할 수 있는 전력을 비교합니다. 전원부 용량 표기가 없으면 Vcore 출력/페이즈 수로 추정해, 1.1배 미만의 근소한 초과는 참고로, 그 이상은 주의로 알려 드려요.",
  "memory-type": "CPU/메인보드가 요구하는 메모리 세대와 선택한 RAM의 규격이 동일한지 비교합니다.",
  "memory-form-factor": "메인보드 메모리 슬롯과 RAM 모듈의 DIMM/SO-DIMM 물리 규격이 같은지 확인합니다. 슬롯 규격 표기가 없어도 데스크톱 소켓의 ATX/mATX/E-ATX 보드는 DIMM으로 판단합니다.",
  "memory-capacity": "선택한 RAM 모듈 용량의 합이 메인보드의 최대 지원 용량을 넘지 않는지 확인합니다.",
  "memory-slots": "선택한 RAM 수량과 킷당 물리 모듈 수를 곱한 값이 메인보드의 물리 슬롯 수를 넘지 않는지 확인합니다.",
  "memory-module-capacity": "RAM 모듈 1개 용량이 메인보드 최대 용량을 슬롯 수로 나눈 값보다 큰지 확인합니다. 계산값이라 주의로만 알려 드려요.",
  "memory-dual-channel": "RAM 수량과 킷당 물리 모듈 수를 계산해 2개 모듈 듀얼채널 구성을 권장합니다. 호환 문제는 아니며 성능에 주의가 필요한 항목입니다.",
  "memory-speed": "RAM 속도와 메인보드/CPU가 지원하는 속도를 살펴봅니다. EXPO/XMP를 켜야 하는 메모리는 기본 속도와 다를 수 있어요.",
  "memory-profile": "RAM의 EXPO/XMP 설정을 메인보드에서 사용할 수 있는지 확인합니다. 지원 정보가 다르면 기본 속도로 작동하거나 설정이 필요할 수 있어요.",
  "memory-mixing": "서로 다른 RAM을 함께 쓸 때 용량/속도/전압 등이 맞는지 살펴봅니다. 정보가 다르거나 부족하면 함께 쓸 때 문제가 생길 수 있어요.",
  "m2-slots": "선택한 M.2 SSD 수량과 메인보드의 M.2 슬롯 수를 비교합니다.",
  "m2-interface": "메인보드가 선택한 SATA 방식 M.2 SSD를 지원하는지 알 수 없어요.",
  "m2-pcie-generation": "SSD와 메인보드의 PCIe 세대가 다르면 최대 속도가 달라질 수 있어요.",
  "m2-slot-topology": "여러 SSD를 사용할 때 슬롯별 연결 정보를 알 수 없어요.",
  "m2-slot-selection": "SSD 수량과 선택한 M.2 슬롯 수가 맞지 않아요.",
  "m2-slot-routing": "선택한 SSD와 M.2 슬롯의 연결 방식이 맞지 않아요.",
  "m2-slot-sharing": "일부 M.2 슬롯은 GPU 또는 SATA 저장장치와 연결을 나눠 써요.",
  "m2-pcie-lane-sharing": "M.2 SSD와 GPU가 PCIe 대역폭을 나눠 쓸 수 있어요.",
  "sata-ports": "SATA SSD와 HDD를 연결할 포트가 부족해요.",
  "hdd-interface": "선택한 HDD의 연결 방식이 메인보드와 맞지 않아요.",
  "case-hdd-bays": "HDD 수량이 케이스의 장착 베이보다 많아요.",
  "case-ssd-bays": "2.5인치 SSD 수량이 케이스의 SSD 베이와 남는 3.5인치 베이를 합친 수보다 많아요. 브라켓 등으로 장착할 수 있어 주의로 알려 드려요.",
  "case-motherboard-form-factor": "메인보드 크기가 케이스와 맞지 않아요.",
  "case-fan-headers": "케이스 팬을 연결할 메인보드 단자가 부족해요. 팬 허브가 필요할 수 있어요.",
  "case-rgb-headers": "케이스와 메인보드의 RGB 연결 규격이 맞지 않아요.",
  "case-rgb-voltage": "RGB 5V와 12V는 서로 연결할 수 없어요.",
  "cpu-cooler-socket": "CPU와 쿨러의 소켓 규격이 맞지 않아요.",
  "cpu-cooler-capacity": "CPU 전력에 비해 쿨러의 냉각 용량이 부족할 수 있어요.",
  "case-cooler-height": "쿨러 높이가 케이스 허용 높이보다 높아요.",
  "case-radiator-support": "수랭 쿨러 라디에이터 크기가 케이스와 맞지 않아요.",
  "display-output": "그래픽카드가 없고 CPU 내장 그래픽도 사용할 수 없어요.",
  "gpu-motherboard-pcie": "그래픽카드 장착 폭과 메인보드 슬롯이 맞지 않아요.",
  "gpu-thickness": "그래픽카드 두께가 55mm 이상이라 옆 슬롯에 닿을 수 있어요.",
  "gpu-case-length": "그래픽카드가 케이스에 들어가지 않을 수 있어요.",
  "gpu-case-low-profile": "슬림 케이스에는 LP 브라켓 그래픽카드만 장착할 수 있어요.",
  "gpu-cable-clearance": "GPU 전원 케이블과 케이스 측면 공간이 맞지 않을 수 있어요.",
  "gpu-psu-power": "그래픽카드와 CPU에 필요한 전력보다 파워 용량이 부족해요.",
  "psu-system-power": "그래픽카드 없이 CPU 전력과 기본 시스템 부하로 추정한 전력보다 파워 여유가 적어요.",
  "gpu-psu-connector": "그래픽카드와 파워의 전원 커넥터가 맞지 않아요.",
  "gpu-psu-cable-topology": "파워 케이블 연결 방식이 그래픽카드 요구와 맞지 않을 수 있어요.",
  "psu-case-length": "파워서플라이가 케이스 안에 들어가지 않을 수 있어요.",
  "psu-case-form-factor": "파워서플라이 크기가 케이스와 맞지 않아요.",
  "psu-data-quality": "파워서플라이의 정격 출력 정보가 없어 호환 여부를 알 수 없어요."
};

function readRecommendationPreferences(): RecommendationPreferences {
  try {
    const raw = safeLocalStorage.getItem("pc-supporter-recommendation-preferences");
    if (!raw) return DEFAULT_RECOMMENDATION_PREFERENCES;
    const parsed = parseBuildTransfer({ selection: { memory: [], ssd: [], hdd: [], useIntegratedGraphics: true }, recommendationPreferences: JSON.parse(raw) });
    return parsed.envelope?.recommendationPreferences ?? DEFAULT_RECOMMENDATION_PREFERENCES;
  } catch {
    return DEFAULT_RECOMMENDATION_PREFERENCES;
  }
}

const emptyBuild = (): BuildSelection => ({
  memory: [],
  ssd: [],
  hdd: [],
  accessories: [],
  useIntegratedGraphics: true
});

const BUILD_DRAFT_STORAGE_KEY = "pc-supporter-draft";
const INVALID_BUILD_DRAFT_BACKUP_STORAGE_KEY = "pc-supporter-invalid-draft-backup";
const INVALID_BUILD_DRAFT_BACKUP_MAX_BYTES = 512_000;

function readBuildDraftStorageRaw() {
  try {
    return safeLocalStorage.getItem(BUILD_DRAFT_STORAGE_KEY);
  } catch {
    return null;
  }
}

const demoBuild = (): BuildSelection => ({
  cpu: { partId: "cpu-7500f", quantity: 1 },
  cooler: { partId: "cooler-small-am5", quantity: 1 },
  motherboard: { partId: "mb-a620-small", quantity: 1 },
  memory: [{ partId: "memory-ddr5-32-7200", quantity: 4 }],
  gpu: { partId: "gpu-rtx-5090", quantity: 1 },
  ssd: [{ partId: "ssd-nvme-1tb", quantity: 4 }],
  hdd: [{ partId: "hdd-seagate-4tb", quantity: 4 }],
  case: { partId: "case-compact-matx", quantity: 1 },
  psu: { partId: "psu-650w", quantity: 1 },
  accessories: [],
  useIntegratedGraphics: false
});

const compatibleDemoBuild = (): BuildSelection => ({
  cpu: { partId: "cpu-7800x3d", quantity: 1 },
  cooler: { partId: "cooler-tower-am5-1700", quantity: 1 },
  motherboard: { partId: "mb-b650-4x3", quantity: 1 },
  memory: [{ partId: "memory-ddr5-16-5600", quantity: 2 }],
  gpu: { partId: "gpu-rtx-4060", quantity: 1 },
  ssd: [{ partId: "ssd-nvme-1tb", quantity: 1 }],
  hdd: [{ partId: "hdd-seagate-4tb", quantity: 1 }],
  case: { partId: "case-full-airflow", quantity: 1 },
  psu: { partId: "psu-1000w", quantity: 1 },
  accessories: [],
  useIntegratedGraphics: false
});

function currentView() : View {
  const path = window.location.pathname;
  if (path.startsWith("/admin")) return "admin";
  if (path.startsWith("/watchlist/")) return "watchlist";
  if (path.startsWith("/budget-ladder/")) return "budget";
  if (path.startsWith("/generator-variants/")) return "generator-variants";
  if (path.startsWith("/compare/")) return "comparison";
  if (path.startsWith("/version-comparison/")) return "version-comparison";
  if (path === "/watchlist" || path === "/watchlist/") return "pricewatchlist";
  if (path.startsWith("/accessories")) return "accessories";
  if (path.startsWith("/history")) return "history";
  if (path.startsWith("/recommend")) return "generator";
  if (path.startsWith("/start")) return "start";
  if (path.startsWith("/result") || path.startsWith("/share")) return "result";
  if (path.startsWith("/build")) return "editor";
  if (path.startsWith("/catalog")) return "catalog";
  return "home";
}

function resultFindingRuleIntentForLocation(view: View, search: string) {
  return view === "result" ? resultFindingRuleFromSearch(search) : null;
}

const resultSectionTargetIds: Record<ResultSection, string> = {
  findings: "result-findings",
  "purchase-list": "purchase-list-panel",
  "purchase-checklist": "purchase-checklist",
  "purchase-decision": "purchase-decision-gate",
  actions: "build-action-center"
};

function compatibilityReportViewStateForLocation(): CompatibilityReportViewState {
  const findingFilter = resultFindingFilterFromSearch(window.location.search);
  const section = resultSectionFromHash(window.location.hash);
  return {
    path: `${window.location.pathname}${findingFilter === "all" ? "" : `?finding=${encodeURIComponent(findingFilter)}`}${section ? `#${section}` : ""}`,
    findingFilter,
    ...(section ? { section } : {})
  };
}

function readLastCompatibilityResult(): CompatibilityResult | null {
  try {
    const raw = safeSessionStorage.getItem("pc-supporter-last-compatibility-result");
    return publicCompatibilityResultFromStoredJson(raw);
  } catch {
    return null;
  }
}

function readLastCompatibilityInputFingerprint() {
  try {
    return safeSessionStorage.getItem("pc-supporter-last-compatibility-input");
  } catch {
    return null;
  }
}

function readBuildHistory(): BuildHistoryEntry[] {
  try {
    const raw = safeSessionStorage.getItem("pc-supporter-build-history");
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    if (parsed.length > LOCAL_SAVED_STATE_LIMIT) return [];
    return parsed.filter((entry): entry is BuildHistoryEntry => {
      if (!entry || typeof entry !== "object") return false;
      const candidate = entry as Partial<BuildHistoryEntry>;
      return typeof candidate.id === "string"
        && typeof candidate.label === "string"
        && typeof candidate.changedAt === "string"
        && Boolean(candidate.snapshot)
        && typeof candidate.snapshot === "object"
        && Boolean(candidate.snapshot.build)
        && typeof candidate.snapshot.build === "object"
        && Boolean(candidate.snapshot.recommendationPreferences)
        && typeof candidate.snapshot.recommendationPreferences === "object";
    }).slice(0, LOCAL_SAVED_STATE_LIMIT);
  } catch {
    return [];
  }
}

function readLocalSavedWatchlistLinks(): SavedWatchlistLink[] {
  try {
    return savedWatchlistLinksFromJson(safeLocalStorage.getItem(SAVED_WATCHLIST_LINK_STORAGE_KEY));
  } catch {
    return [];
  }
}

type WatchlistAlertBundle = {
  watchlistId: string;
  watchlistName?: string;
  items: HomeAlertItem[];
  unreadCount: number;
};

type HomeAlertItem = {
  id: string;
  itemKey: string;
  message: string;
  kind: "drop" | "target" | "availability";
  createdAt: string;
  readAt?: string;
};

type UnifiedAlertItem = {
  id: string;
  source: "build" | "watchlist";
  sourceLabel: string;
  kind: string;
  title: string;
  message: string;
  alternative?: SavedBuildMonitorAlternative;
  createdAt: string;
  read: boolean;
};

const WATCHLIST_ALERT_KIND_LABELS: Record<HomeAlertItem["kind"], string> = {
  drop: "가격 하락",
  target: "목표가 도달",
  availability: "판매 상태 변화"
};

function readSavedWatchlistOwnerTokens() {
  try {
    const raw = safeLocalStorage.getItem(SAVED_WATCHLIST_OWNER_TOKENS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {} as Record<string, string>;
    const entries = Object.entries(parsed);
    if (entries.length > LOCAL_SAVED_STATE_LIMIT) return {} as Record<string, string>;
    return Object.fromEntries(entries.filter(([id, token]) => typeof id === "string" && typeof token === "string" && token.length >= 40).slice(0, LOCAL_SAVED_STATE_LIMIT));
  } catch {
    return {} as Record<string, string>;
  }
}

function writeSavedWatchlistOwnerTokens(tokens: Record<string, string>) {
  try {
    safeLocalStorage.setItem(SAVED_WATCHLIST_OWNER_TOKENS_STORAGE_KEY, JSON.stringify(Object.fromEntries(Object.entries(tokens).slice(0, LOCAL_SAVED_STATE_LIMIT))));
  } catch {
    // A full local storage bucket must not prevent price tracking from working.
  }
}

function rememberSavedWatchlistOwnerToken(id: string, token: string) {
  if (!id.trim() || !token.trim()) return;
  writeSavedWatchlistOwnerTokens({ [id]: token, ...readSavedWatchlistOwnerTokens() });
}

function readSavedWatchlistOwnerToken(id: string) {
  return readSavedWatchlistOwnerTokens()[id];
}

function readSavedWatchlistLink() {
  try {
    const raw = safeLocalStorage.getItem(SAVED_WATCHLIST_LINK_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : undefined;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const candidate = parsed as Partial<SavedWatchlistLinkState>;
    return typeof candidate.id === "string" && candidate.id.trim() ? { id: candidate.id, ...(typeof candidate.expiresAt === "string" ? { expiresAt: candidate.expiresAt } : {}) } : null;
  } catch {
    return null;
  }
}

function writeSavedWatchlistLink(link: SavedWatchlistLinkState | null) {
  try {
    if (link) safeLocalStorage.setItem(SAVED_WATCHLIST_LINK_STORAGE_KEY, JSON.stringify(link));
    else safeLocalStorage.removeItem(SAVED_WATCHLIST_LINK_STORAGE_KEY);
  } catch {
    // A full local storage bucket must not prevent price tracking from working.
  }
}

function BootstrapNotice({ issues, online, apiStatus, onRetry, onRetryAll, retryingResource, retryingAll }: { issues: BootstrapIssue[]; online: boolean; apiStatus: ApiStatusDetails; onRetry: (resource: BootstrapResource) => void; onRetryAll: () => void; retryingResource: BootstrapResource | null; retryingAll: boolean }) {
  const apiUnavailable = apiStatus.status === "offline";
  const apiDegraded = apiStatus.status === "degraded";
  const visibleIssues = issues.filter((issue) => issue.resource !== "meta");
  const headline = !online ? "인터넷 연결이 끊겼어요." : "견적 정보를 불러오지 못했어요.";
  const description = !online ? "입력한 견적은 그대로예요. 인터넷 연결 후 다시 불러와 주세요." : "입력한 견적은 그대로예요. 연결이 돌아오면 아래 정보를 다시 불러와 주세요.";
  return <div className={online ? "bootstrap-notice" : "bootstrap-notice offline"} role="alert">
    <div className="bootstrap-notice-copy"><FiXCircle /><div><strong>{headline}</strong><p>{description}</p>{visibleIssues.length > 0 && <ul>{visibleIssues.map((issue) => <li key={issue.resource}><span>{issue.resource === "parts" ? "부품 정보를" : "저장한 견적을"} 불러오지 못했어요.</span><button className="text-button" type="button" onClick={() => onRetry(issue.resource)} disabled={retryingResource === issue.resource || !online}>{retryingResource === issue.resource ? <><FiLoader className="spin" /> 불러오는 중...</> : <><FiRefreshCw /> 다시 불러오기</>}</button></li>)}</ul>}{(!online || apiUnavailable || apiDegraded || visibleIssues.length > 1 || issues.length > visibleIssues.length) && <button className="button button-small button-light bootstrap-retry-all" type="button" onClick={onRetryAll} disabled={!online || retryingAll}>{retryingAll ? <><FiLoader className="spin" /> 전체 불러오는 중...</> : <><FiRefreshCw /> {!online ? "연결 후 다시 불러오기" : "다시 불러오기"}</>}</button>}</div></div>
  </div>;
}

function DraftSyncNotice({ build, preferences, onApply, onDismiss }: { build?: BuildSelection; preferences?: RecommendationPreferences; onApply: () => void; onDismiss: () => void }) {
  const sourceBuild = build ?? emptyBuild();
  const selectedCategories = PART_CATEGORIES.filter((category) => selectionList(sourceBuild, category).length > 0).length;
  const selectedParts = PART_CATEGORIES.reduce((count, category) => count + selectionList(sourceBuild, category).length, 0);
  const accessoryCount = accessorySelections(sourceBuild).length;
  const peripheralText = accessoryCount > 0 ? " / 주변 부품 " + accessoryCount + "종" : "";
  const incomingSummary = [
    build ? selectedParts + "개 부품 / " + selectedCategories + "개 범주" + peripheralText : undefined,
    preferences ? "사용 목적 " + RECOMMENDATION_PROFILE_LABELS[preferences.profile] : undefined
  ].filter((value): value is string => Boolean(value)).join(" / ");
  const summaryText = incomingSummary || "변경 내용";
  return <section className="draft-sync-notice" role="status" aria-label="다른 탭 견적 변경 알림"><div className="draft-sync-notice-copy"><FiRefreshCw /><div><strong>다른 탭에서 견적이 바뀌었어요.</strong><p>변경된 내용({summaryText})을 불러올까요?</p></div></div><div className="draft-sync-notice-actions"><button className="button button-small button-primary" type="button" onClick={onApply}>변경 내용 불러오기</button><button className="text-button" type="button" onClick={onDismiss}>현재 견적 유지</button></div></section>;
}
function AppHeaderLoadingFallback() {
  return <header className="topbar" aria-hidden="true" data-testid="app-header-loading-fallback">
    <div className="topbar-inner">
      <span className="mobile-header-menu"><FiMenu /></span>
      <span className="brand">
        <span className="brand-mark"><BrandMark /></span>
        <span><strong>PC Supporter</strong></span>
      </span>
      <span className="topbar-status loading"><span className="status-dot loading" /> 서비스 동기화 중</span>
    </div>
    <nav className="mobile-bottom-nav" aria-hidden="true">
      <span className="mobile-bottom-nav-item"><FiHome /><span>홈</span></span>
      <span className="mobile-bottom-nav-item"><FiSearch /><span>견적</span></span>
      <span className="mobile-bottom-nav-item"><FiLayers /><span>카탈로그</span></span>
      <span className="mobile-bottom-nav-item"><span className="mobile-bottom-nav-icon"><FiBookmark /></span><span>저장</span></span>
      <span className="mobile-bottom-nav-item"><FiMoreHorizontal /><span>더보기</span></span>
    </nav>
  </header>;
}

function forgetSavedBuild(id: string) {
  writeSavedBuildIds(readSavedBuildIds().filter((savedId) => savedId !== id));
  const tokens = readSavedBuildOwnerTokens();
  delete tokens[id];
  writeSavedBuildOwnerTokens(tokens);
  removeOwnerSessionResource("build", id);
}

function App() {
  const ownerSessionResources = useSyncExternalStore(subscribeOwnerSessionResources, ownerSessionResourcesSnapshot, ownerSessionResourcesSnapshot);
  const [initialDraftLoad] = useState(() => parseBuildDraftStorage(readBuildDraftStorageRaw()));
  const localStorageHealth = useSyncExternalStore(subscribeLocalStorageHealth, getLocalStorageHealth, getLocalStorageHealth);
  const [draftOverwriteBlocked, setDraftOverwriteBlocked] = useState(initialDraftLoad.status === "recovered");
  const [draftOverwriteRaw, setDraftOverwriteRaw] = useState<string | null>(null);
  const [draftOverwriteExported, setDraftOverwriteExported] = useState(false);
  const [view, setView] = useState<View>(currentView);
  const [locationKey, setLocationKey] = useState(() => `${window.location.pathname}${window.location.search}${window.location.hash}`);
  const [networkOnline, setNetworkOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine);
  useMotionChoreography(`${view === "generator" ? "editor" : view}|${locationKey}`);
  // 홈에서 다음에 갈 가능성이 큰 화면(온보딩·견적 작업 공간) 청크를 유휴 시간에 미리 받아
  // "불러오는 중" 대기를 없앤다. 같은 import는 Vite가 한 번만 받는다.
  useEffect(() => {
    if (view !== "home") return;
    const prefetch = () => { void ensureFullStyles(); void import("./QuoteOnboardingView"); void import("./BuildWorkspaceView"); };
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(prefetch, { timeout: 3000 });
      return () => window.cancelIdleCallback(handle);
    }
    const timer = window.setTimeout(prefetch, 1500);
    return () => window.clearTimeout(timer);
  }, [view]);
  useEffect(() => { installButtonRipple(); }, []);
  const [apiStatusDetails, setApiStatusDetails] = useState<ApiStatusDetails>(apiStatusDetailsSnapshot);
  const [build, setBuild] = useState<BuildSelection>(() => initialDraftLoad.build);
  // 초안 부품 정보를 서버에서 채우는 동안에는 "부품 정보 없음" 대신 불러오는 중으로 표시한다.
  const [buildHydratedFor, setBuildHydratedFor] = useState<BuildSelection | null>(null);
  const buildPartsLoading = buildHydratedFor !== build;
  const [result, setResult] = useState<CompatibilityResult | null>(readLastCompatibilityResult);
  const [checkedInputFingerprint, setCheckedInputFingerprint] = useState<string | null>(readLastCompatibilityInputFingerprint);
  const [parts, setParts] = useState<Part[]>([]);
  // 견적 마법사가 담은 견본견적 — 결과 화면의 등급 바꾸기와 견본 부품 ±의 기준.
  const [activeSample, setActiveSample] = useState<ActiveSampleContext | null>(readActiveSampleContext);
  const [samplePayload, setSamplePayload] = useState<SampleBuildsPayload | null>(null);
  const [accessoryItems, setAccessoryItems] = useState<AccessoryItem[]>([]);
  const [meta, setMeta] = useState<ServiceMeta | null>(null);
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>([]);
  const [savedBuildMonitorAlerts, setSavedBuildMonitorAlerts] = useState<SavedBuildMonitorAlert[]>(() => savedBuildMonitorAlertsFromJson(safeLocalStorage.getItem(SAVED_BUILD_MONITOR_ALERTS_STORAGE_KEY)));
  const [watchlistAlertBundles, setWatchlistAlertBundles] = useState<WatchlistAlertBundle[]>([]);
  const watchlistAlertSyncVersionRef = useRef(0);
  const [browserNotificationPermission, setBrowserNotificationPermission] = useState<BrowserNotificationPermission>(currentBrowserNotificationPermission);
  const [browserNotificationEnabled, setBrowserNotificationEnabled] = useState(() => browserNotificationEnabledFromStorage(safeLocalStorage.getItem(BROWSER_NOTIFICATION_ENABLED_STORAGE_KEY)));
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [checking, setChecking] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatorDraft, setGeneratorDraft] = useState<BuildGenerationResult | null>(null);
  const [appliedGeneratorDraft, setAppliedGeneratorDraft] = useState<BuildGenerationResult | null>(() => generatedDraftContextFromJson(safeLocalStorage.getItem(GENERATED_DRAFT_CONTEXT_KEY)));
  const [generatorVariants, setGeneratorVariants] = useState<GeneratorVariantResult[]>([]);
  const [generatorBudgetLadder, setGeneratorBudgetLadder] = useState<GeneratorBudgetResult[]>([]);
  const [generatorError, setGeneratorError] = useState<string | null>(null);
  const [generatorRequestId, setGeneratorRequestId] = useState<string | null>(null);
  const [generatorDiagnostics, setGeneratorDiagnostics] = useState<BuildGenerationDiagnostic[]>([]);
  const [generatorRecoveryOptions, setGeneratorRecoveryOptions] = useState<BuildGenerationRecoveryOption[]>([]);
  const [budgetLadderShares, setBudgetLadderShares] = useState<BudgetLadderLocalShareEntry[]>(() => budgetLadderLocalSharesFromJson(safeLocalStorage.getItem(BUDGET_LADDER_LOCAL_SHARES_STORAGE_KEY)));
  const [alternativeComparisonShares, setAlternativeComparisonShares] = useState<AlternativeComparisonLocalShareEntry[]>(() => alternativeComparisonLocalSharesFromJson(safeLocalStorage.getItem(ALTERNATIVE_COMPARISON_LOCAL_SHARES_STORAGE_KEY)));
  const [savedBuildVersionShares, setSavedBuildVersionShares] = useState<SavedBuildVersionLocalShareEntry[]>(() => savedBuildVersionLocalSharesFromJson(safeLocalStorage.getItem(SAVED_BUILD_VERSION_LOCAL_SHARES_STORAGE_KEY)));
  const localShareMutationContextRef = useRef(0);
  const [toast, setToast] = useState<string | null>(null);
  const [draftRecovery, setDraftRecovery] = useState<BuildDraftLoadResult | null>(() => initialDraftLoad.status === "recovered" ? initialDraftLoad : null);
  const [incomingDraft, setIncomingDraft] = useState<BuildSelection | null>(null);
  const [incomingPreferences, setIncomingPreferences] = useState<RecommendationPreferences | null>(null);
  const [refreshingPartId, setRefreshingPartId] = useState<string | null>(null);
  const [catalogRefreshProgress, setCatalogRefreshProgress] = useState<CatalogRefreshProgress | null>(null);
  const [catalogRefreshReport, setCatalogRefreshReport] = useState<CatalogRefreshReport | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareExpiresAt, setShareExpiresAt] = useState<string | null>(null);
  const [shareOwnerToken, setShareOwnerToken] = useState<string | null>(null);
  const [currentBuildOrigin, setCurrentBuildOrigin] = useState<SavedBuildOrigin | null>(null);
  const [revokingShare, setRevokingShare] = useState(false);
  const [recordingCheckId, setRecordingCheckId] = useState<string | null>(null);
  const [openingSavedBuildId, setOpeningSavedBuildId] = useState<string | null>(null);
  const [pendingResultFindingRuleId, setPendingResultFindingRuleId] = useState<string | null>(() => resultFindingRuleIntentForLocation(currentView(), window.location.search));
  const [savedCheckHistory, setSavedCheckHistory] = useState<SavedBuildCheckSnapshot[] | null>(null);
  const [shareLoading, setShareLoading] = useState(() => window.location.pathname.startsWith("/share/"));
  const [shareLoadError, setShareLoadError] = useState<string | null>(null);
  const [shareLoadRetryNonce, setShareLoadRetryNonce] = useState(0);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [recoveryCodeNotice, setRecoveryCodeNotice] = useState<{ code: string; buildName: string } | null>(null);
  const [recoveryCodeBusy, setRecoveryCodeBusy] = useState(false);
  const [myPcBusyId, setMyPcBusyId] = useState<string | null>(null);
  const [recoverOwnershipTarget, setRecoverOwnershipTarget] = useState<{ id: string; name?: string } | null | "open">(null);
  const [saveBuildTarget, setSaveBuildTarget] = useState<SaveBuildTarget | null>(null);
  const [buildImportPreview, setBuildImportPreview] = useState<BuildTransferEnvelope | null>(null);
  const [pendingBuildChange, setPendingBuildChange] = useState<PendingBuildChange | null>(null);
  const [buildChangeDialogComponent, setBuildChangeDialogComponent] = useState<ComponentType<BuildChangeDialogProps> | null>(null);
  const [buildChangeResultComparison, setBuildChangeResultComparison] = useState<BuildChangeResultComparison | null>(null);
  const [scenarioPreview, setScenarioPreview] = useState<BuildScenarioPreviewState | null>(null);
  const [adjustingPartKey, setAdjustingPartKey] = useState<string | null>(null);
  const [upgradeBundleScenarioPreview, setUpgradeBundleScenarioPreview] = useState<UpgradeBundleScenarioPreviewState | null>(null);
  const [candidateScenarioComparison, setCandidateScenarioComparison] = useState<CandidateScenarioCompareState | null>(null);
  const [saveName, setSaveName] = useState("나의 PC 견적");
  const [saveDecisionNote, setSaveDecisionNote] = useState("");
  const [saveExpiryDays, setSaveExpiryDays] = useState<SavedWatchlistExpiryDays>("never");
  const [metadataEditTarget, setMetadataEditTarget] = useState<SavedBuild | null>(null);
  const [metadataEditName, setMetadataEditName] = useState("");
  const [metadataEditDecisionNote, setMetadataEditDecisionNote] = useState("");
  const [metadataSaving, setMetadataSaving] = useState(false);
  const metadataMutationRequestRef = useRef(0);
  const [saving, setSaving] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [recommendationPreferences, setRecommendationPreferences] = useState<RecommendationPreferences>(readRecommendationPreferences);
  const [changeHistory, setChangeHistory] = useState<BuildHistoryEntry[]>(readBuildHistory);
  const [bootstrapIssues, setBootstrapIssues] = useState<BootstrapIssue[]>([]);
  const [bootstrapRetryRequest, setBootstrapRetryRequest] = useState<{ nonce: number; resource: BootstrapResource | null }>({ nonce: 0, resource: null });
  const [bootstrapLoading, setBootstrapLoading] = useState(true);
  const bootstrapIssuesRef = useRef<BootstrapIssue[]>([]);
  const previousInputSnapshotRef = useRef<BuildInputSnapshot | null>(null);
  const currentBuildRef = useRef(build);
  const currentPreferencesRef = useRef(recommendationPreferences);
  const partsRequestRef = useRef(0);
  const metaRefreshRequestRef = useRef(0);
  const savedBuildsRequestRef = useRef(0);
  const historySavedBuildRefreshRouteSequenceRef = useRef<number | null>(null);
  const skipNextHistoryRef = useRef(false);
  const historySequenceRef = useRef(0);
  const checkRequestSequenceRef = useRef(0);
  const catalogRefreshRequestRef = useRef(0);
  const routeRequestSequenceRef = useRef(0);
  const selectionHydrationAbortControllerRef = useRef<AbortController | null>(null);
  const buildHydrationAbortControllerRef = useRef<AbortController | null>(null);
  const saveBuildRequestRef = useRef(0);
  const savedBuildMutationRequestRef = useRef(0);
  const generatorRequestRef = useRef(0);
  const savedBuildVersionShareInFlightRef = useRef(false);
  const alternativeComparisonShareInFlightRef = useRef(new Set<string>());
  const alternativeComparisonRevokeInFlightRef = useRef(new Map<string, number>());
  const savedBuildVersionRevokeInFlightRef = useRef(new Set<string>());
  const buildChangeDialogRequestRef = useRef(0);
  const scenarioRequestSequenceRef = useRef(0);
  const openingSavedBuildIdRef = useRef<string | null>(null);
  const openingSavedBuildRequestRef = useRef(0);
  const savedBuildServerAlertSyncVersionRef = useRef(0);
  const deliveredBrowserNotificationIdsRef = useRef(new Set(browserNotificationIdsFromJson(safeLocalStorage.getItem(BROWSER_NOTIFICATION_DELIVERED_STORAGE_KEY))));

  const partMap = useMemo(() => new Map(parts.map((part) => [part.id, part])), [parts]);
  const accessoryMap = useMemo(() => new Map(accessoryItems.map((item) => [item.id, item])), [accessoryItems]);
  const savedBuildUnreadAlertCount = useMemo(() => savedBuildMonitorAlerts.filter((alert) => savedBuildMonitorAlertMatches(alert, "unread")).length, [savedBuildMonitorAlerts]);
  const watchlistUnreadAlertCount = useMemo(() => watchlistAlertBundles.reduce((sum, bundle) => sum + bundle.unreadCount, 0), [watchlistAlertBundles]);
  const homeAlertItems = useMemo<UnifiedAlertItem[]>(() => [
    ...savedBuildMonitorAlerts.filter((alert) => !alert.dismissedAt).map((alert) => ({ id: `build:${alert.id}`, source: "build" as const, sourceLabel: alert.buildName, kind: alert.kind, title: alert.title, message: alert.message, ...(alert.alternative ? { alternative: alert.alternative } : {}), createdAt: alert.createdAt, read: Boolean(alert.readAt) })),
    ...watchlistAlertBundles.flatMap((bundle) => bundle.items.map((alert) => ({ id: `watchlist:${bundle.watchlistId}:${alert.id}`, source: "watchlist" as const, sourceLabel: bundle.watchlistName ?? "가격 추적", kind: alert.kind, title: WATCHLIST_ALERT_KIND_LABELS[alert.kind] ?? alert.kind, message: alert.message, createdAt: alert.createdAt, read: Boolean(alert.readAt) })))
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5), [savedBuildMonitorAlerts, watchlistAlertBundles]);
  const homeUnreadAlertCount = savedBuildUnreadAlertCount + watchlistUnreadAlertCount;
  const homeHasBuildAlerts = useMemo(() => savedBuildMonitorAlerts.some((alert) => !alert.dismissedAt), [savedBuildMonitorAlerts]);
  const homeHasWatchlistAlerts = useMemo(() => watchlistAlertBundles.some((bundle) => bundle.items.length > 0), [watchlistAlertBundles]);
  const shareOwnerManaged = Boolean(shareId && hasOwnerSessionResource("build", shareId));
  const ownerSavedBuildKey = useMemo(() => savedBuilds.filter((saved) => Boolean(readSavedBuildOwnerToken(saved.id)) || hasOwnerSessionResource("build", saved.id)).map((saved) => saved.id).join(","), [savedBuilds, ownerSessionResources]);
  const ownerSavedBuildContextKey = useMemo(() => savedBuilds
    .filter((saved) => Boolean(readSavedBuildOwnerToken(saved.id)) || hasOwnerSessionResource("build", saved.id))
    .map((saved) => `${saved.id}:${saved.updatedAt}:${readSavedBuildOwnerToken(saved.id) ?? (hasOwnerSessionResource("build", saved.id) ? "session" : "")}`)
    .join("|"), [savedBuilds, ownerSessionResources]);
  const currentInputFingerprint = useMemo(
    () => buildCompatibilityInputFingerprint(build, recommendationPreferences),
    [build, recommendationPreferences]
  );
  const resultIsStale = Boolean(result) && checkedInputFingerprint !== currentInputFingerprint;
  const currentGeneratedDraft = appliedGeneratorDraft
    && buildCompatibilityInputFingerprint(appliedGeneratorDraft.selection, recommendationPreferencesForGeneratedDraft(appliedGeneratorDraft)) === currentInputFingerprint
    ? appliedGeneratorDraft : null;

  useEffect(() => {
    if (appliedGeneratorDraft?.gamingTestbedPhase1) safeLocalStorage.setItem(GENERATED_DRAFT_CONTEXT_KEY, JSON.stringify(generatedDraftWithoutPersistedFpsAssessment(appliedGeneratorDraft)));
    else safeLocalStorage.removeItem(GENERATED_DRAFT_CONTEXT_KEY);
  }, [appliedGeneratorDraft]);

  const refreshMeta = useCallback(async () => {
    const requestVersion = ++metaRefreshRequestRef.current;
    try {
      const nextMeta = await api<ServiceMeta>("/api/meta");
      if (metaRefreshRequestRef.current === requestVersion) setMeta(nextMeta);
    } catch {
      // Meta refresh is best effort; keep the current snapshot until a newer
      // request succeeds or bootstrap retry is requested.
    }
  }, []);

  useEffect(() => {
    bootstrapIssuesRef.current = bootstrapIssues;
  }, [bootstrapIssues]);

  useEffect(() => {
    const onOnline = () => {
      setNetworkOnline(true);
      if (bootstrapIssuesRef.current.length > 0) setBootstrapRetryRequest((current) => ({ resource: null, nonce: current.nonce + 1 }));
    };
    const onOffline = () => setNetworkOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => subscribeApiStatus(setApiStatusDetails), []);

  useEffect(() => {
    trackUsageEvent("app_open");
  }, []);

  // 퍼널 분석용 화면 전환 추적 — 라우트 뷰가 바뀔 때마다 기록한다.
  useEffect(() => {
    trackUsageEvent("view", { view });
  }, [view]);

  useEffect(() => {
    if (view !== "editor" || new URLSearchParams(window.location.search).get("entry") !== "shared-generator") return;
    let raw: string | null = null;
    try {
      raw = safeSessionStorage.getItem(GENERATOR_VARIANTS_DRAFT_TRANSFER_KEY);
      if (raw) safeSessionStorage.removeItem(GENERATOR_VARIANTS_DRAFT_TRANSFER_KEY);
    } catch {
      setToast("공유된 현재 결과를 편집기로 가져오지 못했습니다.");
      return;
    }
    if (!raw) return;
    try {
      const transfer = generatorVariantsDraftTransferFromUnknown(JSON.parse(raw));
      if (!transfer) {
        setToast("공유된 현재 결과의 draft를 읽지 못했습니다.");
        return;
      }
      const transferOrigin = transfer.origin ? savedBuildOriginForGeneratorVariantsTransfer(transfer.origin, transfer.draft.priority) : undefined;
      if (transfer.mode === "save") {
        void saveGeneratedDraft(transfer.draft, transferOrigin);
      } else {
        void applyGeneratedDraft(transfer.draft, transfer.mode === "check", transferOrigin);
      }
    } catch {
      setToast("공유된 현재 결과를 읽지 못했습니다.");
    }
  }, [view, locationKey]);

  useEffect(() => {
    currentBuildRef.current = build;
  }, [build]);

  useEffect(() => {
    currentPreferencesRef.current = recommendationPreferences;
  }, [recommendationPreferences]);

  useEffect(() => {
    const onDraftStorage = (event: StorageEvent) => {
      if (event.key === BUILD_DRAFT_STORAGE_KEY) {
        const sync = buildDraftSyncFor(currentBuildRef.current, event.newValue);
        if (sync.status === "changed") setIncomingDraft(sync.build);
      }
      if (event.key === "pc-supporter-recommendation-preferences") {
        const sync = recommendationPreferencesSyncFor(currentPreferencesRef.current, event.newValue);
        if (sync.status === "changed") setIncomingPreferences(sync.preferences);
      }
      if (event.key === SAVED_BUILD_IDS_STORAGE_KEY) {
        void refreshSavedBuildsForBrowser()
          .catch(() => {
            // A different tab may save while the API is temporarily unavailable.
            // Keep the current list and let the normal bootstrap/retry path recover it.
          });
      }
      if (event.key === SAVED_BUILD_METADATA_SYNC_STORAGE_KEY) {
        void refreshSavedBuildsForBrowser()
          .catch(() => {
            // Metadata edits are best effort across tabs; the editing tab already has the response.
          });
      }
      if (event.key === SAVED_BUILD_OWNER_TOKENS_STORAGE_KEY) {
        void refreshSavedBuildsForBrowser()
          .catch(() => {
            // Owner-token rotation is best effort across tabs; the owning tab already has the response.
          });
      }
    };
    window.addEventListener("storage", onDraftStorage);
    return () => window.removeEventListener("storage", onDraftStorage);
  }, []);

  useEffect(() => {
    if (!ownerSessionModeSupported()) return;
    void initializeOwnerSession().catch(() => undefined);
    const onOnline = () => { void initializeOwnerSession().catch(() => undefined); };
    const onOwnerCredentialStorage = (event: StorageEvent) => {
      if (!OWNER_SESSION_STORAGE_KEYS.includes(event.key as typeof OWNER_SESSION_STORAGE_KEYS[number])) return;
      void initializeOwnerSession().catch(() => undefined);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("storage", onOwnerCredentialStorage);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("storage", onOwnerCredentialStorage);
    };
  }, []);

  useEffect(() => {
    if (!draftRecovery) return;
    let backupSaved = false;
    let raw: string | null = null;
    try {
      raw = readBuildDraftStorageRaw();
      if (raw && raw.length <= INVALID_BUILD_DRAFT_BACKUP_MAX_BYTES) {
        const backup = JSON.stringify({ savedAt: new Date().toISOString(), errors: draftRecovery.errors, raw });
        safeLocalStorage.setItem(INVALID_BUILD_DRAFT_BACKUP_STORAGE_KEY, backup);
        backupSaved = getLocalStorageHealth().persistence === "persistent" && safeLocalStorage.getItem(INVALID_BUILD_DRAFT_BACKUP_STORAGE_KEY) === backup;
      }
    } catch {
      // The original draft remains untouched when it cannot be backed up.
    }
    if (backupSaved) {
      setDraftOverwriteBlocked(false);
      setDraftOverwriteRaw(null);
      setToast("저장된 견적 형식을 읽지 못해 빈 견적으로 복구했습니다. 이전 내용은 브라우저 백업에 보관했습니다.");
    } else {
      setDraftOverwriteBlocked(true);
      setDraftOverwriteRaw(raw);
      setDraftOverwriteExported(false);
      setToast("저장된 견적을 읽지 못했습니다. 이전 내용을 내보내기 전까지 자동 저장을 멈췄습니다.");
    }
    setDraftRecovery(null);
  }, [draftRecovery]);

  usePersistToLocalStorage(SAVED_BUILD_MONITOR_ALERTS_STORAGE_KEY, savedBuildMonitorAlerts, savedBuildMonitorAlertsToJson);
  useStorageKeyListener(SAVED_BUILD_MONITOR_ALERTS_STORAGE_KEY, (newValue) => setSavedBuildMonitorAlerts(savedBuildMonitorAlertsFromJson(newValue)));

  usePersistToLocalStorage(BUDGET_LADDER_LOCAL_SHARES_STORAGE_KEY, budgetLadderShares, budgetLadderLocalSharesToJson);
  useStorageKeyListener(BUDGET_LADDER_LOCAL_SHARES_STORAGE_KEY, (newValue) => {
    localShareMutationContextRef.current += 1;
    setBudgetLadderShares(budgetLadderLocalSharesFromJson(newValue));
  });

  usePersistToLocalStorage(ALTERNATIVE_COMPARISON_LOCAL_SHARES_STORAGE_KEY, alternativeComparisonShares, alternativeComparisonLocalSharesToJson);
  useStorageKeyListener(ALTERNATIVE_COMPARISON_LOCAL_SHARES_STORAGE_KEY, (newValue) => {
    localShareMutationContextRef.current += 1;
    setAlternativeComparisonShares(alternativeComparisonLocalSharesFromJson(newValue));
  });

  usePersistToLocalStorage(SAVED_BUILD_VERSION_LOCAL_SHARES_STORAGE_KEY, savedBuildVersionShares, savedBuildVersionLocalSharesToJson);
  useStorageKeyListener(SAVED_BUILD_VERSION_LOCAL_SHARES_STORAGE_KEY, (newValue) => {
    localShareMutationContextRef.current += 1;
    setSavedBuildVersionShares(savedBuildVersionLocalSharesFromJson(newValue));
  });

  useEffect(() => {
    if (!ownerSessionModeSupported() || !hasStoredOwnerCredentials()) return;
    void retryOwnerSessionMigration().catch(() => undefined);
  }, [budgetLadderShares, alternativeComparisonShares, savedBuildVersionShares]);

  usePersistToLocalStorage(BROWSER_NOTIFICATION_ENABLED_STORAGE_KEY, browserNotificationEnabled, String);
  useStorageKeyListener(BROWSER_NOTIFICATION_ENABLED_STORAGE_KEY, (newValue) => setBrowserNotificationEnabled(browserNotificationEnabledFromStorage(newValue)));

  useEffect(() => {
    const refreshPermission = () => setBrowserNotificationPermission(currentBrowserNotificationPermission());
    window.addEventListener("focus", refreshPermission);
    document.addEventListener("visibilitychange", refreshPermission);
    return () => {
      window.removeEventListener("focus", refreshPermission);
      document.removeEventListener("visibilitychange", refreshPermission);
    };
  }, []);

  useStorageKeyListener(BROWSER_NOTIFICATION_DELIVERED_STORAGE_KEY, (newValue) => {
    const delivered = deliveredBrowserNotificationIdsRef.current;
    delivered.clear();
    browserNotificationIdsFromJson(newValue).forEach((id) => delivered.add(id));
  });

  useEffect(() => {
    if (!browserNotificationEnabled || browserNotificationPermission !== "granted" || !("Notification" in window)) return;
    const delivered = deliveredBrowserNotificationIdsRef.current;
    const newAlerts = savedBuildMonitorAlerts.filter((alert) => !alert.readAt && !alert.dismissedAt && !delivered.has(alert.id));
    if (newAlerts.length === 0) return;
    const deliveredNow: string[] = [];
    for (const alert of newAlerts) {
      try {
        const notification = new window.Notification(`PC Supporter / ${alert.buildName}`, {
          body: `${savedBuildMonitorTitleForDisplay(alert.title)} / ${savedBuildMonitorSummaryForDisplay(alert.message)}${alert.alternative ? ` / ${alert.alternative.currentPartName} → ${alert.alternative.candidatePartName}` : ""}${alert.findingTitles && alert.findingTitles.length > 0 ? ` / 영향받는 항목: ${alert.findingTitles.slice(0, 2).join(", ")}` : ""}`,
          tag: alert.id
        });
        notification.onclick = () => {
          notification.close();
          window.focus();
          const findingRuleId = alert.findingRuleIds?.[0];
          const findingQuery = findingRuleId ? `?findingRule=${encodeURIComponent(findingRuleId)}` : "";
          window.location.assign(`/share/${encodeURIComponent(alert.buildId)}${findingQuery}#findings`);
        };
        deliveredNow.push(alert.id);
      } catch {
        // Permission can change between the state check and constructor call.
      }
    }
    if (deliveredNow.length > 0) {
      const nextDelivered = mergeBrowserNotificationIds([...delivered], deliveredNow);
      delivered.clear();
      nextDelivered.forEach((id) => delivered.add(id));
      try {
        safeLocalStorage.setItem(BROWSER_NOTIFICATION_DELIVERED_STORAGE_KEY, browserNotificationIdsToJson(nextDelivered));
      } catch {
        // Delivery ledger persistence is best effort.
      }
    }
  }, [browserNotificationEnabled, browserNotificationPermission, savedBuildMonitorAlerts]);

  useEffect(() => {
    if (!ownerSavedBuildKey) return;
    let cancelled = false;
    const syncVersion = ++savedBuildServerAlertSyncVersionRef.current;
    let syncRunning = false;
    const syncServerAlerts = async () => {
      if (cancelled || syncRunning) return;
      syncRunning = true;
      try {
        const ownerIds = ownerSavedBuildKey.split(",").filter(Boolean);
        const values = await Promise.all(ownerIds.map(async (id) => {
          const token = readSavedBuildOwnerToken(id);
          const owned = hasOwnerSessionResource("build", id);
          if (!token && !owned) return undefined;
          try {
            return await api<SavedBuildMonitorSubscriptionResponse>(`/api/builds/${encodeURIComponent(id)}/monitor`, { ...ownerRequestOptions("build", id, { ownerToken: token, owned }), retry: 1 });
          } catch {
            return undefined;
          }
        }));
        if (cancelled || savedBuildServerAlertSyncVersionRef.current !== syncVersion) return;
        const serverAlerts = values.flatMap((value) => value?.subscription.alerts ?? []);
        setSavedBuildMonitorAlerts((current) => {
          const next = mergeSavedBuildMonitorAlerts(current, serverAlerts);
          return JSON.stringify(next) === JSON.stringify(current) ? current : next;
        });
      } finally {
        syncRunning = false;
      }
    };
    void syncServerAlerts();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncServerAlerts();
    }, SAVED_BUILD_SERVER_ALERT_SYNC_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ownerSavedBuildContextKey]);

  useEffect(() => {
    let cancelled = false;
    let running = false;
    const syncWatchlistAlerts = async () => {
      if (cancelled || running) return;
      running = true;
      const syncVersion = ++watchlistAlertSyncVersionRef.current;
      try {
        const ownedLinks = readLocalSavedWatchlistLinks().filter((link) => Boolean(readSavedWatchlistOwnerToken(link.id)) || hasOwnerSessionResource("watchlist", link.id));
        const bundles = await Promise.all(ownedLinks.map(async (link) => {
          const token = readSavedWatchlistOwnerToken(link.id);
          const owned = hasOwnerSessionResource("watchlist", link.id);
          if (!token && !owned) return undefined;
          try {
            const value = await api<{ items: HomeAlertItem[]; unreadCount: number }>(`/api/watchlists/${encodeURIComponent(link.id)}/alerts`, { ...ownerRequestOptions("watchlist", link.id, { ownerToken: token, owned }), retry: 1 });
            return { watchlistId: link.id, ...(link.name ? { watchlistName: link.name } : {}), items: value.items, unreadCount: value.unreadCount } satisfies WatchlistAlertBundle;
          } catch {
            return undefined;
          }
        }));
        if (cancelled || watchlistAlertSyncVersionRef.current !== syncVersion) return;
        setWatchlistAlertBundles(bundles.filter((bundle): bundle is WatchlistAlertBundle => bundle !== undefined));
      } finally {
        running = false;
      }
    };
    void syncWatchlistAlerts();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncWatchlistAlerts();
    }, SAVED_BUILD_SERVER_ALERT_SYNC_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [view]);

  useEffect(() => {
    const currentSnapshot: BuildInputSnapshot = { build, recommendationPreferences };
    const previousSnapshot = previousInputSnapshotRef.current;
    previousInputSnapshotRef.current = currentSnapshot;
    if (!previousSnapshot) return;
    if (skipNextHistoryRef.current) {
      skipNextHistoryRef.current = false;
      return;
    }
    const previousFingerprint = buildCompatibilityInputFingerprint(previousSnapshot.build, previousSnapshot.recommendationPreferences);
    if (previousFingerprint === currentInputFingerprint) return;
    historySequenceRef.current += 1;
    const entry: BuildHistoryEntry = {
      id: `${Date.now()}-${historySequenceRef.current}`,
      label: buildInputChangeLabel(previousSnapshot, currentSnapshot),
      snapshot: previousSnapshot,
      changedAt: new Date().toISOString()
    };
    setChangeHistory((current) => appendBuildHistoryEntry(current, entry, currentSnapshot));
  }, [build, recommendationPreferences, currentInputFingerprint]);

  function rememberParts(nextParts: Part[]) {
    if (nextParts.length === 0) return;
    setParts((current) => mergeCatalogRecords(current, nextParts));
  }

  function rememberAccessories(nextItems: AccessoryItem[]) {
    if (nextItems.length === 0) return;
    setAccessoryItems((current) => mergeCatalogRecords(current, nextItems));
  }

  function rememberSavedBuildId(id: string) {
    if (!id.trim()) return;
    writeSavedBuildIds([id, ...readSavedBuildIds()]);
  }

  async function loadSavedBuildsForBrowser() {
    const ids = readSavedBuildIds();
    if (ids.length === 0) return { items: [] as SavedBuild[] };
    const payload = await api<{ items: SavedBuild[] }>(`/api/builds?ids=${encodeURIComponent(ids.join(","))}`);
    return payload;
  }

  async function refreshSavedBuildsForBrowser(): Promise<boolean> {
    const requestVersion = ++savedBuildsRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const payload = await loadSavedBuildsForBrowser();
    if (savedBuildsRequestRef.current !== requestVersion || routeRequestSequenceRef.current !== routeRequestSequence) return false;
    writeSavedBuildIds(payload.items.map((item) => item.id));
    setSavedBuilds(payload.items);
    return true;
  }

  function invalidateSavedBuildReads() {
    savedBuildsRequestRef.current += 1;
  }

  function abortSelectionHydration() {
    selectionHydrationAbortControllerRef.current?.abort();
    buildHydrationAbortControllerRef.current?.abort();
  }

  // 서버 응답이 진실 원본인 부품 갱신 — 갱신 시각이 같거나 오래돼 보여도 가격을 덮어쓴다.
  function rememberPartsAuthoritative(nextParts: Part[]) {
    if (nextParts.length === 0) return;
    setParts((current) => {
      const byId = new Map(current.map((part) => [part.id, part]));
      for (const part of nextParts) byId.set(part.id, part);
      return [...byId.values()];
    });
  }

  async function rememberBuildSelection(nextBuild: BuildSelection, signal?: AbortSignal, options: { refreshKnown?: boolean } = {}) {
    await hydrateBuildSelection(nextBuild, partMap, accessoryMap, api, options.refreshKnown ? rememberPartsAuthoritative : rememberParts, rememberAccessories, signal, options);
  }

  // 호환 확인 결과의 가격(서버 최신가)을 편집 화면 부품에도 반영한다 — 견적 완성 후
  // 결과와 편집 화면의 부품 가격(특히 자주 바뀌는 GPU)이 서로 달라 보이지 않게 한다.
  useEffect(() => {
    const snapshot = checkedPartPriceSnapshotFromUnknown(result?.partPriceSnapshot);
    if (!snapshot || snapshot.length === 0) return;
    setParts((current) => {
      const prices = new Map(snapshot.map((entry) => [entry.partId, entry.priceWon]));
      const changed = current.some((part) => prices.has(part.id) && prices.get(part.id) !== part.priceWon);
      return changed ? applyCheckedPartPriceSnapshot(current, snapshot) : current;
    });
  }, [result?.partPriceSnapshot]);

  useEffect(() => { writeActiveSampleContext(activeSample); }, [activeSample]);
  useEffect(() => {
    if (!activeSample || samplePayload) return;
    let cancelled = false;
    void loadSampleBuilds().then((payload) => {
      if (cancelled) return;
      setSamplePayload(payload);
      rememberPartsAuthoritative(payload.parts);
    }).catch(() => undefined);
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSample, samplePayload]);

  // 견본견적을 견적에 담는다 — 마법사 완료와 결과 화면의 등급 바꾸기가 함께 쓴다.
  async function applySampleBuild(context: ActiveSampleContext, options: { navigateToEditor?: boolean } = {}) {
    let payload: SampleBuildsPayload;
    try {
      payload = await loadSampleBuilds({ force: options.navigateToEditor === true });
    } catch (error: unknown) {
      setToast(error instanceof Error ? error.message : "추천 견적을 불러오지 못했어요.");
      return;
    }
    const resolved = payload.samples.find((sample) => sample.id === context.sampleId);
    if (!resolved) {
      setToast("추천 견적을 찾지 못했어요.");
      return;
    }
    checkRequestSequenceRef.current += 1;
    generatorRequestRef.current += 1;
    rememberPartsAuthoritative(payload.parts);
    setSamplePayload(payload);
    setAppliedGeneratorDraft(null);
    setBuild(resolved.selection);
    setResult(null);
    setCheckedInputFingerprint(null);
    setCheckError(null);
    setBuildChangeResultComparison(null);
    setCurrentBuildOrigin(null);
    setActiveSample(context);
    // 견본견적에는 별도 예산 입력이 없다 — 고른 등급의 견적 금액을 예산으로 둬 결과 화면이 "예산 초과"를 잘못 말하지 않게 한다.
    if (resolved.totalPriceWon > 0) setRecommendationPreferences((current) => ({ ...current, profile: context.usecase === "office" ? "office" : context.usecase === "gaming" ? "gaming" : current.profile, budgetWon: Math.ceil(resolved.totalPriceWon / 10_000) * 10_000 }));
    if (resolved.unresolved.length > 0) setToast(`일부 부품(${resolved.unresolved.join(", ")})을 지금 판매 목록에서 찾지 못했어요. 비슷한 부품으로 골라 주세요.`);
    if (options.navigateToEditor) navigate("/build", "editor");
  }

  function finishOnboardingWithSample(finish: OnboardingSampleFinish) {
    void applySampleBuild({ sampleId: finish.sampleId, preferX3d: finish.preferX3d, usecase: finish.usecase }, { navigateToEditor: true });
  }

  function openBuildChangePreview(title: string, summary: string, nextBuild: BuildSelection, extraParts: Part[] = [], candidateEvidence?: CandidateApplicationEvidence) {
    const knownParts = new Map([...parts, ...extraParts].map((part) => [part.id, part]));
    const diff = buildTransferDiffFor(
      build,
      recommendationPreferences,
      nextBuild,
      recommendationPreferences,
      {
        partName: (partId) => knownParts.get(partId)?.name,
        accessoryName: (accessoryId) => accessoryMap.get(accessoryId)?.name
      }
    );
    if (diff.rows.length === 0) {
      setToast("적용할 변경 사항이 없습니다.");
      return;
    }
    const candidateReview = candidateApplicationReviewFor(candidateEvidence);
    setPendingBuildChange({
      title,
      summary,
      nextBuild,
      rows: diff.rows,
      beforePrice: buildPriceSnapshotFor(build, partMap, accessoryMap, extraParts),
      afterPrice: buildPriceSnapshotFor(nextBuild, partMap, accessoryMap, extraParts),
      budgetWon: recommendationPreferences.budgetWon,
      ...(result ? { beforeResult: result } : {}),
      ...(candidateReview ? { candidateReview } : {})
    });
  }

  async function confirmBuildChange() {
    const pending = pendingBuildChange;
    if (!pending || checking) return;
    const routeRequestSequence = routeRequestSequenceRef.current;
    setPendingBuildChange(null);
    await rememberBuildSelection(pending.nextBuild);
    if (routeRequestSequenceRef.current !== routeRequestSequence) return;
    const checked = await checkBuild(pending.nextBuild);
    if (!checked) return;
    setToast(`${pending.title} 적용 후 호환 결과를 새로 확인했어요.`);
    if (checked && pending.beforeResult) {
      setBuildChangeResultComparison({ title: pending.title, summary: pending.summary, rows: pending.rows, beforeResult: pending.beforeResult, afterResult: checked });
    }
  }

  useEffect(() => {
    if (view !== "result" || !result) return;
    void import("./BuildChangeDecisionDialog").catch(() => undefined);
  }, [result, view]);

  useEffect(() => {
    const requestVersion = ++buildChangeDialogRequestRef.current;
    if (!pendingBuildChange) {
      setBuildChangeDialogComponent(null);
      return;
    }
    let cancelled = false;
    setBuildChangeDialogComponent(null);
    void import("./BuildChangeDecisionDialog")
      .then((module) => {
        if (!cancelled && buildChangeDialogRequestRef.current === requestVersion) {
          setBuildChangeDialogComponent(() => module.BuildChangeDecisionDialog);
        }
      })
      .catch(() => {
        if (!cancelled && buildChangeDialogRequestRef.current === requestVersion) setBuildChangeDialogComponent(null);
      });
    return () => { cancelled = true; };
  }, [pendingBuildChange]);

  useEffect(() => {
    let cancelled = false;
    setBootstrapLoading(true);
    const requestedResource = bootstrapRetryRequest.resource;
    setBootstrapIssues((current) => requestedResource ? current.filter((issue) => issue.resource !== requestedResource) : []);
    const loadResource = async <T,>(resource: BootstrapResource, label: string, request: Promise<T>, onSuccess: (value: T) => void) => {
      const requestVersion = resource === "parts"
        ? ++partsRequestRef.current
        : resource === "meta"
          ? ++metaRefreshRequestRef.current
          : ++savedBuildsRequestRef.current;
      const requestIsCurrent = () => resource === "parts"
        ? partsRequestRef.current === requestVersion
        : resource === "meta"
          ? metaRefreshRequestRef.current === requestVersion
          : savedBuildsRequestRef.current === requestVersion;
      try {
        const value = await request;
        if (!cancelled && requestIsCurrent()) {
          onSuccess(value);
          setBootstrapIssues((current) => current.filter((issue) => issue.resource !== resource));
        }
      } catch (error: unknown) {
        if (!cancelled && requestIsCurrent()) {
          const message = error instanceof Error ? error.message : "알 수 없는 오류";
          setBootstrapIssues((current) => [...current.filter((issue) => issue.resource !== resource), { resource, label, message }]);
        }
      }
    };
    const tasks: Array<Promise<void>> = [];
    if (!requestedResource || requestedResource === "parts") {
      tasks.push(loadResource("parts", "부품 목록", api<{ items: Part[] }>("/api/parts?limit=100"), (payload) => rememberParts(payload.items)));
    }
    if (!requestedResource || requestedResource === "meta") {
      tasks.push(loadResource("meta", "견적 기준", api<ServiceMeta>("/api/meta"), setMeta));
    }
    if (!requestedResource || requestedResource === "savedBuilds") {
      tasks.push(loadResource("savedBuilds", "저장 견적", loadSavedBuildsForBrowser(), (payload) => {
        writeSavedBuildIds(payload.items.map((item) => item.id));
        setSavedBuilds(payload.items);
      }));
    }
    void Promise.all(tasks).finally(() => {
      if (!cancelled) setBootstrapLoading(false);
    });
    return () => { cancelled = true; };
  }, [bootstrapRetryRequest]);

  useEffect(() => {
    const routeSequence = routeRequestSequenceRef.current;
    if (view !== "history" || routeSequence === 0 || historySavedBuildRefreshRouteSequenceRef.current === routeSequence) return;
    historySavedBuildRefreshRouteSequenceRef.current = routeSequence;
    void refreshSavedBuildsForBrowser().catch(() => {
      // Keep the last visible history if the service is temporarily unavailable.
    });
  }, [locationKey, view]);

  useEffect(() => {
    const hydrationController = new AbortController();
    buildHydrationAbortControllerRef.current = hydrationController;
    let disposed = false;
    void rememberBuildSelection(build, hydrationController.signal).catch(() => {
      // Draft hydration is best effort; route-owned cancellation must not surface
      // as an editor error.
    }).finally(() => {
      if (!disposed) setBuildHydratedFor(build);
    });
    return () => {
      disposed = true;
      hydrationController.abort();
      if (buildHydrationAbortControllerRef.current === hydrationController) buildHydrationAbortControllerRef.current = null;
    };
  }, [build]);

  useEffect(() => {
    const onPopState = () => {
      const nextView = currentView();
      const nextLocationKey = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const nextIsSharedBuildRoute = /^\/share\/[^/]+/.test(window.location.pathname);
      abortSelectionHydration();
      routeRequestSequenceRef.current += 1;
      checkRequestSequenceRef.current += 1;
      catalogRefreshRequestRef.current += 1;
      generatorRequestRef.current += 1;
      saveBuildRequestRef.current += 1;
      savedBuildMutationRequestRef.current += 1;
      metadataMutationRequestRef.current += 1;
      setChecking(false);
      setRefreshingPartId(null);
      setCatalogRefreshProgress(null);
      setSaving(false);
      setSaveDialogOpen(false);
      setSaveBuildTarget(null);
      resetRouteTransientState();
      setRevokingShare(false);
      setRecordingCheckId(null);
      setMetadataSaving(false);
      setMetadataEditTarget(null);
      openingSavedBuildRequestRef.current += 1;
      openingSavedBuildIdRef.current = null;
      setOpeningSavedBuildId(null);
      setGenerating(false);
      setView(nextView);
      setLocationKey(nextLocationKey);
      setPendingResultFindingRuleId(resultFindingRuleIntentForLocation(nextView, window.location.search));
      setShareLoading(nextIsSharedBuildRoute);
      setShareLoadError(null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (draftOverwriteBlocked) return;
    try {
      safeLocalStorage.setItem(BUILD_DRAFT_STORAGE_KEY, JSON.stringify(build));
    } catch {
      // Draft persistence is best effort; a blocked or full storage bucket must not stop the editor.
    }
  }, [build, draftOverwriteBlocked]);

  useEffect(() => {
    safeLocalStorage.setItem("pc-supporter-recommendation-preferences", JSON.stringify(recommendationPreferences));
  }, [recommendationPreferences]);

  useEffect(() => {
    try {
      if (result) safeSessionStorage.setItem("pc-supporter-last-compatibility-result", JSON.stringify(result));
      else safeSessionStorage.removeItem("pc-supporter-last-compatibility-result");
      if (result && checkedInputFingerprint) safeSessionStorage.setItem("pc-supporter-last-compatibility-input", checkedInputFingerprint);
      else safeSessionStorage.removeItem("pc-supporter-last-compatibility-input");
    } catch {
      // A full session storage bucket must not prevent the editor from working.
    }
  }, [result, checkedInputFingerprint]);

  useEffect(() => {
    try {
      if (changeHistory.length > 0) safeSessionStorage.setItem("pc-supporter-build-history", JSON.stringify(changeHistory));
      else safeSessionStorage.removeItem("pc-supporter-build-history");
    } catch {
      // A full session storage bucket must not prevent the editor from working.
    }
  }, [changeHistory]);

  useEffect(() => {
    const match = window.location.pathname.match(/^\/share\/([^/]+)/);
    if (!match) {
      setShareLoading(false);
      setShareLoadError(null);
      if (!window.location.pathname.startsWith("/result")) {
        setShareId(null);
        setShareExpiresAt(null);
        setShareOwnerToken(null);
      }
      return;
    }
    const sharePath = `/share/${match[1]}`;
    let cancelled = false;
    const isActive = () => !cancelled && window.location.pathname === sharePath;
    setShareLoading(true);
    setShareLoadError(null);
    setShareOwnerToken(null);
    void api<SavedBuild>(`/api/builds/${encodeURIComponent(match[1])}`)
      .then(async (saved) => {
        if (!isActive()) return;
        const nextPreferences = saved.recommendationPreferences ?? recommendationPreferences;
        setShareId(match[1]);
        setShareExpiresAt(saved.expiresAt ?? null);
        setShareOwnerToken(readSavedBuildOwnerToken(saved.id) ?? null);
        rememberSavedBuildId(saved.id);
        setSavedBuilds((current) => [saved, ...current.filter((item) => item.id !== saved.id)].slice(0, 20));
        setBuild(saved.selection);
        setRecommendationPreferences(nextPreferences);
        await rememberBuildSelection(saved.selection);
        if (!isActive()) return;
        const checked = await api<CompatibilityResult>("/api/compatibility/check", {
          method: "POST",
          body: JSON.stringify({ ...saved.selection, recommendationPreferences: nextPreferences }),
          retry: 2,
          retryOnRateLimit: true
        });
        if (!isActive()) return;
        setResult(checked);
        setSavedCheckHistory(saved.checkHistory ?? (saved.checkSnapshot ? [saved.checkSnapshot] : null));
        setCheckedInputFingerprint(buildCompatibilityInputFingerprint(saved.selection, nextPreferences));
        setCheckError(null);
        setShareLoadError(null);
        setView("result");
      })
      .catch((error: unknown) => {
        if (!isActive()) return;
        const message = error instanceof Error ? error.message : "공유 견적을 불러오지 못했습니다.";
        setShareLoadError(message);
        setCheckError(message);
        setToast(message);
      })
      .finally(() => { if (isActive()) setShareLoading(false); });
    return () => { cancelled = true; };
  }, [locationKey, shareLoadRetryNonce]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function requestBrowserNotifications() {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    if (!("Notification" in window)) {
      if (!isCurrent()) return;
      setBrowserNotificationPermission("unsupported");
      setToast("이 브라우저는 데스크톱 알림을 지원하지 않습니다.");
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      if (!isCurrent()) return;
      const normalized = browserNotificationPermissionFromUnknown(permission);
      setBrowserNotificationPermission(normalized);
      if (normalized === "granted") {
        setBrowserNotificationEnabled(true);
        setToast("브라우저 데스크톱 알림을 허용했습니다. 새 저장 견적 위험을 알려드립니다.");
      } else if (normalized === "denied") {
        setBrowserNotificationEnabled(false);
        setToast("브라우저 알림 권한이 거부됐어요. 브라우저 설정에서 바꿀 수 있습니다.");
      } else {
        setToast("브라우저 알림 권한을 완료하지 못했습니다.");
      }
    } catch {
      if (isCurrent()) setToast("브라우저 알림 권한을 요청하지 못했습니다.");
    }
  }

  function navigate(path: string, nextView: View, options: { preservePendingCheck?: boolean; preserveCatalogRefresh?: boolean; resultFindingRuleId?: string | null } = {}) {
    abortSelectionHydration();
    routeRequestSequenceRef.current += 1;
    if (!options.preservePendingCheck) {
      checkRequestSequenceRef.current += 1;
      setChecking(false);
    }
    if (!options.preserveCatalogRefresh) {
      catalogRefreshRequestRef.current += 1;
      setRefreshingPartId(null);
      setCatalogRefreshProgress(null);
    }
    saveBuildRequestRef.current += 1;
    savedBuildMutationRequestRef.current += 1;
    metadataMutationRequestRef.current += 1;
    setSaving(false);
    setSaveDialogOpen(false);
    setSaveBuildTarget(null);
    resetRouteTransientState();
    setRevokingShare(false);
    setRecordingCheckId(null);
    setMetadataSaving(false);
    setMetadataEditTarget(null);
    openingSavedBuildRequestRef.current += 1;
    openingSavedBuildIdRef.current = null;
    setOpeningSavedBuildId(null);
    if (nextView !== "generator") {
      generatorRequestRef.current += 1;
      setGenerating(false);
    }
    if (nextView === "home" || nextView === "start" || nextView === "generator") setCurrentBuildOrigin(null);
    window.history.pushState({}, "", path);
    const pendingFindingRuleId = options.resultFindingRuleId === undefined
      ? resultFindingRuleIntentForLocation(nextView, window.location.search)
      : options.resultFindingRuleId;
    const shareRoute = /^\/share\/[^/]+/.test(window.location.pathname);
    const routeSequence = routeRequestSequenceRef.current;
    withViewTransition(() => {
      // A back/forward or newer navigation may land before this deferred update runs.
      if (routeRequestSequenceRef.current !== routeSequence) return;
      setPendingResultFindingRuleId(pendingFindingRuleId);
      setShareLoading(shareRoute);
      setShareLoadError(null);
      setView(nextView);
      setLocationKey(path);
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }

  // 홈 여정 카드/결과 다음 단계의 CTA를 실제 라우트 이동으로 연결한다.
  function handleJourneyAction(action: JourneyActionKind) {
    switch (action) {
      case "start":
        navigate("/start", "start");
        break;
      case "resume":
      case "save":
        navigate("/build", "editor");
        break;
      case "history":
        navigate("/history", "history");
        break;
      case "watchlist":
        navigate("/watchlist", "pricewatchlist");
        break;
      case "result":
        navigate("/result", "result");
        break;
      case "result-trend":
        navigate("/result", "result");
        window.setTimeout(() => document.getElementById("build-price-trend")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
        break;
    }
  }

  function openGenerator(priority?: RecommendationPriority) {
    generatorRequestRef.current += 1;
    setGenerating(false);
    setGeneratorDraft(null);
    setGeneratorVariants([]);
    setGeneratorBudgetLadder([]);
    setGeneratorError(null);
    setGeneratorRequestId(null);
    setGeneratorDiagnostics([]);
    setGeneratorRecoveryOptions([]);
    navigate(`/recommend${priority ? `?priority=${encodeURIComponent(priority)}` : ""}`, "generator");
  }

  // 저장된 자동 구성 프리셋을 온보딩 마법사에 주입한다 — 요약 화면에서
  // 예산/성능 조건을 다시 고른 뒤 /recommend로 넘어가는 편집 경로다.
  function openGeneratorPresetInOnboarding(preset: SavedGeneratorPreset, step: "summary" | "games" | "performance" = "summary") {
    try {
      safeSessionStorage.setItem(ONBOARDING_STORAGE_KEY, onboardingStateToJson({ ...onboardingStateForGeneratorPreset(preset), step }));
    } catch {
      // Session storage may be blocked; the wizard then opens a fresh draft.
    }
    navigate("/start?preset=1", "start");
    setToast(`${preset.name} 프리셋을 견적 설정에 불러왔어요. 예산과 조건을 확인하고 필요하면 수정하세요.`);
  }

  function editCurrentGamingConditions() {
    const config = currentGeneratedDraft
      ? generatorPresetConfigForGeneratedDraft(currentGeneratedDraft)
      : generatorPresetConfigFromUnknown({
          ...recommendationPreferences, profile: "gaming", gamingMode: "target_fps",
          gamingTargetFps: recommendationPreferences.gamingTargetFps ?? 144,
          gamingResolution: recommendationPreferences.gamingResolution ?? "1440p",
          gamingRefreshRate: recommendationPreferences.gamingRefreshRate ?? 144,
          memoryCapacityGb: [16, 32, 64, 128].find((capacity) => capacity >= (result?.metrics?.totalMemoryGb ?? 16)) ?? 128,
          storageCapacityGb: 1000, budgetWon: recommendationPreferences.budgetWon ?? 2_000_000,
          includeGpu: Boolean(build.gpu), hddCount: 0, hddCapacityGb: 4000,
          listingPolicy: recommendationPreferences.listingPolicy ?? "retail_only"
        });
    if (!config) { setToast("현재 게임 조건을 불러오지 못했어요. 견적 설정에서 다시 선택해 주세요."); return; }
    const timestamp = new Date().toISOString();
    openGeneratorPresetInOnboarding({ ...config, id: "current-gaming-target", name: "현재 게임 조건", createdAt: timestamp, updatedAt: timestamp }, config.gamingGameIds?.length ? "performance" : "games");
  }

  function resetRouteTransientState() {
    scenarioRequestSequenceRef.current += 1;
    setToast(null);
    setPicker(null);
    setBuildImportPreview(null);
    setPendingBuildChange(null);
    setScenarioPreview(null);
    setUpgradeBundleScenarioPreview(null);
    setCandidateScenarioComparison(null);
  }

  function openPurchaseListItem(row: PurchaseListRow) {
    const sourceId = row.sourceId?.trim();
    if (!sourceId || !row.sourceKind) {
      setToast("이 구매 항목의 카탈로그 상세를 찾을 수 없습니다.");
      return;
    }
    if (row.sourceKind === "part") {
      const category = PART_CATEGORIES.includes(row.sourceCategory as PartCategory) ? row.sourceCategory as PartCategory : undefined;
      if (!category) {
        setToast("핵심 부품 분류를 확인할 수 없어 카탈로그 상세를 열지 못했습니다.");
        return;
      }
      navigate(`/catalog?category=${encodeURIComponent(category)}&partId=${encodeURIComponent(sourceId)}`, "catalog");
      return;
    }
    navigate(`/accessories?itemId=${encodeURIComponent(sourceId)}`, "accessories");
  }

  function rememberBudgetLadderShare(entry: BudgetLadderLocalShareEntry) {
    setBudgetLadderShares((current) => budgetLadderLocalShareRemember(current, entry));
  }

  function forgetBudgetLadderShare(id: string) {
    setBudgetLadderShares((current) => budgetLadderLocalShareRemove(current, id));
  }

  function rememberAlternativeComparisonShare(entry: AlternativeComparisonLocalShareEntry) {
    setAlternativeComparisonShares((current) => alternativeComparisonLocalShareRemember(current, entry));
  }

  function forgetAlternativeComparisonShare(id: string) {
    setAlternativeComparisonShares((current) => alternativeComparisonLocalShareRemove(current, id));
  }

  function rememberSavedBuildVersionShare(entry: SavedBuildVersionLocalShareEntry) {
    setSavedBuildVersionShares((current) => savedBuildVersionLocalShareRemember(current, entry));
  }

  function forgetSavedBuildVersionShare(id: string) {
    setSavedBuildVersionShares((current) => savedBuildVersionLocalShareRemove(current, id));
  }

  async function copyAlternativeComparisonShare(entry: AlternativeComparisonLocalShareEntry) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
      await navigator.clipboard.writeText(entry.url);
      if (!isCurrent()) return;
      setToast("부품 비교 공유 링크를 복사했어요.");
    } catch {
      if (isCurrent()) setToast(`부품 비교 공유 링크: ${entry.url}`);
    }
  }

  async function copyBudgetLadderShare(entry: BudgetLadderLocalShareEntry) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
      await navigator.clipboard.writeText(entry.url);
      if (!isCurrent()) return;
      setToast("예산 비교 공유 링크를 복사했습니다.");
    } catch {
      if (isCurrent()) setToast(`예산 비교 공유 링크: ${entry.url}`);
    }
  }

  async function copySavedBuildVersionShare(entry: SavedBuildVersionLocalShareEntry) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
      await navigator.clipboard.writeText(entry.url);
      if (!isCurrent()) return;
      setToast("견적 버전 비교 공유 링크를 복사했습니다.");
    } catch {
      if (isCurrent()) setToast(`견적 버전 비교 공유 링크: ${entry.url}`);
    }
  }

  function importSavedWatchlist(saved: SavedCatalogWatchlist) {
    try {
      const current = catalogWatchlistFromJson(safeLocalStorage.getItem(CATALOG_WATCHLIST_STORAGE_KEY));
      safeLocalStorage.setItem(CATALOG_WATCHLIST_STORAGE_KEY, catalogWatchlistToJson(mergeCatalogWatchEntries(current, saved.entries)));
      safeLocalStorage.setItem(CATALOG_WATCH_THRESHOLD_STORAGE_KEY, String(saved.nearLowThresholdPercent));
      setToast(`${saved.entries.length}개 저장 관심 가격 항목을 내 목록에 병합했습니다.`);
      navigate("/admin", "admin");
    } catch {
      setToast("저장된 관심 가격 목록을 내 브라우저에 반영하지 못했습니다.");
    }
  }

  async function checkBuild(nextBuild = build, nextPreferences = recommendationPreferences, options: { catalogRefreshRequest?: number } = {}) {
    if (options.catalogRefreshRequest === undefined) {
      catalogRefreshRequestRef.current += 1;
      setRefreshingPartId(null);
      setCatalogRefreshProgress(null);
    } else if (catalogRefreshRequestRef.current !== options.catalogRefreshRequest) {
      return undefined;
    }
    const requestSequence = ++checkRequestSequenceRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    scenarioRequestSequenceRef.current += 1;
    setScenarioPreview(null);
    setCandidateScenarioComparison(null);
    setBuildChangeResultComparison(null);
    setChecking(true);
    setCheckError(null);
    setCatalogRefreshReport(null);
    selectionHydrationAbortControllerRef.current?.abort();
    const hydrationController = new AbortController();
    selectionHydrationAbortControllerRef.current = hydrationController;
    try {
      await rememberBuildSelection(nextBuild, hydrationController.signal);
      if (checkRequestSequenceRef.current !== requestSequence || routeRequestSequenceRef.current !== routeRequestSequence) return;
      trackUsageEvent("check_request", { source: "editor" });
      const checked = await api<CompatibilityResult>("/api/compatibility/check", {
        method: "POST",
        body: JSON.stringify({ ...nextBuild, recommendationPreferences: nextPreferences }),
        retry: 2,
        retryOnRateLimit: true,
        signal: hydrationController.signal
      });
      if (checkRequestSequenceRef.current !== requestSequence || routeRequestSequenceRef.current !== routeRequestSequence) return;
      setBuild(nextBuild);
      setResult(checked);
      setSavedCheckHistory(null);
      setCheckedInputFingerprint(buildCompatibilityInputFingerprint(nextBuild, nextPreferences));
      setCheckError(null);
      setChecking(false);
      trackUsageEvent("check_success", { source: "editor" });
      const upgradeEntry = new URLSearchParams(window.location.search).get("entry") === "upgrade";
      navigate(upgradeEntry ? "/result?entry=upgrade" : "/result", "result", { preservePendingCheck: true, preserveCatalogRefresh: options.catalogRefreshRequest !== undefined });
      return checked;
    } catch (error: unknown) {
      if (checkRequestSequenceRef.current !== requestSequence || routeRequestSequenceRef.current !== routeRequestSequence) return;
      trackUsageEvent("check_fail", { source: "editor", status: error instanceof ApiError ? error.status : 0 });
      const message = error instanceof Error ? error.message : "검사에 실패했습니다.";
      setCheckError(message);
      setToast(message);
      return undefined;
    } finally {
      if (selectionHydrationAbortControllerRef.current === hydrationController) selectionHydrationAbortControllerRef.current = null;
      if (checkRequestSequenceRef.current === requestSequence && routeRequestSequenceRef.current === routeRequestSequence) setChecking(false);
    }
  }

  async function refreshCatalogTarget(target: RefreshTarget) {
    if (target.kind === "part") {
      const previousPart = partMap.get(target.id);
      const payload = await api<PartRefreshResponse>(`/api/parts/${encodeURIComponent(target.id)}/refresh`, { method: "POST", retry: 0 });
      rememberParts([payload.part]);
      const reportItem: CatalogRefreshReportItem = { target, name: payload.part.name, changedFields: payload.changedFields, ...(payload.valueDiffs && payload.valueDiffs.length > 0 ? { valueDiffs: payload.valueDiffs } : {}), refreshedAt: payload.refreshedAt, previousDataQuality: payload.previousDataQuality, nextDataQuality: payload.part.dataQuality, previousMissingCount: payload.previousMissingFields.length, nextMissingCount: payload.part.missingFields.length, previousPriceWon: previousPart?.priceWon, nextPriceWon: payload.part.priceWon };
      return { name: payload.part.name, changedFields: payload.changedFields, reportItem };
    }
    const previousAccessory = accessoryMap.get(target.id);
    const payload = await api<AccessoryRefreshResponse>(`/api/accessories/${encodeURIComponent(target.id)}/refresh`, { method: "POST", retry: 0 });
    rememberAccessories([payload.item]);
    const reportItem: CatalogRefreshReportItem = { target, name: payload.item.name, changedFields: payload.changedFields, ...(payload.valueDiffs && payload.valueDiffs.length > 0 ? { valueDiffs: payload.valueDiffs } : {}), refreshedAt: payload.refreshedAt, previousDataQuality: payload.previousDataQuality, nextDataQuality: payload.item.dataQuality, previousMissingCount: payload.previousMissingFields.length, nextMissingCount: payload.item.missingFields.length, previousPriceWon: previousAccessory?.priceWon, nextPriceWon: payload.item.priceWon };
    return { name: payload.item.name, changedFields: payload.changedFields, reportItem };
  }

  function catalogRefreshTargetName(target: RefreshTarget) {
    const item = target.kind === "part" ? partMap.get(target.id) : accessoryMap.get(target.id);
    return item?.name ?? (target.kind === "part" ? "핵심 부품" : "주변 부품");
  }

  async function refreshCatalogItem(target: RefreshTarget) {
    if (refreshingPartId) return;
    const refreshRequest = ++catalogRefreshRequestRef.current;
    const isCurrent = () => catalogRefreshRequestRef.current === refreshRequest;
    setRefreshingPartId(target.id);
    setCatalogRefreshProgress({ requestedCount: 1, completedCount: 0, successCount: 0, failureCount: 0, currentName: catalogRefreshTargetName(target) });
    const inputFingerprint = buildCompatibilityInputFingerprint(build, recommendationPreferences);
    try {
      const refreshed = await refreshCatalogTarget(target);
      if (!isCurrent()) return;
      const report: CatalogRefreshReport = { inputFingerprint, status: "success", requestedCount: 1, successCount: 1, failureCount: 0, items: [refreshed.reportItem], failures: [], completedAt: new Date().toISOString() };
      setCheckedInputFingerprint(null);
      void refreshMeta();
      const changedSummary = refreshed.changedFields.length > 0 ? `${refreshed.changedFields.length}개 영역 갱신` : "변경된 영역 없음";
      setCatalogRefreshProgress(null);
      const checked = await checkBuild(build, recommendationPreferences, { catalogRefreshRequest: refreshRequest });
      if (!isCurrent()) return;
      if (checked) setToast(`${refreshed.name} 정보 확인 완료 / ${changedSummary} / 현재 구성의 호환 결과를 다시 확인했습니다.`);
      setCatalogRefreshReport(report);
    } catch (error: unknown) {
      if (!isCurrent()) return;
      const message = error instanceof Error ? error.message : "부품 상세 정보를 다시 확인하지 못했습니다.";
      setCatalogRefreshReport({ inputFingerprint, status: "failed", requestedCount: 1, successCount: 0, failureCount: 1, items: [], failures: [{ target, message }], completedAt: new Date().toISOString() });
      setToast(message);
    } finally {
      if (isCurrent()) setRefreshingPartId(null);
    }
  }

  async function refreshAllCatalogItems(targets: RefreshTarget[]) {
    if (refreshingPartId) return;
    const refreshRequest = ++catalogRefreshRequestRef.current;
    const isCurrent = () => catalogRefreshRequestRef.current === refreshRequest;
    const uniqueTargets = uniqueRefreshTargets(targets);
    if (uniqueTargets.length === 0) {
      setToast("재확인할 부품이 없습니다.");
      return;
    }
    const inputFingerprint = buildCompatibilityInputFingerprint(build, recommendationPreferences);
    let successCount = 0;
    let changedFieldCount = 0;
    const reportItems: CatalogRefreshReportItem[] = [];
    const failures: CatalogRefreshReportFailure[] = [];
    const progressFor = (completedCount: number, currentTarget?: RefreshTarget): CatalogRefreshProgress => ({
      requestedCount: uniqueTargets.length,
      completedCount,
      successCount,
      failureCount: failures.length,
      currentName: currentTarget ? catalogRefreshTargetName(currentTarget) : null
    });
    setCatalogRefreshProgress(progressFor(0, uniqueTargets[0]));
    try {
      for (let index = 0; index < uniqueTargets.length; index += 1) {
        if (!isCurrent()) return;
        const target = uniqueTargets[index];
        setRefreshingPartId(target.id);
        setCatalogRefreshProgress(progressFor(index, target));
        try {
          const refreshed = await refreshCatalogTarget(target);
          if (!isCurrent()) return;
          successCount += 1;
          changedFieldCount += refreshed.changedFields.length;
          reportItems.push(refreshed.reportItem);
        } catch (error: unknown) {
          failures.push({ target, message: error instanceof Error ? error.message : "정보 불러오기 실패" });
        }
        setCatalogRefreshProgress(progressFor(index + 1, uniqueTargets[index + 1]));
      }
      if (!isCurrent()) return;
      setRefreshingPartId(null);
      setCatalogRefreshProgress(null);
      if (successCount === 0) {
        setCatalogRefreshReport({ inputFingerprint, status: "failed", requestedCount: uniqueTargets.length, successCount: 0, failureCount: failures.length, items: [], failures, completedAt: new Date().toISOString() });
        setToast(failures[0]?.message ?? "주변 부품 정보를 다시 확인하지 못했습니다.");
        return;
      }
      setCheckedInputFingerprint(null);
      void refreshMeta();
      const failureSummary = failures.length > 0 ? ` / 실패 ${failures.length}개` : "";
      const checked = await checkBuild(build, recommendationPreferences, { catalogRefreshRequest: refreshRequest });
      if (!isCurrent()) return;
      if (checked) setToast(`${successCount}개 부품 정보 확인 완료 / ${changedFieldCount}개 영역 갱신${failureSummary} / 현재 구성의 호환 결과를 다시 확인했습니다.`);
      setCatalogRefreshReport({ inputFingerprint, status: failures.length > 0 ? "partial" : "success", requestedCount: uniqueTargets.length, successCount, failureCount: failures.length, items: reportItems, failures, completedAt: new Date().toISOString() });
    } finally {
      if (isCurrent()) {
        setRefreshingPartId(null);
        setCatalogRefreshProgress(null);
      }
    }
  }

  async function copyPurchaseList(checkedIds?: ReadonlySet<string>, rowsOverride?: PurchaseListRow[], itemStates?: ReadonlyArray<PurchaseListItemStatus>) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    const rows = rowsOverride ?? purchaseListRowsFor(build, partMap, accessoryMap);
    if (rows.length === 0) {
      setToast("복사할 구매 목록이 없습니다.");
      return;
    }
    try {
      await navigator.clipboard.writeText(purchaseListTextFor(rows, checkedIds, itemStates));
      if (!isCurrent()) return;
      setToast("구매 목록을 클립보드에 복사했습니다.");
    } catch {
      if (isCurrent()) setToast("구매 목록 복사에 실패했습니다. 브라우저 클립보드 권한을 확인해 주세요.");
    }
  }

  function downloadPurchaseList(checkedIds?: ReadonlySet<string>, rowsOverride?: PurchaseListRow[], itemStates?: ReadonlyArray<PurchaseListItemStatus>) {
    const rows = rowsOverride ?? purchaseListRowsFor(build, partMap, accessoryMap);
    if (rows.length === 0) {
      setToast("다운로드할 구매 목록이 없습니다.");
      return;
    }
    const blob = new Blob([purchaseListCsvFor(rows, checkedIds, itemStates)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-purchase-list-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("구매 목록 CSV를 저장했습니다.");
  }

  async function copyCompatibilityReport() {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    if (!result || resultIsStale) {
      setToast("현재 견적의 호환 결과를 먼저 불러와 주세요.");
      return;
    }
    try {
      await navigator.clipboard.writeText(compatibilityReportTextFor(result, build, partMap, accessoryMap, compatibilityReportViewStateForLocation(), savedCheckHistory?.at(-1)));
      if (!isCurrent()) return;
      setToast("견적 정보를 복사했어요.");
    } catch {
      if (isCurrent()) setToast("견적 정보를 복사하지 못했어요. 브라우저 클립보드 설정을 확인해 주세요.");
    }
  }

  function downloadCompatibilityReport() {
    if (!result || resultIsStale) {
      setToast("현재 견적의 호환 결과를 먼저 불러와 주세요.");
      return;
    }
    const blob = new Blob([compatibilityReportJsonFor(result, build, recommendationPreferences, partMap, compatibilityReportViewStateForLocation(), savedCheckHistory?.at(-1))], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-compatibility-report-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("견적 정보 JSON을 저장했어요.");
  }

  async function copyBuildChangeResultComparison() {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    if (!buildChangeResultComparison) return;
    try {
      await navigator.clipboard.writeText(buildChangeResultTextFor(buildChangeResultComparison));
      if (!isCurrent()) return;
      setToast("적용 후 검사 비교를 클립보드에 복사했습니다.");
    } catch {
      if (isCurrent()) setToast("적용 후 검사 비교 복사에 실패했습니다. 브라우저 클립보드 권한을 확인해 주세요.");
    }
  }

  function downloadBuildChangeResultComparison() {
    if (!buildChangeResultComparison) return;
    const blob = new Blob([JSON.stringify(buildChangeResultExportFor(buildChangeResultComparison), null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-build-change-result-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("적용 후 검사 비교 JSON을 저장했습니다.");
  }

  function saveBuildChangeResultAsDecisionNote() {
    if (!buildChangeResultComparison) return;
    const target = shareId && (shareOwnerToken || shareOwnerManaged)
      ? { build, preferences: recommendationPreferences, label: "적용 후 비교 새 버전", kind: "candidate" as const, parentBuildId: shareId }
      : undefined;
    setSaveBuildTarget(target ?? null);
    setSaveName(target?.label ?? "나의 PC 견적");
    setSaveDecisionNote(buildChangeResultDecisionNoteFor(buildChangeResultComparison));
    setSaveExpiryDays("never");
    setSaveDialogOpen(true);
  }

  async function copyResultLink() {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    if (!result || resultIsStale) {
      setToast("현재 견적의 호환 결과를 먼저 불러와 주세요.");
      return;
    }
    const viewState = compatibilityReportViewStateForLocation();
    const url = shareId
      ? savedBuildShareUrlFor(window.location.origin, shareId, viewState)
      : window.location.origin + viewState.path;
    try {
      await navigator.clipboard.writeText(url);
      if (!isCurrent()) return;
      trackUsageEvent("share_link", { kind: "result" });
      setToast("현재 결과 링크를 클립보드에 복사했습니다.");
    } catch {
      if (isCurrent()) setToast(`결과 링크를 복사하지 못했습니다. 주소를 직접 복사해 주세요: ${url}`);
    }
  }

  async function shareAlternativeComparison(candidates: AlternativeComparisonCandidate[], context: AlternativeComparisonShareContext = {}) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const shareKey = JSON.stringify({
      candidates: candidates.map((candidate) => ({ category: candidate.category, partId: candidate.partId, name: candidate.name })),
      context
    });
    if (alternativeComparisonShareInFlightRef.current.has(shareKey)) return undefined;
    alternativeComparisonShareInFlightRef.current.add(shareKey);
    try {
      const liveContext = result && !resultIsStale ? { catalogSnapshotAt: result.catalogSnapshotAt, engineVersion: result.engineVersion } : {};
      const saved = await api<AlternativeComparisonCreateResponse>("/api/comparisons", {
        method: "POST",
        ...ownerSessionCreateOptions(),
        body: JSON.stringify({
          name: "PC Supporter 비교",
          ...liveContext,
          ...context,
          candidates: alternativeComparisonShareCandidatesFor(candidates),
          expiresInDays: 30
        }),
        retry: 0
      });
      if (routeRequestSequenceRef.current !== routeRequestSequence) return undefined;
      const url = `${window.location.origin}/compare/${saved.id}`;
      try {
        await navigator.clipboard.writeText(url);
        if (routeRequestSequenceRef.current !== routeRequestSequence) return undefined;
        setToast("부품 비교 공유 링크를 클립보드에 복사했어요.");
      } catch {
        if (routeRequestSequenceRef.current !== routeRequestSequence) return undefined;
        setToast(`부품 비교 링크가 만들어졌어요: ${url}`);
      }
      const owned = saved.ownerManaged === true;
      if (owned) markOwnerSessionResource("comparison", saved.id);
      const share: AlternativeComparisonShareResult = { id: saved.id, url, ...(saved.ownerToken ? { ownerToken: saved.ownerToken } : {}), ...(owned ? { ownerManaged: true, owned: true } : {}), ...(saved.expiresAt ? { expiresAt: saved.expiresAt } : {}) };
      rememberAlternativeComparisonShare({
        id: saved.id,
        url,
        name: saved.name,
        createdAt: saved.createdAt,
        ...(saved.category ? { category: saved.category } : {}),
        ...(saved.currentPartName ? { currentPartName: saved.currentPartName } : {}),
        ...(saved.currentPartSummary ? { currentPartSummary: saved.currentPartSummary } : {}),
        ...(saved.currentPartPrice ? { currentPartPrice: saved.currentPartPrice } : {}),
        ...(saved.expiresAt ? { expiresAt: saved.expiresAt } : {}),
        ...(saved.ownerToken ? { ownerToken: saved.ownerToken } : {}),
        ...(owned ? { owned: true } : {})
      });
      if (saved.ownerToken && ownerSessionModeSupported()) void retryOwnerSessionMigration().catch(() => undefined);
      return share;
    } catch (error: unknown) {
      if (routeRequestSequenceRef.current === routeRequestSequence) setToast(error instanceof Error ? error.message : "부품 비교 공유 링크를 만들지 못했어요.");
      return undefined;
    } finally {
      alternativeComparisonShareInFlightRef.current.delete(shareKey);
    }
  }

  async function revokeAlternativeComparison(share: AlternativeComparisonShareResult) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    if (alternativeComparisonRevokeInFlightRef.current.get(share.id) === routeRequestSequence) return false;
    if (!window.confirm("이 부품 비교 공유 링크를 취소할까요? 이미 전달된 링크도 더 이상 열리지 않아요.")) return false;
    alternativeComparisonRevokeInFlightRef.current.set(share.id, routeRequestSequence);
    const requestContextVersion = localShareMutationContextRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence
      && alternativeComparisonRevokeInFlightRef.current.get(share.id) === routeRequestSequence
      && localShareMutationContextRef.current === requestContextVersion;
    try {
      await api(`/api/comparisons/${encodeURIComponent(share.id)}`, { method: "DELETE", ...ownerRequestOptions("comparison", share.id, share), retry: 0 });
      if (!isCurrent()) return false;
      removeOwnerSessionResource("comparison", share.id);
      forgetAlternativeComparisonShare(share.id);
      setToast("부품 비교 공유 링크를 취소했어요.");
      return true;
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "부품 비교 공유 링크를 취소하지 못했어요.");
      return false;
    } finally {
      if (alternativeComparisonRevokeInFlightRef.current.get(share.id) === routeRequestSequence) alternativeComparisonRevokeInFlightRef.current.delete(share.id);
    }
  }

  async function revokeSavedBuildVersionShare(entry: SavedBuildVersionLocalShareEntry) {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const requestContextVersion = localShareMutationContextRef.current;
    if (!ownerCredentialAvailable("version-comparison", entry.id, entry)) {
      setToast("이 브라우저에는 이 공유 링크를 취소할 권한이 없습니다.");
      return false;
    }
    if (savedBuildVersionRevokeInFlightRef.current.has(entry.id)) return false;
    savedBuildVersionRevokeInFlightRef.current.add(entry.id);
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence
      && localShareMutationContextRef.current === requestContextVersion
      && savedBuildVersionRevokeInFlightRef.current.has(entry.id);
    try {
      await api(`/api/version-comparisons/${encodeURIComponent(entry.id)}`, { method: "DELETE", ...ownerRequestOptions("version-comparison", entry.id, entry), retry: 0 });
      if (!isCurrent()) return false;
      removeOwnerSessionResource("version-comparison", entry.id);
      forgetSavedBuildVersionShare(entry.id);
      setToast("견적 버전 비교 공유 링크를 취소했습니다.");
      return true;
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "견적 버전 비교 공유 링크를 취소하지 못했습니다.");
      return false;
    } finally {
      savedBuildVersionRevokeInFlightRef.current.delete(entry.id);
    }
  }

  async function shareSavedBuildVersionComparison(before: SavedBuild, after: SavedBuild): Promise<void> {
    const routeRequestSequence = routeRequestSequenceRef.current;
    const ownerToken = readSavedBuildOwnerToken(after.id);
    const ownerManaged = hasOwnerSessionResource("build", after.id);
    if (!ownerToken && !ownerManaged) {
      setToast("이후 버전 견적의 소유 토큰이 이 브라우저에 없어 버전 비교를 공유할 수 없습니다.");
      return;
    }
    if (savedBuildVersionShareInFlightRef.current) return;
    savedBuildVersionShareInFlightRef.current = true;
    try {
      const saved = await api<SavedBuildVersionComparisonShareSnapshot & OwnerSessionCreateResponse>("/api/version-comparisons", {
        method: "POST",
        ...ownerRequestOptions("build", after.id, { ownerToken, owned: ownerManaged }),
        body: JSON.stringify({
          name: `${savedBuildVersionLabelFor(before)} / ${before.name} → ${savedBuildVersionLabelFor(after)} / ${after.name}`,
          beforeBuildId: before.id,
          afterBuildId: after.id,
          expiresInDays: 30
        }),
        retry: 0
      });
      if (routeRequestSequenceRef.current !== routeRequestSequence) return;
      const shareOwnerManaged = saved.ownerManaged === true;
      if (shareOwnerManaged) markOwnerSessionResource("version-comparison", saved.id);
      const url = `${window.location.origin}/version-comparison/${encodeURIComponent(saved.id)}`;
      let copied = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
      }
      if (routeRequestSequenceRef.current !== routeRequestSequence) return;
      setToast(copied ? "견적 버전 비교 공유 링크를 클립보드에 복사했습니다." : `견적 버전 비교 링크가 생성되었습니다: ${url}`);
      rememberSavedBuildVersionShare({
        id: saved.id,
        url,
        name: saved.name,
        createdAt: saved.createdAt,
        beforeLabel: saved.payload.before.label,
        beforeName: saved.payload.before.name,
        beforeBuildId: saved.payload.before.id,
        afterLabel: saved.payload.after.label,
        afterName: saved.payload.after.name,
        afterBuildId: saved.payload.after.id,
        ...(saved.expiresAt ? { expiresAt: saved.expiresAt } : {}),
        ...(saved.ownerToken ? { ownerToken: saved.ownerToken } : {}),
        ...(shareOwnerManaged ? { owned: true } : {})
      });
      if (saved.ownerToken && ownerSessionModeSupported()) void retryOwnerSessionMigration().catch(() => undefined);
      return;
    } catch (error: unknown) {
      if (routeRequestSequenceRef.current === routeRequestSequence) setToast(error instanceof Error ? error.message : "견적 버전 비교 공유 링크를 만들지 못했습니다.");
      return;
    } finally {
      savedBuildVersionShareInFlightRef.current = false;
    }
  }

  async function generateDraft(request: BuildGenerationRequest, preserveDraft = false) {
    const requestVersion = ++generatorRequestRef.current;
    const isCurrent = () => generatorRequestRef.current === requestVersion;
    setGenerating(true);
    if (!preserveDraft) setGeneratorDraft(null);
    setGeneratorVariants([]);
    setGeneratorBudgetLadder([]);
    setGeneratorError(null);
    setGeneratorRequestId(null);
    setGeneratorDiagnostics([]);
    setGeneratorRecoveryOptions([]);
    trackUsageEvent("recommend_request", { source: "recommend", profile: request.profile, ...(request.budgetWon !== undefined ? { budgetWon: request.budgetWon } : {}) });
    try {
      const draft = await api<BuildGenerationResult>("/api/builds/recommend", {
        method: "POST",
        body: JSON.stringify(request),
        retry: 2,
        retryOnRateLimit: true
      });
      if (preserveDraft && draft.blockerCount > 0) throw new Error("이 조합에는 호환되지 않는 부품이 있어요. 다른 부품이나 예산으로 조정해 주세요.");
      await rememberBuildSelection(draft.selection);
      if (!isCurrent()) return;
      trackUsageEvent("recommend_success", { source: "recommend", profile: draft.profile });
      setGeneratorDraft(draft);
      // The workspace has one parts list: a generated draft fills it in place.
      setBuild(draft.selection);
      setAppliedGeneratorDraft(draft);
      setRecommendationPreferences(recommendationPreferencesForGeneratedDraft(draft));
      setCurrentBuildOrigin(null);
    } catch (error: unknown) {
      if (!isCurrent()) return;
      trackUsageEvent("recommend_fail", { source: "recommend", status: error instanceof ApiError ? error.status : 0 });
      const message = error instanceof Error ? error.message : "자동 견적을 생성하지 못했습니다.";
      setGeneratorError(message);
      setGeneratorRequestId(requestIdFromError(error));
      setGeneratorDiagnostics(diagnosticsFromError(error));
      setGeneratorRecoveryOptions(recoveryOptionsFromError(error));
      setToast(message);
      if (preserveDraft) throw error;
    } finally {
      if (isCurrent()) setGenerating(false);
    }
  }

  async function generateDraftVariants(request: BuildGenerationRequest) {
    const requestVersion = ++generatorRequestRef.current;
    const isCurrent = () => generatorRequestRef.current === requestVersion;
    setGenerating(true);
    setGeneratorDraft(null);
    setGeneratorVariants([]);
    setGeneratorBudgetLadder([]);
    setGeneratorError(null);
    setGeneratorRequestId(null);
    setGeneratorDiagnostics([]);
    setGeneratorRecoveryOptions([]);
    trackUsageEvent("recommend_request", { source: "variants", profile: request.profile, ...(request.budgetWon !== undefined ? { budgetWon: request.budgetWon } : {}) });
    try {
      const payload = await api<{ variants: GeneratorVariantResult[] }>("/api/builds/recommend/variants", {
        method: "POST",
        body: JSON.stringify(request),
        retry: 2,
        retryOnRateLimit: true
      });
      const receivedVariants = Array.isArray(payload.variants) ? payload.variants : [];
      const variants = RECOMMENDATION_VARIANT_PRIORITIES.map((priority) => receivedVariants.find((variant) => variant.priority === priority) ?? { priority, error: "서버가 이 비교 기준의 결과를 반환하지 않았습니다." });
      await Promise.all(variants.filter((variant) => variant.draft).map(async (variant) => {
        try {
          await rememberBuildSelection(variant.draft!.selection);
        } catch {
          // The generated comparison remains usable when local history storage is unavailable.
        }
      }));
      if (!isCurrent()) return;
      trackUsageEvent("recommend_success", { source: "variants" });
      setGeneratorVariants(variants);
      if (isCurrent() && variants.every((variant) => !variant.draft)) setToast("세 가지 기준에서 모두 자동 구성을 만들지 못했습니다.");
    } catch (error: unknown) {
      if (!isCurrent()) return;
      trackUsageEvent("recommend_fail", { source: "variants", status: error instanceof ApiError ? error.status : 0 });
      const message = error instanceof Error ? error.message : "세 가지 자동 구성 결과를 만들지 못했습니다.";
      setGeneratorError(message);
      setGeneratorRequestId(requestIdFromError(error));
      setGeneratorDiagnostics(diagnosticsFromError(error));
      setGeneratorRecoveryOptions(recoveryOptionsFromError(error));
      setToast(message);
    } finally {
      if (isCurrent()) setGenerating(false);
    }
  }

  async function generateDraftBudgetLadder(request: BuildGenerationRequest) {
    const requestVersion = ++generatorRequestRef.current;
    const isCurrent = () => generatorRequestRef.current === requestVersion;
    setGenerating(true);
    setGeneratorDraft(null);
    setGeneratorVariants([]);
    setGeneratorBudgetLadder([]);
    setGeneratorError(null);
    setGeneratorRequestId(null);
    setGeneratorDiagnostics([]);
    setGeneratorRecoveryOptions([]);
    trackUsageEvent("recommend_request", { source: "budget-ladder", profile: request.profile, ...(request.budgetWon !== undefined ? { budgetWon: request.budgetWon } : {}) });
    try {
      const payload = await api<{ scenarios: GeneratorBudgetResult[] }>("/api/builds/recommend/budget-ladder", {
        method: "POST",
        body: JSON.stringify(request),
        retry: 2,
        retryOnRateLimit: true
      });
      const results = await Promise.all(payload.scenarios.map(async (scenario) => {
        if (scenario.draft) await rememberBuildSelection(scenario.draft.selection);
        return scenario;
      }));
      if (!isCurrent()) return;
      trackUsageEvent("recommend_success", { source: "budget-ladder" });
      setGeneratorBudgetLadder(results);
      if (isCurrent() && results.every((scenario) => !scenario.draft)) setToast("세 예산 구간에서 모두 자동 구성을 만들지 못했습니다.");
    } catch (error: unknown) {
      if (!isCurrent()) return;
      trackUsageEvent("recommend_fail", { source: "budget-ladder", status: error instanceof ApiError ? error.status : 0 });
      const message = error instanceof Error ? error.message : "예산 구간별 자동 구성을 만들지 못했습니다.";
      setGeneratorError(message);
      setGeneratorRequestId(requestIdFromError(error));
      setGeneratorDiagnostics(diagnosticsFromError(error));
      setGeneratorRecoveryOptions(recoveryOptionsFromError(error));
    } finally {
      if (isCurrent()) setGenerating(false);
    }
  }

  async function applyGeneratedDraft(draft: BuildGenerationResult, checkNow: boolean, origin?: SavedBuildOrigin) {
    selectionHydrationAbortControllerRef.current?.abort();
    const hydrationController = new AbortController();
    selectionHydrationAbortControllerRef.current = hydrationController;
    const requestVersion = generatorRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => generatorRequestRef.current === requestVersion && routeRequestSequenceRef.current === routeRequestSequence && !hydrationController.signal.aborted;
    setGeneratorError(null);
    setGeneratorRequestId(null);
    setGeneratorDiagnostics([]);
    setGeneratorRecoveryOptions([]);
    await rememberBuildSelection(draft.selection, hydrationController.signal, { refreshKnown: true });
    if (!isCurrent()) return;
    const nextPreferences = recommendationPreferencesForGeneratedDraft(draft);
    setActiveSample(null);
    setBuild(draft.selection);
    setAppliedGeneratorDraft(draft);
    setRecommendationPreferences(nextPreferences);
    setCurrentBuildOrigin(origin ?? null);
    if (checkNow) {
      if (!isCurrent()) return;
      await checkBuild(draft.selection, nextPreferences);
    } else {
      if (!isCurrent()) return;
      setToast("선택한 구성을 부품 목록에 담았어요.");
      if (view !== "editor" && view !== "generator") navigate("/build", "editor");
    }
  }

  async function adjustGeneratedDraft(request: BuildGenerationRequest) {
    const requestVersion = ++generatorRequestRef.current;
    const routeVersion = routeRequestSequenceRef.current;
    const controller = new AbortController();
    selectionHydrationAbortControllerRef.current?.abort();
    selectionHydrationAbortControllerRef.current = controller;
    const isCurrent = () => generatorRequestRef.current === requestVersion
      && routeRequestSequenceRef.current === routeVersion && !controller.signal.aborted;
    setGenerating(true);
    setCheckError(null);
    try {
      const draft = await api<BuildGenerationResult>("/api/builds/recommend", {
        method: "POST", body: JSON.stringify(request), retry: 1,
        retryOnRateLimit: true, signal: controller.signal
      });
      if (!isCurrent()) return;
      const nextPreferences = recommendationPreferencesForGeneratedDraft(draft);
      // Validate the whole new platform before replacing the visible result.
      // Part hydration only fills local caches, so it runs alongside the check
      // instead of adding a round trip before it.
      const [, checked] = await Promise.all([
        rememberBuildSelection(draft.selection, controller.signal, { refreshKnown: true }),
        api<CompatibilityResult>("/api/compatibility/check", {
          method: "POST", body: JSON.stringify({ ...draft.selection, recommendationPreferences: nextPreferences }),
          retry: 1, retryOnRateLimit: true, signal: controller.signal
        })
      ]);
      if (!isCurrent()) return;
      if (checked.blockerCount > 0) {
        setToast("이 조합에는 호환되지 않는 부품이 있어요. 다른 부품이나 예산으로 조정해 주세요.");
        return;
      }
      setAppliedGeneratorDraft(draft);
      setGeneratorDraft(draft);
      setBuild(draft.selection);
      setRecommendationPreferences(nextPreferences);
      setResult(checked);
      setCheckedInputFingerprint(buildCompatibilityInputFingerprint(draft.selection, nextPreferences));
      setSavedCheckHistory(null);
      setCurrentBuildOrigin(null);
      setShareId(null);
      setShareOwnerToken(null);
      setShareExpiresAt(null);
      setBuildChangeResultComparison(null);
      setScenarioPreview(null);
      setToast(draft.withinBudget ? "부품에 맞춰 견적을 다시 조정했어요." : `조정한 견적이 예산을 ${formatWon(draft.totalPriceWon - draft.budgetWon)} 초과해요.`);
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "견적을 조정하지 못했어요.");
    } finally {
      if (isCurrent()) setGenerating(false);
      if (selectionHydrationAbortControllerRef.current === controller) selectionHydrationAbortControllerRef.current = null;
    }
  }

  function recommendationPreferencesForGenerationRequest(request: BuildGenerationRequest): RecommendationPreferences {
    return {
      ...recommendationPreferences,
      profile: request.profile,
      priority: request.priority ?? "balanced",
      budgetWon: request.budgetWon,
      listingPolicy: request.listingPolicy ?? (request.includeNonRetail ? "all" : "retail_only"),
      performanceTier: request.performanceTier,
      gamingMode: request.profile === "gaming" ? request.gamingMode : undefined,
      gamingTargetFps: request.profile === "gaming" ? request.gamingTargetFps : undefined,
      gpuVendorPreference: request.profile === "gaming" ? request.gpuVendorPreference : undefined,
      cpuVendorPreference: request.cpuVendorPreference,
      memoryTypePreference: request.memoryTypePreference,
      gamingResolution: request.profile === "gaming" ? request.gamingResolution ?? "1440p" : undefined,
      gamingRefreshRate: request.profile === "gaming" ? request.gamingRefreshRate ?? 144 : undefined,
      gamingGameIds: request.profile === "gaming" ? request.gamingGameIds : undefined,
      gamingGraphicsPreset: request.profile === "gaming" ? request.gamingGraphicsPreset : undefined,
      gamingRayTracing: request.profile === "gaming" ? request.gamingRayTracing : undefined,
      gamingUpscaling: request.profile === "gaming" ? request.gamingUpscaling : undefined
    };
  }

  async function previewMergedGeneratedSelection(selection: BuildSelection, request: BuildGenerationRequest, signal: AbortSignal) {
    const nextPreferences = recommendationPreferencesForGenerationRequest(request);
    return api<CompatibilityResult>("/api/compatibility/check", {
      method: "POST",
      body: JSON.stringify({ ...selection, recommendationPreferences: nextPreferences }),
      retry: 1,
      retryOnRateLimit: true,
      signal
    });
  }

  async function applyMergedGeneratedSelection(selection: BuildSelection, request: BuildGenerationRequest, checkNow: boolean) {
    const hydrationController = new AbortController();
    selectionHydrationAbortControllerRef.current = hydrationController;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => routeRequestSequenceRef.current === routeRequestSequence;
    await rememberBuildSelection(selection, hydrationController.signal);
    if (!isCurrent()) return;
    const nextPreferences = recommendationPreferencesForGenerationRequest(request);
    setBuild(selection);
    setRecommendationPreferences(nextPreferences);
    if (checkNow) {
      if (!isCurrent()) return;
      await checkBuild(selection, nextPreferences);
    } else {
      if (!isCurrent()) return;
      setToast("버전별 부분 병합 결과를 편집기로 가져왔습니다. 현재 호환 결과를 새로 확인해 주세요.");
      navigate("/build", "editor");
    }
  }

  async function saveGeneratedDraft(draft: BuildGenerationResult, origin?: SavedBuildOrigin) {
    const { generatedDraftSaveTargetFor } = await import("./generated-draft-save-target");
    requestSaveBuild(generatedDraftSaveTargetFor(draft, shareId && (shareOwnerToken || shareOwnerManaged) ? shareId : undefined, origin));
  }

  function exportDamagedBuildDraft() {
    if (!draftOverwriteRaw) return;
    const blob = new Blob([draftOverwriteRaw], { type: "application/json;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-unreadable-draft-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
    setDraftOverwriteExported(true);
    setToast("읽을 수 없는 이전 견적 원본을 JSON 파일로 내보냈습니다.");
  }

  function continueAfterDamagedDraftExport() {
    if (!draftOverwriteExported) {
      setToast("새 견적을 저장하기 전에 이전 견적 원본을 먼저 내보내 주세요.");
      return;
    }
    setDraftOverwriteBlocked(false);
    setDraftOverwriteRaw(null);
    setDraftOverwriteExported(false);
    setToast("원본을 내보냈습니다. 새 견적 저장을 시작합니다.");
  }

  function exportBuildDraft() {
    const content = buildTransferJsonFor(build, recommendationPreferences);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-build-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
    setToast("현재 견적과 추천 기준을 JSON 파일로 저장했습니다.");
  }

  function importBuildDraft(raw: string) {
    const parsed = parseBuildTransfer(raw);
    if (!parsed.envelope) {
      setToast(`견적 JSON을 가져오지 못했습니다: ${parsed.errors.slice(0, 2).join(" / ")}`);
      return;
    }
    setBuildImportPreview(parsed.envelope);
    setToast("견적 파일을 읽었습니다. 적용할 내용을 살펴보고 가져오기를 선택해 주세요.");
  }

  function applyImportedBuild(next: BuildTransferEnvelope) {
    setBuild(next.selection);
    setRecommendationPreferences(next.recommendationPreferences);
    setResult(null);
    setBuildChangeResultComparison(null);
    setSavedCheckHistory(null);
    setCheckedInputFingerprint(null);
    setCheckError(null);
    setCurrentBuildOrigin(null);
    setBuildImportPreview(null);
    void rememberBuildSelection(next.selection);
    navigate("/build", "editor");
    setToast("견적 JSON을 가져왔습니다. 부품 정보를 새로 불러온 뒤 호환 결과를 확인해 주세요.");
  }

  function requestSaveBuild(target?: SaveBuildTarget) {
    const resolvedTarget = target ?? (currentBuildOrigin ? { build, preferences: recommendationPreferences, label: "자동 구성 견적", kind: "generated" as const, origin: currentBuildOrigin } : undefined);
    setSaveBuildTarget(resolvedTarget ?? null);
    setSaveName(resolvedTarget?.label ?? "나의 PC 견적");
    setSaveDecisionNote("");
    setSaveExpiryDays("never");
    setSaveDialogOpen(true);
  }

  function requestEditSavedBuildMetadata(saved: SavedBuild) {
    if (!readSavedBuildOwnerToken(saved.id) && !hasOwnerSessionResource("build", saved.id)) {
      setToast("이 견적의 설명을 수정할 수 있는 소유 토큰이 이 브라우저에 없습니다.");
      return;
    }
    metadataMutationRequestRef.current += 1;
    setMetadataEditTarget(saved);
    setMetadataEditName(saved.name);
    setMetadataEditDecisionNote(saved.decisionNote ?? "");
  }

  async function updateSavedBuildMetadata() {
    const target = metadataEditTarget;
    if (!target || metadataSaving) return;
    const token = readSavedBuildOwnerToken(target.id);
    const ownerManaged = hasOwnerSessionResource("build", target.id);
    if (!token && !ownerManaged) {
      setToast("이 견적의 설명을 수정할 수 있는 소유 토큰이 이 브라우저에 없습니다.");
      return;
    }
    const name = metadataEditName.trim();
    if (!name) {
      setToast("견적 이름을 입력해 주세요.");
      return;
    }
    const requestVersion = ++metadataMutationRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => metadataMutationRequestRef.current === requestVersion && routeRequestSequenceRef.current === routeRequestSequence;
    invalidateSavedBuildReads();
    setMetadataSaving(true);
    try {
      const updated = await api<SavedBuild>(`/api/builds/${encodeURIComponent(target.id)}`, {
        method: "PATCH",
        ...ownerRequestOptions("build", target.id, { ownerToken: token, owned: ownerManaged }),
        body: JSON.stringify({ name, decisionNote: metadataEditDecisionNote.trim() }),
        retry: 0
      });
      if (!isCurrent()) return;
      invalidateSavedBuildReads();
      setSavedBuilds((current) => current.map((item) => item.id === updated.id ? updated : item));
      try {
        safeLocalStorage.setItem(SAVED_BUILD_METADATA_SYNC_STORAGE_KEY, JSON.stringify({ id: updated.id, updatedAt: updated.updatedAt, nonce: Date.now() }));
      } catch {
        // Cross-tab metadata refresh is best effort and must not block the successful edit.
      }
      setMetadataEditTarget(null);
      setToast("저장 견적 이름과 선택 이유를 수정했습니다.");
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "저장 견적 설명을 수정하지 못했습니다.");
    } finally {
      if (isCurrent()) setMetadataSaving(false);
    }
  }

  async function saveBuild() {
    const name = saveName.trim() || "나의 PC 견적";
    const decisionNote = saveDecisionNote.trim();
    const target = saveBuildTarget;
    const saveOrigin = target?.origin ?? currentBuildOrigin;
    const targetBuild = target?.build ?? build;
    const targetPreferences = target?.preferences ?? recommendationPreferences;
    const refreshReport = catalogRefreshReportForInput(catalogRefreshReport, targetBuild, targetPreferences);
    const parentOwnerToken = target?.parentBuildId ? readSavedBuildOwnerToken(target.parentBuildId) : undefined;
    const parentOwnerManaged = target?.parentBuildId ? hasOwnerSessionResource("build", target.parentBuildId) : false;
    const parentCanManage = Boolean(parentOwnerToken || parentOwnerManaged);
    const requestVersion = ++saveBuildRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => saveBuildRequestRef.current === requestVersion && routeRequestSequenceRef.current === routeRequestSequence;
    invalidateSavedBuildReads();
    setSaving(true);
    try {
      const parentOwnerOptions = target?.parentBuildId && parentCanManage
        ? ownerRequestOptions("build", target.parentBuildId, { ownerToken: parentOwnerToken, owned: parentOwnerManaged })
        : ownerSessionCreateOptions();
      const saved = await api<SavedBuildCreateResponse>("/api/builds", {
        method: "POST",
        ...parentOwnerOptions,
        body: JSON.stringify({ name, selection: targetBuild, recommendationPreferences: targetPreferences, expiresInDays: saveExpiryDays === "never" ? undefined : saveExpiryDays, ...(decisionNote ? { decisionNote } : {}), ...(saveOrigin ? { origin: saveOrigin } : {}), ...(refreshReport ? { catalogRefreshReport: refreshReport } : {}), ...(parentCanManage && target?.parentBuildId ? { parentBuildId: target.parentBuildId } : {}) })
      });
      rememberSavedBuildId(saved.id);
      trackUsageEvent("build_save", { kind: target?.kind ?? "draft" });
      if (saved.ownerManaged) markOwnerSessionResource("build", saved.id);
      if (saved.ownerToken) rememberSavedBuildOwnerToken(saved.id, saved.ownerToken);
      if (saved.ownerToken && ownerSessionModeSupported()) void retryOwnerSessionMigration().catch(() => undefined);
      invalidateSavedBuildReads();
      if (!isCurrent()) {
        if (currentView() === "history") {
          void refreshSavedBuildsForBrowser().catch(() => {
            // The saved identifiers and owner credential are already durable; History can retry.
          });
        }
        return;
      }
      setShareId(saved.id);
      setShareExpiresAt(saved.expiresAt ?? null);
      setCurrentBuildOrigin(saved.origin ?? null);
      setShareOwnerToken(saved.ownerToken ?? null);
      if (saved.recoveryCode) setRecoveryCodeNotice({ code: saved.recoveryCode, buildName: name });
      const { ownerToken: _ownerToken, recoveryCode: _recoveryCode, ownerManaged: _ownerManaged, ...publicSaved } = saved;
      setSavedBuilds((current) => [publicSaved, ...current.filter((item) => item.id !== saved.id)].slice(0, 20));
      setSavedCheckHistory(saved.checkHistory ?? (saved.checkSnapshot ? [saved.checkSnapshot] : null));
      setSaveDialogOpen(false);
      setSaveBuildTarget(null);
      const url = savedBuildShareUrlFor(window.location.origin, saved.id, compatibilityReportViewStateForLocation());
      if (target) {
        const opened = await openSavedBuild(publicSaved, undefined, { track: false });
        if (!opened && !isCurrent()) return;
        const continuationRequestVersion = saveBuildRequestRef.current;
        const continuationRouteRequestSequence = routeRequestSequenceRef.current;
        const isContinuationCurrent = () => saveBuildRequestRef.current === continuationRequestVersion
          && routeRequestSequenceRef.current === continuationRouteRequestSequence;
        const savedTargetLabel = target.kind === "candidate" ? "비교 구성" : target.kind === "generated" ? "자동 구성" : target.kind === "repair_plan" ? "호환 개선안" : "새 버전";
        try {
          await navigator.clipboard.writeText(url);
          if (!isContinuationCurrent()) return;
          setToast(opened ? `${savedTargetLabel}을 새 견적으로 저장하고 결과를 열었습니다. 공유 링크도 복사했습니다.` : `${savedTargetLabel}을 새 견적으로 저장했습니다. 결과를 자동으로 열지 못했지만 공유 링크를 복사했습니다.`);
        } catch {
          if (isContinuationCurrent()) setToast(opened ? `${savedTargetLabel}을 새 견적으로 저장하고 결과를 열었습니다: ${url}` : `${savedTargetLabel}을 새 견적으로 저장했습니다: ${url}`);
        }
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        if (!isCurrent()) return;
        setToast("검사 기록과 함께 저장했습니다. 공유 링크를 클립보드에 복사했습니다.");
      } catch {
        if (isCurrent()) setToast(`검사 기록과 함께 저장했습니다. 공유 링크가 생성되었습니다: ${url}`);
      }
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "견적 저장에 실패했습니다.");
    } finally {
      if (isCurrent()) setSaving(false);
    }
  }

  async function issueRecoveryCodeFor(saved: SavedBuild) {
    if (recoveryCodeBusy) return;
    const token = readSavedBuildOwnerToken(saved.id);
    const ownerManaged = hasOwnerSessionResource("build", saved.id);
    if (!token && !ownerManaged) {
      setToast("이 브라우저에서 견적 소유권을 확인할 수 없어 복구 코드를 만들 수 없습니다. 처음 견적을 만든 브라우저에서 다시 시도해 주세요.");
      return;
    }
    setRecoveryCodeBusy(true);
    try {
      const result = await api<{ recoveryCode: string }>(`/api/builds/${encodeURIComponent(saved.id)}/recovery-code`, { method: "POST", ...ownerRequestOptions("build", saved.id, { ownerToken: token, owned: ownerManaged }), retry: 0 });
      setRecoveryCodeNotice({ code: result.recoveryCode, buildName: saved.name });
    } catch (error: unknown) {
      setToast(error instanceof Error ? error.message : "복구 코드를 만들지 못했습니다.");
    } finally {
      setRecoveryCodeBusy(false);
    }
  }

  function savedBuildOwnershipRecovered(id: string, ownership: { ownerManaged?: boolean; ownerToken?: string }, recoveryCode?: string) {
    if (ownership.ownerManaged === true) markOwnerSessionResource("build", id);
    else if (ownership.ownerToken) rememberSavedBuildOwnerToken(id, ownership.ownerToken);
    rememberSavedBuildId(id);
    if (ownership.ownerToken && ownerSessionModeSupported()) void retryOwnerSessionMigration().catch(() => undefined);
    invalidateSavedBuildReads();
    void refreshSavedBuildsForBrowser();
    setToast("견적을 불러왔습니다.");
    if (recoveryCode) setRecoveryCodeNotice({ code: recoveryCode, buildName: recoverOwnershipTarget !== "open" && recoverOwnershipTarget?.name ? recoverOwnershipTarget.name : id });
  }

  async function toggleMyPcFor(saved: SavedBuild) {
    if (myPcBusyId) return;
    const token = readSavedBuildOwnerToken(saved.id);
    const ownerManaged = hasOwnerSessionResource("build", saved.id);
    if (!token && !ownerManaged) {
      setToast("이 브라우저에서 견적 소유권을 확인할 수 없어 내 견적으로 복사할 수 없습니다. 처음 만든 브라우저에서 열어 주세요.");
      return;
    }
    const promote = !saved.myPcAt;
    setMyPcBusyId(saved.id);
    try {
      const updated = await api<SavedBuild>(`/api/builds/${encodeURIComponent(saved.id)}/my-pc`, { method: "PUT", ...ownerRequestOptions("build", saved.id, { ownerToken: token, owned: ownerManaged }), body: JSON.stringify({ owned: promote }), retry: 0 });
      invalidateSavedBuildReads();
      setSavedBuilds((current) => current.map((item) => item.id === updated.id ? updated : item));
      setToast(promote ? `"${saved.name}"을 내 PC로 등록했습니다. 이제 더 좋은 부품이 카탈로그에 들어오면 알려드립니다.` : `"${saved.name}"의 내 PC 등록을 해제했습니다.`);
    } catch (error: unknown) {
      setToast(error instanceof Error ? error.message : "내 PC 등록을 변경하지 못했습니다.");
    } finally {
      setMyPcBusyId(null);
    }
  }

  async function revokeSavedBuildById(id: string, tokenOverride?: string) {
    if (revokingShare) return;
    const token = tokenOverride ?? readSavedBuildOwnerToken(id);
    const ownerManaged = hasOwnerSessionResource("build", id);
    if (!token && !ownerManaged) {
      setToast("이 견적을 취소할 수 있는 소유 토큰이 이 브라우저에 없습니다.");
      return;
    }
    if (!window.confirm("이 공유 견적을 취소할까요? 이미 전달된 링크도 더 이상 열리지 않습니다.")) return;
    const requestVersion = ++savedBuildMutationRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => savedBuildMutationRequestRef.current === requestVersion && routeRequestSequenceRef.current === routeRequestSequence;
    invalidateSavedBuildReads();
    setRevokingShare(true);
    try {
      await api(`/api/builds/${encodeURIComponent(id)}`, { method: "DELETE", ...ownerRequestOptions("build", id, { ownerToken: token, owned: ownerManaged }) });
      if (!isCurrent()) return;
      invalidateSavedBuildReads();
      forgetSavedBuild(id);
      setSavedBuilds((current) => current.filter((item) => item.id !== id));
      if (shareId === id) {
        setShareId(null);
        setShareExpiresAt(null);
        setShareOwnerToken(null);
      }
      setToast("공유 견적 링크를 취소했습니다.");
      if (shareId === id) navigate("/build", "editor");
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "공유 견적 링크를 취소하지 못했습니다.");
    } finally {
      if (isCurrent()) setRevokingShare(false);
    }
  }

  async function recordSavedBuildCheck(id: string) {
    if (recordingCheckId) return;
    const token = readSavedBuildOwnerToken(id);
    const ownerManaged = hasOwnerSessionResource("build", id);
    if (!token && !ownerManaged) {
      setToast("현재 검사 기록을 추가하려면 이 브라우저의 견적 소유 토큰이 필요합니다.");
      return;
    }
    const requestVersion = ++savedBuildMutationRequestRef.current;
    const routeRequestSequence = routeRequestSequenceRef.current;
    const isCurrent = () => savedBuildMutationRequestRef.current === requestVersion && routeRequestSequenceRef.current === routeRequestSequence;
    invalidateSavedBuildReads();
    setRecordingCheckId(id);
    const refreshReport = catalogRefreshReportForInput(catalogRefreshReport, build, recommendationPreferences);
    try {
      const saved = await api<SavedBuild>(`/api/builds/${encodeURIComponent(id)}/check`, {
        method: "POST",
        ...ownerRequestOptions("build", id, { ownerToken: token, owned: ownerManaged }),
        ...(refreshReport ? { body: JSON.stringify({ catalogRefreshReport: refreshReport }) } : {}),
        retry: 0
      });
      if (!isCurrent()) return;
      invalidateSavedBuildReads();
      setSavedBuilds((current) => current.map((item) => item.id === saved.id ? saved : item));
      if (shareId === saved.id) setSavedCheckHistory(saved.checkHistory ?? (saved.checkSnapshot ? [saved.checkSnapshot] : null));
      setToast(`현재 부품 정보로 검사한 기록을 추가했습니다. 총 ${saved.checkHistory?.length ?? 1}회 기록입니다.`);
    } catch (error: unknown) {
      if (isCurrent()) setToast(error instanceof Error ? error.message : "검사 기록을 추가하지 못했습니다.");
    } finally {
      if (isCurrent()) setRecordingCheckId(null);
    }
  }

  function revokeSharedBuild() {
    if (!shareId || (!shareOwnerToken && !shareOwnerManaged)) return;
    void revokeSavedBuildById(shareId, shareOwnerToken ?? undefined);
  }

  function updateBuildPart(category: PartCategory, selection: PartSelection | undefined, part?: Part) {
    if (part) rememberParts([part]);
    checkRequestSequenceRef.current += 1;
    setCheckError(null);
    setBuild((current) => withSelectedPart(current, category, selection));
    setPicker(null);
    trackUsageEvent("part_select", { category });
    if (view === "result") navigate("/build", "editor");
  }

  function quoteBrandSelectionMessageFor(category: PartCategory) {
    const label = quoteBrandPolicyLabelFor(category);
    return label === undefined ? undefined : `${CATEGORY_LABELS[category]}는 ${label} 제품만 선택할 수 있어요.`;
  }

  function quoteSelectionMessageFor(category: PartCategory, part: Part) {
    const brandMessage = quoteBrandSelectionMessageFor(category);
    if (brandMessage !== undefined && !isQuoteBrandAllowed(category, part.brand, part.name)) return brandMessage;
    if (!isQuoteSelectable(part, parts)) return "가격 또는 사양 정보가 없는 부품은 견적에 담을 수 없어요.";
    return undefined;
  }

  function addCatalogPart(part: Part) {
    const message = quoteSelectionMessageFor(part.category, part);
    if (message !== undefined) {
      setToast(message);
      return;
    }
    const current = selectionList(build, part.category);
    if (current.some((selection) => selection.partId === part.id) && !["memory", "ssd", "hdd"].includes(part.category)) {
      setToast(`${CATEGORY_LABELS[part.category]} / ${eun(part.name)} 이미 현재 견적에 선택되어 있습니다.`);
      return;
    }
    flyToQuoteFrom(document.activeElement);
    updateBuildPart(part.category, { partId: part.id, quantity: 1 }, part);
      setToast(`${CATEGORY_LABELS[part.category]} / ${eul(part.name)} 현재 견적에 ${["memory", "ssd", "hdd"].includes(part.category) ? "추가" : "선택"}했습니다. 내 견적에서 호환 결과를 확인해 주세요.`);
  }

  function selectPickerPart(part: Part) {
    if (!picker) return;
    const message = quoteSelectionMessageFor(picker.category, part);
    if (message !== undefined) {
      setToast(message);
      return;
    }
    const pickerPart = part as PickerPart;
    const candidateEvidence: CandidateApplicationEvidence = {
      ...(pickerPart.candidateRisk ? { risk: pickerPart.candidateRisk } : {}),
      ...(pickerPart.decision ? { decision: pickerPart.decision } : {}),
      ...(pickerPart.candidateReasons ? { reasons: pickerPart.candidateReasons } : {}),
      ...(pickerPart.remainingBlockers !== undefined ? { remainingBlockers: pickerPart.remainingBlockers } : {}),
      ...(pickerPart.remainingWarnings !== undefined ? { remainingWarnings: pickerPart.remainingWarnings } : {}),
      ...(pickerPart.remainingUnknown !== undefined ? { remainingUnknown: pickerPart.remainingUnknown } : {})
    };
    if (candidateApplicationBlockedFor(candidateEvidence)) {
      setToast("현재 견적과 호환되지 않는 부품은 추가할 수 없어요. 다른 부품을 골라 주세요.");
      return;
    }
    if (picker.findingRuleId) {
      const nextBuild = replaceAffectedPartsInBuild(build, picker.category, part.id, picker.affectedPartIds ?? [], pickerPart.recommendedQuantity);
      setPicker(null);
      if (view === "result") {
        const quantityText = pickerPart.recommendedQuantity !== undefined && picker.category === "memory" ? ` ${pickerPart.recommendedQuantity}킷` : "";
        openBuildChangePreview("대체 부품 적용", `${part.name}${quantityText}을 대체 부품으로 적용합니다. 견적의 호환 결과도 새로 계산해요.`, nextBuild, [part], candidateEvidence);
      } else {
        rememberParts([part]);
        setCheckError(null);
        setBuild(nextBuild);
      }
      return;
    }
    updateBuildPart(picker.category, { partId: part.id, quantity: pickerPart.recommendedQuantity ?? 1 }, part);
  }

  function applySuggestion(category: PartCategory, part: Part, quantity?: number, affectedPartIds: string[] = [], candidateEvidence?: CandidateApplicationEvidence) {
    const message = quoteSelectionMessageFor(category, part);
    if (message !== undefined) {
      setToast(message);
      return;
    }
    if (candidateApplicationBlockedFor(candidateEvidence)) {
      setToast("현재 견적과 호환되지 않는 부품은 추가할 수 없어요. 다른 부품을 골라 주세요.");
      return;
    }
    scenarioRequestSequenceRef.current += 1;
    setScenarioPreview(null);
    const nextBuild = replaceAffectedPartsInBuild(build, category, part.id, affectedPartIds, quantity);
    const quantityText = quantity !== undefined && category === "memory" ? ` ${quantity}킷` : "";
    openBuildChangePreview("대체 부품 적용", `${part.name}${quantityText}을 적용합니다. 적용 후 전체 견적의 호환 결과를 계산합니다.`, nextBuild, [part], candidateEvidence);
  }

  async function adjustPart(category: PartCategory, direction: "upgrade" | "downgrade") {
    setAdjustingPartKey(`${category}:${direction}`);
    try {
      const response = await api<{ ok: boolean; suggestion?: { part: Part; selection: BuildSelection }; reason?: string }>("/api/builds/adjust", {
        method: "POST",
        body: JSON.stringify({ build, category, direction }),
        retry: 1,
        retryOnRateLimit: true
      });
      if (!response.ok || !response.suggestion) {
        setToast(direction === "upgrade" ? "지금보다 강한 호환 부품이 없어요." : "지금보다 저렴한 호환 부품이 없어요.");
        return;
      }
      applySuggestion(category, response.suggestion.part);
    } catch {
      setToast("부품 조정을 불러오지 못했어요.");
    } finally {
      setAdjustingPartKey(null);
    }
  }

  async function previewSuggestion(category: PartCategory, part: Part, quantity?: number, affectedPartIds: string[] = [], candidateEvidence?: CandidateApplicationEvidence) {
    setPicker(null);
    setCandidateScenarioComparison(null);
    const nextBuild = replaceAffectedPartsInBuild(build, category, part.id, affectedPartIds, quantity);
    const requestSequence = ++scenarioRequestSequenceRef.current;
    const quantityText = quantity !== undefined && category === "memory" ? ` ${quantity}킷` : "";
    setScenarioPreview({
      status: "loading",
      title: `${CATEGORY_LABELS[category]} / ${part.name}`,
      summary: `${eul(`${part.name}${quantityText}`)} 현재 견적에 미리 적용합니다. 현재 견적과 호환 결과는 바뀌지 않아요.`,
      category,
      part,
      ...(quantity !== undefined ? { quantity } : {}),
      affectedPartIds,
      nextBuild,
      ...(candidateEvidence ? { candidateEvidence } : {})
    });
    try {
      await rememberBuildSelection(nextBuild);
      const checked = await api<CompatibilityResult>("/api/compatibility/check", {
        method: "POST",
        body: JSON.stringify({ ...nextBuild, recommendationPreferences }),
        retry: 2,
        retryOnRateLimit: true
      });
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setScenarioPreview((current) => current ? { ...current, status: "ready", result: checked, error: undefined } : current);
    } catch (error: unknown) {
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setScenarioPreview((current) => current ? { ...current, status: "error", error: error instanceof Error ? error.message : "미리 적용한 구성을 확인하지 못했습니다." } : current);
    }
  }

  async function compareCandidateScenarios(inputs: CandidateScenarioInput[]) {
    if (inputs.length < 2) return;
    const requestSequence = ++scenarioRequestSequenceRef.current;
    const baselineResult = result;
    setPicker(null);
    setScenarioPreview(null);
    const category = inputs[0]?.category ?? "gpu";
    const initialItems: CandidateScenarioCompareItem[] = inputs.map((input, index) => {
      const currentSelections = selectionList(build, input.category)
        .map((selection) => ({ part: partMap.get(selection.partId), quantity: selection.quantity }))
        .filter((selection): selection is { part: Part; quantity: number } => Boolean(selection.part));
      return {
        id: `${index}-${input.category}-${input.part.id}`,
        category: input.category,
        part: input.part,
        currentParts: currentSelections.map(({ part }) => part),
        currentPartQuantities: currentSelections.map(({ quantity }) => quantity),
        ...(input.risk ? { risk: input.risk } : {}),
        ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
        ...(input.affectedPartIds && input.affectedPartIds.length > 0 ? { affectedPartIds: input.affectedPartIds } : {}),
        nextBuild: replaceAffectedPartsInBuild(build, input.category, input.part.id, input.affectedPartIds ?? [], input.quantity),
        status: "loading" as const
      };
    });
    setCandidateScenarioComparison({ category, items: initialItems });
    const evaluatedItems = await Promise.all(initialItems.map(async (item) => {
      try {
        await rememberBuildSelection(item.nextBuild);
        const checked = await api<CompatibilityResult>("/api/compatibility/check", {
          method: "POST",
          body: JSON.stringify({ ...item.nextBuild, recommendationPreferences }),
          retry: 2,
          retryOnRateLimit: true
        });
        return { ...item, status: "ready" as const, result: checked, comparison: buildScenarioComparisonFor(baselineResult ?? checked, checked), error: undefined };
      } catch (error: unknown) {
        return { ...item, status: "error" as const, error: error instanceof Error ? error.message : "미리 비교에 실패했습니다." };
      }
    }));
    if (scenarioRequestSequenceRef.current === requestSequence) setCandidateScenarioComparison({ category, items: evaluatedItems });
  }

  async function comparePickerScenarios(category: PartCategory, partsToCompare: PickerPart[], affectedPartIds: string[] = []) {
    await compareCandidateScenarios(partsToCompare.map((part) => ({
      category,
      part,
      ...(part.candidateRisk ? { risk: part.candidateRisk } : {}),
      ...(part.recommendedQuantity !== undefined ? { quantity: part.recommendedQuantity } : {}),
      ...(affectedPartIds.length > 0 ? { affectedPartIds } : {})
    })));
  }

  function compareCatalogScenarios(category: PartCategory, partsToCompare: CatalogPart[]) {
    if (!result || resultIsStale) {
      setToast("현재 견적을 먼저 검사한 뒤 부품 미리 비교를 시작해 주세요.");
      return;
    }
    void compareCandidateScenarios(partsToCompare.map((part) => ({
      category,
      part,
      ...(part.candidateRisk ? { risk: part.candidateRisk } : {}),
      ...(part.recommendedQuantity !== undefined ? { quantity: part.recommendedQuantity } : {})
    })));
  }

  function compareSuggestionScenarios(suggestions: ResultFindingSuggestion[], affectedPartIds: string[]) {
    void compareCandidateScenarios(suggestions.map((suggestion) => ({
      category: suggestion.part.category,
      part: suggestion.part,
      // Result suggestions are filtered for whole-build safety, but a review candidate must keep its own evidence state.
      risk: suggestion.candidateRisk ?? "safe",
      ...(suggestion.recommendedQuantity !== undefined ? { quantity: suggestion.recommendedQuantity } : {}),
      ...(affectedPartIds.length > 0 ? { affectedPartIds } : {})
    })));
  }

  async function retryCandidateScenario(itemId: string) {
    const currentState = candidateScenarioComparison;
    const target = currentState?.items.find((item) => item.id === itemId);
    if (!currentState || !target) return;
    const requestSequence = ++scenarioRequestSequenceRef.current;
    setCandidateScenarioComparison({ ...currentState, items: currentState.items.map((item) => item.id === itemId ? { ...item, status: "loading" as const, error: undefined } : item) });
    try {
      await rememberBuildSelection(target.nextBuild);
      const checked = await api<CompatibilityResult>("/api/compatibility/check", {
        method: "POST",
        body: JSON.stringify({ ...target.nextBuild, recommendationPreferences }),
        retry: 2,
        retryOnRateLimit: true
      });
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setCandidateScenarioComparison((current) => current ? { ...current, items: current.items.map((item) => item.id === itemId ? { ...item, status: "ready", result: checked, comparison: buildScenarioComparisonFor(result ?? checked, checked), error: undefined } : item) } : current);
    } catch (error: unknown) {
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setCandidateScenarioComparison((current) => current ? { ...current, items: current.items.map((item) => item.id === itemId ? { ...item, status: "error", error: error instanceof Error ? error.message : "미리 비교에 실패했습니다." } : item) } : current);
    }
  }

  function applyCandidateScenario(item: CandidateScenarioCompareItem) {
    if (item.status !== "ready" || !item.result) {
      setToast("미리 비교가 끝난 부품만 적용할 수 있어요.");
      return;
    }
    if (item.risk === "unsafe" || (!item.risk && item.result.blockerCount > 0)) {
      setToast("현재 견적과 호환되지 않는 부품은 추가할 수 없어요.");
      return;
    }
    scenarioRequestSequenceRef.current += 1;
    setCandidateScenarioComparison(null);
    const quantityText = item.quantity !== undefined && item.category === "memory" ? ` ${item.quantity}킷` : "";
    const candidateRisk = item.risk ?? item.part.candidateRisk;
    openBuildChangePreview("부품 미리 적용", `${item.part.name}${quantityText}을 전체 미리 비교 결과 기준으로 적용합니다. 적용 후 전체 견적의 호환 결과를 계산합니다.`, item.nextBuild, [item.part], {
      ...(candidateRisk ? { risk: candidateRisk } : {}),
      ...(item.part.decision ? { decision: item.part.decision } : {}),
      ...(item.part.candidateReasons ? { reasons: item.part.candidateReasons } : {}),
      remainingBlockers: item.result.blockerCount,
      remainingWarnings: item.result.warningCount,
      remainingUnknown: item.result.unknownCount
    });
  }

  function saveCandidateScenario(item: CandidateScenarioCompareItem) {
    if (item.status !== "ready" || !item.result) {
      setToast("미리 비교가 끝난 부품만 저장할 수 있어요.");
      return;
    }
    if (item.risk === "unsafe" || (!item.risk && item.result.blockerCount > 0)) {
      setToast("현재 견적과 호환되지 않는 부품은 저장할 수 없어요.");
      return;
    }
    scenarioRequestSequenceRef.current += 1;
    setCandidateScenarioComparison(null);
    requestSaveBuild({
      build: item.nextBuild,
      preferences: recommendationPreferences,
      label: `${CATEGORY_LABELS[item.category]} 부품 적용 견적`,
      kind: "candidate",
      ...(shareId && (shareOwnerToken || shareOwnerManaged) ? { parentBuildId: shareId } : {})
    });
  }

  function applyUpgradeBundle(bundle: UpgradeBundleRecommendation) {
    scenarioRequestSequenceRef.current += 1;
    setUpgradeBundleScenarioPreview(null);
    const nextBuild = upgradeBundleBuildFor(build, bundle);
    const reason = typeof bundle.reason === "string" && bundle.reason.trim() ? bundle.reason : "선택한 부품 조합입니다.";
    openBuildChangePreview("업그레이드 조합 적용", `${bundle.changes.length}개 부품 조합을 적용합니다. ${reason} 적용 후 전체 견적의 호환 결과를 계산합니다.`, nextBuild, bundle.changes.map((change) => change.part));
  }

  async function previewUpgradeBundle(bundle: UpgradeBundleRecommendation) {
    const nextBuild = upgradeBundleBuildFor(build, bundle);
    const requestSequence = ++scenarioRequestSequenceRef.current;
    setScenarioPreview(null);
    setCandidateScenarioComparison(null);
    setUpgradeBundleScenarioPreview({ status: "loading", bundle, nextBuild });
    try {
      await rememberBuildSelection(nextBuild);
      const checked = await api<CompatibilityResult>("/api/compatibility/check", {
        method: "POST",
        body: JSON.stringify({ ...nextBuild, recommendationPreferences }),
        retry: 2,
        retryOnRateLimit: true
      });
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setUpgradeBundleScenarioPreview((current) => current ? { ...current, status: "ready", result: checked, error: undefined } : current);
    } catch (error: unknown) {
      if (scenarioRequestSequenceRef.current !== requestSequence) return;
      setUpgradeBundleScenarioPreview((current) => current ? { ...current, status: "error", error: error instanceof Error ? error.message : "업그레이드 조합을 미리 확인하지 못했습니다." } : current);
    }
  }

  function applyRepairPlan(plan: RecommendationPlan) {
    const nextBuild = repairPlanBuildFor(build, plan);
    openBuildChangePreview("추천 구성 적용", `${plan.changes.length}개를 바꿔 호환 불가 항목 ${plan.resolvedBlockers}개를 줄여요. 적용 후 전체 견적의 호환 결과를 다시 확인합니다.`, nextBuild, plan.changes.map((change) => change.toPart));
  }

  async function restoreBuildHistory(entry: BuildHistoryEntry) {
    const snapshot = entry.snapshot;
    setBuild(snapshot.build);
    setRecommendationPreferences(snapshot.recommendationPreferences);
    const checked = await checkBuild(snapshot.build, snapshot.recommendationPreferences);
    if (!checked) return;
    setToast(`${entry.label} 전 구성으로 복원하고 호환 결과를 새로 계산했어요.`);
  }

  async function openSavedBuild(saved: SavedBuild, focus?: SavedBuildOpenFocus, options?: { track?: boolean }) {
    if (openingSavedBuildIdRef.current) return false;
    const requestVersion = ++openingSavedBuildRequestRef.current;
    abortSelectionHydration();
    const hydrationController = new AbortController();
    selectionHydrationAbortControllerRef.current = hydrationController;
    const isCurrent = () => openingSavedBuildRequestRef.current === requestVersion && !hydrationController.signal.aborted;
    const resultFindingRuleId = focus && typeof focus !== "string" && focus.type === "finding" ? focus.ruleId : null;
    openingSavedBuildIdRef.current = saved.id;
    setOpeningSavedBuildId(saved.id);
    setPendingResultFindingRuleId(resultFindingRuleId);
    setToast(`${eul(saved.name)} 현재 부품 기준으로 호환 결과를 계산하고 있어요.`);
    const nextPreferences = saved.recommendationPreferences ?? recommendationPreferences;
    setBuild(saved.selection);
    setRecommendationPreferences(nextPreferences);
    setCurrentBuildOrigin(saved.origin ?? null);
    setCatalogRefreshReport(null);
    try {
      await rememberBuildSelection(saved.selection, hydrationController.signal);
      if (!isCurrent()) return false;
      const checked = await api<CompatibilityResult>("/api/compatibility/check", {
        method: "POST",
        body: JSON.stringify({ ...saved.selection, recommendationPreferences: nextPreferences }),
        retry: 2,
        retryOnRateLimit: true,
        signal: hydrationController.signal
      });
      if (!isCurrent()) return false;
      setResult(checked);
      setSavedCheckHistory(saved.checkHistory ?? (saved.checkSnapshot ? [saved.checkSnapshot] : null));
      setCheckedInputFingerprint(buildCompatibilityInputFingerprint(saved.selection, nextPreferences));
      setCheckError(null);
      setShareId(saved.id);
      setShareExpiresAt(saved.expiresAt ?? null);
      setShareOwnerToken(readSavedBuildOwnerToken(saved.id) ?? null);
      const resultRoute = focus === "purchase-list"
        ? "/result#purchase-list"
        : resultFindingRuleId
          ? `/result?findingRule=${encodeURIComponent(resultFindingRuleId)}#findings`
          : "/result";
      navigate(resultRoute, "result", { resultFindingRuleId });
      if (options?.track !== false) trackUsageEvent("saved_build_open", { from: view });
      setToast(null);
      return true;
    } catch (error: unknown) {
      if (!isCurrent()) return false;
      const message = error instanceof Error ? error.message : "저장된 견적을 검사하지 못했습니다.";
      setCheckError(message);
      setToast(message);
      setPendingResultFindingRuleId(null);
      return false;
    } finally {
      if (openingSavedBuildRequestRef.current === requestVersion) {
        openingSavedBuildIdRef.current = null;
        setOpeningSavedBuildId(null);
      }
      if (selectionHydrationAbortControllerRef.current === hydrationController) selectionHydrationAbortControllerRef.current = null;
    }
  }

  function cloneSharedBuildToDraft() {
    if (!shareId) {
      navigate("/build", "editor");
      return;
    }
    const sourceName = savedBuilds.find((saved) => saved.id === shareId)?.name ?? "공유 견적";
    setShareId(null);
    setShareExpiresAt(null);
    setShareOwnerToken(null);
    setSavedCheckHistory(null);
    setResult(null);
    setBuildChangeResultComparison(null);
    setCheckedInputFingerprint(null);
    setCheckError(null);
    setCatalogRefreshReport(null);
    setPendingResultFindingRuleId(null);
    setScenarioPreview(null);
    setCandidateScenarioComparison(null);
    setUpgradeBundleScenarioPreview(null);
    setChangeHistory([]);
    void rememberBuildSelection(build);
    navigate("/build", "editor");
    setToast(`${sourceName}을 현재 브라우저의 새 초안으로 복제했습니다. 원본 공유 견적과 저장 기록은 변경되지 않습니다.`);
  }

  function updateCurrentSavedBuildPurchaseProgress(progress?: SavedBuildPurchaseProgress) {
    if (!shareId) return;
    setSavedBuilds((current) => current.map((item) => {
      if (item.id !== shareId) return item;
      const { purchaseProgress: _previousProgress, ...withoutProgress } = item;
      return progress ? { ...withoutProgress, purchaseProgress: progress } : withoutProgress;
    }));
  }

  function updateCurrentSavedBuildPurchasePriceHistory(history?: SavedBuildPurchasePriceHistory) {
    if (!shareId) return;
    setSavedBuilds((current) => current.map((item) => {
      if (item.id !== shareId) return item;
      const { purchasePriceHistory: _previousHistory, ...withoutHistory } = item;
      return history ? { ...withoutHistory, purchasePriceHistory: history } : withoutHistory;
    }));
  }

  function isCatalogWatchEntryWatched(target: Pick<CatalogWatchEntry, "kind" | "itemId">) {
    try {
      return catalogWatchlistContains(catalogWatchlistFromJson(safeLocalStorage.getItem(CATALOG_WATCHLIST_STORAGE_KEY)), target);
    } catch {
      return false;
    }
  }

  function watchCatalogEntry(target: PurchaseListWatchTarget, targetPriceWon?: number) {
    try {
      if (targetPriceWon !== undefined && !isKnownPrice(targetPriceWon)) {
        setToast("목표가는 1원 이상의 숫자로 입력해 주세요.");
        return false;
      }
      const current = catalogWatchlistFromJson(safeLocalStorage.getItem(CATALOG_WATCHLIST_STORAGE_KEY));
      const alreadyWatched = catalogWatchlistContains(current, target);
      const next = addCatalogWatchEntry(current, {
        ...target,
        addedAt: new Date().toISOString(),
        ...(targetPriceWon !== undefined ? { targetPriceWon } : {})
      });
      safeLocalStorage.setItem(CATALOG_WATCHLIST_STORAGE_KEY, catalogWatchlistToJson(next));
      if (!alreadyWatched) trackUsageEvent("watchlist_add", { kind: target.kind });
      setToast(alreadyWatched
        ? (targetPriceWon !== undefined ? "가격 추적 중인 부품의 목표가를 갱신했습니다." : "이미 가격 추적 중인 부품입니다. 가격 추적 화면에서 목표가를 설정할 수 있습니다.")
        : "가격 추적에 등록했습니다. 가격 추적 화면에서 목표가와 알림 조건을 설정할 수 있습니다.");
      return true;
    } catch {
      setToast("가격 추적 목록에 부품을 등록하지 못했습니다.");
      return false;
    }
  }

  function watchAccessory(item: AccessoryItem) {
    return watchCatalogEntry({ itemId: item.id, itemName: item.name, category: item.category, kind: "accessory" });
  }

  async function addAccessory(item: AccessoryItem) {
    flyToQuoteFrom(document.activeElement);
    rememberAccessories([item]);
    const nextBuild = addAccessoryToBuild(build, item.id, defaultAccessoryTargetPartId(build, item, partMap), defaultAccessoryTargetAccessoryId(build, item, accessoryMap));
    if (view === "result") {
      const checked = await checkBuild(nextBuild);
      if (!checked) return;
      setToast(`${eul(item.name)} 견적에 추가하고 호환 결과를 새로 확인했어요.`);
      return;
    }
    setBuild(nextBuild);
    setToast(`${eul(item.name)} 견적에 추가했습니다.`);
  }

  async function changeAccessoryQuantity(index: number, quantity: number) {
    const nextBuild = updateAccessoryQuantity(build, index, quantity);
    setBuild(nextBuild);
    if (view === "result") await checkBuild(nextBuild);
  }

  async function changeAccessoryTarget(index: number, targetPartId: string | undefined) {
    const nextBuild = updateAccessoryTarget(build, index, targetPartId);
    setBuild(nextBuild);
    if (view === "result") await checkBuild(nextBuild);
  }

  async function changeAccessoryHubTarget(index: number, targetAccessoryId: string | undefined) {
    const nextBuild = updateAccessoryHubTarget(build, index, targetAccessoryId);
    setBuild(nextBuild);
    if (view === "result") await checkBuild(nextBuild);
  }

  async function changeRgbControllerTarget(targetAccessoryId: string | undefined) {
    const nextBuild = updateRgbControllerTarget(build, targetAccessoryId);
    setBuild(nextBuild);
    if (view === "result") await checkBuild(nextBuild);
  }

  async function removeAccessory(index: number) {
    const nextBuild = removeAccessoryFromBuild(build, index);
    setBuild(nextBuild);
    if (view === "result") await checkBuild(nextBuild);
  }

  function loadDemoBuild(nextBuild: BuildSelection, message: string) {
    scenarioRequestSequenceRef.current += 1;
    setPicker(null);
    setCandidateScenarioComparison(null);
    setScenarioPreview(null);
    setUpgradeBundleScenarioPreview(null);
    setPendingBuildChange(null);
    setBuild(nextBuild);
    setResult(null);
    setBuildChangeResultComparison(null);
    setSavedCheckHistory(null);
    setCheckedInputFingerprint(null);
    setCheckError(null);
    navigate("/build", "editor");
    setToast(message);
  }

  const resultViewDependencies: ResultViewDependencies = {
    RequestErrorNotice,
    LazyResultQuickNav,
    LazySavedBuildRecheckDiffPanel,
    LazyPurchaseReadinessPanel,
    LazyBuildActionCenterPanel,
    LazyAssemblyPlanPanel,
    LazyUpgradeBundleScenarioPreviewPanel,
    LazyPurchaseChecklistPanel,
    LazyAssemblyVerificationPanel,
    LazyRecommendationSearchNotice,
    LazyBuildResourceSummaryPanel,
    LazyBuildConnectivityPanel,
    LazyGpuFitSummaryPanel,
    LazyPurchaseListPanel,
    LazyUpgradeBundlePanel,
    LazyAccessoryCartPanel,
    ResultFindingCard,
    BuildPriceSummaryPanel,
    RecommendationControls,
    ChangeHistoryPanel,
    AccessoryVisual,
    PartEvidence,
    CategoryIcon,
    purchaseListRowsFor,
    selectionList,
    accessorySelections,
    unknownPriceItemsFor,
    buildPriceSnapshotFor,
    upgradeBundlesFromPayload,
    formatWon,
    formatPriceDelta,
    formatSignedPercent,
    formatSpecValue,
    partSummary,
    similarityEvidenceText,
    suggestionSpecRows,
    resultFindingFilterFromSearch,
    resultSectionFromHash,
    resultSectionTargetIds,
    resultViewUrlFor,
    findingFilterCounts,
    filteredFindingsFor,
    FINDING_FILTERS,
    RULE_GUIDES,
    CATEGORY_LABELS,
    LISTING_TYPE_LABELS,
    PART_CATEGORIES
  };

  const routeHasUpgradeEntry = new URLSearchParams(window.location.search).get("entry") === "upgrade";
  const upgradeEntry = view === "editor" && routeHasUpgradeEntry;
  const activeSavedBuild = shareId ? savedBuilds.find((saved) => saved.id === shareId) : undefined;
  const activeSavedBuildParent = activeSavedBuild?.derivedFromBuildId ? savedBuilds.find((saved) => saved.id === activeSavedBuild.derivedFromBuildId) : undefined;
  const savedVersionContext = activeSavedBuild?.versionNumber !== undefined
    ? {
        versionNumber: activeSavedBuild.versionNumber,
        ...(activeSavedBuild.derivedFromBuildId ? { derivedFromBuildId: activeSavedBuild.derivedFromBuildId } : {}),
        ...(activeSavedBuild.versionGroupId ? { versionGroupId: activeSavedBuild.versionGroupId } : {}),
        ...(activeSavedBuildParent ? {
          parentName: activeSavedBuildParent.name,
          delta: savedBuildVersionDeltaFor(activeSavedBuildParent, activeSavedBuild),
          selectionChanges: buildTransferDiffFor(
            activeSavedBuildParent.selection,
            activeSavedBuildParent.recommendationPreferences ?? recommendationPreferences,
            activeSavedBuild.selection,
            activeSavedBuild.recommendationPreferences ?? recommendationPreferences,
            { partName: (partId) => partMap.get(partId)?.name, accessoryName: (accessoryId) => accessoryMap.get(accessoryId)?.name }
          ).rows.slice(0, 4)
        } : {})
      }
    : undefined;
  const content = view === "home" ? (
    <Suspense fallback={<div className="home-page home-page-loading" role="status"><FiLoader className="spin" /> 홈 화면을 불러오는 중...</div>}>
      <LazyHomeView
      onOpenCategory={(category) => navigate(`/catalog?category=${category}`, "catalog")}
      meta={meta}
      build={build}
      result={result}
      resultIsStale={resultIsStale}
      partMap={partMap}
      partsLoading={buildPartsLoading}
      accessoryMap={accessoryMap}
      budgetLadderShares={budgetLadderShares}
      alternativeComparisonShares={alternativeComparisonShares}
      savedBuildVersionShares={savedBuildVersionShares}
      alertItems={homeAlertItems}
      alertUnreadCount={homeUnreadAlertCount}
      hasBuildAlerts={homeHasBuildAlerts}
      hasWatchlistAlerts={homeHasWatchlistAlerts}
      savedBuilds={savedBuilds}
      savedBuildMonitorAlerts={savedBuildMonitorAlerts}
      onJourneyAction={handleJourneyAction}
      onOpenSavedBuild={(saved) => void openSavedBuild(saved)}
      onStart={() => navigate("/build", "editor")}
      onGuidedStart={() => navigate("/start", "start")}
      onGenerate={() => openGenerator()}
      onDemo={() => loadDemoBuild(demoBuild(), "문제가 있는 예시 견적을 불러왔습니다. 호환성 오류와 대체 부품을 확인해 보세요.")}
      onCompatibleDemo={() => loadDemoBuild(compatibleDemoBuild(), "문제 없는 예시 견적을 불러왔습니다. 업그레이드 부품과 조합 비교를 확인해 보세요.")}
      onResume={() => navigate("/build", "editor")}
      onOpenResult={() => navigate("/result", "result")}
      onOpenHistory={() => navigate("/history", "history")}
      onOpenWatchlist={() => navigate("/watchlist", "pricewatchlist")}
      onCopyBudgetLadderShare={copyBudgetLadderShare}
      onRemoveBudgetLadderShare={forgetBudgetLadderShare}
      onToastBudgetLadderShare={setToast}
      onCopyAlternativeComparisonShare={copyAlternativeComparisonShare}
      onRemoveAlternativeComparisonShare={forgetAlternativeComparisonShare}
      onRevokeAlternativeComparisonShare={async (entry) => ownerCredentialAvailable("comparison", entry.id, entry) ? revokeAlternativeComparison({ id: entry.id, url: entry.url, ...(entry.ownerToken ? { ownerToken: entry.ownerToken } : {}), ...(entry.owned ? { owned: true } : {}) }) : false}
      onToastAlternativeComparisonShare={setToast}
      onCopySavedBuildVersionShare={copySavedBuildVersionShare}
      onRemoveSavedBuildVersionShare={forgetSavedBuildVersionShare}
      onRevokeSavedBuildVersionShare={revokeSavedBuildVersionShare}
      onToastSavedBuildVersionShare={setToast}
      onToast={setToast}
      />
    </Suspense>
  ) : view === "start" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>시작 화면을 불러오는 중...</span></div>}>
      <LazyQuoteOnboardingView
        onFinish={(query) => { setActiveSample(null); navigate(`/recommend?${query}`, "generator"); }}
        onFinishSample={finishOnboardingWithSample}
        onUpgrade={() => { navigate("/build?entry=upgrade", "editor"); setToast("업그레이드할 부품을 선택한 뒤 호환 결과를 확인하세요."); }}
        onSkip={() => navigate("/", "home")}
        onHome={() => navigate("/", "home")}
        floors={meta?.recommendationFloorWon}
      />
    </Suspense>
  ) : view === "generator" || view === "editor" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>견적 화면을 불러오는 중...</span></div>}><LazyBuildWorkspaceView
      sample={activeSample && samplePayload ? { payload: samplePayload, context: activeSample, onChangeSample: (sampleId) => void applySampleBuild({ ...activeSample, sampleId }) } : undefined}
      generator={{
        initialProfile: recommendationPreferences.profile,
        draft: generatorDraft,
        variants: generatorVariants,
        budgetLadder: generatorBudgetLadder,
        requestError: generatorError,
        requestErrorId: generatorRequestId,
        diagnostics: generatorDiagnostics,
        recoveryOptions: generatorRecoveryOptions,
        loading: generating,
        onGenerate: generateDraft,
        onAdjustDraft: (request) => generateDraft(request, true),
        onGenerateVariants: generateDraftVariants,
        onGenerateBudgetLadder: generateDraftBudgetLadder,
        onApply: applyGeneratedDraft,
        onSave: (draft) => void saveGeneratedDraft(draft),
        onToast: setToast,
        onBudgetLadderShareSaved: rememberBudgetLadderShare,
        onBudgetLadderShareRevoked: forgetBudgetLadderShare,
        onEditPresetInOnboarding: openGeneratorPresetInOnboarding
      }}
      activeDraft={currentGeneratedDraft}
      conditionsInitiallyOpen={view === "generator"}
      onAdjustActiveDraft={adjustGeneratedDraft}
      onSaveDraft={(draft) => void saveGeneratedDraft(draft)}
      cpuGpuBalance={result && !resultIsStale ? result.analysis?.cpuGpuBalance : undefined}
      build={build}
      setBuild={setBuild}
      partMap={partMap}
      accessoryMap={accessoryMap}
      meta={meta}
      checking={checking}
      checkError={checkError}
      hasLastResult={Boolean(result)}
      upgradeEntry={upgradeEntry}
      recommendationPreferences={recommendationPreferences}
      changeHistory={changeHistory}
      onRecommendationPreferencesChange={setRecommendationPreferences}
      onRestoreChange={(entry) => void restoreBuildHistory(entry)}
      onOpenPicker={(category) => { trackUsageEvent("part_picker_open", { category, via: "editor" }); setPicker({ category }); }}
      onChangeAccessoryQuantity={(index, quantity) => void changeAccessoryQuantity(index, quantity)}
      onChangeAccessoryTarget={(index, targetPartId) => void changeAccessoryTarget(index, targetPartId)}
      onChangeAccessoryHubTarget={(index, targetAccessoryId) => void changeAccessoryHubTarget(index, targetAccessoryId)}
      onChangeRgbController={(targetAccessoryId) => void changeRgbControllerTarget(targetAccessoryId)}
      onRemoveAccessory={(index) => void removeAccessory(index)}
      onCheck={() => void checkBuild()}
      onExportBuild={exportBuildDraft}
      onImportBuild={importBuildDraft}
      onToast={setToast}
      onRefreshCatalogItem={(target) => void refreshCatalogItem(target)}
      onRefreshAllCatalogItems={(targets) => void refreshAllCatalogItems(targets)}
      refreshingPartId={refreshingPartId}
      onReset={() => {
        checkRequestSequenceRef.current += 1;
        setBuild(emptyBuild());
        setActiveSample(null);
        setResult(null);
        setBuildChangeResultComparison(null);
        setSavedCheckHistory(null);
        setCheckedInputFingerprint(null);
        setCheckError(null);
        setToast("견적을 초기화했습니다.");
      }}
      onBack={() => navigate("/", "home")}
    /></Suspense>
  ) : view === "catalog" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>부품 카탈로그를 불러오는 중...</span></div>}><LazyCatalogView meta={meta} build={build} partMap={partMap} profile={recommendationPreferences.profile} gamingResolution={recommendationPreferences.gamingResolution} gamingRefreshRate={recommendationPreferences.gamingRefreshRate} onAddPart={addCatalogPart} onCompareParts={compareCatalogScenarios} compareReady={Boolean(result && !resultIsStale)} onOpenBuild={() => navigate("/build", "editor")} onOpenAccessories={(query) => navigate(query?.trim() ? `/accessories?q=${encodeURIComponent(query.trim())}` : "/accessories", "accessories")} onShareComparison={shareAlternativeComparison} onRevokeComparison={revokeAlternativeComparison} onToast={setToast} onBack={() => navigate("/", "home")} /></Suspense>
  ) : view === "accessories" ? (
    <Suspense fallback={<div className="accessory-page accessory-page-loading" role="status"><FiLoader className="spin" /> 주변 부품 카탈로그를 불러오는 중...</div>}><LazyAccessoryView meta={meta} accessoryItems={accessoryItems} selectedAccessories={accessorySelections(build)} onAddAccessory={(item) => void addAccessory(item)} onOpenBuild={() => navigate("/build", "editor")} onBack={() => navigate("/", "home")} onToast={setToast} formatWon={formatWon} AccessoryVisual={AccessoryVisual} /></Suspense>
  ) : view === "pricewatchlist" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>가격 추적 화면을 불러오는 중...</span></div>}><PriceWatchlistView onBack={() => navigate("/", "home")} onToast={setToast} /></Suspense>
  ) : view === "budget" ? (
    <Suspense fallback={<div className="shared-budget-ladder-state"><FiLoader className="spin" /> 공유 예산 비교 화면을 불러오는 중...</div>}><LazySharedBudgetLadderView onBack={() => navigate("/", "home")} onToast={setToast} onApplyDraft={applyGeneratedDraft} onApplyMergedSelection={applyMergedGeneratedSelection} onPreviewMergedSelection={previewMergedGeneratedSelection} onBudgetLadderShareSaved={rememberBudgetLadderShare} onBudgetLadderShareRevoked={forgetBudgetLadderShare} /></Suspense>
  ) : view === "generator-variants" ? (
    <Suspense fallback={<div className="shared-generator-variants-state"><FiLoader className="spin" /> 공유 자동 구성 비교 화면을 불러오는 중...</div>}><LazySharedGeneratorVariantsView onBack={() => navigate("/", "home")} onToast={setToast} /></Suspense>
  ) : view === "version-comparison" ? (
    <Suspense fallback={<div className="shared-version-comparison-state"><FiLoader className="spin" /> 공유 견적 버전 비교 화면을 불러오는 중...</div>}><LazySharedSavedBuildVersionView onBack={() => navigate("/", "home")} onToast={setToast} /></Suspense>
  ) : view === "comparison" ? (
    <Suspense fallback={<div className="shared-comparison-state"><FiLoader className="spin" /> 공유 부품 비교 화면을 불러오는 중...</div>}><LazySharedAlternativeComparisonView onBack={() => navigate("/", "home")} onToast={setToast} /></Suspense>
  ) : view === "watchlist" ? (
    <Suspense fallback={<div className="shared-watchlist-state"><FiLoader className="spin" /> 공유 가격 추적 목록을 불러오는 중...</div>}><LazySharedWatchlistView onBack={() => navigate("/", "home")} onImport={importSavedWatchlist} /></Suspense>
  ) : view === "admin" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>데이터 센터를 불러오는 중...</span></div>}><AdminView
      meta={meta}
      onMetaRefresh={refreshMeta}
      onToast={setToast}
      onNavigate={(path) => navigate(path, "admin")}
    /></Suspense>
  ) : view === "history" ? (
    <Suspense fallback={<div className="shared-build-state"><FiLoader className="spin" /><span>저장된 견적을 불러오는 중...</span></div>}><LazyHistoryView
      builds={savedBuilds}
      currentBuild={build}
      currentPreferences={recommendationPreferences}
      partMap={partMap}
      accessoryMap={accessoryMap}
      monitorAlerts={savedBuildMonitorAlerts}
      onMonitorAlertsChange={setSavedBuildMonitorAlerts}
      browserNotificationPermission={browserNotificationPermission}
      browserNotificationEnabled={browserNotificationEnabled}
      onRequestBrowserNotifications={requestBrowserNotifications}
      onBrowserNotificationsEnabledChange={setBrowserNotificationEnabled}
      onBack={() => navigate("/", "home")}
      onOpen={(saved, focus) => void openSavedBuild(saved, focus)}
      onRefreshSavedBuilds={refreshSavedBuildsForBrowser}
      onStart={() => navigate("/build", "editor")}
      onRevoke={(id) => void revokeSavedBuildById(id)}
      revokingShare={revokingShare}
      onEditMetadata={requestEditSavedBuildMetadata}
      onRecordCheck={(id) => void recordSavedBuildCheck(id)}
      recordingCheckId={recordingCheckId}
      openingBuildId={openingSavedBuildId}
      onShareVersionComparison={shareSavedBuildVersionComparison}
      onSaveVersion={(saved) => {
        if (!readSavedBuildOwnerToken(saved.id) && !hasOwnerSessionResource("build", saved.id)) {
          setToast("현재 기준 새 버전을 저장하려면 이 브라우저의 견적 소유권이 필요합니다.");
          return;
        }
        requestSaveBuild({ build: saved.selection, preferences: saved.recommendationPreferences ?? recommendationPreferences, label: `${saved.name} / 현재 기준 새 버전`, parentBuildId: saved.id, ...(saved.origin ? { origin: saved.origin } : {}) });
      }}
      onOpenRecoverOwnership={(saved) => setRecoverOwnershipTarget(saved ? { id: saved.id, name: saved.name } : "open")}
      onIssueRecoveryCode={(saved) => void issueRecoveryCodeFor(saved)}
      onToggleMyPc={(saved) => toggleMyPcFor(saved)}
      myPcBusyId={myPcBusyId}
      recoveryCodeBusy={recoveryCodeBusy}
      onToast={setToast}
    /></Suspense>
  ) : shareLoading ? (
    <div className="shared-build-state"><FiLoader className="spin" /><span>공유 견적을 불러오는 중...</span></div>
  ) : shareLoadError ? (
    <SharedBuildErrorView message={shareLoadError} onRetry={() => setShareLoadRetryNonce((current) => current + 1)} onBack={() => navigate("/", "home")} />
      ) : (
    <LazyResultView
      generatedDraft={currentGeneratedDraft}
      onAdjustGenerated={adjustGeneratedDraft}
      generatedAdjusting={generating}
      dependencies={resultViewDependencies}
      build={build}
      result={result}
      savedCheckHistory={savedCheckHistory}
      resultIsStale={resultIsStale}
      partMap={partMap}
      accessoryMap={accessoryMap}
      shareId={shareId}
      shareExpiresAt={shareExpiresAt}
      decisionNote={shareId ? savedBuilds.find((saved) => saved.id === shareId)?.decisionNote : undefined}
      origin={shareId ? savedBuilds.find((saved) => saved.id === shareId)?.origin ?? currentBuildOrigin ?? undefined : currentBuildOrigin ?? undefined}
      savedVersionContext={savedVersionContext}
      onOpenHistory={() => navigate("/history", "history")}
      shareOwnerToken={shareOwnerToken}
      shareOwnerTokenAvailable={Boolean(shareOwnerToken) || shareOwnerManaged}
      recordingSavedCheck={Boolean(shareId && recordingCheckId === shareId)}
      revokingShare={revokingShare}
      checking={checking}
      checkError={checkError}
      scenarioPreview={scenarioPreview}
      buildChangeResultComparison={buildChangeResultComparison}
      onCopyBuildChangeResultComparison={() => void copyBuildChangeResultComparison()}
      onDownloadBuildChangeResultComparison={downloadBuildChangeResultComparison}
      onSaveBuildChangeResultAsDecisionNote={saveBuildChangeResultAsDecisionNote}
      purchaseChecklistKey={currentInputFingerprint}
      upgradeBundleScenarioPreview={upgradeBundleScenarioPreview}
      onPreviewSuggestion={(category, part, quantity, affectedPartIds, evidence) => void previewSuggestion(category, part, quantity, affectedPartIds, evidence)}
      onCompareSuggestions={(suggestions, affectedPartIds) => compareSuggestionScenarios(suggestions, affectedPartIds)}
      onPreviewUpgradeBundle={(bundle) => void previewUpgradeBundle(bundle)}
      onDismissUpgradeBundleScenarioPreview={() => { scenarioRequestSequenceRef.current += 1; setUpgradeBundleScenarioPreview(null); }}
      onDismissScenarioPreview={() => { scenarioRequestSequenceRef.current += 1; setScenarioPreview(null); }}
      onDismissBuildChangeResultComparison={() => setBuildChangeResultComparison(null)}
      onEdit={() => navigate(routeHasUpgradeEntry ? "/build?entry=upgrade" : "/build", "editor")}
      onEditGamingConditions={editCurrentGamingConditions}
      upgradeEntry={view === "result" && routeHasUpgradeEntry}
      onCloneSharedBuild={cloneSharedBuildToDraft}
      onStartNew={() => navigate("/start", "start")}
      savedBuildCount={savedBuilds.length}
      onOpenWatchlist={() => navigate("/watchlist", "pricewatchlist")}
      onBack={() => navigate("/", "home")}
      onCheck={() => void checkBuild()}
      initialFindingRuleId={pendingResultFindingRuleId}
      onInitialFindingFocus={() => setPendingResultFindingRuleId(null)}
      onRecordSavedCheck={shareId && (shareOwnerToken || shareOwnerManaged) ? () => void recordSavedBuildCheck(shareId) : undefined}
      onAssemblyVerificationSynced={(saved) => { setSavedBuilds((current) => current.map((item) => item.id === saved.id ? saved : item)); if (shareId === saved.id) setSavedCheckHistory(saved.checkHistory ?? (saved.checkSnapshot ? [saved.checkSnapshot] : null)); setToast("조립 확인 기록을 저장한 견적에 추가했습니다."); }}
      onPurchaseProgressSynced={updateCurrentSavedBuildPurchaseProgress}
      onPurchasePriceHistorySynced={updateCurrentSavedBuildPurchasePriceHistory}
      onWatchEntry={watchCatalogEntry}
      isWatchedEntry={isCatalogWatchEntryWatched}
      onRevokeShare={() => void revokeSharedBuild()}
      onSave={requestSaveBuild}
      onCopyResultLink={() => void copyResultLink()}
      onCopyReport={() => void copyCompatibilityReport()}
      onDownloadReport={downloadCompatibilityReport}
      catalogRefreshReport={catalogRefreshReport}
      catalogRefreshAllowed={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true}
      onRefreshCatalogItem={(target) => void refreshCatalogItem(target)}
      onRefreshAll={(targets) => void refreshAllCatalogItems(targets)}
      refreshingPartId={refreshingPartId}
      onOpenPicker={(category, findingRuleId, findingTitle, affectedPartIds) => { trackUsageEvent("part_picker_open", { category, via: "result" }); setPicker({ category, findingRuleId: findingRuleId?.replace(/^precision:/, ""), findingTitle, affectedPartIds, ...(findingRuleId?.startsWith("precision:") ? { initialCandidateMode: "precision" as const } : {}) }); }}
      onApplySuggestion={(category, part, quantity, affectedPartIds, evidence) => void applySuggestion(category, part, quantity, affectedPartIds, evidence)}
      onAdjustPart={adjustPart}
      adjustingPartKey={adjustingPartKey}
      onApplyUpgradeBundle={(bundle) => void applyUpgradeBundle(bundle)}
      onApplyRepairPlan={(plan) => void applyRepairPlan(plan)}
      onSavePlan={(nextBuild, nextPreferences, label, parentBuildId) => requestSaveBuild({ build: nextBuild, preferences: nextPreferences, label, ...(parentBuildId ? { parentBuildId } : {}) })}
          onCopyPurchaseList={(checkedIds?: ReadonlySet<string>, rows?: PurchaseListRow[], itemStates?: ReadonlyArray<PurchaseListItemStatus>) => void copyPurchaseList(checkedIds, rows, itemStates)}
      onDownloadPurchaseList={downloadPurchaseList}
      onOpenCatalogItem={openPurchaseListItem}
      changeHistory={changeHistory}
      onRestoreChange={(entry) => void restoreBuildHistory(entry)}
      onAddAccessory={addAccessory}
      onChangeAccessoryQuantity={(index, quantity) => void changeAccessoryQuantity(index, quantity)}
      onChangeAccessoryTarget={(index, targetPartId) => void changeAccessoryTarget(index, targetPartId)}
      onChangeAccessoryHubTarget={(index, targetAccessoryId) => void changeAccessoryHubTarget(index, targetAccessoryId)}
      onChangeRgbController={(targetAccessoryId) => void changeRgbControllerTarget(targetAccessoryId)}
      onRemoveAccessory={(index) => void removeAccessory(index)}
      onToast={setToast}
      onShareComparison={shareAlternativeComparison}
      onRevokeComparison={revokeAlternativeComparison}
      recommendationPreferences={recommendationPreferences}
      onRecommendationPreferencesChange={setRecommendationPreferences}
      onRecommendationPreferencesCommit={(next) => { setRecommendationPreferences(next); void checkBuild(build, next); }}
    />
  );

  const localStorageNotice = localStorageHealth.persistence !== "persistent"
    ? <section className="storage-health-notice" data-testid="storage-health-notice" role="status" aria-label="기기 저장 상태">
        <strong>{localStorageHealth.reason === "quota" ? "브라우저 저장 공간이 부족합니다." : "브라우저 저장소를 사용할 수 없습니다."}</strong>
        <span>현재 탭에서 변경사항을 계속 사용할 수 있지만, 탭이나 앱을 닫으면 이번 세션에서 바뀐 내용이 사라질 수 있습니다.</span>
      </section>
    : null;
  const draftOverwriteNotice = draftOverwriteBlocked
    ? <section className="draft-recovery-notice" data-testid="draft-recovery-notice" role="alert" aria-label="이전 견적 복구 안내">
        <div><strong>이전 견적 원본을 안전하게 백업하지 못했습니다.</strong><span>원본을 덮어쓰지 않도록 자동 저장을 멈췄습니다. 먼저 원본 JSON을 내려받아 보관해 주세요.</span></div>
        <div className="draft-recovery-actions">
          <button className="button button-secondary" type="button" onClick={exportDamagedBuildDraft} disabled={!draftOverwriteRaw}>이전 견적 내보내기</button>
          <button className="button button-light" type="button" onClick={continueAfterDamagedDraftExport} disabled={!draftOverwriteExported}>원본을 내보냈고 새 견적으로 계속</button>
        </div>
      </section>
    : null;
  const BuildChangeDialog = buildChangeDialogComponent;
  return (
    <div className="app-shell" data-route-key={locationKey}>
      <a className="skip-to-content" href="#main-content">본문으로 건너뛰기</a>
      <Suspense fallback={<AppHeaderLoadingFallback />}><LazyAppHeader showAdmin={meta?.adminAuthEnabled === false || meta?.adminSessionAuthenticated === true || view === "admin"} view={view} networkOnline={networkOnline} apiStatus={apiStatusDetails} bootstrapLoading={bootstrapLoading} bootstrapErrorCount={bootstrapIssues.length} savedBuildUnreadAlertCount={savedBuildUnreadAlertCount} catalogRefreshProgress={catalogRefreshProgress} onHome={() => navigate("/", "home")} onBuild={() => navigate("/build", "editor")} onCatalog={() => navigate("/catalog", "catalog")} onAccessories={() => navigate("/accessories", "accessories")} onAdmin={() => navigate("/admin", "admin")} /></Suspense>
      {localStorageNotice}
      {draftOverwriteNotice}
      <main className="page-container" id="main-content" tabIndex={-1}>{(incomingDraft || incomingPreferences) && <DraftSyncNotice build={incomingDraft ?? undefined} preferences={incomingPreferences ?? undefined} onApply={() => { skipNextHistoryRef.current = true; if (incomingDraft) setBuild(incomingDraft); if (incomingPreferences) setRecommendationPreferences(incomingPreferences); setResult(null); setCheckedInputFingerprint(null); setChangeHistory([]); setIncomingDraft(null); setIncomingPreferences(null); setToast("다른 탭에서 바뀐 견적을 불러왔어요. 호환 결과를 새로 확인해 주세요."); }} onDismiss={() => { setIncomingDraft(null); setIncomingPreferences(null); }} />}{(bootstrapIssues.length > 0 || !networkOnline || apiStatusDetails.status === "offline" || apiStatusDetails.status === "degraded") ? <BootstrapNotice issues={bootstrapIssues} online={networkOnline} apiStatus={apiStatusDetails} onRetry={(resource) => setBootstrapRetryRequest((current) => ({ resource, nonce: current.nonce + 1 }))} onRetryAll={() => setBootstrapRetryRequest((current) => ({ resource: null, nonce: current.nonce + 1 }))} retryingResource={bootstrapLoading ? bootstrapRetryRequest.resource : null} retryingAll={bootstrapLoading && bootstrapRetryRequest.resource === null} /> : null}<div className={`route-stage route-stage-${view}`} key={view === "generator" ? "editor" : view}>{content}</div></main>
      {candidateScenarioComparison && result && <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="candidate-scenario-dialog candidate-scenario-dialog-loading" role="dialog" aria-modal="true" aria-label="부품 미리 비교 불러오는 중"><FiLoader className="spin" /> 선택한 부품을 전체 구성에 적용하는 중...</section></div>}><LazyCandidateScenarioComparisonPanel state={candidateScenarioComparison} currentResult={result} onApply={applyCandidateScenario} onSave={saveCandidateScenario} onRetry={(itemId) => void retryCandidateScenario(itemId)} onClose={() => { scenarioRequestSequenceRef.current += 1; setCandidateScenarioComparison(null); }} onShareComparison={shareAlternativeComparison} onRevokeComparison={revokeAlternativeComparison} onToast={setToast} formatWon={formatWon} /></Suspense>}
      {picker && (
        <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="save-build-dialog" role="status" aria-label="부품 선택기를 불러오는 중"><FiLoader className="spin" /></section></div>}>
          <PartPicker
            key={`editor-${picker.category}-${picker.findingRuleId ?? "catalog"}`}
            category={picker.category}
            build={build}
            partMap={partMap}
            profile={recommendationPreferences.profile}
            recommendationListingPolicy={recommendationPreferences.listingPolicy}
            gamingResolution={recommendationPreferences.gamingResolution}
            gamingRefreshRate={recommendationPreferences.gamingRefreshRate}
            benchmarkCoverage={meta?.benchmarkCoverage}
            brandOptions={[...(meta?.catalogBrandCounts?.[picker.category] ?? [])]}
            findingRuleId={picker.findingRuleId}
            findingTitle={picker.findingTitle}
            initialCandidateMode={picker.initialCandidateMode}
            affectedPartIds={picker.affectedPartIds}
            selected={selectionList(build, picker.category)}
            onClose={() => setPicker(null)}
            onSelect={selectPickerPart}
            onToast={setToast}
            onShareComparison={shareAlternativeComparison}
            onRevokeComparison={revokeAlternativeComparison}
            onPreview={view === "result" && result && !resultIsStale ? previewSuggestion : undefined}
            onCompareScenarios={view === "result" && result && !resultIsStale ? comparePickerScenarios : undefined}
            partSummary={partSummary}
            formatWon={formatWon}
            formatSpecValue={formatSpecValue}
            similarityEvidenceText={similarityEvidenceText}
            PartVisual={PartVisual}
            PartEvidence={PartEvidence}
          />
        </Suspense>
      )}
      {saveDialogOpen && <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="save-build-dialog" role="status"><FiLoader className="spin" /></section></div>}><LazySaveBuildDialog name={saveName} decisionNote={saveDecisionNote} targetLabel={saveBuildTarget?.label} targetKind={saveBuildTarget?.kind} saving={saving} expiryDays={saveExpiryDays} onChange={setSaveName} onDecisionNoteChange={setSaveDecisionNote} onExpiryChange={setSaveExpiryDays} onClose={() => { setSaveDialogOpen(false); setSaveBuildTarget(null); }} onSubmit={() => void saveBuild()} /></Suspense>}
      {recoveryCodeNotice && <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="save-build-dialog" role="status"><FiLoader className="spin" /></section></div>}><LazyRecoveryCodeDialog code={recoveryCodeNotice.code} buildName={recoveryCodeNotice.buildName} onClose={() => setRecoveryCodeNotice(null)} /></Suspense>}
      {recoverOwnershipTarget !== null && <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="save-build-dialog" role="status"><FiLoader className="spin" /></section></div>}><LazyRecoverOwnershipDialog target={recoverOwnershipTarget === "open" ? null : recoverOwnershipTarget} onClose={() => setRecoverOwnershipTarget(null)} onToast={setToast} onRecovered={savedBuildOwnershipRecovered} /></Suspense>}
      {metadataEditTarget && <Suspense fallback={<div className="modal-backdrop" role="presentation"><section className="save-build-dialog" role="status"><FiLoader className="spin" /></section></div>}><LazyEditSavedBuildMetadataDialog name={metadataEditName} decisionNote={metadataEditDecisionNote} saving={metadataSaving} onChange={setMetadataEditName} onDecisionNoteChange={setMetadataEditDecisionNote} onClose={() => { metadataMutationRequestRef.current += 1; setMetadataEditTarget(null); }} onSubmit={() => void updateSavedBuildMetadata()} /></Suspense>}
      {buildImportPreview && <BuildImportPreviewDialog envelope={buildImportPreview} currentBuild={build} currentPreferences={recommendationPreferences} partMap={partMap} accessoryMap={accessoryMap} onClose={() => setBuildImportPreview(null)} onConfirm={applyImportedBuild} />}
      {pendingBuildChange && (BuildChangeDialog ? <BuildChangeDialog change={pendingBuildChange} checking={checking} onClose={() => setPendingBuildChange(null)} onConfirm={() => void confirmBuildChange()} formatPriceDelta={formatPriceDelta} /> : <div className="modal-backdrop" role="presentation"><section className="shared-build-state" role="status" data-testid="build-change-dialog-loading"><FiLoader className="spin" /> 변경 미리보기를 준비하는 중...</section></div>)}
      {toast && <div className="toast" role="status"><span>{toast}</span><button className="toast-dismiss" type="button" aria-label="알림 닫기" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}

function SharedBuildErrorView({ message, onRetry, onBack }: { message: string; onRetry: () => void; onBack: () => void }) {
  return <div className="shared-build-page"><div className="workspace-heading"><div><button className="back-link" type="button" onClick={onBack}><FiArrowLeft /> 홈으로</button><h1>공유 견적을 열 수 없습니다.</h1><p>링크가 만료되었거나 공유 견적을 불러오지 못했습니다.</p></div><span className="admin-badge"><FiShare2 /> 공유 링크</span></div><div className="shared-build-state error" role="alert"><FiXCircle /><div><strong>{message}</strong><p>공유 링크의 상태를 다시 확인한 뒤 재시도해 주세요.</p></div><div className="shared-build-actions"><button className="button button-secondary" type="button" onClick={onRetry}><FiRefreshCw /> 다시 시도</button><button className="button button-light" type="button" onClick={onBack}>홈으로</button></div></div></div>;
}

function BuildImportPreviewDialog({ envelope, currentBuild, currentPreferences, partMap, accessoryMap, onClose, onConfirm }: { envelope: BuildTransferEnvelope; currentBuild: BuildSelection; currentPreferences: RecommendationPreferences; partMap: Map<string, Part>; accessoryMap: Map<string, AccessoryItem>; onClose: () => void; onConfirm: (envelope: BuildTransferEnvelope) => void }) {
  useModalAccessibility({ onClose, selector: '[aria-labelledby="build-import-preview-title"]' });
  const preflight = buildPreflightFor(envelope.selection, partMap, accessoryMap);
  const diff = buildTransferDiffFor(currentBuild, currentPreferences, envelope.selection, envelope.recommendationPreferences, { partName: (partId) => partMap.get(partId)?.name, accessoryName: (accessoryId) => accessoryMap.get(accessoryId)?.name });
  const statusLabel: Record<BuildPreflight["status"], string> = { ready: "가져올 수 있어요", needs_selection: "필수 부품을 선택해 주세요", needs_data_review: "부품 정보가 부족해요" };
  const selectedCoreCategories = PART_CATEGORIES.filter((category) => selectionList(envelope.selection, category).length > 0).length;
  const m2SlotCount = Object.keys(envelope.selection.m2SlotSelection ?? {}).length;
  const preferenceText = `${RECOMMENDATION_PROFILE_LABELS[envelope.recommendationPreferences.profile]} / ${RECOMMENDATION_PRIORITY_LABELS[envelope.recommendationPreferences.priority]} / ${LISTING_POLICY_LABELS[envelope.recommendationPreferences.listingPolicy ?? "retail_only"]}${envelope.recommendationPreferences.profile === "gaming" ? ` / ${engineConditionTagsFor(envelope.recommendationPreferences).join(" / ")}` : ""}`;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="build-import-dialog" role="dialog" aria-modal="true" aria-labelledby="build-import-preview-title"><div className="modal-header"><div><h2 id="build-import-preview-title">견적 파일 미리보기</h2><p>가져올 부품과 금액을 확인해 주세요.</p></div><button className="icon-button" type="button" onClick={onClose} aria-label="견적 파일 미리보기 닫기"><FiXCircle /></button></div><div className={`build-import-status ${preflight.status}`}><strong>{statusLabel[preflight.status]}</strong></div><div className="build-import-stats"><div><span>선택 카테고리</span><strong>{selectedCoreCategories}개</strong></div><div><span>선택 부품</span><strong>{preflight.selectedPartCount}개</strong></div><div><span>주변 부품</span><strong>{preflight.selectedAccessoryCount}개</strong></div><div><span>M.2 수동 배치</span><strong>{m2SlotCount}개</strong></div></div><div className="build-import-preferences"><span>추천 기준</span><strong>{preferenceText}</strong>{envelope.recommendationPreferences.budgetWon !== undefined && <small>목표 예산 {envelope.recommendationPreferences.budgetWon.toLocaleString("ko-KR")}원</small>}</div>{diff.changedCount > 0 ? <div className="build-import-diff"><div className="build-import-diff-heading"><strong>가져오기 변경 예정</strong><span>{diff.changedCount}개 항목</span></div><div className="build-import-diff-list">{diff.rows.map((row) => <div className="build-import-diff-row" key={row.id}><span>{row.label}</span><small>{row.before} → {row.after}</small></div>)}</div></div> : <p className="build-import-diff-clear"><FiCheckCircle /> 현재 견적과 부품 구성/추천 조건이 같아요.</p>}{preflight.issues.length > 0 ? <div className="build-import-issues"><strong>부품 정보와 호환 항목</strong>{preflight.issues.slice(0, 5).map((issue) => <p key={issue.id}><b>{issue.label}</b> / {issue.message}</p>)}{preflight.issues.length > 5 && <small>그 외 {preflight.issues.length - 5}개 항목이 있어요.</small>}</div> : <p className="build-import-clear"><FiCheckCircle /> 선택한 부품 정보를 불러왔어요.</p>}<p className="build-import-note"><FiInfo /> 이 구성을 가져오면 현재 견적이 바뀝니다. 호환 결과는 견적을 불러온 뒤 확인할 수 있어요.</p><div className="build-import-actions"><button className="button button-light" type="button" onClick={onClose}>취소</button><button className="button button-primary" type="button" onClick={() => onConfirm(envelope)}>이 구성으로 가져오기</button></div></section></div>;
}

export default App;
