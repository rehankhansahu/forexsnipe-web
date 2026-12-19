import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { DataProvider } from './context/DataContext';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeShell } from './components/HomeShell';
import { LotCalculatorScreen } from './screens/LotCalculatorScreen';
import { CotScreen } from './screens/CotScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { NewsScreen } from './screens/NewsScreen';
import { SeasonalScreen } from './screens/SeasonalScreen';
import { OpenInterestScreen } from './screens/OpenInterestScreen';
import { SentimentScreen } from './screens/SentimentScreen';

export function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('forexsnipe_splash_seen');
    } catch {
      return true;
    }
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem('forexsnipe_onboarding') !== 'true';
    } catch {
      return false;
    }
  });

  const finishSplash = () => {
    try {
      sessionStorage.setItem('forexsnipe_splash_seen', 'true');
    } catch {}
    setShowSplash(false);
  };

  const finishOnboarding = () => {
    try {
      localStorage.setItem('forexsnipe_onboarding', 'true');
    } catch {}
    setShowOnboarding(false);
  };

  return (
    <ThemeProvider>
      <NotificationProvider>
        <DataProvider>
          {showSplash && <SplashScreen onComplete={finishSplash} />}
          {!showSplash && showOnboarding ? (
            <OnboardingScreen onDone={finishOnboarding} />
          ) : (
            <BrowserRouter>
              <Routes>
                <Route element={<HomeShell />}>
                  <Route path="/" element={<Navigate to="/lot-calculator" replace />} />
                  <Route path="/lot-calculator" element={<LotCalculatorScreen />} />
                  <Route path="/cot" element={<CotScreen />} />
                  <Route path="/calendar" element={<CalendarScreen />} />
                  <Route path="/news" element={<NewsScreen />} />
                  <Route path="/seasonal" element={<SeasonalScreen />} />
                  <Route path="/open-interest" element={<OpenInterestScreen />} />
                  <Route path="/sentiment" element={<SentimentScreen />} />
                  <Route path="*" element={<Navigate to="/lot-calculator" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          )}
        </DataProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}

export default App;
