
import { z } from 'zod';

// --- VITAL DATA STRUCTURES ---

export type VitalStatus = {
    artifact: boolean;
    contact?: boolean; // Used primarily for motion/wearable
};

export interface Vital<T extends number | string> {
    timestamp: number; // Unix timestamp (seconds)
    value: T;
    status?: VitalStatus;
}

export interface BPVital {
    timestamp: number;
    sbp: number;
    dbp: number;
    status?: VitalStatus;
}

export type ECGPoint = Vital<number>;
export type GlucosePoint = Vital<number>;
export type MotionPoint = Vital<number> & { status: { contact: boolean } };

export interface VitalsState {
    pulse: Vital<number>[];
    resp: Vital<number>[];
    spo2: Vital<number>[];
    bp: BPVital[];
    glucose: GlucosePoint[];
    ecg: ECGPoint[];
    motion: MotionPoint[];
    temp: Vital<number>[];
    hrv: Vital<number>[];
}

export type VitalType = keyof VitalsState;

// --- ALERT STRUCTURES ---

export type Severity = 'info' | 'warning' | 'urgent' | 'critical';

export interface AlertRule {
    vital: 'pulse' | 'resp' | 'spo2' | 'sbp' | 'dbp' | 'glucose';
    cond: '>' | '<' | '>=' | '<=' | '==';
    value: number;
    duration_s: number;
    severity: Severity;
    confirm?: 'two_readings_5min'; // Used for BP
}

export interface Alert {
    id: string;
    vital: string;
    severity: Severity;
    message: string;
    timestamp: number;
    isTrend: boolean;
    triggeredBy: 'StaticRule' | 'TrendDetector';
    isActive?: boolean;
}

// --- AI SCHEMA STRUCTURES (Zod) ---

// Zod schema for the AI-generated dashboard summary
export const SummarySchema = z.object({
    lines: z.array(z.string().min(1).max(100)).max(4).describe("A 4-line, concise summary of today's vitals, trends, and alerts. Use non-diagnostic, friendly language."),
    suggestions: z.array(z.string().min(1).max(50)).max(3).describe("2-3 actionable, non-medical suggestions for the user (e.g., 'Check device battery', 'Review sleep log')."),
    news2Band: z.enum(['green', 'amber', 'red']).describe("The calculated NEWS2 band for the last hour of data.")
}).describe("A concise summary and guidance object for the user dashboard.");

export type Summary = z.infer<typeof SummarySchema>;

// Zod schema for the full doctor's report
export const ReportSchema = z.object({
    title: z.string().default("Weekly Vitals Summary Report"),
    summaryText: z.string().min(20).max(500).describe("A formal, non-diagnostic clinical summary of the past 7 days, highlighting key trends, min/max values, and confirmed critical events. Suitable for a physician."),
    metrics: z.array(z.object({
        vital: z.string(),
        unit: z.string(),
        average: z.number().describe("7-day average"),
        min: z.number().describe("7-day minimum"),
        max: z.number().describe("7-day maximum"),
        alerts: z.number().describe("Total critical alerts in the period.")
    })),
    eventLog: z.array(z.object({
        time: z.string().describe("ISO formatted timestamp or HH:mm date"),
        type: z.enum(['Pulse Surge', 'SpO2 Dip', 'Hypoglycemia', 'Motion Artifact', 'Trend Warning', 'Other']),
        details: z.string().max(150).describe("Brief explanation of the event.")
    })).describe("A chronologically ordered log of significant events and alerts."),
}).describe("A structured, data-driven report designed for clinical review.");

export type Report = z.infer<typeof ReportSchema>;