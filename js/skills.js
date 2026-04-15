// =============================================
// 技能系统 - 增强版
// =============================================

const Skills = {
  effects: [],
  
  addEffect(type, x, y, opts = {}) {
    this.effects.push({
      type, x, y,
      life: opts.life || 1,
      maxLife: opts.life || 1,
      color: opts.color || '#fff',
      dx: opts.dx || 1,
      dy: opts.dy || 0,
      ...opts
    });
  },
  
  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt * 1.5;
      if (this.effects[i].life <= 0) {
        this.effects.splice(i, 1);
      }
    }
  },
  
  draw(ctx, gameState) {
    this.effects.forEach(ef => {
      const alpha = Math.max(0, ef.life / ef.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      
      switch (ef.type) {
        case 'slash_wave': this.drawSlashWave(ctx, ef); break;
        case 'explosion': this.drawExplosion(ctx, ef); break;
        case 'energy_beam': this.drawEnergyBeam(ctx, ef); break;
        case 'player_attack_trail': this.drawAttackTrail(ctx, ef); break;
        case 'boss_skill_aoe': this.drawBossSkillAOE(ctx, ef); break;
        case 'tornado': this.drawTornado(ctx, ef); break;
        case 'shield': this.drawShield(ctx, ef); break;
        case 'charge': this.drawCharge(ctx, ef); break;
        case 'sword_beam': this.drawSwordBeam(ctx, ef); break;
        case 'heal_wave': this.drawHealWave(ctx, ef); break;
      }
      
      ctx.restore();
    });
  },
  
  drawSlashWave(ctx, ef) {
    // 剑气波 - 向前的月牙形
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 6 + ef.life * 10;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 30;
    ctx.lineCap = 'round';
    
    const progress = 1 - ef.life;
    const beamLen = progress * 250;
    const startX = ef.x;
    const startY = ef.y;
    const endX = ef.x + ef.dx * beamLen;
    const endY = ef.y + ef.dy * beamLen;
    
    // 剑气主体
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    // 月牙形状
    const perpX = -ef.dy;
    const perpY = ef.dx;
    ctx.lineWidth = 4 + ef.life * 8;
    ctx.beginPath();
    ctx.moveTo(endX + perpX * 30 * ef.life, endY + perpY * 30 * ef.life);
    ctx.quadraticCurveTo(
      (startX + endX) / 2 + perpX * 50 * ef.life,
      (startY + endY) / 2 + perpY * 50 * ef.life,
      endX - perpX * 30 * ef.life, endY - perpY * 30 * ef.life
    );
    ctx.stroke();
    
    // 剑尖
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(endX, endY, 10 + ef.life * 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawSwordBeam(ctx, ef) {
    // 剑气 - 更炫酷的版本
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 8 + ef.life * 6;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 40;
    
    const progress = 1 - ef.life;
    const beamLen = progress * 300;
    
    // 主剑气
    ctx.beginPath();
    ctx.moveTo(ef.x, ef.y);
    ctx.lineTo(ef.x + ef.dx * beamLen, ef.y + ef.dy * beamLen);
    ctx.stroke();
    
    // 能量光晕
    ctx.lineWidth = 20;
    ctx.globalAlpha = ef.life * 0.3;
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(ef.x, ef.y);
    ctx.lineTo(ef.x + ef.dx * beamLen, ef.y + ef.dy * beamLen);
    ctx.stroke();
    
    ctx.globalAlpha = ef.life;
    
    // 剑气头部光芒
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ef.x + ef.dx * beamLen, ef.y + ef.dy * beamLen, 15, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawExplosion(ctx, ef) {
    const r = (1 - ef.life) * 180;
    
    // 外圈
    const grad1 = ctx.createRadialGradient(ef.x, ef.y, r * 0.2, ef.x, ef.y, r);
    grad1.addColorStop(0, ef.color + '60');
    grad1.addColorStop(0.5, ef.color + '30');
    grad1.addColorStop(1, ef.color + '00');
    ctx.fillStyle = grad1;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
    ctx.fill();
    
    // 爆炸环
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    
    // 中心闪光
    if (ef.life > 0.6) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 20 * ef.life, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.shadowBlur = 0;
  },
  
  drawEnergyBeam(ctx, ef) {
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 8 + ef.life * 6;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 25;
    ctx.lineCap = 'round';
    
    const beamLen = (1 - ef.life) * 200;
    ctx.beginPath();
    ctx.moveTo(ef.x, ef.y);
    ctx.lineTo(ef.x + ef.dx * beamLen, ef.y + ef.dy * beamLen);
    ctx.stroke();
    
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ef.x + ef.dx * beamLen, ef.y + ef.dy * beamLen, 10, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawAttackTrail(ctx, ef) {
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 4 + ef.life * 6;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 20;
    ctx.lineCap = 'round';
    
    const radius = 70 * (1 - ef.life * 0.5);
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, radius, ef.startAngle, ef.endAngle * ef.life);
    ctx.stroke();
    
    // 光点
    ctx.fillStyle = '#fff';
    const angle = ef.startAngle + (ef.endAngle - ef.startAngle) * ef.life;
    ctx.beginPath();
    ctx.arc(ef.x + Math.cos(angle) * radius, ef.y + Math.sin(angle) * radius, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawBossSkillAOE(ctx, ef) {
    const r = ef.radius * (1.5 - ef.life);
    const alpha = ef.life * 0.6;
    
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 5;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
    ctx.stroke();
    
    const grad = ctx.createRadialGradient(ef.x, ef.y, 0, ef.x, ef.y, r);
    grad.addColorStop(0, ef.color + '50');
    grad.addColorStop(1, ef.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawTornado(ctx, ef) {
    // 旋风特效
    const r = (1 - ef.life) * 100 + 20;
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 5;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 30;
    
    const t = Date.now() / 100;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const offset = (i / 3) * Math.PI * 2;
      for (let a = 0; a < Math.PI * 4; a += 0.2) {
        const rr = r * (a / (Math.PI * 4));
        const px = ef.x + Math.cos(a + t + offset) * rr;
        const py = ef.y + Math.sin(a + t + offset) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    
    // 中心
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawShield(ctx, ef) {
    // 护盾特效
    const r = 50;
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 6;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 30;
    
    // 六边形护盾
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = ef.x + Math.cos(angle) * r;
      const py = ef.y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    
    // 填充
    const grad = ctx.createRadialGradient(ef.x, ef.y, 0, ef.x, ef.y, r);
    grad.addColorStop(0, ef.color + '30');
    grad.addColorStop(1, ef.color + '00');
    ctx.fillStyle = grad;
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },
  
  drawCharge(ctx, ef) {
    // 聚能特效
    const r = (1 - ef.life) * 150 + 10;
    const pulse = Math.sin(Date.now() / 50) * 0.2 + 0.8;
    
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 8;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 40;
    
    // 多层圆环
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = ef.life * (0.8 - i * 0.2);
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, r * (1 - i * 0.2) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 中心能量球
    ctx.globalAlpha = ef.life;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, 15 + (1 - ef.life) * 10, 0, Math.PI * 2);
    ctx.fill();
    
    // 能量线条
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Date.now() / 200;
      ctx.beginPath();
      ctx.moveTo(ef.x, ef.y);
      ctx.lineTo(ef.x + Math.cos(angle) * r, ef.y + Math.sin(angle) * r);
      ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
  },

  drawHealWave(ctx, ef) {
    // 回血波浪特效
    const r = (1 - ef.life) * 100 + 30;
    const alpha = ef.life;
    
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 6;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = ef.color;
    ctx.shadowBlur = 25;
    
    // 多层圆环
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    
    // 中心绿色光芒
    const grad = ctx.createRadialGradient(ef.x, ef.y, 0, ef.x, ef.y, 40);
    grad.addColorStop(0, ef.color + '60');
    grad.addColorStop(1, ef.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, 40, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
  },

  clear() {
    this.effects = [];
  }
};

// =============================================
// 技能执行函数
// =============================================

function performNormalAttack(player, target, gameState) {
  const attackRange = 120;
  const playerPos = { x: player.x, y: player.y - 30 };
  
  // 优先攻击范围内最近的目标（小怪或Boss）
  let attackTarget = null;
  let minDist = Infinity;
  
  // 检查小怪
  for (const mob of Mobs.list) {
    const d = dist(playerPos, { x: mob.x, y: mob.y - mob.size });
    if (d < attackRange && d < minDist) {
      minDist = d;
      attackTarget = { type: 'mob', obj: mob, x: mob.x, y: mob.y };
    }
  }
  
  // 检查Boss（如果小怪不在攻击范围内才攻击Boss）
  if (target && target.hp > 0 && !target.phaseTransitioning && (!attackTarget || minDist >= attackRange * 0.7)) {
    const bossD = dist(playerPos, { x: target.x, y: target.y - 40 });
    if (bossD < attackRange && bossD < minDist) {
      minDist = bossD;
      attackTarget = { type: 'boss', obj: target, x: target.x, y: target.y };
    }
  }
  
  if (!attackTarget) {
    UI.addCombatLog('距离过远！', '#888');
    return;
  }

  // 普攻动作
  player.attackAnim = 0.8;
  player.isAttacking = true;
  setTimeout(() => player.isAttacking = false, 200);

  // 普攻特效 - 挥砍轨迹
  const angle = Math.atan2(attackTarget.y - player.y, attackTarget.x - player.x);
  Skills.addEffect('player_attack_trail', player.x, player.y - 30, {
    life: 0.4, color: '#ffd700',
    startAngle: angle - 0.8, endAngle: angle + 0.8
  });

  // 普攻粒子
  ParticleSystem.spawnSkillEffect(attackTarget.x, attackTarget.y - 50, 'playerAttack');
  ParticleSystem.spawnHitEffect(attackTarget.x + rand(-15, 15), attackTarget.y - 50 + rand(-15, 15), '#ffd700');

  // 计算伤害
  let baseDmg = player.attack;
  const isCrit = Math.random() < player.critRate;
  const critMult = isCrit ? 2 : 1;
  let dmg = Math.round(baseDmg * (0.9 + Math.random() * 0.3) * critMult);

  if (player.buffs.attack > 0) dmg = Math.round(dmg * 1.5);
  if (player.buffs.damageBoost > 0) dmg = Math.round(dmg * 1.5);

  // 对目标造成伤害
  if (attackTarget.type === 'mob') {
    attackTarget.obj.hp = Math.max(0, attackTarget.obj.hp - dmg);
    attackTarget.obj.flashTimer = 0.2;
  } else {
    attackTarget.obj.hp = Math.max(0, attackTarget.obj.hp - dmg);
    gameState.stats.damage += dmg;
  }
  
  player.combo++;
  player.comboTimer = 3;

  // 伤害数字
  const targetName = attackTarget.type === 'mob' ? attackTarget.obj.typeData.name : attackTarget.obj.name;
  UI.showFloatText(attackTarget.x + rand(-20, 20), attackTarget.y - 80 + rand(-15, 15),
    isCrit ? `💥${dmg}` : String(dmg), isCrit ? '#ffd93d' : '#fff', isCrit ? 32 : 24);

  UI.addCombatLog(`⚔ 攻击${targetName} ${dmg}${isCrit ? ' 暴击！' : ''}`, isCrit ? '#ffd93d' : '#fff');

  if (player.skills.normal.cd <= 0) {
    player.skills.normal.cd = player.skills.normal.maxCd * (1 - player.cdBonus);
  }

  // 吸血效果
  if (player.buffs.lifeSteal > 0) {
    const healAmt = Math.round(dmg * player.buffs.lifeSteal);
    player.hp = Math.min(player.maxHp, player.hp + healAmt);
    UI.addCombatLog(`💉 吸血 +${healAmt}HP`, '#2ecc71');
  }
}

function performSkill1(player, target, gameState) {
  // K键 - 斩击波
  if (player.skills.skill1.cd > 0) {
    UI.addCombatLog('技能冷却中...', '#888');
    return;
  }
  if (!target || target.hp <= 0) return;
  
  player.attackAnim = 1;
  player.isAttacking = true;
  setTimeout(() => player.isAttacking = false, 350);
  
  // 炫酷剑气特效
  const angle = player.facing > 0 ? 0 : Math.PI;
  Skills.addEffect('sword_beam', player.x, player.y - 30, {
    life: 0.8, color: '#00d4ff', dx: player.facing, dy: 0
  });
  
  // 剑气粒子
  for (let i = 0; i < 20; i++) {
    setTimeout(() => {
      ParticleSystem.create(player.x + player.facing * i * 15, player.y - 30 + rand(-10, 10), {
        color: '#00d4ff', size: rand(3, 8), decay: 0.05,
        vx: player.facing * rand(5, 10), vy: rand(-2, 2)
      });
    }, i * 20);
  }
  
  // 伤害
  let baseDmg = player.attack;
  const isCrit = Math.random() < player.critRate;
  const skillBonus = 1 + player.skillBonus;
  let dmg = Math.round((baseDmg * 4 + 60) * skillBonus * (isCrit ? 2.5 : 1));
  
  if (player.buffs.attack > 0) dmg = Math.round(dmg * 1.5);
  if (player.buffs.damageBoost > 0) dmg = Math.round(dmg * 1.5);
  
  target.hp = Math.max(0, target.hp - dmg);
  gameState.stats.damage += dmg;
  player.mp = Math.max(0, player.mp - 20);
  
  UI.showFloatText(target.x, target.y - 100, isCrit ? `💥💥${dmg}` : `⚡${dmg}`, '#00d4ff', 36);
  UI.addCombatLog(`🗡️ 斩击波！${dmg}`, '#00d4ff');
  
  // 对范围内的小怪也造成伤害
  Mobs.list.forEach(mob => {
    if (Math.abs(mob.x - player.x) < 300 && Math.abs(mob.y - player.y) < 100) {
      mob.hp -= dmg * 0.5;
      ParticleSystem.spawnHitEffect(mob.x, mob.y, '#00d4ff');
    }
  });
  
  player.skills.skill1.cd = player.skills.skill1.maxCd * (1 - player.cdBonus);
  
  if (player.buffs.lifeSteal > 0) {
    const healAmt = Math.round(dmg * player.buffs.lifeSteal);
    player.hp = Math.min(player.maxHp, player.hp + healAmt);
  }
}

function performSkill2(player, target, gameState) {
  // U键 - 旋风剑
  if (player.skills.skill2.cd > 0) {
    UI.addCombatLog('技能冷却中...', '#888');
    return;
  }
  if (!target || target.hp <= 0) return;
  
  player.attackAnim = 1.2;
  player.isAttacking = true;
  setTimeout(() => player.isAttacking = false, 600);
  
  // 旋转攻击特效
  let rotCount = 0;
  const rotInterval = setInterval(() => {
    if (rotCount >= 6) {
      clearInterval(rotInterval);
      return;
    }
    
    Skills.addEffect('tornado', player.x, player.y - 30, {
      life: 0.4, color: '#00ff88'
    });
    
    ParticleSystem.spawnSkillEffect(player.x, player.y - 30, 'skill1');
    
    // 对范围内敌人造成伤害
    const dmg = Math.round(player.attack * 1.5);
    
    if (target && target.hp > 0) {
      const d = dist(player, { x: target.x, y: target.y - 40 });
      if (d < 150) {
        target.hp = Math.max(0, target.hp - dmg);
        gameState.stats.damage += dmg;
        ParticleSystem.spawnHitEffect(target.x, target.y - 50, '#00ff88');
      }
    }
    
    // 对小怪造成范围伤害
    Mobs.list.forEach(mob => {
      if (dist(player, mob) < 120) {
        mob.hp -= dmg;
        ParticleSystem.spawnHitEffect(mob.x, mob.y, '#00ff88');
      }
    });
    
    rotCount++;
  }, 80);
  
  player.mp = Math.max(0, player.mp - 30);
  UI.addCombatLog('🌀 旋风剑！', '#00ff88');
  
  player.skills.skill2.cd = player.skills.skill2.maxCd * (1 - player.cdBonus);
  
  if (player.buffs.lifeSteal > 0) {
    const healAmt = Math.round(player.attack * 1.5 * player.buffs.lifeSteal * 2);
    player.hp = Math.min(player.maxHp, player.hp + healAmt);
  }
}

function performSkill3(player, gameState) {
  // I键 - 防护盾
  if (player.skills.skill3.cd > 0) {
    UI.addCombatLog('技能冷却中...', '#888');
    return;
  }
  
  player.invincible = 3; // 3秒无敌
  player.buffs.shield = 3;
  
  // 护盾特效
  Skills.addEffect('shield', player.x, player.y - 30, {
    life: 3, color: '#4d96ff'
  });
  
  ParticleSystem.spawnSkillEffect(player.x, player.y - 30, 'dodge');
  
  UI.addCombatLog('🛡️ 开启防护盾！3秒无敌', '#4d96ff');
  UI.showFloatText(player.x, player.y - 80, '🛡️ 无敌', '#4d96ff', 24);
  
  player.skills.skill3.cd = player.skills.skill3.maxCd * (1 - player.cdBonus);
}

function performSkill4(player, target, gameState) {
  // L键 - 伤害增强+吸血
  if (player.skills.skill4.cd > 0) {
    UI.addCombatLog('技能冷却中...', '#888');
    return;
  }
  
  player.buffs.damageBoost = 8; // 8秒伤害+50%
  player.buffs.lifeSteal = 0.3; // 30%吸血
  
  // 特效
  for (let i = 0; i < 30; i++) {
    ParticleSystem.create(player.x + rand(-30, 30), player.y - 30 + rand(-30, 30), {
      color: '#ff4757', size: rand(4, 10), decay: 0.03,
      vx: rand(-3, 3), vy: rand(-5, -1)
    });
  }
  
  UI.addCombatLog('💀 嗜血模式！伤害+50% 吸血30% 持续8秒', '#ff4757');
  
  player.skills.skill4.cd = player.skills.skill4.maxCd * (1 - player.cdBonus);
}

function performSkill5(player, gameState) {
  // O键 - 回血技能
  if (player.skills.skill5.cd > 0) {
    UI.addCombatLog('技能冷却中...', '#888');
    return;
  }
  
  // 计算回复量
  const healPercent = 0.35; // 35%最大生命值
  const baseHeal = Math.round(player.maxHp * healPercent);
  
  // 回血特效
  Skills.addEffect('heal_wave', player.x, player.y - 30, {
    life: 0.8, color: '#2ecc71'
  });
  
  // 大量回血粒子
  for (let i = 0; i < 40; i++) {
    setTimeout(() => {
      ParticleSystem.create(player.x + rand(-50, 50), player.y - 30 + rand(-30, 30), {
        color: '#2ecc71', size: rand(4, 10), decay: 0.03,
        vx: rand(-3, 3), vy: rand(-8, -3), shape: 'star'
      });
    }, i * 20);
  }
  
  // 回血光环
  ParticleSystem.spawnSkillEffect(player.x, player.y - 30, 'skill2');
  
  player.hp = Math.min(player.maxHp, player.hp + baseHeal);
  
  UI.showFloatText(player.x, player.y - 80, `💚+${baseHeal}`, '#2ecc71', 32);
  UI.addCombatLog(`💚 生命涌动！回复 ${baseHeal} HP`, '#2ecc71');
  UI.updateHUD(player, gameState.boss);
  
  player.skills.skill5.cd = player.skills.skill5.maxCd * (1 - player.cdBonus);
}

function performDodge(player, gameState) {
  if (player.skills.dodge.cd > 0) {
    UI.addCombatLog('闪避冷却中...', '#888');
    return;
  }
  if (player.buffs.charging) {
    UI.addCombatLog('聚能中无法闪避！', '#888');
    return;
  }
  
  const dx = (gameState.keys.d ? 1 : 0) - (gameState.keys.a ? 1 : 0) || player.facing;
  const dy = (gameState.keys.s ? 1 : 0) - (gameState.keys.w ? 1 : 0);
  
  const dodgeDistBonus = 1 + (player.dodgeDistBonus || 0);
  
  player.dodgeDx = dx * 14 * dodgeDistBonus;
  player.dodgeDy = dy * 10 * dodgeDistBonus;
  player.dodgeTimer = 0.4;
  player.invincible = Math.max(player.invincible, 0.5);
  
  const dodgeCdBonus = player.dodgeBonus || 0;
  player.skills.dodge.cd = player.skills.dodge.maxCd * (1 - dodgeCdBonus);
  
  ParticleSystem.spawnSkillEffect(player.x, player.y - 30, 'dodge');
  gameState.stats.dodgeCount++;
  
  UI.addCombatLog('💨 闪避！', '#74b9ff');
}
