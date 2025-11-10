
import type { VitalsState, AlertRule, Alert, VitalType } from '../types';
import dayjs from 'dayjs';

export const DEFAULT_RULES: AlertRule[] = [
    { vital: "pulse", cond: ">", value: 120, duration_s: 180, severity: "urgent" },
    { vital: "pulse", cond: "<", value: 45, duration_s: 120, severity: "urgent" },
    { vital: "resp", cond: ">", value: 30, duration_s: 120, severity: "urgent" },
    { vital: "resp", cond: "<", value: 8, duration_s: 120, severity: "urgent" },
    { vital: "spo2", cond: "<", value: 90, duration_s: 30, severity: "critical" },
    { vital: "sbp", cond: ">=", value: 160, duration_s: 300, confirm: "two_readings_5min", severity: "urgent" },
    { vital: "dbp", cond: ">=", value: 100, duration_s: 300, confirm: "two_readings_5min", severity: "urgent" },
    { vital: "glucose", cond: "<", value: 70, duration_s: 0, severity: "critical" },
    { vital: "glucose", cond: ">", value: 250, duration_s: 900, severity: "warning" }
];

const ARTIFACT_CLEAN_TIME_S = 10;
let cleanTimeCounter = ARTIFACT_CLEAN_TIME_S; // Start clean

/**
 * ARTIFACT GUARD: Checks for motion/contact loss and manages the clean time counter.
 * @returns true if an artifact is currently present.
 */
function checkArtifactStatus(vitals: VitalsState): boolean {
    const lastMotion = vitals.motion.slice(-1)[0];
    const isCurrentArtifact = lastMotion && (lastMotion.value > 0.6 || lastMotion.status.contact === false);

    if (isCurrentArtifact) {
        cleanTimeCounter = 0; // Reset counter on artifact
    } else if (cleanTimeCounter < ARTIFACT_CLEAN_TIME_S) {
        cleanTimeCounter++;
    }

    return isCurrentArtifact;
}

/**
 * Static Rule Checker (Instantaneous, Duration, and Confirmation)
 */
function checkStaticRules(vitals: VitalsState, activeAlerts: Alert[], now: number): Alert[] {
    const newAlerts: Alert[] = [];

    for (const rule of DEFAULT_RULES) {
        // Fix: Use an if/else block to correctly handle different vital types and allow TypeScript to narrow types properly.
        const key = rule.vital;
        let dataSet;
        if (key === 'sbp' || key === 'dbp') {
            dataSet = vitals.bp;
        } else {
            dataSet = vitals[key];
        }

        if (!dataSet || dataSet.length === 0) continue;

        const durationSeconds = rule.duration_s;
        const relevantData = dataSet.filter(v => v.timestamp >= now - durationSeconds);
        const alertIdBase = `rule-${rule.vital}-${rule.cond}-${rule.value}`;

        let meetsRule = false;

        const checkPoint = (v: any) => {
            const value = v.value !== undefined ? v.value : (rule.vital === 'sbp' ? v.sbp : v.dbp);
            switch (rule.cond) {
                case '>': return value > rule.value;
                case '<': return value < rule.value;
                case '>=': return value >= rule.value;
                case '<=': return value <= rule.value;
                default: return false;
            }
        };

        if (rule.confirm === "two_readings_5min") {
            const confirmedReadings = relevantData.filter(checkPoint);
            meetsRule = confirmedReadings.length >= 2;
        } else if (durationSeconds > 0) {
            meetsRule = relevantData.length >= durationSeconds && relevantData.every(checkPoint);
        } else {
            const lastPoint = dataSet.slice(-1)[0];
            meetsRule = lastPoint ? checkPoint(lastPoint) : false;
        }

        if (meetsRule && !activeAlerts.some(a => a.id.startsWith(alertIdBase) && a.isActive)) {
            newAlerts.push({
                id: `${alertIdBase}-${now}`,
                vital: rule.vital,
                severity: rule.severity,
                message: `${rule.vital.toUpperCase()} sustained ${rule.cond}${rule.value}${durationSeconds > 0 ? ` for ${durationSeconds}s` : ''}.`,
                timestamp: now,
                isTrend: false,
                triggeredBy: 'StaticRule',
                isActive: true
            });
        }
    }
    return newAlerts;
}

/**
 * Trend Detector: Checks for rapid rate of change.
 */
function checkTrendRules(vitals: VitalsState, now: number): Alert | null {
    // Pulse rise >30 bpm in 2 min (120 samples)
    const pulseWindow = vitals.pulse.filter(v => v.timestamp >= now - 120);
    if (pulseWindow.length >= 120) {
        const startValue = pulseWindow[0].value;
        const endValue = pulseWindow.slice(-1)[0].value;
        if (endValue - startValue > 30) {
            return { id: `trend-pulse-rise-${now}`, vital: 'pulse', severity: 'warning', message: `Pulse rate rose by ${endValue - startValue} bpm in 2 minutes.`, timestamp: now, isTrend: true, triggeredBy: 'TrendDetector', isActive: true };
        }
    }

    // SpO₂ drop >4% in 1 min (60 samples)
    const spo2Window = vitals.spo2.filter(v => v.timestamp >= now - 60);
    if (spo2Window.length >= 60) {
        const startValue = spo2Window[0].value;
        const endValue = spo2Window.slice(-1)[0].value;
        if (startValue - endValue > 4) {
             return { id: `trend-spo2-drop-${now}`, vital: 'spo2', severity: 'urgent', message: `SpO₂ dropped by ${startValue - endValue}% in 1 minute.`, timestamp: now, isTrend: true, triggeredBy: 'TrendDetector', isActive: true };
        }
    }

    // Glucose slope >3 mg/dL/min for 10 min (600 samples)
    const glucoseWindow = vitals.glucose.filter(v => v.timestamp >= now - 600);
    if (glucoseWindow.length >= 600) {
        const startValue = glucoseWindow[0].value;
        const endValue = glucoseWindow.slice(-1)[0].value;
        const changeRate = (endValue - startValue) / 10; // Change per minute over 10 mins
        if (changeRate > 3) {
            return { id: `trend-glucose-rise-${now}`, vital: 'glucose', severity: 'info', message: `Glucose rising rapidly at >3mg/dL/min.`, timestamp: now, isTrend: true, triggeredBy: 'TrendDetector', isActive: true };
        }
    }

    return null;
}

/**
 * MASTER ALERT ENGINE
 */
export function checkVitalsAndTrends(vitals: VitalsState, activeAlerts: Alert[]): Alert[] {
    const newAlerts: Alert[] = [];
    const NOW = dayjs().unix();

    const isArtifacting = checkArtifactStatus(vitals);

    if (isArtifacting || cleanTimeCounter < ARTIFACT_CLEAN_TIME_S) {
        return [];
    }

    newAlerts.push(...checkStaticRules(vitals, activeAlerts, NOW));

    const trendAlert = checkTrendRules(vitals, NOW);
    if (trendAlert) {
        if (!activeAlerts.some(a => a.isTrend && a.vital === trendAlert.vital && a.isActive)) {
            newAlerts.push(trendAlert);
        }
    }

    return newAlerts;
}