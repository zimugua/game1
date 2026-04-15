// =============================================
// 音效管理器 - 使用 Web Audio API 合成音效
// =============================================

const Sound = {
  ctx: null,
  initialized: false,

  // 初始化音频上下文（需要用户交互触发）
  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.initialized = true;
      console.log('🔊 音效系统已初始化');
    } catch (e) {
      console.warn('⚠️ 音效系统初始化失败:', e);
    }
  },

  // 确保音频上下文处于运行状态
  ensureContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  // 播放频率
  play(freq, duration, type = 'sine', volume = 0.3) {
    if (!this.ctx) return;
    this.ensureContext();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, this.ctx.currentTime + duration);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },

  // 播放音效（带预设参数）
  playSound(name) {
    if (!this.ctx) return;
    this.ensureContext();
    
    const sounds = {
      // 普攻命中
      hit() {
        Sound.play(200, 0.1, 'square', 0.2);
        setTimeout(() => Sound.play(150, 0.08, 'square', 0.15), 30);
      },
      
      // 普攻挥砍
      swing() {
        Sound.play(300, 0.05, 'sawtooth', 0.1);
      },
      
      // 斩击波
      slash() {
        for (let i = 0; i < 3; i++) {
          setTimeout(() => Sound.play(400 - i * 100, 0.15, 'sawtooth', 0.2), i * 50);
        }
      },
      
      // 旋风剑
      whirlwind() {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => Sound.play(600 + Math.random() * 200, 0.1, 'square', 0.15), i * 60);
        }
      },
      
      // 护盾
      shield() {
        Sound.play(800, 0.3, 'sine', 0.2);
        setTimeout(() => Sound.play(1000, 0.2, 'sine', 0.15), 100);
      },
      
      // 嗜血
      lifesteal() {
        for (let i = 0; i < 4; i++) {
          setTimeout(() => Sound.play(500 + i * 100, 0.15, 'sine', 0.2), i * 80);
        }
      },
      
      // 回血
      heal() {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => Sound.play(600 + i * 150, 0.2, 'sine', 0.15), i * 100);
        }
      },
      
      // 闪避
      dodge() {
        Sound.play(150, 0.1, 'sawtooth', 0.15);
        Sound.play(100, 0.15, 'square', 0.1);
      },
      
      // 玩家受伤
      hurt() {
        Sound.play(150, 0.15, 'sawtooth', 0.25);
        setTimeout(() => Sound.play(100, 0.1, 'square', 0.2), 50);
      },
      
      // Boss攻击
      bossAttack() {
        Sound.play(80, 0.3, 'sawtooth', 0.3);
        Sound.play(60, 0.4, 'square', 0.25);
      },
      
      // Boss受伤
      bossHurt() {
        Sound.play(120, 0.2, 'square', 0.25);
        setTimeout(() => Sound.play(80, 0.15, 'sawtooth', 0.2), 80);
      },
      
      // Boss死亡
      bossDeath() {
        for (let i = 0; i < 8; i++) {
          setTimeout(() => {
            Sound.play(200 - i * 20, 0.3, 'sawtooth', 0.3 - i * 0.03);
          }, i * 100);
        }
      },
      
      // 拾取装备
      pickup() {
        Sound.play(600, 0.1, 'sine', 0.2);
        setTimeout(() => Sound.play(800, 0.1, 'sine', 0.2), 80);
        setTimeout(() => Sound.play(1000, 0.15, 'sine', 0.25), 160);
      },
      
      // 传送门出现
      portalAppear() {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => Sound.play(400 + i * 150, 0.3, 'sine', 0.2), i * 120);
        }
      },
      
      // 传送门进入
      portalEnter() {
        for (let i = 0; i < 6; i++) {
          setTimeout(() => Sound.play(600 + i * 200, 0.15, 'sine', 0.25), i * 50);
        }
      },
      
      // 游戏胜利
      victory() {
        const notes = [523, 659, 784, 1047];
        notes.forEach((n, i) => {
          setTimeout(() => Sound.play(n, 0.4, 'sine', 0.2), i * 200);
        });
      },
      
      // 游戏失败
      defeat() {
        Sound.play(300, 0.5, 'sawtooth', 0.3);
        setTimeout(() => Sound.play(200, 0.5, 'sawtooth', 0.25), 300);
        setTimeout(() => Sound.play(100, 0.8, 'sawtooth', 0.2), 600);
      },
      
      // 小怪受伤
      mobHurt() {
        Sound.play(300, 0.1, 'square', 0.15);
      },
      
      // 小怪死亡
      mobDeath() {
        Sound.play(400, 0.15, 'sawtooth', 0.2);
        setTimeout(() => Sound.play(200, 0.1, 'square', 0.15), 50);
      },
      
      // 技能就绪提示
      skillReady() {
        Sound.play(1000, 0.08, 'sine', 0.15);
      },
      
      // Boss冲刺
      bossDash() {
        Sound.play(100, 0.4, 'sawtooth', 0.35);
        Sound.play(80, 0.5, 'square', 0.25);
      },
      
      // Boss重压
      bossSlam() {
        Sound.play(60, 0.6, 'sawtooth', 0.4);
        Sound.play(50, 0.7, 'square', 0.3);
      },
      
      // Boss火球
      bossFireball() {
        Sound.play(300, 0.2, 'sawtooth', 0.25);
        setTimeout(() => Sound.play(200, 0.15, 'sawtooth', 0.2), 100);
      },
      
      // Boss火球爆炸
      fireballExplode() {
        Sound.play(150, 0.3, 'sawtooth', 0.3);
        Sound.play(100, 0.4, 'square', 0.25);
      },
      
      // Boss魔法攻击
      bossMagic() {
        Sound.play(400, 0.15, 'sine', 0.2);
        setTimeout(() => Sound.play(300, 0.15, 'sine', 0.15), 100);
        setTimeout(() => Sound.play(200, 0.2, 'sawtooth', 0.2), 200);
      },
      
      // Boss普攻
      bossNormalAttack() {
        Sound.play(120, 0.2, 'sawtooth', 0.25);
        Sound.play(80, 0.25, 'square', 0.2);
      },
      
      // Boss技能预警
      bossSkillWarning() {
        Sound.play(200, 0.15, 'square', 0.15);
        Sound.play(150, 0.15, 'sawtooth', 0.1);
      },
      
      // 小怪攻击
      mobAttack() {
        Sound.play(180, 0.12, 'square', 0.15);
      }
    };
    
    if (sounds[name]) {
      sounds[name]();
    } else {
      console.warn('⚠️ 未知音效:', name);
    }
  }
};

// 初始化音效（在用户首次交互时）
document.addEventListener('click', () => Sound.init(), { once: true });
document.addEventListener('keydown', () => Sound.init(), { once: true });
