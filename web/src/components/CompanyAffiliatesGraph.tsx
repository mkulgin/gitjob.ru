"use client";

import { useEffect, useState } from "react";
import type { FnsAffiliatesCache, FnsAffiliateNode } from "@/components/TrustBadge";

interface ParentNode {
  name: string;
  inn?: string | null;
  share_pct?: number | null;
}

interface AffiliatesData {
  inn: string;
  legal_name?: string | null;
  parents: ParentNode[];
  subsidiaries: FnsAffiliateNode[];
  siblings: FnsAffiliateNode[];
  founder_links: FnsAffiliateNode[];
  founder_count?: number;
  total_links: number;
}

type RelationKind = "subsidiary" | "sibling" | "founder_link";

interface RightNode extends FnsAffiliateNode {
  relation: RelationKind;
}

interface HoveredInfo {
  name: string;
  inn?: string | null;
  relationLabel: string;
  status?: string;
  reg_year?: number | null;
  okved?: string;
  is_it?: boolean;
  share_pct?: number | null;
}

function shortLegal(name: string, maxLen = 24): string {
  const s = (name || "").replace(/\s+/g, " ").trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

function statusRu(status?: string): string {
  const s = (status || "").toUpperCase();
  if (s === "ACTIVE") return "Действует";
  if (s === "LIQUIDATING") return "В процессе ликвидации";
  if (s === "LIQUIDATED") return "Ликвидировано";
  if (s === "REORGANIZING") return "Реорганизация";
  if (s === "BANKRUPT") return "Банкротство";
  return s || "Действует";
}

function relationMeta(rel: RelationKind): { label: string; shortTag: string; stroke: string; badgeBg: string; badgeText: string } {
  if (rel === "subsidiary") {
    return {
      label: "Дочерняя компания",
      shortTag: "дочерн.",
      stroke: "#10b981",
      badgeBg: "#d1fae5",
      badgeText: "#065f46",
    };
  }
  if (rel === "sibling") {
    return {
      label: "Родственная компания группы",
      shortTag: "группа",
      stroke: "#3b82f6",
      badgeBg: "#dbeafe",
      badgeText: "#1e40af",
    };
  }
  return {
    label: "Компания тех же учредителей",
    shortTag: "учредит.",
    stroke: "#8b5cf6",
    badgeBg: "#ede9fe",
    badgeText: "#5b21b6",
  };
}

export default function CompanyAffiliatesGraph({
  inn,
  legalName,
  initialParents,
  initialAffiliates,
  defaultOpen = true,
}: {
  inn: string;
  legalName?: string | null;
  initialParents?: ParentNode[];
  initialAffiliates?: FnsAffiliatesCache | null;
  defaultOpen?: boolean;
}) {
  const hasWarmV2 = Boolean(initialAffiliates && initialAffiliates.v === 2 && initialAffiliates.checked_at);
  const warmTotal =
    (initialParents?.length ?? 0) +
    (initialAffiliates?.subsidiaries?.length ?? 0) +
    (initialAffiliates?.siblings?.length ?? 0) +
    (initialAffiliates?.founder_links?.length ?? 0);
  const warmData: AffiliatesData | null = hasWarmV2
    ? {
        inn,
        legal_name: legalName,
        parents: initialParents ?? [],
        subsidiaries: initialAffiliates?.subsidiaries ?? [],
        siblings: initialAffiliates?.siblings ?? [],
        founder_links: initialAffiliates?.founder_links ?? [],
        founder_count: initialAffiliates?.founder_count ?? 0,
        total_links: warmTotal,
      }
    : null;

  // Smart auto-expand: open by default if links exist (or while preloading when defaultOpen=true), collapse cleanly when 0 links
  const [open, setOpen] = useState(hasWarmV2 ? defaultOpen && warmTotal > 0 : false);
  const [userToggled, setUserToggled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AffiliatesData | null>(warmData);
  const [loaded, setLoaded] = useState(hasWarmV2);
  const [hovered, setHovered] = useState<HoveredInfo | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const loadGraph = async () => {
    if (loaded || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/company/affiliates?inn=${encodeURIComponent(inn)}`);
      if (res.ok) {
        const d: AffiliatesData = await res.json();
        setData(d);
        if (defaultOpen && !userToggled && d.total_links > 0) {
          setOpen(true);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  };

  useEffect(() => {
    if (!hasWarmV2 && defaultOpen && !loaded) {
      loadGraph();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inn]);

  const handleToggle = () => {
    setUserToggled(true);
    const next = !open;
    setOpen(next);
    if (next && !loaded) {
      loadGraph();
    }
  };

  const parents = data?.parents ?? initialParents ?? [];
  const subs = data?.subsidiaries ?? [];
  const siblings = data?.siblings ?? [];
  const founderLinks = data?.founder_links ?? [];

  // Combine right-hand related legal entities in priority order (cap at 8 nodes for readability)
  const rightNodes: RightNode[] = [];
  const seenRight = new Set<string>();
  const pushRight = (items: FnsAffiliateNode[], relation: RelationKind, cap: number) => {
    let added = 0;
    for (const item of items) {
      if (!item?.inn || seenRight.has(item.inn)) continue;
      seenRight.add(item.inn);
      rightNodes.push({ ...item, relation });
      added += 1;
      if (added >= cap || rightNodes.length >= 8) break;
    }
  };
  pushRight(subs, "subsidiary", 5);
  pushRight(siblings, "sibling", 4);
  pushRight(founderLinks, "founder_link", 6);

  const hasLeft = parents.length > 0;
  const hasRight = rightNodes.length > 0;
  const hasLinks = hasLeft || hasRight;

  const activeRightCount = rightNodes.filter((n) => n.status === "ACTIVE").length;
  const closedRightCount = rightNodes.length - activeRightCount;
  const itRightCount = rightNodes.filter((n) => n.is_it).length;

  const totalBadgeCount =
    data != null
      ? data.total_links
      : parents.length > 0
        ? parents.length
        : 0;

  // Build clean 3-column SVG layout (Parents -> Current -> Related legal entities)
  const W = 700;
  const rowStep = 48;
  const maxNodes = Math.max(parents.length, rightNodes.length, 1);
  const H = Math.max(156, maxNodes * rowStep + 36);
  const centerY = H / 2;

  const centerW = 186;
  const centerH = 48;
  const leftX = 14;
  const leftW = 182;
  const rightW = 204;

  const centerX = hasLeft && hasRight ? 250 : hasLeft ? 420 : 32;
  const rightX = hasLeft ? 482 : 292;

  const getY = (idx: number, total: number) => {
    if (total === 1) return centerY;
    const pad = 30;
    const span = H - pad * 2;
    return pad + (span * idx) / (total - 1);
  };

  const hasSubs = rightNodes.some((n) => n.relation === "subsidiary");
  const hasSibs = rightNodes.some((n) => n.relation === "sibling");
  const hasFounders = rightNodes.some((n) => n.relation === "founder_link");

  if (loaded && !hasLinks) {
    return (
      <div className="mt-2 pt-2 border-t border-neutral-200/80 text-[11px] text-neutral-500">
        🕸 Самостоятельное юрлицо (связанных компаний в ЕГРЮЛ не найдено)
      </div>
    );
  }

  return (
    <div className="mt-2 pt-2 border-t border-neutral-200/80 text-xs">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex items-center gap-1.5 font-medium text-neutral-700 hover:text-black cursor-pointer select-none"
      >
        <span>🕸 Связи юрлица и граф учредителей</span>
        {totalBadgeCount > 0 && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-neutral-100 font-mono text-[10px] text-neutral-600">
            {totalBadgeCount}
          </span>
        )}
        <span className="text-[10px] text-neutral-400">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="mt-2.5 rounded-lg border border-neutral-200 bg-white p-3 space-y-2.5">
          {loading ? (
            <div className="py-5 text-center text-xs text-neutral-500">
              Строим граф связей по ЕГРЮЛ и учредителям…
            </div>
          ) : !hasLinks ? (
            <div className="py-2 text-xs text-neutral-500">
              Связанных юрлиц по ЕГРЮЛ (дочерних, группы и других компаний тех же учредителей) не найдено - самостоятельное юрлицо.
            </div>
          ) : (
            <>
              {/* Compact summary & legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-medium text-neutral-800">
                    Найдено связей: {parents.length + rightNodes.length}
                  </span>
                  {rightNodes.length > 0 && (
                    <span className="text-neutral-500">
                      {activeRightCount} действ.
                      {itRightCount > 0 ? ` · ${itRightCount} IT` : ""}
                      {closedRightCount > 0 ? (
                        <span className="text-rose-600"> · {closedRightCount} ликвид.</span>
                      ) : null}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] text-neutral-500">
                  {hasLeft && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-slate-400 inline-block" />
                      учредитель
                    </span>
                  )}
                  {hasSubs && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-emerald-500 inline-block" />
                      дочерняя
                    </span>
                  )}
                  {hasSibs && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-blue-500 inline-block" />
                      группа
                    </span>
                  )}
                  {hasFounders && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-violet-500 inline-block" />
                      общий учредитель
                    </span>
                  )}
                </div>
              </div>

              {/* SVG Graph */}
              <div className="overflow-x-auto rounded-md border border-neutral-100 bg-neutral-50/40 p-1">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  role="img"
                  aria-label="Граф аффилированных юридических лиц по ЕГРЮЛ"
                  className="w-full h-auto min-w-[540px] block select-none"
                >
                  {/* Edges: Parents -> Center */}
                  {parents.map((p, i) => {
                    const key = `p-${i}`;
                    const isHi = hoveredKey === key;
                    const py = getY(i, parents.length);
                    const x1 = leftX + leftW;
                    const y1 = py;
                    const x2 = centerX;
                    const y2 = centerY;
                    const mx = (x1 + x2) / 2;
                    return (
                      <g key={`pe-${i}`}>
                        <path
                          d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                          fill="none"
                          stroke={isHi ? "#334155" : "#94a3b8"}
                          strokeWidth={isHi ? "2.2" : "1.5"}
                          strokeDasharray="3 2"
                        />
                        {p.share_pct != null && (
                          <text
                            x={mx}
                            y={(y1 + y2) / 2 - 4}
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="600"
                            fill="#475569"
                          >
                            {p.share_pct}%
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Edges: Center -> Right related nodes */}
                  {rightNodes.map((ch, i) => {
                    const key = `c-${ch.inn}`;
                    const isHi = hoveredKey === key;
                    const cy = getY(i, rightNodes.length);
                    const x1 = centerX + centerW;
                    const y1 = centerY;
                    const x2 = rightX;
                    const y2 = cy;
                    const mx = (x1 + x2) / 2;
                    const meta = relationMeta(ch.relation);
                    const isAct = ch.status === "ACTIVE";
                    return (
                      <path
                        key={`ce-${ch.inn}`}
                        d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                        fill="none"
                        stroke={isAct ? meta.stroke : "#f43f5e"}
                        strokeOpacity={isHi ? "1" : "0.65"}
                        strokeWidth={isHi ? "2.4" : "1.5"}
                        strokeDasharray={ch.relation === "founder_link" ? "4 2" : undefined}
                      />
                    );
                  })}

                  {/* Parent nodes */}
                  {parents.map((p, i) => {
                    const key = `p-${i}`;
                    const isHi = hoveredKey === key;
                    const py = getY(i, parents.length);
                    const href = p.inn ? `/check?q=${encodeURIComponent(p.inn)}` : undefined;
                    const inner = (
                      <g
                        className={href ? "cursor-pointer" : ""}
                        onMouseEnter={() => {
                          setHoveredKey(key);
                          setHovered({
                            name: p.name,
                            inn: p.inn,
                            relationLabel: "Корпоративный учредитель",
                            share_pct: p.share_pct,
                          });
                        }}
                        onMouseLeave={() => {
                          setHoveredKey(null);
                          setHovered(null);
                        }}
                      >
                        <rect
                          x={leftX}
                          y={py - 19}
                          width={leftW}
                          height={38}
                          rx={8}
                          fill={isHi ? "#f1f5f9" : "#ffffff"}
                          stroke={isHi ? "#475569" : "#cbd5e1"}
                          strokeWidth={isHi ? "1.6" : "1.2"}
                        />
                        <text x={leftX + 10} y={py - 3} fontSize="10" fontWeight="600" fill="#0f172a">
                          {shortLegal(p.name, 22)}
                        </text>
                        <text x={leftX + 10} y={py + 10} fontSize="8.5" fill="#64748b" fontFamily="monospace">
                          {p.inn ? `ИНН ${p.inn}` : "Учредитель"}
                        </text>
                      </g>
                    );
                    return href ? (
                      <a key={key} href={href}>
                        {inner}
                      </a>
                    ) : (
                      <g key={key}>{inner}</g>
                    );
                  })}

                  {/* Center (current company) node */}
                  <g>
                    <rect
                      x={centerX}
                      y={centerY - centerH / 2}
                      width={centerW}
                      height={centerH}
                      rx={10}
                      fill="#0f172a"
                      stroke="#10b981"
                      strokeWidth="1.8"
                    />
                    <text x={centerX + 12} y={centerY - 4} fontSize="10.5" fontWeight="700" fill="#ffffff">
                      {shortLegal(legalName || data?.legal_name || `ИНН ${inn}`, 23)}
                    </text>
                    <text x={centerX + 12} y={centerY + 11} fontSize="9" fill="#94a3b8" fontFamily="monospace">
                      ИНН {inn}
                    </text>
                  </g>

                  {/* Right related legal entity nodes */}
                  {rightNodes.map((ch, i) => {
                    const key = `c-${ch.inn}`;
                    const isHi = hoveredKey === key;
                    const cy = getY(i, rightNodes.length);
                    const isAct = ch.status === "ACTIVE";
                    const meta = relationMeta(ch.relation);
                    const subMeta = [
                      ch.inn,
                      ch.reg_year ? `с ${ch.reg_year}` : null,
                      ch.is_it ? "IT" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <a
                        key={key}
                        href={`/check?q=${encodeURIComponent(ch.inn)}`}
                      >
                        <g
                          className="cursor-pointer"
                          onMouseEnter={() => {
                            setHoveredKey(key);
                            setHovered({
                              name: ch.name,
                              inn: ch.inn,
                              relationLabel: meta.label,
                              status: ch.status,
                              reg_year: ch.reg_year,
                              okved: ch.okved,
                              is_it: ch.is_it,
                            });
                          }}
                          onMouseLeave={() => {
                            setHoveredKey(null);
                            setHovered(null);
                          }}
                        >
                          <rect
                            x={rightX}
                            y={cy - 19}
                            width={rightW}
                            height={38}
                            rx={8}
                            fill={ch.is_it ? "#ecfdf5" : "#ffffff"}
                            stroke={
                              isHi
                                ? meta.stroke
                                : isAct
                                  ? ch.is_it
                                    ? "#6ee7b7"
                                    : "#cbd5e1"
                                  : "#fda4af"
                            }
                            strokeWidth={isHi ? "1.8" : "1.2"}
                          />
                          <circle
                            cx={rightX + 10}
                            cy={cy - 5}
                            r={3}
                            fill={isAct ? "#10b981" : "#f43f5e"}
                          />
                          <text x={rightX + 18} y={cy - 2} fontSize="10" fontWeight="600" fill="#0f172a">
                            {shortLegal(ch.name, 22)}
                          </text>
                          <text x={rightX + 18} y={cy + 11} fontSize="8.3" fill="#64748b" fontFamily="monospace">
                            {subMeta}
                          </text>
                        </g>
                      </a>
                    );
                  })}
                </svg>
              </div>

              {/* Interactive node inspector bar */}
              <div className="min-h-[22px] flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 px-0.5">
                {hovered ? (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-neutral-900">{hovered.name}</span>
                    <span className="text-neutral-500">· {hovered.relationLabel}</span>
                    {hovered.share_pct != null && (
                      <span className="font-mono text-neutral-700">({hovered.share_pct}%)</span>
                    )}
                    {hovered.status && (
                      <span
                        className={
                          hovered.status === "ACTIVE" ? "text-emerald-700" : "text-rose-600 font-medium"
                        }
                      >
                        · {statusRu(hovered.status)}
                      </span>
                    )}
                    {hovered.reg_year && <span className="text-neutral-500">· с {hovered.reg_year} г.</span>}
                    {hovered.okved && <span className="font-mono text-[10px] text-neutral-500">· ОКВЭД {hovered.okved}</span>}
                  </div>
                ) : (
                  <span className="text-[10.5px] text-neutral-400">
                    Наведите на узел для подробностей; клик открывает полное досье компании на GitJob.ru
                  </span>
                )}
              </div>

              <div className="text-[10px] text-neutral-400 leading-relaxed">
                По данным ЕГРЮЛ (registry_provider). Показаны только юридические лица (зелёный фон - IT-ОКВЭД 62/63); персональные данные физлиц-учредителей не хранятся и не публикуются (152-ФЗ).
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
