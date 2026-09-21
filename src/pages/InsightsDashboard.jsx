import React, { useEffect, useMemo, useState } from 'react';
import { Box, Typography, Grid, Card, CardContent, Chip, Tooltip } from '@mui/material';
import DateSelector from '../components/DateSelector';
import { useStore } from '../store/useStore';
import PageLayout from '../components/PageLayout';
import { calculateRiskStatus, getKPIData } from '../utils/kpiUtils';
import { generateAlerts, generateRecommendations } from '../utils/insightsUtils';
import api from '../services/api';
import { format, isValid, parseISO } from 'date-fns';
import LeafAnalysisECharts from '../components/LeafAnalysisECharts';

/** When set, chip text is green/red by whether the numeric delta is good news (see increaseIsImprovement). */
function chipDeltaSx(darkMode, rawChange, increaseIsImprovement) {
    const neutral = {
        bgcolor: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
        color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)',
    };
    if (typeof rawChange !== 'number' || Number.isNaN(rawChange)) {
        return neutral;
    }
    if (rawChange === 0) {
        return neutral;
    }
    const good =
        increaseIsImprovement === true ? rawChange > 0
            : increaseIsImprovement === false ? rawChange < 0
                : rawChange > 0;
    if (good) {
        return {
            bgcolor: darkMode ? 'rgba(129, 199, 132, 0.14)' : 'rgba(46, 125, 50, 0.10)',
            color: darkMode ? '#a5d6a7' : '#1b5e20',
            fontWeight: 500,
        };
    }
    return {
        bgcolor: darkMode ? 'rgba(229, 115, 115, 0.14)' : 'rgba(198, 40, 40, 0.10)',
        color: darkMode ? '#ef9a9a' : '#b71c1c',
        fontWeight: 500,
    };
}

function KpiCard({ darkMode, label, value, unit, chipLabel, chipTooltip, subtitle, chipDelta, increaseIsImprovement }) {
    const chip = chipLabel ? (
        <Chip
            label={chipLabel}
            size="small"
            sx={{
                height: 18,
                fontSize: 10,
                fontWeight: 300,
                borderRadius: 0.5,
                ...chipDeltaSx(darkMode, chipDelta, increaseIsImprovement),
                ...(chipTooltip ? { cursor: 'help' } : {}),
            }}
        />
    ) : null;

    return (
        <Card sx={{
            bgcolor: 'transparent',
            border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
            borderRadius: 1,
            boxShadow: 'none',
            height: '100%',
        }}>
            <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                    <Typography variant="caption" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 300,
                        color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        fontSize: '0.7rem',
                    }}>
                        {label}
                    </Typography>
                    {chipTooltip ? (
                        <Tooltip title={chipTooltip} arrow placement="top" enterTouchDelay={0}>
                            <span>{chip}</span>
                        </Tooltip>
                    ) : chip}
                </Box>
                {subtitle ? (
                    <Typography variant="caption" component="p" sx={{
                        mt: 0.85,
                        mb: 0,
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 300,
                        color: darkMode ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.45)',
                        fontSize: '0.72rem',
                        lineHeight: 1.45,
                    }}>
                        {subtitle}
                    </Typography>
                ) : null}
                <Typography variant="h5" sx={{
                    mt: subtitle ? 1 : 1.25,
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 400,
                    color: darkMode ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.85)',
                    letterSpacing: '-0.2px',
                }}>
                    {value}{unit ? <Box component="span" sx={{ fontSize: '0.9rem', opacity: 0.65 }}> {unit}</Box> : null}
                </Typography>
            </CardContent>
        </Card>
    );
}

function PanelCard({ darkMode, title, items, emptyText }) {
    return (
        <Card sx={{
            bgcolor: 'transparent',
            border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
            borderRadius: 1,
            boxShadow: 'none',
            height: '100%',
        }}>
            <CardContent sx={{ p: 2 }}>
                <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    fontSize: '0.7rem',
                    display: 'block',
                    mb: 1.25,
                }}>
                    {title}
                </Typography>

                {items.length === 0 ? (
                    <Typography variant="body2" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 300,
                        color: darkMode ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
                        fontSize: '0.85rem',
                    }}>
                        {emptyText}
                    </Typography>
                ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {items.map((item) => (
                            <Box key={item.key} sx={{
                                p: 1.25,
                                borderRadius: 0.75,
                                bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                border: darkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)',
                            }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                                    <Typography variant="subtitle2" sx={{
                                        fontFamily: 'Manrope, sans-serif',
                                        fontWeight: 400,
                                        color: darkMode ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)',
                                        fontSize: '0.85rem',
                                        lineHeight: 1.3,
                                    }}>
                                        {item.title}
                                    </Typography>
                                    {item.chip ? (
                                        <Chip
                                            label={item.chip}
                                            size="small"
                                            sx={{
                                                height: 18,
                                                fontSize: 10,
                                                fontWeight: 300,
                                                bgcolor: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                                                color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)',
                                                borderRadius: 0.5,
                                            }}
                                        />
                                    ) : null}
                                </Box>
                                {item.body ? (
                                    <Typography variant="body2" sx={{
                                        mt: 0.5,
                                        fontFamily: 'Manrope, sans-serif',
                                        fontWeight: 300,
                                        color: darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)',
                                        fontSize: '0.8rem',
                                        lineHeight: 1.4,
                                    }}>
                                        {item.body}
                                    </Typography>
                                ) : null}
                            </Box>
                        ))}
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}

