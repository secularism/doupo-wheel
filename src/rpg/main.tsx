import { createRoot } from 'react-dom/client';
import { RpgApp } from './ui.tsx';

const rootEl = document.getElementById('app')!;
createRoot(rootEl).render(<RpgApp />);
