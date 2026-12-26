import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  HeartHandshake,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Users,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Learn how Bechedaw.com helps communities across Bangladesh buy and sell safely with admin-approved listings and Stripe-secured payments.",
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust comes first",
    text: "Every listing is reviewed by a marketplace admin before it goes live, and every seller is vetted before they can list.",
  },
  {
    icon: Users,
    title: "Community focused",
    text: "We connect neighbours, small shops and local sellers with buyers in their city — from Dhaka to Sylhet and beyond.",
  },
  {
    icon: Lock,
    title: "Secure payments",
    text: "Payments run through Stripe Checkout and are verified on the server before an order is confirmed. We never store card details.",
  },
  {
    icon: HeartHandshake,
    title: "Fair for everyone",
    text: "Clear order tracking, verified reviews and an admin refund process keep both buyers and sellers protected.",
  },
];

const STEPS = [
  {
    icon: Search,
    title: "Discover",
    text: "Search approved listings by category, price, condition and location, or ask Bechedaw Assistant for help.",
  },
  {
    icon: BadgeCheck,
    title: "Buy confidently",
    text: "Checkout through Stripe Checkout. Your order is confirmed only after the server verifies your payment.",
  },
  {
    icon: Truck,
    title: "Track delivery",
    text: "Sellers mark orders as shipped, you confirm delivery, and then leave a review for the seller.",
  },
  {
    icon: Store,
    title: "Sell locally",
    text: "Apply for a seller account, get approved by an admin, and manage listings, sales and reviews in one dashboard.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-cream">
      <section className="hero-mesh relative overflow-hidden text-white">
        <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-14 lg:py-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-mint">
              <Sparkles className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
              About Bechedaw.com
            </span>
            <h1 className="mt-4 text-balance font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              A trusted community marketplace for buying and selling in Bangladesh.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/80">
              Bechedaw.com brings local buyers and sellers together in one safe, simple marketplace. Whether you are
              clearing out a room, upgrading your phone, or growing a small shop, you can list, discover and pay with
              confidence.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/listings" className={buttonClasses({ variant: "accent", size: "lg" })}>
                Browse listings
              </Link>
              <Link
                href="/become-seller"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15",
                })}
              >
                Become a seller
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-12 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">What we stand for</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
            Built around safety, transparency and community.
          </h2>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <div key={value.title} className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                <value.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-base font-bold text-ink">{value.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{value.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-paper">
        <div className="container-page py-12 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">How Bechedaw works</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              Four simple steps from browsing to delivery.
            </h2>
          </div>
          <ol className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative rounded-3xl border border-line bg-cream/60 p-5">
                <span className="absolute right-5 top-5 font-display text-3xl font-extrabold text-line-strong/70" aria-hidden="true">
                  0{index + 1}
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white shadow-soft">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-12 lg:py-16">
        <div className="grid gap-6 overflow-hidden rounded-4xl border border-line bg-paper shadow-card lg:grid-cols-[1.1fr_0.9fr]">
          <div className="p-7 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Our promise</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              A demonstration marketplace you can explore safely.
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Bechedaw.com is an academic demonstration project. Listings, sellers and reviews shown here are seeded
              sample data, and payments run in Stripe sandbox mode when configured. Never enter real card details.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-ink/85">
              {[
                "Admin-reviewed listings and seller applications",
                "Stripe Checkout with server-side payment verification",
                "No card data is ever stored on our servers",
                "Clear refund handling through marketplace admins",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/contact" className={buttonClasses({ variant: "primary" })}>
                Contact &amp; support
              </Link>
              <Link href="/terms" className={buttonClasses({ variant: "outline" })}>
                Terms &amp; demo notice
              </Link>
            </div>
          </div>
          <div className="hero-mesh relative hidden min-h-[260px] items-center justify-center overflow-hidden p-8 text-white lg:flex">
            <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="relative text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-sun">
                <ShieldCheck className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-2xl font-bold">Buy local. Sell simple.</p>
              <p className="mt-2 text-sm text-white/75">Bechedaw.com — your community marketplace.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
