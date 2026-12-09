import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Action, Field, Notice, Screen } from '../../components/Controls';
import { useAuth } from '../../context/AuthContext';
import { ui } from '../../theme/colors';
import { validateRegisterForm } from '../../utils/validation';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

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
    if (busy) return;
    const validation = validateRegisterForm(form);
    setErrors(validation.errors);
    setFailure('');
    if (!validation.isValid) return;
    Keyboard.dismiss();
    setBusy(true);
    try {
      await signUp(form.full_name, form.email, form.password);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={ui.title}>
        Buat akun
      </Text>
      <View style={ui.group}>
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
        <Action label="Daftar" busy={busy} onPress={submit} />
      </View>
    </Screen>
  );
}
