
import React from 'react';
import { useVitalsStore } from '../store/useVitalsStore';
import { Card, CardHeader, CardContent, CardTitle } from '../components/ui/Card';
import ToggleSwitch from '../components/ui/ToggleSwitch';

const Devices: React.FC = () => {
    const { isDemoMode, startDemoStream, stopDemoStream } = useVitalsStore();

    const handleToggleDemoMode = (checked: boolean) => {
        if (checked) {
            startDemoStream();
        } else {
            stopDemoStream();
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Device Management</h1>

            <Card>
                <CardHeader>
                    <CardTitle>Data Stream Simulation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-gray-400">
                        Use the toggle below to start or stop the mock data stream. When enabled, the dashboard will populate with live, scenario-driven data including programmed events like SpO₂ dips and Pulse surges.
                    </p>
                    <div className="flex items-center justify-between p-4 bg-gray-900 rounded-lg">
                        <span className="font-semibold">Demo Mode</span>
                        <ToggleSwitch
                            checked={isDemoMode}
                            onChange={handleToggleDemoMode}
                        />
                    </div>
                    {isDemoMode && (
                         <div className="text-sm text-green-400 p-3 bg-green-900/50 rounded-md">
                            Mock data stream is currently active.
                         </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Connect a Real Device (MQTT)</CardTitle>
                </CardHeader>
                <CardContent>
                     <p className="text-gray-400 mb-4">
                        This section is a placeholder for connecting to a real-time MQTT feed. The application architecture is ready for a live data source.
                    </p>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-gray-300">MQTT Host</label>
                            <input type="text" placeholder="e.g., mqtt.your-broker.com" className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" disabled />
                        </div>
                         <div>
                            <label className="text-sm font-medium text-gray-300">Topic</label>
                            <input type="text" placeholder="e.g., patient/123/vitals" className="w-full mt-1 p-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" disabled />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default Devices;
