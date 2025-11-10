import React from 'react';
import type { Report, VitalsState } from '../types';
import dayjs from 'dayjs';
import VitalChart from '../components/VitalChart';

interface ReportPDFProps {
    report: Report;
    vitals: VitalsState;
}

const ReportPDF: React.FC<ReportPDFProps> = ({ report, vitals }) => {
    const pulseSpo2Data = (() => {
        const spo2Map = new Map(vitals.spo2.map(item => [item.timestamp, item.value]));
        return vitals.pulse.map(p => ({
            timestamp: p.timestamp,
            value: p.value,
            spo2: spo2Map.get(p.timestamp) || null,
        }));
    })();

    return (
        <div className="p-8 bg-gray-900 text-gray-200 font-sans">
            <header className="flex justify-between items-center border-b-2 border-indigo-500 pb-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">{report.title}</h1>
                    <p className="text-gray-400">Generated on: {dayjs().format('MMMM D, YYYY')}</p>
                </div>
                <div className="text-indigo-400">
                     <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /><path d="M3.22 12H9.5l.7-1.44.7 1.44H15" /></svg>
                </div>
            </header>

            <section className="mb-8">
                <h2 className="text-xl font-semibold text-indigo-400 mb-2">Clinical Summary</h2>
                <p className="text-sm text-gray-300 leading-relaxed">{report.summaryText}</p>
            </section>

            <section className="mb-8">
                <h2 className="text-xl font-semibold text-indigo-400 mb-4">Key Metrics (7-Day)</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {report.metrics.map(metric => (
                        <div key={metric.vital} className="p-4 bg-gray-800 rounded-lg">
                            <h3 className="font-bold text-white capitalize">{metric.vital}</h3>
                            <p className="text-xs text-gray-400">{metric.unit}</p>
                            <div className="mt-2 text-sm space-y-1">
                                <p><strong>Avg:</strong> {metric.average.toFixed(1)}</p>
                                <p><strong>Min:</strong> {metric.min}</p>
                                <p><strong>Max:</strong> {metric.max}</p>
                                <p className="text-red-400"><strong>Alerts:</strong> {metric.alerts}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="mb-8 h-[300px]">
                 <h2 className="text-xl font-semibold text-indigo-400 mb-4">Pulse & SpO₂ Trend</h2>
                <VitalChart title="" data={pulseSpo2Data} lines={[ { dataKey: 'value', stroke: '#a78bfa', name: 'Pulse' }, { dataKey: 'spo2', stroke: '#f87171', name: 'SpO2' } ]} yAxisDomain={[40, 140]} />
            </section>
            
            <section className="mb-8 h-[300px]">
                 <h2 className="text-xl font-semibold text-indigo-400 mb-4">Blood Pressure Trend</h2>
                <VitalChart title="" data={vitals.bp} lines={[ { dataKey: 'sbp', stroke: '#34d399', name: 'Systolic' }, { dataKey: 'dbp', stroke: '#60a5fa', name: 'Diastolic' } ]} yAxisDomain={[60, 180]} />
            </section>

            <section>
                <h2 className="text-xl font-semibold text-indigo-400 mb-4">Significant Event Log</h2>
                <div className="border border-gray-700 rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left text-gray-400">
                        <thead className="text-xs text-gray-300 uppercase bg-gray-800">
                            <tr>
                                <th scope="col" className="px-6 py-3">Time</th>
                                <th scope="col" className="px-6 py-3">Event Type</th>
                                <th scope="col" className="px-6 py-3">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.eventLog.map((event, index) => (
                                <tr key={index} className="bg-gray-800/50 border-b border-gray-700 last:border-b-0">
                                    <td className="px-6 py-4 font-mono">{event.time}</td>
                                    <td className="px-6 py-4">{event.type}</td>
                                    <td className="px-6 py-4">{event.details}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
            
            <footer className="mt-8 pt-4 border-t-2 border-gray-700 text-center text-xs text-gray-500">
                <p>GuardianVitals - Confidential Patient Report</p>
                <p>This report is auto-generated and is not a substitute for professional medical advice, diagnosis, or treatment.</p>
            </footer>
        </div>
    );
};

export default ReportPDF;
