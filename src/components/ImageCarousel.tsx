import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Zap, Shield, Users, Rocket } from 'lucide-react';
import futuristicWoman from '../assets/0ee0cb4f1a81a3c91aff3f3d04ea87978028ee39.png';
import techConference from '../assets/a4f2a49433a1bee068a9a8ba042f950376d75d3a.png';
import developerWorkspace from '../assets/a4f2a49433a1bee068a9a8ba042f950376d75d3a.png';

const carouselData = [
  {
    image: futuristicWoman,
    tagline: "Future-Ready Identity",
    subtitle: "Advanced verification systems and AI-powered profile optimization ensure your professional identity stands out in tomorrow's job market.",
    icon: Zap,
    gradient: "from-[#FF7900] via-[#FF7900]/80 to-[#07A3D1]/40"
  },
  {
    image: techConference,
    tagline: "Connect at Scale",
    subtitle: "Join a network of forward-thinking professionals and innovative companies building the future of work together.",
    icon: Users,
    gradient: "from-[#07A3D1] via-[#07A3D1]/80 to-[#FF7900]/40"
  },
  {
    image: developerWorkspace,
    tagline: "Accelerate Your Career",
    subtitle: "Smart matching algorithms and comprehensive skill verification help you discover opportunities that align with your potential.",
    icon: Rocket,
    gradient: "from-[#FF7900]/90 via-[#07A3D1]/60 to-[#FF7900]/30"
  }
];

export function ImageCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % carouselData.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + carouselData.length) % carouselData.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % carouselData.length);
  };

  const currentSlide = carouselData[currentIndex];
  const IconComponent = currentSlide.icon;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Background Image with Enhanced Styling */}
      <div className="absolute inset-0">
        <img
          src={currentSlide.image}
          alt="Professional tech background"
          className="h-full w-full object-cover"
        />
        {/* Dynamic gradient overlay based on current slide */}
        <div className={`absolute inset-0 bg-gradient-to-br ${currentSlide.gradient} opacity-85`} />
        
        {/* Additional tech pattern overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="h-full w-full" style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, #FF7900 1px, transparent 1px),
                            radial-gradient(circle at 75% 75%, #07A3D1 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }} />
        </div>
      </div>

      {/* Animated tech elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 border border-white/20 rounded-full animate-pulse" />
        <div className="absolute bottom-1/3 right-1/4 w-24 h-24 border border-[#07A3D1]/30 rounded-full animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/6 w-16 h-16 border border-[#FF7900]/30 rounded-full animate-pulse delay-500" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-center px-12 text-white">
        <div className="max-w-lg">
          {/* Icon */}
          <div className="mb-6 inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30">
            <IconComponent className="w-8 h-8 text-white" />
          </div>
          
          {/* Main content */}
          <h1 className="mb-6 text-5xl font-bold leading-tight tracking-tight">
            {currentSlide.tagline}
          </h1>
          <p className="text-xl opacity-95 leading-relaxed font-light">
            {currentSlide.subtitle}
          </p>
          
          {/* Tech-inspired accent */}
          <div className="mt-8 flex items-center space-x-4">
            <div className="w-12 h-0.5 bg-gradient-to-r from-[#FF7900] to-[#07A3D1]" />
            <div className="text-sm font-medium tracking-wide uppercase opacity-80">
              Professional Platform
            </div>
          </div>
        </div>

        {/* Enhanced Navigation */}
        <div className="absolute bottom-8 left-12 flex items-center space-x-6">
          <button
            onClick={goToPrevious}
            className="group rounded-full bg-white/10 backdrop-blur-sm p-3 transition-all duration-300 hover:bg-white/20 border border-white/20 hover:border-white/40"
          >
            <ChevronLeft className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" />
          </button>
          
          <div className="flex space-x-3">
            {carouselData.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`relative overflow-hidden rounded-full transition-all duration-500 ${
                  index === currentIndex 
                    ? 'w-12 h-3 bg-white shadow-lg shadow-white/30' 
                    : 'w-8 h-3 bg-white/40 hover:bg-white/60'
                }`}
              >
                {index === currentIndex && (
                  <div className="absolute inset-0 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] opacity-80" />
                )}
              </button>
            ))}
          </div>

          <button
            onClick={goToNext}
            className="group rounded-full bg-white/10 backdrop-blur-sm p-3 transition-all duration-300 hover:bg-white/20 border border-white/20 hover:border-white/40"
          >
            <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Slide counter */}
        <div className="absolute bottom-8 right-12 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
          <span className="text-sm font-medium">
            {currentIndex + 1} / {carouselData.length}
          </span>
        </div>
      </div>
    </div>
  );
}