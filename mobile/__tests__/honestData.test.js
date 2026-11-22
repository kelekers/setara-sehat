import PartnerApiService from '../src/services/PartnerApiService';
import { suggestedFacilityName } from '../src/utils/format';
import {
  dailyLogPayload,
  validateDailyLogForm,
  validateWellbeingProfileForm,
  decimalNumber,
} from '../src/utils/validation';

afterEach(() => jest.restoreAllMocks());

test('rujukan membuka nama faskes tanpa skor dan mempertahankan tanda kurung pada nama', () => {
  expect(suggestedFacilityName('Puskesmas Dago (Coblong) (Siap Melayani - Skor 84.0)')).toBe(
    'Puskesmas Dago (Coblong)'
  );
  expect(suggestedFacilityName('Puskesmas Dago (Coblong)')).toBe('Puskesmas Dago (Coblong)');
});

const log = { activity_min: '0', water_liters: '1,5', sleep_hours: '7,5', symptom: ' ' };

test('POST log tidak mengirim angka lingkungan saat pengukuran kosong', () => {
  expect(dailyLogPayload(log, '2026-11-23', null)).toEqual({
    activity_min: 0,
    water_liters: 1.5,
    sleep_hours: 7.5,
    symptom: null,
    log_date: '2026-11-23',
  });
});

test('suhu layanan publik dan angka nol yang dimasukkan pengguna tidak hilang', () => {
  expect(dailyLogPayload(log, '2026-11-23', 0)).toHaveProperty('local_temp_c', 0);
  expect(
    dailyLogPayload({ ...log, local_temp_c: '0', local_aqi: '0' }, '2026-11-23', 28)
  ).toMatchObject({ local_temp_c: 0, local_aqi: 0 });
});

test('Suhu nol dari Open-Meteo tetap valid tanpa menambahkan angka AQI', async () => {
  jest
    .spyOn(global, 'fetch')
    .mockResolvedValue({ ok: true, json: async () => ({ current: { temperature_2m: 0 } }) });
  const report = await PartnerApiService.getLocalEnvironmentInfo('Ciwidey');
  expect(report.temperatureC).toBe(0);
  expect(report.aqi).toBeUndefined();
});

test('suhu null dan kecamatan di luar cakupan tidak menjadi pengukuran', async () => {
  const fetch = jest
    .spyOn(global, 'fetch')
    .mockResolvedValue({ ok: true, json: async () => ({ current: { temperature_2m: null } }) });
  expect((await PartnerApiService.getLocalEnvironmentInfo('Ciwidey')).temperatureC).toBeNull();
  expect(
    (await PartnerApiService.getLocalEnvironmentInfo('Kecamatan lain')).temperatureC
  ).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('log menerima koma desimal dan nol, serta menolak spasi dan pecahan menit', () => {
  const form = { activity_min: '0', water_liters: '1,5', sleep_hours: '7,25' };
  expect(validateDailyLogForm(form).isValid).toBe(true);
  expect(decimalNumber(form.water_liters)).toBe(1.5);
  expect(validateDailyLogForm({ ...form, activity_min: '  ' }).isValid).toBe(false);
  expect(validateDailyLogForm({ ...form, activity_min: '1,5' }).isValid).toBe(false);
});

test('profil menerima desimal di dalam batas eksklusif tinggi dan berat', () => {
  const form = {
    age_group: 'dewasa',
    height_cm: '50,5',
    weight_kg: '20,1',
    target_activity_min: '10',
    target_water_liters: '1,5',
    target_sleep_hours: '4',
    district: 'Coblong',
  };
  expect(validateWellbeingProfileForm(form).isValid).toBe(true);
  expect(
    validateWellbeingProfileForm({ ...form, height_cm: '50', weight_kg: '250' }).errors
  ).toMatchObject({ height_cm: expect.any(String), weight_kg: expect.any(String) });
});
