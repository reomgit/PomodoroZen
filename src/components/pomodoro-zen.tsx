"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Synth } from 'tone';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, Pause, RotateCcw } from 'lucide-react';
import { CircularProgress } from './circular-progress';
import { useToast } from '@/hooks/use-toast';

export function PomodoroZen() {
  const [workMinutes, setWorkMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  
  const [secondsLeft, setSecondsLeft] = useState(workMinutes * 60);
  const [isActive, setIsActive] = useState(false);

  const audioRef = useRef<Synth | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Dynamically import Tone.js only on the client side
    import('tone').then(Tone => {
      audioRef.current = new Tone.Synth().toDestination();
    });
  }, []);

  const switchMode = useCallback(() => {
    audioRef.current?.triggerAttackRelease("C5", "0.5s");
    setIsActive(false);

    if (mode === 'work') {
      const newSessionsCompleted = sessionsCompleted + 1;
      setSessionsCompleted(newSessionsCompleted);
      setMode('break');
      setSecondsLeft(breakMinutes * 60);
      toast({
        title: "Good work!",
        description: "Time for a short break.",
      });
    } else {
      setMode('work');
      setSecondsLeft(workMinutes * 60);
      toast({
        title: "Break's over!",
        description: "Let's get back to it.",
      });
    }
  }, [mode, sessionsCompleted, workMinutes, breakMinutes, toast]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isActive && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft(s => s - 1);
      }, 1000);
    } else if (isActive && secondsLeft === 0) {
      switchMode();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, secondsLeft, switchMode]);

  useEffect(() => {
    if (!isActive) {
      setSecondsLeft(mode === 'work' ? workMinutes * 60 : breakMinutes * 60);
    }
  }, [workMinutes, breakMinutes, mode, isActive]);

  const handleStartPause = () => {
    setIsActive(prev => !prev);
  };

  const handleReset = () => {
    setIsActive(false);
    setMode('work');
    setSecondsLeft(workMinutes * 60);
    setSessionsCompleted(0);
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const totalSeconds = (mode === 'work' ? workMinutes : breakMinutes) * 60;
  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;
  
  const handleWorkDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.valueAsNumber;
    if (value > 0 && value <= 120) setWorkMinutes(value);
  }

  const handleBreakDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.valueAsNumber;
    if (value > 0 && value <= 60) setBreakMinutes(value);
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-4 font-body transition-colors duration-300">
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold">PomodoroZen</h1>
        <p className="text-muted-foreground mt-2 text-lg">A calm space to focus and be productive.</p>
      </div>
      
      <Card className="w-full max-w-sm sm:max-w-md shadow-2xl bg-card rounded-2xl animate-fade-in-up">
        <CardContent className="p-0">
          <Tabs defaultValue="timer" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-t-2xl rounded-b-none">
              <TabsTrigger value="timer">Timer</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="timer">
              <div className="flex flex-col items-center justify-center p-6 sm:p-8 space-y-6">
                <div className="relative w-[240px] h-[240px] sm:w-[280px] sm:h-[280px]">
                  <CircularProgress progress={progress} size={280} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl sm:text-6xl font-bold text-foreground font-mono tracking-tighter">{formattedTime}</span>
                    <span className="text-sm uppercase tracking-widest text-muted-foreground mt-2">{mode} session</span>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <Button onClick={handleStartPause} size="lg" className="w-36 h-12 text-lg rounded-full shadow-lg">
                    {isActive ? <Pause className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
                    {isActive ? 'Pause' : 'Start'}
                  </Button>
                  <Button onClick={handleReset} size="icon" variant="outline" className="h-12 w-12 rounded-full shadow-lg">
                    <RotateCcw className="h-6 w-6" />
                  </Button>
                </div>
                <div className="pt-4 text-center">
                  <p className="text-muted-foreground">Completed Sessions: <span className="font-bold text-foreground text-lg">{sessionsCompleted}</span></p>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="settings">
              <div className="p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="work-duration">Work Duration (minutes)</Label>
                  <Input id="work-duration" type="number" value={workMinutes} onChange={handleWorkDurationChange} min="1" max="120" className="text-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="break-duration">Break Duration (minutes)</Label>
                  <Input id="break-duration" type="number" value={breakMinutes} onChange={handleBreakDurationChange} min="1" max="60" className="text-lg" />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <footer className="mt-8 text-sm text-muted-foreground">
        <p>Built with focus and lavender.</p>
      </footer>
    </main>
  );
}
