import { useCallback, useEffect, useState } from "react";
import { FiActivity, FiAlertTriangle, FiBarChart2, FiCompass, FiDownload, FiGrid, FiLoader, FiRefreshCw, FiRepeat, FiTrendingDown, FiUsers, FiZap } from "react-icons/fi";
import { api } from "./api";

type UsageAnalyticsDailyRow = { day: string; events: number; visitors: number; newVisitors?: number; returningVisitors?: number; sessions: number; appOpens: number };
type UsageAnalyticsFunnelRow = { key: string; label: string; visitors: number; conversionFromStart: number; conversionFromPrev: number; dropFromPrev: number; exitedHere: number };
type UsageAnalyticsOnboardingRow = { step: string; label: string; visitors: number };
type UsageAnalyticsViewRow = { view: string; label: string; events: number; visitors: number };
type UsageAnalyticsEventRow = { event: string; count: number; visitors: number };
type UsageAnalyticsCohortRow = { day: string; size: number; day1: number; day7: number; day30: number };
type UsageAnalyticsWeeklyCohortRow = { week: string; size: number; rates: Array<number | null> };
type UsageAnalyticsAttributionRow = { key: string; label: string; visitors: number; share: number; recommendRate: number; saveRate: number };
type UsageAnalyticsFeatureRow = { key: string; label: string; visitors: number; events: number; adoption: number };
type UsageAnalyticsLoopRow = {
  saversTotal: number;
  returningVisitors: number;
  returningRate: number;
  multiQuoteVisitors: number;
  savedBuildOpens: number;
  savedBuildOpenVisitors: number;
  buildCompares: number;
  compareVisitors: number;
  watchlistAdds: number;
  watchlistVisitors: number;
  priceTrendViews: number;
  trendVisitors: number;
  saverReactivation: number;
  nextStepClicks: Array<{ step: string; label: string; count: number }>;
};

export type UsageAnalyticsResponse = {
  generatedAt: string;
  rangeDays: number;
  totals: {
    events: number;
    visitors: number;
    sessions: number;
    appOpens: number;
    recommendRequests: number;
    recommendSuccesses: number;
    recommendSuccessRate: number;
    checkSuccesses: number;
    saves: number;
    shares: number;
  };
  daily: UsageAnalyticsDailyRow[];
  active?: { dau: number; wau: number; mau: number; avgDau: number; stickiness: number };
  acquisition?: { attributedVisitors: number; platforms: UsageAnalyticsAttributionRow[]; sources: UsageAnalyticsAttributionRow[]; landings: UsageAnalyticsAttributionRow[] };
  features?: UsageAnalyticsFeatureRow[];
  funnel: UsageAnalyticsFunnelRow[];
  onboarding: UsageAnalyticsOnboardingRow[];
  views: UsageAnalyticsViewRow[];
  events: UsageAnalyticsEventRow[];
  retention: { cohorts: UsageAnalyticsCohortRow[]; weekly?: UsageAnalyticsWeeklyCohortRow[]; weeks?: number };
  loop?: UsageAnalyticsLoopRow;
  sessions: { count: number; avgEventsPerSession: number; avgSessionMinutes: number; bounceRate: number };
};

const RANGE_OPTIONS = [7, 30, 90] as const;

function percentText(value: number) {
  return `${(value * 100).toFixed(value > 0 && value < 0.1 ? 1 : 0)}%`;
}

function countText(value: number) {
  return value.toLocaleString("ko-KR");
}

function shortDay(day: string) {
  return day.slice(5).replace("-", "/");
}

function weightedRate(cohorts: UsageAnalyticsCohortRow[], key: "day1" | "day7" | "day30") {
  const size = cohorts.reduce((sum, row) => sum + row.size, 0);
  return size > 0 ? cohorts.reduce((sum, row) => sum + row[key] * row.size, 0) / size : 0;
}

