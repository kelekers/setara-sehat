import React, { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, Brand, Field, Icon, Notice, Screen } from '../../components/Controls';
import { DEMO_ACCOUNT } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, ui } from '../../theme/colors';
import { runGuardedSubmit } from '../../utils/submitGuard';
import { validateLoginForm } from '../../utils/validation';

export default function LoginScreen({ navigation }) {
  const { signIn, sessionNotice, clearSessionNotice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const submitLockRef = useRef(false);

  async function submit(demo = false) {
    await runGuardedSubmit(submitLockRef, async () => {
      const account = demo ? DEMO_ACCOUNT : { email, password };
      const validation = validateLoginForm(account);
      setErrors(validation.errors);
      setFailure('');
      clearSessionNotice();
      if (!validation.isValid) return;
      Keyboard.dismiss();
      setBusy(true);
      try {
        await signIn(account.email, account.password);
      } catch (error) {
        setFailure(error.message || 'Gagal masuk. Coba lagi.');
      } finally {
        setBusy(false);
      }
    });
  }

  return (
    <Screen top>
      <View style={styles.brandSpacer}>
        <Brand subtitle="Kesehatan Masyarakat & Akses Faskes" />
      </View>

      <View style={ui.tight}>
        <Text accessibilityRole="header" style={ui.title}>
          Jaga Kesehatanmu,{'\n'}Mulai dari Sini
        </Text>
        <Text style={ui.body}>
          Masuk untuk memantau kebiasaan harian, mengecek kesiapan faskes, dan melihat kondisi
          akses jalan.
        </Text>
      </View>

      {Boolean(sessionNotice) && (
        <View style={styles.sessionBanner} accessibilityLiveRegion="polite">
          <Icon name="alert-circle-outline" size={18} color={COLORS.warning} />
          <Text style={[styles.sessionBannerText, ui.grow]}>{sessionNotice}</Text>
        </View>
      )}

      <View style={ui.heroCard}>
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
            if (sessionNotice) clearSessionNotice();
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
            if (sessionNotice) clearSessionNotice();
          }}
        />
        <Notice error>{failure}</Notice>
        <Action label="Masuk" icon="log-in-outline" busy={busy} onPress={() => submit()} />
        <Action
          label="Masuk dengan akun demo"
          secondary
          disabled={busy}
          onPress={() => submit(true)}
        />
        <Text style={[ui.meta, styles.demoCaption]}>
          Akun demo ({DEMO_ACCOUNT.email}) disediakan khusus untuk pengujian dan demonstrasi.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Daftar akun baru"
        disabled={busy}
        onPress={() => navigation.navigate('Register')}
        style={({ pressed }) => [styles.registerLink, pressed && { opacity: 0.7 }]}
      >
        <Text style={ui.body}>
          Belum punya akun? <Text style={ui.accent}>Daftar sekarang</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandSpacer: { paddingTop: 6 },
  sessionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: 18,
    padding: 13,
  },
  sessionBannerText: {
    color: COLORS.warning,
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '600',
  },
  demoCaption: { textAlign: 'center' },
  registerLink: {
    minHeight: 48,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
