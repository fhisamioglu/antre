'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Building2, 
  Users, 
  TrendingUp, 
  Handshake,
  Shield,
  Clock
} from 'lucide-react';

interface StatItem {
  icon: React.ReactNode;
  value: number;
  suffix: string;
  label: string;
  description: string;
}

interface AnimatedCounterProps {
  end: number;
  duration?: number;
  suffix?: string;
  isVisible: boolean;
}

function AnimatedCounter({ end, duration = 2000, suffix = '', isVisible }: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    if (!isVisible) {
      setCount(0);
      countRef.current = 0;
      return;
    }

    const startTime = performance.now();
    
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      
      const currentCount = Math.floor(easeOutQuart * end);
      
      if (currentCount !== countRef.current) {
        countRef.current = currentCount;
        setCount(currentCount);
      }
      
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    
    rafRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [end, duration, isVisible]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(0) + 'K';
    }
    return num.toString();
  };

  return (
    <span>
      {formatNumber(count)}{suffix}
    </span>
  );
}

export function StatsSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const stats: StatItem[] = [
    {
      icon: <Building2 className="h-6 w-6" />,
      value: 500,
      suffix: '+',
      label: 'Aktif İlan',
      description: 'Satılık hazır şirketler',
    },
    {
      icon: <Handshake className="h-6 w-6" />,
      value: 150,
      suffix: '+',
      label: 'Tamamlanan Satış',
      description: 'Başarılı işlemler',
    },
    {
      icon: <Users className="h-6 w-6" />,
      value: 2500,
      suffix: '+',
      label: 'Kayıtlı Kullanıcı',
      description: 'Güvenilir topluluk',
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      value: 50,
      suffix: 'M+',
      label: '₺ İşlem Hacmi',
      description: 'Toplam satış değeri',
    },
  ];

  const trustIndicators = [
    {
      icon: <Shield className="h-5 w-5" />,
      text: 'KYC Doğrulama',
    },
    {
      icon: <Clock className="h-5 w-5" />,
      text: '7/24 Destek',
    },
    {
      icon: <Handshake className="h-5 w-5" />,
      text: 'Güvenli Escrow',
    },
  ];

  return (
    <section ref={sectionRef} className="py-20 bg-muted/30">
      <div className="container max-w-6xl">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">
            Platform İstatistikleri
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Türkiye'nin en büyük startup ve SME pazarında güvenle işlem yapın.
            Rakamlarla büyüyen topluluğumuz.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="border-0 shadow-lg bg-gradient-to-br from-card to-muted/50">
              <CardContent className="p-6 text-center">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
                  {stat.icon}
                </div>
                <div className="text-3xl md:text-4xl font-bold text-primary mb-1">
                  <AnimatedCounter 
                    end={stat.value} 
                    suffix={stat.suffix}
                    isVisible={isVisible}
                    duration={2500}
                  />
                </div>
                <div className="font-semibold mb-1">{stat.label}</div>
                <div className="text-sm text-muted-foreground">{stat.description}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Trust Indicators */}
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          {trustIndicators.map((indicator, index) => (
            <div 
              key={index}
              className="inline-flex items-center gap-2 bg-background border rounded-full px-4 py-2 text-sm"
            >
              <span className="text-primary">{indicator.icon}</span>
              <span>{indicator.text}</span>
            </div>
          ))}
        </div>

        {/* Live Badge */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 rounded-full px-4 py-1.5 text-sm font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Canlı İstatistikler
          </div>
        </div>
      </div>
    </section>
  );
}
