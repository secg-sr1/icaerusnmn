// src/services/tiles.js

const tileBaseUrl = import.meta.env.VITE_TILES_URL;

export const LAYER_TYPES = ['RGB', 'NDVI', 'NIR'];

export const getTileUrl = (tileId) => {
    return `${tileBaseUrl}/data/${tileId}/{z}/{x}/{y}.png`;
};

// Tileset ID for a flight date ("2024-08-30") and layer type ("RGB" | "NDVI" | "NIR").
export const getTileId = (date, type) => {
    const formattedDate = date.replaceAll('-', '').slice(2);
    return type === 'RGB'
        ? `CROPPED_ORTHOMOSAIC_${formattedDate}`
        : `CROPPED_ORTHOMOSAIC_${formattedDate}_${type}`;
};

let availableTilesetsPromise = null;

// IDs of every tileset the tile server can serve, from TileServer GL's
// /data.json index. Resolves to null when the list can't be loaded, so
// callers can fall back to treating every layer as available.
export const fetchAvailableTilesets = () => {
    if (!availableTilesetsPromise) {
        availableTilesetsPromise = (async () => {
            if (!tileBaseUrl) return null;
            try {
                const res = await fetch(`${tileBaseUrl}/data.json`);
                if (!res.ok) return null;
                const list = await res.json();
                return new Set(list.map((tileset) => tileset.id));
            } catch {
                return null;
            }
        })().then((result) => {
            // Don't cache a failure: let the next caller try again.
            if (result === null) availableTilesetsPromise = null;
            return result;
        });
    }
    return availableTilesetsPromise;
};
