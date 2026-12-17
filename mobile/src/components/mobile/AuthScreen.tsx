import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { forgotPassword, loginUser, registerUser, resetPassword, setAuthSession } from './api';
import { useResponsiveLayout } from './useResponsiveLayout';

const colors = {
  background: '#f7f4fa',
  ink: '#071653',
  muted: '#5c6482',
  subtle: '#8b90a7',
  purple: '#6264b5',
  border: '#e8e5ef',
  white: '#ffffff',
};

type FieldIcon = 'mail' | 'lock' | 'user' | 'phone' | 'shield' | 'key' | 'eye' | 'eyeOff';
type AuthFieldProps = {
  label: string;
  icon: FieldIcon;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
  optional?: boolean;
  rightAction?: { label: string; onPress: () => void };
};

function FieldIconView({ name }: { name: FieldIcon }) {
  const paths: Record<FieldIcon, string> = {
    mail: 'M4 6h16v12H4z M4 7l8 6 8-6',
    lock: 'M5 10h14v10H5z M8 10V7a4 4 0 0 1 8 0v3',
    user: 'M20 21a8 8 0 0 0-16 0 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    phone: 'M5 3h14v18H5z M9 18h6',
    shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',
    key: 'M21 2l-2 2m-7.6 7.6a5 5 0 1 1-7.1 7.1 5 5 0 0 1 7.1-7.1z M15 9l-3 3m5-5-2 2',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    eyeOff: 'M3 3l18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a14.8 14.8 0 0 1-3.1 4.1 M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a10.7 10.7 0 0 0 3.8-.7',
  };
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d={paths[name]} stroke={colors.purple} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}

function AuthField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  showPassword = false,
  onTogglePassword,
  optional = false,
  rightAction,
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.fieldGroup}>
    <View style={styles.fieldLabelRow}>
      <Text style={styles.fieldLabel}>
        {label}{optional ? <Text style={styles.optional}> (opsional)</Text> : null}
      </Text>
      {rightAction ? <Text onPress={rightAction.onPress} style={styles.forgotLink}>{rightAction.label}</Text> : null}
    </View>
    <View style={[styles.inputWrap, focused && styles.inputFocused]}>
      <FieldIconView name={icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#68708b"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={icon === 'mail' ? 'email' : icon === 'phone' ? 'tel' : secureTextEntry ? 'password' : 'off'}
        secureTextEntry={secureTextEntry && !showPassword}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
      {onTogglePassword ? <Pressable onPress={onTogglePassword} accessibilityLabel={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} hitSlop={8}>
        <FieldIconView name={showPassword ? 'eyeOff' : 'eye'} />
      </Pressable> : null}
    </View>
  </View>;
}

function AuthButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable onPress={onPress} disabled={disabled} style={[styles.submitButton, disabled && styles.submitDisabled]}>
    <Text style={styles.submitText}>{title}</Text>
    <Text style={styles.submitArrow}>›</Text>
  </Pressable>;
}

function AuthLink({ lead, label, href }: { lead: string; label: string; href: string }) {
  return <Text style={styles.formFooter}>
    {lead}{' '}
    <Text style={styles.inlineLink} onPress={() => router.push(href as never)}>{label}</Text>
  </Text>;
}

