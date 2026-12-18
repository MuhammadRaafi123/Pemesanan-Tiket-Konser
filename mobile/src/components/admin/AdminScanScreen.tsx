import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { apiPost } from '@/components/mobile/api';
import {
  AdminButton,
  AdminCard,
  GradientBackdrop,
  PageFrame,
  StatusBadge,
  Text,
  useAdminContentWidth,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import { formatAdminDate } from './adminHelpers';

const C = AdminTheme.colors;

type CheckInResult = {
  order_code: string;
  checked_in_at: string;
  items: { name: string; quantity: number; event?: string }[];
  event?: { title?: string; location?: string } | null;
};

function ScanStage({
  cameraOn,
  torch,
  busy,
  result,
  problem,
  onToggleTorch,
  onStopCamera,
  onStartCamera,
  onScan,
  onCameraError,
}: {
  cameraOn: boolean;
  torch: boolean;
  busy: boolean;
  result: CheckInResult | null;
  problem: string;
  onToggleTorch: () => void;
  onStopCamera: () => void;
  onStartCamera: () => void;
  onScan: (data: string) => void;
  onCameraError: (message: string) => void;
}) {
  const contentWidth = useAdminContentWidth(900);
  const stackFacts = contentWidth < 400;
  const frameHeight = Math.min(Math.max(contentWidth * 0.85, 240), 420);
  const guideSize = Math.min(Math.round(contentWidth * 0.56), 210);

  return (
    <AdminCard radius={Radii.dialog} style={s.stageCard}>
      <View style={s.stageHeader}>
        <GradientBackdrop colors={AdminTheme.gradients.headerSoft} radius={0} />
        <View style={s.stageHeaderLeft}>
          <View style={s.scanIconBadge}>
            <AdminIcon name="scanLine" size={19} color={C.primary} />
          </View>
          <View style={s.flexOne}>
            <Text style={s.stageEyebrow}>Tixora · Check-in</Text>
            <Text numberOfLines={1} style={s.stageTitle}>
              Pemindai tiket
            </Text>
          </View>
        </View>
        <StatusBadge
          label={cameraOn ? 'Kamera aktif' : busy ? 'Memvalidasi' : 'Siap scan'}
          tone={cameraOn ? 'emerald' : busy ? 'violet' : 'indigo'}
        />
      </View>

      <View style={s.stageBody}>
        {cameraOn ? (
          <View style={[s.cameraFrame, { height: frameHeight }]}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => onScan(data)}
              onMountError={({ message }) => onCameraError(message || 'Kamera tidak dapat dimulai.')}
            />
            <View pointerEvents="none" style={[s.scanGuide, { width: guideSize, height: guideSize }]}>
              <View style={s.cornerTopLeft} />
              <View style={s.cornerTopRight} />
              <View style={s.cornerBottomLeft} />
              <View style={s.cornerBottomRight} />
            </View>
            {Platform.OS !== 'web' ? (
              <View style={s.torchWrap}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={torch ? 'Matikan lampu kamera' : 'Nyalakan lampu kamera'}
                  onPress={onToggleTorch}
                  style={s.cameraControlBtn}
                >
                  <Text style={s.cameraControlText}>{torch ? 'Lampu mati' : 'Lampu nyala'}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={s.idleStage}>
            <View style={s.qrHeroBadge}>
              {busy ? (
                <ActivityIndicator size="large" color={C.primary} />
              ) : (
                <AdminIcon name="qrCode" size={34} color={C.primary} />
              )}
            </View>
            <Text style={s.idleTitle}>
              {busy ? 'Memvalidasi tiket...' : 'Siap memindai tiket'}
            </Text>
            <Text style={s.idleDesc}>
              {busy
                ? 'Memeriksa keabsahan kode QR di server.'
                : 'Tekan tombol mulai, lalu arahkan QR tiket ke bingkai. QR hanya bisa digunakan satu kali.'}
            </Text>
          </View>
        )}

        {problem ? (
          <View accessibilityRole="alert" style={s.errorBox}>
            <AdminIcon name="alertCircle" size={20} color={C.rose} />
            <Text style={s.errorTitle}>Tiket tidak dapat digunakan</Text>
            <Text style={s.errorDesc}>{problem}</Text>
            <AdminButton
              label="Scan ulang"
              icon="refreshCw"
              variant="danger"
              onPress={onStartCamera}
            />
          </View>
        ) : null}

        {result ? (
          <View style={s.resultCard}>
            <View style={s.resultHeader}>
              <View style={s.resultIconBox}>
                <AdminIcon name="checkCircle" size={24} color={C.primary} />
              </View>
              <View style={s.flexOne}>
                <Text style={s.resultEyebrow}>Check-in berhasil</Text>
                <Text style={s.resultTitle}>Tiket valid</Text>
              </View>
            </View>

            {result.event?.title ? (
              <View>
                <Text style={s.factLabel}>Event</Text>
                <Text style={s.eventName}>{result.event.title}</Text>
              </View>
            ) : null}

            <View style={[s.factGrid, stackFacts && s.factGridStacked]}>
              <View style={s.factBox}>
                <Text style={s.factLabel}>Kode order</Text>
                <Text style={s.factCode}>{result.order_code}</Text>
              </View>
              <View style={s.factBox}>
                <Text style={s.factLabel}>Waktu masuk</Text>
                <Text style={s.factValue}>{formatAdminDate(result.checked_in_at, true)}</Text>
              </View>
            </View>

            {result.event?.location ? (
              <View style={s.locationRow}>
                <AdminIcon name="mapPin" size={14} color={C.primaryHighlight} />
                <Text style={s.locationText}>{result.event.location}</Text>
              </View>
            ) : null}

            <View style={s.ticketListBlock}>
              <Text style={s.factLabel}>Tiket</Text>
              {result.items.map((item, idx) => (
                <View key={`${item.name}-${idx}`} style={s.ticketListItem}>
                  <Text style={s.ticketItemName}>{item.name}</Text>
                  <View style={s.qtyPill}>
                    <Text style={s.qtyPillText}>× {item.quantity}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={s.verifiedNote}>
              <AdminIcon name="check" size={14} color={C.emerald} />
              <Text style={s.verifiedNoteText}>
                Tiket sudah tercatat masuk dan tidak bisa digunakan ulang.
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={s.stageFooter}>
        <Text style={s.footerHint}>
          {cameraOn
            ? 'Arahkan QR tiket ke dalam bingkai.'
            : 'Gunakan kamera untuk memindai QR tiket masuk.'}
        </Text>
        {cameraOn ? (
          <AdminButton
            label="Matikan kamera"
            icon="cameraOff"
            variant="secondary"
            onPress={onStopCamera}
          />
        ) : (
          <AdminButton
            label={result ? 'Scan tiket berikutnya' : 'Mulai scan'}
            icon="camera"
            variant="gradient"
            gradientColors={AdminTheme.gradients.action}
            disabled={busy}
            onPress={onStartCamera}
          />
        )}
      </View>
    </AdminCard>
  );
}

export function AdminScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOn, setCameraOn] = useState(false);
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [problem, setProblem] = useState('');
  const processing = useRef(false);

  const scan = async (qrData: string) => {
    if (processing.current) return;
    processing.current = true;
    setCameraOn(false);
    setBusy(true);
    setProblem('');
    setResult(null);
    try {
      setResult(await apiPost<CheckInResult>('/tickets/scan', { qr_data: qrData }));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Tiket tidak dapat digunakan.');
    } finally {
      setBusy(false);
      processing.current = false;
    }
  };

  const startCamera = async () => {
    setProblem('');
    setResult(null);
    try {
      if (!permission?.granted) {
        const requested = await requestPermission();
        if (!requested.granted) {
          setProblem(
            requested.canAskAgain
              ? 'Izin kamera diperlukan untuk memindai QR tiket.'
              : 'Izin kamera ditolak. Ubah izin kamera Tixora melalui pengaturan perangkat.',
          );
          return;
        }
      }
      setCameraOn(true);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Kamera tidak dapat dibuka.');
    }
  };

  return (
    <PageFrame
      eyebrow="Tixora · Check-in"
      eyebrowIcon="scanLine"
      title="Pemindai tiket"
      subtitle="Pindai QR tiket untuk memvalidasi dan mencatat check-in."
      maxWidth={900}
    >
      <ScanStage
        cameraOn={cameraOn}
        torch={torch}
        busy={busy}
        result={result}
        problem={problem}
        onToggleTorch={() => setTorch((v) => !v)}
        onStopCamera={() => setCameraOn(false)}
        onStartCamera={() => void startCamera()}
        onScan={(data) => void scan(data)}
        onCameraError={(msg) => {
          setCameraOn(false);
          setProblem(msg);
        }}
      />
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  stageCard: { padding: 0, overflow: 'hidden', gap: 0 },
  stageHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 14,
    overflow: 'hidden',
  },
  stageHeaderLeft: { flex: 1, minWidth: 160, flexDirection: 'row', alignItems: 'center', gap: 12 },
  scanIconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.primaryBorder,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageEyebrow: {
    color: C.primaryHighlight,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  stageTitle: { marginTop: 2, color: C.inkDeep, fontSize: 16, fontWeight: '800' },
  stageBody: { padding: 16, gap: 14, backgroundColor: C.surfaceSubtle },
  cameraFrame: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.xl,
    backgroundColor: '#101a35',
  },
  scanGuide: { width: 196, height: 196 },
  cornerTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 34,
    height: 34,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
    borderColor: C.primary,
  },
  cornerTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 34,
    height: 34,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
    borderColor: C.violet,
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 34,
    height: 34,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
    borderColor: C.violet,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 34,
    height: 34,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
    borderColor: C.primary,
  },
  torchWrap: {
    position: 'absolute',
    right: 12,
    bottom: 12,
  },
  cameraControlBtn: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: Radii.md,
    backgroundColor: 'rgba(12,22,52,0.78)',
    paddingHorizontal: 14,
  },
  cameraControlText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  idleStage: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    padding: 20,
  },
  qrHeroBadge: {
    width: 72,
    height: 72,
    borderRadius: Radii.xxl,
    borderWidth: 1,
    borderColor: C.primaryBorder,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleTitle: { marginTop: 4, color: C.inkDeep, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  idleDesc: { color: C.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 320 },
  errorBox: {
    alignItems: 'center',
    gap: 8,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.roseBorder,
    backgroundColor: C.roseBg,
    padding: 16,
  },
  errorTitle: { color: C.roseText, fontSize: 14, fontWeight: '800' },
  errorDesc: { color: C.rose, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  resultCard: {
    gap: 12,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    padding: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingBottom: 12,
  },
  resultIconBox: {
    width: 46,
    height: 46,
    borderRadius: Radii.lg,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultEyebrow: {
    color: C.primaryHighlight,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  resultTitle: { marginTop: 2, color: C.inkDeep, fontSize: 17, fontWeight: '800' },
  eventName: { marginTop: 3, color: C.inkDeep, fontSize: 15, fontWeight: '800' },
  factGrid: { flexDirection: 'row', gap: 10 },
  factGridStacked: { flexDirection: 'column' },
  factBox: {
    flex: 1,
    minWidth: 0,
    gap: 3,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSubtle,
    padding: 11,
  },
  factLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  factCode: { color: C.primaryDark, fontSize: 12, fontWeight: '800' },
  factValue: { color: C.inkDeep, fontSize: 12, fontWeight: '700' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { flex: 1, color: C.bodySecondary, fontSize: 12, fontWeight: '600' },
  ticketListBlock: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 10,
    gap: 8,
  },
  ticketListItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  ticketItemName: { flex: 1, color: C.inkSecondary, fontSize: 12, fontWeight: '600' },
  qtyPill: {
    borderRadius: Radii.xs,
    backgroundColor: C.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  qtyPillText: { color: C.ink, fontSize: 11, fontWeight: '800' },
  verifiedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: Radii.md,
    backgroundColor: C.emeraldBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  verifiedNoteText: { flex: 1, color: C.emeraldText, fontSize: 11, fontWeight: '600', lineHeight: 16 },
  stageFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  footerHint: { flex: 1, minWidth: 160, color: C.bodySecondary, fontSize: 12, fontWeight: '600' },
});
