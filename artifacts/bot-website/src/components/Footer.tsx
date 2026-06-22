import { Gamepad2 } from "lucide-react";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-black py-12 border-t border-white/5 relative z-10">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center">
              <Gamepad2 className="text-white w-5 h-5" />
            </div>
            <span className="font-display text-xl tracking-wider text-white">أكسس</span>
          </div>
          
          <div className="text-muted-foreground font-medium text-sm">
            © {new Date().getFullYear()} Axis Games. جميع الحقوق محفوظة.
          </div>
          
          <div className="flex items-center gap-6">
            <a href="#" className="text-muted-foreground hover:text-white transition-colors font-medium">الدعم الفني</a>
            <a href="#" className="text-muted-foreground hover:text-white transition-colors font-medium">شروط الاستخدام</a>
            <a href="#" className="text-muted-foreground hover:text-white transition-colors font-medium">سياسة الخصوصية</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
