import React, { useEffect, useRef } from 'react';
import { EffectType } from '../types';

interface EffectsOverlayProps {
  effect: EffectType;
}

const EffectsOverlay: React.FC<EffectsOverlayProps> = ({ effect }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // FIX: Explicitly initialize useRef with `undefined` to resolve type ambiguity.
  const animationFrameId = useRef<number | undefined>(undefined);
  const particles = useRef<any[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !effect) {
        if(animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
        return;
    };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let stopped = false;

    const resizeCanvas = () => {
        if(canvas.parentElement) {
            canvas.width = canvas.parentElement.clientWidth;
            canvas.height = canvas.parentElement.clientHeight;
        }
    };
    
    const initParticles = () => {
        particles.current = [];
        const particleCount = effect === 'snow' ? 200 : 5;
        for (let i = 0; i < particleCount; i++) {
            if (effect === 'snow') {
                particles.current.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    radius: Math.random() * 3 + 1,
                    density: Math.random() * particleCount,
                });
            } else if (effect === 'fireworks') {
                 particles.current.push(new Firework(canvas.width, canvas.height));
            }
        }
    };

    const draw = () => {
      if (stopped || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (effect === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        for (let i = 0; i < particles.current.length; i++) {
            const p = particles.current[i];
            ctx.moveTo(p.x, p.y);
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2, true);
        }
        ctx.fill();
        updateSnow();
      } else if (effect === 'fireworks') {
         particles.current.forEach((firework, index) => {
            if (!firework.done) {
                firework.update();
                firework.draw(ctx);
            } else {
                 particles.current.splice(index, 1, new Firework(canvas.width, canvas.height));
            }
        });
      }
      
      animationFrameId.current = requestAnimationFrame(draw);
    };

    const updateSnow = () => {
      for (let i = 0; i < particles.current.length; i++) {
        const p = particles.current[i];
        p.y += Math.cos(p.density) + 1 + p.radius / 2;
        p.x += Math.sin(0) * 2;
        if (p.x > canvas.width + 5 || p.x < -5 || p.y > canvas.height) {
            particles.current[i] = { ...p, x: Math.random() * canvas.width, y: -10 };
        }
      }
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    initParticles();
    draw();

    return () => {
        stopped = true;
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
        window.removeEventListener('resize', resizeCanvas);
    };
  }, [effect]);

  if (!effect) return null;

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10" />;
};


// --- Firework Simulation ---
class Firework {
    constructor(private canvasWidth: number, private canvasHeight: number) {
        this.firework = new Particle(Math.random() * canvasWidth, canvasHeight, true, canvasWidth, canvasHeight);
        this.exploded = false;
        this.particles = [];
    }
    private firework: Particle;
    private exploded: boolean;
    private particles: Particle[];
    public done = false;

    update() {
        if (!this.exploded) {
            this.firework.applyForce({x: 0, y: -0.2}); // gravity
            this.firework.update();
            if (this.firework.vel.y >= 0) {
                this.exploded = true;
                this.explode();
            }
        }
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].applyForce({x: 0, y: 0.1}); // gravity
            this.particles[i].update();
            if (this.particles[i].done) {
                this.particles.splice(i, 1);
            }
        }
        if (this.exploded && this.particles.length === 0) {
            this.done = true;
        }
    }
    
    explode() {
        const count = 100;
        const color = `hsl(${Math.random() * 360}, 100%, 50%)`;
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(this.firework.pos.x, this.firework.pos.y, false, this.canvasWidth, this.canvasHeight, color));
        }
    }

    draw(ctx: CanvasRenderingContext2D) {
        if (!this.exploded) {
            this.firework.draw(ctx);
        }
        for (const particle of this.particles) {
            particle.draw(ctx);
        }
    }
}

class Particle {
    public pos: {x: number, y: number};
    public vel: {x: number, y: number};
    private acc: {x: number, y: number};
    private lifespan: number;
    public done = false;

    constructor(x: number, y: number, private isFirework: boolean, private canvasWidth: number, private canvasHeight: number, private color?: string) {
        this.pos = { x, y };
        this.lifespan = 255;
        if (isFirework) {
            this.vel = { x: 0, y: -(Math.random() * 6 + 10) };
        } else {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 6 + 2;
            this.vel = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
        }
        this.acc = { x: 0, y: 0 };
    }

    applyForce(force: {x: number, y: number}) {
        this.acc.x += force.x;
        this.acc.y += force.y;
    }

    update() {
        if (!this.isFirework) {
            this.vel.x *= 0.95;
            this.vel.y *= 0.95;
            this.lifespan -= 4;
            if (this.lifespan < 0) this.done = true;
        }
        this.vel.x += this.acc.x;
        this.vel.y += this.acc.y;
        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;
        this.acc.x = 0;
        this.acc.y = 0;
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.globalAlpha = this.isFirework ? 1 : this.lifespan / 255;
        ctx.fillStyle = this.color || '#ffffff';
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.isFirework ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

export default EffectsOverlay;