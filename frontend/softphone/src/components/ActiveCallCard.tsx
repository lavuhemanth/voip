import { useSoftphone } from '../context/SoftphoneContext';

const ActiveCallCard = () => {
  const { activeSession, incomingInvite, answer, reject, status, toggleMute, toggleHold, muted, held } = useSoftphone();

  if (incomingInvite) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-6 text-slate-900 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-500">Incoming call</p>
        <h3 className="mt-2 text-2xl font-semibold">New caller</h3>
        <div className="mt-4 flex gap-3">
          <button className="flex-1 rounded-2xl bg-emerald-500 py-2 font-semibold text-white" onClick={answer}>
            Accept
          </button>
          <button className="flex-1 rounded-2xl bg-rose-500 py-2 font-semibold text-white" onClick={reject}>
            Decline
          </button>
        </div>
      </div>
    );
  }

  if (!activeSession) {
    return (
      <div className="rounded-3xl border border-white/10 bg-slate-900/30 p-6 text-center text-slate-400">
        <p>No active session</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-emerald-200 bg-emerald-50/90 p-6 text-slate-900 shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-500">{status}</p>
      <h3 className="mt-2 text-3xl font-semibold">{activeSession.remoteNumber}</h3>
      <p className="text-sm text-slate-500">Direction: {activeSession.direction}</p>
      <div className="mt-4 flex gap-3 text-sm font-semibold">
        <button className={`flex-1 rounded-2xl px-4 py-2 ${muted ? 'bg-rose-100 text-rose-600' : 'bg-white/80 text-slate-900'}`} onClick={toggleMute}>
          {muted ? 'Unmute' : 'Mute'}
        </button>
        <button className={`flex-1 rounded-2xl px-4 py-2 ${held ? 'bg-slate-200 text-slate-700' : 'bg-white/80 text-slate-900'}`} onClick={toggleHold}>
          {held ? 'Resume' : 'Hold'}
        </button>
      </div>
    </div>
  );
};

export default ActiveCallCard;


