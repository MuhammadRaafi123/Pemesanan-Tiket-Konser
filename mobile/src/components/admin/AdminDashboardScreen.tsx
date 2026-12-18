import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { rupiah } from '@/components/mobile/api';
import { fetchAdminDashboard, type AdminDashboard } from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  ErrorState,
  LoadingState,
  NoticeBanner,
  PageFrame,
  StatCard,
  StatusBadge,
  Text,
  gridItemWidth,
  useAdminContentWidth,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import { useAdminAuth } from './AdminShell';
import { ORDER_STATUS_META } from './adminHelpers';

const C = AdminTheme.colors;

type ChartPoint = { x: number; y: number };

function smoothLine(points: ChartPoint[]) {
  if (points.length < 2) return '';
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const midpointX = (points[index].x + points[index + 1].x) / 2;
    const midpointY = (points[index].y + points[index + 1].y) / 2;
    path += ` Q ${points[index].x} ${points[index].y} ${midpointX} ${midpointY}`;
  }
  const last = points[points.length - 1];
  path += ` Q ${last.x} ${last.y} ${last.x} ${last.y}`;
  return path;
}

function DashboardBody({
  data,
  error,
  onRefresh,
}: {
  data: AdminDashboard;
  error: string;
  onRefresh: () => void;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const [chartMode, setChartMode] = useState<'new' | 'accumulated'>('new');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  const statCols = contentWidth >= 820 ? 4 : contentWidth < 330 ? 1 : 2;
  const statWidth = gridItemWidth(contentWidth, statCols, 12);
  const compactStats = statCols === 2 && contentWidth < 480;
  const sideBySideCharts = contentWidth >= 820;
  const stackChartHeader = contentWidth < 500;
  const compactRows = contentWidth < 380;

  const monthlyTrend = data.monthlyTrend ?? [];
  const chartValues = monthlyTrend.reduce<{ label: string; primary: number; secondary: number }[]>((points, month) => {
    const previous = points.at(-1);
    return [
      ...points,
      {
        label: month.label,
        primary: chartMode === 'new' ? month.orders : (previous?.primary ?? 0) + month.orders,
        secondary: chartMode === 'new' ? month.tickets : (previous?.secondary ?? 0) + month.tickets,
      },
    ];
  }, []);

  const chartMax = Math.max(...chartValues.flatMap((item) => [item.primary, item.secondary]), 1);
  const chartPoints = (key: 'primary' | 'secondary') =>
    chartValues.map((item, index) => ({
      x: 34 + (index * 292) / Math.max(chartValues.length - 1, 1),
      y: 146 - (item[key] / chartMax) * 114,
    }));

  const orderPoints = chartPoints('primary');
  const ticketPoints = chartPoints('secondary');
  const newOrdersThisMonth = monthlyTrend.at(-1)?.orders ?? 0;

  const totalEvents = data.openEvents + data.closedEvents;
  const openRatio = totalEvents > 0 ? data.openEvents / totalEvents : 0;
  const openPercent = totalEvents > 0 ? Math.round(openRatio * 100) : 0;
  const closedPercent = totalEvents > 0 ? Math.round(100 - openPercent) : 0;

  const donutSize = contentWidth < 320 ? 148 : 172;
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const openArcLength = donutCircumference * openRatio;

  const activeMonth = selectedMonthIdx !== null ? chartValues[selectedMonthIdx] : null;

  return (
    <>
      {error ? <NoticeBanner message={error} tone="error" /> : null}

      <View style={s.statGrid}>
        <StatCard
          label="Pendapatan"
          value={rupiah(data.totalRevenue)}
          note="Dari pembayaran lunas"
          icon="circleDollarSign"
          tone="blue"
          width={statWidth}
          compact={compactStats}
        />
        <StatCard
          label="Pesanan"
          value={data.totalOrders}
          note="Seluruh transaksi"
          icon="shoppingBag"
          tone="purple"
          width={statWidth}
          compact={compactStats}
        />
        <StatCard
          label="Tiket terjual"
          value={data.ticketsSold}
          note={`${data.ticketsRemaining.toLocaleString('id-ID')} tiket tersisa`}
          icon="ticket"
          tone="violet"
          width={statWidth}
          compact={compactStats}
        />
        <StatCard
          label="Total event"
          value={data.totalEvents}
          note={`${data.totalArtists.toLocaleString('id-ID')} artis terdaftar`}
          icon="calendarDays"
          tone="indigo"
          width={statWidth}
          compact={compactStats}
        />
      </View>

      <View style={[s.analyticsRow, sideBySideCharts && s.analyticsRowDesktop]}>
        <AdminCard radius={Radii.xxl} style={[s.chartCard, sideBySideCharts && s.chartCardDesktop]}>
          <View style={[s.chartHead, stackChartHeader && s.chartHeadStacked]}>
            <View style={stackChartHeader ? undefined : s.flexOne}>
              <Text style={s.cardEyebrow}>Aktivitas pemesanan</Text>
              <Text style={s.cardTitle}>Tren pesanan & tiket</Text>
              <Text style={s.cardSub}>Performa enam bulan terakhir</Text>
            </View>
            <View style={s.chartControls}>
              <View style={s.modeSwitch}>
                {([
                  ['new', 'Bulanan'],
                  ['accumulated', 'Akumulasi'],
                ] as const).map(([mode, label]) => {
                  const active = chartMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setChartMode(mode)}
                      style={[s.modeBtn, active && s.modeBtnActive]}
                    >
                      <Text style={[s.modeBtnText, active && s.modeBtnTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={s.monthGrowthPill}>
                <AdminIcon name="trendingUp" size={12} color={C.emerald} />
                <Text style={s.monthGrowthText}>+{newOrdersThisMonth} bulan ini</Text>
              </View>
            </View>
          </View>

          <View style={s.svgBox}>
            <Svg
              width="100%"
              height={contentWidth < 360 ? 162 : 186}
              viewBox="0 0 360 184"
              accessibilityLabel={`Grafik ${chartMode === 'new' ? 'bulanan' : 'akumulasi'} pesanan dan tiket`}
            >
              <Defs>
                <LinearGradient id="ordersArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
                  <Stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                </LinearGradient>
                <LinearGradient id="ticketsArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#7c3aed" stopOpacity="0.16" />
                  <Stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                </LinearGradient>
              </Defs>

              {[32, 70, 108, 146].map((y) => (
                <Line key={y} x1="20" x2="340" y1={y} y2={y} stroke="#edf0f7" strokeDasharray="3 5" strokeWidth="1" />
              ))}

              {orderPoints.length > 1 ? (
                <>
                  <Path
                    d={`${smoothLine(orderPoints)} L ${orderPoints.at(-1)?.x} 154 L ${orderPoints[0].x} 154 Z`}
                    fill="url(#ordersArea)"
                  />
                  <Path
                    d={`${smoothLine(ticketPoints)} L ${ticketPoints.at(-1)?.x} 154 L ${ticketPoints[0].x} 154 Z`}
                    fill="url(#ticketsArea)"
                  />
                  <Path d={smoothLine(orderPoints)} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
                  <Path d={smoothLine(ticketPoints)} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
                </>
              ) : null}

              {chartValues.map((item, index) => (
                <Circle
                  key={`o-${item.label}`}
                  cx={orderPoints[index].x}
                  cy={orderPoints[index].y}
                  r={selectedMonthIdx === index ? 6 : 4.5}
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  onPress={() => setSelectedMonthIdx(selectedMonthIdx === index ? null : index)}
                />
              ))}

              {chartValues.map((item, index) => (
                <Circle
                  key={`t-${item.label}`}
                  cx={ticketPoints[index].x}
                  cy={ticketPoints[index].y}
                  r={selectedMonthIdx === index ? 6 : 4.5}
                  fill="#7c3aed"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  onPress={() => setSelectedMonthIdx(selectedMonthIdx === index ? null : index)}
                />
              ))}

              {chartValues.map((item, index) => (
                <SvgText
                  key={`lbl-${item.label}`}
                  x={orderPoints[index].x}
                  y="174"
                  textAnchor="middle"
                  fill={selectedMonthIdx === index ? C.primary : C.muted}
                  fontSize="10"
                  fontWeight={selectedMonthIdx === index ? '700' : '600'}
                  onPress={() => setSelectedMonthIdx(selectedMonthIdx === index ? null : index)}
                >
                  {item.label}
                </SvgText>
              ))}
            </Svg>
          </View>

          {activeMonth ? (
            <View style={s.inspectBanner}>
              <Text style={s.inspectTitle}>{activeMonth.label}:</Text>
              <Text style={s.inspectVal}>{activeMonth.primary} pesanan</Text>
              <Text style={s.inspectSep}>·</Text>
              <Text style={s.inspectValPurple}>{activeMonth.secondary} tiket</Text>
            </View>
          ) : null}

          <View style={s.legendRow}>
            <View style={s.legendItems}>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: '#2563eb' }]} />
                <Text style={s.legendLabel}>
                  Pesanan <Text style={s.legendCount}>{data.totalOrders} total</Text>
                </Text>
              </View>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: '#7c3aed' }]} />
                <Text style={s.legendLabel}>
                  Tiket terjual <Text style={s.legendCount}>{data.ticketsSold} total</Text>
                </Text>
              </View>
            </View>
            <Text style={s.legendCaption}>
              {chartMode === 'new' ? 'Jumlah per bulan' : 'Total berjalan selama periode'}
            </Text>
          </View>
        </AdminCard>

        <AdminCard radius={Radii.xxl} style={[s.donutCard, sideBySideCharts && s.donutCardDesktop]}>
          <View style={s.donutHead}>
            <View style={s.flexOne}>
              <Text style={s.cardEyebrow}>Ringkasan event</Text>
              <Text style={s.cardTitle}>Status penjualan</Text>
            </View>
            <View style={s.donutRightTotal}>
              <Text style={s.donutRightNum}>{totalEvents}</Text>
              <Text style={s.donutRightSub}>total event</Text>
            </View>
          </View>

          <View style={s.donutCenterWrap}>
            <View style={[s.donutRingWrap, { width: donutSize, height: donutSize }]}>
              <Svg
                width={donutSize}
                height={donutSize}
                viewBox="0 0 172 172"
                accessibilityLabel={`${data.openEvents} event buka, ${data.closedEvents} event tutup`}
              >
                <Circle
                  cx="86"
                  cy="86"
                  r={donutRadius}
                  stroke={totalEvents === 0 ? '#edf0f7' : '#7c3aed'}
                  strokeWidth="22"
                  fill="none"
                />
                {totalEvents > 0 && openArcLength > 0 ? (
                  <Circle
                    cx="86"
                    cy="86"
                    r={donutRadius}
                    stroke="#2563eb"
                    strokeWidth="22"
                    fill="none"
                    strokeDasharray={`${openArcLength} ${donutCircumference}`}
                    transform="rotate(-90 86 86)"
                  />
                ) : null}
              </Svg>
              <View style={s.donutHoleLabel}>
                <Text style={s.donutHoleNum}>{totalEvents}</Text>
                <Text style={s.donutHoleCaption}>Event</Text>
              </View>
            </View>
          </View>

          <View style={s.statusList}>
            <View style={s.statusRow}>
              <View style={[s.legendDot, { backgroundColor: '#2563eb' }]} />
              <View style={s.flexOne}>
                <Text style={s.statusRowTitle}>Penjualan dibuka</Text>
                <Text style={s.statusRowSub}>Event menerima pesanan</Text>
              </View>
              <Text style={s.statusRowCount}>{data.openEvents}</Text>
              <StatusBadge label={`${openPercent}%`} tone="blue" />
            </View>

            <View style={s.statusRow}>
              <View style={[s.legendDot, { backgroundColor: '#7c3aed' }]} />
              <View style={s.flexOne}>
                <Text style={s.statusRowTitle}>Penjualan ditutup</Text>
                <Text style={s.statusRowSub}>Event tidak menerima pesanan</Text>
              </View>
              <Text style={s.statusRowCount}>{data.closedEvents}</Text>
              <StatusBadge label={`${closedPercent}%`} tone="violet" />
            </View>
          </View>
        </AdminCard>
      </View>

      <AdminCard radius={Radii.xxl}>
        <View style={s.recentHead}>
          <View style={s.flexOne}>
            <Text style={s.cardEyebrow}>Aktivitas terbaru</Text>
            <Text style={s.cardTitle}>Pesanan terbaru</Text>
          </View>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/admin/orders' as never)}
            style={s.linkBtn}
          >
            <Text style={s.linkBtnText}>Semua pesanan</Text>
            <AdminIcon name="arrowUpRight" size={14} color={C.primaryHighlight} />
          </Pressable>
        </View>

        {data.recentOrders.length ? (
          <View style={s.recentList}>
            {data.recentOrders.map((order, idx) => {
              const meta = ORDER_STATUS_META[order.status] ?? {
                label: order.status,
                shortLabel: order.status,
                tone: 'slate' as const,
              };
              return (
                <View
                  key={String(order.id)}
                  style={[s.recentRow, compactRows && s.recentRowWrap, idx > 0 && s.recentRowDivider]}
                >
                  <View style={s.recentAvatar}>
                    <AdminIcon name="users" size={16} color={C.primaryHighlight} />
                  </View>
                  <View style={s.flexOne}>
                    <Text numberOfLines={1} style={s.recentName}>
                      {order.name}
                    </Text>
                    <Text numberOfLines={1} style={s.recentMeta}>
                      {order.code} · {order.event}
                    </Text>
                  </View>
                  <View style={s.recentRight}>
                    <Text style={s.recentPrice}>{rupiah(order.total)}</Text>
                    <StatusBadge label={meta.shortLabel} tone={meta.tone} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={s.emptyRecent}>
            <AdminIcon name="clock" size={24} color={C.mutedLight} />
            <Text style={s.emptyRecentText}>Belum ada pesanan</Text>
            <AdminButton label="Muat ulang" icon="refreshCw" variant="secondary" onPress={onRefresh} />
          </View>
        )}
      </AdminCard>
    </>
  );
}

export function AdminDashboardScreen() {
  const { user } = useAdminAuth();
  const dashboard = useAdminResource(fetchAdminDashboard);

  const firstName = user?.name?.split(' ')[0] || 'Admin';
  const headerActions = (
    <>
      <AdminButton
        label="Muat ulang"
        icon="refreshCw"
        variant="secondary"
        loading={dashboard.fetching}
        onPress={() => void dashboard.refresh()}
      />
      <AdminButton
        label="Lihat pesanan"
        iconRight="arrowUpRight"
        variant="gradient"
        onPress={() => router.push('/admin/orders' as never)}
      />
    </>
  );

  if (dashboard.loading && !dashboard.data) {
    return (
      <PageFrame
        eyebrow="Overview"
        title="Ringkasan bisnis"
        subtitle={`Selamat datang kembali, ${firstName}.`}
        actions={headerActions}
        maxWidth={1160}
      >
        <LoadingState label="Memuat dashboard..." />
      </PageFrame>
    );
  }

  if (!dashboard.data) {
    return (
      <PageFrame
        eyebrow="Overview"
        title="Ringkasan bisnis"
        subtitle={`Selamat datang kembali, ${firstName}.`}
        actions={headerActions}
        maxWidth={1160}
      >
        <ErrorState
          message={dashboard.error || 'Data dashboard tidak tersedia.'}
          onRetry={() => void dashboard.refresh()}
        />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Overview"
      title="Ringkasan bisnis"
      subtitle={`Selamat datang kembali, ${firstName}.`}
      actions={headerActions}
      maxWidth={1160}
    >
      <DashboardBody
        data={dashboard.data}
        error={dashboard.error}
        onRefresh={() => void dashboard.refresh()}
      />
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  analyticsRow: { gap: 14 },
  analyticsRowDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  chartCard: { gap: 14 },
  chartCardDesktop: { flex: 1.65, minWidth: 0 },
  donutCard: { gap: 14 },
  donutCardDesktop: { flex: 1, minWidth: 280 },
  chartHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  chartHeadStacked: { flexDirection: 'column', alignItems: 'stretch' },
  cardEyebrow: {
    color: C.primaryHighlight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  cardTitle: { marginTop: 3, color: C.ink, fontSize: 17, fontWeight: '800' },
  cardSub: { marginTop: 2, color: C.muted, fontSize: 12 },
  chartControls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: Radii.md,
    backgroundColor: C.surfaceTint,
    padding: 4,
    gap: 2,
  },
  modeBtn: {
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.xs,
    paddingHorizontal: 12,
  },
  modeBtnActive: {
    backgroundColor: C.surface,
    ...(AdminTheme.shadow.panel ?? {}),
  },
  modeBtnText: { color: C.muted, fontSize: 11, fontWeight: '700' },
  modeBtnTextActive: { color: C.primary },
  monthGrowthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radii.pill,
    backgroundColor: C.emeraldBg,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  monthGrowthText: { color: C.emerald, fontSize: 11, fontWeight: '700' },
  svgBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 4,
  },
  inspectBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: Radii.sm,
    backgroundColor: C.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  inspectTitle: { color: C.ink, fontSize: 11, fontWeight: '800' },
  inspectVal: { color: C.blue, fontSize: 11, fontWeight: '700' },
  inspectSep: { color: C.muted, fontSize: 11 },
  inspectValPurple: { color: C.violet, fontSize: 11, fontWeight: '700' },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  legendItems: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendLabel: { color: C.inkSecondary, fontSize: 12, fontWeight: '600' },
  legendCount: { color: C.muted, fontWeight: '400' },
  legendCaption: { color: C.muted, fontSize: 11, fontWeight: '600' },
  donutHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  donutRightTotal: { alignItems: 'flex-end' },
  donutRightNum: { color: C.ink, fontSize: 18, fontWeight: '800' },
  donutRightSub: { color: C.muted, fontSize: 11 },
  donutCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingVertical: 14,
  },
  donutRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutHoleLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutHoleNum: { color: C.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  donutHoleCaption: {
    marginTop: 2,
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  statusList: { gap: 10 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  statusRowTitle: { color: C.inkSecondary, fontSize: 12, fontWeight: '700' },
  statusRowSub: { marginTop: 1, color: C.muted, fontSize: 11 },
  statusRowCount: { color: C.ink, fontSize: 14, fontWeight: '800', marginRight: 2 },
  recentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  linkBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
  },
  linkBtnText: { color: C.primaryHighlight, fontSize: 12, fontWeight: '700' },
  recentList: { gap: 0 },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  recentRowWrap: { flexWrap: 'wrap' },
  recentRowDivider: { borderTopWidth: 1, borderTopColor: C.borderDivider },
  recentAvatar: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: C.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentName: { color: C.inkSecondary, fontSize: 13, fontWeight: '700' },
  recentMeta: { marginTop: 2, color: C.muted, fontSize: 11 },
  recentRight: { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  recentPrice: { color: C.primaryHighlight, fontSize: 12, fontWeight: '800' },
  emptyRecent: {
    paddingVertical: 24,
    borderRadius: Radii.md,
    backgroundColor: C.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyRecentText: { color: C.muted, fontSize: 12, fontWeight: '600' },
});