export default function AuthScreen({ path, token, redirect }: { path: string; token?: string | string[]; redirect?: string | string[] }) {
  const { insets, topInset, bottomInset, gutter, isNarrow } = useResponsiveLayout();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const isRegister = path.includes('register');
  const isReset = path.includes('forgot-token') || (path.includes('forgot-password') && token !== undefined);
  const resetToken = Array.isArray(token) ? token[0] : token;
  const redirectPath = Array.isArray(redirect) ? redirect[0] : redirect;
  const authPath = (path: string) => `${path}${redirectPath ? `?redirect=${encodeURIComponent(redirectPath)}` : ''}`;
  const isForgot = !isRegister && !isReset && path.includes('forgot-password');

  const strength = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const strengthLabel = ['', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat'][strength];
  const strengthColor = ['#e8e5ef', '#dc2626', '#d97706', '#059669', colors.purple][strength];
  const hasResetToken = typeof resetToken === 'string' && resetToken.length > 0;

  const content = isRegister ? {
    eyebrow: 'Buat akunmu',
    title: 'Mulai dari satu momen.',
    description: 'Buat akun gratis dan temukan konser terbaik untukmu.',
  } : isReset ? {
    eyebrow: 'Atur ulang password',
    title: resetComplete ? 'Password berhasil diubah' : 'Buat password baru',
    description: 'Buat password baru yang kuat agar kamu bisa kembali masuk dan melanjutkan rencana konsermu.',
  } : isForgot ? {
    eyebrow: 'Bantuan masuk',
    title: 'Lupa password?',
    description: 'Masukkan email yang terhubung ke akunmu. Kami akan mengirim tautan untuk membuat password baru.',
  } : {
    eyebrow: 'Selamat datang kembali',
    title: 'Masuk ke akunmu',
    description: 'Masuk untuk menemukan konser dan menyimpan tiket digitalmu.',
  };

  const submit = async () => {
    setNotice('');
    setNoticeIsError(false);

    if (!email.trim() && (isRegister || isForgot || !isReset)) {
      setNotice('Email wajib diisi.');
      setNoticeIsError(true);
      return;
    }
    if ((isRegister || !isReset && !isForgot) && password.length < 8) {
      setNotice('Password minimal 8 karakter.');
      setNoticeIsError(true);
      return;
    }
    if (isRegister && name.trim().length < 3) {
      setNotice('Nama minimal 3 karakter.');
      setNoticeIsError(true);
      return;
    }
    if (isReset && password.length < 8) {
      setNotice('Password baru minimal 8 karakter.');
      setNoticeIsError(true);
      return;
    }
    if (isReset && password !== confirmPassword) {
      setNotice('Konfirmasi password tidak sama.');
      setNoticeIsError(true);
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        setNotice('Akun berhasil dibuat. Silakan masuk menggunakan email dan password kamu.');
      } else if (isForgot) {
        await forgotPassword(email.trim());
        setNotice('Jika email terdaftar, tautan reset password telah dikirim. Periksa kotak masuk atau folder spam.');
      } else if (isReset && hasResetToken) {
        await resetPassword(resetToken, password);
        setResetComplete(true);
        setNotice('Password berhasil diubah. Kamu sekarang dapat masuk dengan password baru.');
      } else {
        const result = await loginUser({ email: email.trim(), password });
        await setAuthSession(result.token, result.user);
        const isAdminRole = ['staff', 'admin', 'super_admin'].includes(result.user.role);
        const safeRedirect = redirectPath?.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : null;
        const destination = isAdminRole ? '/admin' : safeRedirect || '/home';
        router.replace(destination as never);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.');
      setNoticeIsError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return <View style={[styles.safe, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.page, { paddingTop: topInset + 16, paddingBottom: Math.max(bottomInset, 24) + 16, paddingHorizontal: gutter }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/' as never)} accessibilityLabel="Tixora beranda" style={styles.logoButton}>
          <Image
            source={require('@/assets/images/tixora-logo.png')}
            style={[styles.logo, isNarrow && styles.logoNarrow]}
            contentFit="contain"
            accessibilityLabel="Tixora"
          />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/' as never)} style={styles.backButton}>
          <Text style={styles.backArrow}>‹</Text>
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>
      </View>

      <View style={styles.formContent}>
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>{content.eyebrow}</Text>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.description}>{content.description}</Text>
        </View>

        {isReset && !hasResetToken ? <View style={styles.invalidToken}>
          <View style={styles.keyBadge}><FieldIconView name="key" /></View>
          <Text style={styles.invalidTitle}>Tautan tidak dapat digunakan</Text>
          <Text style={styles.invalidDescription}>
            Tautan pemulihan tidak ditemukan atau masa berlakunya telah habis. Minta tautan baru untuk membuat password.
          </Text>
          <AuthButton title="Minta tautan baru" onPress={() => router.replace(authPath('/forgot-password') as never)} />
        </View> : <>
          {resetComplete ? <AuthButton title="Kembali ke login" onPress={() => router.replace(authPath('/login') as never)} /> : isRegister ? <>
            <AuthField label="Nama Lengkap" icon="user" value={name} onChangeText={setName} placeholder="Masukkan nama lengkap" />
            <AuthField label="Email" icon="mail" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
            <AuthField label="No. Telepon" icon="phone" value={phone} onChangeText={setPhone} placeholder="0812 3456 7890" keyboardType="phone-pad" optional />
            <AuthField label="Password" icon="lock" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter" secureTextEntry showPassword={showPassword} onTogglePassword={() => setShowPassword((value) => !value)} />
            {password ? <View style={styles.strengthWrap}>
              <View style={styles.strengthBars}>{[1, 2, 3, 4].map((item) => <View key={item} style={[styles.strengthBar, { backgroundColor: item <= strength ? strengthColor : '#e8e5ef' }]} />)}</View>
              <Text style={[styles.strengthLabel, { color: strengthColor }]}>{strengthLabel}</Text>
            </View> : null}
            <AuthButton title={isSubmitting ? 'Membuat akun...' : 'Buat Akun Saya'} onPress={submit} disabled={isSubmitting} />
            <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>atau</Text><View style={styles.dividerLine} /></View>
            <AuthLink lead="Sudah punya akun?" label="Masuk di sini" href={authPath('/login')} />
          </> : isReset ? <>
            <AuthField label="Password baru" icon="lock" value={password} onChangeText={setPassword} placeholder="Buat password minimal 8 karakter" secureTextEntry showPassword={showPassword} onTogglePassword={() => setShowPassword((value) => !value)} />
            <AuthField label="Ulangi password baru" icon="shield" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Masukkan kembali password baru" secureTextEntry showPassword={showConfirmPassword} onTogglePassword={() => setShowConfirmPassword((value) => !value)} />
            <AuthButton title={isSubmitting ? 'Menyimpan password...' : 'Simpan password baru'} onPress={submit} disabled={isSubmitting} />
            <Text style={styles.centeredLink} onPress={() => router.replace(authPath('/login') as never)}>Kembali ke halaman login</Text>
          </> : isForgot ? <>
            <AuthField label="Email terdaftar" icon="mail" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
            <Text style={styles.helperText}>Tautan untuk membuat password baru akan dikirim ke alamat email ini.</Text>
            <AuthButton title={isSubmitting ? 'Mengirim tautan...' : 'Kirim tautan pemulihan'} onPress={submit} disabled={isSubmitting} />
            <AuthLink lead="Sudah ingat password?" label="Kembali ke login" href={authPath('/login')} />
          </> : <>
            <AuthField label="Email" icon="mail" value={email} onChangeText={setEmail} placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" />
            <AuthField
              label="Password"
              icon="lock"
              value={password}
              onChangeText={setPassword}
              placeholder="Masukkan password"
              autoCapitalize="none"
              secureTextEntry
              showPassword={showPassword}
              onTogglePassword={() => setShowPassword((value) => !value)}
              rightAction={{ label: 'Lupa password?', onPress: () => router.push(authPath('/forgot-password') as never) }}
            />
            <AuthButton title={isSubmitting ? 'Memproses...' : 'Masuk ke Tixora'} onPress={submit} disabled={isSubmitting} />
            <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>atau</Text><View style={styles.dividerLine} /></View>
            <AuthLink lead="Belum punya akun?" label="Buat akun gratis" href={authPath('/register')} />
          </>}
          {notice ? <Text accessibilityRole={noticeIsError ? 'alert' : 'text'} style={[styles.notice, !noticeIsError && styles.successNotice]}>{notice}</Text> : null}
        </>}
      </View>

      <Text style={styles.tagline}>Tixora | Temukan momen musikmu.</Text>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: { flex: 1, backgroundColor: colors.background },
  page: { alignSelf: 'center', width: '100%', maxWidth: 520 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  logoButton: { minHeight: 44, justifyContent: 'center' },
  logo: { width: 94, height: 46 },
  logoNarrow: { width: 78, height: 38 },
  backButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  backArrow: { color: colors.muted, fontSize: 23, lineHeight: 25 },
  backText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  formContent: { gap: 20 },
  intro: { gap: 9, marginBottom: 4 },
  eyebrow: { color: '#6d28d9', fontSize: 10, fontWeight: '900', letterSpacing: 1.6, textTransform: 'uppercase' },
  title: { color: colors.ink, fontSize: 29, lineHeight: 35, fontWeight: '900', letterSpacing: -0.5 },
  description: { color: '#514b60', fontSize: 14, lineHeight: 22 },
  fieldGroup: { gap: 8 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  optional: { color: colors.subtle, fontWeight: '400' },
  inputWrap: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: '#d9d6e2', backgroundColor: colors.white },
  inputFocused: { borderColor: colors.purple, backgroundColor: '#f7f4fa' },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, color: colors.ink, fontSize: 14 },
  forgotLink: { color: colors.purple, fontSize: 11, fontWeight: '700' },
  helperText: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: -10 },
  submitButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#6d6fc1', shadowColor: colors.purple, shadowOpacity: 0.24, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#fffdf2', fontSize: 14, fontWeight: '800' },
  submitArrow: { color: '#fffdf2', fontSize: 21, lineHeight: 23 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 13, marginVertical: 1 },
  dividerLine: { height: 1, flex: 1, backgroundColor: colors.border },
  dividerText: { color: colors.subtle, fontSize: 11 },
  formFooter: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  inlineLink: { color: colors.purple, fontWeight: '800' },
  centeredLink: { color: colors.purple, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  strengthWrap: { gap: 5, marginTop: -12 },
  strengthBars: { flexDirection: 'row', gap: 4 },
  strengthBar: { height: 4, flex: 1, borderRadius: 4 },
  strengthLabel: { fontSize: 10, fontWeight: '600' },
  invalidToken: { alignItems: 'center', gap: 12 },
  keyBadge: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2' },
  invalidTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', textAlign: 'center' },
  invalidDescription: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  notice: { padding: 12, borderRadius: 12, backgroundColor: '#fef2f2', color: '#b42318', fontSize: 12, lineHeight: 18 },
  successNotice: { backgroundColor: '#ecfdf3', color: '#067647' },
  tagline: { marginTop: 22, color: colors.subtle, fontSize: 10, textAlign: 'center' },
});
