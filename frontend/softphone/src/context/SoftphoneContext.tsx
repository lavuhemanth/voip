import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { SimpleUser, type SimpleUserDelegate, type SimpleUserOptions } from 'sip.js/lib/platform/web/simple-user';

export interface RegistrationConfig {
  server: string;
  uri: string;
  authorizationUsername: string;
  authorizationPassword: string;
  displayName?: string;
  iceServers?: RTCIceServer[];
}

export interface CallHistoryEntry {
  id: string;
  remoteNumber: string;
  direction: 'inbound' | 'outbound';
  startedAt: Date;
  durationSeconds: number;
}

interface SoftphoneContextValue {
  registered: boolean;
  status: string;
  muted: boolean;
  held: boolean;
  activeSession?: { remoteNumber: string; direction: 'inbound' | 'outbound' };
  incomingInvite?: () => Promise<void>;
  history: CallHistoryEntry[];
  register: (config: RegistrationConfig) => Promise<void>;
  call: (destination: string) => Promise<void>;
  hangup: () => Promise<void>;
  answer: () => Promise<void>;
  reject: () => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleHold: () => Promise<void>;
  dtmf: (digit: string) => Promise<void>;
}

const SoftphoneContext = createContext<SoftphoneContextValue | undefined>(undefined);

const createSimpleUser = (config: RegistrationConfig, remoteAudio: HTMLAudioElement, localAudio: HTMLAudioElement) => {
  const options: SimpleUserOptions = {
    userAgentOptions: {
      authorizationUsername: config.authorizationUsername,
      authorizationPassword: config.authorizationPassword,
      displayName: config.displayName
    },
    media: {
      remote: {
        audio: remoteAudio
      },
      local: {
        audio: localAudio
      }
    },
    rtcConfiguration: {
      iceServers: config.iceServers
    }
  };
  return new SimpleUser(config.server, options);
};

export const SoftphoneProvider = ({ children }: { children: ReactNode }) => {
  const remoteAudio = useMemo(() => {
    const audio = new Audio();
    audio.autoplay = true;
    audio.setAttribute('playsinline', 'true');
    return audio;
  }, []);
  const localAudio = useMemo(() => {
    const audio = new Audio();
    audio.muted = true;
    return audio;
  }, []);

  const userRef = useRef<SimpleUser | null>(null);
  const [registered, setRegistered] = useState(false);
  const [status, setStatus] = useState('idle');
  const [incomingInvite, setIncomingInvite] = useState<(() => Promise<void>) | undefined>();
  const [activeSession, setActiveSession] = useState<{ remoteNumber: string; direction: 'inbound' | 'outbound' }>();
  const [history, setHistory] = useState<CallHistoryEntry[]>([]);
  const [muted, setMuted] = useState(false);
  const [held, setHeld] = useState(false);
  const callStartRef = useRef<Date | null>(null);

  const appendHistory = (entry: CallHistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 25));
  };

  const teardown = async () => {
    if (userRef.current) {
      await userRef.current.disconnect();
      userRef.current = null;
    }
    setRegistered(false);
    setStatus('idle');
    setActiveSession(undefined);
    setIncomingInvite(undefined);
    setMuted(false);
    setHeld(false);
  };

  const register = useCallback(
    async (config: RegistrationConfig) => {
      await teardown();
      const user = createSimpleUser(config, remoteAudio, localAudio);

      const delegate: SimpleUserDelegate = {
        onCallCreated: () => {
          callStartRef.current = new Date();
          setStatus('in_call');
          setMuted(false);
          setHeld(false);
        },
        onCallAnswered: () => {
          setStatus('in_call');
        },
        onCallHangup: () => {
          setStatus('ready');
          const sessionDetails = activeSession;
          setActiveSession(undefined);
          const startedAt = callStartRef.current;
          if (startedAt && sessionDetails) {
            appendHistory({
              id: crypto.randomUUID(),
              remoteNumber: sessionDetails.remoteNumber,
              direction: sessionDetails.direction,
              startedAt,
              durationSeconds: Math.max(1, Math.round((Date.now() - startedAt.getTime()) / 1000))
            });
          }
          setMuted(false);
          setHeld(false);
        },
        onCallReceived: async () => {
          setIncomingInvite(() => async () => {
            await user.answer();
            setActiveSession({ remoteNumber: user.remoteIdentity?.uri?.user ?? 'unknown', direction: 'inbound' });
            setIncomingInvite(undefined);
          });
          setStatus('ringing');
        },
        onCallMuted: () => setMuted(true),
        onCallUnmuted: () => setMuted(false),
        onCallHold: () => setHeld(true),
        onCallUnhold: () => setHeld(false)
      };

      user.delegate = delegate;
      await user.connect();
      await user.register();
      userRef.current = user;
      setRegistered(true);
      setStatus('ready');
    },
    [activeSession, localAudio, remoteAudio]
  );

  const call = useCallback(async (destination: string) => {
    if (!userRef.current) return;
    await userRef.current.call(destination);
    setActiveSession({ remoteNumber: destination, direction: 'outbound' });
    setStatus('dialing');
  }, []);

  const hangup = useCallback(async () => {
    if (!userRef.current) return;
    await userRef.current.hangup();
    setStatus('ready');
    setActiveSession(undefined);
  }, []);

  const answer = useCallback(async () => {
    if (incomingInvite) {
      await incomingInvite();
    }
  }, [incomingInvite]);

  const reject = useCallback(async () => {
    if (userRef.current) {
      await userRef.current.hangup();
    }
    setIncomingInvite(undefined);
    setStatus('ready');
  }, []);

  const toggleMute = useCallback(async () => {
    if (!userRef.current) return;
    if (muted) {
      await userRef.current.unmute();
    } else {
      await userRef.current.mute();
    }
  }, [muted]);

  const toggleHold = useCallback(async () => {
    if (!userRef.current) return;
    if (held) {
      await userRef.current.unhold();
    } else {
      await userRef.current.hold();
    }
  }, [held]);

  const dtmf = useCallback(async (digit: string) => {
    if (!userRef.current) return;
    await userRef.current.sendDTMF(digit);
  }, []);

  const value: SoftphoneContextValue = {
    registered,
    status,
    muted,
    held,
    activeSession,
    incomingInvite,
    history,
    register,
    call,
    hangup,
    answer,
    reject,
    toggleMute,
    toggleHold,
    dtmf
  };

  return <SoftphoneContext.Provider value={value}>{children}</SoftphoneContext.Provider>;
};

export const useSoftphone = () => {
  const context = useContext(SoftphoneContext);
  if (!context) {
    throw new Error('useSoftphone must be used within SoftphoneProvider');
  }
  return context;
};


