import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import FarmerRegisterPage from './pages/FarmerRegisterPage';
import FarmerLoginPage from './pages/FarmerLoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import FarmerDashboardPage from './pages/FarmerDashboardPage';
import SoilInputPage from './pages/SoilInputPage';
import RecommendationResultsPage from './pages/RecommendationResultsPage';
import YieldPredictionPage from './pages/YieldPredictionPage';
import DiseaseDetectionPage from './pages/DiseaseDetectionPage';
import FarmingGuidancePage from './pages/FarmingGuidancePage';
import RecommendationHistoryPage from './pages/RecommendationHistoryPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import WeatherSettingsPage from './pages/WeatherSettingsPage';

export default function App() {
  const [lastResult, setLastResult] = useState(null);

  return (
    <LanguageProvider>
      <NotificationProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/register" element={<FarmerRegisterPage />} />
                <Route path="/login" element={<FarmerLoginPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />

                <Route
                  path="/farmer/dashboard"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <FarmerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/soil-input"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <SoilInputPage onRecommendationComplete={setLastResult} />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/results"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <RecommendationResultsPage lastResult={lastResult} />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/yield"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <YieldPredictionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/disease"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <DiseaseDetectionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/guidance"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <FarmingGuidancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farmer/history"
                  element={
                    <ProtectedRoute allowedRole="farmer">
                      <RecommendationHistoryPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRole="admin">
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/weather-settings"
                  element={
                    <ProtectedRoute allowedRole="admin">
                      <WeatherSettingsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
