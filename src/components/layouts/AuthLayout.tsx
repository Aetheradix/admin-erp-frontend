import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Toast } from '@/components/ui/composed/Toast';
import { ARXLogo } from '@/config/arx-logo';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export const AuthLayout = ({ children, title, subtitle }: AuthLayoutProps) => {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background text-foreground">
      <Toast />

      {/* Left Side - Dark Hero Section */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[#0a0a0b] relative overflow-hidden group min-h-screen">
        {/* Abstract Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[120px] mix-blend-screen animate-pulse" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[100px] mix-blend-screen" />
        </div>

        {/* Logo/Brand */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-16 h-16 xl:w-[72px] xl:h-[72px] bg-white/10 rounded-xl flex items-center justify-center p-2 border border-white/10 shrink-0">
            <ARXLogo className="w-full h-full text-white" />
          </div>
          <span className="text-white font-black text-2xl tracking-tighter">AetherERP</span>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-lg my-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full mb-8 backdrop-blur-md">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <img
                    key={i}
                    className="w-6 h-6 rounded-full border-2 border-[#0a0a0b]"
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`}
                    alt="Trusted User"
                  />
                ))}
              </div>
              <span className="text-[10px] text-white/60 font-black uppercase tracking-widest">
                Trusted by 1000+ founders
              </span>
            </div>

            <h1 className="text-5xl lg:text-6xl font-black text-white leading-[1.1] mb-6 tracking-tighter">
              Your team's brain, <br />
              <span className="text-primary italic">always</span> accessible.
            </h1>
            <p className="text-base lg:text-lg text-white/40 font-medium leading-relaxed">
              AetherERP keeps your collective intelligence flowing across every tool, every
              conversation, every decision. Never lose context again.
            </p>
          </motion.div>
        </div>

        {/* Bottom Navigation */}
        <div className="relative z-10 flex gap-8 text-[11px] font-black text-white/40 uppercase tracking-[0.2em]">
          <a href="#" className="hover:text-white transition-colors">
            Features
          </a>
          <a href="#" className="hover:text-white transition-colors">
            How it works
          </a>
          <a href="#" className="hover:text-white transition-colors">
            Mission
          </a>
        </div>
      </div>

      {/* Right Side - Scrollable Form Section (Theme Aware) */}
      <div className="flex flex-col justify-between min-h-screen p-8 sm:p-12 bg-background text-foreground overflow-y-auto border-l border-border-subtle">
        <div className="w-full max-w-md mx-auto my-auto">
          {/* Mobile Logo */}
          <div className="mb-10 lg:hidden flex items-center gap-3.5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-surface-elevated rounded-xl flex items-center justify-center p-2 border border-border-subtle shrink-0">
              <ARXLogo className="w-full h-full text-foreground" />
            </div>
            <span className="text-foreground font-black text-xl tracking-tighter">AetherERP</span>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}>
            <h2 className="text-3xl sm:text-4xl font-black text-foreground mb-2 tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-muted font-medium mb-8 uppercase text-[10px] tracking-widest">
                {subtitle}
              </p>
            )}

            <div>{children}</div>
          </motion.div>
        </div>

        {/* Bottom Logo Cloud */}
        <div className="w-full hidden lg:flex flex-col items-center pt-8 mt-8 border-t border-border-subtle">
          <p className="text-[10px] font-black text-muted uppercase tracking-[0.3em] mb-4">
            Backed By the Best
          </p>
          <div className="flex items-center justify-center gap-8 opacity-40 grayscale saturate-0 text-muted">
            <span className="font-black text-sm italic tracking-tighter">LOGOIPSUM</span>
            <span className="font-black text-sm italic tracking-tighter uppercase">Generic</span>
            <span className="font-black text-sm italic tracking-tighter">LOGO</span>
            <span className="font-black text-sm italic tracking-tighter">IPSUM</span>
          </div>
        </div>
      </div>
    </div>
  );
};
