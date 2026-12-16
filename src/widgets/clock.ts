// Live clock for Asia/Jakarta (WIB, UTC+7). Updates every second; the
// time element intentionally has no aria-live so screen readers stay quiet.
export function initJakartaClock(): void {
  const clockEl = document.getElementById('jakartaClock');
  const dateEl = document.getElementById('jakartaDate');
  if (!clockEl) return;

  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const dateFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  function tick(): void {
    const now = new Date();
    clockEl.textContent = timeFmt.format(now);
    if (dateEl) dateEl.textContent = dateFmt.format(now);
  }

  tick();
  window.setInterval(tick, 1000);
}
