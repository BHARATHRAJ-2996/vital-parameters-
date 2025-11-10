
import dayjs from 'dayjs';
import type { VitalsState, ECGPoint, MotionPoint } from '../types';

/**
 * MOCK VITAL GENERATOR (1Hz / ECG 250Hz)
 * Generates realistic vital signals with programmed events.
 */

// --- Configuration for Scenario Events ---
// Event times are relative to the simulation start time (current time minus 24 hours)
const EVENT_TIMES = {
    SPO2_DIP: 7200, // 2 hours in: deep dip to 80-85% for ~45s
    PULSE_SURGE: 14400, // 4 hours in: surge to 30-40bpm (bradycardia) for ~2 min
    GLUCOSE_V_VALLEY: 36000, // 10 hours in: V-shaped glucose drop
    ARTIFACT_SPIKE: 43200 // 12 hours in: motion/contact loss artifact
};

let simStartTime = dayjs().subtract(1, 'day').startOf('minute').unix();

const noise = (amplitude: number) => (Math.random() - 0.5) * amplitude;
const smoothStep = (t: number, start: number, end: number) => {
    if (t < start) return 0;
    if (t > end) return 1;
    const x = (t - start) / (end - start);
    return x * x * (3 - 2 * x);
};

let ecgCounter = 0;
let lastSBP = 120;
let lastDBP = 80;

export const generateNextVitals = (seedState: VitalsState): VitalsState => {
    const NOW = dayjs().unix(); // Use real time for stream
    const t = NOW - simStartTime; // Time elapsed since start of 24h simulation

    // --- BASELINES ---
    let pulse = 75 + noise(2);
    let resp = 16 + noise(1);
    let spo2 = 98 + noise(0.5);
    let sbp = lastSBP;
    let dbp = lastDBP;
    let glucose = 110 + noise(3);
    let motion = 0.05 + noise(0.01);
    let contact = true;

    // --- EVENT INJECTIONS ---

    // 1. SpO₂ Dip (Deep to 80-85%)
    if (t >= EVENT_TIMES.SPO2_DIP && t < EVENT_TIMES.SPO2_DIP + 45) {
        const progress = smoothStep(t, EVENT_TIMES.SPO2_DIP, EVENT_TIMES.SPO2_DIP + 30);
        spo2 = 98 - (15 * progress) + noise(0.5);
        spo2 = Math.max(80, spo2);
    }

    // 2. Pulse Surge (Bradycardia 30-40 bpm)
    if (t >= EVENT_TIMES.PULSE_SURGE && t < EVENT_TIMES.PULSE_SURGE + 120) {
        const progress = smoothStep(t, EVENT_TIMES.PULSE_SURGE, EVENT_TIMES.PULSE_SURGE + 60);
        pulse = 75 - (45 * progress) + noise(1);
        pulse = Math.max(35, pulse);
    }

    // 3. Glucose V-Shape Valley
    if (t >= EVENT_TIMES.GLUCOSE_V_VALLEY && t < EVENT_TIMES.GLUCOSE_V_VALLEY + 1800) {
        const p = (t - EVENT_TIMES.GLUCOSE_V_VALLEY) / 1800;
        if (p < 0.5) { // Downslope (Hypoglycemia)
            glucose = 110 - (40 * p * 2) + noise(1);
            glucose = Math.max(65, glucose);
        } else { // Recovery (Post-meal rise)
            glucose = 70 + (110 * (p - 0.5) * 2) + noise(2);
            glucose = Math.min(200, glucose);
        }
    }

    // 4. Artifact / Motion Spike
    if (t >= EVENT_TIMES.ARTIFACT_SPIKE && t < EVENT_TIMES.ARTIFACT_SPIKE + 60) {
        motion = 0.9 + noise(0.1); // High motion
        contact = false; // Loss of contact
        pulse += noise(15); // Corrupt data
        spo2 = 90 + noise(5);
    }

    // 5. BP Drift (1Hz drift)
    if (Math.random() < 0.1) {
        sbp += noise(2);
        dbp += noise(1);
    }
    sbp = Math.min(160, Math.max(110, sbp));
    dbp = Math.min(100, Math.max(70, dbp));
    lastSBP = sbp;
    lastDBP = dbp;


    // 6. ECG (250 Hz)
    const ecgBuffer: ECGPoint[] = [];
    const R_PEAK_INTERVAL = Math.round(250 / (pulse / 60));
    for (let i = 0; i < 250; i++) {
        ecgCounter++;
        let sample = Math.sin(ecgCounter * 0.1) * 0.5 + noise(0.01);

        // Simple R-peak generation
        if (ecgCounter % R_PEAK_INTERVAL === 0) {
            sample = 1.5 + noise(0.1); // R-peak spike
        }

        // Occasional PVC (Irregular beat)
        if (Math.random() < 0.001) {
            ecgCounter -= 50; // Shorten interval for a skipped beat effect
        }

        ecgBuffer.push({ timestamp: NOW + i / 250, value: sample });
    }
    ecgCounter = ecgCounter % (250 * 60 * 5); // Keep counter manageable

    // --- Create New State ---
    const RING_BUFFER_MAX = 14400; // 4 hours of 1Hz data

    const newVitals: VitalsState = {
        pulse: [...seedState.pulse, { timestamp: NOW, value: Math.round(pulse), status: { artifact: motion > 0.6 || !contact } }].slice(-RING_BUFFER_MAX),
        resp: [...seedState.resp, { timestamp: NOW, value: Math.round(resp), status: { artifact: motion > 0.6 || !contact } }].slice(-RING_BUFFER_MAX),
        spo2: [...seedState.spo2, { timestamp: NOW, value: Math.round(spo2), status: { artifact: motion > 0.6 || !contact } }].slice(-RING_BUFFER_MAX),
        bp: [...seedState.bp, { timestamp: NOW, sbp: Math.round(sbp), dbp: Math.round(dbp), status: { artifact: false } }].slice(-RING_BUFFER_MAX),
        glucose: [...seedState.glucose, { timestamp: NOW, value: Math.round(glucose), status: { artifact: false } }].slice(-RING_BUFFER_MAX),
        ecg: [...seedState.ecg, ...ecgBuffer].slice(-250 * 60 * 30), // 30 mins buffer for ECG
        motion: [...seedState.motion, { timestamp: NOW, value: motion, status: { contact } } as MotionPoint].slice(-RING_BUFFER_MAX),
        temp: seedState.temp, // Stubs
        hrv: seedState.hrv
    };

    return newVitals;
};

export const initialVitalsState: VitalsState = {
    pulse: [], resp: [], spo2: [], bp: [], glucose: [], ecg: [], motion: [], temp: [], hrv: []
};
