import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";

const games = [
  { id: 1, icon: "🎡", name: "روليت", desc: "لعبة إزالة ملحمية، اختر رقمك، العجلة تدور، آخر لاعب يبقى يفوز", color: "text-primary", border: "hover:border-primary", bg: "group-hover:bg-primary/10" },
  { id: 2, icon: "☠️", name: "عجلة الموت", desc: "العجلة تختار لاعباً يختار مكاناً، واحد فقط هو مكان الموت", color: "text-red-500", border: "hover:border-red-500", bg: "group-hover:bg-red-500/10" },
  { id: 3, icon: "✖️", name: "إكس أو", desc: "أكس أو كلاسيكي بين لاعبين", color: "text-secondary", border: "hover:border-secondary", bg: "group-hover:bg-secondary/10" },
  { id: 4, icon: "🔫", name: "مافيا", desc: "مواطنون ضد المافيا، صوّت بذكاء", color: "text-yellow-500", border: "hover:border-yellow-500", bg: "group-hover:bg-yellow-500/10" },
  { id: 5, icon: "🪑", name: "كراسي", desc: "موسيقى الكراسي، اضغط الزر قبل فوات الأوان", color: "text-green-500", border: "hover:border-green-500", bg: "group-hover:bg-green-500/10" },
  { id: 6, icon: "✂️", name: "حجرة ورقة مقص", desc: "لعبة الحجرة والورقة والمقص", color: "text-accent", border: "hover:border-accent", bg: "group-hover:bg-accent/10" },
  { id: 7, icon: "🔤", name: "ريبلكا", desc: "خمّن الكلمة من حرف عشوائي", color: "text-blue-500", border: "hover:border-blue-500", bg: "group-hover:bg-blue-500/10" },
  { id: 8, icon: "🟢", name: "زر", desc: "أول شخص يضغط الزر الأخضر يفوز", color: "text-emerald-500", border: "hover:border-emerald-500", bg: "group-hover:bg-emerald-500/10" },
  { id: 9, icon: "⚡", name: "أسرع", desc: "اكتب الكلمة أسرع من الجميع", color: "text-orange-500", border: "hover:border-orange-500", bg: "group-hover:bg-orange-500/10" },
  { id: 10, icon: "🏳️", name: "أعلام", desc: "خمّن اسم الدولة من علمها", color: "text-cyan-500", border: "hover:border-cyan-500", bg: "group-hover:bg-cyan-500/10" },
];

export default function Games() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <section id="games" className="py-24 relative">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center mb-16">
          <h2 className="font-display text-5xl md:text-7xl text-white mb-4">
            مكتبة <span className="text-secondary neon-text-secondary">الألعاب</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            أكثر من 10 ألعاب ممتعة وتنافسية، جاهزة للعب في أي وقت، وبدون أي تأخير.
          </p>
        </div>

        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
        >
          {games.map((game) => (
            <motion.div key={game.id} variants={itemVariants}>
              <Card className={`group h-full bg-card/50 backdrop-blur-sm border-white/5 transition-all duration-300 ${game.border} hover:shadow-lg hover:-translate-y-1 overflow-hidden cursor-crosshair`}>
                <CardContent className="p-6 flex flex-col items-center text-center relative h-full">
                  <div className={`absolute inset-0 opacity-0 ${game.bg} transition-opacity duration-300`}></div>
                  <div className="relative z-10">
                    <div className="text-6xl mb-4 transform group-hover:scale-110 transition-transform duration-300 drop-shadow-2xl">
                      {game.icon}
                    </div>
                    <h3 className={`font-display text-2xl mb-2 ${game.color} transition-colors`}>{game.name}</h3>
                    <p className="text-muted-foreground font-medium text-sm leading-relaxed">{game.desc}</p>
                    
                    <div className="mt-6 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-white">العب الآن بـ <kbd className="font-mono text-primary">-</kbd>{game.name}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
