import { getSummaries, dailyTotals } from './hackatime.js';

// Summaries are keyed by the user's local calendar day, so cell keys must use
// the local date too (toISOString would shift the day in non-UTC timezones).
function localDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export async function getHeatmapCard({
  api_key,
  username,
  font_family,
  heatmap_color,
  start_day,
  text_color,
  hide_title,
  heading_type,
}) {
  heatmap_color = heatmap_color.replace(/^#/, '');
  text_color = text_color.replace(/^#/, '');

  // Hackatime has no "insights/days" endpoint, so the
  // heatmap is built from the daily totals in the summaries endpoint.
  const summaries = await getSummaries({ apiKey: api_key, days: 365 });
  const byDate = dailyTotals(summaries);

  if (Object.keys(byDate).length === 0) {
    throw new Error('No Hackatime activity data available.');
  }

  const today = new Date();

  // --- Calculate most productive month ---
  const totalsByMonth = Array(12).fill(0);
  for (const [dateStr, total] of Object.entries(byDate)) {
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) continue;
    totalsByMonth[parsed.getMonth()] += total;
  }
  const maxMonthIndex = totalsByMonth.indexOf(Math.max(...totalsByMonth));
  const monthName = new Date(2000, maxMonthIndex).toLocaleString('default', { month: 'long' });

  const headingText =
    heading_type === 'friendly'
      ? `This year, my most productive month was ${monthName}`
      : 'ACTIVITY LAST YEAR';

  const startFromSunday = start_day === 'su';
  const cellSize = 10;
  const cellGap = 2;
  const topPadding = 50;
  const leftPadding = 40;

  const daysArr = Array.from({ length: 365 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    return d;
  }).reverse();

  let gridRects = '';
  const monthLabels = {};
  const max = Math.max(...Object.values(byDate), 0) || 1;
  const firstWeekday = startFromSunday
    ? daysArr[0].getDay()
    : (daysArr[0].getDay() + 6) % 7;
  let maxX = 0;

  daysArr.forEach((d) => {
    const key = localDayKey(d);
    const dayOfWeek = d.getDay();
    const weekday = startFromSunday ? dayOfWeek : (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
    const dayOffset = Math.round((d - daysArr[0]) / (1000 * 60 * 60 * 24));
    const week = Math.floor((dayOffset + firstWeekday) / 7);
    const x = week * (cellSize + cellGap);
    const y = weekday * (cellSize + cellGap);
    maxX = Math.max(maxX, x);

    const secs = byDate[key] || 0;
    const opacity = ((secs / max) * 0.9 + 0.1).toFixed(2);
    gridRects += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2" ry="2" fill="#${heatmap_color}" fill-opacity="${opacity}" stroke="#${text_color}" stroke-width="0.5" />\n`;

    const month = d.getMonth();
    if (!monthLabels[month] || d.getDate() === 1) {
      monthLabels[month] = x;
    }
  });

  const monthLabelEls = Object.entries(monthLabels).map(([month, x]) => {
    const label = new Date(2000, Number(month)).toLocaleString('default', { month: 'short' });
    return `<text x="${x}" y="-6" font-size="10" fill="#${text_color}" font-family="${font_family}">${label}</text>`;
  }).join('\n');

  const dayLabels = startFromSunday ? ['Sun', 'Tue', 'Thu'] : ['Mon', 'Wed', 'Fri'];
  const dayIndexes = startFromSunday ? [0, 2, 4] : [0, 2, 4];

  const dayLabelEls = dayIndexes.map(i => {
    const y = i * (cellSize + cellGap) + cellSize / 2;
    return `<text x="-6" y="${y}" font-size="10" text-anchor="end" alignment-baseline="middle" fill="#${text_color}" font-family="${font_family}">${dayLabels[i / 2]}</text>`;
  }).join('\n');

  const gridHeight = 7 * (cellSize + cellGap);
  const gridWidth = maxX + cellSize;
  const width = gridWidth + leftPadding + 20;
  const height = topPadding + gridHeight + 40;

  const title = !hide_title
    ? `<text x="${leftPadding}" y="18" font-size="14" fill="#${text_color}" font-family="${font_family}" font-weight="bold">
        ${headingText}
      </text>`
    : '';

  return {
    width,
    height,
    content: `
      ${title}
      <g transform="translate(${leftPadding}, ${topPadding})">
        ${monthLabelEls}
        ${dayLabelEls}
        ${gridRects}
        <text x="${gridWidth - 145}" y="${gridHeight + 14}" font-size="10" fill="#${text_color}" font-family="${font_family}">Less</text>
        ${[0.1, 0.3, 0.5, 0.7, 0.9, 1].map((o, i) =>
          `<rect x="${gridWidth - 145 + 30 + i * 12}" y="${gridHeight + 6}" width="10" height="10" rx="2" ry="2" fill="#${heatmap_color}" fill-opacity="${o}"/>`
        ).join('\n')}
        <text x="${gridWidth - 38}" y="${gridHeight + 14}" font-size="10" fill="#${text_color}" font-family="${font_family}">More</text>
      </g>
    `
  };
}
