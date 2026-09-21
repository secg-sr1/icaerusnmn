import React, { useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { useStore } from '../store/useStore';
import PageLayout from '../components/PageLayout';
import ColorToggleButton from '../components/ColorToggleButton';
import ChartsCollection from '../datavizualization/ChartsCollection';
import DateSelector from '../components/DateSelector';

export default function ReportHealth() {
    useEffect(() => { document.title = 'ICAERUS · Health'; }, []);

    const darkMode = useStore(state => state.darkMode);

    const scrollbarSx = {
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
    };

    return (
        <PageLayout>
            <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                px: 3,
                py: 2.5,
                flexShrink: 0,
                borderBottom: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                bgcolor: darkMode ? 'rgba(18,18,18,0.3)' : 'rgba(250,250,250,0.5)',
                backdropFilter: 'blur(8px)',
            }}>
                <Typography variant='h5' sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 400,
                    color: darkMode ? 'rgba(255,255,255,0.95)' : 'rgba(0,0,0,0.9)',
                    letterSpacing: '0.5px',
                    fontSize: '1.5rem',
                }}>
                    REPORT
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        px: 2,
                        py: 0.75,
                        borderRadius: 2,
                        bgcolor: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                        border: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                    }}>
                        <Typography variant='body1' sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 400,
                            color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)',
                            fontSize: 13,
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                        }}>
                            Healthiness
                        </Typography>
                    </Box>

                    <DateSelector darkMode={darkMode} />
                </Box>
            </Box>

            <Box sx={scrollbarSx}>
                <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <ChartsCollection darkMode={darkMode} />
                </Box>
            </Box>

            <Box sx={{
                flexShrink: 0,
                borderTop: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                py: 2,
                display: 'flex',
                justifyContent: 'center',
                bgcolor: darkMode ? 'rgba(18,18,18,0.4)' : 'rgba(250,250,250,0.6)',
                backdropFilter: 'blur(8px)',
            }}>
                <ColorToggleButton darkMode={darkMode} />
            </Box>
        </PageLayout>
    );
}
