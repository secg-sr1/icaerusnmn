import React, { useEffect, useState, useRef } from 'react'
import { Paper, Box, useTheme } from '@mui/material';

import GradientLineChart from "./GradientLineChart.jsx"
import GradientLineNdvi from "./GradientLineNdvi.jsx"
import PlantHeightChart from "./PlantHeightChart.jsx"


import TemperatureChartB from "./TemperatureChartB.jsx"

import SoilTemperatureChartB from './SoilTemperatureChartB.jsx';
import SoilMoistureChartB from './SoilMoistureChartB.jsx';
import SunlightChartB from './SunlightChartB.jsx';

const ChartCard = ({ children, darkMode }) => {
    return (
        <Paper
            elevation={0}
            sx={{
                p: 3,
                borderRadius: 3,
                bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.5)',
                border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
                transition: 'all 0.2s ease',
                backdropFilter: 'blur(8px)',
                '&:hover': {
                    borderColor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
                    boxShadow: darkMode 
                        ? '0 4px 20px rgba(0, 0, 0, 0.3)' 
                        : '0 4px 20px rgba(0, 0, 0, 0.08)',
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.6)'
                }
            }}
        >
            {children}
        </Paper>
    );
};

export default function AnualChart({ darkMode = false }) {

    return (
        <>
            <ChartCard darkMode={darkMode}>
                <GradientLineChart darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <PlantHeightChart darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <GradientLineNdvi darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <TemperatureChartB darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <SoilTemperatureChartB darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <SoilMoistureChartB darkMode={darkMode} />
            </ChartCard>
            <ChartCard darkMode={darkMode}>
                <SunlightChartB darkMode={darkMode} />
            </ChartCard>
        </>
    );

}