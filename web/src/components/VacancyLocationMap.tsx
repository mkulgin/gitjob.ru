"use client";

import { useEffect, useState } from "react";
import { foreignCountryLabel, safeExternalUrl } from "@/lib/api";

interface VacancyLocationMapProps {
  vacancyId: number;
  location?: string | null;
  countryCode?: string | null;
  officeAddress?: string | null;
  geoLat?: number | null;
  geoLon?: number | null;
  metro?: string | null;
  isForeign?: boolean;
  isApproximate?: boolean;
  workFormat?: string | null;
  officeCity?: string | null;
  sourceUrl?: string | null;
}

function citiesDiffer(vacancyLoc?: string | null, officeCity?: string | null): boolean {
  if (!vacancyLoc || !officeCity) return false;
  const v = vacancyLoc.trim().toLowerCase();
  const o = officeCity.trim().toLowerCase();
  if (!v || !o) return false;
  const generic = new Set(["удалённо", "удаленно", "remote", "россия", "рф", "russia", "снг", "мир", "весь мир"]);
  if (generic.has(v)) return false;
  // Normalize common aliases
  const norm = (s: string) =>
    s
      .replace(/^г\.?\s+/i, "")
      .replace(/санкт-петербург|спб|питер/g, "спб")
      .replace(/москва|мск/g, "москва")
      .replace(/екатеринбург|екб/g, "екб")
      .replace(/нижний новгород|нн/g, "нн")
      .replace(/новосибирск|нск/g, "нск");
  const nv = norm(v);
  const no = norm(o);
  return !nv.includes(no) && !no.includes(nv);
}

export default function VacancyLocationMap({
  vacancyId,
  location,
  countryCode,
  officeAddress,
  geoLat,
  geoLon,
  metro,
  isForeign = false,
  isApproximate = false,
  workFormat,
  officeCity,
  sourceUrl,
}: VacancyLocationMapProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [vacancyId]);

  const hasCoords = typeof geoLat === "number" && typeof geoLon === "number" && !Number.isNaN(geoLat) && !Number.isNaN(geoLon);
  const displayPlace = officeAddress || (location && location.toLowerCase() !== "удалённо" ? location : null);

  if (!hasCoords && !officeAddress && !metro) return null;

  const isExactOffice = Boolean(officeAddress);
  const deltaLat = isExactOffice ? 0.005 : 0.06;
  const deltaLon = isExactOffice ? 0.01 : 0.11;

  const bbox = hasCoords
    ? `${(geoLon! - deltaLon).toFixed(5)},${(geoLat! - deltaLat).toFixed(5)},${(geoLon! + deltaLon).toFixed(5)},${(geoLat! + deltaLat).toFixed(5)}`
    : "";
  const osmEmbedUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${geoLat!.toFixed(5)},${geoLon!.toFixed(5)}`
    : "";
  const osmDirectUrl = hasCoords
    ? `https://www.openstreetmap.org/?mlat=${geoLat!.toFixed(5)}&mlon=${geoLon!.toFixed(5)}#map=${isExactOffice ? 16 : 12}/${geoLat!.toFixed(5)}/${geoLon!.toFixed(5)}`
    : "";
  const yandexDirectUrl = hasCoords
    ? `https://yandex.ru/maps/?pt=${geoLon!.toFixed(5)},${geoLat!.toFixed(5)}&z=${isExactOffice ? 16 : 11}&l=map`
    : "";

  const countryName = foreignCountryLabel(countryCode);
  const safeSource = safeExternalUrl(sourceUrl);
  const isRemoteVacancy = workFormat === "remote";
  const cityMismatch = isApproximate && citiesDiffer(location, officeCity);

  let approxNote =
    "Адрес взят с сайта компании справочно и может быть неточным - мы не знаем детально, в каком именно офисе или филиале предстоит работать. Уточняйте у работодателя.";
  if (isRemoteVacancy) {
    approxNote =
      "Формат вакансии - удалёнка. Показан справочный офис с сайта компании - данные могут быть неточными и не отражать реальное место работы.";
  } else if (cityMismatch) {
    approxNote = `Справочный адрес офиса с сайта компании (${officeCity}). Для этой вакансии указана локация: ${location} - фактический офис может быть по другому адресу, уточняйте у работодателя.`;
  }

  return (
    <div
      className={
        isApproximate
          ? "rounded-lg border border-amber-200/90 bg-amber-50/45 px-3.5 py-2.5 text-xs text-neutral-700 space-y-2.5"
          : "rounded-lg border border-neutral-200 bg-neutral-50/75 px-3.5 py-2.5 text-xs text-neutral-700 space-y-2.5"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
              {isApproximate
                ? "Офис компании (справочно)"
                : isExactOffice
                  ? "Адрес офиса"
                  : "Локация"}
            </span>
            {isApproximate && (
              <span
                className="inline-flex items-center rounded border border-amber-300/80 bg-amber-100/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-900"
                title="Адрес взят с официального сайта компании и нормализован через registry_provider. Фактическое место работы может отличаться."
              >
                С сайта компании · может отличаться
              </span>
            )}
            {isForeign && (
              <span
                className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-900"
                title="Зарубежная вакансия (вне РФ)"
              >
                🌐 {countryName || "Вне РФ"}
              </span>
            )}
          </div>
          {displayPlace && (
            <div className="text-sm font-medium text-neutral-900 break-words">
              {displayPlace}
            </div>
          )}
          {metro && (
            <div className="text-[11px] text-neutral-600">
              <span className="font-semibold text-neutral-800">М</span> {metro.replace(/^м\.\s*/i, "")}
            </div>
          )}
        </div>

        {hasCoords && (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 hover:text-black transition-colors cursor-pointer shrink-0"
            aria-expanded={open}
          >
            <span>{open ? "Скрыть карту" : "На карте"}</span>
            <span className="text-[10px] text-neutral-500">{open ? "▴" : "▾"}</span>
          </button>
        )}
      </div>

      {isApproximate && (
        <p className="text-[11px] leading-relaxed text-amber-950/80 border-t border-amber-200/70 pt-2">
          {approxNote}
        </p>
      )}

      {open && hasCoords && (
        <div className="space-y-2 pt-1">
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
            <iframe
              title={displayPlace ? `Карта: ${displayPlace}` : "Карта локации"}
              src={osmEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-56 sm:h-64 border-0 block"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
            <span>
              {isApproximate ? "Справочная точка с сайта компании · " : ""}
              Карта © OpenStreetMap
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {isApproximate && safeSource && (
                <a
                  href={safeSource}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-neutral-700 hover:text-black underline underline-offset-4"
                >
                  Источник адреса ↗
                </a>
              )}
              <a
                href={osmDirectUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="text-neutral-700 hover:text-black underline underline-offset-4"
              >
                OpenStreetMap ↗
              </a>
              <a
                href={yandexDirectUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="text-neutral-700 hover:text-black underline underline-offset-4"
              >
                Яндекс.Карты ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
