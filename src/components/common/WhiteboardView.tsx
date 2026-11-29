import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, ChevronRight, ChevronLeft, Sparkles, CheckCircle2 } from 'lucide-react';
import { speakTeacherVoice, stopTeacherVoice } from '../../services/aiService';

interface WhiteboardViewProps {
  title: string;
  problemStatement: string;
  steps: string[];
  finalAnswer: string;
  explanation: string;
  onComplete?: () => void;
}

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  title,
  problemStatement,
  steps,
  finalAnswer,
  explanation,
  onComplete,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);

  // Read current step using Teacher Voice if enabled
  useEffect(() => {
    if (isPlaying) {
      const stepText = currentStepIndex < steps.length ? steps[currentStepIndex] : `Final answer is ${finalAnswer}. ${explanation}`;
      if (isVoiceEnabled) {
        speakTeacherVoice(stepText, () => {
          // auto advance after brief pause
          if (currentStepIndex < steps.length) {
            setTimeout(() => {
              setCurrentStepIndex((prev) => prev + 1);
            }, 800);
          } else {
            setIsPlaying(false);
            if (onComplete) onComplete();
          }
        });
      } else {
        const timer = setTimeout(() => {
          if (currentStepIndex < steps.length) {
            setCurrentStepIndex((prev) => prev + 1);
          } else {
            setIsPlaying(false);
            if (onComplete) onComplete();
          }
        }, 3200);
        return () => clearTimeout(timer);
      }
    } else {
      stopTeacherVoice();
    }
  }, [isPlaying, currentStepIndex, steps, finalAnswer, explanation, isVoiceEnabled, onComplete]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopTeacherVoice();
    } else {
      if (currentStepIndex >= steps.length) {
        setCurrentStepIndex(0);
      }
      setIsPlaying(true);
    }
  };

  const handleStepForward = () => {
    stopTeacherVoice();
    setIsPlaying(false);
    if (currentStepIndex <= steps.length) {
      const next = currentStepIndex + 1;
      setCurrentStepIndex(next);
      if (isVoiceEnabled) {
        const stepText = next < steps.length ? steps[next] : `Final answer is ${finalAnswer}.`;
        speakTeacherVoice(stepText);
      }
    }
  };

  const handleStepBack = () => {
    stopTeacherVoice();
    setIsPlaying(false);
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    stopTeacherVoice();
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-xl bg-slate-900 text-white my-4">
      {/* Whiteboard Frame Top Bar */}
      <div className="bg-slate-800/90 border-b border-slate-700/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-xs font-semibold text-slate-300 tracking-wide flex items-center gap-1.5 ml-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Waza AI Interactive Whiteboard
          </span>
          <span className="text-xs text-slate-400">· {title}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Narration Toggle */}
          <button
            onClick={() => {
              const next = !isVoiceEnabled;
              setIsVoiceEnabled(next);
              if (!next) stopTeacherVoice();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              isVoiceEnabled
                ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50'
                : 'bg-slate-700/50 text-slate-400 hover:text-slate-200'
            }`}
            title="Authorized Teacher Voice Narration"
          >
            {isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Teacher Voice: {isVoiceEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Board Chalk / Canvas Area */}
      <div className="whiteboard-surface p-6 min-h-[300px] relative font-serif">
        {/* Problem Statement */}
        <div className="mb-6 pb-4 border-b border-slate-700/60 font-sans">
          <div className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider mb-1">Problem to Solve</div>
          <div className="text-base text-slate-100 font-medium leading-relaxed">{problemStatement}</div>
        </div>

        {/* Progressive Mathematical Working */}
        <div className="space-y-4">
          {steps.map((step, idx) => {
            const isRevealed = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;
            return (
              <div
                key={idx}
                className={`transition-all duration-500 transform ${
                  isRevealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
                }`}
              >
                <div
                  className={`p-3 rounded-lg border font-mono text-sm leading-relaxed ${
                    isCurrent
                      ? 'bg-blue-950/60 border-blue-400 text-blue-100 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-300'
                  }`}
                >
                  <span className="text-blue-400 font-bold mr-2 text-xs">Step {idx + 1}:</span>
                  <span className="handwritten-text text-base tracking-wide">{step}</span>
                </div>
              </div>
            );
          })}

          {/* Final Answer Banner */}
          {currentStepIndex >= steps.length && (
            <div className="mt-6 p-4 rounded-xl bg-emerald-950/70 border border-emerald-500/80 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.25)] animate-in fade-in duration-300">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Verified Final Answer
              </div>
              <div className="text-xl font-bold font-mono text-white mb-2">{finalAnswer}</div>
              <div className="text-xs text-emerald-300 font-sans leading-relaxed">{explanation}</div>
            </div>
          )}
        </div>
      </div>

      {/* Whiteboard Controls Footer */}
      <div className="bg-slate-800/90 border-t border-slate-700/80 px-4 py-3 flex items-center justify-between font-sans">
        <div className="text-xs text-slate-400">
          Step <span className="font-mono font-bold text-white">{Math.min(currentStepIndex + 1, steps.length + 1)}</span> of{' '}
          <span className="font-mono">{steps.length + 1}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
            title="Reset Board"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleStepBack}
            disabled={currentStepIndex === 0}
            className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 disabled:opacity-30 transition-colors"
            title="Previous Step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={handleTogglePlay}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md transition-colors"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> {currentStepIndex >= steps.length ? 'Replay Whiteboard' : 'Teach Step-by-Step'}
              </>
            )}
          </button>
          <button
            onClick={handleStepForward}
            disabled={currentStepIndex > steps.length}
            className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 disabled:opacity-30 transition-colors"
            title="Next Step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
