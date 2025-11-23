import { useState } from 'react';
import { useSoftphone } from '../context/SoftphoneContext';

const dialpadButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

const DialPad = () => {
  const [inputNumber, setInputNumber] = useState('');
  const { call, dtmf, status, hangup, activeSession } = useSoftphone();

  const handlePress = (digit: string) => {
    setInputNumber((value) => value + digit);
    if (status === 'in_call') {
      dtmf(digit);
    }
  };

  const handleCall = async () => {
    if (!inputNumber) return;
    await call(inputNumber);
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/50 p-6 text-center text-white">
      <input className="w-full rounded-2xl border border-white/10 bg-transparent px-3 py-2 text-center text-2xl tracking-widest" value={inputNumber} onChange={(event) => setInputNumber(event.target.value)} />
      <div className="mt-6 grid grid-cols-3 gap-3 text-lg font-semibold">
        {dialpadButtons.map((digit) => (
          <button key={digit} className="rounded-2xl border border-white/10 px-6 py-4 transition hover:border-brand-500" onClick={() => handlePress(digit)}>
            {digit}
          </button>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button className="rounded-full bg-emerald-500/80 px-8 py-3 text-sm font-semibold text-white" onClick={handleCall} disabled={status === 'in_call'}>
          Call
        </button>
        <button className="rounded-full bg-rose-500/80 px-8 py-3 text-sm font-semibold text-white" onClick={() => hangup()} disabled={status !== 'in_call' && !activeSession}>
          Hangup
        </button>
      </div>
    </div>
  );
};

export default DialPad;


