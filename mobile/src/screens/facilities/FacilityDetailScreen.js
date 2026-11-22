import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Action, Choices, Field, Notice, Screen } from '../../components/Controls';
import { StatusBadge } from '../../components/StateViews';
import ApiService from '../../services/ApiService';
import { ui } from '../../theme/colors';
import { formatNumber, titleCase } from '../../utils/format';
import { validateFacilityConfirmation } from '../../utils/validation';

const queueOptions = [
  ['sepi', 'Sepi'],
  ['sedang', 'Sedang'],
  ['penuh', 'Penuh'],
];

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
        <View style={ui.listRow}>
          <Text style={ui.label}>Akses jalan</Text>
          <Text style={ui.meta}>Laporan kondisi jalan dari mitra belum tersedia.</Text>
        </View>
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
