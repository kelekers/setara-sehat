import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, View } from 'react-native';
import { Action, Choices, Field, Icon, Notice, Screen } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import { CACHE_KEYS, invalidateCacheKey } from '../../hooks/dataCache';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import {
  describeEmptyRouteCauses,
  describeOriginLabel,
  describeRouteMatchingMode,
  describeRouteRiskBadge,
  formatCacheTime,
  formatNumber,
  titleCase,
} from '../../utils/format';
import { runGuardedSubmit } from '../../utils/submitGuard';
import { validateFacilityConfirmation } from '../../utils/validation';

const queueOptions = [
  ['sepi', 'Sepi'],
  ['sedang', 'Sedang'],
  ['penuh', 'Penuh'],
];

const ROUTE_ORIGINS = [
  ['itb', 'ITB Ganesha', -6.8915, 107.6107],
  ['antapani', 'Antapani', -6.9158, 107.6611],
  ['alun-alun', 'Alun-Alun Bandung', -6.9218, 107.6071],
];

const ORIGIN_CHOICES = ROUTE_ORIGINS.map(([key, label]) => [key, label]);

const INCIDENT_LABELS = {
  genangan: 'Genangan air',
  banjir: 'Banjir',
  macet_parah: 'Macet parah',
  jalan_rusak: 'Jalan rusak',
  kecelakaan: 'Kecelakaan',
};

