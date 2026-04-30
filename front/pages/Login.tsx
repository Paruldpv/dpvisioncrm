import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { CompanyLogo } from "../components/Branding";

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden">
      {/* Left — Hero Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#005F6B] via-[#004a54] to-[#5C2D51] flex-col items-center justify-center p-16 relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#F4911F]/10 rounded-full blur-3xl" />

        <div className="relative z-10 text-center">
          <CompanyLogo size="lg" showTagline align="center" />
          <div className="mt-12 space-y-4">
            {["Role-based access control", "Real-time CRM analytics", "AI-powered sales tools", "Secure cloud deployment"].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-white/80">
                <ShieldCheck size={16} className="text-[#F4911F] shrink-0" />
                <span className="text-sm font-medium">{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form Panel */}
      <div className="flex-1 flex items-center justify-center bg-white p-8 lg:p-16">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 flex justify-center">
            <CompanyLogo size="sm" />
          </div>

          <div className="mb-8">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#005F6B]">Welcome back</p>
            <h1 className="text-3xl font-black text-slate-900 mt-2 tracking-tight">Sign in to your workspace</h1>
            <p className="text-sm text-slate-400 font-medium mt-2">Access your role-based CRM dashboard.</p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-100 text-rose-600 text-sm rounded-xl px-4 py-3 mb-6 flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] transition-all"
                placeholder="you@company.com"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#005F6B]/20 focus:border-[#005F6B] transition-all"
                placeholder="Minimum 8 characters"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 rounded-xl bg-[#005F6B] text-white py-3.5 text-sm font-black uppercase tracking-widest shadow-lg shadow-[#005F6B]/20 hover:bg-[#004a54] transition-all disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {loading ? "Signing in..." : (
                <>Sign In <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <p className="text-xs text-slate-400 mt-6 text-center">
            New here?{" "}
            <Link to="/signup" className="text-[#005F6B] font-bold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
