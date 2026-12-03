'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, UserCheck, Activity, LogOut, Bot, Sparkles } from 'lucide-react';
import { DEMO_ACCOUNTS, api } from '../lib/api';
import { signOutSupabase } from '../lib/supabase';

export default function Navbar() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('ehr_user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleQuickLogin = async (acc: typeof DEMO_ACCOUNTS[0]) => {
    try {
      setLoadingRole(acc.role);
      const res = await api.post('/auth/login', {
        email: acc.email,
        password: acc.pass,
      });
      localStorage.setItem('ehr_token', res.data.accessToken);
      localStorage.setItem('ehr_user', JSON.stringify(res.data.user));
      setCurrentUser(res.data.user);
      router.push(acc.path);
    } catch (err: any) {
      alert(`Login failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoadingRole(null);
    }
  };

  const handleLogout = async () => {
    await signOutSupabase();
    localStorage.removeItem('ehr_token');
    localStorage.removeItem('ehr_user');
    setCurrentUser(null);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-sky-400 to-indigo-300 bg-clip-text text-transparent">
                AegisHealth
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs text-sky-400 bg-sky-950 border border-sky-800 px-2 py-0.5 rounded-full font-mono">
                Hyperledger Fabric v2.5
              </span>
            </div>
          </Link>

          {/* Quick Persona Switcher for Demonstrations */}
          <div className="hidden xl:flex items-center space-x-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <span className="text-xs text-slate-400 px-2 font-medium">Demo Persona:</span>
            {DEMO_ACCOUNTS.map((acc) => {
              const isActive = currentUser?.role === acc.role;
              return (
                <button
                  key={acc.role}
                  onClick={() => handleQuickLogin(acc)}
                  disabled={loadingRole === acc.role}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                    isActive
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                  }`}
                >
                  {loadingRole === acc.role ? 'Switching...' : acc.label.split(' ')[0]}
                </button>
              );
            })}
          </div>

          {/* Nav Links: AI Assistant & Status */}
          <div className="flex items-center space-x-3">
            {/* Unified AI Assistant Link */}
            <Link
              href="/ai"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500/10 to-indigo-500/10 border border-sky-500/30 hover:border-sky-400 text-sky-300 hover:text-white text-xs font-semibold transition-all group"
            >
              <Bot className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
              <span>AI Assistant</span>
              <span className="text-[9px] bg-sky-500/20 text-sky-300 px-1.5 py-0.2 rounded font-mono">
                RAG
              </span>
            </Link>

            <div className="hidden md:flex items-center space-x-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded-full">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              <span>Ledger Committed</span>
            </div>

            {currentUser ? (
              <div className="flex items-center space-x-2">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-semibold text-slate-200">{currentUser.fullName}</div>
                  <div className="text-[10px] text-sky-400 font-mono capitalize">{currentUser.role.toLowerCase()}</div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-white px-3.5 py-1.5 rounded-lg transition-all shadow-md shadow-sky-500/20"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
