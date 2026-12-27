import { Bell, BellOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../context/auth';

const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export default function WicketAlerts() {
  const { user } = useAuth();
  const [key, setKey] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supported) return;
    api.get('/api/push/key').then((res) => setKey(res.data.key)).catch(() => {});
    navigator.serviceWorker.getRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then((existing) => setSubscription(existing ?? null))
      .catch(() => {});
  }, []);

  // Hidden where alerts cannot work
  if (!supported || !key) return null;
  if (!user) {
    return (
      <p className="mt-3 text-sm text-muted">
        <Link to="/login" className="text-lavender underline">Log in</Link> to get wicket alerts.
      </p>
    );
  }

  async function turnOn() {
    if ((await Notification.requestPermission()) !== 'granted') {
      setMessage('Notifications are blocked. Allow them in your browser settings.');
      return;
    }
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      setMessage('Alerts work on the live website, not in development mode.');
      return;
    }
    const created = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await api.post('/api/push/subscribe', created.toJSON());
    setSubscription(created);
    setMessage('Wicket alerts are on.');
  }

  async function turnOff() {
    await api.post('/api/push/unsubscribe', { endpoint: subscription.endpoint });
    await subscription.unsubscribe();
    setSubscription(null);
    setMessage('Wicket alerts are off.');
  }

  async function toggle() {
    setBusy(true);
    setMessage('');
    try {
      await (subscription ? turnOff() : turnOn());
    } catch {
      setMessage('Could not change alerts. Please try again.');
    }
    setBusy(false);
  }

  const Icon = subscription ? BellOff : Bell;
  return (
    <div className="mt-3">
      <button onClick={toggle} disabled={busy} className="flex items-center gap-2 rounded-lg border border-line px-4 py-2 disabled:opacity-50">
        <Icon size={18} aria-hidden="true" />
        {subscription ? 'Turn off wicket alerts' : 'Get wicket alerts'}
      </button>
      <p role="status" className="mt-1 text-sm text-lavender">{message}</p>
    </div>
  );
}