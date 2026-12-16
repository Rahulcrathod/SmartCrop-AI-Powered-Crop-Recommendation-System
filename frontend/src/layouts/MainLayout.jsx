import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Menu,
  X,
  Globe,
  LogOut,
  LayoutDashboard,
  FlaskConical,
  TrendingUp,
  Bug,
  Droplets,
  History,
  ShieldCheck,
  CloudSun,
  Compass,
  UserPlus,
  LogIn,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isLanding = location.pathname === '/';
  const isGuest = !user;

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, location.hash]);

  const handleHomeClick = (e) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      if (location.hash) {
        navigate('/', { replace: true });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSectionClick = (e, sectionId) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === '/') {
      navigate(`/#${sectionId}`, { replace: true });
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const farmerLinks = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/farmer/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/farmer/soil-input', label: t('nav.soilInput'), icon: FlaskConical },
    { to: '/farmer/results', label: t('nav.results'), icon: Compass },
    { to: '/farmer/yield', label: t('nav.yield'), icon: TrendingUp },
    { to: '/farmer/disease', label: t('nav.disease'), icon: Bug },
    { to: '/farmer/guidance', label: t('nav.guidance'), icon: Droplets },
    { to: '/farmer/history', label: t('nav.history'), icon: History },
  ];

  const adminLinks = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/admin/dashboard', label: t('nav.adminDashboard'), icon: ShieldCheck },
    { to: '/admin/weather-settings', label: t('nav.weatherSettings'), icon: CloudSun },
  ];

  const guestLinks = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/login', label: t('nav.farmerLogin'), icon: LogIn },
    { to: '/register', label: t('nav.farmerRegister'), icon: UserPlus },
    { to: '/admin/login', label: t('nav.adminLogin'), icon: ShieldCheck },
  ];

  const navLinks = user?.role === 'admin' ? adminLinks : user?.role === 'farmer' ? farmerLinks : guestLinks;

  const isHomeActive = location.pathname === '/' && !location.hash;
  const isHowItWorksActive = location.pathname === '/' && location.hash === '#how-it-works';
  const isFeaturesActive = location.pathname === '/' && location.hash === '#features';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/60 via-white to-emerald-50/40">
      {isGuest ? (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-sm transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link
              to="/"
              onClick={handleHomeClick}
              className="flex items-center gap-2.5 flex-shrink-0 transition-transform duration-200 hover:scale-[1.02] active:scale-95"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-800 text-lime-300 flex items-center justify-center shadow-sm">
                <Sprout className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg text-slate-900 tracking-tight">{t('appName')}</span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Link
                to="/"
                onClick={handleHomeClick}
                className={`px-3.5 py-1.5 rounded-lg transition-all duration-200 active:scale-95 ${
                  isHomeActive
                    ? 'bg-lime-100 text-emerald-950 font-bold shadow-sm'
                    : 'hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {t('nav.home')}
              </Link>
              <a
                href="/#how-it-works"
                onClick={(e) => handleSectionClick(e, 'how-it-works')}
                className={`px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95 ${
                  isHowItWorksActive
                    ? 'bg-lime-100 text-emerald-950 font-bold shadow-sm'
                    : 'hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {t('landing.howItWorksNav')}
              </a>
              <a
                href="/#features"
                onClick={(e) => handleSectionClick(e, 'features')}
                className={`px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95 ${
                  isFeaturesActive
                    ? 'bg-lime-100 text-emerald-950 font-bold shadow-sm'
                    : 'hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {t('landing.featuresNav')}
              </a>
            </nav>

            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1.5 transition-colors duration-200 hover:border-emerald-300">
                <Globe className="w-3.5 h-3.5 text-emerald-700" />
                <select
                  aria-label={t('common.language')}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code} className="text-slate-900">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden xl:flex items-center gap-2">
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 active:scale-95 whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950 shadow-sm'
                        : 'border-emerald-300 text-emerald-900 hover:bg-emerald-50'
                    }`
                  }
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t('nav.farmerLogin')}</span>
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-950 text-lime-300 ring-2 ring-lime-400'
                        : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                    }`
                  }
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t('nav.farmerRegister')}</span>
                </NavLink>
                <NavLink
                  to="/admin/login"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 active:scale-95 whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-900 border-slate-900 text-amber-300 shadow-sm'
                        : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`
                  }
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t('nav.adminLogin')}</span>
                </NavLink>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="xl:hidden p-2 rounded-lg hover:bg-emerald-50 text-slate-700 transition-colors duration-200 active:scale-95"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="xl:hidden border-t border-emerald-100 bg-white px-4 py-3 space-y-1.5 shadow-md animate-page-enter">
              {guestLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={item.to === '/' ? handleHomeClick : () => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                        isActive ? 'bg-lime-100 text-emerald-950 font-bold' : 'text-slate-700 hover:bg-emerald-50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <a
                href="/#how-it-works"
                onClick={(e) => handleSectionClick(e, 'how-it-works')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 transition-all duration-200"
              >
                <Compass className="w-4 h-4" />
                <span>{t('landing.howItWorksNav')}</span>
              </a>
              <a
                href="/#features"
                onClick={(e) => handleSectionClick(e, 'features')}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 transition-all duration-200"
              >
                <Sprout className="w-4 h-4" />
                <span>{t('landing.featuresNav')}</span>
              </a>
            </div>
          )}
        </header>
      ) : (
        <header className="sticky top-0 z-40 bg-emerald-950 text-white border-b border-emerald-800 shadow-md transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link
              to="/"
              onClick={handleHomeClick}
              className="flex items-center gap-2.5 flex-shrink-0 transition-transform duration-200 hover:scale-[1.02] active:scale-95"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-emerald-950 flex items-center justify-center shadow">
                <Sprout className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-base leading-tight tracking-tight">{t('appName')}</div>
                <div className="text-[10px] text-emerald-300 hidden 2xl:block">{t('appTagline')}</div>
              </div>
            </Link>

            <nav className="hidden xl:flex items-center gap-0.5 flex-wrap">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={item.to === '/' ? handleHomeClick : undefined}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 active:scale-95 whitespace-nowrap ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-emerald-100/90 hover:bg-emerald-900 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="flex items-center gap-1.5 bg-emerald-900 border border-emerald-700 rounded-lg px-2 py-1 transition-colors duration-200 hover:border-emerald-500">
                <Globe className="w-3.5 h-3.5 text-emerald-300" />
                <select
                  aria-label={t('common.language')}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code} className="text-slate-900">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              {user && (
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-800 text-emerald-100 font-semibold max-w-[150px] truncate">
                    {user.name} ({user.role})
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-xs font-semibold text-white transition-all duration-200 active:scale-95"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="xl:hidden p-2 rounded-lg hover:bg-emerald-900 text-emerald-100 transition-colors duration-200 active:scale-95"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="xl:hidden border-t border-emerald-800 bg-emerald-950 px-4 py-3 space-y-1.5 animate-page-enter">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={item.to === '/' ? handleHomeClick : () => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                        isActive ? 'bg-emerald-600 text-white' : 'text-emerald-100 hover:bg-emerald-900'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold bg-red-600/90 text-white transition-all duration-200 active:scale-95"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('nav.logout')} ({user.name})</span>
                </button>
              )}
            </div>
          )}
        </header>
      )}

      <main className={isLanding ? 'flex-1 w-full' : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8'}>
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-emerald-100 bg-white py-5 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{t('appName')} – {t('appTagline')}</span>
          <span>{t('landing.footerSummary')}</span>
        </div>
      </footer>
    </div>
  );
}
