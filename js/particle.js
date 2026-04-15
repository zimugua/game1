// =============================================
// 粒子系统
// =============================================

const ParticleSystem = {
  particles: [],
  
  create(x, y, opts = {}) {
    this.particles.push(new GameParticle(x, y, opts));
  },
  
  spawn(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      this.create(x, y, opts);
    }
  },
  
  spawnHitEffect(x, y, color = '#ff6b6b') {
    // 命中冲击粒子
    this.spawn(x, y, 12, {
      color,
      size: rand(4, 10),
      decay: rand(0.04, 0.08),
      vx: rand(-5, 5),
      vy: rand(-5, 1),
      shape: 'circle'
    });
    // 火花
    this.spawn(x, y, 8, {
      color: '#fff',
      size: rand(2, 5),
      decay: 0.08,
      vx: rand(-6, 6),
      vy: rand(-6, 0),
      shape: 'spark',
      gravity: 0.05
    });
  },
  
  spawnSkillEffect(x, y, type) {
    const configs = {
      skill1: [
        { color: '#4d96ff', count: 25, size: [6, 16], shape: 'circle' },
        { color: '#74b9ff', count: 15, shape: 'spark' },
        { color: '#fff', count: 8, shape: 'star', decay: 0.02 }
      ],
      skill2: [
        { color: '#a855f7', count: 40, size: [10, 24], shape: 'circle' },
        { color: '#ffd93d', count: 20, shape: 'star', decay: 0.025 },
        { color: '#e056fd', count: 15, shape: 'spark' }
      ],
      dodge: [
        { color: 'rgba(100, 200, 255, 0.8)', count: 25, size: [4, 12], shape: 'circle', gravity: -0.05, decay: 0.03 }
      ],
      playerAttack: [
        { color: '#ffd700', count: 15, size: [3, 8], shape: 'spark' },
        { color: '#fff', count: 8, size: [2, 4], shape: 'star' }
      ]
    };
    
    const cfgs = configs[type] || configs.skill1;
    cfgs.forEach(cfg => {
      this.spawn(x, y, cfg.count, {
        color: cfg.color,
        size: rand(cfg.size ? cfg.size[0] : 4, cfg.size ? cfg.size[1] : 12),
        shape: cfg.shape || 'circle',
        decay: cfg.decay ?? rand(0.03, 0.07),
        gravity: cfg.gravity ?? 0.08,
        vx: rand(-7, 7),
        vy: rand(-8, -1)
      });
    });
  },
  
  spawnExplosion(x, y, color = '#ff6b00') {
    // 爆炸中心粒子
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2;
      const speed = rand(3, 8);
      this.create(x, y, {
        color: i % 2 === 0 ? color : '#fff',
        size: rand(4, 12),
        decay: rand(0.02, 0.05),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        shape: i % 3 === 0 ? 'star' : 'circle',
        gravity: 0.05
      });
    }
  },
  
  spawnTreasureOpen(x, y) {
    // 宝箱开启金色粒子
    const colors = ['#ffd700', '#ffec8b', '#fff8dc', '#ffd93d', '#ffb347'];
    for (let i = 0; i < 50; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = rand(2, 10);
      this.create(x, y, {
        color: colors[Math.floor(Math.random() * colors.length)],
        size: rand(3, 10),
        decay: rand(0.01, 0.04),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(2, 5),
        shape: Math.random() > 0.5 ? 'star' : 'circle',
        gravity: 0.08
      });
    }
  },
  
  spawnBossWarning(x, y, color = '#ff0000') {
    for (let i = 0; i < 20; i++) {
      this.create(x, y, {
        color,
        size: rand(5, 12),
        decay: 0.06,
        vx: rand(-4, 4),
        vy: rand(-8, -2),
        shape: 'spark',
        gravity: 0.1
      });
    }
  },
  
  spawnBossRage(x, y) {
    // Boss红温粒子
    for (let i = 0; i < 40; i++) {
      this.create(x, y, {
        color: Math.random() > 0.5 ? '#ff0000' : '#ff4500',
        size: rand(6, 16),
        decay: rand(0.02, 0.05),
        vx: rand(-8, 8),
        vy: rand(-12, -2),
        shape: Math.random() > 0.3 ? 'circle' : 'spark',
        gravity: 0.1
      });
    }
  },
  
  spawnBossDeath(x, y) {
    for (let i = 0; i < 80; i++) {
      this.create(x, y, {
        color: ['#ff6b6b', '#ffd93d', '#a855f7', '#fff', '#4d96ff'][i % 5],
        size: rand(6, 20),
        decay: rand(0.01, 0.03),
        vx: rand(-12, 12),
        vy: rand(-15, 3),
        shape: i % 4 === 0 ? 'star' : 'circle',
        gravity: 0.06
      });
    }
  },
  
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  },
  
  draw(ctx) {
    this.particles.forEach(p => p.draw(ctx));
  },
  
  clear() {
    this.particles = [];
  }
};

class GameParticle {
  constructor(x, y, opts = {}) {
    this.x = x;
    this.y = y;
    this.vx = opts.vx ?? rand(-3, 3);
    this.vy = opts.vy ?? rand(-4, -1);
    this.life = opts.life ?? 1.0;
    this.decay = opts.decay ?? rand(0.02, 0.05);
    this.size = opts.size ?? rand(3, 8);
    this.color = opts.color ?? '#ff6b6b';
    this.gravity = opts.gravity ?? 0.1;
    this.shape = opts.shape ?? 'circle';
    this.alpha = 1;
    this.rotation = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-0.2, 0.2);
  }
  
  update(dt) {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.vx *= 0.97;
    this.life -= this.decay;
    this.alpha = Math.max(0, this.life);
    this.size *= 0.98;
    this.rotation += this.rotSpeed;
  }
  
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    
    if (this.shape === 'spark') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = Math.max(1, this.size * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, -this.size);
      ctx.lineTo(0, this.size);
      ctx.stroke();
    } else if (this.shape === 'star') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI / 5) - Math.PI / 2;
        const b = (i * 4 * Math.PI / 5 + 2 * Math.PI / 5) - Math.PI / 2;
        if (i === 0) {
          ctx.moveTo(Math.cos(a) * this.size, Math.sin(a) * this.size);
        } else {
          ctx.lineTo(Math.cos(a) * this.size, Math.sin(a) * this.size);
        }
        ctx.lineTo(Math.cos(b) * this.size * 0.4, Math.sin(b) * this.size * 0.4);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, this.size), 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
}
