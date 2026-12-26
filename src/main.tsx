import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './fonts.css';
import './styles.css';
import App from './App';
import { StoreProvider } from './state/store';
import { RemoteApp, JoinScreen } from './remote/RemoteApp';
import { isValidRoom } from './remote/protocol';

// "#/remote/ABC123" opens the phone remote; anything else is the scoreboard.
const match = /^#\/remote\/?([A-Za-z0-9]*)/.exec(location.hash);
window.addEventListener('hashchange', () => location.reload());

const root = createRoot(document.getElementById('root')!);
if (match) {
  const code = match[1].toUpperCase();
  document.title = "Remote · Coach's Scoreboard";
  root.render(<StrictMode>{isValidRoom(code) ? <RemoteApp room={code} /> : <JoinScreen />}</StrictMode>);
} else {
  root.render(
    <StrictMode>
      <StoreProvider>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
}
