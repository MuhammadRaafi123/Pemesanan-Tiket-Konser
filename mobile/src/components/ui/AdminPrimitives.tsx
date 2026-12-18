import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Defs, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { mediaUrl } from '@/components/mobile/api';
import { useResponsiveLayout } from '@/components/mobile/useResponsiveLayout';
import { AdminTheme, FontFamilies, Radii } from '@/theme/designSystem';
import { AdminIcon, type AdminIconName } from './AppIcons';

const C = AdminTheme.colors;

const ContentWidthContext = createContext<number | null>(null);

export function useAdminContentWidth(maxWidth = 1160) {
  const measured = useContext(ContentWidthContext);
  const { innerWidth } = useResponsiveLayout();
  return measured ?? Math.min(innerWidth, maxWidth);
}

export function gridItemWidth(availableWidth: number, columns: number, gap = 12): number | `${number}%` {
  if (columns <= 1) return '100%';
  return Math.floor((availableWidth - gap * (columns - 1)) / columns);
}

export function Text({ style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style);
  const weight = String(flat?.fontWeight ?? '400');
  return (
    <NativeText
      {...props}
      style={[style, { fontFamily: FontFamilies.jakarta[weight] || FontFamilies.jakarta['400'] }]}
    />
  );
}

export function TextInput({ style, ...props }: TextInputProps) {
  const flat = StyleSheet.flatten(style);
  const weight = String(flat?.fontWeight ?? '400');
  return (
    <NativeTextInput
      {...props}
      style={[style, { fontFamily: FontFamilies.jakarta[weight] || FontFamilies.jakarta['400'] }]}
    />
  );
}

/**
 * Renders a linear gradient fill behind children using react-native-svg so
 * gradient CTAs and avatar badges match the website across iOS, Android, and Web.
 */
