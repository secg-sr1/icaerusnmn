import React, { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { getTileUrl } from '../services/tiles';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const MARKERS = [
    { label: '1B',  coords: [1.71231183, 41.288945]  },
    { label: '2C',  coords: [1.7138889,  41.2891667]  },
    { label: '6A',  coords: [1.7119502,  41.2887759]  },
    { label: '9B',  coords: [1.713056,   41.288889]   },
    { label: '10B', coords: [1.7123702,  41.2887116]  },
    { label: '14B', coords: [1.713611,   41.288889]   },
    { label: '18A', coords: [1.7123735,  41.2884745]  },
    { label: '18B', coords: [1.713056,   41.288611]   },
    { label: '18C', coords: [1.7140583,  41.2887763]  },
    { label: '23B', coords: [1.7127051,  41.2884061]  },
    { label: '26B', coords: [1.7137474,  41.2886292]  },
    { label: '30B', coords: [1.7134119,  41.2884559]  },
    { label: '30C', coords: [1.7140275,  41.2885677]  },
    { label: '32B', coords: [1.7129155,  41.2882584]  },
    { label: '39A', coords: [1.7127811,  41.2881237]  },
    { label: '39C', coords: [1.7132614,  41.2881917]  },
    { label: 'IC1', coords: [1.7125145,  41.2886818]  },
    { label: 'IC2', coords: [1.7135633,  41.2886851]  },
    { label: 'IC3', coords: [1.7131824,  41.2883341]  },
];

const SENSOR_LABELS = new Set(['IC1', 'IC2', 'IC3']);

function markerStyle(label, darkMode) {
    const isSensor = SENSOR_LABELS.has(label);
    const leafFill = 'rgba(227, 93, 106, 0.55)';   // muted red
    const sensorFill = 'rgba(74, 144, 226, 0.55)'; // muted blue
    return {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: isSensor ? sensorFill : leafFill,
        color: 'rgba(255,255,255,0.92)',
        padding: '5px 9px',
        borderRadius: 0,
        border: darkMode ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.12)',
        backdropFilter: 'blur(8px)',
        fontSize: '13px',
        fontWeight: 600,
        letterSpacing: '0.4px',
        textShadow: darkMode ? '0 1px 2px rgba(0,0,0,0.35)' : '0 1px 2px rgba(0,0,0,0.18)',
        whiteSpace: 'nowrap',
        boxShadow: darkMode ? '0 6px 18px rgba(0,0,0,0.35)' : '0 6px 18px rgba(0,0,0,0.16)',
        cursor: 'pointer',
        // Important: Mapbox uses CSS `transform` on the marker element for
        // positioning. Never set/override `transform` on the element Mapbox
        // positions; animate an inner element instead.
        transition: 'box-shadow 0.15s ease',
        userSelect: 'none',
    };
}

function applyHoverStyle(badgeEl) {
    // Soft emphasis without neon.
    badgeEl.style.boxShadow = '0 12px 26px rgba(0,0,0,0.22)';
    badgeEl.style.transform = 'scale(1.15)';
    badgeEl.style.zIndex = '10';
}

function removeHoverStyle(badgeEl) {
    // Reset to the baseline shadow from markerStyle()
    badgeEl.style.boxShadow = '';
    badgeEl.style.transform = 'scale(1)';
    badgeEl.style.zIndex = '';
}

function addOrthoLayer(map, tileId) {
    if (map.getSource('orthomosaic')) {
        map.removeLayer('orthomosaic-layer');
        map.removeSource('orthomosaic');
    }
    map.addSource('orthomosaic', {
        type: 'raster',
        tiles: [getTileUrl(tileId)],
        tileSize: 256,
    });
    map.addLayer({
        id: 'orthomosaic-layer',
        type: 'raster',
        source: 'orthomosaic',
        paint: { 'raster-opacity': 0.7 },
    });
}

async function fetchTileMeta(tileId, signal) {
    const tileBaseUrl = import.meta.env.VITE_TILES_URL;
    if (!tileBaseUrl) return null;
    const url = `${tileBaseUrl}/data/${tileId}.json`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    return await res.json();
}

