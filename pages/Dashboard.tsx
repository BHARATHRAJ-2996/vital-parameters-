
import React, { useState, useEffect, useRef } from 'react';
import { useVitalsStore } from '../store/useVitalsStore';
import { generateSummary } from '../services/geminiService';
import { DEFAULT_RULES } from '../lib/alertEngine';
import type { Summary } from '../types';

import VitalCard from '../components/VitalCard';
import VitalChart from '../components/VitalChart';
import AlertsPanel from '../components/AlertsPanel';
import { Card, CardHeader, CardContent, CardTitle } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { NavLink } from 'react-router-dom';

// Icons for Vital Cards
const ICONS = {
    Pulse: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
    ),
    SpO2: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M7 12c.5-4.5 4-8 8.5-8.5.5 0 .5.5.5.5v3c0 .5-.5.5-.5.5-3 0-5.5 2.5-5.5 5.5 0 .5-.5.5-.5.5h-3c-.5 0-.5-.5-.5-.5Z" /><path d="M12 21a9 9 0 0 0 9-9" /></svg>
    ),
    Resp: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 12h2l4-8 4 16 4-8h5" /></svg>
    ),
    BP: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>
    ),
    Glucose: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m11.5 2-2 3.9c-1.3 2.5-4.2 3.5-6.5 2.2s-3.5-4.2-2.2-6.5L4.7 2" /><path d="m20 21.5-3.9-2c-2.5-1.3-3.5-4.2-2.2-6.5s4.2-3.5 6.5-2.2L22 14.7" /><path d="M15 3 9 9" /><path d="M17.5 10.5c.3.3.3.8 0 1.1l-6 6c-.3.3-.8.3-1.1 0" /></svg>
    ),
    HRV: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
    ),
    News2: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></svg>
    )
};

