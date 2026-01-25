import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  CreditCard,
  GraduationCap,
  Camera,
  UserCheck,
  Shield,
  ArrowRight,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[var(--avocado-50)] to-white">
      {/* Hero Section */}
      <header className="px-4 py-8 md:py-16">
        <div className="max-w-3xl mx-auto text-center">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-[var(--avocado-700)] rounded-[var(--radius-xl)] flex items-center justify-center shadow-lg shadow-[var(--avocado-500)]/20">
              <span className="text-white font-bold text-3xl">M</span>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-[var(--foreground)] mb-4">
            Mbarara University of Science and Technology
          </h1>
          <p className="text-lg md:text-xl text-[var(--muted)] mb-8 max-w-xl mx-auto">
            Complete your student registration in 5 simple steps. Secure,
            digital, and mobile-friendly.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" rightIcon={<ArrowRight className="w-5 h-5" />}>
                Start Registration
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg">
                Continue Registration
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* How It Works */}
      <section className="px-4 py-12 md:py-16">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-semibold text-center text-[var(--foreground)] mb-8">
            How It Works
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <StepCard
              number={1}
              icon={<CreditCard className="w-6 h-6" />}
              title="Pay Functional Fees"
              description="Secure payment via MTN or Airtel Mobile Money"
            />
            <StepCard
              number={2}
              icon={<CreditCard className="w-6 h-6" />}
              title="Pay Guild Fees"
              description="Complete your student guild membership payment"
            />
            <StepCard
              number={3}
              icon={<GraduationCap className="w-6 h-6" />}
              title="Verify Academics"
              description="Confirm your O-Level and A-Level results"
            />
            <StepCard
              number={4}
              icon={<Camera className="w-6 h-6" />}
              title="Capture ID Photo"
              description="Take a passport-style photo for your student ID"
            />
            <StepCard
              number={5}
              icon={<UserCheck className="w-6 h-6" />}
              title="Verify Identity"
              description="Quick liveness check to confirm your identity"
              isLast
            />
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="px-4 py-12 bg-[var(--avocado-50)]">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[var(--avocado-100)] text-[var(--avocado-700)] px-4 py-2 rounded-full mb-4">
            <Shield className="w-5 h-5" />
            <span className="text-sm font-medium">Secure & Verified</span>
          </div>
          <h3 className="text-xl font-semibold text-[var(--foreground)] mb-2">
            Your Data is Protected
          </h3>
          <p className="text-[var(--muted)] max-w-md mx-auto">
            All payments are processed through Pesapal&apos;s secure gateway.
            Your personal information is encrypted and handled with care.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 py-8 text-center text-sm text-[var(--muted)]">
        <p className="font-medium text-[var(--foreground)]">
          Mbarara University of Science and Technology
        </p>
        <p className="mt-1">P.O. Box 1410, Mbarara, Uganda</p>
        <p className="mt-4">© {new Date().getFullYear()} MUST. All rights reserved.</p>
      </footer>
    </div>
  );
}

function StepCard({
  number,
  icon,
  title,
  description,
  isLast = false,
}: {
  number: number;
  icon: React.ReactNode;
  title: string;
  description: string;
  isLast?: boolean;
}) {
  return (
    <Card
      variant="default"
      className={`relative ${isLast ? 'md:col-span-2 md:max-w-sm md:mx-auto' : ''}`}
    >
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-[var(--avocado-100)] rounded-[var(--radius-md)] flex items-center justify-center text-[var(--avocado-700)]">
              {icon}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-[var(--avocado-600)] uppercase tracking-wide">
                Step {number}
              </span>
            </div>
            <h3 className="font-semibold text-[var(--foreground)]">{title}</h3>
            <p className="text-sm text-[var(--muted)] mt-1">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
