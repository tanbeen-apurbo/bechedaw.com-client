import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact & support",
  description:
    "Get help with orders, payments, selling or your Bechedaw.com account. Find answers to common questions and reach the support team.",
};

const FAQS = [
  {
    icon: Truck,
    question: "How do I track my order?",
    answer:
      "Open your dashboard and go to My Orders. Select an order to see its timeline, payment status and shipping details. You will also receive notifications as the seller ships and as you confirm delivery.",
  },
  {
    icon: ShieldCheck,
    question: "When is my payment confirmed?",
    answer:
      "After you return from Stripe Checkout, Bechedaw verifies the payment directly with Stripe on the server. Your order is only marked as paid once that verification succeeds — never from link parameters alone.",
  },
  {
    icon: Store,
    question: "How do I start selling?",
    answer:
      "Create an account, open the Become a seller page and submit your business details with a NID or supporting document. An admin reviews every application before your seller dashboard is unlocked.",
  },
  {
    icon: HelpCircle,
    question: "How do refunds work?",
    answer:
      "If a paid order needs to be refunded, a marketplace admin can issue the refund through Stripe from the admin console. Both you and the seller are notified when the refund is processed.",
  },
];

const CHANNELS = [
  {
    icon: Mail,
    title: "Email support",
    detail: "support@bechedaw.com",
    note: "We reply to demo enquiries within 1–2 business days.",
  },
  {
    icon: MessageCircle,
    title: "Ask Bechedaw Assistant",
    detail: "Available on every page",
    note: "Use the chat button in the corner for instant help finding approved listings.",
  },
  {
    icon: MapPin,
    title: "Based in Bangladesh",
    detail: "Serving buyers and sellers nationwide",
    note: "From Dhaka and Chattogram to Sylhet, Khulna and beyond.",
  },
  {
    icon: Clock,
    title: "Support hours",
    detail: "Sun–Thu, 10:00 – 18:00 (BST)",
    note: "Outside these hours, leave a message and we will get back to you.",
  },
];

export default function ContactPage() {
  return (
    <div className="bg-cream">
      <section className="border-b border-line bg-paper">
        <div className="container-page py-12 lg:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Contact &amp; support
            </span>
            <h1 className="mt-3 text-balance font-display text-3xl font-bold text-ink sm:text-4xl">
              We are here to help.
            </h1>
            <p className="mt-3 text-base leading-7 text-muted">
              Questions about an order, a payment, selling on Bechedaw.com or your account? Start with the common
              questions below or reach out to our support team.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map((channel) => (
            <Card key={channel.title}>
              <CardBody>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                  <channel.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-base font-bold text-ink">{channel.title}</h2>
                <p className="mt-1 text-sm font-semibold text-brand">{channel.detail}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{channel.note}</p>
              </CardBody>
            </Card>
          ))}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card>
            <CardHeader
              title="Frequently asked questions"
              description="Quick answers to the things buyers and sellers ask us most."
            />
            <CardBody className="space-y-4">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-line bg-white px-4 py-3.5 open:shadow-soft"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
                    <span className="flex items-start gap-2.5">
                      <faq.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      {faq.question}
                    </span>
                    <span
                      className="text-lg leading-none text-muted transition group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 pl-6.5 text-sm leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </CardBody>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader title="Send us a message" description="Demo support inbox for this academic project." />
              <CardBody className="space-y-4">
                <p className="text-sm leading-6 text-muted">
                  Email us with your account email and order number (if relevant) and a short description of the
                  issue. Please never share passwords or card details.
                </p>
                <a
                  href="mailto:support@bechedaw.com?subject=Bechedaw%20support%20request"
                  className={buttonClasses({ variant: "primary", className: "w-full" })}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email support@bechedaw.com
                </a>
                <p className="rounded-xl bg-cream/70 px-3 py-2 text-xs leading-5 text-muted">
                  For account-specific help, sign in first so we can locate your orders and listings quickly.
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Looking for something?" />
              <CardBody className="grid gap-2">
                <Link href="/listings" className={buttonClasses({ variant: "outline", className: "w-full justify-start" })}>
                  Browse approved listings
                </Link>
                <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "outline", className: "w-full justify-start" })}>
                  Track my orders
                </Link>
                <Link href="/become-seller" className={buttonClasses({ variant: "outline", className: "w-full justify-start" })}>
                  Apply to become a seller
                </Link>
                <Link href="/terms" className={buttonClasses({ variant: "ghost", className: "w-full justify-start" })}>
                  Read terms &amp; demo notice
                </Link>
              </CardBody>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
