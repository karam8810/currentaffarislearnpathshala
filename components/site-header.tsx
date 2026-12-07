
'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X, Search } from 'lucide-react';

const navigation = [
  { name: 'Today', href: '/' },
  { name: 'National', href: '/?category=National' },
  { name: 'International', href: '/?category=International' },
  { name: 'Banking', href: '/?category=Banking' },
  { name: 'Quiz', href: '/quiz' },
];

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!search.trim()) return;

    window.location.href = `/?search=${encodeURIComponent(search.trim())}`;
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white">

      {/* Announcement Bar */}
      <div className="h-[18px] overflow-hidden border-b border-[#e1eee5] bg-[#eff8f0]">
        <p className="mx-auto max-w-7xl px-4 text-center text-[9px] font-bold uppercase tracking-[3px] text-[#47695b]">
          Daily Current Affairs for India's Next Generation of Achievers
        </p>
      </div>

      {/* Main Header */}
      <div className="border-b border-[#e5ece7]">
        <div className="mx-auto flex h-[90px] max-w-[1440px] items-center justify-between gap-6 px-5 lg:px-8">

          {/* Actual LearnPathShala Logo */}
          <Link
            href="/"
            className="relative flex h-[65px] w-[260px] shrink-0 items-center"
            onClick={() => setMenuOpen(false)}
          >
            <Image
              src="/learnpathshalalogo.png"
              alt="LearnPathShala - Learn. Prepare. Lead."
              width={520}
              height={130}
              priority
              className="h-full w-full object-contain object-left"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 xl:flex">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="whitespace-nowrap text-[15px] font-semibold text-[#65766d] transition-colors hover:text-[#176d5b]"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Search and Editorial Desk */}
          <div className="hidden items-center gap-3 lg:flex">

            <form
              onSubmit={handleSearch}
              className="flex h-[52px] w-[270px] items-center gap-3 rounded-[15px] border border-[#dce8df] bg-[#fcfefd] px-4 transition focus-within:border-[#176d5b]"
            >
              <Search size={19} className="shrink-0 text-[#81968a]" />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search current affairs"
                className="w-full bg-transparent text-[14px] text-[#263c32] outline-none placeholder:text-[#a2b1a8]"
              />
            </form>

            <Link
              href="/admin"
              className="flex h-[49px] items-center justify-center whitespace-nowrap rounded-[15px] bg-[#10251f] px-5 text-[14px] font-bold text-white transition hover:bg-[#176d5b]"
            >
              Editorial desk
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="rounded-xl p-2 text-[#173b30] hover:bg-[#eff8f0] lg:hidden"
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-b border-[#e5ece7] bg-white px-5 py-5 shadow-lg lg:hidden">

          <form
            onSubmit={handleSearch}
            className="mb-4 flex h-12 items-center gap-3 rounded-xl border border-[#dce8df] px-4"
          >
            <Search size={19} className="text-[#81968a]" />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search current affairs"
              className="w-full bg-transparent text-sm outline-none"
            />
          </form>

          <nav className="flex flex-col gap-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-[#52665b] transition hover:bg-[#eff8f0] hover:text-[#176d5b]"
              >
                {item.name}
              </Link>
            ))}

            <Link
              href="/admin"
              onClick={() => setMenuOpen(false)}
              className="mt-3 rounded-xl bg-[#10251f] px-4 py-3 text-center text-sm font-bold text-white"
            >
              Editorial desk
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
