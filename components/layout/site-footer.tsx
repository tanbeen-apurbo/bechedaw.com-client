"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, Mail, MapPin } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";
import { BrandLogo } from "./brand-logo";

const FALLBACK_CATEGORIES = [
  { name: "Mobile Phones", slug: "mobile-phones" },
  { name: "Laptops & Computers", slug: "laptops-computers" },
  { name: "Electronics", slug: "electronics" },
  { name: "Vehicles", slug: "vehicles" },
  { name: "Furniture & Home", slug: "furniture-home" },
  { name: "Fashion & Beauty", slug: "fashion-beauty" },
];

const QUICK_LINKS = [
  { href: "/listings", label: "Browse listings" },
  { href: "/become-seller", label: "Become a seller" },
  { href: "/about", label: "About Bechedaw" },
  { href: "/contact", label: "Contact & support" },
  { href: "/terms", label: "Terms & demo notice" },
];

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4v2.2H7.7v3h2.6V21h3.2Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M17.7 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.2 21H2.1l7.3-8.4L1.6 3h6.4l4.4 5.8L17.7 3Zm-1.1 16.2h1.7L7.1 4.7H5.3l11.3 14.5Z" />
    </svg>
  );
}

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z" />
    </svg>
  );
}

const SOCIALS = [
  { label: "Bechedaw on Facebook", icon: FacebookIcon, href: "https://www.facebook.com" },
  { label: "Bechedaw on Instagram", icon: InstagramIcon, href: "https://www.instagram.com" },
  { label: "Bechedaw on X", icon: XIcon, href: "https://x.com" },
  { label: "Bechedaw on YouTube", icon: YoutubeIcon, href: "https://www.youtube.com" },
];

export function SiteFooter() {
  const { success, error } = useToast();
  const [categories, setCategories] = useState<Array<{ name: string; slug: string }>>(FALLBACK_CATEGORIES);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get<Category[]>("/categories/popular?limit=6")
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setCategories(data.map((category) => ({ name: category.name, slug: category.slug })));
        }
      })
      .catch(() => {
        // Keep the static fallback list when the API is unreachable.
      });
    return () => {
      active = false;
    };
  }, []);

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFormError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await api.post("/newsletter", { email: value });
      setSubscribed(value);
      setEmail("");
      success("You're subscribed to Bechedaw.com updates.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not subscribe right now.");
      setFormError(message);
      error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative mt-20 overflow-hidden bg-brand-deep text-white">
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sun/15 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-brand/40 blur-3xl" aria-hidden="true" />

      <div className="container-page relative py-14 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <BrandLogo light />
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
              Bechedaw.com is a community buy &amp; sell marketplace for Bangladesh — discover great finds from
              local sellers, pay securely through Stripe Checkout, and turn the things you no longer need into
              someone else&apos;s next favourite.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {SOCIALS.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-sun/50 hover:bg-white/10 hover:text-sun"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4 lg:gap-10">
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-sun">Explore</h3>
              <ul className="mt-4 space-y-2.5">
                {QUICK_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-white/75 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-sun">Categories</h3>
              <ul className="mt-4 space-y-2.5">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <Link
                      href={`/listings?category=${encodeURIComponent(category.slug)}`}
                      className="text-sm text-white/75 transition hover:text-white"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-sun">Stay in the loop</h3>
            <p className="mt-4 text-sm leading-6 text-white/70">
              Get a short monthly email with fresh finds, seller tips and community highlights. No spam, unsubscribe
              any time.
            </p>
            <form onSubmit={(event) => void subscribe(event)} className="mt-4" noValidate>
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" aria-hidden="true" />
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setFormError(null);
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    aria-invalid={formError ? true : undefined}
                    aria-describedby={formError ? "newsletter-error" : undefined}
                    className="h-11 w-full rounded-full border border-transparent bg-white pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-sun focus:outline-none focus:ring-4 focus:ring-sun/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-sun px-5 text-sm font-bold text-brand-deep transition hover:bg-[#efb544] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Subscribing…" : "Subscribe"}
                  {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              {formError && (
                <p id="newsletter-error" role="alert" className="mt-2 text-xs font-medium text-[#ffc9c2]">
                  {formError}
                </p>
              )}
              {subscribed && !formError && (
                <p role="status" className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-mint">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  You&apos;re on the list as {subscribed}.
                </p>
              )}
            </form>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-sun" aria-hidden="true" /> Dhaka, Bangladesh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-sun" aria-hidden="true" /> support@bechedaw.com
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs leading-5 text-white/65">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sun" aria-hidden="true" />
          <p>
            <span className="font-semibold text-white/85">Demo marketplace notice:</span> Bechedaw.com is an
            independent community buy &amp; sell demonstration project. Payments are processed through Stripe
            Checkout in test mode only — no real money moves and no live shipments are fulfilled. Bechedaw.com is
            not affiliated with any other marketplace or brand.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Bechedaw.com. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/terms" className="transition hover:text-white">
              Terms &amp; demo notice
            </Link>
            <Link href="/about" className="transition hover:text-white">
              About
            </Link>
            <Link href="/contact" className="transition hover:text-white">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
