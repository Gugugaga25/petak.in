'use client';

import React from 'react';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer';
import {
  BRIEF_CROP_LABELS,
  buildOrderedZoneRows,
  computeBriefMetrics,
  formatIndonesianDateTime,
  type DecisionBriefPayload,
} from '@/types/brief';

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#FFFFFF',
    color: '#111827',
    fontFamily: 'Helvetica',
    fontSize: 9,
    paddingTop: 28,
    paddingBottom: 34,
    paddingHorizontal: 30,
    lineHeight: 1.4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#325711',
    paddingBottom: 8,
    marginBottom: 10,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 15,
    fontFamily: 'Helvetica-Bold',
    color: '#325711',
    letterSpacing: 0.3,
    lineHeight: 1,
  },
  brandDot: {
    color: '#E19F15',
  },
  brandSub: {
    fontSize: 8,
    color: '#4B5563',
    marginLeft: 8,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: '#D1D5DB',
    lineHeight: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
    pillBase: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingTop: 4,
      paddingBottom: 3,
      alignSelf: 'flex-start',
    },
    pillTextBase: {
      fontSize: 7.4,
      lineHeight: 1,
      textAlign: 'center',
    },
    tagPillBox: {
      backgroundColor: '#EDF4E4',
      borderWidth: 0.75,
      borderColor: '#C5D5B8',
    },
      tagPillText: {
        fontFamily: 'Helvetica-Bold',
        color: '#325711',
      },
      revPillBox: {
        backgroundColor: '#F3F4F6',
        borderWidth: 0.75,
        borderColor: '#E5E7EB',
      },
      revPillText: {
        fontFamily: 'Courier',
        color: '#374151',
      },
      docTitle: {
        fontSize: 13.5,
        fontFamily: 'Helvetica-Bold',
        color: '#111827',
        marginBottom: 4,
      },
      metaLine: {
        fontSize: 8.2,
        color: '#4B5563',
        marginBottom: 10,
      },
      metaBold: {
        fontFamily: 'Helvetica-Bold',
        color: '#1F2937',
      },
      snapshotCard: {
        borderWidth: 1,
        borderColor: '#D5E0CA',
        borderRadius: 8,
        backgroundColor: '#F7FAF3',
        padding: 8,
        marginBottom: 10,
      },
      snapshotImage: {
        width: '100%',
        height: 158,
        objectFit: 'contain',
        borderRadius: 5,
        backgroundColor: '#E7F0DF',
      },
      snapshotCaptionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 5,
      },
      snapshotCaption: {
        fontSize: 7.5,
        color: '#4E5B46',
      },
      kpiRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 10,
      },
      kpiCard: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#D5E0CA',
        borderRadius: 7,
        backgroundColor: '#F9FBF6',
        paddingHorizontal: 8,
        paddingVertical: 7,
      },
      kpiLabel: {
        fontSize: 7.3,
        color: '#4E5B46',
        marginBottom: 2,
      },
      kpiValue: {
        fontSize: 12.5,
        fontFamily: 'Helvetica-Bold',
        color: '#111827',
        marginBottom: 1.5,
      },
      kpiSub: {
        fontSize: 7,
        color: '#6B7280',
      },
      sectionTitle: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold',
        color: '#1F2937',
        marginBottom: 5,
        marginTop: 2,
      },
      summaryBox: {
        borderWidth: 1,
        borderColor: '#D5E0CA',
        borderRadius: 7,
        backgroundColor: '#F9FBF6',
        paddingHorizontal: 10,
        paddingVertical: 7,
        marginBottom: 10,
      },
      summaryText: {
        fontSize: 8.5,
        color: '#1F2937',
        lineHeight: 1.45,
      },
      notesBox: {
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 0.75,
        borderTopColor: '#DCE5D3',
      },
      notesLabel: {
        fontSize: 7.5,
        fontFamily: 'Helvetica-Bold',
        color: '#325711',
        marginBottom: 2,
      },
      table: {
        borderWidth: 1,
        borderColor: '#D5E0CA',
        borderRadius: 7,
        overflow: 'hidden',
      },
      tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#EEF4E6',
        borderBottomWidth: 1,
        borderBottomColor: '#D5E0CA',
        paddingVertical: 5.5,
        paddingHorizontal: 8,
      },
      tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 0.75,
        borderBottomColor: '#E5E7EB',
        paddingVertical: 5.5,
        paddingHorizontal: 8,
        alignItems: 'center',
      },
      tableRowLast: {
        borderBottomWidth: 0,
      },
      thText: {
        fontSize: 7.5,
        fontFamily: 'Helvetica-Bold',
        color: '#325711',
      },
      tdText: {
        fontSize: 8,
        color: '#1F2937',
      },
      tdMuted: {
        fontSize: 7.2,
        color: '#6B7280',
      },
      tdBold: {
        fontSize: 8.2,
        fontFamily: 'Helvetica-Bold',
        color: '#111827',
      },
      colZone: { width: '24%' },
      colArea: { width: '11%' },
      colCrop: { width: '17%' },
      colSuit: { width: '13%' },
      colRisk: { width: '16%' },
      colMarket: { width: '19%' },
        riskPillLowBox: {
          backgroundColor: '#DCFCE7',
          borderWidth: 0.6,
          borderColor: '#BBF7D0',
          paddingHorizontal: 7,
          paddingTop: 3.5,
          paddingBottom: 2.5,
        },
        riskPillLowText: {
          fontSize: 7.2,
          fontFamily: 'Helvetica-Bold',
          color: '#15803D',
        },
          riskPillMedBox: {
            backgroundColor: '#FEF3C7',
            borderWidth: 0.6,
            borderColor: '#FDE68A',
            paddingHorizontal: 7,
            paddingTop: 3.5,
            paddingBottom: 2.5,
          },
          riskPillMedText: {
            fontSize: 7.2,
            fontFamily: 'Helvetica-Bold',
            color: '#B45309',
          },
            riskPillHighBox: {
              backgroundColor: '#FEE2E2',
              borderWidth: 0.6,
              borderColor: '#FECACA',
              paddingHorizontal: 7,
              paddingTop: 3.5,
              paddingBottom: 2.5,
            },
            riskPillHighText: {
              fontSize: 7.2,
              fontFamily: 'Helvetica-Bold',
              color: '#B91C1C',
            },
              riskPillNoneBox: {
                backgroundColor: '#F3F4F6',
                borderWidth: 0.6,
                borderColor: '#E5E7EB',
                paddingHorizontal: 7,
                paddingTop: 3.5,
                paddingBottom: 2.5,
              },
              riskPillNoneText: {
                fontSize: 7.2,
                color: '#6B7280',
              },
              zoneCard: {
                borderWidth: 1,
                borderColor: '#D5E0CA',
                borderRadius: 7,
                backgroundColor: '#FFFFFF',
                paddingHorizontal: 9,
                paddingVertical: 7,
                marginBottom: 7,
              },
              zoneCardHeader: {
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 4,
              },
              zoneTitleRow: {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              },
                zoneBadgeBox: {
                  backgroundColor: '#325711',
                  paddingHorizontal: 7.5,
                  paddingTop: 3.5,
                  paddingBottom: 2.5,
                },
                zoneBadgeText: {
                  fontSize: 7.6,
                  fontFamily: 'Helvetica-Bold',
                  color: '#FFFFFF',
                },
                zoneCropName: {
                  fontSize: 9,
                  fontFamily: 'Helvetica-Bold',
                  color: '#111827',
                  lineHeight: 1,
                },
                zoneAreaMeta: {
                  fontSize: 7.4,
                  color: '#6B7280',
                  lineHeight: 1,
                },
                zonePhysicalLine: {
                  fontSize: 7.5,
                  color: '#4B5563',
                  marginBottom: 3.5,
                },
                zoneReasoning: {
                  fontSize: 8.1,
                  color: '#1F2937',
                  lineHeight: 1.4,
                },
                warningBoxHigh: {
                  marginTop: 4,
                  backgroundColor: '#FEF2F2',
                  borderWidth: 0.75,
                  borderColor: '#FCA5A5',
                  borderRadius: 5,
                  paddingHorizontal: 6,
                  paddingVertical: 4,
                  fontSize: 7.6,
                  color: '#991B1B',
                },
                warningBoxMed: {
                  marginTop: 4,
                  backgroundColor: '#FFFBEB',
                  borderWidth: 0.75,
                  borderColor: '#FCD34D',
                  borderRadius: 5,
                  paddingHorizontal: 6,
                  paddingVertical: 4,
                  fontSize: 7.6,
                  color: '#92400E',
                },
                altLine: {
                  marginTop: 3.5,
                  fontSize: 7.5,
                  color: '#325711',
                },
                whatIfCard: {
                  borderWidth: 1,
                  borderColor: '#D5E0CA',
                  borderRadius: 7,
                  backgroundColor: '#F9FBF6',
                  paddingHorizontal: 9,
                  paddingVertical: 7,
                  marginBottom: 9,
                },
                whatIfItem: {
                  marginBottom: 4.5,
                  paddingBottom: 4.5,
                  borderBottomWidth: 0.5,
                  borderBottomColor: '#DCE5D3',
                },
                whatIfItemLast: {
                  marginBottom: 0,
                  paddingBottom: 0,
                  borderBottomWidth: 0,
                },
                whatIfPrompt: {
                  fontSize: 8,
                  fontFamily: 'Helvetica-Bold',
                  color: '#111827',
                },
                whatIfSummary: {
                  fontSize: 7.8,
                  color: '#374151',
                  marginTop: 1.5,
                },
                disclaimerBox: {
                  borderWidth: 1,
                  borderColor: '#C5D5B8',
                  borderRadius: 7,
                  backgroundColor: '#F4F7EF',
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                },
                disclaimerTitle: {
                  fontSize: 8,
                  fontFamily: 'Helvetica-Bold',
                  color: '#325711',
                  marginBottom: 2.5,
                },
                disclaimerText: {
                  fontSize: 7.4,
                  color: '#374151',
                  lineHeight: 1.4,
                },
                footer: {
                  position: 'absolute',
                  bottom: 14,
                  left: 30,
                  right: 30,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  borderTopWidth: 0.75,
                  borderTopColor: '#E5E7EB',
                  paddingTop: 5,
                  fontSize: 7.2,
                  color: '#6B7280',
                },
              });

  function getRiskPillVariant(score: number | null | undefined) {
    if (score === null || score === undefined) {
      return { box: styles.riskPillNoneBox, text: styles.riskPillNoneText };
    }
    if (score >= 70) {
      return { box: styles.riskPillHighBox, text: styles.riskPillHighText };
    }
    if (score >= 45) {
      return { box: styles.riskPillMedBox, text: styles.riskPillMedText };
    }
    return { box: styles.riskPillLowBox, text: styles.riskPillLowText };
  }

  function RiskPill({ score }: { score: number | null | undefined }) {
    const variant = getRiskPillVariant(score);
    return (
      <View style={[styles.pillBase, variant.box]}>
        <Text style={[styles.pillTextBase, variant.text]}>
          {formatRiskPillText(score)}
        </Text>
      </View>
    );
  }

  function formatRiskPillText(score: number | null | undefined): string {
    if (score === null || score === undefined) return 'Belum dianalisis';
    if (score >= 70) return score + ' · High';
    if (score >= 45) return score + ' · Medium';
    return score + ' · Low';
  }

  function formatMarketLabel(
    trend: string | null | undefined,
    demand: string | null | undefined
  ): string {
    if (!trend && !demand) return '—';
    const trendText =
      trend === 'naik' ? 'Naik' : trend === 'turun' ? 'Turun' : 'Stabil';
    const demandText =
      demand === 'tinggi'
        ? 'Permintaan Tinggi'
        : demand === 'sedang'
          ? 'Permintaan Sedang'
          : demand === 'rendah'
            ? 'Permintaan Rendah'
            : '';
    return demandText ? trendText + ' (' + demandText + ')' : trendText;
  }

  export default function DecisionBriefDocument({
    payload,
  }: {
    payload: DecisionBriefPayload;
  }) {
    const {
      farm,
      scene,
      whatIfHistory,
      snapshotDataUrl,
      activeLayerLabel,
      generatedAtIso,
      options,
    } = payload;

    const rows = buildOrderedZoneRows(farm, scene);
    const metrics = computeBriefMetrics(farm, scene);
    const docTitle =
      options.documentTitle.trim() || 'Decision Brief — Rencana Tanam Spasial';
    const formattedTime = formatIndonesianDateTime(generatedAtIso);
    const appliedWhatIfs = whatIfHistory
      .filter((entry) => entry.role === 'assistant')
      .slice(-4);

    return (
      <Document
        title={docTitle + ' - ' + farm.name}
        author="Petak.in"
        subject="Decision Brief Spasial Lahan Pertanian"
      >
        {/* ===================== HALAMAN 1: RINGKASAN & MATRIKS ZONA ===================== */}
        <Page size="A4" style={styles.page}>
          {/* Brand Header */}
          <View style={styles.headerRow}>
            <View style={styles.brandWrap}>
              <Text style={styles.brandText}>
                Petak<Text style={styles.brandDot}>.</Text>in
              </Text>
              <Text style={styles.brandSub}>Decision Brief Spasial</Text>
            </View>
            <View style={styles.badgeRow}>
              <View style={[styles.pillBase, styles.tagPillBox]}>
                <Text style={[styles.pillTextBase, styles.tagPillText]}>
                  Skenario Validasi/Simulasi
                </Text>
              </View>
              <View style={[styles.pillBase, styles.revPillBox]}>
                <Text style={[styles.pillTextBase, styles.revPillText]}>
                  {scene ? 'Rev #' + scene.revision : 'Profil Fisik'}
                </Text>
              </View>
            </View>
          </View>

          {/* Title & Metadata */}
          <Text style={styles.docTitle}>{docTitle}</Text>
          <Text style={styles.metaLine}>
            <Text style={styles.metaBold}>{farm.name}</Text> ·{' '}
            {farm.address_query || farm.soil_profile.region_name} ·{' '}
            {farm.area_hectares.toFixed(2).replace('.', ',')} Ha ({farm.zone_count}{' '}
            Zona {farm.grid_layout}) · Elevasi: {farm.elevation_source_label} ·{' '}
            {formattedTime}
          </Text>

          {/* On-Demand WebGL 3D Snapshot */}
          {options.include3DSnapshot && snapshotDataUrl && (
            <View style={styles.snapshotCard}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={snapshotDataUrl} style={styles.snapshotImage} />
              <View style={styles.snapshotCaptionRow}>
                <Text style={styles.snapshotCaption}>
                  Cuplikan Diorama 3D Bervolume — Layer aktif: {activeLayerLabel}
                </Text>
                <Text style={styles.snapshotCaption}>
                  Sumber Elevasi: {farm.elevation_source_label}
                </Text>
              </View>
            </View>
          )}

          {/* 4 KPI Cards (PRD-Compliant, NO Rupiah/HST/Profit) */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Luas Lahan</Text>
              <Text style={styles.kpiValue}>
                {metrics.totalAreaHa.toFixed(2).replace('.', ',')} Ha
              </Text>
              <Text style={styles.kpiSub}>
                {farm.zone_count} zona topografi ({farm.grid_layout})
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Rata-rata Kesesuaian</Text>
              <Text style={styles.kpiValue}>
                {metrics.avgSuitability !== null
                  ? metrics.avgSuitability + ' / 100'
                  : 'Belum dianalisis'}
              </Text>
              <Text style={styles.kpiSub}>Elevasi, tanah &amp; iklim mikro</Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Rata-rata Risiko</Text>
              <Text style={styles.kpiValue}>
                {metrics.avgRisk !== null
                  ? metrics.avgRisk + ' / 100'
                  : 'Belum dianalisis'}
              </Text>
              <Text style={styles.kpiSub}>Kategori: {metrics.riskTierLabel}</Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Zona Perlu Perhatian</Text>
              <Text style={styles.kpiValue}>
                {metrics.attentionZoneCount} Zona
              </Text>
              <Text style={styles.kpiSub}>
                {metrics.activeCropCount > 0
                  ? metrics.activeCropCount + ' komoditas terdiversifikasi'
                  : 'Skala risiko >= 45'}
              </Text>
            </View>
          </View>

          {/* Sintesis Eksekutif */}
          <Text style={styles.sectionTitle}>Sintesis Eksekutif</Text>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>
              {scene
                ? scene.summary
                : 'Analisis AI belum dijalankan. Dokumen ini merangkum profil topografi dan karakter tanah masing-masing zona sebagai dasar diskusi pra-tanam.'}
            </Text>
            {options.customNotes.trim().length > 0 && (
              <View style={styles.notesBox}>
                <Text style={styles.notesLabel}>Catatan Rapat / Lapangan:</Text>
                <Text style={styles.summaryText}>{options.customNotes.trim()}</Text>
              </View>
            )}
          </View>

          {/* Matriks Perbandingan Zona */}
          <Text style={styles.sectionTitle}>Matriks Perbandingan Zona</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.thText, styles.colZone]}>Zona &amp; Topografi</Text>
              <Text style={[styles.thText, styles.colArea]}>Luas</Text>
              <Text style={[styles.thText, styles.colCrop]}>Komoditas</Text>
              <Text style={[styles.thText, styles.colSuit]}>Kesesuaian</Text>
              <Text style={[styles.thText, styles.colRisk]}>Risiko (0–100)</Text>
              <Text style={[styles.thText, styles.colMarket]}>Tren Pasar</Text>
            </View>

            {rows.map((row, idx) => {
              const isLast = idx === rows.length - 1;
              const cropLabel = row.ai
                ? BRIEF_CROP_LABELS[row.ai.crop]
                : 'Belum ditentukan';
              return (
                <View
                  key={row.zoneId}
                  style={
                    isLast
                      ? [styles.tableRow, styles.tableRowLast]
                      : styles.tableRow
                  }
                >
                  <View style={styles.colZone}>
                    <Text style={styles.tdBold}>{row.zoneId}</Text>
                    <Text style={styles.tdMuted}>
                      {row.physical.elevation_avg} mdpl · Lereng{' '}
                      {row.physical.slope_deg.toFixed(1)}°
                    </Text>
                  </View>

                  <Text style={[styles.tdText, styles.colArea]}>
                    {row.physical.area_hectares.toFixed(2).replace('.', ',')} Ha
                  </Text>

                  <Text style={[styles.tdBold, styles.colCrop]}>{cropLabel}</Text>

                  <Text style={[styles.tdText, styles.colSuit]}>
                    {row.ai && row.ai.suitability_score !== null
                      ? row.ai.suitability_score + ' / 100'
                      : '—'}
                  </Text>

                  <View style={styles.colRisk}>
                    <RiskPill score={row.ai?.risk_score} />
                  </View>

                  <Text style={[styles.tdText, styles.colMarket]}>
                    {formatMarketLabel(
                      row.ai?.market_trend,
                      row.ai?.demand_level
                    )}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.footer} fixed>
            <Text>
              Petak.in — Spatial Decision Intelligence · {farm.name}
            </Text>
            <Text>Halaman 1 / 2</Text>
          </View>
        </Page>

        {/* ===================== HALAMAN 2: RINCIAN ZONA, WHAT-IF & DISCLAIMER ===================== */}
        <Page size="A4" style={styles.page}>
          {/* Compact Header */}
          <View style={styles.headerRow}>
            <View style={styles.brandWrap}>
              <Text style={styles.brandText}>
                Petak<Text style={styles.brandDot}>.</Text>in
              </Text>
              <Text style={styles.brandSub}>
                Rincian Alasan Zona &amp; Log Simulasi
              </Text>
            </View>
            <View style={[styles.pillBase, styles.revPillBox]}>
              <Text style={[styles.pillTextBase, styles.revPillText]}>
                {farm.name}
              </Text>
            </View>
          </View>

          {/* Rincian Kenapa Zona Ini? */}
          <Text style={styles.sectionTitle}>
            Rincian Evaluasi &ldquo;Kenapa Zona Ini?&rdquo;
          </Text>

          {rows.map((row) => {
            const cropName = row.ai
              ? BRIEF_CROP_LABELS[row.ai.crop]
              : 'Belum Dianalisis';
            const hasWarning =
              row.ai?.warning_pin && row.ai.warning_pin.severity !== 'low';
            return (
              <View key={row.zoneId} style={styles.zoneCard}>
                <View style={styles.zoneCardHeader}>
                  <View style={styles.zoneTitleRow}>
                    <View style={[styles.pillBase, styles.zoneBadgeBox]}>
                      <Text style={[styles.pillTextBase, styles.zoneBadgeText]}>
                        {row.zoneId}
                      </Text>
                    </View>
                    <Text style={styles.zoneCropName}>{cropName}</Text>
                      <Text style={styles.zoneAreaMeta}>
                        ({row.physical.area_hectares.toFixed(2).replace('.', ',')} Ha)
                      </Text>
                  </View>
                  <View style={styles.badgeRow}>
                    {row.ai && row.ai.suitability_score !== null && (
                    <View style={[styles.pillBase, styles.tagPillBox]}>
                      <Text style={[styles.pillTextBase, styles.tagPillText]}>
                        Kesesuaian {row.ai.suitability_score}/100
                      </Text>
                    </View>
                    )}
                    <RiskPill score={row.ai?.risk_score} />
                  </View>
                </View>

                <Text style={styles.zonePhysicalLine}>
                  Topografi &amp; Tanah: {row.physical.elevation_avg} mdpl · Lereng{' '}
                  {row.physical.slope_deg.toFixed(1)}° · {row.physical.soil_texture}{' '}
                  · pH {row.physical.ph_level.toFixed(1)} · BO{' '}
                  {row.physical.organic_matter_pct.toFixed(1)}% · Kelembapan{' '}
                  {row.physical.moisture_level} · Drainase{' '}
                  {row.physical.drainage_score}/100
                </Text>

                <Text style={styles.zoneReasoning}>
                  {row.ai
                    ? row.ai.reasoning
                    : 'Belum ada evaluasi komoditas AI pada zona ini. Gunakan tombol Analyze & Plan di ruang kerja 3D untuk menghitung skor kesesuaian dan risiko.'}
                </Text>

                {hasWarning && row.ai?.warning_pin && (
                  <Text
                    style={
                      row.ai.warning_pin.severity === 'high'
                        ? styles.warningBoxHigh
                        : styles.warningBoxMed
                    }
                  >
                    Peringatan ({row.ai.warning_pin.severity.toUpperCase()}):{' '}
                    {row.ai.warning_pin.title} — {row.ai.warning_pin.message}
                  </Text>
                )}

                {row.ai && row.ai.alternatives.length > 0 && (
                  <Text style={styles.altLine}>
                    Alternatif Komoditas:{' '}
                    {row.ai.alternatives
                      .map(
                        (alt) =>
                          BRIEF_CROP_LABELS[alt.crop] +
                          ' (Kesesuaian ' +
                          alt.suitability_score +
                          ', Risiko ' +
                          alt.risk_score +
                          ')'
                      )
                      .join('  •  ')}
                  </Text>
                )}
              </View>
            );
          })}

          {/* Riwayat Simulasi What-If */}
          {options.includeWhatIfLog && (
            <>
              <Text style={styles.sectionTitle}>Riwayat Simulasi What-If</Text>
              <View style={styles.whatIfCard}>
                {appliedWhatIfs.length === 0 ? (
                  <Text style={styles.tdMuted}>
                    Belum ada simulasi What-If yang diterapkan pada sesi ini.
                    Dokumen ini menampilkan kondisi rencana dasar terakhir.
                  </Text>
                ) : (
                  appliedWhatIfs.map((entry, idx) => {
                    const isLast = idx === appliedWhatIfs.length - 1;
                    return (
                      <View
                        key={entry.id}
                        style={
                          isLast
                            ? [styles.whatIfItem, styles.whatIfItemLast]
                            : styles.whatIfItem
                        }
                      >
                        <Text style={styles.whatIfPrompt}>
                          {idx + 1}. &ldquo;{entry.prompt}&rdquo;
                          {entry.updatedZoneIds && entry.updatedZoneIds.length > 0
                            ? ' [' + entry.updatedZoneIds.join(', ') + ']'
                            : ''}
                        </Text>
                        <Text style={styles.whatIfSummary}>{entry.message}</Text>
                      </View>
                    );
                  })
                )}
              </View>
            </>
          )}

          {/* Transparansi Data & Disclaimer Decision Support (TANPA blok tanda tangan/approval) */}
          <View style={styles.disclaimerBox}>
            <Text style={styles.disclaimerTitle}>
              Transparansi Sumber Data &amp; Disclaimer Decision Support
            </Text>
            <Text style={styles.disclaimerText}>
              1. Sumber Elevasi &amp; Mode Data: Profil topografi menggunakan{' '}
              {farm.elevation_source_label} dalam mode Skenario Validasi/Simulasi.
              Profil tanah bersumber dari grid referensi tanah regional dan dapat
              berbeda dengan uji laboratorium lapangan setempat.
            </Text>
            <Text style={styles.disclaimerText}>
              2. Batasan Decision Support: Dokumen ini dirancang murni sebagai
              alat bantu diskusi dan keputusan spasial. Keputusan akhir penanaman
              sepenuhnya berada di tangan petani atau pengelola lahan. Dokumen ini
              secara sengaja tidak memuat prediksi harga Rupiah, estimasi
              modal/profit, volume panen kuantitatif, jadwal tanam harian (HST),
              maupun perhitungan BEP.
            </Text>
          </View>

          <View style={styles.footer} fixed>
            <Text>
              Decision Support Only · Tanpa Prediksi Finansial &amp; Tanpa Kunci Rencana
            </Text>
            <Text>Halaman 2 / 2</Text>
          </View>
        </Page>
      </Document>
    );
  }
