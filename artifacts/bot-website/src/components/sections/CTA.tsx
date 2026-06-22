import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export default function CTA() {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto rounded-[3rem] p-10 md:p-20 text-center relative overflow-hidden border border-white/10 bg-background/50 backdrop-blur-3xl"
        >
          {/* Animated Gradient Background inside the box */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary rounded-full blur-[100px] animate-pulse-slow"></div>
            <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-secondary rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <h2 className="font-display text-5xl md:text-7xl text-white mb-6 leading-tight">
              جاهز لتجربة <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-primary via-accent to-secondary">مستوى جديد من المتعة؟</span>
            </h2>
            <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl font-medium">
              انضم لآلاف السيرفرات اللي تلعب وتستمتع كل يوم. أضف أكسس جيمز الحين مجاناً.
            </p>

            <Button 
              size="lg" 
              className="h-20 px-12 text-2xl font-bold bg-white text-black hover:bg-white/90 rounded-full shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:shadow-[0_0_60px_rgba(255,255,255,0.5)] transition-all duration-300 hover:scale-105 group"
              asChild
            >
              <a href="#" target="_blank" rel="noopener noreferrer">
                <Sparkles className="ml-3 w-6 h-6 text-primary group-hover:animate-spin" />
                أضف البوت لسيرفرك
              </a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
