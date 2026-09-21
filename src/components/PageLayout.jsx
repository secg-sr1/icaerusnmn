import { Box } from '@mui/material';
import AppBarLayout from './AppBar';
import Sidebar from './Sidebar';
import { useStore } from '../store/useStore';

export default function PageLayout({ children }) {
    const darkMode = useStore(state => state.darkMode);
    const setDarkMode = useStore(state => state.setDarkMode);
    const dateChange = useStore(state => state.dateChange);

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
            <AppBarLayout darkMode={darkMode} setDarkMode={setDarkMode} dateChange={dateChange} />
            <Box sx={{ display: 'flex', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}>
                <Sidebar darkMode={darkMode} />
                <Box
                    sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', position: 'relative', minHeight: 0, overflow: 'hidden' }}
                >
                    {children}
                </Box>
            </Box>
        </Box>
    );
}
