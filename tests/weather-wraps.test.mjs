// tests/weather-wraps.test.mjs — Weather wrap package + data honesty
// (Merlin, Dec 19 2026). Run: node --test tests/weather-wraps.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { WEATHER_WRAPS, weatherWrap, weatherWrapStyle } from '../lib/weather/wraps.js';
import {
  buildForecastUrl,
  formatPrecipitation,
  normalizeForecast,
} from '../lib/weather/forecast.js';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(repo, 'app/weather/page.jsx'), 'utf8');

describe('weather wraps registry', () => {
  it('carries 12 wraps incl. background, unique ids and planned paths', () => {
    assert.equal(WEATHER_WRAPS.length, 12);
    assert.equal(new Set(WEATHER_WRAPS.map((w) => w.id)).size, 12);
    assert.equal(new Set(WEATHER_WRAPS.map((w) => w.planned_path)).size, 12);
    for (const w of WEATHER_WRAPS) {
      assert.match(w.planned_path, /^public\/textures\/weather\/[a-z-]+\.jpg$/);
      assert.ok(w.width >= 1024 && w.height >= 900, w.id);
      assert.ok(!/magenta/i.test(w.note), w.id);
      assert.match(w.note, /no text/i, w.id);
    }
    assert.ok(weatherWrap('backdrop'), 'background wrap exists');
  });

  it('style paints an opaque veil over the art path', () => {
    const style = weatherWrapStyle('daily-plate');
    assert.match(style.backgroundImage, /rgba\(5,12,26,0\.9\)/);
    assert.match(style.backgroundImage, /url\(\/textures\/weather\/daily-plate\.jpg\)/);
    assert.equal(style.backgroundSize, 'cover');
    assert.deepEqual(weatherWrapStyle('nope'), {});
  });

  it('page wears wraps on background and every section', () => {
    for (const id of ['backdrop', 'hero-plate', 'letter-wrap', 'search-plate',
      'current-plate', 'metric-plate', 'hourly-plate', 'daily-plate',
      'alert-plate', 'orb-face', 'location-orb', 'units-orb']) {
      assert.ok(page.includes(`"${id}"`), id);
    }
  });
});

describe('weather layout repairs (footage)', () => {
  it('controls are circle orbs, no rectangle Hub/location buttons', () => {
    assert.ok(page.includes('borderRadius: "50%"'));
    assert.ok(page.includes('label="Hub"'));
    assert.ok(page.includes('ariaLabel="Use my location"'));
    assert.ok(!page.includes('page-back'));
    assert.ok(!page.includes('ToggleSwitch'));
  });

  it('7-day condition gets a wide nowrap ellipsis row, never letter-by-letter', () => {
    assert.ok(page.includes('gridTemplateAreas: \'"date temps" "condition precip"\''));
    assert.ok(page.includes('textOverflow: "ellipsis"'));
    assert.ok(page.includes('whiteSpace: "nowrap"'));
  });

  it('Your location is not duplicated and master orb is cleared', () => {
    assert.ok(!page.includes('Device position ready'));
    assert.ok(!page.includes('Searched place'));
    assert.ok(page.includes('padding: "20px 16px 150px"'));
    assert.ok(page.includes('paddingRight: 112'));
  });

  it('no translucent ghost plates', () => {
    assert.ok(!page.includes('bg-white/5'));
    assert.ok(!page.includes('backdrop-blur'));
    assert.ok(!page.includes('backdropFilter'));
  });
});

describe('weather data honesty', () => {
  it('requests gusts, sunrise/sunset, UV and precipitation sum', () => {
    const url = new URL(buildForecastUrl({ latitude: 53.5, longitude: -113.5 }));
    assert.match(url.searchParams.get('current'), /wind_gusts_10m/);
    assert.match(url.searchParams.get('daily'), /sunrise/);
    assert.match(url.searchParams.get('daily'), /uv_index_max/);
    assert.match(url.searchParams.get('daily'), /precipitation_sum/);
  });

  it('normalises the extra fields and converts precipitation units', () => {
    const forecast = normalizeForecast({
      timezone: 'America/Edmonton',
      current: { time: '2026-12-19T12:00', temperature_2m: -5, wind_gusts_10m: 40, weather_code: 71 },
      hourly: { time: ['2026-12-19T12:00'], temperature_2m: [-5], weather_code: [71], precipitation_probability: [80] },
      daily: {
        time: ['2026-12-19'], weather_code: [71], temperature_2m_max: [-2], temperature_2m_min: [-12],
        precipitation_probability_max: [80], precipitation_sum: [12.7],
        sunrise: ['2026-12-19T08:50'], sunset: ['2026-12-19T16:15'],
        uv_index_max: [0.4], wind_speed_10m_max: [30],
      },
    });
    assert.equal(forecast.current.windGustsKmh, 40);
    assert.equal(forecast.daily[0].precipitationMm, 12.7);
    assert.equal(forecast.daily[0].sunrise, '2026-12-19T08:50');
    assert.equal(formatPrecipitation(12.7, 'metric'), '12.7 mm');
    assert.equal(formatPrecipitation(12.7, 'imperial'), '0.50 in');
    assert.equal(formatPrecipitation(null), '—');
  });

  it('alerts are honest: feed has none, official link only when country known', () => {
    assert.ok(page.includes('does not include official alerts'));
    assert.ok(page.includes('never guessed'));
    assert.ok(page.includes('weather.gc.ca'));
    assert.ok(page.includes('updated'));
    assert.ok(page.includes('Place local time'));
  });

  it('permission is not demanded on open', () => {
    assert.ok(page.includes('navigator.permissions?.query'));
    assert.ok(page.includes('status.state === "granted"'));
    assert.ok(page.includes('Tap My Location'));
  });
});
