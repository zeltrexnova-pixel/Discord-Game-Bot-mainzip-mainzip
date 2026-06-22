import { motion } from "framer-motion";
import { Zap, Clock, Shield, Sparkles } from "lucide-react";

export default function Features() {
  const features = [
    {
      icon: <Zap className="w-8 h-8 text-primary" />,
      title: "سرعة خيالية",
      desc: "استجابة فورية للأوامر وبدون أي لاق، اللعب ما يوقف أبداً.",
      color: "border-primary/20 hover:border-primary/50"
    },
    {
      icon: <Clock className="w-8 h-8 text-secondary" />,
      title: "جاهز 24/7",
      desc: "البوت شغال على سيرفرات قوية، العب في أي وقت في اليوم.",
      color: "border-secondary/20 hover:border-secondary/50"
    },
    {
      icon: <Shield className="w-8 h-8 text-accent" />,
      title: "آمن ومستقر",
      desc: "نظام حماية قوي يضمن تجربة لعب عادلة وممتعة للجميع.",
      color: "border-accent/20 hover:border-accent/50"
    },
    {
      icon: <Sparkles className="w-8 h-8 text-yellow-500" />,
      title: "تحديثات مستمرة",
      desc: "ألعاب جديدة ومميزات تنضاف بشكل دوري عشان ما تملون.",
      color: "border-yellow-500/20 hover:border-yellow-500/50"
    }
  ];

  return (
    <section id="features" className="py-24 relative overflow-hidden bg-white/[0.02]">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          <motion.div 
            className="lg:w-1/2"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="font-display text-5xl md:text-6xl text-white mb-6 leading-tight">
              ليش تختار <br />
              <span className="text-primary neon-text-primary">أكسس جيمز؟</span>
            </h2>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed font-medium">
              بنينا البوت من الصفر عشان يعطيك أفضل تجربة لعب ممكنة في ديسكورد. ركزنا على السرعة والمنافسة والأجواء الحماسية.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {features.map((feature, i) => (
                <div key={i} className={`p-6 rounded-2xl glass-panel border ${feature.color} transition-colors group`}>
                  <div className="mb-4 bg-white/5 w-14 h-14 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground font-medium">{feature.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div 
            className="lg:w-1/2 relative w-full aspect-square max-w-[600px] mx-auto"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-secondary/20 rounded-full blur-[100px]"></div>
            
            {/* Mock Discord UI */}
            <div className="relative h-full w-full glass-panel rounded-3xl border-white/10 p-4 shadow-2xl flex flex-col overflow-hidden bg-[#313338]">
              {/* Header */}
              <div className="border-b border-white/5 pb-3 mb-4 flex items-center gap-3">
                <span className="text-2xl">#</span>
                <span className="text-white font-bold">الألعاب</span>
              </div>
              
              {/* Messages */}
              <div className="flex-1 flex flex-col gap-6 overflow-hidden">
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex-shrink-0"></div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold">Ahmed</span>
                      <span className="text-xs text-muted-foreground">Today at 10:24 PM</span>
                    </div>
                    <p className="text-[#dbdee1] mt-1">-روليت</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center flex-shrink-0 neon-border-primary">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-primary font-bold">Axis Games</span>
                      <span className="text-xs text-white bg-primary/20 px-1 rounded">BOT</span>
                    </div>
                    <div className="mt-2 bg-[#2b2d31] rounded-xl border-l-4 border-primary p-4 shadow-md">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">🎡 روليت - بدأت اللعبة!</h4>
                      <p className="text-[#dbdee1] text-sm mb-4">اللاعبين: 5. العجلة تدور الآن...</p>
                      <div className="h-2 bg-[#1e1f22] rounded-full overflow-hidden mb-3">
                        <div className="h-full bg-primary w-2/3 animate-pulse"></div>
                      </div>
                      <div className="flex gap-2">
                        <button className="bg-[#2b2d31] border border-white/10 hover:bg-[#3f4147] text-white px-3 py-1.5 rounded text-sm transition-colors">انضم</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
