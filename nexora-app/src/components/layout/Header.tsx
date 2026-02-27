'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Menu, X, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/' },
  { name: 'Create Stream', href: '/create' },
  { name: 'Templates', href: '/templates' },
  { name: 'Analytics', href: '/analytics' },
  { name: 'Risk', href: '/analytics/risk' },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur shadow-sm">
      <div className="flex h-16 items-center justify-between px-8">

        {/* Left — Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 opacity-100 hover:opacity-90 transition-opacity duration-200"
        >
          <Zap className="h-8 w-8 text-blue-600" />
          <span className="font-semibold text-xl tracking-tight text-gray-900">
            Nexora
          </span>
        </Link>

        {/* Center — Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'relative text-sm font-medium transition-colors duration-200 pb-1',
                  isActive
                    ? 'text-blue-600 after:absolute after:-bottom-[18px] after:left-0 after:w-full after:h-[2px] after:bg-blue-600 after:rounded-full'
                    : 'text-gray-500 hover:text-gray-900'
                )}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Right — Wallet + Mobile Toggle */}
        <div className="flex items-center gap-3">
          {/* Wallet card — desktop */}
          <div className="hidden sm:flex items-center gap-4 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 transition-all duration-200 hover:scale-[1.02]">
            <ConnectButton
              chainStatus="none"
              showBalance={{
                smallScreen: false,
                largeScreen: true,
              }}
              accountStatus={{
                smallScreen: 'avatar',
                largeScreen: 'full',
              }}
            />
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="md:hidden flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition-colors duration-200"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-gray-200 bg-white"
          >
            <div className="px-8 py-5 flex flex-col gap-1">
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'text-sm font-medium px-3 py-2 rounded-lg transition-colors duration-200',
                      isActive
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}

              {/* Wallet — mobile */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <ConnectButton />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
