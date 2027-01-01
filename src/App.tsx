import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';

const Home = lazy(() => import('./pages/Home'));
const BotDraft = lazy(() => import('./pages/BotDraft'));
const MultiplayerLobby = lazy(() => import('./pages/MultiplayerLobby'));
const MultiplayerDraft = lazy(() => import('./pages/MultiplayerDraft'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const CutscenesPage = lazy(() => import('./pages/Cutscenes'));
const ClashDuelPreview = lazy(() => import('./pages/ClashDuelPreview'));

import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingTransition } from './components/LandingTransition';
import { ToastProvider } from './components/Toast';
import { getLoadedLocalDraft, loadLocalDraft } from './utils/pageTransition';

const LazyLocalDraft = lazy(loadLocalDraft);

/** Uses the already loaded /play chunk when Home warmed it; otherwise suspends as before. */
function LocalDraftPage() {
  const Loaded = getLoadedLocalDraft();
  return Loaded ? <Loaded /> : <LazyLocalDraft />;
}

function PageSuspense({ children }: { children: React.ReactNode }) {
  // Plain dark cover while a route chunk loads: no spinner or animated fallback.
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505]" aria-hidden="true" />}>
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Router>
          {/* Fallback title — pages render their own <title> (React 19 hoists
              them to <head>, latest mounted wins); this always-mounted one keeps
              the tab from showing the bare URL on branches without one. */}
          <title>JJK Stat Clash</title>
          <Routes>
            <Route
              path="/"
              element={
                <PageSuspense>
                  <Home />
                </PageSuspense>
              }
            />
            <Route
              path="/play"
              element={
                <PageSuspense>
                  <LocalDraftPage />
                </PageSuspense>
              }
            />
            <Route
              path="/play/local"
              element={
                <PageSuspense>
                  <LocalDraftPage />
                </PageSuspense>
              }
            />
            <Route
              path="/play/bot"
              element={
                <PageSuspense>
                  <BotDraft />
                </PageSuspense>
              }
            />
            <Route
              path="/play/multiplayer"
              element={
                <PageSuspense>
                  <MultiplayerLobby />
                </PageSuspense>
              }
            />
            <Route
              path="/play/multiplayer/draft/:roomId"
              element={
                <PageSuspense>
                  <MultiplayerDraft />
                </PageSuspense>
              }
            />
            <Route
              path="/leaderboard"
              element={
                <PageSuspense>
                  <Leaderboard />
                </PageSuspense>
              }
            />
            <Route
              path="/cutscenes"
              element={
                <PageSuspense>
                  <CutscenesPage />
                </PageSuspense>
              }
            />
            <Route
              path="/clash-duel"
              element={
                <PageSuspense>
                  <ClashDuelPreview />
                </PageSuspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <LandingTransition />
          <Analytics />
        </Router>
      </ToastProvider>
    </ErrorBoundary>
  );
}
