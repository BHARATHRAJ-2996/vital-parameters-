import type { VitalsState } from '../types';

/**
 * Implements the National Early Warning Score (NEWS2) calculation.
 * Score is calculated based on the *most recent* vital signs.
 */

export function computeNEWS2(vitals: VitalsState): { score: number, band: 'green' | 'amber' | 'red' } {
    if (vitals.pulse.length === 0) return { score: 0, band: 'green' };

    const lastPulse = vitals.pulse.slice(-1)[0]?.value || 75;
    const lastResp = vitals.resp.slice(-1)[0]?.value || 16;
    const lastSpO2 = vitals.spo2.slice(-1)[0]?.value || 98;
    const lastBP = vitals.bp.slice(-1)[0]?.sbp || 120;
    
    // Check for artifact (suppress scoring if data is bad)
    const lastMotion = vitals.motion.slice(-1)[0];
    if (lastMotion && (lastMotion.value > 0.6 || lastMotion.status.contact === false)) {
        return { score: -1, band: 'green' }; // Return low score if data is artifacted
    }

    let totalScore = 0;

    // 1. Respiratory Rate
    if (lastResp <= 8) totalScore += 3;
    else if (lastResp >= 9 && lastResp <= 11) totalScore += 1;
    else if (lastResp >= 21 && lastResp <= 24) totalScore += 2;
    else if (lastResp >= 25) totalScore += 3;

    // 2. SpO₂
    if (lastSpO2 <= 91) totalScore += 3;
    else if (lastSpO2 >= 92 && lastSpO2 <= 93) totalScore += 2;
    else if (lastSpO2 >= 94 && lastSpO2 <= 95) totalScore += 1;

    // 3. Pulse
    if (lastPulse <= 40) totalScore += 3;
    else if (lastPulse >= 41 && lastPulse <= 50) totalScore += 1;
    else if (lastPulse >= 91 && lastPulse <= 110) totalScore += 1;
    else if (lastPulse >= 111 && lastPulse <= 130) totalScore += 2;
    else if (lastPulse >= 131) totalScore += 3;

    // 4. SBP
    if (lastBP <= 90) totalScore += 3;
    else if (lastBP >= 91 && lastBP <= 100) totalScore += 2;
    else if (lastBP >= 101 && lastBP <= 110) totalScore += 1;
    else if (lastBP >= 220) totalScore += 3;

    // NEWS2 Banding
    let band: 'green' | 'amber' | 'red' = 'green';
    if (totalScore >= 5) {
        band = 'red';
    } else if (totalScore >= 1) {
        band = 'amber';
    }

    return { score: totalScore, band };
}
