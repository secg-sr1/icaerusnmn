import './App.css';
import { useMemo } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { useStore } from './store/useStore';
import { createAppTheme } from './theme';

import ReportLeaves from './pages/ReportLeaves';
import ReportHealth from './pages/ReportHealth';
import Report from './pages/Report';
import Model from './pages/Model';
import Map from './pages/Map';
import InsightsDashboard from './pages/InsightsDashboard';

function App() {
    const darkMode = useStore(state => state.darkMode);
    const theme = useMemo(() => createAppTheme(darkMode), [darkMode]);

    return (
        <ThemeProvider theme={theme}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
                <CssBaseline />
                <Router>
                    <Routes>
                        <Route path="/" element={<Navigate replace to="/orthomosaic/2024-08-30-RGB" />} />

                        <Route path="/model" element={<Navigate replace to="/model/2023-04-21-RGB" />} />
                        <Route path="/model/:dateType" element={<Model />} />

                        <Route path="/report-charts" element={<Report />} />
                        <Route path="/report-leaves" element={<ReportLeaves />} />
                        <Route path="/report-health" element={<ReportHealth />} />

                        <Route path="/insights" element={<InsightsDashboard />} />

                        <Route path="/orthomosaic" element={<Navigate replace to="/orthomosaic/2024-08-30-RGB" />} />
                        <Route path="/orthomosaic/:dateType" element={<Map />} />

                        <Route path="*" element={<Navigate replace to="/orthomosaic/2024-08-30-RGB" />} />
                    </Routes>
                </Router>
            </LocalizationProvider>
        </ThemeProvider>
    );
}

export default App;
