"use client";

import { CalendarDays, CheckCircle2, Clock3, Info, MapPin, Ticket, Users } from "lucide-react";
import type { Event } from "../types";
import { Reveal } from "@/components/shared/Reveal";
import { formatEventDate, formatEventTime } from "@/lib/format";
import { getEventGoogleMapsUrl } from "../googleMaps";

interface EventInfoProps {
  event: Event;
}

export function EventInfo({ event }: EventInfoProps) {
  const details = [
    {
      label: "Tanggal acara",
      value: formatEventDate(event.event_date, { day: "numeric", month: "long", year: "numeric" }),
      icon: CalendarDays,
    },
    {
      label: "Waktu mulai",
      value: event.start_time || `${formatEventTime(event.event_date)} WIB`,
      icon: Clock3,
    },
    ...(event.min_age ? [{ label: "Batas usia", value: `Minimal ${event.min_age} tahun`, icon: Users }] : []),
    ...(event.dress_code ? [{ label: "Dress code", value: event.dress_code, icon: Info }] : []),
  ];

  return (
    <div className="space-y-6">
      <Reveal>
        <article className="rounded-2xl border border-[#e8e5ef] bg-white p-5 sm:p-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c8b7db] bg-[#eeebf4] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6264b5]">
            <Info className="h-3.5 w-3.5" />
            <span>Tentang Acara</span>
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight text-[#071653] sm:text-2xl">
            Deskripsi Acara
          </h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#5c6482] sm:text-base">
            {event.description || "Deskripsi acara belum tersedia."}
          </p>

          {event.highlights?.length ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {event.highlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-3 rounded-xl border border-[#e8e5ef] bg-[#f7f4fa] p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6264b5]" />
                  <span className="text-xs font-semibold leading-relaxed text-[#071653] sm:text-sm">{highlight}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      </Reveal>

      <Reveal delay={80}>
        <article className="rounded-2xl border border-[#e8e5ef] bg-white p-5 sm:p-7">
          <div className="flex items-center gap-2 border-b border-[#e8e5ef] pb-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eeebf4] text-[#6264b5]">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6264b5]">Lokasi acara</p>
              <a href={getEventGoogleMapsUrl(event)} target="_blank" rel="noopener noreferrer" className="mt-1 block text-lg font-bold text-[#6264b5] underline decoration-[#c8b7db] underline-offset-4 hover:text-[#51539f] sm:text-xl" aria-label="Buka lokasi acara di Google Maps">
                {event.venue || event.location || "Lokasi belum tersedia"}
              </a>
              {event.address || event.location_detail?.address ? <p className="mt-1 text-xs text-[#5c6482]">{event.address || event.location_detail?.address}</p> : event.venue && event.location ? <p className="mt-1 text-xs text-[#5c6482]">{event.location}</p> : null}
            </div>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {details.map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-start gap-3 rounded-xl border border-[#e8e5ef] bg-[#fffdf2] p-3.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6264b5]" />
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-[#5c6482]">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#071653]">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {event.ticket_categories?.length ? (
            <div className="mt-5 border-t border-[#e8e5ef] pt-5">
              <p className="mb-3 flex items-center gap-2 text-xs font-bold text-[#071653]">
                <Ticket className="h-4 w-4 text-[#6264b5]" />
                Kategori tiket yang tersedia
              </p>
              <div className="flex flex-wrap gap-2">
                {event.ticket_categories.map((category) => (
                  <span key={category.id} className="rounded-lg border border-[#e8e5ef] bg-[#f7f4fa] px-3 py-1.5 text-xs font-semibold text-[#071653]">
                    {category.category_name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </article>
      </Reveal>
    </div>
  );
}

export default EventInfo;
