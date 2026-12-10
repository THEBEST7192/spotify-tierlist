import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Header from "../components/Header";
import PlaylistSelector from "../components/PlaylistSelector";
import TierList from "../components/TierList";
import { PLACEHOLDER_COLORS, VINYL_GREEN, DEFAULT_TIERS, DEFAULT_TIER_ORDER, KONAMI_CODE_EVENT, DEBUG_MODE_EVENT, DISCLAIMER_SEEN_KEY, LAST_PLAYLIST_SECTION_KEY, PLAYLIST_SECTION_PATHS, setLastPlaylistSection, tierlistStorageKey, localTierlistStorageKey } from '../constants';
import { getTierlist } from "../utils/backendApi";
import { VinylSvg, stablePlaceholderColor } from '../utils/vinylGenerator';

import "./Home.css";

const getHttpStatus = (error) => error?.response?.status;

const getBackendErrorMessage = (error) => {
  if (!error) return '';
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.error ||
    error.message ||
    ''
  );
};

const describeHttpError = (error) => {
  const status = getHttpStatus(error);
  const backendMessage = getBackendErrorMessage(error);
  if (status && backendMessage) {
    return `${backendMessage} (HTTP ${status})`;
  }
  if (status) {
    return `Unexpected error (HTTP ${status})`;
  }
  return backendMessage || 'Unexpected error';
};

const buildSharedTierlistError = (error) => {
  const status = getHttpStatus(error);
  if (status === 403) {
    return 'Tierlist is private. Please open it while logged into the Spotify account that created it.';
  }
  if (status === 404) {
    return 'Tierlist not found. The link may be invalid or the tierlist was deleted.';
  }
  const detail = describeHttpError(error);
  return `Failed to load tierlist: ${detail}`;
};

const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

