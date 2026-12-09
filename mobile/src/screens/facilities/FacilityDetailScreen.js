import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, View } from 'react-native';
import { Action, Choices, Field, Notice, Screen } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import ApiService from '../../services/ApiService';
import PartnerApiService from '../../services/PartnerApiService';
import { COLORS, ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';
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
  const { facility, fromCache } = route.params;
  const [readiness, setReadiness] = useState(facility);
  const [open, setOpen] = useState(null);
  const [queue, setQueue] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');

  const [originKey, setOriginKey] = useState('itb');
  const [routeAttempt, setRouteAttempt] = useState(0);
  const [routeState, setRouteState] = useState({
    loading: true,
    data: null,
    fromCache: false,
    notice: '',
    error: '',
  });

  const selectedOrigin =
    ROUTE_ORIGINS.find(([key]) => key === originKey) || ROUTE_ORIGINS[0];

  useEffect(() => {
    let active = true;
    const [, , originLat, originLon] = selectedOrigin;
    setRouteState((prev) => ({
      ...prev,
      loading: true,
      error: '',
      notice: '',
    }));

    PartnerApiService.getFacilityRouteRisk(facility.id, { originLat, originLon })
      .then((res) => {
        if (!active) return;
        setRouteState({
          loading: false,
          data: res.data,
          fromCache: Boolean(res.fromCache),
          notice: res.notice || '',
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setRouteState({
          loading: false,
          data: null,
          fromCache: false,
          notice: '',
          error: err.message || 'Kondisi rute sementara tidak dapat dimuat.',
        });
      });

    return () => {
      active = false;
    };
  }, [facility.id, selectedOrigin, routeAttempt]);

  async function submit() {
    if (busy) return;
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
      setReadiness(updated);
      setOpen(null);
      setQueue('');
      setNote('');
      setMessage('Konfirmasi terkirim. Status kesiapan sudah diperbarui.');
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  const routePayload = routeState.data;
  const routeRisk = routePayload?.route_risk;
  const routeMeta = routePayload?.meta;
  const routeCauses = routeRisk?.causes || [];
  const routeNotice = routeState.notice || routeMeta?.notice || '';

  return (
    <Screen>
      <View style={ui.group}>
        <Text style={[ui.meta, ui.accent]}>
          {facility.facility_type.toLowerCase() === 'rsud'
            ? 'RSUD'
            : titleCase(facility.facility_type)}{' '}
          · {facility.district}
        </Text>
        <Text accessibilityRole="header" style={ui.title}>
          {facility.name}
        </Text>
        <StatusBadge label={readiness.readiness_status} />
        <Text style={ui.meta}>
          Skor kesiapan {formatNumber(readiness.readiness_score)}/100
          {fromCache && readiness === facility ? ' · Salinan di perangkat' : ''}
        </Text>
        {readiness.confirmation_count_24h != null && (
          <Text style={ui.meta}>
            {readiness.confirmation_count_24h} konfirmasi dalam 24 jam terakhir
          </Text>
        )}
      </View>
      <View style={ui.rule}>
        <View style={ui.listRow}>
          <Text style={ui.label}>Jam buka</Text>
          <Text style={ui.body}>{facility.operating_hours || 'Belum tersedia'}</Text>
        </View>
        <View style={ui.listRow}>
          <Text style={ui.label}>Layanan</Text>
          <Text style={ui.body}>{facility.services?.join(', ') || 'Belum tersedia'}</Text>
        </View>
      </View>

      <View style={styles.routeCard}>
        <Text accessibilityRole="header" style={ui.heading}>
          Kondisi Rute & Risiko Jalan (Lululala)
        </Text>
        <Text style={ui.meta}>Pilih titik asal untuk mengecek kondisi jalan menuju faskes:</Text>
        <Choices
          horizontal
          label="Titik asal perjalanan"
          options={ORIGIN_CHOICES}
          value={originKey}
          onChange={setOriginKey}
        />

        {routeState.loading ? (
          <View style={ui.row}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={ui.meta}>Menilai risiko rute dari {selectedOrigin[1]}…</Text>
          </View>
        ) : routeState.error ? (
          <View style={ui.group}>
            <Text style={styles.errorText}>{routeState.error}</Text>
            <Action
              secondary
              label="Muat ulang rute"
              onPress={() => setRouteAttempt((n) => n + 1)}
            />
          </View>
        ) : routePayload ? (
          <View style={ui.group}>
            <Text style={ui.meta}>
              Jarak sekitar {formatNumber(routePayload.distance_km)} km dari {selectedOrigin[1]}
              {routeState.fromCache ? ' · Salinan di perangkat' : ''}
            </Text>

            {routeRisk ? (
              <>
                <StatusBadge label={routeRisk.risk_level} />
                <Text style={ui.meta}>
                  Skor risiko {formatNumber(routeRisk.risk_score)} · Faktor hujan{' '}
                  {formatNumber(routeRisk.weather_factor)} ·{' '}
                  {routeRisk.matching_mode === 'segments' ? 'Jalur segmen' : 'Koridor 500 m'}
                </Text>
                {routeCauses.length === 0 ? (
                  <Text style={ui.meta}>
                    Tidak ada titik rawan aktif di koridor rute ini.
                  </Text>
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
              <StatusBadge label="Tidak Diketahui" />
            )}

            {Boolean(routeNotice) && <Text style={ui.meta}>{routeNotice}</Text>}
          </View>
        ) : null}
      </View>

      <View style={ui.group}>
        <Text accessibilityRole="header" style={ui.heading}>
          Konfirmasi kondisi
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
          value={note}
          onChangeText={setNote}
          maxLength={250}
          multiline
          error={errors.note}
        />
        <Notice error>{failure}</Notice>
        <Notice>{message}</Notice>
        <Action label="Kirim konfirmasi" onPress={submit} busy={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  routeCard: {
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  causeRow: {
    paddingVertical: 8,
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 14,
    lineHeight: 20,
  },
});
