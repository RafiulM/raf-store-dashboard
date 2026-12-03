export function jakartaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function monthStart(iso: string) {
  return `${iso.slice(0, 7)}-01`;
}

export function previousPeriod(iso: string) {
  const date = new Date(`${iso}T00:00:00Z`);
  const prevMonthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 0));
  const prevStart = new Date(Date.UTC(prevMonthEnd.getUTCFullYear(), prevMonthEnd.getUTCMonth(), 1));
  const day = Math.min(date.getUTCDate(), prevMonthEnd.getUTCDate());
  const prevEnd = new Date(Date.UTC(prevMonthEnd.getUTCFullYear(), prevMonthEnd.getUTCMonth(), day));
  return {
    prevStart: prevStart.toISOString().slice(0, 10),
    prevEnd: prevEnd.toISOString().slice(0, 10),
  };
}

export function dashboardDates() {
  const today = jakartaToday();
  return {
    today,
    yesterday: addDays(today, -1),
    monthStart: monthStart(today),
    ...previousPeriod(today),
  };
}

export function defaultRange(days = 30) {
  const to = jakartaToday();
  return { from: addDays(to, -(days - 1)), to };
}