function formatFlightDate(dateString) {
    try {
        const d = parseISO(dateString);
        if (!isValid(d)) return dateString;
        return format(d, 'MMM dd, yyyy');
    } catch {
        return dateString;
    }
}

export default function InsightsDashboard() {
    useEffect(() => { document.title = 'ICAERUS · Insights'; }, []);

    const darkMode = useStore(state => state.darkMode);
    const dateChange = useStore(state => state.dateChange);

    const kpiData = getKPIData(dateChange);
    const status = calculateRiskStatus(kpiData);
    const alerts = generateAlerts(kpiData, null, dateChange).slice(0, 3);
    const recommendations = generateRecommendations(kpiData, null, null, dateChange).slice(0, 3);

    const [flightDates, setFlightDates] = useState([]);
    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                const response = await api.get('/items/icaerus_flights');
                const dates = (response.data?.data ?? [])
                    .map(f => f.date_flight)
                    .filter(Boolean);
                const unique = [...new Set(dates)].sort((a, b) => {
                    const da = parseISO(a);
                    const db = parseISO(b);
                    return db - da;
                });
                if (alive) setFlightDates(unique);
            } catch (e) {
                // keep silent on UI; DateSelector already logs errors
                if (alive) setFlightDates([]);
                console.error('Error fetching flight dates:', e);
            }
        })();
        return () => { alive = false; };
    }, []);

    const drivers = useMemo(() => {
        const health = kpiData?.healthiness?.value;
        const risk = kpiData?.riskDisease?.value;
        const dis = kpiData?.diseases?.value;

        const list = [
            {
                key: 'health',
                label: 'Healthiness',
                value: typeof health === 'number' ? `${health}%` : '—',
                rule: 'Keep ≥ 75%',
                bad: typeof health === 'number' ? health < 75 : false,
            },
            {
                key: 'risk',
                label: 'Disease risk',
                value: typeof risk === 'number' ? `${risk}%` : '—',
                rule: 'Keep ≤ 30%',
                bad: typeof risk === 'number' ? risk > 30 : false,
            },
            {
                key: 'diseases',
                label: 'Detected diseases',
                value: typeof dis === 'number' ? `${dis}` : '—',
                rule: 'Keep ≤ 20',
                bad: typeof dis === 'number' ? dis > 20 : false,
            },
        ];

        const failing = list.filter(x => x.bad).length;
        return { list, failing };
    }, [kpiData]);

    const recentRows = useMemo(() => {
        const top = flightDates.slice(0, 6);
        return top.map(d => {
            const k = getKPIData(d);
            return {
                key: d,
                date: formatFlightDate(d),
                status: calculateRiskStatus(k),
                health: k?.healthiness?.value,
                risk: k?.riskDisease?.value,
                diseases: k?.diseases?.value,
            };
        });
    }, [flightDates]);

    return (
        <PageLayout>
            <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                px: 4,
                py: 2,
                flexShrink: 0,
                borderBottom: darkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)',
            }}>
                <Typography variant='h6' sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)',
                    letterSpacing: '0.3px',
                    fontSize: '1.1rem',
                    textTransform: 'uppercase',
                }}>
                    Insights
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <DateSelector darkMode={darkMode} />
                </Box>
            </Box>

            <Box sx={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
                minHeight: 0,
                '&::-webkit-scrollbar': { width: '10px' },
                '&::-webkit-scrollbar-track': {
                    backgroundColor: darkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                    margin: '12px 0',
                    borderRadius: '5px',
                },
                '&::-webkit-scrollbar-thumb': {
                    backgroundColor: darkMode ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)',
                    borderRadius: '5px',
                    border: darkMode ? '2px solid rgba(18,18,18,0.3)' : '2px solid rgba(255,255,255,0.3)',
                    '&:hover': {
                        backgroundColor: darkMode ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                    },
                },
            }}>
                <Box
                    sx={{
                        p: { xs: 2, sm: 2.5, md: 3 },
                        maxWidth: 1400,
                        mx: 'auto',
                    }}
                >
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 300,
                            color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                            fontSize: '0.9rem',
                            lineHeight: 1.5,
                        }}>
                            Snapshot for{' '}
                            <Box component="span" sx={{ color: darkMode ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.72)', fontWeight: 400 }}>
                                {formatFlightDate(dateChange)}
                            </Box>
                            . Each tile explains one headline metric; the small badge is the change vs the previous calendar day (hover the badge for units).
                        </Typography>
                    </Box>

                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6} md={3}>
                            <KpiCard
                                darkMode={darkMode}
                                label="Status"
                                value={status}
                                chipLabel={status === 'RISK' ? 'Needs attention' : 'OK'}
                                chipTooltip="RISK when at least two checks fail: healthiness under 75%, disease risk over 30%, or more than 20 detected diseases."
                                subtitle="Roll-up of the three scores below — OK means fewer issues flagged."
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <KpiCard
                                darkMode={darkMode}
                                label="Healthiness"
                                value={kpiData?.healthiness?.value ?? '—'}
                                unit={kpiData ? '%' : undefined}
                                chipLabel={typeof kpiData?.healthiness?.change === 'number' ? `${kpiData.healthiness.change > 0 ? '+' : ''}${kpiData.healthiness.change}` : undefined}
                                chipTooltip="Change in percentage points (pp) vs the previous calendar day."
                                subtitle="Overall vitality estimate for this snapshot — higher is better (aim for at least 75%)."
                                chipDelta={typeof kpiData?.healthiness?.change === 'number' ? kpiData.healthiness.change : undefined}
                                increaseIsImprovement
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <KpiCard
                                darkMode={darkMode}
                                label="Disease risk"
                                value={kpiData?.riskDisease?.value ?? '—'}
                                unit={kpiData ? '%' : undefined}
                                chipLabel={typeof kpiData?.riskDisease?.change === 'number' ? `${kpiData.riskDisease.change > 0 ? '+' : ''}${kpiData.riskDisease.change}` : undefined}
                                chipTooltip="Change in percentage points (pp) vs the previous calendar day."
                                subtitle="Modeled disease pressure for the same snapshot — lower is better (aim for 30% or below)."
                                chipDelta={typeof kpiData?.riskDisease?.change === 'number' ? kpiData.riskDisease.change : undefined}
                                increaseIsImprovement={false}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <KpiCard
                                darkMode={darkMode}
                                label="Detected diseases"
                                value={kpiData?.diseases?.value ?? '—'}
                                chipLabel={typeof kpiData?.diseases?.change === 'number' ? `${kpiData.diseases.change > 0 ? '+' : ''}${kpiData.diseases.change}` : undefined}
                                chipTooltip="Change in number of flagged findings vs the previous calendar day."
                                subtitle="How many disease signals were counted — lower is better (aim for 20 or fewer)."
                                chipDelta={typeof kpiData?.diseases?.change === 'number' ? kpiData.diseases.change : undefined}
                                increaseIsImprovement={false}
                            />
                        </Grid>
                    </Grid>

                    <Box sx={{ mt: 2.25 }}>
                        <Typography variant="caption" sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 300,
                            color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            fontSize: '0.7rem',
                            display: 'block',
                            mb: 1.25,
                        }}>
                            Plant disease detection & locator insights
                        </Typography>
                        <LeafAnalysisECharts darkMode={darkMode} />
                    </Box>

                    <Grid container spacing={2} sx={{ mt: 0.25 }}>
                        <Grid item xs={12} md={6}>
                            <PanelCard
                                darkMode={darkMode}
                                title="Top alerts"
                                emptyText="No alerts for this date."
                                items={alerts.map(a => ({
                                    key: a.id,
                                    title: a.title,
                                    body: a.message,
                                    chip: a.severity,
                                }))}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <PanelCard
                                darkMode={darkMode}
                                title="Next actions"
                                emptyText="No actions suggested for this date."
                                items={recommendations.map((r, idx) => ({
                                    key: `${r.category}-${idx}`,
                                    title: r.title,
                                    body: Array.isArray(r.actions) && r.actions.length ? r.actions[0] : r.description,
                                    chip: r.priority,
                                }))}
                            />
                        </Grid>
                    </Grid>

                    <Grid container spacing={2} sx={{ mt: 0.25 }}>
                        <Grid item xs={12} md={6}>
                            <Card sx={{
                                bgcolor: 'transparent',
                                border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                                borderRadius: 1,
                                boxShadow: 'none',
                                height: '100%',
                            }}>
                                <CardContent sx={{ p: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1.25 }}>
                                        <Typography variant="caption" sx={{
                                            fontFamily: 'Manrope, sans-serif',
                                            fontWeight: 300,
                                            color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.5px',
                                            fontSize: '0.7rem',
                                        }}>
                                            Risk drivers
                                        </Typography>
                                        <Chip
                                            label={`${drivers.failing} / 3 failing`}
                                            size="small"
                                            sx={{
                                                height: 18,
                                                fontSize: 10,
                                                fontWeight: 300,
                                                bgcolor: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                                                color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)',
                                                borderRadius: 0.5,
                                            }}
                                        />
                                    </Box>

                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                        {drivers.list.map(d => (
                                            <Box key={d.key} sx={{
                                                p: 1.25,
                                                borderRadius: 0.75,
                                                bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                                border: d.bad
                                                    ? (darkMode ? '1px solid rgba(244, 67, 54, 0.25)' : '1px solid rgba(244, 67, 54, 0.25)')
                                                    : (darkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)'),
                                            }}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
                                                    <Typography variant="subtitle2" sx={{
                                                        fontFamily: 'Manrope, sans-serif',
                                                        fontWeight: 400,
                                                        color: darkMode ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)',
                                                        fontSize: '0.85rem',
                                                    }}>
                                                        {d.label}
                                                    </Typography>
                                                    <Typography variant="subtitle2" sx={{
                                                        fontFamily: 'Manrope, sans-serif',
                                                        fontWeight: 500,
                                                        color: d.bad
                                                            ? (darkMode ? 'rgba(244, 67, 54, 0.9)' : 'rgba(211, 47, 47, 0.9)')
                                                            : (darkMode ? 'rgba(76, 175, 80, 0.9)' : 'rgba(56, 142, 60, 0.9)'),
                                                        fontSize: '0.85rem',
                                                    }}>
                                                        {d.value}
                                                    </Typography>
                                                </Box>
                                                <Typography variant="body2" sx={{
                                                    mt: 0.35,
                                                    fontFamily: 'Manrope, sans-serif',
                                                    fontWeight: 300,
                                                    color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                                                    fontSize: '0.78rem',
                                                }}>
                                                    {d.rule}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <Card sx={{
                                bgcolor: 'transparent',
                                border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                                borderRadius: 1,
                                boxShadow: 'none',
                                height: '100%',
                            }}>
                                <CardContent sx={{ p: 2 }}>
                                    <Typography variant="caption" sx={{
                                        fontFamily: 'Manrope, sans-serif',
                                        fontWeight: 300,
                                        color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.5px',
                                        fontSize: '0.7rem',
                                        display: 'block',
                                        mb: 1.25,
                                    }}>
                                        Recent flights
                                    </Typography>

                                    {recentRows.length === 0 ? (
                                        <Typography variant="body2" sx={{
                                            fontFamily: 'Manrope, sans-serif',
                                            fontWeight: 300,
                                            color: darkMode ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
                                            fontSize: '0.85rem',
                                        }}>
                                            No flight history available.
                                        </Typography>
                                    ) : (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            {recentRows.map(r => (
                                                <Box key={r.key} sx={{
                                                    p: 1.25,
                                                    borderRadius: 0.75,
                                                    bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                                    border: darkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    gap: 1.25,
                                                }}>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography variant="subtitle2" sx={{
                                                            fontFamily: 'Manrope, sans-serif',
                                                            fontWeight: 400,
                                                            color: darkMode ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)',
                                                            fontSize: '0.85rem',
                                                            whiteSpace: 'nowrap',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                        }}>
                                                            {r.date}
                                                        </Typography>
                                                        <Typography variant="body2" sx={{
                                                            mt: 0.25,
                                                            fontFamily: 'Manrope, sans-serif',
                                                            fontWeight: 300,
                                                            color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                                                            fontSize: '0.78rem',
                                                        }}>
                                                            Health {typeof r.health === 'number' ? `${r.health}%` : '—'} · Risk {typeof r.risk === 'number' ? `${r.risk}%` : '—'} · Diseases {typeof r.diseases === 'number' ? r.diseases : '—'}
                                                        </Typography>
                                                    </Box>
                                                    <Chip
                                                        label={r.status}
                                                        size="small"
                                                        sx={{
                                                            height: 20,
                                                            fontSize: 10,
                                                            fontWeight: 400,
                                                            bgcolor: r.status === 'RISK'
                                                                ? (darkMode ? 'rgba(244, 67, 54, 0.12)' : 'rgba(244, 67, 54, 0.10)')
                                                                : (darkMode ? 'rgba(76, 175, 80, 0.12)' : 'rgba(76, 175, 80, 0.10)'),
                                                            color: r.status === 'RISK'
                                                                ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(211, 47, 47, 0.95)')
                                                                : (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(56, 142, 60, 0.95)'),
                                                            borderRadius: 0.75,
                                                        }}
                                                    />
                                                </Box>
                                            ))}
                                        </Box>
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>

                </Box>
            </Box>
        </PageLayout>
    );
}
