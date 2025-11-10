
import React from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', ...props }, ref) => {
        const variants = {
            primary: 'bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-500',
            secondary: 'bg-gray-700 text-gray-200 hover:bg-gray-600 focus-visible:ring-gray-500',
            ghost: 'hover:bg-gray-700 hover:text-gray-100',
        };
        return (
            <button
                className={cn(
                    'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:pointer-events-none disabled:opacity-50',
                    'px-4 py-2',
                    variants[variant],
                    className
                )}
                ref={ref}
                {...props}
            />
        );
    }
);

export { Button };
