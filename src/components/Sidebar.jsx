import { Box, List, ListItem, ListItemButton, Typography } from '@mui/material';
import GradientIcon from '@mui/icons-material/Gradient';
import { ThreeDRotation as ThreeDRotationIcon, Insights as InsightsIcon } from '@mui/icons-material';
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import { Link, useLocation } from 'react-router-dom';

const REPORT_SUB_ITEMS = [
    { value: 'charts', link: '/report-charts' },
    { value: 'leaves', link: '/report-leaves' },
    { value: 'health', link: '/report-health' },
];

const NAV_ITEMS = [
    { title: 'Map', icon: <GradientIcon sx={{ fontSize: 20 }} />, link: '/orthomosaic', segment: 'orthomosaic', step: 1 },
    { title: 'Model', icon: <ThreeDRotationIcon sx={{ fontSize: 20 }} />, link: '/model', segment: 'model', step: 2 },
    { title: 'Report', icon: <AssessmentOutlinedIcon sx={{ fontSize: 20 }} />, link: '/report-charts', segment: 'report', step: 3, subItems: REPORT_SUB_ITEMS },
    { title: 'Insights', icon: <InsightsIcon sx={{ fontSize: 20 }} />, link: '/insights', segment: 'insights', step: 4 },
];

function SidebarItem({ title, icon, link, segment, darkMode, subItems }) {
    const location = useLocation();
    const isActive = location.pathname.includes(segment);

    return (
        <ListItem disablePadding sx={{ width: '100%' }}>
            <ListItemButton
                component={Link}
                to={link}
                sx={{
                    justifyContent: 'center',
                    py: 1.1,
                    px: 0.5,
                    borderRadius: 1.5,
                    bgcolor: isActive ? (darkMode ? 'rgba(121,200,146,0.14)' : 'rgba(36,107,59,0.1)') : 'transparent',
                    '&:hover': {
                        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)'
                    }
                }}
                href={link}
            >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.6 }}>
                    <Box sx={{
                        p: 0.75,
                        borderRadius: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isActive
                            ? 'text.primary'
                            : 'text.secondary',
                        bgcolor: 'transparent',
                        transition: 'all 0.2s ease',
                    }}>
                        {icon}
                    </Box>
                    <Typography sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: isActive ? 500 : 300,
                        fontSize: 9,
                        letterSpacing: '0.4px',
                        textTransform: 'none',
                        color: isActive
                            ? (darkMode ? '#edf4ed' : '#172018')
                            : (darkMode ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)'),
                        lineHeight: 1,
                        userSelect: 'none',
                    }}>
                        {title}
                    </Typography>
                    {/* Report sub-page dots — always visible as discoverability hint */}
                    {subItems && (
                        <Box sx={{ display: 'flex', gap: 0.75, mt: 0.25 }}>
                            {subItems.map(sub => (
                                <Box
                                    key={sub.value}
                                    component={Link}
                                    to={sub.link}
                                    onClick={e => e.stopPropagation()}
                                    title={sub.value}
                                    sx={{
                                        width: 5,
                                        height: 5,
                                        borderRadius: '50%',
                                        flexShrink: 0,
                                        display: 'block',
                                        textDecoration: 'none',
                                        transition: 'background-color 0.2s ease',
                                        bgcolor: location.pathname.includes(sub.value)
                                            ? (darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)')
                                            : isActive
                                            ? (darkMode ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)')
                                            : (darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'),
                                        '&:hover': {
                                            bgcolor: darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)',
                                        }
                                    }}
                                />
                            ))}
                        </Box>
                    )}
                </Box>
            </ListItemButton>
        </ListItem>
    );
}

export default function Sidebar({ darkMode = false }) {
    return (
        <Box sx={{
            width: 72,
            flexShrink: 0,
            bgcolor: 'background.paper',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            py: 1.5,
            borderRight: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)'
        }}>
            <List sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                pt: 1.5,
                gap: 0.5,
                width: '100%',
                px: 0.75
            }}>
                {NAV_ITEMS.map(item => (
                    <SidebarItem key={item.segment} {...item} darkMode={darkMode} step={item.step} subItems={item.subItems} />
                ))}
            </List>
        </Box>
    );
}
