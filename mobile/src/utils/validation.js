// Pure validation functions for SetaraSehat forms (used in screens & Jest unit tests)

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function decimalNumber(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
}

export function dailyLogPayload(form, date, weatherTemp) {
  const temperature = form.local_temp_c?.trim() ? decimalNumber(form.local_temp_c) : weatherTemp;
  return {
    log_date: date,
    activity_min: decimalNumber(form.activity_min),
    water_liters: decimalNumber(form.water_liters),
    sleep_hours: decimalNumber(form.sleep_hours),
    symptom: form.symptom?.trim() || null,
    ...(Number.isFinite(temperature) ? { local_temp_c: temperature } : {}),
    ...(form.local_aqi?.trim() ? { local_aqi: decimalNumber(form.local_aqi) } : {}),
  };
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!email || !email.trim()) {
    errors.email = 'Email wajib diisi.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Format email tidak valid.';
  }

  if (!password || password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterForm({ full_name, email, password, confirmPassword }) {
  const errors = {};
  if (!full_name || full_name.trim().length < 2) {
    errors.full_name = 'Nama lengkap minimal 2 karakter.';
  } else if (full_name.trim().length > 100) {
    errors.full_name = 'Nama lengkap maksimal 100 karakter.';
  }

  if (!email || !email.trim()) {
    errors.email = 'Email wajib diisi.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Format email tidak valid.';
  }

  if (!password || password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  } else if (password.length > 72) {
    errors.password = 'Kata sandi maksimal 72 karakter.';
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateDailyLogForm({
  activity_min,
  water_liters,
  sleep_hours,
  symptom,
  local_temp_c,
  local_aqi,
}) {
  const errors = {};

  const act = decimalNumber(activity_min);
  if (activity_min === '' || activity_min === null || activity_min === undefined || Number.isNaN(act)) {
    errors.activity_min = 'Durasi aktivitas fisik wajib berupa angka.';
  } else if (!Number.isInteger(act) || act < 0 || act > 600) {
    errors.activity_min = 'Aktivitas fisik harus bilangan bulat antara 0–600 menit.';
  }

  const water = decimalNumber(water_liters);
  if (water_liters === '' || water_liters === null || water_liters === undefined || Number.isNaN(water)) {
    errors.water_liters = 'Asupan air minum wajib berupa angka.';
  } else if (water < 0 || water > 10) {
    errors.water_liters = 'Asupan air minum harus antara 0–10 liter.';
  }

  const sleep = decimalNumber(sleep_hours);
  if (sleep_hours === '' || sleep_hours === null || sleep_hours === undefined || Number.isNaN(sleep)) {
    errors.sleep_hours = 'Durasi tidur wajib berupa angka.';
  } else if (sleep < 0 || sleep > 24) {
    errors.sleep_hours = 'Durasi tidur harus antara 0–24 jam.';
  }

  if (symptom && symptom.length > 120) {
    errors.symptom = 'Keluhan gejala maksimal 120 karakter.';
  }

  const temp = decimalNumber(local_temp_c);
  if (local_temp_c !== '' && local_temp_c !== undefined && (Number.isNaN(temp) || temp < -10 || temp > 60)) {
    errors.local_temp_c = 'Suhu lokal harus antara -10°C hingga 60°C.';
  }

  const aqi = decimalNumber(local_aqi);
  if (local_aqi !== '' && local_aqi !== undefined && (Number.isNaN(aqi) || !Number.isInteger(aqi) || aqi < 0 || aqi > 500)) {
    errors.local_aqi = 'Indeks kualitas udara (AQI) harus antara 0–500.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateWellbeingProfileForm({
  age_group,
  height_cm,
  weight_kg,
  target_activity_min,
  target_water_liters,
  target_sleep_hours,
  district,
}) {
  const errors = {};

  if (!age_group || !age_group.trim()) {
    errors.age_group = 'Kelompok usia wajib dipilih.';
  }

  const h = decimalNumber(height_cm);
  if (Number.isNaN(h) || h <= 50 || h >= 250) {
    errors.height_cm = 'Tinggi badan harus lebih dari 50 dan kurang dari 250 cm.';
  }

  const w = decimalNumber(weight_kg);
  if (Number.isNaN(w) || w <= 20 || w >= 250) {
    errors.weight_kg = 'Berat badan harus lebih dari 20 dan kurang dari 250 kg.';
  }

  const targetAct = decimalNumber(target_activity_min);
  if (Number.isNaN(targetAct) || !Number.isInteger(targetAct) || targetAct < 10 || targetAct > 300) {
    errors.target_activity_min = 'Target aktivitas harus 10–300 menit/hari.';
  }

  const targetWater = decimalNumber(target_water_liters);
  if (Number.isNaN(targetWater) || targetWater < 1.0 || targetWater > 6.0) {
    errors.target_water_liters = 'Target air minum harus 1–6 liter per hari.';
  }

  const targetSleep = decimalNumber(target_sleep_hours);
  if (Number.isNaN(targetSleep) || targetSleep < 4.0 || targetSleep > 12.0) {
    errors.target_sleep_hours = 'Target tidur harus 4–12 jam per hari.';
  }

  if (!district || district.trim().length < 2) {
    errors.district = 'Kecamatan wajib diisi.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateFacilityConfirmation({ is_open, queue_level, note }) {
  const errors = {};
  if (typeof is_open !== 'boolean') {
    errors.is_open = 'Status operasional wajib dipilih.';
  }
  if (!['sepi', 'sedang', 'penuh'].includes(queue_level)) {
    errors.queue_level = 'Tingkat antrean harus sepi, sedang, atau penuh.';
  }
  if (note && note.length > 250) {
    errors.note = 'Catatan maksimal 250 karakter.';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
