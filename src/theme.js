import { createTheme } from '@mui/material';

export function createAppTheme(darkMode) {
    return createTheme({
        shape: {
            borderRadius: 0,
        },
        palette: {
            mode: darkMode ? 'dark' : 'light',
            primary: { main: darkMode ? '#79c892' : '#246b3b' },
            background: {
                default: darkMode ? '#111611' : '#f4f6f2',
                paper: darkMode ? '#192019' : '#ffffff',
            },
            text: {
                primary: darkMode ? '#edf4ed' : '#172018',
                secondary: darkMode ? '#a7b2a8' : '#667068',
            },
            divider: darkMode ? '#303a31' : '#dce3da',
        },
        breakpoints: {
            values: { xs: 0, sm: 834, md: 1080, lg: 1920, xl: 2060 }
        },
        components: {
            MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 500 } } },
            MuiSlider: {
                styleOverrides: {
                    root: { height: 2, padding: '8px 0' },
                    rail: { height: 2, borderRadius: 2, opacity: 0.28 },
                    track: { height: 2, border: 0, borderRadius: 2 },
                    thumb: {
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        boxShadow: `0 0 0 1px ${darkMode ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.2)'}`,
                        '&:hover, &.Mui-focusVisible': {
                            boxShadow: `0 0 0 5px ${darkMode ? 'rgba(121,200,146,.18)' : 'rgba(36,107,59,.14)'}`,
                        },
                    },
                },
            },
            MuiCssBaseline: { styleOverrides: { body: { backgroundImage: 'none' } } },
        },
    });
}
