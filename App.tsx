import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Devices from './pages/Devices';
import Reports from './pages/Reports';
import Chat from './pages/Chat';

const App: React.FC = () => {
    return (
        <HashRouter>
            <div className="flex h-screen bg-gray-900 text-gray-200">
                <Sidebar />
                <main className="flex-1 overflow-y-auto p-4 md:p-8">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/devices" element={<Devices />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/chat" element={<Chat />} />
                        <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                </main>
            </div>
        </HashRouter>
    );
};

export default App;