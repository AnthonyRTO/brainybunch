'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useGame } from '@/context/GameContext';

// Connection indicator component
function ConnectionStatus({ isConnected }: { isConnected: boolean }) {
  return (
    <div className={`fixed top-4 left-3 z-50 flex items-center gap-2 px-2 py-1 rounded-full text-xs ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
      {isConnected ? 'Connected' : 'Connecting...'}
    </div>
  );
}

// Seasonal theme configuration
type Season = 'holiday' | 'valentine' | 'spring' | 'summer' | 'halloween' | 'fall' | 'default';

function getSeason(): Season {
  const month = new Date().getMonth(); // 0-11
  if (month === 11) return 'holiday'; // Dec only
  if (month === 1) return 'valentine'; // Feb
  if (month >= 2 && month <= 4) return 'spring'; // Mar-May
  if (month >= 5 && month <= 7) return 'summer'; // Jun-Aug
  if (month === 9) return 'halloween'; // Oct
  if (month === 10) return 'fall'; // Nov
  return 'default';
}

const SEASON_LABEL: Record<Season, string> = {
  holiday: 'Holiday Special',
  valentine: 'Beach Party Week',
  spring: 'Spring Season',
  summer: 'Summer Season',
  halloween: 'Spooky Special',
  fall: 'Fall Season',
  default: 'Tonight on Brainy Bunch',
};

const BULBS = Array.from({ length: 12 });

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'https://brainy-bunch-api-cebf4a66a4aa.herokuapp.com';

export default function Home() {
  const router = useRouter();
  const { state, createRoom, joinRoom } = useGame();
  const [name, setName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [step, setStep] = useState<'name' | 'role' | 'code'>('name');
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [season, setSeason] = useState<Season>('default');
  const [joiningFromLink, setJoiningFromLink] = useState(false);
  const [hasSavedName, setHasSavedName] = useState(false);

  useEffect(() => {
    setSeason(getSeason());

    // Load saved name from localStorage
    const savedName = localStorage.getItem('brainybunch_name');
    if (savedName) {
      setName(savedName);
      setHasSavedName(true);
    }

    // Check for game code in URL (for shareable links)
    const urlParams = new URLSearchParams(window.location.search);
    const codeFromUrl = urlParams.get('code');
    if (codeFromUrl && codeFromUrl.length === 6) {
      setGameCode(codeFromUrl.toUpperCase());
      setJoiningFromLink(true);
      // Stay on name step - user can join with one click after confirming/entering name
    }

  }, []);

  // Navigate to lobby when room is created/joined
  useEffect(() => {
    if (state.room && isJoining) {
      setIsJoining(false);
      router.push('/lobby');
    }
  }, [state.room, isJoining, router]);

  // Show errors from server
  useEffect(() => {
    if (state.error) {
      setError(state.error);
      setIsJoining(false);
    }
  }, [state.error]);

  const handleNameSubmit = () => {
    if (name.trim().length < 2) {
      setError('Please enter at least 2 characters');
      return;
    }
    // Save name to localStorage for future sessions
    localStorage.setItem('brainybunch_name', name.trim());
    setError('');
    // If joining from a link, join directly
    if (joiningFromLink && gameCode.length === 6) {
      if (!state.isConnected) {
        setError('Connecting to server... Please wait.');
        return;
      }
      setIsJoining(true);
      joinRoom(gameCode.toUpperCase(), name.trim());
    } else {
      setStep('role');
    }
  };

  const handleRoleSelect = (selectedRole: 'organizer' | 'participant') => {
    if (selectedRole === 'organizer') {
      if (!state.isConnected) {
        setError('Connecting to server... Please wait.');
        return;
      }
      localStorage.setItem('brainybunch_name', name.trim());
      setIsJoining(true);
      setError('');
      createRoom(name.trim());
    } else {
      setStep('code');
    }
  };

  const handleJoinGame = () => {
    if (gameCode.trim().length !== 6) {
      setError('Please enter a valid 6-character code');
      return;
    }
    if (!state.isConnected) {
      setError('Connecting to server... Please wait.');
      return;
    }
    localStorage.setItem('brainybunch_name', name.trim());
    setIsJoining(true);
    setError('');
    joinRoom(gameCode.toUpperCase(), name.trim());
  };

  return (
    <main className="min-h-screen flex flex-col items-center px-5 pt-16 pb-8 max-w-md mx-auto w-full">
      <ConnectionStatus isConnected={state.isConnected} />

      <p className="text-xs font-bold tracking-[0.12em] uppercase text-gold mb-3">{SEASON_LABEL[season]}</p>

      {/* Marquee sign */}
      <div className="marquee w-full px-5 py-7 mb-5 flex flex-col items-center gap-3 animate-bounce-in">
        <div aria-hidden="true" className="absolute top-2 left-5 right-5 flex justify-between">
          {BULBS.map((_, i) => <span key={i} className="bulb" />)}
        </div>
        <div aria-hidden="true" className="absolute bottom-2 left-5 right-5 flex justify-between">
          {BULBS.map((_, i) => <span key={i} className="bulb" />)}
        </div>
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-[22px] overflow-hidden border-[3px] border-foreground">
          <Image src="/brainy-bunch-logo.jpg" alt="Brainy Bunch logo" fill className="object-cover" priority />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-primary leading-none" style={{ textShadow: '3px 3px 0 #F6B532' }}>
          Brainy Bunch
        </h1>
        <p className="text-base font-medium">Who&apos;s the smartest in the bunch?</p>
      </div>

      {/* Step 1: Enter Name */}
      {step === 'name' && (
        <div className="card w-full animate-slide-up">
          {joiningFromLink && gameCode && (
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-3 mb-4 text-center">
              <p className="text-sm text-foreground/70">Joining game</p>
              <p className="font-display text-2xl text-gold tracking-wider">{gameCode}</p>
            </div>
          )}
          <h2 className="font-display text-xl text-center mb-5">
            {hasSavedName ? 'Welcome back!' : "What's your name?"}
          </h2>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
            placeholder="Enter your name..."
            className="input-field mb-4"
            autoFocus
            maxLength={20}
          />
          {error && (
            <p className="text-primary text-sm mb-4 text-center">{error}</p>
          )}
          <button
            onClick={handleNameSubmit}
            className="btn-primary w-full text-lg"
            disabled={!name.trim() || isJoining}
          >
            {isJoining ? 'Joining...' : joiningFromLink ? 'Join Game' : 'Continue'}
          </button>
        </div>
      )}

      {/* Step 2: Select Role */}
      {step === 'role' && (
        <div className="w-full flex flex-col gap-3 animate-slide-up">
          <p className="text-center text-foreground/80 mb-1">
            Hey <span className="text-gold font-bold">{name}</span>! How are we playing tonight?
          </p>

          <button
            onClick={() => handleRoleSelect('organizer')}
            className="btn-primary w-full text-xl h-[60px] p-0"
            disabled={isJoining}
          >
            {isJoining ? 'Setting the stage...' : 'Host a Game'}
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleRoleSelect('participant')}
              className="btn-secondary h-14 p-0 text-base"
              disabled={isJoining}
            >
              Join with Code
            </button>
            <button
              onClick={() => {
                localStorage.setItem('brainybunch_name', name.trim());
                router.push('/solo');
              }}
              className="h-14 rounded-2xl border-2 border-foreground/35 font-bold text-base active:scale-[0.97] transition-transform"
              disabled={isJoining}
            >
              Solo Practice
            </button>
          </div>

          {error && (
            <p className="text-primary text-sm text-center">{error}</p>
          )}

          <button
            onClick={() => setStep('name')}
            className="mt-2 text-foreground/60 text-sm w-full text-center"
          >
            ← Change name
          </button>
        </div>
      )}

      {/* Step 3: Enter Game Code (Participants only) */}
      {step === 'code' && (
        <div className="card w-full animate-slide-up">
          <h2 className="font-display text-xl text-center mb-2">
            Enter Game Code
          </h2>
          <p className="text-white/50 text-center text-sm mb-6">
            Ask the organizer for the code
          </p>
          <input
            type="text"
            value={gameCode}
            onChange={(e) => setGameCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
            placeholder="XXXXXX"
            className="input-field text-center text-2xl tracking-widest mb-4 uppercase"
            autoFocus
            maxLength={6}
          />
          {error && (
            <p className="text-primary text-sm mb-4 text-center">{error}</p>
          )}
          <button
            onClick={handleJoinGame}
            className="btn-primary w-full text-lg"
            disabled={gameCode.length !== 6 || isJoining}
          >
            {isJoining ? 'Joining...' : 'Join Game'}
          </button>
          <button
            onClick={() => setStep('role')}
            className="mt-4 text-white/40 text-sm w-full text-center"
          >
            ← Back
          </button>
        </div>
      )}

      {/* How to Play */}
      <section className="w-full mt-8" aria-labelledby="how-to-play">
        <h2 id="how-to-play" className="font-display text-lg text-center mb-3 text-gold">How to Play</h2>
        <ol className="flex flex-col gap-2">
          {[
            ['Host sets the stage', 'One person hosts and gets a code to share.', '#F6B532'],
            ['Everyone joins', 'Players enter the code and land on Team Sunset or Team Teal.', '#F26B2A'],
            ['Pick a channel', 'Music, movies, holiday specials, brain busters and more.', '#F0718C'],
            ['Race to answer', '20 questions, 15 seconds each. Fast answers and streaks score extra.', '#2BA89A'],
          ].map(([title, body, color], i) => (
            <li key={title} className="flex items-start gap-3 rounded-2xl bg-secondary p-3">
              <span className="font-display w-8 h-8 rounded-full flex items-center justify-center text-sm text-background shrink-0" style={{ background: color }}>
                {i + 1}
              </span>
              <span>
                <span className="block font-bold text-sm">{title}</span>
                <span className="block text-foreground/70 text-sm">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-10 text-center">
        <p className="text-foreground/60 text-xs mb-2">Made for family fun!</p>
        <div className="flex items-center justify-center gap-3">
          <a href="/terms" className="text-foreground/60 text-xs hover:text-foreground underline">
            Terms and Conditions
          </a>
          <span className="text-foreground/30">|</span>
          <a href="mailto:anthony_r78@me.com" className="text-foreground/60 text-xs hover:text-foreground underline">
            Contact Us
          </a>
        </div>
      </footer>
    </main>
  );
}
