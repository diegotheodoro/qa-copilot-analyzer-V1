import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/Layout/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { TestCasesPage } from './pages/TestCasesPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { TraceabilityPage } from './pages/TraceabilityPage';
import { EvidencePage } from './pages/EvidencePage';
import { ROIPage } from './pages/ROIPage';
import { ReportsPage } from './pages/ReportsPage';

export const App: React.FC = () => {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/test-cases" element={<TestCasesPage />} />
        <Route path="/comparison" element={<ComparisonPage />} />
        <Route path="/traceability" element={<TraceabilityPage />} />
        <Route path="/evidence" element={<EvidencePage />} />
        <Route path="/roi" element={<ROIPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
};

export default App;
