
import Image from 'next/image';
import Link from 'next/link';
import {
  BookOpen,
  ClipboardCheck,
  Layers,
  Newspaper,
  FileText,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Youtube,
  ArrowUpRight,
} from 'lucide-react';

const platformLinks = [
  { name: 'Courses', href: 'https://learnpathshala.com/courses', icon: BookOpen },
  { name: 'Mock Tests', href: 'https://learnpathshala.com/mock-tests', icon: ClipboardCheck },
  { name: 'Test Series', href: 'https://learnpathshala.com/test-series', icon: Layers },
  { name: 'Current Affairs', href: 'https://current.learnpathshala.com', icon: Newspaper },
  { name: 'Previous Year Papers', href: 'https://learnpathshala.com/previous-year-papers', icon: FileText },
];

const companyLinks = [
  { name: 'About Us', href: 'https://learnpathshala.com/about' },
  { name: 'Contact Us', href: 'https://learnpathshala.com/contact' },
  { name: 'Blog', href: 'https://learnpathshala.com/blog' },
];

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#06234f] text-white">

      {/* Top Border */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#f2b544] via-[#2e8bdc] to-[#f2b544]" />

      <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-16 lg:px-8">

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">

          {/* Brand Section */}
          <div className="lg:col-span-5">

            <Link
              href="https://learnpathshala.com"
              className="mb-7 inline-flex items-center rounded-2xl bg-white p-3"
            >
              <Image
                src="/learnpathshalalogo.png"
                alt="LearnPathshala Logo"
                width={95}
                height={95}
                className="h-20 w-20 object-contain"
              />
            </Link>

            <p className="max-w-[570px] text-[16px] leading-8 text-blue-100">
              LearnPathshala is a learning and exam preparation platform
              designed to bring courses, mock tests, test series, current
              affairs and previous year question papers together in one place.
            </p>

            {/* Feature Cards */}
            <div className="mt-7 grid grid-cols-2 gap-3">

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 transition hover:bg-white/[0.10]">
                <BookOpen className="mb-4 text-[#f5b83d]" size={25} />
                <h3 className="font-bold text-white">Courses</h3>
                <p className="mt-1 text-sm text-blue-200">
                  Build strong concepts
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 transition hover:bg-white/[0.10]">
                <ClipboardCheck className="mb-4 text-[#f5b83d]" size={25} />
                <h3 className="font-bold text-white">Mock Tests</h3>
                <p className="mt-1 text-sm text-blue-200">
                  Practice your preparation
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 transition hover:bg-white/[0.10]">
                <Newspaper className="mb-4 text-[#f5b83d]" size={25} />
                <h3 className="font-bold text-white">Current Affairs</h3>
                <p className="mt-1 text-sm text-blue-200">
                  Stay exam ready
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 transition hover:bg-white/[0.10]">
                <FileText className="mb-4 text-[#f5b83d]" size={25} />
                <h3 className="font-bold text-white">Previous Papers</h3>
                <p className="mt-1 text-sm text-blue-200">
                  Practice real questions
                </p>
              </div>

            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-7 text-[16px] font-extrabold uppercase tracking-wide text-white">
              Platform
            </h3>

            <div className="mb-6 h-[3px] w-10 bg-[#f5b83d]" />

            <ul className="space-y-5">
              {platformLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className="group flex items-center gap-3 text-[15px] text-blue-100 transition hover:text-[#f5b83d]"
                    >
                      <Icon size={19} className="shrink-0 text-blue-300 group-hover:text-[#f5b83d]" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Company Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-7 text-[16px] font-extrabold uppercase tracking-wide text-white">
              Company
            </h3>

            <div className="mb-6 h-[3px] w-10 bg-[#f5b83d]" />

            <ul className="space-y-5">
              {companyLinks.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 text-[15px] text-blue-100 transition hover:text-[#f5b83d]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#f5b83d]/60" />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Trust Card */}
            <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.05] p-5">
              <ShieldCheck size={25} className="mb-3 text-[#f5b83d]" />
              <p className="text-sm leading-6 text-blue-200">
                LearnPathshala is built to provide a simple and organized
                learning experience.
              </p>
            </div>
          </div>

          {/* Contact Section */}
          <div className="lg:col-span-3">
            <h3 className="mb-7 text-[16px] font-extrabold uppercase tracking-wide text-white">
              Get In Touch
            </h3>

            <div className="mb-6 h-[3px] w-10 bg-[#f5b83d]" />

            <div className="space-y-6">

              {/* Email */}
              <a
                href="mailto:supportlearnpathshala@gmail.com"
                className="group flex gap-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] text-[#f5b83d] transition group-hover:bg-white/[0.15]">
                  <Mail size={21} />
                </div>

                <div>
                  <p className="text-sm text-blue-300">Email</p>
                  <p className="mt-1 break-all text-[15px] font-semibold text-white group-hover:text-[#f5b83d]">
                    supportlearnpathshala@gmail.com
                  </p>
                </div>
              </a>

              {/* Phone */}
              <a
                href="tel:+918810524651"
                className="group flex gap-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] text-[#f5b83d] transition group-hover:bg-white/[0.15]">
                  <Phone size={21} />
                </div>

                <div>
                  <p className="text-sm text-blue-300">Phone</p>
                  <p className="mt-1 text-[15px] font-semibold text-white group-hover:text-[#f5b83d]">
                    +91 8810524651, 95821 39182
                  </p>
                </div>
              </a>

              {/* Location */}
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] text-[#f5b83d]">
                  <MapPin size={21} />
                </div>

                <div>
                  <p className="text-sm text-blue-300">Location</p>
                  <p className="mt-1 text-[15px] leading-7 text-white">
                    A-309, 2nd Floor Landmark Vijay Vihar Petrol Pump &amp;
                    Mount Abu Junior School Sector-4, Rohini, Delhi-85
                  </p>
                </div>
              </div>

            </div>

            {/* Social Links */}
            <div className="mt-8">
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wide text-blue-300">
                Follow LearnPathshala
              </h4>

              <div className="flex gap-3">
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-blue-100 transition hover:bg-[#1877F2] hover:text-white"
                >
                  <Facebook size={21} />
                </a>

                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-blue-100 transition hover:bg-pink-600 hover:text-white"
                >
                  <Instagram size={21} />
                </a>

                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-blue-100 transition hover:bg-red-600 hover:text-white"
                >
                  <Youtube size={21} />
                </a>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-14 border-t border-white/10 pt-7">
          <div className="flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left">

            <p className="text-sm text-blue-200">
              © {new Date().getFullYear()} LearnPathshala. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link
                href="https://learnpathshala.com/privacy-policy"
                className="text-sm text-blue-200 transition hover:text-[#f5b83d]"
              >
                Privacy Policy
              </Link>

              <Link
                href="https://learnpathshala.com/terms-and-conditions"
                className="text-sm text-blue-200 transition hover:text-[#f5b83d]"
              >
                Terms &amp; Conditions
              </Link>

              <Link
                href="https://learnpathshala.com/disclaimer"
                className="text-sm text-blue-200 transition hover:text-[#f5b83d]"
              >
                Disclaimer
              </Link>

              <Link
                href="https://learnpathshala.com/refund-cancellation"
                className="text-sm text-blue-200 transition hover:text-[#f5b83d]"
              >
                Refund Policy
              </Link>
            </div>

          </div>
        </div>

      </div>
    </footer>
  );
}
