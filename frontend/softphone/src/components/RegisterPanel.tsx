import { useState } from 'react';
import type { RegistrationConfig } from '../context/SoftphoneContext';
import { useSoftphone } from '../context/SoftphoneContext';

const defaultIce = [{ urls: 'stun:stun.l.google.com:19302' }];

const RegisterPanel = () => {
  const { register, registered, status } = useSoftphone();
  const [domain, setDomain] = useState('domain.com');
  const [extension, setExtension] = useState('1001');
  const [password, setPassword] = useState('');
  const [wssServer, setWssServer] = useState('wss://freeswitch.example.com:7443');
  const [displayName, setDisplayName] = useState('Agent 1001');
  const [iceServers, setIceServers] = useState(JSON.stringify(defaultIce, null, 2));
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setConnecting(true);
    setError(null);
    try {
      const configuration: RegistrationConfig = {
        server: wssServer,
        uri: `sip:${extension}@${domain}`,
        authorizationUsername: extension,
        authorizationPassword: password,
        displayName,
        iceServers: JSON.parse(iceServers)
      };
      await register(configuration);
    } catch (err) {
      setError('Unable to register with SIP server. Check credentials and ICE config.');
      console.error(err);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800/40 bg-slate-900/40 p-6 text-sm text-slate-200 shadow-2xl shadow-brand-500/10">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-400">Registration</p>
      <h2 className="mt-1 text-xl font-semibold text-white">{registered ? 'Connected' : 'Connect to FreeSWITCH'}</h2>
      <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
        <div className="flex gap-3">
          <input className="w-1/2 rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2" placeholder="domain.com" value={domain} onChange={(event) => setDomain(event.target.value)} required />
          <input className="w-1/2 rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2" placeholder="Extension" value={extension} onChange={(event) => setExtension(event.target.value)} required />
        </div>
        <input className="w-full rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2" placeholder="Display name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
        <input type="password" className="w-full rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2" placeholder="SIP Password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <input className="w-full rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2" placeholder="WSS Server" value={wssServer} onChange={(event) => setWssServer(event.target.value)} required />
        <textarea className="h-24 w-full rounded-2xl border border-white/10 bg-slate-900/40 px-3 py-2 font-mono text-xs" value={iceServers} onChange={(event) => setIceServers(event.target.value)} />
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <button type="submit" className="w-full rounded-2xl bg-brand-500 px-4 py-2 font-semibold text-white" disabled={connecting}>
          {connecting ? 'Connecting...' : 'Register'}
        </button>
        <p className="text-center text-xs text-slate-400">Status: {status}</p>
      </form>
    </div>
  );
};

export default RegisterPanel;


