import React, { useEffect, useState } from 'react';
import ReactEcharts from 'echarts-for-react';
import * as echarts from 'echarts';

import api from '../services/api'; // ✅ import your service

const GradientLineChart = ({ darkMode = false }) => {
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // ✅ use api.get instead of fetch
        const response = await api.get('/assets/6f73221f-78db-4950-b441-48b6b30b611f.json');
        setChartData(response.data); // since axios auto-parses JSON
        console.log(response.data);
      } catch (error) {
        console.error('Failed to fetch percentage data:', error);
      }
    };

    fetchData();
  }, []);

  const dates = chartData.map((item) => item.date);
  const values = chartData.map((item) => item.percentage);

  const textColor = darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)';
  const axisLineColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
  const splitLineColor = darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
  const axisLabelColor = darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)';
  const backgroundColor = darkMode ? 'rgba(18, 18, 18, 0.5)' : 'rgba(255, 255, 255, 0.5)';
  const gradientEndColor = darkMode ? 'rgba(18, 18, 18, 0)' : 'rgba(0, 0, 0, 0)';

  const option = {
    backgroundColor: 'transparent',
    title: {
      text: 'Healthiness Percentage Over Time',
      left: 'center',
      top: '0',
      textStyle: {
        fontSize: 20,
        fontFamily: 'manrope',
        fontWeight: 400,
        color: textColor,
      },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: backgroundColor,
      borderColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
      borderWidth: 1,
      textStyle: {
        fontSize: 12,
        fontFamily: 'manrope',
        fontWeight: 400,
        color: textColor,
      },
      formatter: function (params) {
        let tooltipContent = `<div style="font-weight: 500; margin-bottom: 4px;">${params[0].axisValue}</div>`;
        params.forEach((item) => {
          tooltipContent += `<div style="margin-top: 2px;">
            <span style="display:inline-block;margin-right:8px;border-radius:50%;width:10px;height:10px;background-color:rgb(173, 248, 2);"></span>
            ${item.seriesName}: <strong>${item.data.toFixed(2)}%</strong>
          </div>`;
        });
        return tooltipContent;
      },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: {
        lineStyle: {
          color: axisLineColor
        }
      },
      axisLabel: {
        textStyle: {
          fontSize: 10,
          fontFamily: 'manrope',
          color: axisLabelColor,
        },
      },
      splitLine: {
        show: false
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: axisLineColor
        }
      },
      axisLabel: {
        formatter: '{value} %',
        textStyle: {
          fontSize: 10,
          fontFamily: 'manrope',
          color: axisLabelColor,
        },
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor,
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: 'Healthiness',
        type: 'line',
        smooth: false,
        lineStyle: {
          color: 'rgb(173, 248, 2)',
          width: 2,
        },
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 8,
        itemStyle: {
          color: 'rgb(173, 248, 2)',
        },
        areaStyle: {
          opacity: darkMode ? 0.2 : 0.3,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgb(173, 248, 2)' },
            { offset: 1, color: gradientEndColor },
          ]),
        },
        emphasis: {
          focus: 'series',
        },
        data: values,
      },
    ],
  };

  return (
    <div style={{ paddingTop: 10 }}>
      <ReactEcharts option={option} style={{ height: 400, width: '100%' }} />
    </div>
  );
};

export default GradientLineChart;
