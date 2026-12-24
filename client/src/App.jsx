import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

export default function App() {
  const [status, setStatus] = useState('Checking...');

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setStatus(data.status === 'ok' ? 'Connected' : 'Problem'))
      .catch(() => setStatus('Offline'));
  }, []);

  return (
    <main className="grid min-h-screen place-items-center bg-[#06070A] text-[#F5F7FF]">
      <div className="text-center">
        <h1 className="text-4xl font-bold">
          KRIKBUZZ <span className="text-[#C6FF34]">LIVE</span>
        </h1>
        <p className="mt-2 text-[#AEB6C2]">Every Ball. Every Fan. Every Moment.</p>
        <p className="mt-6">Server: {status}</p>
      </div>
    </main>
  );
}