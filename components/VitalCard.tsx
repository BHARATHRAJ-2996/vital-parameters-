import React from 'react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardContent, CardTitle } from './ui/Card';

interface VitalCardProps {
    title: string;
    value: string | number;
    unit: string;
    trendData: { value: number }[];
    color: string;
    icon: React.ReactNode;
}

const VitalCard: React.FC<VitalCardProps> = ({ title, value, unit, trendData, color, icon }) => {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-400">{title}</CardTitle>
                <div style={{ color: color }}>{icon}</div>
            </CardHeader>
            <CardContent>
                <div className="flex items-baseline justify-between">
                    <div>
                        <div className="text-2xl font-bold">{value}</div>
                        <p className="text-xs text-gray-500">{unit}</p>
                    </div>
                    <div className="w-24 h-10">
                        {trendData.length > 1 && (
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trendData}>
                                    <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default VitalCard;