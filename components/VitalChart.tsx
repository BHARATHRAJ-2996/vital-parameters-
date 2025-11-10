
import React from 'react';
import dayjs from 'dayjs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardContent, CardTitle } from './ui/Card';

interface VitalChartProps {
    title: string;
    data: any[];
    lines: { dataKey: string; stroke: string; name: string }[];
    yAxisDomain?: [number, number];
}

const VitalChart: React.FC<VitalChartProps> = ({ title, data, lines, yAxisDomain }) => {
    return (
        <Card className="h-full flex flex-col">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                            dataKey="timestamp"
                            tickFormatter={(unixTime) => dayjs.unix(unixTime).format('HH:mm')}
                            stroke="#9ca3af"
                            fontSize={12}
                        />
                        <YAxis stroke="#9ca3af" fontSize={12} domain={yAxisDomain} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #4b5563' }}
                            labelStyle={{ color: '#f9fafb' }}
                            formatter={(value: number, name: string) => [`${value.toFixed(2)}`, name]}
                            labelFormatter={(label: number) => dayjs.unix(label).format('YYYY-MM-DD HH:mm:ss')}
                        />
                        <Legend wrapperStyle={{fontSize: "12px"}}/>
                        {lines.map(line => (
                            <Line
                                key={line.dataKey}
                                type="monotone"
                                dataKey={line.dataKey}
                                stroke={line.stroke}
                                name={line.name}
                                dot={false}
                                strokeWidth={2}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
};

export default VitalChart;