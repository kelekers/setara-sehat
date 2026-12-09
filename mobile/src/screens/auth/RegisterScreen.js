import React, { useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Action, Field, Notice, Screen } from '../../components/Controls';
import { useAuth } from '../../context/AuthContext';
import { ui } from '../../theme/colors';
import { runGuardedSubmit } from '../../utils/submitGuard';
import { validateRegisterForm } from '../../utils/validation';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const submitLockRef = useRef(false);

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      onChangeText: (value) => {
        setForm((old) => ({ ...old, [name]: value }));
        setErrors((old) => ({ ...old, [name]: '' }));
      },
    };
  }

  async function submit() {
    await runGuardedSubmit(submitLockRef, async () => {
      const validation = validateRegisterForm(form);
      setErrors(validation.errors);
      setFailure('');
      if (!validation.isValid) return;
      Keyboard.dismiss();
      setBusy(true);
      try {
        await signUp(form.full_name, form.email, form.password);
      } catch (error) {
        setFailure(error.message || 'Gagal mendaftar. Coba lagi.');
      } finally {
        setBusy(false);
      }
    });
  }

  return (
    <Screen>
      <View style={ui.tight}>
        <Text accessibilityRole="header" style={ui.title}>
          Buat Akun Baru
        </Text>
        <Text style={ui.body}>
          Daftar akun SetaraSehat untuk menyimpan catatan kebiasaan dan target kesehatan pribadimu.
        </Text>
      </View>

      <View style={ui.heroCard}>
        <Field
          label="Nama lengkap"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={100}
          {...field('full_name')}
        />
        <Field
          label="Email"
          autoComplete="email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          {...field('email')}
        />
        <Field
          label="Kata sandi"
          secret
          autoComplete="new-password"
          placeholder="6–72 karakter"
          autoCapitalize="none"
          {...field('password')}
        />
        <Field
          label="Ulangi kata sandi"
          secret
          autoComplete="new-password"
          autoCapitalize="none"
          returnKeyType="go"
          onSubmitEditing={submit}
          {...field('confirmPassword')}
        />
        <Notice error>{failure}</Notice>
        <Action label="Daftar" icon="person-add-outline" busy={busy} onPress={submit} />
      </View>
    </Screen>
  );
}
