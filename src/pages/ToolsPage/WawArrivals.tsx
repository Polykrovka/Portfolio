import { Button, Combobox, Menu, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import actionButtonClasses from '../../styles/actionButton.module.css';
import homeClasses from '../HomePage/HomePage.module.css';
import {
  buildHalfHourChart,
  flightsAroundNow,
  withoutDuplicateFlights,
  type ChartBucket,
  type AnalyzedFlight,
  type FlightRow,
} from './analyzeWawFlights';
import styles from './WawArrivals.module.css';

const AERODATABOX_API =
  import.meta.env.VITE_FLIGHTS_AERODATABOX_URL ??
  'https://waw-aerodatabox.2595092.workers.dev/';

/** Add more airports here later — iata is the API key. */
const AIRPORTS = [
  { iata: 'WAW', label: 'Warsaw (WAW)' },
  { iata: 'WRO', label: 'Wrocław (WRO)' },
] as const;

type AirportIata = (typeof AIRPORTS)[number]['iata'];

const AIRPORT_STORAGE_KEY = 'arrivals-selected-airport';
const REFRESH_COOLDOWN_MS = 10 * 60 * 1000;
const STORAGE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

function analysisStorageKey(iata: string): string {
  return `arrivals-aerodatabox-${iata}`;
}

function isAirportIata(value: string): value is AirportIata {
  return AIRPORTS.some((airport) => airport.iata === value);
}

function loadSelectedAirport(): AirportIata {
  try {
    const raw = localStorage.getItem(AIRPORT_STORAGE_KEY);
    if (raw && isAirportIata(raw)) return raw;
  } catch {
    /* ignore */
  }
  return AIRPORTS[0].iata;
}

function saveSelectedAirport(iata: AirportIata): void {
  localStorage.setItem(AIRPORT_STORAGE_KEY, iata);
}

type Analysis = {
  buckets: ChartBucket[];
  nearby: AnalyzedFlight[];
  savedAt: Date;
};

type StoredAnalysis = {
  savedAt: string;
  buckets: { start: string; label: string; count: number }[];
  nearby: { at: string; timeLabel: string; flight: string; from: string }[];
};

function loadStoredAnalysis(key: string): Analysis | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as StoredAnalysis;
    if (!data?.savedAt || !Array.isArray(data.buckets) || !Array.isArray(data.nearby)) {
      localStorage.removeItem(key);
      return null;
    }
    const savedAt = new Date(data.savedAt);
    if (Number.isNaN(savedAt.getTime()) || Date.now() - savedAt.getTime() > STORAGE_MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return {
      savedAt,
      buckets: data.buckets.map((bucket) => ({
        start: new Date(bucket.start),
        label: bucket.label,
        count: bucket.count,
      })),
      nearby: data.nearby.map((flight) => ({
        at: new Date(flight.at),
        timeLabel: flight.timeLabel,
        flight: flight.flight,
        from: flight.from,
      })),
    };
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

function saveAnalysis(key: string, analysis: Analysis): void {
  const payload: StoredAnalysis = {
    savedAt: analysis.savedAt.toISOString(),
    buckets: analysis.buckets.map((bucket) => ({
      start: bucket.start.toISOString(),
      label: bucket.label,
      count: bucket.count,
    })),
    nearby: analysis.nearby.map((flight) => ({
      at: flight.at.toISOString(),
      timeLabel: flight.timeLabel,
      flight: flight.flight,
      from: flight.from,
    })),
  };
  localStorage.setItem(key, JSON.stringify(payload));
}

function convertAeroDataBoxJsonToFlights(data: unknown): FlightRow[] {
  const arrivals = (data as { arrivals?: unknown })?.arrivals;
  if (!Array.isArray(arrivals)) return [];
  return arrivals.map((row) => {
    const f = row as {
      number?: string;
      status?: string;
      departure?: { airport?: { iata?: string } };
      arrival?: {
        scheduledTime?: { local?: string; utc?: string };
        revisedTime?: { local?: string; utc?: string };
        runwayTime?: { local?: string; utc?: string };
      };
    };
    const a = f.arrival;
    return {
      flight_iata: String(f.number ?? '').replace(/\s+/g, ''),
      dep_iata: f.departure?.airport?.iata,
      arr_time: a?.scheduledTime?.local ?? a?.scheduledTime?.utc,
      arr_estimated:
        a?.revisedTime?.local ??
        a?.revisedTime?.utc ??
        a?.runwayTime?.local ??
        a?.runwayTime?.utc,
      status: f.status,
      cs_flight_iata: null,
    };
  });
}

type ArrivalsBoardProps = {
  analysis: Analysis | null;
  error: string | null;
};

function ArrivalsBoard({ analysis, error }: ArrivalsBoardProps) {
  const { t } = useTranslation();
  const buckets =
    analysis && analysis.buckets.length > 0 ? analysis.buckets : buildHalfHourChart([]);
  const nearby = analysis?.nearby ?? [];
  const maxCount = Math.max(1, ...buckets.map((bucket) => bucket.count));

  return (
    <>
      {error && (
        <Text className={homeClasses.text} c="red">
          {t('tools.flightsError')}: {error}
        </Text>
      )}

      <Title order={3} className={styles.panelTitle}>
        {t('tools.chartTitle')}
      </Title>
      <div className={styles.chart}>
        {buckets.map((bucket) => (
          <div key={bucket.start.toISOString()} className={styles.barWrap}>
            <span className={styles.barCount}>{bucket.count || ''}</span>
            <div
              className={styles.bar}
              style={{ height: `${bucket.count ? (bucket.count / maxCount) * 120 : 4}px` }}
            />
            <span className={styles.barLabel}>{bucket.label}</span>
          </div>
        ))}
      </div>

      {nearby.length > 0 && (
        <>
          <Text className={`${homeClasses.text} ${styles.nearbyLabel}`}>
            {t('tools.nearbyTitle')}
          </Text>
          <ul className={styles.list}>
            {nearby.map((flight) => (
              <li
                key={`${flight.flight}-${flight.at.toISOString()}`}
                className={styles.listItem}
              >
                <span className={styles.listTime}>{flight.timeLabel}</span>
                <span>{flight.flight}</span>
                <span>{flight.from}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export function WawArrivals() {
  const { t, i18n } = useTranslation();
  const [airport, setAirport] = useState<AirportIata>(() => loadSelectedAirport());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(() =>
    loadStoredAnalysis(analysisStorageKey(airport)),
  );

  const selected = AIRPORTS.find((item) => item.iata === airport) ?? AIRPORTS[0];

  const selectAirport = (value: AirportIata) => {
    setAirport(value);
    saveSelectedAirport(value);
    setError(null);
    setAnalysis(loadStoredAnalysis(analysisStorageKey(value)));
  };

  const load = async () => {
    if (analysis && Date.now() - analysis.savedAt.getTime() < REFRESH_COOLDOWN_MS) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const url = new URL(AERODATABOX_API);
      url.searchParams.set('iata', airport);
      const res = await fetch(url.toString());
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const flights = withoutDuplicateFlights(
        convertAeroDataBoxJsonToFlights(await res.json()),
      );
      const now = new Date();
      const next: Analysis = {
        buckets: buildHalfHourChart(flights, now),
        nearby: flightsAroundNow(flights, now),
        savedAt: now,
      };
      saveAnalysis(analysisStorageKey(airport), next);
      setAnalysis(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('tools.flightsError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={homeClasses.frontendSection}>
      <Title order={2} className={homeClasses.sectionTitle}>
        {t('tools.airportTitle')}
      </Title>
      <Text className={homeClasses.text}>{t('tools.airportIntro')}</Text>
      <Text className={homeClasses.text}>{t('tools.airportWhy')}</Text>
      <Text className={homeClasses.text}>{t('tools.airportHow')}</Text>

      <div className={styles.airportRow}>
        <Title order={3} className={styles.airportLabel}>
          {t('tools.airportSelect')}:
        </Title>
        <Menu shadow="md" width={280} position="bottom-start">
          <Menu.Target>
            <Button
              className={styles.airportTrigger}
              variant="default"
              rightSection={<Combobox.Chevron />}
            >
              {selected.label}
            </Button>
          </Menu.Target>
          <Menu.Dropdown className={styles.airportDropdown}>
            {AIRPORTS.map((item) => (
              <Menu.Item
                key={item.iata}
                className={`${styles.airportItem} ${item.iata === airport ? styles.airportItemActive : ''}`}
                onClick={() => selectAirport(item.iata)}
              >
                {item.label}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <div className={styles.airportActions}>
          {analysis && (
            <Text className={`${homeClasses.text} ${styles.savedAt}`}>
              {t('tools.flightsSavedAt', {
                time: analysis.savedAt.toLocaleString(i18n.language, {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }),
              })}
            </Text>
          )}
          <Button
            className={actionButtonClasses.actionButton}
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? t('tools.flightsLoading') : t('tools.flightsRefresh')}
          </Button>
        </div>
      </div>

      <ArrivalsBoard analysis={analysis} error={error} />
    </section>
  );
}
