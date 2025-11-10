import React from 'react';
import { NavLink } from 'react-router-dom';

const ICONS = {
    Dashboard: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></svg>
    ),
    Devices: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" /><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m4.93 19.07 1.41-1.41" /><path d="m17.66 6.34 1.41-1.41" /></svg>
    ),
    Reports: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /><line x1="16" x2="8" y1="13" y2="13" /><line x1="16" x2="8" y1="17" y2="17" /><line x1="10" x2="8" y1="9" y2="9" /></svg>
    ),
    Chat: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
    ),
    Logo: (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /><path d="M3.22 12H9.5l.7-1.44.7 1.44H15" /></svg>
    )
};

const navItems = [
    { href: '/', label: 'Dashboard', icon: ICONS.Dashboard },
    { href: '/devices', label: 'Devices', icon: ICONS.Devices },
    { href: '/reports', label: 'Reports', icon: ICONS.Reports },
    { href: '/chat', label: 'AI Chat', icon: ICONS.Chat },
];

const Sidebar: React.FC = () => {
    return (
        <nav className="flex flex-col w-16 md:w-64 bg-gray-900 border-r border-gray-800">
            <div className="flex items-center justify-center md:justify-start md:px-6 h-20 border-b border-gray-800">
                <ICONS.Logo className="w-8 h-8 text-indigo-500" />
                <span className="hidden md:block ml-3 text-lg font-bold">GuardianVitals</span>
            </div>
            <ul className="flex-1 mt-6">
                {navItems.map((item) => (
                    <li key={item.label}>
                        <NavLink
                            to={item.href}
                            className={({ isActive } : {isActive: boolean}) => 
                                `flex items-center justify-center md:justify-start h-14 md:px-6 text-gray-400 hover:bg-gray-800 hover:text-white transition-colors duration-200 ${isActive ? 'bg-gray-800 text-white border-r-4 border-indigo-500' : ''}`
                            }
                        >
                            <item.icon className="w-6 h-6" />
                            <span className="hidden md:block ml-4">{item.label}</span>
                        </NavLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

export default Sidebar;