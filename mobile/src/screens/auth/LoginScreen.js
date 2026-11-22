import React, { useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { Action, Brand, Field, Notice, Screen } from '../../components/Controls';
import { DEMO_ACCOUNT } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { ui } from '../../theme/colors';
import { validateLoginForm } from '../../utils/validation';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(demo = false) {
    if (busy) return;
    const account = demo ? DEMO_ACCOUNT : { email, password };
    const validation = validateLoginForm(account);
    setErrors(validation.errors);
    setFailure('');
    if (!validation.isValid) return;
    Keyboard.dismiss();
    setBusy(true);
    try {
      await signIn(account.email, account.password);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen top>
      <Brand />
      <Text accessibilityRole="header" style={ui.title}>
        Masuk ke akun
      </Text>
      <View style={ui.group}>
        <Field
          label="Email"
          value={email}
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((old) => ({ ...old, email: '' }));
          }}
        />
        <Field
          label="Kata sandi"
          secret
          autoComplete="current-password"
          autoCapitalize="none"
          value={password}
          returnKeyType="go"
          onSubmitEditing={() => submit()}
          error={errors.password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((old) => ({ ...old, password: '' }));
          }}
        />
        <Notice error>{failure}</Notice>
        <Action label="Masuk" busy={busy} onPress={() => submit()} />
        <Action label="Gunakan akun demo" secondary disabled={busy} onPress={() => submit(true)} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Daftar akun baru"
        disabled={busy}
        onPress={() => navigation.navigate('Register')}
        style={({ pressed }) => [
          ui.rule,
          {
            minHeight: 48,
            paddingTop: 12,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Text style={ui.body}>
          Belum punya akun? <Text style={ui.accent}>Daftar</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}
