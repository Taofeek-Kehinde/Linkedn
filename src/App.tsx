import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { QRScanner } from './components/QRScanner';
import { SelfiePage } from './components/SelfiePage';
import { LocationSelector } from './components/LocationSelector';
import { ShowInterface } from './components/ShowInterface';
import { EndShow } from './components/EndShow';
import { AdminPanel } from './components/Admin';
import { ChatPage } from './components/ChatPage';

function App() {
  return (
    <AppProvider>
      <Router>
        <Routes>
          <Route path="/" element={<QRScanner />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/selfie" element={<SelfiePage />} />
          <Route path="/location" element={<LocationSelector />} />
          <Route path="/show" element={<ShowInterface />} />
          <Route path="/ended" element={<EndShow />} />
          <Route path="*" element={<Navigate to="/" />} />
          <Route path="/chat" element={<ChatPage />} />
        </Routes>
      </Router>
    </AppProvider>
  );
}

export default App;