const Home = ({ accessToken, setAuthToken, tuneTierUser, setTuneTierUser, serverConfig = {} }) => {
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [playlistTracks, setPlaylistTracks] = useState([]);

  const [disclaimerSeen, setDisclaimerSeen] = useState(
    () => localStorage.getItem(DISCLAIMER_SEEN_KEY) === 'true'
  );
  const [importedPlaylistName, setImportedPlaylistName] = useState('');
  const [importedTierlistData, setImportedTierlistData] = useState(null);
  const [konamiActive, setKonamiActive] = useState(false);
  const [debugModeActive, setDebugModeActive] = useState(false);
  const [showKonamiMessage, setShowKonamiMessage] = useState(false);
  const [showDebugMessage, setShowDebugMessage] = useState(false);
  const [sharedTierlist, setSharedTierlist] = useState(null);
  const [loadingColor, setLoadingColor] = useState(VINYL_GREEN); // Initial color
  const [dotCount, setDotCount] = useState(0); // Initial dot count
  const { shortId, songId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Playlist sections live on their own paths; searchMode derives from the current path
  const searchMode = Object.keys(PLAYLIST_SECTION_PATHS).find(
    (key) => PLAYLIST_SECTION_PATHS[key] === location.pathname
  ) || 'online';

  const handleSearchModeChange = (mode) => {
    const path = PLAYLIST_SECTION_PATHS[mode];
    if (path && path !== location.pathname) {
      navigate(path);
    }
  };

  // Remember the last-used playlist section (setter validates the path)
  useEffect(() => {
    setLastPlaylistSection(location.pathname);
  }, [location.pathname]);

  // The disclaimer shows once on any non-section path (incl. root) until acknowledged
  const isSectionPath = Object.values(PLAYLIST_SECTION_PATHS).includes(location.pathname);
  const showDisclaimer = !disclaimerSeen && !isSectionPath;

  // Once the disclaimer has been seen, root redirects to the last-used section
  useEffect(() => {
    if (location.pathname !== '/' || !disclaimerSeen) return;
    const last = localStorage.getItem(LAST_PLAYLIST_SECTION_KEY);
    if (last) {
      navigate(last, { replace: true });
    }
  }, [location.pathname, disclaimerSeen, navigate]);

  const canUseOnlineTierlists = !!tuneTierUser;

  useEffect(() => {
    // Allow online tierlists to be viewed even without login
  }, [canUseOnlineTierlists, searchMode]);

  const genLocalId = useCallback(() => {
    return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  }, []);



  const konamiIndexRef = useRef(0);

  // Handle logout
  const handleLogout = () => {
    // Clear all cookies
    document.cookie.split(";").forEach(function(c) { 
      document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
    });
    
    // Clear localStorage
    localStorage.clear();
    
    // Clear sessionStorage
    sessionStorage.clear();
    
    // Reset state
    setSelectedPlaylist(null);
    setPlaylistTracks([]);

    // Always clear TuneTier auth state
    setAuthToken(null);
    setTuneTierUser(null);
  };

  // Function to toggle Konami code
  const toggleKonamiCode = useCallback(() => {
    if (!serverConfig.enableKonami) return;
    const newState = !konamiActive;
    setKonamiActive(newState);
    setShowKonamiMessage(true);
    
    // Play different sound based on new state
    const soundFile = newState ? '/assets/sounds/konami.wav' : '/assets/sounds/konami-off.wav';
    const audio = new Audio(soundFile);
    audio.volume = 0.5; // Slightly reduce volume for better UX
    audio.play().catch(e => console.log('Audio play failed:', e));
    
    // Hide message after 5 seconds
    setTimeout(() => setShowKonamiMessage(false), 5000);
  }, [konamiActive, serverConfig.enableKonami]);

  // Konami code detection - arrow keys
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === konamiCode[konamiIndexRef.current]) {
        konamiIndexRef.current++;
        if (konamiIndexRef.current === konamiCode.length) {
          toggleKonamiCode();
          konamiIndexRef.current = 0;
        }
      } else {
        konamiIndexRef.current = 0;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleKonamiCode]);

  // Function to toggle Debug mode
  const toggleDebugMode = useCallback(() => {
    if (!serverConfig.enableDebugMode) return;
    const newState = !debugModeActive;
    setDebugModeActive(newState);
    setShowDebugMessage(true);
    
    // Play sound similar to Konami code
    const soundFile = newState ? '/assets/sounds/konami.wav' : '/assets/sounds/konami-off.wav';
    const audio = new Audio(soundFile);
    audio.volume = 0.5; // Slightly reduce volume for better UX
    audio.play().catch(e => console.log('Audio play failed:', e));
    
    // Hide message after 5 seconds
    setTimeout(() => setShowDebugMessage(false), 5000);
  }, [debugModeActive, serverConfig.enableDebugMode]);

  // Listen for Konami code activation from search bar
  useEffect(() => {
    const handleKonamiActivation = () => {
      toggleKonamiCode();
    };

    const handleDebugModeActivation = () => {
      toggleDebugMode();
    };

    window.addEventListener(KONAMI_CODE_EVENT, handleKonamiActivation);
    window.addEventListener(DEBUG_MODE_EVENT, handleDebugModeActivation);
    
    return () => {
      window.removeEventListener(KONAMI_CODE_EVENT, handleKonamiActivation);
      window.removeEventListener(DEBUG_MODE_EVENT, handleDebugModeActivation);
    };
  }, [toggleKonamiCode, toggleDebugMode]);

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setLoadingColor(PLACEHOLDER_COLORS[i % PLACEHOLDER_COLORS.length]);
      setDotCount(i % 4);
      i = i + 1;
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleLocalTierlistSelect = (localId) => {
    navigate(`/local/${localId}`);
  };

  const handleOnlineTierlistSelect = (shortId) => {
    navigate(`/tierlists/${shortId}`);
  };

  const handleSelectImported = ({ name, description, tracks }) => {
    const localId = genLocalId();
    const tierlistData = {
      tierListName: name,
      description,
      tiers: DEFAULT_TIERS,
      tierOrder: DEFAULT_TIER_ORDER,
      state: {
        tierListName: name,
        description,
        tierOrder: DEFAULT_TIER_ORDER,
        S: [],
        A: [],
        B: [],
        C: [],
        D: [],
        E: [],
        F: [],
        Unranked: tracks.map(track => ({ 
          content: {
            ...track,
            placeholderColor: stablePlaceholderColor(track.id)
          }, 
          id: `track-${track.id}-${Math.random().toString(36).slice(2, 10)}` 
        }))
      },
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    localStorage.setItem(localTierlistStorageKey(localId), JSON.stringify(tierlistData));
    navigate(`/local/${localId}`, {
      state: {
        fromPlaylistSelect: true,
        selectedPlaylist: { id: localId, name: tierlistData.tierListName },
        playlistTracks: tracks
      }
    });
  };

  // Reset playlist selection to return to playlist selector
  const handleBackToPlaylists = () => {
    // console.log('[Home] handleBackToPlaylists', { prevSelectedPlaylistId: selectedPlaylist?.id });
    setSelectedPlaylist(null);
    setPlaylistTracks([]);
    setImportedPlaylistName('');
    setSharedTierlist(null);
    navigate(localStorage.getItem(LAST_PLAYLIST_SECTION_KEY) || '/');
  };

  useEffect(() => {
    if (!shortId) {
      setSharedTierlist(null);
      return;
    }

    let isMounted = true;

    const applyTierlistData = async (data) => {
      setSharedTierlist(data);
      const name = data?.state?.tierListName || data?.tierListName || 'Shared Spotify Tierlist';
      setImportedPlaylistName(name);
      setSelectedPlaylist({
        id: `shared-${shortId}`,
        name,
        owner: data?.username || undefined
      });
      setPlaylistTracks([]);

      // Create local editable copy for online tierlists
      if (shortId && !window.location.pathname.includes('/local/')) {
        try {
          // Extract all songs from the tierlist state
          const tierState = data?.state || {};
          const tierOrder = data?.tierOrder || Object.keys(tierState).filter(key => Array.isArray(tierState[key]));
          const allSongs = [];

          // Collect all songs from all tiers
          tierOrder.forEach(tierName => {
            const tierSongs = tierState[tierName] || [];
            tierSongs.forEach(songEntry => {
              const song = songEntry?.content || songEntry;
              if (song && song.id) {
                allSongs.push({
                  ...song,
                  dragId: `track-${song.id}-${Math.random().toString(36).slice(2, 10)}`,
                  placeholderColor: song.placeholderColor || stablePlaceholderColor(song.id)
                });
              }
            });
          });

          // Store the online tierlist data for editing at /tierlists/ID
          const onlineTierlistData = {
            ...data,
            onlineShortId: shortId,
            onlineUsername: data?.username,
            onlineOwnerUserId: data?.ownerUserId,
            isOnlineTierlist: true,
            isPublic: data?.isPublic
          };
          
          // Save to localStorage using the shortId key
          localStorage.setItem(tierlistStorageKey(shortId), JSON.stringify(onlineTierlistData));

          // Stay at /tierlists/shortId - don't navigate to local copy
          setSharedTierlist(data);
        } catch (err) {
          console.error('Failed to create local copy for online tierlist:', err);
        }
      }
    };

    const loadSharedTierlist = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const data = await getTierlist(shortId);
        if (!isMounted) return;
        applyTierlistData(data);
      } catch (err) {
        if (!isMounted) return;
        setError(buildSharedTierlistError(err));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSharedTierlist();

    return () => {
      isMounted = false;
    };
  }, [shortId]);

  useEffect(() => {
    if (location.pathname === '/') {
      setSharedTierlist(null);
      setSelectedPlaylist(null);
      setPlaylistTracks([]);
      setImportedPlaylistName('');
      setImportedTierlistData(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!songId) {
      return;
    }

    // Handle navigation state from imports
    if (location.state?.fromPlaylistSelect) {
      setSharedTierlist(null); // Clear shared tierlist when importing/selecting a new one
      const isImport = location.state.fromPlaylistSelect && location.state.selectedPlaylist?.name;
      const fallbackName = location.state.selectedPlaylist?.name || 'Local Spotify Tierlist';
      const nameFromState = isImport ? fallbackName : null;
      
      if (nameFromState) {
        setImportedPlaylistName(nameFromState);
        setSelectedPlaylist({ ...location.state.selectedPlaylist, name: nameFromState });
      }
      
      if (Array.isArray(location.state.playlistTracks)) {
        setPlaylistTracks(location.state.playlistTracks);
      }
      
      // Extract initialTierlist from navigation state for JSON imports
      if (location.state?.initialTierlist) {
        setImportedTierlistData(location.state.initialTierlist);
      } else {
        setImportedTierlistData(null); // Clear previous imported data if not present
      }
      
      return;
    }

    // Don't override if we're coming from an import (but we handled it above)
    if (location.state?.fromPlaylistSelect) {
      return;
    }

    // console.log('[Home] songId effect triggered', {
    //   songId,
    //   locationState: location.state
    // });

    setSharedTierlist(null);

    let saved = null;
    let storedName = null;
    try {
      const raw = localStorage.getItem(localTierlistStorageKey(songId));
      saved = raw ? JSON.parse(raw) : null;
      storedName = saved?.tierListName || saved?.state?.tierListName || null;
      // console.log('[Home] hydrated from localStorage', {
      //   songId,
      //   hasSaved: !!saved,
      //   importedPlaylistName: storedName,
      //   savedKeys: saved ? Object.keys(saved) : []
      // });
    } catch (e) {
      console.error('[Home] failed to hydrate from localStorage', e);
    }

    const navState = location.state;
    if (navState?.fromPlaylistSelect) {
      // For imports, prioritize the navigation state name over stored name
      const isImport = navState.fromPlaylistSelect && navState.selectedPlaylist?.name;
      const fallbackName = navState.selectedPlaylist?.name || 'Local Spotify Tierlist';
      const nameFromState = isImport ? fallbackName : (storedName || fallbackName);
      setImportedPlaylistName(nameFromState);
      if (navState.selectedPlaylist) {
        setSelectedPlaylist(prev => prev || { ...navState.selectedPlaylist, name: nameFromState });
      } else {
        setSelectedPlaylist(prev => prev || { id: `local-${songId}`, name: nameFromState });
      }
      if (Array.isArray(navState.playlistTracks)) {
        setPlaylistTracks(navState.playlistTracks);
      }
      // console.log('[Home] hydrated from navigation state', {
      //   songId,
      //   importedPlaylistName: nameFromState,
      //   selectedPlaylistId: navState.selectedPlaylist?.id,
      //   tracksCount: Array.isArray(navState.playlistTracks) ? navState.playlistTracks.length : null
      // });
      return;
    }

    const name = storedName || 'Local Spotify Tierlist';
    setImportedPlaylistName(name);
    setSelectedPlaylist(prev => prev || { id: `local-${songId}`, name });
  }, [songId, location.state]);

  if (isLoading) {
    return (
      <div className="loading-screen">
          <VinylSvg color={loadingColor} width={256} height={256} />
          <p className="loading-text">
            <span>Loading</span>
            <span className="loading-dots">
              <span className={dotCount >= 1 ? 'dot on' : 'dot'}>.</span>
              <span className={dotCount >= 2 ? 'dot on' : 'dot'}>.</span>
              <span className={dotCount >= 3 ? 'dot on' : 'dot'}>.</span>
            </span>
          </p>
        </div>
    );
  }

  if (error) {
    return (
      <div className="home-error-page">
        <div className="error-message home-error-banner">
          Error: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="home-container">

      <Header 
        tuneTierUser={tuneTierUser} 
        onLogout={handleLogout} 
        onBack={() => navigate('/login')} 
      />
      
      {showKonamiMessage && (
        <div className={`konami-message ${konamiActive ? 'active' : 'inactive'}`}>
          Konami code {konamiActive ? 'activated' : 'deactivated'}! Song limits {konamiActive ? 'removed' : 'restored'}.
        </div>
      )}
      {showDebugMessage && (
        <div className={`konami-message ${debugModeActive ? 'active' : 'inactive'}`}>
          Debug mode {debugModeActive ? 'activated' : 'deactivated'}! Camera preview {debugModeActive ? 'enabled' : 'disabled'}.
        </div>
      )}
      {showDisclaimer ? (
        <div className="auth-container">
          <div className="spotify-attribution">
            <img src="/logo.png" alt="Logo" className="app-full-logo" />
            <p>Create a tier list from your favorite Spotify playlists.</p>
            <p>This application uses content from Spotify. By using this app, you agree to Spotify&apos;s terms of service.</p>
            <p>This application is not affiliated with, endorsed by, or in any way officially connected with Spotify AB.</p>
            <p>Start by browsing online tierlists.</p>
            <button
              type="button"
              className="auth-button auth-button-primary"
              onClick={() => {
                localStorage.setItem(DISCLAIMER_SEEN_KEY, 'true');
                setDisclaimerSeen(true);
                if (location.pathname === '/') {
                  const last = localStorage.getItem(LAST_PLAYLIST_SECTION_KEY);
                  navigate(last || PLAYLIST_SECTION_PATHS.online);
                }
              }}
            >
              View playlists
            </button>
            <div className="app-attribution">
              <p>A third party-tool for Spotify</p>
            </div>
          </div>
        </div>
      ) : selectedPlaylist ? (
        <div className="tierlist-container">
          <button onClick={handleBackToPlaylists} className="back-button">
            ← Back to Playlists
          </button>
          <h2>Tierlist for: {importedPlaylistName || selectedPlaylist.name}</h2>
          <TierList 
            songs={playlistTracks} 
            accessToken={accessToken}
            playlistName={importedPlaylistName || selectedPlaylist.name}
            onImport={(name) => setImportedPlaylistName(name)}
            debugMode={debugModeActive}
            initialTierlist={sharedTierlist || importedTierlistData}
            storageKey={shortId || songId || selectedPlaylist?.id || null}
            playlistImages={selectedPlaylist?.images || []}
            tuneTierUser={tuneTierUser}
            serverConfig={serverConfig}
          />

          <div className="app-attribution">
            <p>A third-party tool for Spotify</p>
          </div>
        </div>
      ) : (
        <div className="playlist-selector-container">

          <PlaylistSelector
            searchMode={searchMode}
            setSearchMode={handleSearchModeChange}
            onSelectLocalTierlist={handleLocalTierlistSelect}
            onSelectOnlineTierlist={handleOnlineTierlistSelect}
            onSelectImported={handleSelectImported}
            tuneTierUser={tuneTierUser}
          />
          <div className="app-attribution">
            <p>A third-party tool for Spotify</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
