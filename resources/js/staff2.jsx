import React from 'react';
import ReactDOM from 'react-dom/client';
import Staff2App from './components/Staff2App';

const container = document.getElementById('staff2-root');
if (container) {
    const root = ReactDOM.createRoot(container);
    root.render(
        <React.StrictMode>
            <Staff2App />
        </React.StrictMode>
    );
}
