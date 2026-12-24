'use client';

import { Suspense, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/context/GameContext';
import { useMusic } from '@/context/MusicContext';

const TIMER_SECONDS = 15;
// Each answer has a colour AND a shape, so it reads without colour vision.
const ANSWER_SHAPES = [
  'M12 3l10 18H2z',
  'M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20z',
  'M3 3h18v18H3z',
  'M12 1l11 11l-11 11L1 12z',
];

function TimerRing({ timeLeft, done }: { timeLeft: number; done: boolean }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const frac = done ? 1 : Math.max(0, timeLeft) / TIMER_SECONDS;
  const color = done || timeLeft > 10 ? '#8DBF5E' : timeLeft > 5 ? '#F6B532' : '#F26B2A';
  return (
    <div role="timer" aria-label={done ? 'Round over' : `${timeLeft} seconds left`} className="relative w-16 h-16 shrink-0">
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(251,235,208,0.15)" strokeWidth="6" />
        <circle
          cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center font-display text-xl ${!done && timeLeft <= 5 ? 'animate-pulse' : ''}`}>
        {done ? '✓' : timeLeft}
      </span>
    </div>
  );
}

function GameContent() {
  const router = useRouter();
  const { state, submitAnswer, getMyTeam } = useGame();
  const { setDucked } = useMusic();
  const [timeLeft, setTimeLeft] = useState(15);
  const [showStreakBonus, setShowStreakBonus] = useState(false);
  const [showHalftime, setShowHalftime] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lastRoundRef = useRef<number>(0);

  const room = state.room;
  const currentQuestion = state.currentQuestion;
  const currentRound = room?.currentRound || 0;
  const totalRounds = room?.totalRounds || 20;
  const teamScores = room?.scores || { red: 0, blue: 0 };
  const streaks = room?.streaks || { red: 0, blue: 0 };
  const playerTeam = getMyTeam();
  const roundResults = state.roundResults;
  const isIndividualMode = room?.mode === 'individual';
  const isSoloMode = room?.mode === 'solo';

  // Get current player's score for solo mode
  const myScore = room?.players.find(p => p.id === state.playerId)?.score || 0;

  // Get sorted players for individual mode leaderboard
  const sortedPlayers = room?.players
    ? [...room.players].sort((a, b) => (b.score || 0) - (a.score || 0))
    : [];

  // Keep the theme music low under questions so players can think.
  useEffect(() => {
    setDucked(true);
    return () => setDucked(false);
  }, [setDucked]);

  // Timer countdown
  useEffect(() => {
    if (state.showResult || !currentQuestion) return;

    setTimeLeft(15);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Time's up - auto select wrong (server will handle this)
          if (!state.selectedAnswer) {
            submitAnswer('__timeout__');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentRound, state.showResult, state.selectedAnswer, currentQuestion, submitAnswer]);

  // Check for streak bonus when my result comes in
  useEffect(() => {
    if (state.myResult?.streakBonus) {
      setShowStreakBonus(true);
      setTimeout(() => setShowStreakBonus(false), 1500);
    }
  }, [state.myResult]);

  // Show halftime after round 10
  useEffect(() => {
    const halftimeRound = Math.floor(totalRounds / 2);
    if (currentRound > halftimeRound && lastRoundRef.current === halftimeRound && !showHalftime) {
      setShowHalftime(true);
    }
    lastRoundRef.current = currentRound;
  }, [currentRound, totalRounds, showHalftime]);

  // Navigate to results when game ends
  useEffect(() => {
    if (room?.status === 'finished') {
      router.push('/results');
    }
  }, [room?.status, router]);

  // Redirect to home if no room
  useEffect(() => {
    if (!room && !state.isConnected) {
      const timeout = setTimeout(() => {
        if (!state.room) {
          router.push('/');
        }
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [room, state.isConnected, state.room, router]);

  const handleAnswer = (answer: string) => {
    if (state.selectedAnswer) return;
    if (timerRef.current) clearInterval(timerRef.current);
    submitAnswer(answer);
  };

  const handleContinueFromHalftime = () => {
    setShowHalftime(false);
  };

  const redTeam = room?.teams.red || [];
  const blueTeam = room?.teams.blue || [];
  const halftimeLeader = teamScores.red > teamScores.blue ? 'red' : teamScores.blue > teamScores.red ? 'blue' : 'tie';

  const getAnswerClass = (answer: string) => {
    if (!state.showResult) {
      return state.selectedAnswer === answer ? 'selected' : '';
    }
    // Use roundResults to show correct answer
    if (roundResults && answer === roundResults.correctAnswer) {
      return 'correct';
    }
    if (state.selectedAnswer === answer && state.myResult && !state.myResult.correct) {
      return 'incorrect';
    }
    if (state.selectedAnswer === answer && state.myResult?.correct) {
      return 'correct';
    }
    return 'opacity-50';
  };


  if (!room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="text-2xl text-white/50 mb-4">Connecting to game...</div>
        <div className="animate-spin text-4xl">⏳</div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-white/50">Loading question...</div>
      </div>
    );
  }

  // Halftime Leaderboard Screen
  if (showHalftime) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
        {/* Halftime Badge */}
        <div className="text-center mb-8 animate-bounce-in">
          <div className="text-6xl mb-4">⏸️</div>
          <h1 className="font-display text-4xl text-gold mb-2">HALFTIME!</h1>
          <p className="text-white/60">Round {currentRound - 1} of {totalRounds} complete</p>
        </div>

        {/* Leaderboard */}
        <div className="w-full max-w-sm mb-8">
          <h2 className="text-center text-xl font-bold mb-4">
            {isSoloMode ? 'Your Progress' : 'Leaderboard'}
          </h2>

          {isSoloMode ? (
            // Solo mode: show personal progress
            <div className="card text-center">
              <div className="text-5xl font-black text-primary mb-2">
                {Math.floor(myScore)}
              </div>
              <div className="text-white/60">points so far</div>
              <div className="mt-4 text-sm text-white/40">
                {Math.floor(myScore / (currentRound - 1) * 10) / 10 || 0} avg per question
              </div>
            </div>
          ) : isIndividualMode ? (
            // Individual mode: show player rankings
            <div className="space-y-2">
              {sortedPlayers.map((p, index) => (
                <div
                  key={p.id}
                  className={`card flex items-center gap-3 ${
                    index === 0 ? 'border-yellow-500 bg-yellow-500/10' : ''
                  } ${p.id === state.playerId ? 'ring-2 ring-primary' : ''}`}
                >
                  <span className="text-2xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`}
                  </span>
                  <div className="flex-1">
                    <div className="font-bold">
                      {p.name}
                      {p.id === state.playerId && ' (You)'}
                    </div>
                  </div>
                  <div className="text-2xl font-black text-primary">
                    {Math.floor(p.score || 0)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Team mode: show team scores
            <>
              <div className="grid grid-cols-2 gap-4">
                {/* Red Team */}
                <div className={`card text-center ${halftimeLeader === 'red' ? 'border-team-red bg-team-red/10 scale-105' : ''}`}>
                  <div className="text-xs text-white/50 uppercase mb-1">Team Sunset</div>
                  <div className="text-4xl font-black text-team-red mb-2">
                    {Math.floor(teamScores.red)}
                  </div>
                  {halftimeLeader === 'red' && <span className="text-2xl">👑</span>}
                  <div className="mt-3 space-y-1">
                    {redTeam.map((p) => (
                      <div key={p.id} className="text-sm text-white/60">
                        {p.name}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Blue Team */}
                <div className={`card text-center ${halftimeLeader === 'blue' ? 'border-team-blue bg-team-blue/10 scale-105' : ''}`}>
                  <div className="text-xs text-white/50 uppercase mb-1">Team Teal</div>
                  <div className="text-4xl font-black text-team-blue mb-2">
                    {Math.floor(teamScores.blue)}
                  </div>
                  {halftimeLeader === 'blue' && <span className="text-2xl">👑</span>}
                  <div className="mt-3 space-y-1">
                    {blueTeam.map((p) => (
                      <div key={p.id} className="text-sm text-white/60">
                        {p.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tie indicator */}
              {halftimeLeader === 'tie' && (
                <div className="text-center mt-4">
                  <span className="text-2xl">🤝</span>
                  <p className="text-warning font-bold">It&apos;s all tied up!</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Continue Button */}
        <button
          onClick={handleContinueFromHalftime}
          className="btn-primary w-full max-w-sm text-lg animate-pulse"
        >
          Continue Playing →
        </button>

        {/* Team indicator (only for team mode) */}
        {!isIndividualMode && !isSoloMode && (
          <div className={`fixed bottom-0 left-0 right-0 h-1 ${playerTeam === 'red' ? 'bg-team-red' : 'bg-team-blue'}`} />
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col px-4 pt-16 pb-6 max-w-lg mx-auto w-full">
      {/* Header with scores */}
      <div className="flex items-center justify-between mb-4">
        {isSoloMode ? (
          // Solo mode: show personal score
          <>
            <div className="flex items-center gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-primary/20 text-primary font-bold">
                🎯 {Math.floor(myScore)} pts
              </span>
            </div>

            <div className="text-center">
              <TimerRing timeLeft={timeLeft} done={state.showResult} />
            </div>

            <div className="w-16" /> {/* Spacer for balance */}
          </>
        ) : isIndividualMode ? (
          // Individual mode: show top 3 players
          <>
            <div className="flex items-center gap-1">
              {sortedPlayers.slice(0, 2).map((p, i) => (
                <span
                  key={p.id}
                  className={`text-xs px-2 py-1 rounded-full ${
                    p.id === state.playerId ? 'bg-primary/30 text-primary' : 'bg-white/10'
                  }`}
                >
                  {i === 0 ? '🥇' : '🥈'} {Math.floor(p.score || 0)}
                </span>
              ))}
            </div>

            <div className="text-center">
              <TimerRing timeLeft={timeLeft} done={state.showResult} />
            </div>

            <div className="flex items-center gap-1">
              {sortedPlayers.length > 2 && (
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    sortedPlayers[2].id === state.playerId ? 'bg-primary/30 text-primary' : 'bg-white/10'
                  }`}
                >
                  🥉 {Math.floor(sortedPlayers[2].score || 0)}
                </span>
              )}
            </div>
          </>
        ) : (
          // Team mode: tug-of-war score bar + timer
          <div className="flex-1 flex items-center gap-3">
            <div className="flex-1 flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-[#F79A63]">Sunset · {Math.floor(teamScores.red)}{streaks.red >= 3 && ' 🔥'}</span>
                <span className="text-[#4FD1C1]">{streaks.blue >= 3 && '🔥 '}{Math.floor(teamScores.blue)} · Teal</span>
              </div>
              <div aria-hidden="true" className="flex h-3.5 rounded-full overflow-hidden bg-team-blue">
                <div
                  className="bg-team-red border-r-[3px] border-foreground transition-[width] duration-700"
                  style={{ width: `${teamScores.red + teamScores.blue > 0 ? Math.min(92, Math.max(8, (teamScores.red / (teamScores.red + teamScores.blue)) * 100)) : 50}%` }}
                />
              </div>
            </div>
            <TimerRing timeLeft={timeLeft} done={state.showResult} />
          </div>
        )}
      </div>

      {/* Round counter + progress */}
      <div className="flex items-center gap-3 mb-4">
        <span className="font-display text-sm shrink-0">Q {currentRound} / {totalRounds}</span>
        <div className="progress-bar flex-1">
          <div
            className="progress-bar-fill"
            style={{ width: `${(currentRound / totalRounds) * 100}%` }}
          />
        </div>
      </div>

      {/* Answer Progress Indicator */}
      {!state.showResult && state.selectedAnswer && (
        <div className="text-center mb-4">
          <p className="text-white/50 text-sm">
            {state.answeredCount}/{room.players.length} players answered
          </p>
        </div>
      )}

      {/* Question Card */}
      <div className="card mb-6 animate-slide-up">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-gold text-background font-bold">
            {currentQuestion.category}
          </span>
          <span className={`text-xs px-2 py-1 rounded-full ${
            currentQuestion.difficulty === 'easy'
              ? 'bg-success/20 text-success'
              : currentQuestion.difficulty === 'medium'
              ? 'bg-warning/20 text-warning'
              : 'bg-primary/20 text-primary'
          }`}>
            {currentQuestion.difficulty}
          </span>
        </div>
        <h2 className="text-[22px] font-bold leading-snug">
          {currentQuestion.question}
        </h2>
      </div>

      {/* Answer Options */}
      <div className="grid grid-cols-2 gap-3">
        {currentQuestion.allAnswers.map((answer, index) => (
          <button
            key={`${currentQuestion.id}-${index}`}
            onClick={() => handleAnswer(answer)}
            disabled={!!state.selectedAnswer}
            className={`answer-btn answer-${index % 4} flex flex-col items-start justify-between gap-2 ${getAnswerClass(answer)}`}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d={ANSWER_SHAPES[index % 4]} />
            </svg>
            <span className="leading-tight">{answer}</span>
          </button>
        ))}
      </div>

      {/* Waiting for answer confirmation */}
      {state.selectedAnswer && !state.showResult && (
        <div className="mt-6 text-center">
          <div className="animate-spin text-4xl mb-2">⏳</div>
          <p className="text-white/60">Waiting for other players...</p>
          <p className="text-white/40 text-sm mt-1">
            {state.answeredCount}/{room.players.length} answered
          </p>
        </div>
      )}

      {/* Result Feedback */}
      {state.showResult && roundResults && (
        <div className="mt-6 animate-bounce-in">
          {/* My Result */}
          {state.myResult?.correct ? (
            <div className="card bg-success/10 border-success/30 text-center mb-4">
              <div className="text-4xl mb-2">🎉</div>
              <h3 className="text-xl font-bold text-success">Correct!</h3>
              <p className="text-white/50 text-sm">
                +{state.myResult.points.toFixed(1)} points
                {state.myResult.speedBonus && ' (Speed bonus!)'}
                {state.myResult.streakBonus && ' (Streak bonus!)'}
              </p>
            </div>
          ) : state.selectedAnswer === '__timeout__' ? (
            <div className="card bg-warning/10 border-warning/30 text-center mb-4">
              <div className="text-4xl mb-2">⏰</div>
              <h3 className="text-xl font-bold text-warning">Time&apos;s Up!</h3>
              <p className="text-white/50 text-sm">
                The answer was: {roundResults.correctAnswer}
              </p>
            </div>
          ) : (
            <div className="card bg-primary/10 border-primary/30 text-center mb-4">
              <div className="text-4xl mb-2">😅</div>
              <h3 className="text-xl font-bold text-primary">Not quite!</h3>
              <p className="text-white/50 text-sm">
                The answer was: {roundResults.correctAnswer}
              </p>
            </div>
          )}

          {/* Who got it right */}
          <div className="card bg-white/5 mb-4">
            <h4 className="text-sm font-bold text-white/70 mb-3">Results:</h4>
            <div className="grid grid-cols-2 gap-2">
              {roundResults.answers.map((ans) => (
                <div
                  key={ans.playerId}
                  className={`flex items-center gap-2 text-sm ${ans.correct ? 'text-success' : 'text-white/50'}`}
                >
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                    ans.team === 'red' ? 'bg-team-red/30' : 'bg-team-blue/30'
                  }`}>
                    {ans.correct ? '✓' : '✗'}
                  </span>
                  <span className="truncate">
                    {ans.playerName}
                    {ans.playerId === state.playerId && ' (You)'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Auto-advancing message */}
          <div className="text-center text-white/50 text-sm">
            Next question coming up...
          </div>
        </div>
      )}

      {/* Streak Bonus Popup */}
      {showStreakBonus && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className="text-4xl sm:text-6xl animate-bounce-in text-center">
            <span className="font-display text-gold" style={{ textShadow: '4px 4px 0 #A8401A' }}>🔥 STREAK BONUS! 🔥</span>
          </div>
        </div>
      )}

      {/* Team indicator (only for team mode) */}
      {!isIndividualMode && !isSoloMode && (
        <div className={`fixed bottom-0 left-0 right-0 h-1 ${playerTeam === 'red' ? 'bg-team-red' : 'bg-team-blue'}`} />
      )}
    </main>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-2xl text-white/50">Loading game...</div>
    </div>
  );
}

export default function GamePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent />
    </Suspense>
  );
}
