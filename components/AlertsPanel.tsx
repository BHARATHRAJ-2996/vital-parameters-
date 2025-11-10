
import React from 'react';
import dayjs from 'dayjs';
import { useVitalsStore } from '../store/useVitalsStore';
import type { Alert, Severity } from '../types';
import { Card, CardHeader, CardContent, CardTitle } from './ui/Card';
import { cn } from '../utils/cn';

const AlertIcon = ({ severity }: { severity: Severity }) => {
    const colorClasses = {
        critical: 'text-red-500',
        urgent: 'text-orange-500',
        warning: 'text-yellow-500',
        info: 'text-blue-500',
    };
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("w-5 h-5", colorClasses[severity])}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
            <line x1="12" x2="12.01" y1="16" y2="16" />
        </svg>
    );
};

const AlertsPanel: React.FC = () => {
    const alerts = useVitalsStore(state => state.alerts);
    
    const severityBorderColors: Record<Severity, string> = {
        critical: 'border-critical',
        urgent: 'border-urgent',
        warning: 'border-warning',
        info: 'border-info'
    };

    return (
        <Card className="h-full flex flex-col">
            <CardHeader>
                <CardTitle>Recent Alerts</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
                {alerts.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        No alerts
                    </div>
                ) : (
                    <ul className="space-y-3">
                        {alerts.map((alert: Alert) => (
                            <li key={alert.id} className={cn('flex items-start p-3 rounded-md bg-gray-800 border-l-4', severityBorderColors[alert.severity])}>
                                <div className="flex-shrink-0 pt-1">
                                    <AlertIcon severity={alert.severity} />
                                </div>
                                <div className="ml-3">
                                    <p className="text-sm font-medium text-gray-200 capitalize">{alert.severity} - {alert.vital}</p>
                                    <p className="text-sm text-gray-400">{alert.message}</p>
                                    <p className="text-xs text-gray-500 mt-1">{dayjs.unix(alert.timestamp).format('HH:mm:ss DD/MM/YY')}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
};

export default AlertsPanel;
