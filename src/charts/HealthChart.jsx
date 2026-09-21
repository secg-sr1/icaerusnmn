import React, { useMemo } from 'react';
import ReactEcharts from 'echarts-for-react';
import { reportPalette } from '../theme/reportPalette';

const HealthChart = React.memo(({ title, value, darkMode = false }) => {
  // Match the same color logic as the healthiness indicator
  // >= 90: green, >= 80: yellow, < 80: red
  let color;
  if (value >= 90) {
    color = reportPalette.health.good;
  } else if (value >= 80) {
    color = reportPalette.health.ok;
  } else {
    color = reportPalette.health.bad;
  }

  const tooltipBg = darkMode ? 'rgba(18, 18, 18, 0.9)' : 'rgba(255, 255, 255, 0.95)';
  const tooltipText = darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)';

  const option = useMemo(() => ({
    tooltip: {
      trigger: 'item',
      backgroundColor: tooltipBg,
      borderColor: darkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)',
      borderWidth: 1,
      textStyle: {
        fontFamily: 'Manrope, sans-serif',
        fontSize: 12,
        fontWeight: 400,
        color: tooltipText,
      },
      formatter: (params) => {
        // Only show tooltip for the "filled" slice.
        if (!params?.name) return '';
        const val = typeof params?.value === 'number' ? params.value : value;
        return `<div style="font-weight: 500; margin-bottom: 2px;">${params.name}</div>
                <div><strong>${val}%</strong></div>`;
      },
      extraCssText: 'box-shadow: 0 10px 30px rgba(0,0,0,0.25); border-radius: 0; backdrop-filter: blur(10px);',
    },
    series: [
      {
        name: 'Healthiness',
        type: 'pie',
        radius: ['60%', '75%'],
        avoidLabelOverlap: false,
        label: {
          show: false,
          position: 'center',
        },
        emphasis: {
          label: {
            show: false,
            fontSize: '20',
            fontWeight: 'bold',
          },
        },
        labelLine: {
          show: false,
        },
        animation: false, // Disable animation for better performance
        data: [
          {
            value,
            name: title,
            itemStyle: { color: color },
          },
          {
            value: 100 - value,
            name: '',
            itemStyle: { color: reportPalette.health.remainder },
          },
        ],
      },
    ],
  }), [value, title, color, darkMode, tooltipBg, tooltipText]);

  return <ReactEcharts option={option} style={{ height: 200, width: '100%' }} opts={{ renderer: 'svg' }} />;
});

HealthChart.displayName = 'HealthChart';

export default HealthChart;
