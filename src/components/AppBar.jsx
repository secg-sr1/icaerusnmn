import { AppBar, Toolbar, Typography, IconButton, Box } from "@mui/material";
import { DarkMode, LightMode } from "@mui/icons-material";

export default function AppBarLayout({ darkMode, setDarkMode }) {
    return <AppBar
        position="static"
        elevation={0}
        sx={{
            bgcolor: 'background.paper',
            backdropFilter: 'blur(10px)',
            borderBottom: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)'
        }}
    >
        <Toolbar sx={{ minHeight: '64px !important', px: { xs: 1.5, sm: 2.5 }, gap: 1.5 }}>
            <Box
                component="img"
                src="/icaerus-logo.png"
                alt="ICAERUS logo"
                sx={{
                    width: 36,
                    height: 36,
                    objectFit: 'contain',
                    flexShrink: 0,
                }}
            />
            <Typography
                variant="h5"
                sx={{
                    flexGrow: 1,
                    fontSize: { xs: '1.1rem', sm: '1.3rem', md: '1.4rem' },
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: 'text.primary',
                    letterSpacing: '0.35px'
                }}
            >
                ICAERUS
            </Typography>
            <Typography sx={{
                fontSize: { xs: '0.65rem', sm: '0.7rem', md: '0.75rem' },
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                pr: 1.5,
                color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
            }}>
                Vineyard monitoring
            </Typography>
            <img
                src="/Noumena_logo_squared.png"
                alt="NMN Logo"
                style={{ maxHeight: 28, opacity: 0.75, marginRight: 4 }}
            />
            <IconButton
                aria-label={darkMode ? 'Use light theme' : 'Use dark theme'}
                onClick={() => setDarkMode(!darkMode)}
                sx={{
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
                    '&:hover': {
                        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'
                    }
                }}
            >
                {darkMode ? <LightMode /> : <DarkMode />}
            </IconButton>
        </Toolbar>
    </AppBar>;
}
