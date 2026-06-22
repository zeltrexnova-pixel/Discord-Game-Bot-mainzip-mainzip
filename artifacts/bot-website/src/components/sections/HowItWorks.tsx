import { motion } from "framer-motion";

export default function HowItWorks() {
  const steps = [
    {
      num: "01",
      title: "أضف البوت للسيرفر",
      desc: "اضغط على زر الإضافة ووافق على الصلاحيات المطلوبة عشان يقدر البوت يشتغل صح.",
      color: "text-primary"
    },
    {
      num: "02",
      title: "اكتب الأمر",
      desc: "روح لأي شات واكتب الأمر الخاص باللعبة مع البريفكس ( - )، مثال: -مافيا",
      color: "text-secondary"
    },
    {
      num: "03",
      title: "استمتع باللعب!",
      desc: "العب، نافس أصحابك، واضحكوا للصبح في تجربة لعب ديسكورد ما تنساها.",
      color: "text-accent"
    }
  ];

  return (
    <section id="how-it-works" className="py-24">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center mb-20">
          <h2 className="font-display text-5xl md:text-6xl text-white mb-4">
            كيف <span className="text-primary neon-text-primary">تبدأ؟</span>
          </h2>
          <p className="text-xl text-muted-foreground font-medium">
            3 خطوات بسيطة وتصير ساحة اللعب جاهزة.
          </p>
        </div>

        <div className="relative max-w-5xl mx-auto">
          {/* Connecting Line */}
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-1 bg-white/10 -translate-y-1/2 rounded-full z-0"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative z-10">
            {steps.map((step, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.2 }}
                className="flex flex-col items-center text-center group"
              >
                <div className={`w-24 h-24 rounded-3xl glass-panel flex items-center justify-center text-4xl font-display ${step.color} mb-6 border-white/10 relative overflow-hidden group-hover:scale-110 transition-transform duration-300`}>
                  <div className="absolute inset-0 bg-current opacity-10"></div>
                  {step.num}
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-muted-foreground font-medium leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
