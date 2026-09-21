import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { Box, Card, CardContent, Grid, Typography } from '@mui/material';

const KEYS = [
  '1B', '2C', '6A', '9B',
  '10B', '14B', '18A', '18B',
  '18C', '23B', '26B', '30B',
  '30C', '32B', '39A', '39C',
];

const DATES = ['May 10', 'May 23', 'Jun 18', 'Jul 3', 'Jul 17', 'Jul 31', 'Aug 13', 'Aug 30'];

// Recreated from the reference plots (approximate values, same shapes/ranges).
const TIMESERIES = {
  '1B':  [0.22, 0.18, 0.16, 0.165, 0.16, 0.16, 0.07, 0.11],
  '2C':  [0.18, 0.175, 0.175, 0.15, 0.16, 0.10, 0.10, 0.07],
  '6A':  [0.17, 0.18, 0.15, 0.16, 0.155, 0.14, 0.135, 0.02],
  '9B':  [0.15, 0.11, 0.16, 0.155, 0.16, 0.145, 0.07, 0.06],
  '10B': [0.20, 0.19, 0.18, 0.175, 0.18, 0.14, 0.125, 0.05],
  '14B': [0.16, 0.185, 0.18, 0.17, 0.155, 0.11, 0.09, 0.125],
  '18A': [0.20, 0.195, 0.155, 0.15, 0.15, 0.14, 0.10, -0.12],
  '18B': [0.19, 0.185, 0.145, 0.165, 0.165, 0.155, 0.125, 0.10],
  '18C': [0.17, 0.172, 0.18, 0.16, 0.17, 0.11, 0.095, -0.05],
  '23B': [0.18, 0.18, 0.15, 0.17, 0.175, 0.14, 0.06, -0.05],
  '26B': [0.20, 0.18, 0.16, 0.15, 0.155, 0.135, 0.10, -0.06],
  '30B': [0.14, 0.19, 0.16, 0.16, 0.17, 0.12, 0.105, 0.04],
  '30C': [0.18, 0.17, 0.02, 0.13, 0.19, 0.145, 0.10, 0.08],
  '32B': [0.17, 0.19, 0.14, 0.16, 0.17, 0.15, 0.08, -0.04],
  '39A': [0.16, 0.158, 0.16, 0.17, 0.15, 0.14, 0.145, 0.06],
  '39C': [0.16, 0.15, 0.16, 0.145, 0.17, 0.10, 0.12, -0.02],
};

// Recreated from the reference scatter (approximate).
const DISEASE_POINTS = {
  suspected: [
    ['Jun 18', '6A'],
    ['Jul 31', '2C'],
    ['Jul 31', '26B'],
    ['Jul 31', '39C'],
    ['Aug 13', '1B'],
    ['Aug 13', '2C'],
    ['Aug 13', '9B'],
    ['Aug 13', '14B'],
    ['Aug 13', '18C'],
    ['Aug 13', '23B'],
    ['Aug 13', '26B'],
    ['Aug 13', '32B'],
    ['Aug 30', '1B'],
    ['Aug 30', '2C'],
    ['Aug 30', '6A'],
    ['Aug 30', '9B'],
    ['Aug 30', '10B'],
    ['Aug 30', '18B'],
    ['Aug 30', '30B'],
    ['Aug 30', '30C'],
    ['Aug 30', '39A'],
  ],
  confirmed: [
    ['Jun 18', '30C'],
    ['Aug 30', '18A'],
    ['Aug 30', '18C'],
    ['Aug 30', '23B'],
    ['Aug 30', '26B'],
    ['Aug 30', '32B'],
    ['Aug 30', '39C'],
  ],
};

function cardSx(darkMode) {
  return {
    bgcolor: 'transparent',
    border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
    borderRadius: 1,
    boxShadow: 'none',
    height: '100%',
  };
}

