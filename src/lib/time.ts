import { DateTime } from "luxon";
const ZONE = "Asia/Kolkata";
export function todayUtcRange() { const d = DateTime.now().setZone(ZONE); return { start: d.startOf("day").toUTC().toJSDate(), end: d.endOf("day").toUTC().toJSDate() }; }
export function monthUtcRange() { const d = DateTime.now().setZone(ZONE); return { start: d.startOf("month").toUTC().toJSDate(), end: d.endOf("month").toUTC().toJSDate() }; }

