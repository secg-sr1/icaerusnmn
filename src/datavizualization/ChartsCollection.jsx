import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Box, Card, CardContent, Typography } from '@mui/material';

import api from '../services/api'; // ✅ import api service

import HealthChart from '../charts/HealthChart';
import { getHealthHealthiness, getHealthVARI } from '../utils/leafDataUtils';
import { useStore } from '../store/useStore';
import { reportPalette } from '../theme/reportPalette';

// Memoized card component to prevent unnecessary re-renders
const HealthCard = React.memo(({ image, healthiness, ndvi, formattedDate, formattedTitle, darkMode }) => {
  return (
    <Card 
      sx={{ 
        maxWidth: '100%',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.8)',
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
        boxShadow: darkMode 
          ? '0 2px 8px rgba(0, 0, 0, 0.3)' 
          : '0 2px 8px rgba(0, 0, 0, 0.08)',
        transition: 'all 0.3s ease',
        backdropFilter: 'blur(8px)',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: darkMode 
            ? '0 8px 24px rgba(0, 0, 0, 0.4)' 
            : '0 8px 24px rgba(0, 0, 0, 0.15)',
          borderColor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
        }
      }}
    >
      {/* Chart Area - Fixed Height to Match Image Height */}
      <Box sx={{ 
        position: 'relative', 
        width: '100%', 
        height: 240, 
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: darkMode ? 'rgba(18, 18, 18, 0.6)' : 'rgba(250, 250, 250, 0.9)',
      }}>
        <HealthChart title="Healthiness" value={healthiness} darkMode={darkMode} />
      </Box>

      {/* Metadata */}
      <CardContent 
        sx={{ 
          bgcolor: darkMode ? 'rgba(18, 18, 18, 0.6)' : 'rgba(250, 250, 250, 0.9)',
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
          p: 2,
          '&:last-child': { pb: 2 }
        }}
      >
        <Typography 
          variant="body2" 
          sx={{ 
            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
            fontSize: 11,
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 400,
            mb: 0.5,
            letterSpacing: '0.3px'
          }}
        >
          {formattedDate}
        </Typography>
        <Typography 
          variant="h6" 
          sx={{ 
            fontWeight: 500,
            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
            fontFamily: 'Manrope, sans-serif',
            fontSize: 15,
            mb: 1.5,
            letterSpacing: '0.2px'
          }}
        >
          {formattedTitle}
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Typography 
            sx={{ 
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 400, 
              fontSize: 13,
              color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5
            }}
          >
            <Box
              component="span"
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: healthiness >= 90
                  ? reportPalette.health.good
                  : healthiness >= 80
                  ? reportPalette.health.ok
                  : reportPalette.health.bad,
                display: 'inline-block'
              }}
            />
            Healthiness: <strong style={{ fontWeight: 500 }}>{healthiness}%</strong>
          </Typography>
          <Typography 
            sx={{ 
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 400, 
              fontSize: 13,
              color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5
            }}
          >
            <Box
              component="span"
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: reportPalette.vari,
                display: 'inline-block'
              }}
            />
            VARI: <strong style={{ fontWeight: 500 }}>{ndvi}</strong>
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
});

HealthCard.displayName = 'HealthCard';

export default function ChartsCollection({ darkMode = false }) {
  const [images, setImages] = useState([]);
  const [displayedCount, setDisplayedCount] = useState(50); // Initial load: 50 items
  const [isLoading, setIsLoading] = useState(true);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        setIsLoading(true);
        const yymmddPrefix = (dateChange || '').replaceAll('-', '').slice(2, 8); // "2024-06-18" -> "240618"
        const filterAnd = [
          { type: { _nnull: true } },
          { folder: { _eq: 'dda0fedc-5d78-4fa5-a4ff-5885c73bd554' } },
          ...(yymmddPrefix ? [{ title: { _starts_with: yymmddPrefix } }] : []),
        ];

        const response = await api.get('/files', {
          params: {
            limit: 500,
            page: 1,
            sort: ['-uploaded_on'],
            fields: ['id', 'modified_on', 'type', 'title', 'filesize'],
            filter: { _and: filterAnd },
          },
        });

        setImages(response.data?.data || []);
        setDisplayedCount(50);
      } catch (error) {
        console.error("Error fetching images:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchImages();
  }, [dateChange]);

  // Calculate random values once when images are loaded
  const imageData = useMemo(() => {
    return images.map((image) => {
      let formattedDate = "Unknown Date";
      let formattedTitle = image.title;

      const parts = image.title?.split(" ");
      if (parts?.length === 4) {
        const rawDate = parts[0];
        const year = `20${rawDate.slice(0, 2)}`;
        const month = rawDate.slice(2, 4);
        const day = rawDate.slice(4, 6);
        formattedDate = `${year}-${month}-${day}`;
        formattedTitle = `${parts[1]}${parts[2]}-${parts[3]}`;
      }

      // Use consistent dummy data based on image ID
      const healthiness = getHealthHealthiness(image.id);
      const ndvi = getHealthVARI(image.id);

      return {
        ...image,
        formattedDate,
        formattedTitle,
        healthiness,
        ndvi
      };
    });
  }, [images]);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (displayedCount >= images.length || images.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDisplayedCount((prev) => Math.min(prev + 20, images.length));
          }
        });
      },
      { rootMargin: '200px' } // Start loading 200px before visible
    );

    // Use setTimeout to ensure DOM is updated
    const timeoutId = setTimeout(() => {
      const sentinel = document.getElementById('load-more-sentinel');
      if (sentinel) {
        observer.observe(sentinel);
      }
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      const sentinel = document.getElementById('load-more-sentinel');
      if (sentinel) {
        observer.unobserve(sentinel);
      }
    };
  }, [displayedCount, images.length]);

  const displayedImages = useMemo(() => {
    return imageData.slice(0, displayedCount);
  }, [imageData, displayedCount]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Typography sx={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)' }}>
          Loading charts...
        </Typography>
      </Box>
    );
  }

  if (images.length === 0) {
    return (
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <Typography sx={{ fontFamily: 'Manrope, sans-serif', color: darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)' }}>
          No chart data found for the selected date.
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(auto-fill, minmax(180px, 1fr))",
            sm: "repeat(auto-fill, minmax(220px, 1fr))",
            md: "repeat(auto-fill, minmax(240px, 1fr))",
          },
          gap: 2.5,
          padding: 0,
        }}
      >
        {displayedImages.map((imageData) => (
          <HealthCard
            key={imageData.id}
            image={imageData}
            healthiness={imageData.healthiness}
            ndvi={imageData.ndvi}
            formattedDate={imageData.formattedDate}
            formattedTitle={imageData.formattedTitle}
            darkMode={darkMode}
          />
        ))}
      </Box>
      {displayedCount < images.length && (
        <Box
          id="load-more-sentinel"
          sx={{
            height: 20,
            width: '100%',
            mt: 2
          }}
        />
      )}
    </>
  );
}
