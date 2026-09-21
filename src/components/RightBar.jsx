import * as React from 'react';
import { useEffect, useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import { useTheme } from '@mui/material/styles';
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { getKPIData } from '../utils/kpiUtils';

const Counter = ({ endValue }) => {
    const [count, setCount] = useState(0);
    
    
    useEffect(() => {
        let start = 0;
        const duration = 500; // 1 second
        const increment = endValue / (duration / 16);
        
        const interval = setInterval(() => {
            start += increment;
            if (start >= endValue) {
                setCount(endValue);
                clearInterval(interval);
            } else {
                setCount(Math.ceil(start));
            }
        }, 16);
        
        return () => clearInterval(interval);
    }, [endValue]);
    
    return <>{count}</>;
};



export default function RightBar({ darkMode }) {
    const theme = useTheme();
    const dateChange = useStore(state => state.dateChange);
    const [collapsed, setCollapsed] = useState(false);

    const kpiData = useMemo(() => {
        if (!dateChange) return null;
        return getKPIData(dateChange);
    }, [dateChange]);

    const healthiness = kpiData?.healthiness?.value ?? 76;
    const riskDisease = kpiData?.riskDisease?.value ?? 34;
    const diseases = kpiData?.diseases?.value ?? 19;

    const cardSx = {
        borderRadius: 2,
        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
        backdropFilter: 'blur(10px)',
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)'
    };

    if (collapsed) {
        return (
            <Card elevation={0} sx={{ ...cardSx, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconButton
                    size="small"
                    onClick={() => setCollapsed(false)}
                    sx={{
                        p: 0.75,
                        color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.45)',
                        '&:hover': { color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)' }
                    }}
                >
                    <ExpandMore sx={{ fontSize: 16 }} />
                </IconButton>
            </Card>
        );
    }

    return (
        <Box sx={{ width: { xs: '120px', sm: '140px' }, maxWidth: '160px' }}>
            <Card elevation={0} sx={cardSx}>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 0.75, pr: 0.75 }}>
                    <IconButton
                        size="small"
                        onClick={() => setCollapsed(true)}
                        sx={{
                            p: 0.25,
                            color: darkMode ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
                            '&:hover': { color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)' }
                        }}
                    >
                        <ExpandLess sx={{ fontSize: 16 }} />
                    </IconButton>
                </Box>
                <CardContent sx={{
                    px: 2.5,
                    pt: 0.5,
                    pb: 3,
                    '&:last-child': { pb: 3 }
                }}>
                    <Box sx={{ mb: 3.5 }}>
                        <Typography sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 400,
                            fontSize: 36,
                            lineHeight: 1,
                            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
                            mb: 0.5
                        }}>
                            <Counter endValue={healthiness} />
                        </Typography>
                        <Typography sx={{
                            fontSize: 12,
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 300,
                            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
                            letterSpacing: '0.3px'
                        }}>
                            healthiness %
                        </Typography>
                    </Box>

                    <Box sx={{ mb: 3.5 }}>
                        <Typography sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 400,
                            fontSize: 32,
                            lineHeight: 1,
                            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
                            mb: 0.5
                        }}>
                            <Counter endValue={riskDisease} />
                        </Typography>
                        <Typography sx={{
                            fontSize: 12,
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 300,
                            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
                            letterSpacing: '0.3px'
                        }}>
                            risk disease %
                        </Typography>
                    </Box>

                    <Box>
                        <Typography sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 400,
                            fontSize: 32,
                            lineHeight: 1,
                            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
                            mb: 0.5
                        }}>
                            <Counter endValue={diseases} />
                        </Typography>
                        <Typography sx={{
                            fontFamily: 'Manrope, sans-serif',
                            fontWeight: 300,
                            fontSize: 12,
                            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
                            letterSpacing: '0.3px'
                        }}>
                            diseases #
                        </Typography>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
}