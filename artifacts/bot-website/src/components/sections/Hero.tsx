import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Gamepad2, Sparkles, Zap, Flame, Users } from "lucide-react";

export default function Hero() {
  return (
    <section className="relative min-h-[100dvh] flex items-center justify-center pt-20 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 w-full h-full">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] mix-blend-screen animate-pulse-slow"></div>
        <div className="absolute top-1/3 right-1/4 w-[30rem] h-[30rem] bg-secondary/20 rounded-full blur-[150px] mix-blend-screen animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-accent/20 rounded-full blur-[100px] mix-blend-screen animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] [mask-image:linear-gradient(to_bottom,transparent,black,transparent)]"></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 md:px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-4xl mx-auto flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel border-primary/30 mb-8">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-primary tracking-wide">البوت رقم 1 للألعاب في ديسكورد</span>
          </div>

          <h1 className="font-display text-6xl md:text-8xl lg:text-9xl tracking-tight text-white mb-6 leading-none">
            <span className="block">حَوّل سيرفرك إلى</span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary neon-text-primary mt-2 pb-4">
              ساحة معركة
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl font-medium leading-relaxed">
            ألعاب جماعية، تحديات تنافسية، وضحك للصبح. 
            <strong className="text-white font-bold px-1">أكسس جيمز</strong> بيجيب لك أقوى الألعاب العربية مباشرة لسيرفر الديسكورد حقك.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Button 
              size="lg" 
              className="w-full sm:w-auto h-16 px-10 text-xl font-bold bg-primary hover:bg-primary/90 text-white rounded-full neon-border-primary group"
              asChild
            >
              <a href="#" target="_blank" rel="noopener noreferrer">
                <Sparkles className="ml-2 w-5 h-5 group-hover:animate-spin" />
                أضف البوت مجاناً
              </a>
            </Button>
            
            <Button 
              size="lg" 
              variant="outline"
              className="w-full sm:w-auto h-16 px-10 text-xl font-bold rounded-full glass-panel hover:bg-white/10 text-white"
              asChild
            >
              <a href="#games">
                استكشف الألعاب
              </a>
            </Button>
          </div>

          <div className="mt-16 flex items-center justify-center gap-8 text-sm font-bold text-muted-foreground/60">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-secondary" />
              <span>+10,000 سيرفر</span>
            </div>
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-primary" />
              <span>+1M لعبة ملعوبة</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Floating Elements */}
      <motion.div 
        className="hidden lg:flex absolute top-1/4 right-[10%] w-24 h-24 glass-panel rounded-2xl border-primary/30 items-center justify-center transform rotate-12 neon-border-primary"
        animate={{ 
          y: [0, -20, 0],
          rotate: [12, 20, 12]
        }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="text-5xl">🎲</span>
      </motion.div>

      <motion.div 
        className="hidden lg:flex absolute bottom-1/3 left-[10%] w-20 h-20 glass-panel rounded-2xl border-secondary/30 items-center justify-center transform -rotate-12 neon-border-secondary"
        animate={{ 
          y: [0, 30, 0],
          rotate: [-12, -5, -12]
        }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      >
        <span className="text-4xl">🎯</span>
      </motion.div>
    </section>
  );
}
