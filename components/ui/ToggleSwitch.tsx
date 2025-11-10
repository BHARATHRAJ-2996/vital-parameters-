
import React from 'react';
import { cn } from '../../utils/cn';

interface ToggleSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => {
    const handleToggle = () => {
        onChange(!checked);
    };

    return (
        <label className="inline-flex items-center cursor-pointer">
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={checked} onChange={handleToggle} />
                <div className={cn(
                    'w-11 h-6 bg-gray-600 rounded-full transition-colors',
                    checked && 'bg-indigo-600'
                )}></div>
                <div className={cn(
                    'absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform',
                    checked ? 'transform translate-x-5' : ''
                )}></div>
            </div>
            {label && <span className="ml-3 text-sm font-medium text-gray-300">{label}</span>}
        </label>
    );
};

export default ToggleSwitch;
