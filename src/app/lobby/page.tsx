'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/context/GameContext';
import { Genre } from '@/types/game';
import CategoryPicker from '@/components/CategoryPicker';
import { getGenre } from '@/lib/channels';

function LobbyContent() {
  const router = useRouter();
  const { state, selectGenre, selectMode, startGame, isHost, getMyTeam, leaveRoom } = useGame();
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [selectedMode, setSelectedMode] = useState<'team' | 'individual' | 'solo'>('team');
  const [isStarting, setIsStarting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const copyJoinLink = () => {
    if (!room) return;
    const link = `${window.location.origin}?code=${room.code}`;
    navigator.clipboard.writeText(link).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  const room = state.room;
  const amHost = isHost();
  const myTeam = getMyTeam();


  // Redirect to home if no room
  useEffect(() => {
    if (!room && !state.isConnected) {
      // Give some time to connect
      const timeout = setTimeout(() => {
        if (!state.room) {
          router.push('/');
        }
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [room, state.isConnected, state.room, router]);

  // Redirect to game when it starts
  useEffect(() => {
    if (room?.status === 'playing') {
      router.push('/game');
    }
  }, [room?.status, router]);

  // Update selected genre when room genre changes
  useEffect(() => {
    if (room?.genre) {
      setSelectedGenre(room.genre as Genre);
    }
  }, [room?.genre]);

  // Update selected mode when room mode changes
  useEffect(() => {
    if (room?.mode) {
      setSelectedMode(room.mode);
    }
  }, [room?.mode]);

  const handleGenreSelect = (genre: Genre) => {
    setSelectedGenre(genre);
    selectGenre(genre);
  };

  const handleModeSelect = (mode: 'team' | 'individual' | 'solo') => {
    setSelectedMode(mode);
    selectMode(mode);
  };

  const handleStartGame = () => {
    if (!selectedGenre || !room) return;
    setIsStarting(true);
    startGame();
  };

  const handleLeave = () => {
    leaveRoom();
    router.push('/');
  };

  if (!room) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-2xl text-white/50 mb-4">Connecting to game...</div>
        <div className="animate-spin text-4xl">⏳</div>
      </main>
    );
  }

  const redTeam = room.teams.red;
  const blueTeam = room.teams.blue;

  return (
    <main className="min-h-screen flex flex-col px-4 pt-16 pb-40 max-w-lg mx-auto w-full">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="font-display text-3xl text-primary mb-1" style={{ textShadow: '3px 3px 0 #F6B532' }}>Brainy Bunch</h1>
        <p className="text-foreground/70 text-sm">Green room: waiting for the show to start</p>
      </div>

      {/* Game Code Display */}
      <div className="card text-center mb-6 animate-slide-up">
        <p className="text-white/50 text-sm mb-2">Share this code with friends:</p>
        <div className="font-display text-4xl tracking-widest text-gold animate-pulse-glow inline-block px-6 py-2 rounded-xl border-2 border-gold bg-black/20">
          {room.code}
        </div>
        <button
          onClick={copyJoinLink}
          className={`mt-3 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            linkCopied
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-white/5 text-white/60 hover:bg-white/10 border border-white/10'
          }`}
        >
          {linkCopied ? '✓ Link Copied!' : '📋 Copy Join Link'}
        </button>
        <p className="text-white/30 text-xs mt-3">
          {room.players.length}/8 players • Max 4 per team
        </p>
      </div>

      {/* Teams Display */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {/* Red Team */}
        <div className="card border-team-red/30 bg-team-red/5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-team-red"></div>
            <h3 className="font-display text-team-red">Team Sunset</h3>
            <span className="text-white/30 text-xs ml-auto">{redTeam.length}/4</span>
          </div>
          <div className="space-y-2">
            {redTeam.length === 0 ? (
              <p className="text-white/30 text-sm">Waiting...</p>
            ) : (
              redTeam.map((player) => (
                <div
                  key={player.id}
                  className={`flex items-center gap-2 text-sm ${player.id === state.playerId ? 'font-bold' : ''}`}
                >
                  <span className="w-6 h-6 rounded-full bg-team-red/20 flex items-center justify-center text-xs">
                    {player.name[0].toUpperCase()}
                  </span>
                  <span className="text-white/80">
                    {player.name}
                    {player.id === state.playerId && ' (You)'}
                  </span>
                  {player.isHost && (
                    <span className="text-xs">👑</span>
                  )}
                  {!player.connected && (
                    <span className="text-xs text-white/30">disconnected</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Blue Team */}
        <div className="card border-team-blue/30 bg-team-blue/5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-team-blue"></div>
            <h3 className="font-display text-team-blue">Team Teal</h3>
            <span className="text-white/30 text-xs ml-auto">{blueTeam.length}/4</span>
          </div>
          <div className="space-y-2">
            {blueTeam.length === 0 ? (
              <p className="text-white/30 text-sm">Waiting...</p>
            ) : (
              blueTeam.map((player) => (
                <div
                  key={player.id}
                  className={`flex items-center gap-2 text-sm ${player.id === state.playerId ? 'font-bold' : ''}`}
                >
                  <span className="w-6 h-6 rounded-full bg-team-blue/20 flex items-center justify-center text-xs">
                    {player.name[0].toUpperCase()}
                  </span>
                  <span className="text-white/80">
                    {player.name}
                    {player.id === state.playerId && ' (You)'}
                  </span>
                  {player.isHost && (
                    <span className="text-xs">👑</span>
                  )}
                  {!player.connected && (
                    <span className="text-xs text-white/30">disconnected</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Mode Selection (Host only) */}
      {amHost && (
        <>
          <h2 className="font-display text-lg mb-3 text-center">
            Game Mode
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => handleModeSelect('team')}
              className={`card text-center transition-all ${
                selectedMode === 'team'
                  ? 'border-primary bg-primary/20 scale-105'
                  : 'hover:bg-white/5'
              }`}
            >
              <div className="text-2xl mb-1">👥</div>
              <h3 className="font-bold text-sm">Team Mode</h3>
              <p className="text-white/50 text-xs">Sunset vs Teal</p>
            </button>
            <button
              onClick={() => handleModeSelect('individual')}
              className={`card text-center transition-all ${
                selectedMode === 'individual'
                  ? 'border-primary bg-primary/20 scale-105'
                  : 'hover:bg-white/5'
              }`}
            >
              <div className="text-2xl mb-1">🏆</div>
              <h3 className="font-bold text-sm">Free for All</h3>
              <p className="text-white/50 text-xs">Everyone for themselves</p>
            </button>
          </div>
        </>
      )}

      {/* Genre Selection (Host only) */}
      {amHost && (
        <>
          <h2 className="font-display text-xl mb-3 text-center">
            Pick a Channel
          </h2>
          <div className="mb-6">
            <CategoryPicker selected={selectedGenre} onSelect={handleGenreSelect} disabled={isStarting} />
          </div>
        </>
      )}

      {/* Waiting message for participants */}
      {!amHost && (
        <div className="card text-center">
          <div className="text-4xl mb-3">⏳</div>
          <h2 className="text-xl font-bold mb-2">
            {room.mode === 'individual'
              ? 'Free for All Mode'
              : `You're on Team ${myTeam === 'red' ? 'Sunset' : 'Teal'}`
            }
          </h2>
          <p className="text-white/50 text-sm mb-4">
            Waiting for the host to select a category and start...
          </p>
          <div className="space-y-2">
            {room.mode && (
              <p className="text-white/70 text-sm">
                Mode: <span className="text-primary font-bold">
                  {room.mode === 'team' ? '👥 Team' : '🏆 Free for All'}
                </span>
              </p>
            )}
            {room.genre && (
              <p className="text-white/70 text-sm">
                Category: <span className="text-primary font-bold">{getGenre(room.genre)?.name || room.genre}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Leave Button */}
      <button
        onClick={handleLeave}
        className="text-white/40 text-sm underline text-center mt-4"
      >
        Leave Game
      </button>

      {/* Error Display */}
      {state.error && (
        <div className="fixed top-4 left-4 right-4 bg-red-500/20 border border-red-500/50 rounded-xl p-4 text-center z-50">
          <p className="text-red-400">{state.error}</p>
        </div>
      )}

      {/* Start Button (Host only) */}
      {amHost && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-accent/95 border-t border-foreground/10 backdrop-blur">
          {selectedGenre && (
            <p className="text-center text-sm mb-2 text-foreground/80">
              Tonight&apos;s channel: <span className="font-bold text-gold">{getGenre(selectedGenre)?.name}</span>
            </p>
          )}
          <button
            onClick={handleStartGame}
            disabled={!selectedGenre || isStarting || room.players.length < 2}
            className="btn-primary w-full text-xl py-4 flex items-center justify-center gap-2"
          >
            {isStarting ? (
              <>
                <span className="animate-spin">⏳</span> Starting...
              </>
            ) : room.players.length < 2 ? (
              <>
                👥 Need at least 2 players
              </>
            ) : (
              <>Start the Show</>
            )}
          </button>
        </div>
      )}

      {/* Countdown Overlay */}
      {state.countdown !== null && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="text-center">
            <div
              key={state.countdown}
              className="font-display text-[12rem] text-gold animate-countdown mb-4 drop-shadow-[0_0_30px_rgba(246,181,50,0.5)]"
            >
              {state.countdown}
            </div>
            <p className="text-white/60 text-2xl font-bold">Get Ready!</p>
          </div>
        </div>
      )}
    </main>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-2xl text-white/50">Loading lobby...</div>
    </div>
  );
}

export default function LobbyPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LobbyContent />
    </Suspense>
  );
}
