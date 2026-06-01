
import React from 'react';
import { createRoot } from 'react-dom/client';
import Staff1App from './components/Staff1App';

const container = document.getElementById('staff1-root');

if (container) {
    const root = createRoot(container);
    root.render(
        <React.StrictMode>
            <Staff1App />
        </React.StrictMode>
    );
}
