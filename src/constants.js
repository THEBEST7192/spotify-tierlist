// Colors for placeholders in recommendations generator and loading screen  
export const PLACEHOLDER_COLORS = [
  '#1DB954', '#FF6347', '#FFD700', '#6A5ACD', '#00CED1', 
  '#FF69B4', '#FF4500', '#ADFF2F', '#8A2BE2', '#00FFFF'
];

// Vinyl green: default vinyl/placeholder color
export const VINYL_GREEN = '#1DB954';

// Default tiers and their order
export const DEFAULT_TIERS = {
  S: { color: "#FF7F7F", label: "S" },
  A: { color: "#FFBF7F", label: "A" },
  B: { color: "#FFFF7F", label: "B" },
  C: { color: "#7FFF7F", label: "C" },
  D: { color: "#7FBFFF", label: "D" },
  E: { color: "#BF7FFF", label: "E" },
  F: { color: "#FF7FBF", label: "F" },
  Unranked: { color: "#E0E0E0", label: "Unranked" }
};

export const DEFAULT_TIER_ORDER = ["S", "A", "B", "C", "D", "E", "F", "Unranked"];

// localStorage keys
export const PLAYER_SIZE_KEY = 'spotifyPlayerIsExpanded';
export const PLAYER_AUTO_CLOSE_KEY = 'spotifyPlayerAutoCloseOnEnd';
export const OWNER_FILTER_STORAGE_KEY = 'playlistSelector.onlineOwnerFilter';
export const ONLINE_SORT_STORAGE_KEY = 'playlistSelector.onlineSortOption';
export const LOCAL_SORT_STORAGE_KEY = 'playlistSelector.localSortOption';
export const LOCAL_STORAGE_CACHE_KEY = 'spotify_track_id_cache';
export const AUTH_TOKEN_STORAGE_KEY = 'auth_token';
export const PENDING_TIERLIST_DELETION_KEY = 'pendingTierlistDeletion';
export const DISCLAIMER_SEEN_KEY = 'disclaimerSeen';
export const LAST_PLAYLIST_SECTION_KEY = 'lastPlaylistSection';

// Playlist section paths; only these may be stored as the last-used section
export const PLAYLIST_SECTION_PATHS = { online: '/online', local: '/local', import: '/import' };

export const setLastPlaylistSection = (path) => {
  if (Object.values(PLAYLIST_SECTION_PATHS).includes(path)) {
    localStorage.setItem(LAST_PLAYLIST_SECTION_KEY, path);
  }
};
export const SPOTIFY_ACCESS_TOKEN_KEY = 'access_token';
export const SPOTIFY_REFRESH_TOKEN_KEY = 'refresh_token';
export const SPOTIFY_EXPIRES_AT_KEY = 'expires_at';

// Tierlist localStorage key builders
export const TIERLIST_KEY_PREFIX = 'tierlist:';
export const LOCAL_TIERLIST_KEY_PREFIX = 'tierlist:local:';
export const tierlistStorageKey = (id) => `${TIERLIST_KEY_PREFIX}${id}`;
export const localTierlistStorageKey = (id) => `${LOCAL_TIERLIST_KEY_PREFIX}${id}`;

// Custom DOM event names
export const KONAMI_CODE_EVENT = 'konamiCodeActivated';
export const DEBUG_MODE_EVENT = 'debugModeActivated';
export const TIERLIST_DELETED_EVENT = 'tierlistDeleted';
export const MOVE_SONG_TO_TIER_EVENT = 'moveSongToTier';
export const SPOTIFY_PLAYER_REQUEST_PLAY_EVENT = 'spotifyPlayerRequestPlay';
