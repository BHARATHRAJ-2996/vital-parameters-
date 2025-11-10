
import { create } from 'zustand';
import { initialVitalsState, generateNextVitals } from '../data/mock';
import type { VitalsState, Alert } from '../types';
import { checkVitalsAndTrends } from '../lib/alertEngine';
import { computeNEWS2 } from '../lib/news2';

interface VitalsStore {
    vitals: VitalsState;
    alerts: Alert[];
    isDemoMode: boolean;
    news2Score: number;
    news2Band: 'green' | 'amber' | 'red';
    // Fix: Use `number` for the interval ID, which is correct for browser environments.
    streamInterval: number | null;
    startDemoStream: () => void;
    stopDemoStream: () => void;
    updateVitals: (newVitals: VitalsState) => void;
    addAlert: (alert: Alert) => void;
}

export const useVitalsStore = create<VitalsStore>((set, get) => ({
    vitals: initialVitalsState,
    alerts: [],
    isDemoMode: false,
    news2Score: 0,
    news2Band: 'green',
    streamInterval: null,

    addAlert: (alert) => set((state) => ({ alerts: [alert, ...state.alerts].slice(0, 200) })),

    updateVitals: (newVitals) => {
        set((state) => {
            const newAlerts = checkVitalsAndTrends(newVitals, state.alerts.filter(a => a.isActive));
            newAlerts.forEach(alert => get().addAlert(alert));
            
            const { score, band } = computeNEWS2(newVitals);

            return { 
                vitals: newVitals, 
                news2Score: score, 
                news2Band: band,
                alerts: state.alerts.map(a => {
                    if (a.isActive && newAlerts.every(na => na.id !== a.id) && a.triggeredBy === 'StaticRule') {
                        return { ...a, isActive: false };
                    }
                    return a;
                })
            };
        });
    },

    startDemoStream: () => {
        if (get().streamInterval) return;

        set({ isDemoMode: true });

        const interval = setInterval(() => {
            const currentVitals = get().vitals;
            const nextVitals = generateNextVitals(currentVitals);
            get().updateVitals(nextVitals);
        }, 1000);

        set({ streamInterval: interval });
    },

    stopDemoStream: () => {
        const interval = get().streamInterval;
        if (interval) {
            clearInterval(interval);
            set({ streamInterval: null, isDemoMode: false });
        }
    },
}));