const Dashboard: React.FC = () => {
    const vitals = useVitalsStore(state => state.vitals);
    const isDemoMode = useVitalsStore(state => state.isDemoMode);
    const news2Score = useVitalsStore(state => state.news2Score);
    const news2Band = useVitalsStore(state => state.news2Band);

    const [summary, setSummary] = useState<Summary | null>(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    const [summaryError, setSummaryError] = useState<string | null>(null);

    const vitalsRef = useRef(vitals);
    useEffect(() => {
        vitalsRef.current = vitals;
    }, [vitals]);

    useEffect(() => {
        const fetchSummary = async () => {
            if (!isDemoMode || vitalsRef.current.pulse.length < 60) {
                return;
            }
            setIsSummaryLoading(true);
            setSummaryError(null);
            try {
                const result = await generateSummary(vitalsRef.current, DEFAULT_RULES);
                setSummary(result);
            } catch (err) {
                console.error(err);
                setSummaryError("Failed to load AI summary.");
            } finally {
                setIsSummaryLoading(false);
            }
        };

        if (isDemoMode) {
            const interval = setInterval(fetchSummary, 30000); // Fetch every 30 seconds
            fetchSummary(); // Initial fetch

            return () => clearInterval(interval);
        } else {
            setSummary(null); // Clear summary if demo mode is turned off
        }
    }, [isDemoMode]);

    // Prepare data for cards and charts
    const lastPulse = vitals.pulse.slice(-1)[0]?.value ?? '--';
    const lastSpo2 = vitals.spo2.slice(-1)[0]?.value ?? '--';
    const lastResp = vitals.resp.slice(-1)[0]?.value ?? '--';
    const lastBP = vitals.bp.slice(-1)[0];
    const bpValue = lastBP ? `${lastBP.sbp}/${lastBP.dbp}` : '--/--';
    const lastGlucose = vitals.glucose.slice(-1)[0]?.value ?? '--';
    const lastHrv = vitals.hrv.slice(-1)[0]?.value ?? '--';

    const pulseTrend = vitals.pulse.slice(-30).map(p => ({ value: p.value }));
    const spo2Trend = vitals.spo2.slice(-30).map(s => ({ value: s.value }));
    const respTrend = vitals.resp.slice(-30).map(r => ({ value: r.value }));
    const hrvTrend = vitals.hrv.slice(-30).map(h => ({ value: h.value }));
    
    const pulseDataForChart = vitals.pulse.slice(-300);
    const spo2DataForChart = vitals.spo2.slice(-300);
    const spo2Map = new Map(spo2DataForChart.map(item => [item.timestamp, item.value]));
    const pulseSpo2ChartData = pulseDataForChart.map(p => ({
        timestamp: p.timestamp,
        pulse: p.value,
        spo2: spo2Map.get(p.timestamp) ?? null,
    }));

    const news2Color = {
        green: 'text-green-400',
        amber: 'text-yellow-400',
        red: 'text-red-400'
    };

    if (!isDemoMode) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <h1 className="text-2xl font-bold mb-2">Welcome to GuardianVitals</h1>
                <p className="text-gray-400">
                    Please go to the <NavLink to="/devices" className="text-indigo-400 hover:underline">Devices</NavLink> page to start the demo data stream.
                </p>
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            {/* AI Summary Card */}
            <Card>
                <CardHeader>
                    <CardTitle>AI Summary (Last Hour)</CardTitle>
                </CardHeader>
                <CardContent>
                    {isSummaryLoading && !summary && <p className="text-gray-400">Generating summary...</p>}
                    {summaryError && <p className="text-red-500">{summaryError}</p>}
                    {summary && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-2">
                                <h4 className="font-semibold mb-2">Vitals Overview</h4>
                                <ul className="list-disc list-inside space-y-1 text-gray-300">
                                    {summary.lines.map((line, i) => <li key={i}>{line}</li>)}
                                </ul>
                            </div>
                            <div>
                                <h4 className="font-semibold mb-2">Suggestions</h4>
                                <ul className="list-disc list-inside space-y-1 text-gray-300">
                                    {summary.suggestions.map((sug, i) => <li key={i}>{sug}</li>)}
                                </ul>
                            </div>
                        </div>
                    )}
                    {!summary && !isSummaryLoading && !summaryError && (
                        <p className="text-gray-500">Not enough data to generate a summary. Please wait.</p>
                    )}
                </CardContent>
            </Card>

            {/* Vital Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <VitalCard title="Pulse" value={lastPulse} unit="bpm" trendData={pulseTrend} color="#a78bfa" icon={<ICONS.Pulse />} />
                <VitalCard title="SpO₂" value={lastSpo2} unit="%" trendData={spo2Trend} color="#f87171" icon={<ICONS.SpO2 />} />
                <VitalCard title="Respiration" value={lastResp} unit="rpm" trendData={respTrend} color="#60a5fa" icon={<ICONS.Resp />} />
                <VitalCard title="Blood Pressure" value={bpValue} unit="mmHg" trendData={[]} color="#34d399" icon={<ICONS.BP />} />
                <VitalCard title="Glucose" value={lastGlucose} unit="mg/dL" trendData={[]} color="#facc15" icon={<ICONS.Glucose />} />
                <VitalCard title="HRV" value={lastHrv} unit="ms" trendData={hrvTrend} color="#9333ea" icon={<ICONS.HRV />} />
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-400">NEWS2 Score</CardTitle>
                        <ICONS.News2 className={cn(news2Color[news2Band])} />
                    </CardHeader>
                    <CardContent>
                        <div className={cn("text-2xl font-bold", news2Color[news2Band])}>{news2Score >= 0 ? news2Score : 'N/A'}</div>
                        <p className={cn("text-xs uppercase font-semibold", news2Color[news2Band])}>{news2Band}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Charts and Alerts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 h-96">
                    <VitalChart 
                        title="Pulse & SpO₂ (Last 5 Mins)" 
                        data={pulseSpo2ChartData} 
                        lines={[
                            { dataKey: 'pulse', stroke: '#a78bfa', name: 'Pulse (bpm)' },
                            { dataKey: 'spo2', stroke: '#f87171', name: 'SpO₂ (%)' }
                        ]}
                        yAxisDomain={[40, 140]}
                    />
                </div>
                <div className="lg:col-span-4 h-96">
                    <AlertsPanel />
                </div>
                <div className="lg:col-span-8 h-96">
                    <VitalChart 
                        title="Blood Pressure (Last 5 Mins)" 
                        data={vitals.bp.slice(-300)} 
                        lines={[
                            { dataKey: 'sbp', stroke: '#34d399', name: 'Systolic (mmHg)' },
                            { dataKey: 'dbp', stroke: '#60a5fa', name: 'Diastolic (mmHg)' }
                        ]}
                        yAxisDomain={[60, 180]}
                    />
                </div>
                <div className="lg:col-span-4 h-96">
                    <VitalChart 
                        title="Glucose (Last 5 Mins)" 
                        data={vitals.glucose.slice(-300)} 
                        lines={[
                            { dataKey: 'value', stroke: '#facc15', name: 'Glucose (mg/dL)' }
                        ]}
                        yAxisDomain={[50, 250]}
                    />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
