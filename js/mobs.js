// =============================================
// 小怪系统
// =============================================

const Mobs = {
  list: [],
  spawnTimer: 0,
  waveCount: 0,
  maxWaves: 0,
  mobsPerWave: 0,
  spawning: false,
  
  // 小怪类型定义
  TYPES: {
    // 近战小怪 - 红色，攻击方式为近战冲撞
    melee: {
      name: '小恶灵',
      icon: '👹',
      color: '#e74c3c',
      hp: 25,      // 降低血量，更容易被击杀
      attack: 8,
      speed: 2.5,
      size: 18,
      attackRange: 50,
      attackCd: 1.5,
      behavior: 'chase',
      damage: 10
    },
    // 远程小怪 - 蓝色，发射子弹
    ranged: {
      name: '暗影射手',
      icon: '🏹',
      color: '#3498db',
      hp: 20,      // 降低血量
      attack: 5,
      speed: 1.5,
      size: 16,
      attackRange: 250,
      attackCd: 2,
      behavior: 'ranged',
      damage: 12
    },
    // 治疗小怪 - 绿色，为其他小怪回血
    healer: {
      name: '灵魂祭祀',
      icon: '🧙',
      color: '#2ecc71',
      hp: 30,      // 降低血量
      attack: 3,
      speed: 1.8,
      size: 20,
      attackRange: 100,
      attackCd: 3,
      behavior: 'healer',
      damage: 0,
      healAmount: 15,
      healRange: 150
    }
  },
  
  init(waveCount, mobsPerWave) {
    this.list = [];
    this.waveCount = 0;
    this.maxWaves = waveCount;
    this.mobsPerWave = mobsPerWave;
    this.spawnTimer = 2; // 2秒后开始生成第一波
    this.spawning = true;
  },
  
  update(dt, player, boss) {
    if (!this.spawning) return;
    
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.waveCount < this.maxWaves) {
      this.spawnWave();
      this.waveCount++;
      this.spawnTimer = 5; // 每波间隔5秒
    }
    
    // 检查是否所有波次都生成完毕且小怪都死亡
    if (this.waveCount >= this.maxWaves && this.list.length === 0) {
      this.spawning = false;
    }
    
    // 更新所有小怪
    for (let i = this.list.length - 1; i >= 0; i--) {
      const mob = this.list[i];
      this.updateMob(mob, dt, player, boss);
      
      if (mob.hp <= 0) {
        ParticleSystem.spawn(mob.x, mob.y, 15, {
          color: mob.typeData.color,
          size: rand(3, 8), decay: 0.05, vx: rand(-4, 4), vy: rand(-5, 0)
        });
        this.list.splice(i, 1);
      }
    }
  },
  
  spawnWave() {
    const level = Levels.getLevel(Levels.selectedLevel);
    const difficulty = level.diffLevel;
    
    for (let i = 0; i < this.mobsPerWave; i++) {
      // 根据关卡难度和波次决定生成的小怪类型
      const mobTypes = this.getMobTypesForWave(difficulty, this.waveCount);
      const type = mobTypes[Math.floor(Math.random() * mobTypes.length)];
      
      // 在Boss区域附近生成
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = Levels.selectedLevel >= 3 ? (canvas.width / 2 + side * rand(100, 250)) : rand(100, canvas.width - 200);
      const y = rand(100, canvas.height - 150);
      
      this.createMob(type, x, y);
    }
    
    UI.addCombatLog(`⚠ 第${this.waveCount + 1}波小怪出现！`, '#ff6b6b');
  },
  
  getMobTypesForWave(difficulty, waveCount) {
    // 基础波次 - 只有近战小怪
    if (waveCount === 0) return ['melee'];
    
    const types = ['melee', 'melee'];
    
    // 中期波次 - 加入远程小怪
    if (waveCount >= 1 || difficulty >= 2) {
      types.push('ranged');
    }
    
    // 后期波次 - 加入治疗小怪
    if (waveCount >= 2 && difficulty >= 3) {
      types.push('healer');
    }
    
    // 高难度 - 更多远程和治疗
    if (difficulty >= 4) {
      types.push('ranged', 'ranged', 'healer');
    }
    
    return types;
  },
  
  createMob(type, x, y) {
    const typeData = this.TYPES[type];
    const difficulty = Levels.getLevel(Levels.selectedLevel).diffLevel;
    
    this.list.push({
      x, y,
      type,
      typeData,
      hp: typeData.hp * (1 + difficulty * 0.2),
      maxHp: typeData.hp * (1 + difficulty * 0.2),
      attack: typeData.attack * (1 + difficulty * 0.15),
      speed: typeData.speed,
      size: typeData.size,
      attackCd: 0,
      target: null,
      facing: 1,
      flashTimer: 0,
      skillWarningTimer: 0,  // 技能预警计时器
      vx: 0, vy: 0
    });
  },
  
  updateMob(mob, dt, player, boss) {
    mob.flashTimer = Math.max(0, mob.flashTimer - dt);
    
    // 技能预警计时
    if (mob.skillWarningTimer > 0) {
      mob.skillWarningTimer -= dt;
    }
    
    if (mob.attackCd > 0) {
      mob.attackCd -= dt;
    }
    
    let targetX, targetY;
    
    // 根据行为模式决定目标
    if (mob.typeData.behavior === 'chase' || mob.typeData.behavior === 'ranged') {
      targetX = player.x;
      targetY = player.y;
    } else if (mob.typeData.behavior === 'healer') {
      // 治疗者寻找血量最低的友方
      let lowestHpMob = null;
      let lowestHp = Infinity;
      
      // 检查其他小怪
      for (const m of this.list) {
        if (m !== mob && m.hp < m.maxHp && m.hp < lowestHp) {
          lowestHp = m.hp;
          lowestHpMob = m;
        }
      }
      
      // 如果Boss血量不满也治疗Boss
      if (boss && boss.hp < boss.maxHp && boss.hp < lowestHp) {
        lowestHpMob = boss;
      }
      
      if (lowestHpMob && dist(mob, lowestHpMob) > mob.typeData.healRange) {
        // 靠近目标治疗
        targetX = lowestHpMob.x;
        targetY = lowestHpMob.y;
      } else if (lowestHpMob) {
        // 在治疗范围内，治疗
        if (mob.attackCd <= 0) {
          this.performHeal(mob, lowestHpMob);
          mob.attackCd = mob.typeData.attackCd;
        }
        return; // 停止移动
      } else {
        targetX = player.x;
        targetY = player.y;
      }
    }
    
    const d = dist(mob, { x: targetX, y: targetY });
    
    // 根据类型决定行为
    if (mob.typeData.behavior === 'ranged') {
      // 远程小怪保持距离
      if (d < mob.typeData.attackRange * 0.6) {
        // 太近了，后退
        const angle = Math.atan2(mob.y - targetY, mob.x - targetX);
        mob.x += Math.cos(angle) * mob.speed * dt * 60;
        mob.y += Math.sin(angle) * mob.speed * dt * 60;
      } else if (d > mob.typeData.attackRange) {
        // 太远了，靠近
        this.moveToward(mob, targetX, targetY, dt);
      } else {
        // 攻击
        if (mob.attackCd <= 0) {
          this.performRangedAttack(mob, player);
          mob.attackCd = mob.typeData.attackCd;
        }
      }
    } else {
      // 近战/治疗小怪靠近目标
      if (d > mob.typeData.attackRange * 0.8) {
        this.moveToward(mob, targetX, targetY, dt);
      } else if (mob.typeData.behavior === 'chase') {
        // 攻击前预警（身体变红）
        if (mob.attackCd <= 0.5 && mob.skillWarningTimer <= 0) {
          mob.skillWarningTimer = 0.5; // 预警0.5秒
        }
        // 攻击
        if (mob.attackCd <= 0 && mob.skillWarningTimer <= 0 && dist(mob, player) < mob.typeData.attackRange) {
          this.performMeleeAttack(mob, player);
          mob.attackCd = mob.typeData.attackCd;
        }
      }
    }
    
    // 边界限制
    mob.x = clamp(mob.x, 50, canvas.width - 50);
    mob.y = clamp(mob.y, 80, canvas.height - 80);
    
    // 更新朝向
    if (targetX > mob.x) mob.facing = 1;
    else if (targetX < mob.x) mob.facing = -1;
  },
  
  moveToward(mob, tx, ty, dt) {
    const angle = Math.atan2(ty - mob.y, tx - mob.x);
    mob.x += Math.cos(angle) * mob.speed * dt * 60;
    mob.y += Math.sin(angle) * mob.speed * dt * 60;
  },
  
  performMeleeAttack(mob, player) {
    if (dist(mob, player) < mob.typeData.attackRange && player.invincible <= 0) {
      dealPlayerDamage(mob.typeData.damage, mob.typeData.name);
      ParticleSystem.spawnHitEffect(player.x, player.y - 30, mob.typeData.color);
    }
  },
  
  performRangedAttack(mob, player) {
    const angle = Math.atan2(player.y - mob.y, player.x - mob.x);
    Game.mobProjectiles.push({
      x: mob.x, y: mob.y - 20,
      vx: Math.cos(angle) * 180,
      vy: Math.sin(angle) * 180,
      angle: angle,
      life: 3,
      damage: mob.typeData.damage,
      r: 8,
      color: mob.typeData.color
    });
    
    ParticleSystem.create(mob.x, mob.y - 20, {
      color: mob.typeData.color,
      size: rand(4, 8), decay: 0.1,
      vx: Math.cos(angle) * 5, vy: Math.sin(angle) * 5
    });
  },
  
  performHeal(mob, target) {
    if (target.hp < target.maxHp) {
      const healAmount = mob.typeData.healAmount;
      if (target === Game.boss) {
        target.hp = Math.min(target.maxHp, target.hp + healAmount);
      } else if (target.hp !== undefined) {
        target.hp = Math.min(target.maxHp, target.hp + healAmount);
      }
      
      // 治疗特效
      ParticleSystem.spawn(target.x, target.y - 30, 12, {
        color: '#2ecc71',
        size: rand(5, 12), decay: 0.04,
        vx: rand(-2, 2), vy: rand(-5, -2)
      });
      
      UI.addCombatLog(`${mob.typeData.icon} ${mob.typeData.name} 治疗了 ${target === Game.boss ? 'Boss' : '队友'} +${healAmount}HP`, '#2ecc71');
    }
  },
  
  draw(ctx) {
    for (const mob of this.list) {
      this.drawMob(ctx, mob);
    }
  },
  
  drawMob(ctx, mob) {
    ctx.save();
    ctx.translate(mob.x, mob.y);
    if (mob.facing < 0) ctx.scale(-1, 1);
    
    const t = Date.now() / 1000;
    const bounce = Math.sin(t * 4 + mob.x) * 3;
    
    // 受伤闪烁
    if (mob.flashTimer > 0) {
      ctx.globalAlpha = 0.5 + Math.sin(mob.flashTimer * 20) * 0.5;
    }
    
    // 技能预警 - 身体变红
    if (mob.skillWarningTimer > 0) {
      const warningAlpha = 0.3 + Math.sin(Date.now() * 0.02) * 0.2;
      ctx.fillStyle = `rgba(255, 0, 0, ${warningAlpha})`;
      ctx.beginPath();
      ctx.arc(0, -mob.size * 0.5, mob.size * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // 小怪光晕
    const grad = ctx.createRadialGradient(0, -mob.size/2, 0, 0, -mob.size/2, mob.size * 1.5);
    grad.addColorStop(0, mob.typeData.color + '40');
    grad.addColorStop(1, mob.typeData.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -mob.size/2, mob.size * 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // 根据类型绘制不同形状（预警时变红）
    const bodyColor = mob.skillWarningTimer > 0 ? '#ff0000' : mob.typeData.color;
    
    if (mob.type === 'melee') {
      // 近战 - 三角形
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(0, -mob.size * 2 + bounce);
      ctx.lineTo(-mob.size, 0 + bounce);
      ctx.lineTo(mob.size, 0 + bounce);
      ctx.closePath();
      ctx.fill();
      
      // 眼睛
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-4, -mob.size * 0.6 + bounce, 3, 0, Math.PI * 2);
      ctx.arc(4, -mob.size * 0.6 + bounce, 3, 0, Math.PI * 2);
      ctx.fill();
      
    } else if (mob.type === 'ranged') {
      // 远程 - 菱形
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(0, -mob.size * 2 + bounce);
      ctx.lineTo(mob.size * 0.8, -mob.size + bounce);
      ctx.lineTo(0, 0 + bounce);
      ctx.lineTo(-mob.size * 0.8, -mob.size + bounce);
      ctx.closePath();
      ctx.fill();
      
      // 眼睛
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-3, -mob.size * 0.8 + bounce, 3, 0, Math.PI * 2);
      ctx.arc(3, -mob.size * 0.8 + bounce, 3, 0, Math.PI * 2);
      ctx.fill();
      
      // 弓
      ctx.strokeStyle = '#8b4513';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mob.size, -mob.size * 0.5 + bounce, 8, -Math.PI * 0.3, Math.PI * 0.3);
      ctx.stroke();
      
    } else if (mob.type === 'healer') {
      // 治疗 - 六边形
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(angle) * mob.size;
        const py = Math.sin(angle) * mob.size * 0.6 - mob.size * 0.5 + bounce;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      
      // 十字
      ctx.fillStyle = '#fff';
      ctx.fillRect(-4, -mob.size * 0.8 + bounce, 8, 3);
      ctx.fillRect(-1.5, -mob.size * 1.1 + bounce, 3, 9);
    }
    
    // 血条
    const hpRatio = mob.hp / mob.maxHp;
    const barWidth = mob.size * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-barWidth/2, -mob.size * 2.5 - 10, barWidth, 4);
    ctx.fillStyle = hpRatio > 0.5 ? '#2ecc71' : hpRatio > 0.25 ? '#f1c40f' : '#e74c3c';
    ctx.fillRect(-barWidth/2, -mob.size * 2.5 - 10, barWidth * hpRatio, 4);
    
    ctx.restore();
  },
  
  clear() {
    this.list = [];
    this.spawning = false;
  }
};
