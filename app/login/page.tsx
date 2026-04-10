'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Mail, Lock, ArrowLeft, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      router.push('/registration');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--background-subtle)] flex flex-col">
      {/* Header */}
      <header className="p-4 sm:p-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[var(--avocado-700)] hover:text-[var(--avocado-600)] font-medium text-[15px] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <Card variant="elevated" className="shadow-[var(--shadow-lg)]">
            <CardHeader className="text-center pb-2">
              <div className="flex justify-center mb-5">
                <div className="relative">
                  <div className="w-16 h-16 bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-800)] rounded-[var(--radius-lg)] flex items-center justify-center shadow-[var(--shadow-primary)]">
                    <span className="text-white font-bold text-2xl tracking-tight">M</span>
                  </div>
                </div>
              </div>
              <CardTitle as="h1" size="lg">Welcome Back</CardTitle>
              <CardDescription>
                Sign in to continue your registration
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              {error && (
                <Alert variant="error" className="mb-6" onDismiss={() => setError(null)}>
                  {error}
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  leftIcon={<Mail className="w-5 h-5" />}
                />

                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  leftIcon={<Lock className="w-5 h-5" />}
                />

                <Button
                  type="submit"
                  isLoading={isLoading}
                  fullWidth
                  size="lg"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                >
                  Sign In
                </Button>
              </form>
            </CardContent>

            <CardFooter bordered className="justify-center">
              <p className="text-[15px] text-[var(--muted)]">
                New student?{' '}
                <Link
                  href="/register"
                  className="text-[var(--avocado-700)] font-semibold hover:text-[var(--avocado-600)] transition-colors"
                >
                  Create an account
                </Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center">
        <p className="text-sm text-[var(--muted)]">
          © {new Date().getFullYear()} MUST Student Registration Portal
        </p>
      </footer>
    </div>
  );
}