// 신규/재방문 누적 막대 — 마우스를 올리면 그날의 수치를 보여준다.
function DailyVisitorsChart({ rows }: { rows: UsageAnalyticsDailyRow[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const height = 180;
  const padLeft = 32;
  const padBottom = 22;
  const plotHeight = height - padBottom - 8;
  const maxValue = Math.max(1, ...rows.map((row) => row.visitors));
  const niceMax = maxValue <= 5 ? 5 : Math.ceil(maxValue / 5) * 5;
  const slot = (width - padLeft) / Math.max(1, rows.length);
  const barWidth = Math.max(3, Math.min(22, slot - 4));
  const y = (value: number) => 8 + plotHeight - (value / niceMax) * plotHeight;
  const ticks = [0, niceMax / 2, niceMax];
  const labelEvery = Math.max(1, Math.ceil(rows.length / 10));
  const hovered = hover !== null ? rows[hover] : undefined;
  return <div className="usage-chart" data-testid="usage-daily-chart">
    <div className="usage-chart-legend" aria-hidden="true">
      <span><i className="swatch new" /> 신규 방문자</span>
      <span><i className="swatch returning" /> 재방문자</span>
    </div>
    <div className="usage-chart-frame">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="일별 신규·재방문 방문자 추이" onMouseLeave={() => setHover(null)}>
        {ticks.map((tick) => <g key={tick}>
          <line className="usage-chart-grid" x1={padLeft} x2={width} y1={y(tick)} y2={y(tick)} />
          <text className="usage-chart-axis" x={padLeft - 6} y={y(tick) + 3} textAnchor="end">{Math.round(tick)}</text>
        </g>)}
        {rows.map((row, index) => {
          const newCount = row.newVisitors ?? row.visitors;
          const returning = row.returningVisitors ?? 0;
          const x = padLeft + index * slot + (slot - barWidth) / 2;
          const newTop = y(newCount);
          const returningTop = y(newCount + returning);
          return <g key={row.day} onMouseEnter={() => setHover(index)}>
            <rect className="usage-chart-hit" x={padLeft + index * slot} y={0} width={slot} height={height - padBottom} />
            {newCount > 0 && <rect className="usage-chart-bar new" x={x} y={newTop} width={barWidth} height={Math.max(1, y(0) - newTop)} rx={returning > 0 ? 0 : 3} />}
            {returning > 0 && <rect className="usage-chart-bar returning" x={x} y={returningTop} width={barWidth} height={Math.max(1, newTop - returningTop - 2)} rx={3} />}
            {hover === index && <rect className="usage-chart-hover" x={x - 2} y={returningTop - 2} width={barWidth + 4} height={y(0) - returningTop + 2} rx={4} />}
            {index % labelEvery === 0 && <text className="usage-chart-axis" x={x + barWidth / 2} y={height - 6} textAnchor="middle">{shortDay(row.day)}</text>}
          </g>;
        })}
      </svg>
      {hovered && hover !== null && <div className="usage-chart-tooltip" style={{ left: `${((padLeft + hover * slot + slot / 2) / width) * 100}%` }}>
        <strong>{hovered.day}</strong>
        <span>방문자 {countText(hovered.visitors)}명</span>
        <span><i className="swatch new" /> 신규 {countText(hovered.newVisitors ?? hovered.visitors)}</span>
        <span><i className="swatch returning" /> 재방문 {countText(hovered.returningVisitors ?? 0)}</span>
        <span>세션 {countText(hovered.sessions)} / 이벤트 {countText(hovered.events)}</span>
      </div>}
    </div>
  </div>;
}

// 주간 리텐션 히트맵 — 진할수록 재방문율이 높다. 아직 오지 않은 주는 비워 둔다.
function WeeklyRetentionMatrix({ rows, weeks }: { rows: UsageAnalyticsWeeklyCohortRow[]; weeks: number }) {
  return <div className="usage-retention-matrix-wrap">
    <table className="usage-analytics-table usage-retention-matrix" data-testid="usage-weekly-retention">
      <thead><tr><th>첫 방문 주</th><th>신규</th>{Array.from({ length: weeks }, (_, index) => <th key={index}>W{index}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.week}>
        <td>{shortDay(row.week)}~</td>
        <td>{countText(row.size)}</td>
        {row.rates.map((rate, index) => rate === null
          ? <td key={index} className="usage-retention-cell pending" aria-label="아직 집계 전" />
          : <td key={index} className="usage-retention-cell" style={{ ["--cell-alpha" as string]: String(index === 0 ? 0.9 : Math.min(0.9, 0.08 + rate * 1.6)) }} title={`${row.week} 코호트 W${index}: ${percentText(rate)}`}>
            <span className={index === 0 || rate >= 0.45 ? "on-strong" : ""}>{percentText(rate)}</span>
          </td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function AttributionTable({ title, rows }: { title: string; rows: UsageAnalyticsAttributionRow[] }) {
  return <div className="usage-analytics-block">
    <h4>{title}</h4>
    {rows.length === 0
      ? <p className="usage-analytics-empty">유입 정보가 담긴 방문이 아직 없습니다.</p>
      : <table className="usage-analytics-table usage-attribution-table">
        <thead><tr><th>구분</th><th>방문자</th><th>비중</th><th>견적 생성</th><th>저장</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.key}>
          <td>{row.label}</td>
          <td>{countText(row.visitors)}</td>
          <td><span className="usage-inline-bar"><i style={{ width: `${Math.max(2, row.share * 100)}%` }} /></span>{percentText(row.share)}</td>
          <td>{percentText(row.recommendRate)}</td>
          <td className={row.saveRate >= 0.2 ? "good" : ""}>{percentText(row.saveRate)}</td>
        </tr>)}</tbody>
      </table>}
  </div>;
}

export function AdminUsageAnalyticsPanel({ onToast }: { onToast: (message: string) => void }) {
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<UsageAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (rangeDays: number) => {
    setLoading(true);
    try {
      const payload = await api<UsageAnalyticsResponse>(`/api/admin/usage-analytics?days=${rangeDays}`);
      setData(payload);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "사용 통계를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(days); }, [days, load]);

  const maxFunnelVisitors = data && data.funnel.length > 0 ? Math.max(1, data.funnel[0].visitors) : 1;
  const maxOnboardingVisitors = data ? Math.max(1, ...data.onboarding.map((row) => row.visitors)) : 1;
  const onboardingStarters = data ? Math.max(1, data.onboarding[0]?.visitors ?? 0) : 1;
  const cohorts = data?.retention.cohorts ?? [];
  const avgRetention = cohorts.length > 0 ? { day1: weightedRate(cohorts, "day1"), day7: weightedRate(cohorts, "day7"), day30: weightedRate(cohorts, "day30") } : null;
  const newVisitorsTotal = data ? data.daily.reduce((sum, row) => sum + (row.newVisitors ?? 0), 0) : 0;
  const saveStage = data?.funnel.find((stage) => stage.key === "saved");
  const maxFeatureAdoption = data?.features ? Math.max(0.01, ...data.features.map((row) => row.adoption)) : 1;

  function downloadDailyCsv() {
    if (!data || data.daily.length === 0) return;
    const header = "day,visitors,newVisitors,returningVisitors,sessions,appOpens,events";
    const lines = data.daily.map((row) => `${row.day},${row.visitors},${row.newVisitors ?? ""},${row.returningVisitors ?? ""},${row.sessions},${row.appOpens},${row.events}`);
    const blob = new Blob([["﻿", header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pc-supporter-usage-daily-${data.rangeDays}d.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onToast("일별 방문 CSV를 내려받았습니다.");
  }

  return <section className="admin-card usage-analytics-card" id="admin-usage-analytics" data-testid="admin-usage-analytics">
    <div className="admin-card-heading">
      <div><p className="eyebrow">사용자 분석</p><h3>방문 · 퍼널 · 리텐션</h3></div>
      <div className="usage-analytics-controls">
        <div className="usage-analytics-range" role="group" aria-label="분석 기간">
          {RANGE_OPTIONS.map((option) => <button key={option} className={`usage-analytics-range-button${days === option ? " on" : ""}`} type="button" aria-pressed={days === option} onClick={() => setDays(option)}>{option}일</button>)}
        </div>
        <button className="button button-light button-small" type="button" onClick={() => void load(days)} disabled={loading}>{loading ? <FiLoader className="spin" /> : <FiRefreshCw />} 새로고침</button>
        <button className="button button-light button-small" type="button" data-testid="usage-analytics-csv" onClick={downloadDailyCsv} disabled={!data || data.daily.length === 0}><FiDownload /> CSV</button>
      </div>
    </div>
    <p className="admin-card-description">
      익명 방문자 키(HMAC 해시) 기준 집계입니다. 개인 식별 정보와 검색어 원문은 저장하지 않으며 이벤트는 최대 90일 보존됩니다. 신규/재방문과 코호트는 선택한 기간 안의 첫 방문을 기준으로 합니다.
    </p>
    {loading && !data
      ? <p className="generation-failure-state"><FiLoader className="spin" /> 사용 통계를 집계하는 중...</p>
      : error && !data
        ? <div className="generation-failure-state error" role="alert"><FiAlertTriangle /><span>{error}</span><button className="button button-light button-small" type="button" onClick={() => void load(days)}>다시 불러오기</button></div>
        : data === null || data.totals.events === 0
          ? <p className="generation-failure-state"><FiActivity /> 아직 수집된 사용 이벤트가 없습니다. 클라이언트 배포 후 이벤트가 쌓이면 이곳에 표시됩니다.</p>
          : <>
            <div className="usage-analytics-summary" data-testid="usage-analytics-summary">
              <div className="usage-analytics-stat"><span><FiUsers /> 방문자</span><strong>{countText(data.totals.visitors)}</strong><small>신규 {countText(newVisitorsTotal)} / 재방문 {countText(data.loop?.returningVisitors ?? 0)}</small></div>
              {data.active && <div className="usage-analytics-stat"><span><FiActivity /> 활성 사용자</span><strong>{countText(data.active.wau)}<em> WAU</em></strong><small>오늘 {countText(data.active.dau)} / 30일 {countText(data.active.mau)}</small></div>}
              {data.active && <div className="usage-analytics-stat"><span><FiRepeat /> 고착도</span><strong>{percentText(data.active.stickiness)}</strong><small>평균 DAU {data.active.avgDau.toFixed(1)} ÷ MAU</small></div>}
              <div className="usage-analytics-stat"><span>리텐션 D+1 / D+7</span><strong>{avgRetention ? `${percentText(avgRetention.day1)} · ${percentText(avgRetention.day7)}` : "-"}</strong><small>D+30 {avgRetention ? percentText(avgRetention.day30) : "-"}</small></div>
              <div className="usage-analytics-stat"><span>방문 → 저장 전환</span><strong>{saveStage ? percentText(saveStage.conversionFromStart) : "-"}</strong><small>저장 {countText(data.totals.saves)}건 / 공유 {countText(data.totals.shares)}건</small></div>
              <div className="usage-analytics-stat"><span>견적 생성 성공률</span><strong>{percentText(data.totals.recommendSuccessRate)}</strong><small>{countText(data.totals.recommendSuccesses)}/{countText(data.totals.recommendRequests)}건</small></div>
              <div className="usage-analytics-stat"><span>세션</span><strong>{countText(data.sessions.count)}</strong><small>평균 {data.sessions.avgSessionMinutes.toFixed(1)}분 / 바운스 {percentText(data.sessions.bounceRate)}</small></div>
            </div>

            <div className="usage-analytics-block" id="analytics-traffic">
              <h4><FiBarChart2 /> 일별 방문 추이 <small>고유 방문자 / 신규·재방문 분리</small></h4>
              <DailyVisitorsChart rows={data.daily} />
            </div>

            <div className="usage-analytics-block" id="analytics-funnel">
              <h4><FiTrendingDown /> 핵심 퍼널 <small>방문자 기준 / 이전에 도달한 단계 이후만 계산(중간 단계 건너뛰기 허용) / 오른쪽은 단계 전환율·이탈률</small></h4>
              <div className="usage-analytics-funnel" role="table" aria-label="사용자 퍼널">
                {data.funnel.map((stage) => <div className="usage-analytics-funnel-row" role="row" key={stage.key}>
                  <span className="usage-analytics-funnel-label" role="cell">{stage.label}</span>
                  <span className="usage-analytics-funnel-bar" role="cell"><i style={{ width: `${Math.max(2, (stage.visitors / maxFunnelVisitors) * 100)}%` }} /></span>
                  <span className="usage-analytics-funnel-count" role="cell">{countText(stage.visitors)}명 <small>{percentText(stage.conversionFromStart)}</small></span>
                  <span className="usage-analytics-funnel-rate" role="cell">{stage.key === "visit" ? "-" : stage.conversionFromPrev > 1 ? <abbr title="이전 단계를 건너뛰고 도달한 방문자(재방문자 등)가 포함되어 100%를 넘습니다.">100%+</abbr> : percentText(stage.conversionFromPrev)}</span>
                  <span className={`usage-analytics-funnel-drop${stage.dropFromPrev > 0.3 ? " warn" : ""}`} role="cell" title="이전 단계 대비 이탈">{stage.key === "visit" ? "-" : <>{stage.dropFromPrev > 0.3 && <FiAlertTriangle aria-label="이탈 주의" />} {stage.dropFromPrev > 0 ? `-${percentText(stage.dropFromPrev)}` : "0%"}</>}</span>
                </div>)}
              </div>
            </div>

            <div className="usage-analytics-grid">
              <div className="usage-analytics-block">
                <h4>견적 설정 단계별 도달 <small>단계를 본 고유 방문자 / 첫 단계 대비</small></h4>
                <div className="usage-analytics-steps">
                  {data.onboarding.filter((step) => step.visitors > 0 || ["intent", "usecase", "budget", "summary"].includes(step.step)).map((step) => <div className="usage-analytics-step" key={step.step}>
                    <span className="usage-analytics-step-label">{step.label}</span>
                    <span className="usage-analytics-step-bar"><i style={{ width: `${Math.max(0, (step.visitors / maxOnboardingVisitors) * 100)}%` }} /></span>
                    <span className="usage-analytics-step-count">{countText(step.visitors)}</span>
                    <span className="usage-analytics-step-share">{percentText(step.visitors / onboardingStarters)}</span>
                  </div>)}
                </div>
              </div>

              <div className="usage-analytics-block">
                <h4>화면별 도달 <small>라우트 뷰 이벤트</small></h4>
                <table className="usage-analytics-table">
                  <thead><tr><th>화면</th><th>방문자</th><th>조회</th></tr></thead>
                  <tbody>{data.views.slice(0, 10).map((view) => <tr key={view.view}><td>{view.label}</td><td>{countText(view.visitors)}</td><td>{countText(view.events)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>

            <div className="usage-analytics-block" id="analytics-retention">
              <h4><FiGrid /> 주간 리텐션 <small>첫 방문 주(W0) 이후 매주 다시 활동한 비율 / 빈칸은 아직 오지 않은 주</small></h4>
              {data.retention.weekly && data.retention.weekly.length > 0
                ? <WeeklyRetentionMatrix rows={data.retention.weekly} weeks={data.retention.weeks ?? 8} />
                : <p className="usage-analytics-empty">주간 코호트 데이터가 없습니다.</p>}
              <details className="usage-analytics-details">
                <summary>일별 코호트 D+1 / D+7 / D+30 보기</summary>
                {cohorts.length === 0
                  ? <p className="usage-analytics-empty">코호트 데이터가 없습니다.</p>
                  : <table className="usage-analytics-table">
                    <thead><tr><th>첫 방문일</th><th>신규 방문자</th><th>D+1</th><th>D+7</th><th>D+30</th></tr></thead>
                    <tbody>{cohorts.map((cohort) => <tr key={cohort.day}>
                      <td>{cohort.day}</td>
                      <td>{countText(cohort.size)}</td>
                      <td className={cohort.day1 >= 0.3 ? "good" : ""}>{percentText(cohort.day1)}</td>
                      <td className={cohort.day7 >= 0.15 ? "good" : ""}>{percentText(cohort.day7)}</td>
                      <td>{percentText(cohort.day30)}</td>
                    </tr>)}</tbody>
                  </table>}
              </details>
            </div>

            <div id="analytics-acquisition">
              <h4 className="usage-analytics-section-title"><FiCompass /> 유입 경로 <small>첫 앱 열기 기준 / 유입 정보가 있는 방문자 {countText(data.acquisition?.attributedVisitors ?? 0)}명</small></h4>
              <div className="usage-analytics-grid three">
                <AttributionTable title="플랫폼" rows={data.acquisition?.platforms ?? []} />
                <AttributionTable title="유입 채널 (UTM · 리퍼러)" rows={data.acquisition?.sources ?? []} />
                <AttributionTable title="첫 진입 화면" rows={data.acquisition?.landings ?? []} />
              </div>
            </div>

            <div className="usage-analytics-grid" id="analytics-features">
              <div className="usage-analytics-block">
                <h4><FiZap /> 기능 사용률 <small>전체 방문자 중 한 번 이상 쓴 비율</small></h4>
                <div className="usage-analytics-loop-grid">
                  {(data.features ?? []).map((feature) => <div className="usage-analytics-loop-row" key={feature.key}>
                    <span className="usage-analytics-loop-label">{feature.label}</span>
                    <span className="usage-analytics-loop-bar"><i style={{ width: `${Math.max(feature.visitors > 0 ? 2 : 0, (feature.adoption / maxFeatureAdoption) * 100)}%` }} /></span>
                    <span className="usage-analytics-loop-count">{countText(feature.visitors)}명</span>
                    <span className="usage-analytics-loop-share">{percentText(feature.adoption)} / {countText(feature.events)}건</span>
                  </div>)}
                </div>
              </div>

              {data.loop && <div className="usage-analytics-block">
                <h4><FiRepeat /> 재참여 루프 <small>저장자 {countText(data.loop.saversTotal)}명 대비</small></h4>
                <div className="usage-analytics-loop-grid">
                  {([
                    { key: "returning", label: "재방문 (2일+)", visitors: data.loop.returningVisitors, shareOf: data.totals.visitors },
                    { key: "multi-quote", label: "견적 2개 이상", visitors: data.loop.multiQuoteVisitors, shareOf: data.totals.visitors },
                    { key: "reopen", label: "저장 견적 다시 열기", visitors: data.loop.savedBuildOpenVisitors, events: data.loop.savedBuildOpens, shareOf: data.loop.saversTotal },
                    { key: "compare", label: "저장 견적 비교", visitors: data.loop.compareVisitors, events: data.loop.buildCompares, shareOf: data.loop.saversTotal },
                    { key: "watchlist", label: "가격 추적 등록", visitors: data.loop.watchlistVisitors, events: data.loop.watchlistAdds, shareOf: data.loop.saversTotal },
                    { key: "trend", label: "가격 추이 조회", visitors: data.loop.trendVisitors, events: data.loop.priceTrendViews, shareOf: data.loop.saversTotal }
                  ]).map((row) => <div className="usage-analytics-loop-row" key={row.key}>
                    <span className="usage-analytics-loop-label">{row.label}</span>
                    <span className="usage-analytics-loop-bar"><i style={{ width: `${Math.max(0, Math.min(100, (row.shareOf > 0 ? row.visitors / row.shareOf : 0) * 100))}%` }} /></span>
                    <span className="usage-analytics-loop-count">{countText(row.visitors)}명</span>
                    <span className="usage-analytics-loop-share">{percentText(row.shareOf > 0 ? row.visitors / row.shareOf : 0)}{row.events !== undefined ? ` / ${countText(row.events)}건` : ""}</span>
                  </div>)}
                </div>
                <p className="usage-analytics-empty">저장자 재참여율 {percentText(data.loop.saverReactivation)} / 재방문율 {percentText(data.loop.returningRate)}</p>
              </div>}
            </div>

            <details className="usage-analytics-details">
              <summary>원시 이벤트 분포 ({data.events.length}종)</summary>
              <table className="usage-analytics-table">
                <thead><tr><th>이벤트</th><th>횟수</th><th>방문자</th></tr></thead>
                <tbody>{data.events.map((event) => <tr key={event.event}><td><code>{event.event}</code></td><td>{countText(event.count)}</td><td>{countText(event.visitors)}</td></tr>)}</tbody>
              </table>
            </details>
            <p className="usage-analytics-footnote">집계 시각 {new Date(data.generatedAt).toLocaleString("ko-KR")} / 분석 기간 최근 {data.rangeDays}일</p>
          </>}
  </section>;
}