export default function FacilityDetailScreen({ route }) {
  const { facility, fromCache, cachedAt } = route.params;
  const [readiness, setReadiness] = useState(facility);
  const [open, setOpen] = useState(null);
  const [queue, setQueue] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const submitLockRef = useRef(false);

  const [originKey, setOriginKey] = useState('itb');
  const [routeAttempt, setRouteAttempt] = useState(0);
  const [routeState, setRouteState] = useState({
    requestKey: '',
    data: null,
    fromCache: false,
    cachedAt: null,
    notice: '',
    error: '',
  });

  const selectedOrigin =
    ROUTE_ORIGINS.find(([key]) => key === originKey) || ROUTE_ORIGINS[0];
  const requestKey = `${facility.id}:${originKey}:${routeAttempt}`;
  const isRouteLoading = routeState.requestKey !== requestKey;

  useEffect(() => {
    let active = true;
    const [, , originLat, originLon] = selectedOrigin;

    PartnerApiService.getFacilityRouteRisk(facility.id, { originLat, originLon })
      .then((res) => {
        if (!active) return;
        setRouteState({
          requestKey,
          data: res.data,
          fromCache: Boolean(res.fromCache),
          cachedAt: res.cachedAt || null,
          notice: res.notice || '',
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setRouteState({
          requestKey,
          data: null,
          fromCache: false,
          cachedAt: null,
          notice: '',
          error: err.message || 'Kondisi rute sementara tidak dapat dimuat.',
        });
      });

    return () => {
      active = false;
    };
  }, [facility.id, selectedOrigin, requestKey]);

  async function submit() {
    await runGuardedSubmit(submitLockRef, async () => {
      const payload = { is_open: open, queue_level: queue, note: note.trim() || null };
      const validation = validateFacilityConfirmation(payload);
      setErrors(validation.errors);
      setFailure('');
      setMessage('');
      if (!validation.isValid) return;
      setBusy(true);
      Keyboard.dismiss();
      try {
        const updated = await ApiService.submitFacilityConfirmation(facility.id, payload);
        invalidateCacheKey(CACHE_KEYS.FACILITIES);
        setReadiness(updated);
        setOpen(null);
        setQueue('');
        setNote('');
        setMessage('Konfirmasi terkirim. Status kesiapan faskes sudah diperbarui.');
      } catch (error) {
        setFailure(error.message || 'Gagal mengirim konfirmasi. Input tetap disimpan.');
      } finally {
        setBusy(false);
      }
    });
  }

  const routePayload = routeState.data;
  const routeRisk = routePayload?.route_risk;
  const routeMeta = routePayload?.meta;
  const routeCauses = routeRisk?.causes || [];
  const routeNotice = routeState.notice || routeMeta?.notice || '';
  const isRouteDegraded = Boolean(routeMeta?.degraded || (routePayload && !routeRisk));
  const routeCachedTime = formatCacheTime(routeState.cachedAt);
  const facilityCachedTime = formatCacheTime(cachedAt);

  return (
    <Screen>
      <View style={ui.heroCard}>
        <Text style={styles.typePill}>
          {facility.facility_type.toLowerCase() === 'rsud'
            ? 'RSUD'
            : titleCase(facility.facility_type)}{' '}
          · {facility.district}
        </Text>
        <Text accessibilityRole="header" style={ui.title}>
          {facility.name}
        </Text>
        <StatusBadge label={readiness.readiness_status} />
        <View style={styles.metaGrid}>
          <Text style={ui.label}>
            Skor kesiapan: {formatNumber(readiness.readiness_score)}/100
          </Text>
          {readiness.confirmation_count_24h != null && (
            <Text style={ui.meta}>
              {readiness.confirmation_count_24h} konfirmasi warga dalam 24 jam terakhir
            </Text>
          )}
          {fromCache && readiness === facility && (
            <Text style={styles.noticeMeta}>
              Salinan di perangkat{facilityCachedTime ? ` (${facilityCachedTime})` : ''}
            </Text>
          )}
        </View>
      </View>

      <View style={ui.card}>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}>
            <Icon name="time-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={[ui.grow, ui.tight]}>
            <Text style={ui.label}>Jam layanan</Text>
            <Text style={ui.body}>{facility.operating_hours || 'Belum tersedia'}</Text>
          </View>
        </View>
        <View style={[styles.detailRow, styles.detailRowLast]}>
          <View style={styles.detailIcon}>
            <Icon name="medical-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={[ui.grow, ui.tight]}>
            <Text style={ui.label}>Layanan tersedia</Text>
            <Text style={ui.body}>{facility.services?.join(', ') || 'Belum tersedia'}</Text>
          </View>
        </View>
      </View>

      <View style={[ui.card, isRouteDegraded && styles.routeCardDegraded]}>
        <View style={ui.row}>
          <View
            style={[
              styles.detailIcon,
              isRouteDegraded && { backgroundColor: COLORS.warningBg },
            ]}
          >
            <Icon
              name={isRouteDegraded ? 'alert-circle-outline' : 'navigate-outline'}
              size={19}
              color={isRouteDegraded ? COLORS.warning : COLORS.primary}
            />
          </View>
          <Text accessibilityRole="header" style={[ui.heading, ui.grow]}>
            Kondisi Rute (Lululala)
          </Text>
        </View>
        <Text style={ui.meta}>
          Pilih titik asal contoh di Bandung untuk mengecek indikasi gangguan jalan menuju faskes:
        </Text>
        <Choices
          horizontal
          label="Titik asal contoh"
          options={ORIGIN_CHOICES}
          value={originKey}
          onChange={setOriginKey}
        />

        {isRouteLoading ? (
          <View style={ui.row}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={ui.meta}>Menilai kondisi rute dari titik contoh {selectedOrigin[1]}…</Text>
          </View>
        ) : routeState.error ? (
          <View style={ui.group}>
            <Notice error>{routeState.error}</Notice>
            <Text style={ui.meta}>
              Gangguan pada Lululala tidak memengaruhi informasi kesiapan, jam layanan, dan
              konfirmasi faskes SetaraSehat di halaman ini.
            </Text>
            <Action
              secondary
              icon="refresh-outline"
              label="Muat ulang rute"
              onPress={() => setRouteAttempt((n) => n + 1)}
            />
          </View>
        ) : routePayload ? (
          <View style={ui.group}>
            <View style={ui.tight}>
              <Text style={ui.label}>
                {describeOriginLabel(routePayload.origin, selectedOrigin[1])}
              </Text>
              <Text style={ui.meta}>
                Perkiraan jarak {formatNumber(routePayload.distance_km)} km
                {routeState.fromCache
                  ? ` · Salinan di perangkat${routeCachedTime ? ` (${routeCachedTime})` : ''}`
                  : ''}
              </Text>
            </View>

            {routeRisk ? (
              <>
                <StatusBadge
                  label={describeRouteRiskBadge(routeRisk.risk_level, routeCauses.length)}
                />
                <Text style={ui.meta}>
                  Skor risiko {formatNumber(routeRisk.risk_score)} · Faktor hujan{' '}
                  {formatNumber(routeRisk.weather_factor)} ·{' '}
                  {describeRouteMatchingMode(routeRisk.matching_mode)}
                </Text>
                {routeCauses.length === 0 ? (
                  <Text style={ui.meta}>{describeEmptyRouteCauses()}</Text>
                ) : (
                  <View style={ui.rule}>
                    {routeCauses.map((cause) => (
                      <View key={String(cause.id)} style={styles.causeRow}>
                        <Text style={ui.label}>
                          {INCIDENT_LABELS[cause.incident_type] || titleCase(cause.incident_type)} ·{' '}
                          {cause.status}
                        </Text>
                        <Text style={ui.meta}>
                          Keparahan {cause.severity}/5 · Kepercayaan{' '}
                          {formatNumber(cause.confidence_score * 100)}%
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            ) : (
              <View style={ui.tight}>
                <StatusBadge label="Layanan Lululala terdegradasi" />
                <Text style={ui.meta}>
                  Data risiko jalan sementara tidak tersedia dari Lululala. Informasi faskes
                  SetaraSehat tetap dapat digunakan.
                </Text>
              </View>
            )}

            {Boolean(routeNotice) && <Text style={styles.noticeMeta}>{routeNotice}</Text>}

            {(isRouteDegraded || routeState.fromCache) && (
              <Action
                secondary
                icon="refresh-outline"
                label="Muat ulang rute"
                onPress={() => setRouteAttempt((n) => n + 1)}
              />
            )}
          </View>
        ) : null}
      </View>

      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.heading}>
          Konfirmasi Kondisi Lapangan
        </Text>
        <Text style={ui.body}>Bagaimana kondisi fasilitas saat kamu berkunjung?</Text>
        <Text style={ui.label}>Status operasional</Text>
        <Choices
          label="Status operasional"
          options={[
            [true, 'Buka'],
            [false, 'Tutup'],
          ]}
          value={open}
          onChange={(value) => {
            setOpen(value);
            setErrors((old) => ({ ...old, is_open: '' }));
          }}
        />
        <Notice error>{errors.is_open}</Notice>
        <Text style={ui.label}>Antrean</Text>
        <Choices
          label="Antrean"
          options={queueOptions}
          value={queue}
          onChange={(value) => {
            setQueue(value);
            setErrors((old) => ({ ...old, queue_level: '' }));
          }}
        />
        <Notice error>{errors.queue_level}</Notice>
        <Field
          label="Catatan (opsional)"
          placeholder="Misalnya poli umum lancar atau dokter sedang istirahat"
          value={note}
          onChangeText={(value) => {
            setNote(value);
            setErrors((old) => ({ ...old, note: '' }));
          }}
          maxLength={250}
          multiline
          error={errors.note}
        />
        <Notice error>{failure}</Notice>
        <Notice>{message}</Notice>
        <Action
          label="Kirim konfirmasi"
          icon="checkmark-circle-outline"
          onPress={submit}
          busy={busy}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  typePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.orchidSoft,
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  metaGrid: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 3,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  detailRowLast: {
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.orchidSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeCardDegraded: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  causeRow: {
    paddingVertical: 8,
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  noticeMeta: {
    color: COLORS.warning,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
});
