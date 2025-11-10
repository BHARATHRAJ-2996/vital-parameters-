
import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ className, children, ...props }) => {
    return (
        <div
            className={cn('bg-gray-800/50 border border-gray-700/50 rounded-lg shadow-lg', className)}
            {...props}
        >
            {children}
        </div>
    );
};

const CardHeader: React.FC<CardProps> = ({ className, children, ...props }) => (
    <div className={cn('p-4 border-b border-gray-700/50', className)} {...props}>
        {children}
    </div>
);

const CardContent: React.FC<CardProps> = ({ className, children, ...props }) => (
    <div className={cn('p-4', className)} {...props}>
        {children}
    </div>
);

const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className, children, ...props }) => (
    <h3 className={cn('text-lg font-semibold text-gray-100', className)} {...props}>
        {children}
    </h3>
);

export { Card, CardHeader, CardContent, CardTitle };
