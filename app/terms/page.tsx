import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, FileText } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Terms & demo notice",
  description:
    "Terms of use and demonstration notice for Bechedaw.com, an academic community buy and sell marketplace.",
};

const SECTIONS = [
  {
    heading: "1. Demonstration notice",
    body: [
      "Bechedaw.com is an academic demonstration marketplace built for a university assignment. It is not a registered commercial trading platform. Listings, seller profiles, reviews and orders may be seeded sample data created for demonstration purposes.",
      "Payments use Stripe in sandbox/test mode when configured. Never enter real payment card details, real National ID numbers or other sensitive personal information.",
    ],
  },
  {
    heading: "2. Accounts and roles",
    body: [
      "You can register as a buyer or as a seller applicant. Accounts are assigned one of three roles: buyer (user), seller or admin. Seller accounts must be approved by a marketplace admin before listings can be created.",
      "You are responsible for keeping your login credentials secure. Passwords must be at least 6 characters and include uppercase and lowercase letters. Impersonating another person or business is not permitted.",
    ],
  },
  {
    heading: "3. Listings and moderation",
    body: [
      "Every new or edited listing is reviewed by an admin before it becomes visible to the public. Listings that violate marketplace guidelines may be rejected with a reason or removed.",
      "Sellers must describe items honestly, upload images they have the right to use, and only list items they are legally allowed to sell. Prohibited items include stolen goods, weapons, counterfeit products, drugs and any item whose sale is illegal in Bangladesh.",
    ],
  },
  {
    heading: "4. Orders, payments and refunds",
    body: [
      "When you buy an item, you enter delivery details and are redirected to Stripe Checkout. An order is only confirmed after Bechedaw verifies the payment directly with Stripe on the server. Bechedaw never stores card numbers or CVV codes.",
      "If a payment cannot be applied to an order — for example because the item was already sold — the payment is refunded through Stripe. Marketplace admins may also issue refunds for paid orders where appropriate. Refunds are returned to the original payment method.",
    ],
  },
  {
    heading: "5. Shipping, delivery and reviews",
    body: [
      "Sellers are expected to ship paid orders promptly and mark them as shipped from the seller dashboard. Buyers confirm delivery from their order page. Only buyers who have confirmed delivery of an order may leave a review for that order.",
      "Reviews must be honest and respectful. Admins may remove reviews that contain abuse, spam or personal information.",
    ],
  },
  {
    heading: "6. Acceptable use",
    body: [
      "Do not attempt to bypass access controls, scrape private data, interfere with the service, upload malware, or misuse the AI assistant. Accounts that break these rules may be suspended or banned by an admin.",
      "Bechedaw Assistant provides suggestions based only on approved listings available in the marketplace. It does not guarantee availability, and all prices and item details shown on the listing page are authoritative.",
    ],
  },
  {
    heading: "7. Privacy and data",
    body: [
      "We store only the information needed to operate the demonstration marketplace: your account profile, listings, orders, reviews and notifications. Passwords are stored as secure hashes. Seller application documents are only visible to admins.",
      "Do not submit real sensitive documents. This demonstration does not provide a data-deletion self-service tool; contact support if you need demo data removed.",
    ],
  },
  {
    heading: "8. Changes to these terms",
    body: [
      "These terms may be updated as the demonstration project evolves. Continued use of Bechedaw.com after changes means you accept the updated terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="bg-cream">
      <section className="border-b border-line bg-paper">
        <div className="container-page py-12 lg:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-dark">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Legal &amp; demo notice
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">Terms of use</h1>
            <p className="mt-3 text-base leading-7 text-muted">
              Please read these terms and the demonstration notice before using Bechedaw.com. By creating an account or
              using the marketplace you agree to them.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <Card>
            <CardBody className="space-y-8">
              <InlineAlert tone="warning">
                <span className="inline-flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Demonstration project:</strong> Bechedaw.com is a university assignment. Orders and
                    payments are simulated or use Stripe sandbox mode. Never enter real card details or real identity
                    documents.
                  </span>
                </span>
              </InlineAlert>

              {SECTIONS.map((section) => (
                <div key={section.heading}>
                  <h2 className="font-display text-lg font-bold text-ink">{section.heading}</h2>
                  <div className="mt-2 space-y-3">
                    {section.body.map((paragraph) => (
                      <p key={paragraph} className="text-sm leading-7 text-ink/80">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
            <Card>
              <CardHeader title="Quick links" />
              <CardBody className="grid gap-2">
                <Link href="/about" className={buttonClasses({ variant: "outline", className: "w-full justify-start" })}>
                  About Bechedaw.com
                </Link>
                <Link href="/contact" className={buttonClasses({ variant: "outline", className: "w-full justify-start" })}>
                  Contact &amp; support
                </Link>
                <Link href="/listings" className={buttonClasses({ variant: "ghost", className: "w-full justify-start" })}>
                  Browse listings
                </Link>
              </CardBody>
            </Card>
            <p className="px-1 text-xs leading-5 text-muted">
              Last updated for the current demonstration release. Questions about these terms? Reach out through the
              contact page.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
