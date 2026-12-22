import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import OnboardingModal from './components/OnboardingModal';
import Dashboard from './pages/Dashboard';
import DailySession from './pages/DailySession';
import Flashcards from './pages/Flashcards';
import Learn from './pages/Learn';
import Exams from './pages/Exams';
import Analytics from './pages/Analytics';
import CheatSheet from './pages/CheatSheet';
import SpeedMatch from './pages/SpeedMatch';
import Settings from './pages/Settings';
import { useStudy } from './store/useStudyStore';

export default function App() {
  const { state } = useStudy();

  return (
    <>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/session" element={<DailySession />} />
          <Route path="/flashcards" element={<Flashcards />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/exams" element={<Exams />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/cram" element={<CheatSheet />} />
          <Route path="/speed-match" element={<SpeedMatch />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      {!state.preferences.onboardingComplete && <OnboardingModal />}
    </>
  );
}
