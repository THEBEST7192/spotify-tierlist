import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { getStoredAuthToken, setStoredAuthToken, getMe, getServerConfig } from './utils/backendApi';
import Home from './pages/Home';
import Login from './pages/Login';
import './App.css';

function App() {
  const accessToken = null;
  const [authToken, setAuthToken] = useState(() => getStoredAuthToken());
  const [tuneTierUser, setTuneTierUser] = useState(null);
  const [serverConfig, setServerConfig] = useState({});

  useEffect(() => {
    getServerConfig().then(setServerConfig);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadMe = async () => {
      if (!authToken) {
        if (!cancelled) setTuneTierUser(null);
        return;
      }
      try {
        setStoredAuthToken(authToken);
        const data = await getMe();
        if (!cancelled) setTuneTierUser(data?.user || null);
      } catch {
        setStoredAuthToken(null);
        if (!cancelled) {
          setAuthToken(null);
          setTuneTierUser(null);
        }
      }
    };
    loadMe();
    return () => { cancelled = true; };
  }, [authToken]);

  // Handle user updates from UserSettings
  useEffect(() => {
    window.onUserUpdate = (updatedUser) => {
      setTuneTierUser(updatedUser);
    };
    
    return () => {
      window.onUserUpdate = null;
    };
  }, []);

  const homeElement = (
    <div className="App">
      <Home
        accessToken={accessToken}
        authToken={authToken}
        setAuthToken={setAuthToken}
        tuneTierUser={tuneTierUser}
        setTuneTierUser={setTuneTierUser}
        serverConfig={serverConfig}
      />
    </div>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={homeElement} />
        <Route path="/online" element={homeElement} />
        <Route path="/local" element={homeElement} />
        <Route path="/import" element={homeElement} />
        <Route
          path="/login"
          element={(
            <div className="App">
              <Login
                accessToken={accessToken}
                authToken={authToken}
                setAuthToken={setAuthToken}
                tuneTierUser={tuneTierUser}
                setTuneTierUser={setTuneTierUser}
              />
            </div>
          )}
        />
        <Route path="/local/:songId" element={homeElement} />
        <Route path="/tierlists/:shortId" element={homeElement} />
        <Route path="*" element={homeElement} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