export function GradientBackdrop({
  colors,
  radius = 12,
  horizontal = true,
}: {
  colors: readonly [string, string];
  radius?: number;
  horizontal?: boolean;
}) {
  const gradId = `grad-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <SvgGradient
            id={gradId}
            x1="0%"
            y1="0%"
            x2="100%"
            y2={horizontal ? '0%' : '100%'}
          >
            <Stop offset="0%" stopColor={colors[0]} />
            <Stop offset="100%" stopColor={colors[1]} />
          </SvgGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}

export function useAdminResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    setFetching(true);
    try {
      setData(await loader());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Data gagal dimuat.');
    } finally {
      setLoading(false);
      setFetching(false);
    }
  }, [loader]);

  const updateData = useCallback((update: (current: T | null) => T | null) => {
    setData(update);
  }, []);

  useEffect(() => {
    let active = true;
    loader()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Data gagal dimuat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loader]);

  return { data, loading, fetching, error, refresh, updateData };
}

export function PageFrame({
  eyebrow,
  eyebrowIcon,
  title,
  subtitle,
  actions,
  children,
  maxWidth = 1120,
}: {
  eyebrow: string;
  eyebrowIcon?: AdminIconName;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  maxWidth?: number;
}) {
  const { bottomInset, gutter, insets, innerWidth, isTablet, isDesktop } = useResponsiveLayout();
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const horizontalPad = Math.max(gutter, insets.left, insets.right);
  const effectiveWidth = measuredWidth ?? Math.min(innerWidth, maxWidth);
  const wideHeader = (isTablet || isDesktop) && effectiveWidth >= 560;

  return (
    <ScrollView
      style={s.pageScroll}
      contentContainerStyle={{
        paddingTop: wideHeader ? 24 : 16,
        paddingBottom: Math.max(bottomInset, 24) + 32,
        paddingHorizontal: horizontalPad,
        alignItems: 'center',
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={{ width: '100%', maxWidth }}
        onLayout={(event) => {
          const next = Math.round(event.nativeEvent.layout.width);
          if (next > 0 && next !== measuredWidth) setMeasuredWidth(next);
        }}
      >
        <ContentWidthContext.Provider value={effectiveWidth}>
          <View style={[s.pageHeader, wideHeader && s.pageHeaderWide]}>
            <View style={s.pageHeaderText}>
              <View style={s.eyebrowRow}>
                {eyebrowIcon ? <AdminIcon name={eyebrowIcon} size={14} color={C.primaryHighlight} /> : null}
                <Text style={s.eyebrow}>{eyebrow}</Text>
              </View>
              <Text style={s.pageTitle}>{title}</Text>
              {subtitle ? <Text style={s.pageSubtitle}>{subtitle}</Text> : null}
            </View>
            {actions ? <View style={s.headerActions}>{actions}</View> : null}
          </View>
          <View style={s.pageContent}>{children}</View>
        </ContentWidthContext.Provider>
      </View>
    </ScrollView>
  );
}

export function AdminCard({
  children,
  style,
  radius = Radii.xl,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}) {
  return <View style={[s.card, { borderRadius: radius }, style]}>{children}</View>;
}

export function Label({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <Text style={s.label}>
      {children}
      {optional ? <Text style={s.optionalLabel}> (opsional)</Text> : null}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle | any> }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export type ButtonVariant = 'gradient' | 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';

export function AdminButton({
  label,
  icon,
  iconRight,
  onPress,
  variant = 'primary',
  gradientColors = AdminTheme.gradients.primary,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: {
  label: string;
  icon?: AdminIconName;
  iconRight?: AdminIconName;
  onPress: () => void;
  variant?: ButtonVariant;
  gradientColors?: readonly [string, string];
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const isGradient = variant === 'gradient';
  const textColor =
    isGradient || variant === 'primary'
      ? '#ffffff'
      : variant === 'danger'
        ? C.rose
        : variant === 'success'
          ? C.emerald
          : variant === 'ghost'
            ? C.primaryHighlight
            : C.primaryHighlight;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.btnBase,
        variant === 'primary' && s.btnPrimary,
        isGradient && s.btnGradient,
        variant === 'secondary' && s.btnSecondary,
        variant === 'danger' && s.btnDanger,
        variant === 'success' && s.btnSuccess,
        variant === 'ghost' && s.btnGhost,
        pressed && !(disabled || loading) && s.pressed,
        (disabled || loading) && s.disabled,
        style,
      ]}
    >
      {isGradient ? <GradientBackdrop colors={gradientColors} radius={Radii.md} /> : null}
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        <AdminIcon name={icon} size={15} color={textColor} />
      ) : null}
      <Text style={[s.btnText, { color: textColor }]}>{label}</Text>
      {iconRight && !loading ? <AdminIcon name={iconRight} size={15} color={textColor} /> : null}
    </Pressable>
  );
}

export type BadgeTone = 'emerald' | 'amber' | 'rose' | 'slate' | 'indigo' | 'blue' | 'violet';

export function StatusBadge({ label, tone = 'slate' }: { label: string; tone?: BadgeTone }) {
  const palette: Record<BadgeTone, { bg: string; border: string; text: string }> = {
    emerald: { bg: C.emeraldBg, border: C.emeraldBorder, text: C.emerald },
    amber: { bg: C.amberBg, border: C.amberBorder, text: C.amber },
    rose: { bg: C.roseBg, border: C.roseBorder, text: C.rose },
    slate: { bg: C.slateBg, border: C.slateBorder, text: C.slate },
    indigo: { bg: C.primarySoft, border: C.primaryBorder, text: C.primaryDark },
    blue: { bg: C.blueSoft, border: '#bfdbfe', text: '#1d4ed8' },
    violet: { bg: C.violetSoft, border: '#ddd6fe', text: '#6d28d9' },
  };
  const colors = palette[tone];
  return (
    <View style={[s.badge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <Text style={[s.badgeText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon,
  tone = 'indigo',
  width,
  compact = false,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: AdminIconName;
  tone?: 'blue' | 'purple' | 'violet' | 'indigo';
  width?: number | `${number}%`;
  compact?: boolean;
}) {
  const toneMap = {
    blue: { bg: C.blueSoft, fg: C.blue },
    purple: { bg: C.purpleSoft, fg: C.purple },
    violet: { bg: C.violetSoft, fg: C.violet },
    indigo: { bg: C.primarySoft, fg: C.primary },
  }[tone];

  return (
    <AdminCard style={[s.statCard, compact && s.statCardCompact, width ? { width } : null]}>
      <View style={[s.statTop, compact && s.statTopCompact]}>
        <View style={s.flexOne}>
          <Text numberOfLines={2} style={[s.statLabel, compact && s.statLabelCompact]}>
            {label}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            style={[s.statValue, compact && s.statValueCompact]}
          >
            {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
          </Text>
        </View>
        <View style={[s.statIconBox, compact && s.statIconBoxCompact, { backgroundColor: toneMap.bg }]}>
          <AdminIcon name={icon} size={compact ? 15 : 18} color={toneMap.fg} />
        </View>
      </View>
      {note ? (
        <View style={s.statFoot}>
          <AdminIcon name="trendingUp" size={12} color="#10b981" />
          <Text numberOfLines={1} style={s.statNote}>
            {note}
          </Text>
        </View>
      ) : null}
    </AdminCard>
  );
}

export function NoticeBanner({ message, tone = 'success' }: { message: string; tone?: 'success' | 'error' | 'warning' }) {
  if (!message) return null;
  const stylesByTone = {
    success: { bg: C.emeraldBg, border: C.emeraldBorder, fg: C.emeraldText, icon: 'checkCircle' as const },
    error: { bg: C.roseBg, border: C.roseBorder, fg: C.roseText, icon: 'alertCircle' as const },
    warning: { bg: C.amberBg, border: C.amberBorder, fg: C.amber, icon: 'alertCircle' as const },
  }[tone];

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      style={[s.noticeBox, { backgroundColor: stylesByTone.bg, borderColor: stylesByTone.border }]}
    >
      <AdminIcon name={stylesByTone.icon} size={16} color={stylesByTone.fg} />
      <Text style={[s.noticeText, { color: stylesByTone.fg }]}>{message}</Text>
    </View>
  );
}

export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <View style={s.centerState}>
      <ActivityIndicator size="small" color={C.primary} />
      <Text style={s.loadingText}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <AdminCard style={s.errorCard}>
      <View style={s.errorIconBox}>
        <AdminIcon name="alertCircle" size={20} color={C.rose} />
      </View>
      <Text accessibilityRole="alert" style={s.errorTitle}>
        Gagal memuat data
      </Text>
      <Text style={s.errorMessage}>{message}</Text>
      <AdminButton label="Coba lagi" icon="refreshCw" variant="secondary" onPress={onRetry} />
    </AdminCard>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: AdminIconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <AdminCard style={s.emptyCard}>
      <View style={s.emptyIconBox}>
        <AdminIcon name={icon} size={22} color={C.primaryHighlight} />
      </View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyDesc}>{description}</Text>
      {action ? <View style={s.emptyAction}>{action}</View> : null}
    </AdminCard>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={s.searchWrap}>
      <AdminIcon name="search" size={16} color={C.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.placeholder}
        style={s.searchInput}
        returnKeyType="search"
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hapus pencarian"
          onPress={() => onChangeText('')}
          style={s.clearBtn}
        >
          <AdminIcon name="x" size={14} color={C.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function FilterChips<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipsRow}>
      {items.map((item) => {
        const active = value === item.value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(item.value)}
            style={[s.chip, active && s.chipActive]}
          >
            <Text style={[s.chipText, active && s.chipTextActive]}>
              {item.label}
              {item.count !== undefined ? ` (${item.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  secureTextEntry,
  maxLength,
  readOnly = false,
  optional = false,
  helperText,
  leftIcon,
  rightToggle,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
  maxLength?: number;
  readOnly?: boolean;
  optional?: boolean;
  helperText?: string;
  leftIcon?: AdminIconName;
  rightToggle?: { icon: AdminIconName; label: string; onPress: () => void };
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={s.fieldGroup}>
      <Label optional={optional}>{label}</Label>
      <View
        style={[
          s.inputWrap,
          multiline && s.inputWrapMultiline,
          readOnly && s.inputReadOnly,
          focused && !readOnly && s.inputFocused,
        ]}
      >
        {leftIcon ? <AdminIcon name={leftIcon} size={16} color={C.muted} /> : null}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          editable={!readOnly}
          placeholder={placeholder}
          placeholderTextColor={C.placeholder}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          maxLength={maxLength}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[s.inputInner, multiline && s.multilineInner, readOnly && s.inputReadOnlyText]}
        />
        {rightToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rightToggle.label}
            onPress={rightToggle.onPress}
            style={s.inputToggleBtn}
          >
            <AdminIcon name={rightToggle.icon} size={16} color={C.primaryHighlight} />
          </Pressable>
        ) : null}
      </View>
      {helperText ? <Text style={s.helperText}>{helperText}</Text> : null}
    </View>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  helperText,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  helperText?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((item) => item.value === value)?.label || 'Pilih';

  return (
    <View style={s.fieldGroup}>
      <Label>{label}</Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        style={[s.selectBtn, disabled && s.inputReadOnly]}
      >
        <Text numberOfLines={1} style={[s.selectText, disabled && s.inputReadOnlyText]}>
          {selected}
        </Text>
        <AdminIcon name="chevronDown" size={16} color={C.muted} />
      </Pressable>
      {open && !disabled ? (
        <View style={s.pickerList}>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={s.pickerListScroll}>
            {options.map((item) => {
              const active = item.value === value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  style={[s.pickerOption, active && s.pickerOptionActive]}
                >
                  <Text style={[s.pickerOptionText, active && s.pickerOptionTextActive]}>{item.label}</Text>
                  {active ? <AdminIcon name="check" size={15} color={C.primary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
      {helperText ? <Text style={s.helperText}>{helperText}</Text> : null}
    </View>
  );
}

export function FormSheet({
  visible,
  eyebrow = 'TIXORA · ADMIN',
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = 620,
}: {
  visible: boolean;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
}) {
  const { height, width } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={s.sheetOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup dialog"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            s.sheetCard,
            {
              maxHeight: Math.min(height * 0.9, 780),
              width: Math.min(width - 24, maxWidth),
            },
          ]}
        >
          <View style={s.sheetHeader}>
            <View style={s.flexOne}>
              <Text style={s.sheetEyebrow}>{eyebrow}</Text>
              <Text style={s.sheetTitle}>{title}</Text>
              {subtitle ? <Text style={s.sheetSubtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              onPress={onClose}
              style={s.closeIconBtn}
            >
              <AdminIcon name="x" size={18} color={C.body} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sheetBody}>
            {children}
          </ScrollView>
          {footer ? <View style={s.sheetFooter}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  loading = false,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { width } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (!loading) onCancel(); }}>
      <View style={s.sheetOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup konfirmasi"
          disabled={loading}
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={[s.confirmCard, { width: Math.min(width - 32, 420) }]}>
          <View style={s.confirmIconWrap}>
            <AdminIcon name="alertCircle" size={24} color={C.rose} />
          </View>
          <Text style={s.confirmTitle}>{title}</Text>
          <Text style={s.confirmDesc}>{description}</Text>
          <View style={s.confirmActions}>
            <AdminButton
              label={cancelLabel}
              variant="secondary"
              disabled={loading}
              onPress={onCancel}
              style={s.flexOne}
            />
            <AdminButton
              label={confirmLabel}
              variant="danger"
              loading={loading}
              onPress={onConfirm}
              style={s.flexOne}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function pickerDate(value: string) {
  const [datePart, timePart = '00:00'] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day, hour || 0, minute || 0);
}

function localDateValue(value: Date) {
  const part = (n: number) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${part(value.getMonth() + 1)}-${part(value.getDate())}`;
}

function localTimeValue(value: Date) {
  const part = (n: number) => String(n).padStart(2, '0');
  return `${part(value.getHours())}:${part(value.getMinutes())}`;
}

export function DateTimeFields({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);
  const [datePart, timePart = ''] = value.split('T');
  const pickerValue = pickerDate(value);

  const applyPicker = (_event: unknown, selectedDate: Date) => {
    const selectedDatePart = pickerMode === 'date' ? localDateValue(selectedDate) : datePart || localDateValue(new Date());
    const selectedTimePart = pickerMode === 'time' ? localTimeValue(selectedDate) : timePart || '19:00';
    onChange(`${selectedDatePart}T${selectedTimePart}`);
    if (Platform.OS === 'android' || Platform.OS === 'web') setPickerMode(null);
  };

  if (Platform.OS === 'web') {
    return (
      <Field
        label="Tanggal & waktu (WIB)"
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DDTHH:mm"
        helperText="Format contoh: 2026-12-25T19:00 (WIB / UTC+7)"
      />
    );
  }

  return (
    <View style={s.fieldGroup}>
      <Label>Tanggal & waktu (WIB)</Label>
      <View style={s.twoFields}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pilih tanggal: ${datePart || 'belum dipilih'}`}
          onPress={() => setPickerMode('date')}
          style={s.dateTimeBtn}
        >
          <AdminIcon name="calendarDays" size={15} color={C.primaryHighlight} />
          <Text style={s.dateTimeText}>{datePart || 'Pilih tanggal'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pilih jam: ${timePart || 'belum dipilih'}`}
          onPress={() => setPickerMode('time')}
          style={s.dateTimeBtn}
        >
          <AdminIcon name="clock" size={15} color={C.primaryHighlight} />
          <Text style={s.dateTimeText}>{timePart || 'Pilih jam'}</Text>
        </Pressable>
      </View>
      {pickerMode ? (
        <View style={s.nativePickerWrap}>
          <DateTimePicker
            value={pickerValue}
            mode={pickerMode}
            presentation="dialog"
            display={Platform.OS === 'ios' ? 'compact' : 'default'}
            accentColor={C.primary}
            is24Hour
            locale={Platform.OS === 'ios' ? 'id_ID' : undefined}
            timeZoneName={Platform.OS === 'ios' ? 'Asia/Jakarta' : undefined}
            onValueChange={applyPicker}
            onDismiss={() => setPickerMode(null)}
            style={s.nativePicker}
          />
          {Platform.OS === 'ios' ? (
            <AdminButton label="Selesai" variant="secondary" onPress={() => setPickerMode(null)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function ImagePickerControl({
  image,
  setImage,
  existingUri,
  label = 'Pilih gambar',
  helperText = 'JPG, PNG, atau WEBP, maksimal 5 MB.',
}: {
  image: ImagePicker.ImagePickerAsset | null;
  setImage: (image: ImagePicker.ImagePickerAsset | null) => void;
  existingUri?: string | null;
  label?: string;
  helperText?: string;
}) {
  const uri = image?.uri || mediaUrl(existingUri);

  const choose = () => {
    void ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.86,
    })
      .then((result) => {
        if (result.canceled) return;
        const picked = result.assets[0];
        if (picked.fileSize && picked.fileSize > 5 * 1024 * 1024) {
          Alert.alert('Ukuran gambar terlalu besar', 'Pilih file berukuran maksimal 5 MB.');
          return;
        }
        if (picked.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(picked.mimeType)) {
          Alert.alert('Format gambar tidak didukung', 'Pilih gambar JPG, PNG, atau WEBP.');
          return;
        }
        setImage(picked);
      })
      .catch((err: unknown) => {
        Alert.alert('Gambar tidak dapat dibuka', err instanceof Error ? err.message : 'Coba pilih gambar lain.');
      });
  };

  return (
    <View style={s.fieldGroup}>
      <Label>{label}</Label>
      <View style={s.imageRow}>
        {uri ? (
          <Image source={{ uri }} resizeMode="cover" style={s.imagePreview} />
        ) : (
          <View style={s.imagePlaceholder}>
            <AdminIcon name="image" size={22} color={C.muted} />
          </View>
        )}
        <Pressable accessibilityRole="button" onPress={choose} style={s.imagePickBtn}>
          <Text style={s.imagePickBtnText}>{uri ? 'Ubah gambar' : 'Pilih dari galeri'}</Text>
        </Pressable>
        {image ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hapus pilihan gambar"
            onPress={() => setImage(null)}
            style={s.closeIconBtn}
          >
            <AdminIcon name="x" size={16} color={C.body} />
          </Pressable>
        ) : null}
      </View>
      {helperText ? <Text style={s.helperText}>{helperText}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  pageScroll: { flex: 1, backgroundColor: C.canvas },
  pageHeader: {
    flexDirection: 'column',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 18,
  },
  pageHeaderWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  pageHeaderText: { flexShrink: 1, minWidth: 0 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyebrow: {
    color: C.primaryHighlight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  pageTitle: {
    marginTop: 6,
    color: C.ink,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    marginTop: 4,
    color: C.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  pageContent: {
    marginTop: 18,
    gap: 14,
  },
  card: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    padding: 16,
    gap: 12,
    ...(AdminTheme.shadow.panel ?? {}),
  },
  label: {
    color: C.bodySecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  optionalLabel: {
    color: C.muted,
    fontWeight: '400',
  },
  muted: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  btnBase: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  btnPrimary: {
    borderColor: C.primary,
    backgroundColor: C.primary,
    ...(AdminTheme.shadow.cta ?? {}),
  },
  btnGradient: {
    borderColor: 'transparent',
    ...(AdminTheme.shadow.cta ?? {}),
  },
  btnSecondary: {
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
  },
  btnDanger: {
    borderColor: C.roseBorder,
    backgroundColor: C.roseBg,
  },
  btnSuccess: {
    borderColor: C.emeraldBorder,
    backgroundColor: C.emeraldBg,
  },
  btnGhost: {
    borderColor: 'transparent',
    backgroundColor: C.primaryTint,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statCard: {
    gap: 10,
    padding: 15,
    flexGrow: 1,
  },
  statCardCompact: {
    gap: 8,
    padding: 12,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  statTopCompact: {
    gap: 6,
  },
  statLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  statLabelCompact: {
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  statValue: {
    marginTop: 6,
    color: C.ink,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statValueCompact: {
    marginTop: 4,
    fontSize: 18,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconBoxCompact: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
  },
  statFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 10,
  },
  statNote: {
    flex: 1,
    color: C.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  centerState: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  errorCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  errorIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.lg,
    backgroundColor: C.roseBg,
    borderWidth: 1,
    borderColor: C.roseBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    color: C.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  errorMessage: {
    color: C.roseText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.lg,
    backgroundColor: C.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: C.ink,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 320,
  },
  emptyAction: {
    marginTop: 6,
  },
  searchWrap: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: C.borderInput,
    borderRadius: Radii.md,
    backgroundColor: C.inputBg,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: C.ink,
    fontSize: 13,
    paddingVertical: 10,
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.xs,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.sm,
    backgroundColor: C.surfaceTint,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 14,
  },
  chipActive: {
    backgroundColor: C.surface,
    borderColor: C.primaryBorder,
    ...(AdminTheme.shadow.panel ?? {}),
  },
  chipText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: C.primaryDark,
  },
  fieldGroup: {
    gap: 6,
  },
  inputWrap: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: C.borderInput,
    borderRadius: Radii.md,
    backgroundColor: C.canvasSoft,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: {
    minHeight: 96,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  inputReadOnly: {
    backgroundColor: C.inputReadOnly,
    borderColor: C.border,
  },
  inputFocused: {
    borderColor: C.primary,
    backgroundColor: C.surface,
  },
  inputInner: {
    flex: 1,
    minWidth: 0,
    color: C.ink,
    fontSize: 13,
    paddingVertical: 10,
  },
  multilineInner: {
    minHeight: 76,
    paddingVertical: 2,
  },
  inputReadOnlyText: {
    color: C.bodySecondary,
  },
  inputToggleBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  helperText: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  selectBtn: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: C.borderInput,
    borderRadius: Radii.md,
    backgroundColor: C.inputBg,
    paddingHorizontal: 12,
  },
  selectText: {
    flex: 1,
    color: C.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerList: {
    maxHeight: 220,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radii.md,
    backgroundColor: C.surface,
  },
  pickerListScroll: { flexGrow: 0 },
  pickerOption: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingHorizontal: 12,
  },
  pickerOptionActive: {
    backgroundColor: C.primarySoft,
  },
  pickerOptionText: {
    color: C.body,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerOptionTextActive: {
    color: C.primaryDark,
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.scrim,
    padding: 12,
  },
  sheetCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radii.dialog,
    backgroundColor: C.surface,
    ...(AdminTheme.shadow.lift ?? {}),
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  sheetEyebrow: {
    color: C.primaryHighlight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  sheetTitle: {
    marginTop: 4,
    color: C.inkDeep,
    fontSize: 18,
    fontWeight: '800',
  },
  sheetSubtitle: {
    marginTop: 3,
    color: C.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  closeIconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    gap: 14,
    padding: 18,
  },
  sheetFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  confirmCard: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radii.dialog,
    backgroundColor: C.surface,
    padding: 22,
    alignItems: 'center',
    gap: 10,
    ...(AdminTheme.shadow.lift ?? {}),
  },
  confirmIconWrap: {
    width: 50,
    height: 50,
    borderRadius: Radii.lg,
    backgroundColor: C.roseBg,
    borderWidth: 1,
    borderColor: C.roseBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  confirmTitle: {
    color: C.ink,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  confirmDesc: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 8,
  },
  twoFields: { flexDirection: 'row', gap: 10 },
  dateTimeBtn: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.borderInput,
    borderRadius: Radii.md,
    backgroundColor: C.inputBg,
    paddingHorizontal: 12,
  },
  dateTimeText: {
    color: C.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  nativePickerWrap: {
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radii.md,
    padding: 10,
  },
  nativePicker: { alignSelf: 'stretch' },
  imageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  imagePreview: {
    width: 64,
    height: 64,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceMuted,
  },
  imagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePickBtn: {
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.primaryBorder,
    borderRadius: Radii.md,
    backgroundColor: C.primaryTint,
    paddingHorizontal: 14,
  },
  imagePickBtnText: {
    color: C.primaryDark,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
