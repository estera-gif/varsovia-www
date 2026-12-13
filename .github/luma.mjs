// Pobiera najbliższe wydarzenia z kalendarza Varsovia Society na Lumie i zapisuje je w events.json.
// Uruchamia go automat .github/workflows/luma.yml co godzinę.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const CALENDAR = 'cal-dckQ6LqQgrIitRF';
const url = `https://api.lu.ma/calendar/get-items?calendar_api_id=${CALENDAR}&period=future&pagination_limit=50`;

const res = await fetch(url, { headers: { accept: 'application/json' } });
if (!res.ok) throw new Error(`Luma odpowiedziała ${res.status}`);
const data = await res.json();

const upcoming = (data.entries || []).map(entry => {
  const ev = entry.event || {};
  const geo = ev.geo_address_info || {};
  const pl = (geo.localized && geo.localized.pl) || geo;
  const ticket = entry.ticket_info || {};
  return {
    name: ev.name,
    start: ev.start_at,
    end: ev.end_at,
    tz: ev.timezone,
    cover: ev.cover_url,
    url: `https://luma.com/${ev.url}`,
    place: pl.address || geo.address || '',
    address: pl.short_address || geo.short_address || '',
    online: ev.location_type === 'online',
    price: ticket.is_free ? 0 : ticket.price ? ticket.price.cents / 100 : null,
    currency: ticket.price ? ticket.price.currency : null,
    spots: typeof ticket.spots_remaining === 'number' ? ticket.spots_remaining : null,
    soldOut: entry.registration_availability === 'sold-out',
  };
}).filter(e => e.start).sort((a, b) => a.start.localeCompare(b.start));

const out = JSON.stringify({ upcoming }, null, 1) + '\n';
if (!existsSync('events.json') || readFileSync('events.json', 'utf8') !== out) {
  writeFileSync('events.json', out);
  console.log(`Zapisano ${upcoming.length} wydarzeń`);
} else {
  console.log('Bez zmian');
}
