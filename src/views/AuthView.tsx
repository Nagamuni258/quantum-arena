import React, { useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';

interface AuthViewProps {
  mode: 'login' | 'onboarding';
  onSelectTab: (tab: any) => void;
  onLoginSuccess: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ mode, onSelectTab, onLoginSuccess }) => {
  const { login, register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Onboarding Form State
  const [height, setHeight] = useState('180');
  const [weight, setWeight] = useState('75');
  const [age, setAge] = useState('25');
  const [stepLength, setStepLength] = useState('70');
  const [goalWeight, setGoalWeight] = useState('80');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await login(email, password);
      onLoginSuccess();
    } catch (error: any) {
      setErrorMsg(error.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await register(email, password, email.split('@')[0]);
      // Create profile with onboarding data
      await fetch(`${API_BASE_URL}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('fitai_access_token')}` },
        body: JSON.stringify({
          heightCm: parseInt(height),
          weightKg: parseFloat(weight),
          age: parseInt(age),
          stepLengthCm: parseInt(stepLength),
          goalType: 'muscle_gain',
          goalWeightKg: parseFloat(goalWeight),
        }),
      });
      onLoginSuccess();
    } catch (error: any) {
      setErrorMsg(error.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  if (mode === 'onboarding') {
    return (
      <main className="w-full max-w-md bg-background rounded-3xl neo-convex p-lg md:p-xl flex flex-col gap-xl mx-auto my-6 p-6 animate-in zoom-in-95 duration-300">
        <div className="text-center space-y-sm">
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary tracking-tighter text-3xl font-black">FITNESS FREAK</h1>
          <p className="font-accent-quote text-accent-quote text-primary-container text-2xl" style={{ fontFamily: "'Caveat', cursive" }}>Start your journey</p>
          <p className="font-body-base text-body-base text-on-surface-variant text-xs mt-1">Calibrate your physical avatar for optimal performance mapping.</p>
        </div>

        <form onSubmit={handleOnboardingSubmit} className="space-y-4 flex-grow mt-2">
          {[
            { id: 'signup-email', label: 'Email Address', icon: 'mail', type: 'email', value: email, set: setEmail, auto: 'email', min: undefined },
            { id: 'signup-password', label: 'Password (at least 8 characters)', icon: 'lock', type: 'password', value: password, set: setPassword, auto: 'new-password', min: 8 },
          ].map((field) => (
            <div className="space-y-1" key={field.id}>
              <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor={field.id}>
                <MaterialSymbol icon={field.icon} className="text-primary" />
                {field.label}
              </label>
              <div className="neo-concave rounded-xl h-12 flex items-center px-4">
                <input
                  className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs"
                  id={field.id}
                  type={field.type}
                  autoComplete={field.auto}
                  required
                  minLength={field.min}
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                />
              </div>
            </div>
          ))}

          {/* Height */}
          <div className="space-y-1">
            <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor="height">
              <MaterialSymbol icon="straighten" fill className="text-primary" />
              Height (cm)
            </label>
            <div className="neo-concave rounded-xl h-12 flex items-center px-4">
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs text-right cursor-text"
                id="height"
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </div>
          </div>

          {/* Weight */}
          <div className="space-y-1">
            <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor="weight">
              <MaterialSymbol icon="monitor_weight" fill className="text-primary" />
              Weight (kg)
            </label>
            <div className="neo-concave rounded-xl h-12 flex items-center px-4">
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs text-right cursor-text"
                id="weight"
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
          </div>

          {/* Age */}
          <div className="space-y-1">
            <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor="age">
              <MaterialSymbol icon="calendar_today" fill className="text-primary" />
              Age
            </label>
            <div className="neo-concave rounded-xl h-12 flex items-center px-4">
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs text-right cursor-text"
                id="age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
          </div>

          {/* Step Length */}
          <div className="space-y-1">
            <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor="step">
              <MaterialSymbol icon="directions_walk" fill className="text-primary" />
              Step Length (cm)
            </label>
            <div className="neo-concave rounded-xl h-12 flex items-center px-4">
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs text-right cursor-text"
                id="step"
                type="number"
                value={stepLength}
                onChange={(e) => setStepLength(e.target.value)}
              />
            </div>
          </div>

          {/* Goal Weight */}
          <div className="space-y-1">
            <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold" htmlFor="goal">
              <MaterialSymbol icon="flag" fill className="text-secondary" />
              Goal Weight (kg)
            </label>
            <div className="neo-concave rounded-xl h-12 flex items-center px-4">
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs text-right cursor-text"
                id="goal"
                type="number"
                value={goalWeight}
                onChange={(e) => setGoalWeight(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 rounded-2xl neo-button-primary text-white font-headline-md text-base font-bold active:scale-95 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Creating Account...' : (
                <>
                  Let's Go
                  <MaterialSymbol icon="arrow_forward" />
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <p className="text-xs text-red-400 text-center font-bold">{errorMsg}</p>
        )}

        <div className="text-center pt-1">
          <button
            onClick={() => onSelectTab('login')}
            className="text-xs font-bold text-primary hover:underline"
          >
            Already have an account? Sign In
          </button>
        </div>
      </main>
    );
  }

  // Default Login Screen
  return (
    <main className="w-full max-w-md bg-background rounded-3xl neo-convex p-lg md:p-xl flex flex-col gap-xl mx-auto my-10 p-6 animate-in zoom-in-95 duration-300">
      <div className="text-center space-y-sm">
        <div className="w-16 h-16 rounded-full neo-concave flex items-center justify-center text-primary mx-auto mb-2">
          <MaterialSymbol icon="fitness_center" fill className="text-3xl" />
        </div>
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary tracking-tighter text-3xl font-black">FITNESS FREAK</h1>
        <p className="font-accent-quote text-accent-quote text-primary-container text-2xl" style={{ fontFamily: "'Caveat', cursive" }}>Welcome back</p>
        <p className="font-body-base text-body-base text-on-surface-variant text-xs">Ready for your gainz? Sign in to access your avatar console.</p>
      </div>

      <form onSubmit={handleLoginSubmit} className="space-y-4 flex-grow mt-2">
        <div className="space-y-1">
          <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold">
            <MaterialSymbol icon="mail" className="text-primary" />
            Email Address
          </label>
          <div className="neo-concave rounded-xl h-12 flex items-center px-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="font-title-sm text-title-sm text-on-surface flex items-center gap-2 text-xs font-bold">
            <MaterialSymbol icon="lock" className="text-primary" />
            Password
          </label>
          <div className="neo-concave rounded-xl h-12 flex items-center px-4">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent border-none focus:ring-0 text-on-surface font-body-bold text-xs"
            />
          </div>
        </div>

         <div className="pt-4">
           <button
             type="submit"
             disabled={isLoading}
             className="w-full h-14 rounded-2xl neo-button-primary text-white font-headline-md text-base font-bold active:scale-95 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
           >
             {isLoading ? 'Signing In...' : 'Login to Account'}
             <MaterialSymbol icon="login" />
           </button>
         </div>

        {errorMsg && (
          <p className="text-xs text-red-400 text-center font-bold">{errorMsg}</p>
        )}
      </form>

      <div className="text-center pt-2">
        <button
          onClick={() => onSelectTab('onboarding')}
          className="text-xs font-bold text-primary hover:underline"
        >
          Don't have an account? Sign up & calibrate profile
        </button>
      </div>
    </main>
  );
};
