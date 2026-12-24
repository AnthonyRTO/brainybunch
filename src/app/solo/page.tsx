'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/context/GameContext';
import { Genre } from '@/types/game';
import CategoryPicker from '@/components/CategoryPicker';
import { getGenre } from '@/lib/channels';

export default function SoloPage() {
  const router = useRouter();
  const { state, createRoom, selectGenre, selectMode, startGame } = useGame();
  const [playerName, setPlayerName] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<Genre | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [setupStep, setSetupStep] = useState<'waiting' | 'ready' | 'starting'>('waiting');

  // Load player name from localStorage
  useEffect(() => {
    const savedName = localStorage.getItem('brainybunch_name');
    if (savedName) {
      setPlayerName(savedName);
    } else {
      // No name saved, redirect to home
      router.push('/');
    }
  }, [router]);

  // Create room when we have a name and are connected
  useEffect(() => {
    if (playerName && state.isConnected && !state.room && setupStep === 'waiting') {
      createRoom(playerName);
    }
  }, [playerName, state.isConnected, state.room, setupStep, createRoom]);

  // Set solo mode once room is created
  useEffect(() => {
    if (state.room && setupStep === 'waiting') {
      selectMode('solo');
      setSetupStep('ready');
    }
  }, [state.room, setupStep, selectMode]);

  // Redirect to game when it starts
  useEffect(() => {
    if (state.room?.status === 'playing') {
      router.push('/game');
    }
  }, [state.room?.status, router]);

  const handleCategorySelect = async (genre: Genre) => {
    if (!state.room || isStarting) return;

    setSelectedCategory(genre);
    setIsStarting(true);
    setSetupStep('starting');

    // Set the genre and start the game
    selectGenre(genre);

    // Small delay to ensure genre is set before starting
    setTimeout(() => {
      startGame();
    }, 100);
  };

  const handleBack = () => {
    router.push('/');
  };

  // Show loading while connecting/creating room
  if (!state.isConnected || !state.room || setupStep === 'waiting') {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-bounce">🎯</div>
          <h1 className="text-2xl font-bold text-white mb-2">Solo Mode</h1>
          <p className="text-white/50">Setting up your game...</p>
          <div className="mt-4 animate-spin text-2xl">⏳</div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col px-4 pt-16 pb-8 max-w-lg mx-auto w-full">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="font-display text-3xl text-primary mb-1" style={{ textShadow: '3px 3px 0 #F6B532' }}>Solo Practice</h1>
        <p className="text-foreground/80">
          Hey <span className="text-gold font-bold">{playerName}</span>! Pick a channel to start.
        </p>
      </div>

      {/* Category Selection */}
      <div className="flex-1">
        <CategoryPicker selected={selectedCategory} onSelect={handleCategorySelect} disabled={isStarting} />
        {isStarting && selectedCategory && (
          <p className="text-center text-gold font-bold mt-4" role="status">
            Starting {getGenre(selectedCategory)?.name}...
          </p>
        )}
      </div>

      {/* Back Button */}
      <button
        onClick={handleBack}
        className="mt-6 text-white/40 text-sm text-center"
        disabled={isStarting}
      >
        ← Back to Home
      </button>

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

      {/* Error Display */}
      {state.error && (
        <div className="fixed top-4 left-4 right-4 bg-red-500/20 border border-red-500/50 rounded-xl p-4 text-center z-50">
          <p className="text-red-400">{state.error}</p>
        </div>
      )}
    </main>
  );
}
