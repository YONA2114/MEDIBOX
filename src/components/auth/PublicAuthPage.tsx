import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  Phone,
  Calendar,
  Globe,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import { signInWithGoogle, db } from '../../services/firebase';
import { doc, setDoc } from 'firebase/firestore';

interface PublicAuthPageProps {
  initialMode: 'login' | 'signup' | 'forgot-password' | 'reset-password';
  redirectTarget?: string | null;
  onSuccess: (targetRoute?: string) => void;
  onNavigate: (route: string) => void;
}

export const PublicAuthPage: React.FC<PublicAuthPageProps> = ({
  initialMode,
  redirectTarget,
  onSuccess,
  onNavigate,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot-password' | 'reset-password'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [language, setLanguage] = useState('English');
  const [resetCode, setResetCode] = useState('MB-8924');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const { signIn, signUp, signInAsDemo, signInWithGoogleAccount, switchDemoRole } = useMediBox();

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    const res = signIn(email, password);
    if (res.success) {
      onSuccess(redirectTarget || '/dashboard');
    } else {
      setError(res.message || 'Invalid credentials.');
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name || !email || !phone || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const success = signUp({
      name,
      email,
      phone,
      password,
      date_of_birth: dob,
      preferred_language: language,
    });

    if (success) {
      onSuccess(redirectTarget || '/dashboard');
    } else {
      setError('Could not complete registration. Please try again.');
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your registered email address.');
      return;
    }
    setSuccessMsg(`A password reset link with verification code 'MB-8924' has been sent to ${email}.`);
    setError(null);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode) {
      setError('Please enter your verification code.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSuccessMsg('Your password has been securely reset. You can now log in.');
    setError(null);
    setTimeout(() => {
      setMode('login');
    }, 2000);
  };

  const handleDemoSignIn = (role: 'patient' | 'caregiver' | 'admin') => {
    signInAsDemo();
    switchDemoRole(role);
    onSuccess(redirectTarget || '/dashboard');
  };

  const handleGoogleAuth = async () => {
    if (isGoogleLoading) return;
    setError(null);
    setIsGoogleLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        // Retrieve user profile data from the Firebase User object
        const uid = user.uid;
        const name = user.displayName || (user.email ? user.email.split('@')[0] : 'Patient');
        const email = user.email || '';
        const photoUrl = user.photoURL || '';
        const phone = user.phoneNumber || '';

        // Map to patient information fields
        const profileData = {
          id: uid,
          name: name,
          patient_name: name,
          email: email,
          phone: phone,
          photo_url: photoUrl,
          role: 'patient',
          email_verified: user.emailVerified ?? true,
          updated_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };

        // Persist data to the 'profiles' collection in Firestore
        try {
          const profileDocRef = doc(db, 'profiles', uid);
          await setDoc(profileDocRef, profileData, { merge: true });
        } catch (profileError) {
          console.warn('Error saving to profiles collection:', profileError);
        }

        // Synchronize store and user session
        await signInWithGoogleAccount({
          uid: user.uid,
          displayName: name,
          email: email,
          phoneNumber: phone,
          photoURL: photoUrl,
        });
        onSuccess(redirectTarget || '/dashboard');
      }
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        setError('Google Sign-In could not be completed. Please try again.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#0a101f] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-extrabold text-xl mb-1">
            M
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {mode === 'login' && 'Sign in to MediBox'}
            {mode === 'signup' && 'Create Your Patient Account'}
            {mode === 'forgot-password' && 'Reset Your Password'}
            {mode === 'reset-password' && 'Enter New Password'}
          </h1>
          <p className="text-xs text-slate-400">
            {mode === 'login' && 'Access your prescriptions, hardware dispenser, and clinical adherence.'}
            {mode === 'signup' && 'Manage your medications, doctor contacts, and smart IoT dispenser.'}
            {mode === 'forgot-password' && 'We will send a secure recovery code to your registered email.'}
            {mode === 'reset-password' && 'Choose a strong new password for your account.'}
          </p>
        </div>

        {/* Redirect Notice */}
        {redirectTarget && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl text-amber-300 text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              Authentication required to access <strong className="font-mono text-amber-200">{redirectTarget}</strong>.
            </span>
          </div>
        )}

        {/* Error / Success Notifications */}
        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* --- SIGN IN FORM --- */}
        {mode === 'login' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.j@example.com"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot-password');
                    onNavigate('/forgot-password');
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="touch-target w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition-colors shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* --- SIGN UP FORM --- */}
        {mode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.j@example.com"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-8901"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Date of Birth</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full pl-9 pr-2 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Language</label>
                <div className="relative">
                  <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full pl-9 pr-2 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                    <option value="German">German</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password (min 6 chars) *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="touch-target w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition-colors shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 mt-2"
            >
              <span>Create Patient Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* --- FORGOT PASSWORD FORM --- */}
        {mode === 'forgot-password' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Registered Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.j@example.com"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="touch-target w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition-colors shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
            >
              <span>Send Recovery Code</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('reset-password');
                  onNavigate('/reset-password');
                }}
                className="text-xs text-cyan-400 hover:text-cyan-300 underline"
              >
                Already have a reset code? Proceed to reset password →
              </button>
            </div>
          </form>
        )}

        {/* --- RESET PASSWORD FORM --- */}
        {mode === 'reset-password' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Verification Code</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="MB-8924"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Confirm New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="touch-target w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition-colors shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
            >
              <span>Update Password</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Google Authentication */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isGoogleLoading}
              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800/80 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isGoogleLoading ? 'Connecting to Google Account...' : 'Continue with Google'}</span>
            </button>

            {/* Quick Demo Role Logins */}
            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-2xl space-y-2">
              <span className="text-[10px] font-mono uppercase font-semibold text-slate-400 block text-center">
                One-Click Quick Login by Role (For Testing)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDemoSignIn('patient')}
                  className="py-1.5 px-2 bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/40 text-cyan-300 rounded-lg text-xs font-semibold transition-colors flex flex-col items-center"
                >
                  <span className="text-white">Patient</span>
                  <span className="text-[9px] text-cyan-400 font-normal">Full Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoSignIn('caregiver')}
                  className="py-1.5 px-2 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 text-amber-300 rounded-lg text-xs font-semibold transition-colors flex flex-col items-center"
                >
                  <span className="text-white">Caregiver</span>
                  <span className="text-[9px] text-amber-400 font-normal">Granular</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoSignIn('admin')}
                  className="py-1.5 px-2 bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/40 text-purple-300 rounded-lg text-xs font-semibold transition-colors flex flex-col items-center"
                >
                  <span className="text-white">Admin</span>
                  <span className="text-[9px] text-purple-400 font-normal">Zero-Trust</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Toggle links */}
        <div className="text-center text-xs text-slate-400 space-y-1">
          {mode === 'login' ? (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  onNavigate('/signup');
                }}
                className="text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Sign up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  onNavigate('/login');
                }}
                className="text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Sign in
              </button>
            </p>
          )}

          <div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-slate-500 hover:text-slate-400 text-[11px]"
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