export default function LeafAnalysisECharts({ darkMode = false }) {
  const smallMultiplesOption = useMemo(() => {
    const grids = [];
    const xAxis = [];
    const yAxis = [];
    const series = [];

    const cols = 4;
    const rows = Math.ceil(KEYS.length / cols);

    // Tight but readable layout like the reference image
    const left = 2;
    // Reduce top padding so plots start higher (less empty space).
    const top = 3;
    const right = 2;
    const bottom = 4;

    const gridH = (100 - top - bottom) / rows;
    const gridW = (100 - left - right) / cols;

    KEYS.forEach((key, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const gridIndex = idx;
      const isBottomRow = r === rows - 1;
      const isFirstCol = c === 0;

      grids.push({
        left: `${left + c * gridW + 0.7}%`,
        top: `${top + r * gridH + 2}%`,
        width: `${gridW - 2.2}%`,
        height: `${gridH - 6.2}%`,
        containLabel: false,
      });

      xAxis.push({
        type: 'category',
        gridIndex,
        data: DATES,
        boundaryGap: false,
        axisLabel: {
          fontSize: 9,
          color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
          rotate: 45,
          interval: 1,
          margin: 10,
        },
        axisTick: { show: false },
        axisLine: { lineStyle: { color: darkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)' } },
        splitLine: { show: false },
      });

      // Option B (y-scale): per-key min/max with padding for readability
      const values = TIMESERIES[key] ?? [];
      const minV = values.length ? Math.min(...values) : -0.2;
      const maxV = values.length ? Math.max(...values) : 0.5;
      const pad = Math.max(0.03, (maxV - minV) * 0.18);
      const yMin = minV - pad;
      const yMax = maxV + pad;

      yAxis.push({
        type: 'value',
        gridIndex,
        min: yMin,
        max: yMax,
        axisLabel: isFirstCol ? {
          fontSize: 9,
          color: darkMode ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
        } : { show: false },
        axisTick: { show: false },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' } },
      });

      const lineColor = '#2E75B6';
      series.push({
        type: 'line',
        name: key,
        xAxisIndex: gridIndex,
        yAxisIndex: gridIndex,
        data: (TIMESERIES[key] ?? []).map((v, i) => [DATES[i], v]),
        // Option A (sparkline): no per-point symbols, show last value only.
        showSymbol: false,
        lineStyle: { width: 2, color: lineColor },
        itemStyle: { color: lineColor },
        // Option A (emphasis): hover highlight + fade others
        emphasis: { focus: 'series' },
        blur: { lineStyle: { opacity: 0.15 }, itemStyle: { opacity: 0.15 } },
        tooltip: { show: false },
      });

      // Last value dot (sparkline-style)
      if (values.length > 0) {
        series.push({
          type: 'scatter',
          name: `${key}-last`,
          xAxisIndex: gridIndex,
          yAxisIndex: gridIndex,
          data: [[DATES[values.length - 1], values[values.length - 1]]],
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: lineColor },
          emphasis: { focus: 'series' },
          tooltip: { show: false },
          z: 3,
        });
      }

    });

    const graphics = KEYS.map((key, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      return {
        type: 'text',
        left: `${left + c * gridW + 2.2}%`,
        top: `${top + r * gridH - 0.5}%`,
        style: {
          text: key,
          font: '12px Manrope, sans-serif',
          fill: darkMode ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.75)',
        },
      };
    });

    return {
      animation: false,
      grid: grids,
      xAxis,
      yAxis,
      series,
      graphic: graphics,
    };
  }, [darkMode]);

  const battleshipOption = useMemo(() => {
    // 0 = empty, 1 = suspected (orange), 2 = confirmed (red)
    const keySet = new Set(KEYS);
    const dateSet = new Set(DATES);
    const valueByCell = new Map();
    for (const d of DATES) {
      for (const k of KEYS) valueByCell.set(`${d}::${k}`, 0);
    }
    for (const [d, k] of DISEASE_POINTS.suspected) {
      if (dateSet.has(d) && keySet.has(k)) valueByCell.set(`${d}::${k}`, 1);
    }
    for (const [d, k] of DISEASE_POINTS.confirmed) {
      if (dateSet.has(d) && keySet.has(k)) valueByCell.set(`${d}::${k}`, 2);
    }

    const data = [];
    for (const d of DATES) {
      for (const k of KEYS) {
        data.push([d, k, valueByCell.get(`${d}::${k}`) ?? 0]);
      }
    }

    const gridLine = '#c6c7c8';
    const axisText = darkMode ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.62)';
    const boardWhite = darkMode ? 'rgba(255,255,255,0.02)' : '#ffffff';
    const boardGray = darkMode ? 'rgba(255,255,255,0.04)' : '#f3f4f6';
    const emptyCell = darkMode ? 'rgba(255,255,255,0.00)' : 'rgba(0,0,0,0.00)';
    const suspectedFill = darkMode ? 'rgba(245, 166, 35, 0.12)' : 'rgba(245, 166, 35, 0.10)';
    const confirmedFill = darkMode ? 'rgba(208, 2, 27, 0.14)' : 'rgba(208, 2, 27, 0.12)';

    return {
      animation: false,
      grid: { left: 66, right: 22, top: 56, bottom: 46, containLabel: false },
      title: {
        text: 'Diseased leaves',
        left: 'center',
        top: 10,
        textStyle: {
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 400,
          fontSize: 16,
          color: darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)',
        },
      },
      legend: {
        top: 34,
        left: 'center',
        icon: 'roundRect',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: {
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          fontSize: 11,
          color: axisText,
        },
        data: [
          { name: 'suspected' },
          { name: 'confirmed' },
        ],
      },
      tooltip: {
        trigger: 'item',
        formatter: (p) => {
          const v = p.value?.[2] ?? 0;
          const label = v === 2 ? 'confirmed' : v === 1 ? 'suspected' : 'empty';
          return `${p.value[1]} · ${p.value[0]} · ${label}`;
        },
      },
      xAxis: {
        type: 'category',
        name: 'Dates',
        nameLocation: 'middle',
        nameGap: 34,
        data: DATES,
        axisTick: { show: false },
        axisLabel: {
          fontSize: 11,
          color: axisText,
        },
        // Keep outer axis a bit stronger; internal grid stays thin.
        axisLine: { lineStyle: { color: gridLine, width: 1 } },
        splitLine: { show: false },
        splitArea: { show: false },
      },
      yAxis: {
        type: 'category',
        name: 'Keys',
        nameLocation: 'middle',
        nameGap: 45,
        data: [...KEYS].reverse(),
        axisTick: { show: false },
        axisLabel: {
          fontSize: 11,
          color: axisText,
        },
        axisLine: { lineStyle: { color: gridLine, width: 1 } },
        // Thin internal board grid lines
        splitLine: { lineStyle: { color: gridLine, width: 1 } },
        splitArea: {
          show: true,
          areaStyle: {
            color: [boardWhite, boardGray],
          },
        },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 2,
        inRange: {
          color: [
            emptyCell,
            suspectedFill,
            confirmedFill,
          ],
        },
      },
      series: [
        {
          name: 'board',
          type: 'heatmap',
          data,
          itemStyle: {
            // Thin cell borders (the board grid)
            borderWidth: 0.2,
            borderColor: gridLine,
          },
          label: {
            show: true,
            formatter: (p) => (p.value?.[2] ?? 0) > 0 ? '×' : '',
            position: 'insideBottomRight',
            // Push closer to the absolute corner of the cell.
            offset: [10, 8],
            color: (p) => {
              const v = p.value?.[2] ?? 0;
              // Match legend colors
              if (v === 2) return '#d0021b';
              if (v === 1) return '#f5a623';
              return 'transparent';
            },
            fontSize: 24,
            fontWeight: 500,
            // Contrasting outline; keep stroke light so the "×" stays thin but readable.
            textBorderColor: darkMode ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.60)',
            textBorderWidth: 2,
            textShadowColor: darkMode ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.28)',
            textShadowBlur: 2,
            textShadowOffsetX: 0,
            textShadowOffsetY: 1,
            padding: 0,
          },
          emphasis: {
            itemStyle: {
              borderWidth: 2,
              borderColor: darkMode ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
            },
          },
          tooltip: { show: true },
        },
        {
          name: 'suspected',
          type: 'scatter',
          data: [],
          symbol: 'circle',
          symbolSize: 10,
          itemStyle: { color: '#f5a623' },
        },
        {
          name: 'confirmed',
          type: 'scatter',
          data: [],
          symbol: 'circle',
          symbolSize: 10,
          itemStyle: { color: '#d0021b' },
        },
      ],
    };
  }, [darkMode]);

  return (
    <Box>
      <Grid container spacing={2} alignItems="stretch">
        <Grid item xs={12} md={12}>
          <Card sx={cardSx(darkMode)}>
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
                Leaf analysis · per-key trend
              </Typography>
              <Box sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1.25,
                alignItems: 'center',
                mb: 1.25,
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 16, height: 2, bgcolor: '#2E75B6', borderRadius: 1 }} />
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.6)',
                    fontSize: '0.72rem',
                  }}>
                    trend
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 8, height: 8, bgcolor: '#2E75B6', borderRadius: '50%' }} />
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.6)',
                    fontSize: '0.72rem',
                  }}>
                    latest value
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
                  fontSize: '0.72rem',
                }}>
                  Each tile is one key; y-axis is the leaf score (unitless) and the y-scale is per key for readability.
                </Typography>
              </Box>
              <Box sx={{
                position: 'sticky',
                top: 0,
                zIndex: 2,
                mb: 1,
                py: 0.75,
                px: 1,
                bgcolor: darkMode ? 'rgba(18,18,18,0.92)' : 'rgba(255,255,255,0.92)',
                backdropFilter: 'blur(8px)',
                border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.06)',
                borderRadius: 1,
              }}>
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.6)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.2px',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  Dates: {DATES.join(' · ')}
                </Typography>
              </Box>
              <ReactECharts option={smallMultiplesOption} style={{ height: 980, width: '100%' }} notMerge lazyUpdate />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={12}>
          <Card sx={cardSx(darkMode)}>
            <CardContent sx={{ p: 2 }}>
              <ReactECharts option={battleshipOption} style={{ height: 420, width: '100%' }} notMerge lazyUpdate />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

