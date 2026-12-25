import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/bowlby-one/400.css';
import '@fontsource-variable/work-sans/index.css';
import './styles.css';
import App from './App';

// Accounts were removed. Clear the session Firebase left in returning visitors' browsers.
try {
	window.indexedDB?.deleteDatabase('firebaseLocalStorageDb');
} catch {
	// Storage is blocked, so there is nothing to clear.
}

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<BrowserRouter>
			<App />
		</BrowserRouter>
	</React.StrictMode>
);