const MapWithTiles = ({ tileId, darkMode, onMarkerClick }) => {
    const mapContainer = useRef(null);
    const mapRef = useRef(null);
    const onMarkerClickRef = useRef(onMarkerClick);
    const darkModeRef = useRef(darkMode);
    const tileIdRef = useRef(tileId);
    const pendingStyleRef = useRef(null);
    // Track what style URL we've last applied to the map, so we can skip only
    // truly redundant updates (and never swallow a user-initiated toggle).
    const lastAppliedStyleUrlRef = useRef(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [tileMeta, setTileMeta] = useState(null);

    // Keep all refs current before effects run
    useEffect(() => { onMarkerClickRef.current = onMarkerClick; });
    useEffect(() => { darkModeRef.current = darkMode; });
    useEffect(() => { tileIdRef.current = tileId; });

    // Load tile metadata (bounds/minzoom/maxzoom) so the map won't request
    // tiles outside the actual orthomosaic coverage.
    useEffect(() => {
        setTileMeta(null);
        if (!tileId) return;

        const controller = new AbortController();
        fetchTileMeta(tileId, controller.signal)
            .then(meta => setTileMeta(meta))
            .catch(() => {
                // Non-fatal: we'll fall back to Mapbox defaults, but the user
                // may see decode warnings if the server returns non-image responses
                // for missing tiles.
                setTileMeta(null);
            });

        return () => controller.abort();
    }, [tileId]);

    // Full init — only when tileId changes. darkMode is read from ref so it's
    // always current without being a dependency (avoids map recreation on toggle).
    useEffect(() => {
        setLoadError(null);
        setLoading(true);

        // Wait until we have a real tileId; otherwise Mapbox will continuously
        // request `/data/null/...` which can prevent the map from ever going idle.
        if (!tileId) {
            return;
        }

        const initialStyleUrl = darkModeRef.current
            ? 'mapbox://styles/mapbox/dark-v11'
            : 'mapbox://styles/mapbox/light-v11';

        lastAppliedStyleUrlRef.current = initialStyleUrl;

        // Mapbox throws synchronously from the constructor (e.g. missing access
        // token, no WebGL). Uncaught, that unmounts the whole React tree and the
        // page goes blank — surface it in the error banner instead.
        if (!mapboxgl.accessToken) {
            console.error('VITE_MAPBOX_TOKEN is not set; the map cannot load.');
            setLoadError('Map unavailable: Mapbox access token is not configured.');
            setLoading(false);
            return;
        }

        let map;
        try {
            map = new mapboxgl.Map({
                container: mapContainer.current,
                style: initialStyleUrl,
                center: [1.7130175, 41.2885476],
                zoom: 17.8,
                bearing: -10,
            });
        } catch (err) {
            console.error('Failed to initialise Mapbox:', err);
            setLoadError(`Map unavailable: ${err?.message || 'failed to initialise.'}`);
            setLoading(false);
            return;
        }
        mapRef.current = map;

        map.on('error', e => {
            // Only surface actionable errors. Raster tiles can legitimately return
            // 204/404 (empty/missing) which triggers "image could not be decoded"
            // warnings in Mapbox/Chromium; those shouldn't show as a UI banner.
            const rawMessage = e?.error?.message ? String(e.error.message) : '';
            const status = e?.error?.status;
            const isDecodeWarning =
                /could not be decoded/i.test(rawMessage) ||
                /image.*decode/i.test(rawMessage) ||
                status === 204 ||
                status === 404;

            if (isDecodeWarning) return;

            const message =
                rawMessage ||
                (typeof status !== 'undefined' ? String(status) : '') ||
                'Map failed to load.';

            setLoadError(message);
            setLoading(false);
        });

        map.on('load', () => {
            const meta = tileMeta;
            addOrthoLayer(map, tileIdRef.current);

            const source = map.getSource('orthomosaic');
            if (source && meta && typeof meta === 'object') {
                // Re-create the source with bounds/minzoom/maxzoom applied (Mapbox
                // doesn't allow updating these fields after creation).
                if (map.getLayer('orthomosaic-layer')) map.removeLayer('orthomosaic-layer');
                if (map.getSource('orthomosaic')) map.removeSource('orthomosaic');
                map.addSource('orthomosaic', {
                    type: 'raster',
                    tiles: [getTileUrl(tileIdRef.current)],
                    tileSize: 256,
                    ...(meta.bounds ? { bounds: meta.bounds } : {}),
                    ...(typeof meta.minzoom === 'number' ? { minzoom: meta.minzoom } : {}),
                    ...(typeof meta.maxzoom === 'number' ? { maxzoom: meta.maxzoom } : {}),
                });
                map.addLayer({
                    id: 'orthomosaic-layer',
                    type: 'raster',
                    source: 'orthomosaic',
                    paint: { 'raster-opacity': 0.7 },
                });
            }

            MARKERS.forEach(point => {
                const wrapper = document.createElement('div');
                // Wrapper is positioned by Mapbox; keep it "clean" (no transforms).
                wrapper.style.pointerEvents = 'auto';

                const badge = document.createElement('div');
                Object.assign(badge.style, markerStyle(point.label, darkModeRef.current));
                badge.style.transform = 'scale(1)'; // safe: this is the inner element
                badge.style.transformOrigin = 'center';
                badge.style.willChange = 'transform, box-shadow';

                const text = document.createElement('span');
                text.innerText = point.label;
                text.style.letterSpacing = '0.2px';
                text.style.lineHeight = '1';

                badge.appendChild(text);

                badge.addEventListener('click', e => {
                    e.stopPropagation();
                    onMarkerClickRef.current?.(point.label, point.coords);
                });
                badge.addEventListener('mouseenter', () => applyHoverStyle(badge));
                badge.addEventListener('mouseleave', () => removeHoverStyle(badge));

                wrapper.appendChild(badge);
                new mapboxgl.Marker(wrapper).setLngLat(point.coords).addTo(map);
            });

            map.on('idle', () => setLoading(false));
        });

        return () => {
            map.remove();
            mapRef.current = null;
            if (lastAppliedStyleUrlRef.current === initialStyleUrl) {
                // Reset only if we are tearing down the map that set it.
                lastAppliedStyleUrlRef.current = null;
            }
        };
    }, [tileId, tileMeta]); // darkMode and onMarkerClick intentionally excluded

    // Style-only update — fires when darkMode changes without recreating the map.
    // Mapbox markers survive setStyle; only sources/layers need to be re-added.
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const nextStyle = darkMode
            ? 'mapbox://styles/mapbox/dark-v11'
            : 'mapbox://styles/mapbox/light-v11';

        if (lastAppliedStyleUrlRef.current === nextStyle) return;

        // If the user toggles before the map fully loads, `isStyleLoaded()` can be
        // false and we would previously bail out, making the toggle feel delayed.
        // Instead, remember the requested style and apply it as soon as possible.
        pendingStyleRef.current = nextStyle;

        const apply = () => {
            if (mapRef.current !== map) return;
            const styleUrl = pendingStyleRef.current;
            if (!styleUrl) return;
            pendingStyleRef.current = null;

            setLoading(true);
            map.setStyle(styleUrl);
            lastAppliedStyleUrlRef.current = styleUrl;
            map.once('style.load', () => {
                if (mapRef.current === map) {
                    addOrthoLayer(map, tileIdRef.current);
                }
            });
            map.once('idle', () => setLoading(false));
        };

        if (!map.isStyleLoaded()) {
            map.once('load', apply);
            return;
        }

        apply();
    }, [darkMode]);

    const spinnerBorder = darkMode
        ? 'rgba(255,255,255,0.1)'
        : 'rgba(0,0,0,0.1)';
    const spinnerTop = darkMode
        ? 'rgba(255,255,255,0.7)'
        : 'rgba(0,0,0,0.6)';

    const legendBg = darkMode ? 'rgba(18,18,18,0.78)' : 'rgba(255,255,255,0.82)';
    const legendBorder = darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.08)';
    const legendText = darkMode ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.65)';
    const legendLeaf = 'rgba(227, 93, 106, 0.85)';
    const legendSensor = 'rgba(74, 144, 226, 0.85)';

    return (
        <div style={{ position: 'relative', height: '100%', width: '100%' }}>
            <div ref={mapContainer} style={{ height: '100%', width: '100%' }} />
            {/* Marker legend */}
            <div style={{
                position: 'absolute',
                bottom: 64,
                left: 12,
                zIndex: 5,
                backgroundColor: legendBg,
                backdropFilter: 'blur(8px)',
                borderRadius: 0,
                padding: '7px 11px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                border: legendBorder,
            }}>
                {[
                    { color: legendLeaf, label: 'Leaf measurement' },
                    { color: legendSensor, label: 'Sensor' },
                ].map(({ color, label }) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 11, height: 11, borderRadius: 0, backgroundColor: color, flexShrink: 0 }} />
                        <span style={{ fontFamily: 'Manrope, sans-serif', fontSize: 11, color: legendText, fontWeight: 300 }}>
                            {label}
                        </span>
                    </div>
                ))}
            </div>
            {loading && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: darkMode ? 'rgba(18,18,18,0.6)' : 'rgba(255,255,255,0.6)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 10,
                    pointerEvents: 'none',
                }}>
                    <div className="icaerus-loading-spinner" style={{
                        width: 32,
                        height: 32,
                        border: `2px solid ${spinnerBorder}`,
                        borderTopColor: spinnerTop,
                        borderRadius: '50%',
                        animation: 'icaerus-spin 0.8s linear infinite',
                    }} />
                </div>
            )}
            {!!loadError && (
                <div style={{
                    position: 'absolute',
                    left: 12,
                    right: 12,
                    top: 12,
                    zIndex: 11,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: darkMode ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)',
                    background: darkMode ? 'rgba(18,18,18,0.78)' : 'rgba(255,255,255,0.85)',
                    color: darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)',
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: 12,
                    fontWeight: 300,
                    backdropFilter: 'blur(8px)',
                }}>
                    {loadError}
                </div>
            )}
            <style>{`@keyframes icaerus-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default MapWithTiles;
