import React from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Gamepad2, Zap, Users, ChevronLeft, ArrowLeft } from "lucide-react";
import Hero from "@/components/sections/Hero";
import Games from "@/components/sections/Games";
import Features from "@/components/sections/Features";
import HowItWorks from "@/components/sections/HowItWorks";
import CTA from "@/components/sections/CTA";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1 overflow-hidden">
        <Hero />
        <Games />
        <Features />
        <HowItWorks />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
