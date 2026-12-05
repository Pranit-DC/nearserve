"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { WheelPicker } from "./wheel-picker";

const quarter = 15 * 60 * 1000;
const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });

export default function SchedulePicker({ value, onChange }: { value?: Date; onChange: (date: Date) => void; className?: string }) {
  const [first] = useState(() => new Date((Math.floor(Date.now() / quarter) + 1) * quarter));
  const selected = value ?? first;
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const day = selected.getDate();
  const days = useMemo(() => {
    const start = year === first.getFullYear() && month === first.getMonth() ? first.getDate() : 1;
    return Array.from({ length: new Date(year, month + 1, 0).getDate() - start + 1 }, (_, i) => ({
      label: dayLabel.format(new Date(year, month, start + i)), value: String(start + i),
    }));
  }, [year, month, first]);
  const times = useMemo(() => {
    const slots = [];
    const end = new Date(year, month, day + 1).getTime();
    for (let time = Math.max(new Date(year, month, day).getTime(), first.getTime()); time < end; time += quarter) {
      slots.push({ label: clock.format(time), value: String(time) });
    }
    return slots;
  }, [year, month, day, first]);
  useEffect(() => { if (!value) onChange(first); }, [first, value, onChange]);

  function selectDay(y: number, m: number, d: number) {
    const next = new Date(y, m, d, selected.getHours(), selected.getMinutes());
    onChange(new Date(Math.max(first.getTime(), next.getTime())));
  }

  return <div className="grid grid-cols-2 gap-3">
    <div className="col-span-2 flex items-center justify-between">
      <Button variant="ghost" type="button" aria-label="Previous month" className="size-10" disabled={year === first.getFullYear() && month === first.getMonth()} onClick={() => selectDay(year, month - 1, 1)}>‹</Button>
      <span>{selected.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
      <Button variant="ghost" type="button" aria-label="Next month" className="size-10" onClick={() => selectDay(year, month + 1, 1)}>›</Button>
    </div>
    <WheelPicker aria-label="Booking date" options={days} value={String(day)} onValueChange={d => selectDay(year, month, Number(d))} />
    <WheelPicker aria-label="Booking time" options={times} value={String(selected.getTime())} onValueChange={t => onChange(new Date(Number(t)))} />
  </div>;
}
