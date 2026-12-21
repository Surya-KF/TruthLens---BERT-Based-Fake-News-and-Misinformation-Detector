import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || 'Sign in failed. Please check your email and password.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-pro-bg flex items-center justify-center p-5">
      <motion.div
        className="w-full max-w-[400px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-2 text-pro-sub hover:text-pro-text transition-colors text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to TruthLens
          </Link>
          <ThemeToggle />
        </div>

        <div className="pro-card bg-pro-surface p-7 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="mb-3">
              <Logo size="sm" />
            </div>
            <h1 className="font-serif text-3xl font-medium text-pro-text tracking-tight">
              Welcome back
            </h1>
            <p className="text-pro-sub text-sm">
              Sign in to continue checking news and viewing your history.
            </p>
          </div>

          {error && (
            <div
              className="bg-tech-rose/10 border border-tech-rose/25 text-tech-rose p-3.5 rounded-lg flex items-start gap-2.5 text-sm font-medium"
              role="status"
              aria-live="polite"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-pro-text">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
                inputMode="email"
                className="input-pro"
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-pro-text">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  className="input-pro !pr-12"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-pro-sub hover:text-pro-text transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-pro w-full mt-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-pro-sub text-sm pt-2 border-t border-pro-border">
            Don’t have an account?{' '}
            <Link to="/register" className="text-pro-text font-semibold hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
