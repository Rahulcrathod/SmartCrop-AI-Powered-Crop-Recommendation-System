import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ShieldCheck,
  CloudSun,
  FlaskConical,
  Brain,
  TrendingUp,
  Bug,
  Droplets,
  Languages,
  ArrowRight,
  PlayCircle,
  Globe,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const steps = [
    {
      title: t('landing.step1Title'),
      desc: t('landing.step1Desc'),
      icon: ShieldCheck,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      title: t('landing.step2Title'),
      desc: t('landing.step2Desc'),
      icon: FlaskConical,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      title: t('landing.step3Title'),
      desc: t('landing.step3Desc'),
      icon: CloudSun,
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: t('landing.step4Title'),
      desc: t('landing.step4Desc'),
      icon: Brain,
      color: 'bg-lime-50 text-lime-700 border-lime-300',
    },
  ];

  const capabilities = [
    { icon: Sprout, title: t('landing.cap1Title'), desc: t('landing.cap1Desc') },
    { icon: TrendingUp, title: t('landing.cap2Title'), desc: t('landing.cap2Desc') },
    { icon: Brain, title: t('landing.cap3Title'), desc: t('landing.cap3Desc') },
    { icon: Bug, title: t('landing.cap4Title'), desc: t('landing.cap4Desc') },
    { icon: Droplets, title: t('landing.cap5Title'), desc: t('landing.cap5Desc') },
    { icon: Languages, title: t('landing.cap6Title'), desc: t('landing.cap6Desc') },
  ];

  const heroMiniHighlights = [
    { icon: Sprout, label: t('landing.heroMini1') },
    { icon: CloudSun, label: t('landing.heroMini2') },
    { icon: TrendingUp, label: t('landing.heroMini3') },
    { icon: Globe, label: t('landing.heroMini4') },
  ];

  return (
    <div className="bg-white">
      {/* Full-Bleed Forest Green Hero Matching Reference Design */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064e2b] via-[#0a5c34] to-[#0d6b3b] text-white">
        {/* Subtle Decorative Leaf / Glow Elements */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-lime-400/10 blur-3xl" />
        <div className="pointer-events-none absolute top-6 right-0 opacity-15">
          <svg width="180" height="180" viewBox="0 0 180 180" fill="none" aria-hidden="true">
            <path d="M160 15C105 22 62 64 56 120C112 114 154 72 160 15Z" fill="#a3e635" />
            <path d="M125 80C82 86 48 118 44 162C88 158 122 124 125 80Z" fill="#4ade80" />
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 lg:pt-14 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#d9f99d] text-[#14532d] text-xs font-extrabold shadow-sm">
                <Sprout className="w-3.5 h-3.5" />
                <span>{t('landing.badge')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                <span>{t('landing.heroTitlePrefix')} </span>
                <span className="relative inline-block text-[#a3e635]">
                  {t('landing.heroTitleHighlight')}
                  <svg
                    className="absolute -bottom-2 left-0 w-full h-3 text-[#a3e635]"
                    viewBox="0 0 200 14"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 10C55 3 145 2 197 8"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-xl">
                {t('landing.heroSubtitle')}
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user?.role === 'farmer' ? (
                  <Link
                    to="/farmer/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#b9f443] hover:bg-[#a3e635] text-[#052e16] font-extrabold text-sm shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                  >
                    <Sprout className="w-4 h-4" />
                    <span>{t('nav.dashboard')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : user?.role === 'admin' ? (
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t('nav.adminDashboard')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#b9f443] hover:bg-[#a3e635] text-[#052e16] font-extrabold text-sm shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                    >
                      <Sprout className="w-4 h-4" />
                      <span>{t('landing.getStarted')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <a
                      href="#features"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById('features')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                    >
                      <PlayCircle className="w-4 h-4 text-[#b9f443]" />
                      <span>{t('landing.exploreFeatures')}</span>
                    </a>
                  </>
                )}
              </div>

              {/* Quick Auth Row on Mobile/Tablet where Header Auth Buttons Collapse */}
              {!user && (
                <div className="flex xl:hidden flex-wrap gap-2 text-xs">
                  <Link
                    to="/login"
                    className="px-3.5 py-1.5 rounded-full bg-emerald-800/80 border border-emerald-500/60 text-white font-semibold"
                  >
                    {t('landing.farmerSignIn')}
                  </Link>
                  <Link
                    to="/admin/login"
                    className="px-3.5 py-1.5 rounded-full bg-slate-900/60 border border-amber-400/50 text-amber-200 font-semibold"
                  >
                    {t('landing.adminPortal')}
                  </Link>
                </div>
              )}

              {/* Bottom Hero 4 Icon Highlights */}
              <div className="border-t border-white/15 pt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {heroMiniHighlights.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="flex flex-col items-start gap-1.5">
                      <Icon className="w-5 h-5 text-lime-300" />
                      <span className="text-[11px] font-medium text-emerald-50/90 leading-snug">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Photo Collage Column */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-3.5 items-stretch">
                <div className="col-span-7">
                  <div className="h-64 sm:h-80 lg:h-[345px] rounded-3xl overflow-hidden border-2 border-white/40 shadow-2xl transform lg:-skew-x-2 hover:skew-x-0 transition duration-300 bg-emerald-950">
                    <img
                      src="/images/hero-sunset-crops.jpg"
                      alt="Lush green agricultural crop rows at sunrise"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="col-span-5 flex flex-col gap-3.5">
                  <div className="h-32 sm:h-[154px] lg:h-[165px] rounded-2xl overflow-hidden border-2 border-white/40 shadow-xl bg-emerald-950">
                    <img
                      src="/images/hero-farmer-tablet.jpg"
                      alt="Indian farmer inspecting crops with digital tablet"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="h-32 sm:h-[154px] lg:h-[165px] rounded-2xl overflow-hidden border-2 border-white/40 shadow-xl bg-emerald-950">
                    <img
                      src="/images/hero-smart-irrigation.jpg"
                      alt="Smart sprinkler irrigation and solar weather sensor in farm field"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Smooth Curved Wave Bottom Edge Matching Mockup */}
        <div className="relative w-full overflow-hidden leading-none -mb-px">
          <svg
            viewBox="0 0 1440 72"
            fill="none"
            preserveAspectRatio="none"
            className="w-full h-10 sm:h-14"
            aria-hidden="true"
          >
            <path d="M0 16C360 66 1080 66 1440 12V72H0V16Z" fill="#a3e635" fillOpacity="0.45" />
            <path d="M0 28C360 72 1080 72 1440 24V72H0V28Z" fill="#ffffff" />
          </svg>
        </div>
      </section>

      {/* Process Overview / How SmartCrop Works Section */}
      <section id="how-it-works" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-lime-100 text-emerald-900 text-xs font-bold">
            {t('landing.processOverview')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t('landing.workflowTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">{t('landing.workflowSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div key={idx} className="relative">
                <div className="h-full bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center space-y-3">
                  <div className={`w-12 h-12 rounded-2xl border mx-auto flex items-center justify-center ${s.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{s.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>

                {idx < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white border border-lime-400 text-emerald-700 items-center justify-center shadow-sm"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Existing 6 Capability Cards */}
      <section id="features" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilities.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-emerald-300 hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{cap.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{cap.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
