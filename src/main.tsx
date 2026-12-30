import {createRoot} from 'react-dom/client';
import '@theme-tokens';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
