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
  CheckCircle2,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--background)]">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--avocado-50)] via-[var(--avocado-25)] to-white" />
        
        {/* Decorative circles */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-gradient-to-b from-[var(--avocado-100)] to-transparent opacity-50 blur-3xl -translate-y-1/2" />
        
        <div className="relative px-4 py-12 md:py-20">
          <div className="max-w-2xl mx-auto text-center">
            {/* Logo */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-800)] rounded-[var(--radius-xl)] flex items-center justify-center shadow-[var(--shadow-primary-lg)]">
                  <span className="text-white font-bold text-3xl tracking-tight">M</span>
                </div>
                {/* Subtle glow */}
                <div className="absolute inset-0 rounded-[var(--radius-xl)] bg-[var(--avocado-400)] opacity-20 blur-xl" />
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold text-[var(--foreground)] mb-4 tracking-tight leading-tight">
              MUST Student Registration
            </h1>
            <p className="text-lg sm:text-xl text-[var(--muted)] mb-10 max-w-lg mx-auto leading-relaxed">
              Complete your registration in 5 simple steps. Secure, digital, and designed for your phone.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-sm mx-auto sm:max-w-none">
              <Link href="/register" className="sm:flex-none">
                <Button size="xl" fullWidth rightIcon={<ArrowRight className="w-5 h-5" />}>
                  Start Registration
                </Button>
              </Link>
              <Link href="/login" className="sm:flex-none">
                <Button variant="secondary" size="xl" fullWidth>
                  Continue Registration
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* How It Works */}
      <section className="px-4 py-16 md:py-20">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-[28px] font-semibold text-[var(--foreground)] tracking-tight">
              5 Simple Steps
            </h2>
            <p className="text-[var(--muted)] mt-2">
              Complete each step to finish your registration
            </p>
          </div>

          <div className="space-y-3">
            <StepCard
              number={1}
              icon={<CreditCard className="w-5 h-5" />}
              title="Pay Functional Fees"
              description="Secure payment via MTN or Airtel Mobile Money"
            />
            <StepCard
              number={2}
              icon={<CreditCard className="w-5 h-5" />}
              title="Pay Guild Fees"
              description="Support student activities and welfare"
            />
            <StepCard
              number={3}
              icon={<GraduationCap className="w-5 h-5" />}
              title="Academic Verification"
              description="Confirm your O-Level and A-Level results"
            />
            <StepCard
              number={4}
              icon={<Camera className="w-5 h-5" />}
              title="ID Photo Capture"
              description="Take a passport-style photo for your student ID"
            />
            <StepCard
              number={5}
              icon={<UserCheck className="w-5 h-5" />}
              title="Liveness Check"
              description="Quick verification to confirm your identity"
              isLast
            />
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="px-4 py-16 bg-gradient-to-b from-[var(--avocado-50)] to-white">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-white border-[var(--avocado-100)] shadow-[var(--shadow-md)]">
            <CardContent className="p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-[var(--avocado-100)] flex items-center justify-center flex-shrink-0">
                  <Shield className="w-6 h-6 text-[var(--avocado-600)]" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">
                    Your Data is Protected
                  </h3>
                  <p className="text-[var(--muted)] leading-relaxed">
                    All payments are processed through Pesapal&apos;s secure gateway. Your personal information is encrypted and handled with the highest standards of security.
                  </p>
                  <div className="flex flex-wrap gap-3 mt-4">
                    <TrustBadge label="256-bit Encryption" />
                    <TrustBadge label="GDPR Compliant" />
                    <TrustBadge label="Verified by MUST" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 py-10 border-t border-[var(--border-subtle)]">
        <div className="max-w-2xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-8 h-8 bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-700)] rounded-[var(--radius-sm)] flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="font-semibold text-[var(--foreground)]">
              Mbarara University of Science and Technology
            </span>
          </div>
          <p className="text-sm text-[var(--muted)]">
            P.O. Box 1410, Mbarara, Uganda
          </p>
          <p className="text-sm text-[var(--muted-foreground)] mt-4">
            © {new Date().getFullYear()} MUST. All rights reserved.
          </p>
        </div>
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
    <div className="relative">
      {/* Connector line */}
      {!isLast && (
        <div className="absolute left-6 top-14 bottom-0 w-[2px] bg-[var(--avocado-100)] -mb-3" />
      )}
      
      <Card hover className="relative bg-white">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-center gap-4">
            {/* Step number */}
            <div className="relative z-10 w-12 h-12 rounded-full bg-gradient-to-br from-[var(--avocado-100)] to-[var(--avocado-50)] flex items-center justify-center border-2 border-[var(--avocado-200)] flex-shrink-0">
              <span className="text-[var(--avocado-700)] font-bold text-lg">{number}</span>
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-[var(--foreground)]">{title}</h3>
                <div className="text-[var(--avocado-500)]">{icon}</div>
              </div>
              <p className="text-sm text-[var(--muted)] mt-0.5">{description}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TrustBadge({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--avocado-50)] rounded-full">
      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--avocado-600)]" />
      <span className="text-xs font-medium text-[var(--avocado-700)]">{label}</span>
    </div>
  );
}
