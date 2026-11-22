import {
  validateLoginForm,
  validateRegisterForm,
  validateDailyLogForm,
  validateWellbeingProfileForm,
  validateFacilityConfirmation,
} from '../src/utils/validation';

describe('Validasi Form SetaraSehat', () => {
  test('validateLoginForm menolak email tidak valid dan password < 6 karakter', () => {
    const res = validateLoginForm({ email: 'salah-email', password: '123' });
    expect(res.isValid).toBe(false);
    expect(res.errors.email).toBeDefined();
    expect(res.errors.password).toBeDefined();
  });

  test('validateLoginForm menerima kredensial akun demo yang valid', () => {
    const res = validateLoginForm({
      email: 'demo@setarasehat.id',
      password: 'SetaraSehat2026!',
    });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  test('validateRegisterForm menolak konfirmasi password yang tidak cocok', () => {
    const res = validateRegisterForm({
      full_name: 'Warga Pangalengan',
      email: 'warga@setarasehat.id',
      password: 'password123',
      confirmPassword: 'berbeda123',
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.confirmPassword).toBeDefined();
  });

  test('validateDailyLogForm memvalidasi rentang nilai aktivitas, air, dan tidur', () => {
    const invalid = validateDailyLogForm({
      activity_min: '750',
      water_liters: '-1',
      sleep_hours: '30',
      symptom: 'demam',
      local_temp_c: '27',
      local_aqi: '45',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.activity_min).toBeDefined();
    expect(invalid.errors.water_liters).toBeDefined();
    expect(invalid.errors.sleep_hours).toBeDefined();

    const valid = validateDailyLogForm({
      activity_min: '45',
      water_liters: '2.5',
      sleep_hours: '7.5',
      symptom: '',
      local_temp_c: '28.5',
      local_aqi: '55',
    });
    expect(valid.isValid).toBe(true);
  });

  test('validateWellbeingProfileForm menolak tinggi/berat/target di luar batas domain', () => {
    const res = validateWellbeingProfileForm({
      age_group: 'dewasa',
      height_cm: '40',
      weight_kg: '15',
      target_activity_min: '5',
      target_water_liters: '0.5',
      target_sleep_hours: '2',
      district: '',
    });
    expect(res.isValid).toBe(false);
    expect(Object.keys(res.errors).length).toBeGreaterThanOrEqual(6);
  });

  test('validateFacilityConfirmation menolak queue_level yang tidak valid', () => {
    const invalid = validateFacilityConfirmation({
      is_open: true,
      queue_level: 'macet',
      note: 'Antre panjang',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.queue_level).toBeDefined();

    const valid = validateFacilityConfirmation({
      is_open: true,
      queue_level: 'sepi',
      note: 'Poli umum lancar',
    });
    expect(valid.isValid).toBe(true);
  });
});
