// =============================================
// 主游戏逻辑
// =============================================

const Game = {
  state: 'start',
  player: null,
  boss: null,
  items: { heal: 3, attack: 2, defense: 2 },
  inventory: [],
  equippedItems: { weapon: null, armor: null, amulet: null },
  keys: { w: false, a: false, s: false, d: false },
  stats: { damage: 0, dodgeCount: 0 },
  currentTab: 'items',
  gameRunning: false,
  lastTime: 0,
  arenaW: 1200,
  arenaH: 700,
  floor: 640,
  mobProjectiles: [],
  portal: null,
  portalConfirmShown: false,
  isVictory: false,
  gameCleared: false,
  
  init() {
    UI.init();
    Levels.unlockedLevels = parseInt(localStorage.getItem('unlockedLevels') || '1');
  },
  
  createPlayer() {
    const diff = CONFIG.DIFFICULTIES[Levels.selectedLevel];
    const baseHp = diff ? diff.playerHp : 100;
    return {
      x: 150, y: this.arenaH / 2,
      vx: 0, vy: 0, w: 32, h: 64, facing: 1,
      hp: baseHp, maxHp: baseHp, baseHp: baseHp, mp: 100, maxMp: 100,
      baseAtk: CONFIG.PLAYER.baseAtk, baseDef: CONFIG.PLAYER.baseDef,
      attack: CONFIG.PLAYER.baseAtk, defense: CONFIG.PLAYER.baseDef,
      skillBonus: 0, critRate: CONFIG.PLAYER.critRate, cdBonus: 0,
      dodgeBonus: 0, dodgeDistBonus: 0, speedBonus: 0, damageReduction: 0, lethalSurvive: 0,
      skills: {
        normal: { cd: 0, maxCd: CONFIG.PLAYER.normalCd },
        skill1: { cd: 0, maxCd: CONFIG.PLAYER.skill1Cd },
        skill2: { cd: 0, maxCd: CONFIG.PLAYER.skill2Cd },
        skill3: { cd: 0, maxCd: CONFIG.PLAYER.skill3Cd },
        skill4: { cd: 0, maxCd: CONFIG.PLAYER.skill4Cd },
        skill5: { cd: 0, maxCd: CONFIG.PLAYER.skill5Cd },
        dodge: { cd: 0, maxCd: CONFIG.PLAYER.dodgeMaxCd }
      },
      buffs: { attack: 0, defense: 0, damageBoost: 0, lifeSteal: 0, shield: 0, charging: false, chargingTime: 0 },
      dodgeTimer: 0, invincible: 0, attackAnim: 0, isAttacking: false,
      speed: CONFIG.PLAYER.speed, dodgeDx: 0, dodgeDy: 0, combo: 0, comboTimer: 0
    };
  },
  
  createBoss() {
    const diff = CONFIG.DIFFICULTIES[Levels.selectedLevel];
    const levelData = Levels.getLevel(Levels.selectedLevel);
    const hp = diff ? diff.bossHp : 1200;
    return {
      x: this.arenaW - 180, y: this.arenaH / 2, w: 50, h: 80, facing: -1,
      hp: hp, maxHp: hp, phase: 1, phaseThresholds: [0.66, 0.33], phaseTransitioning: false,
      ai: { state: 'chase', timer: 0 }, skills: [], currentSkill: null,
      warningTimer: 0, attackAnim: 0, deadTimer: 0, projectiles: [], target: null,
      stats: [
        { attack: diff.bossAtk[0], speed: 1.8, aggression: 0.6 },
        { attack: diff.bossAtk[1], speed: 2.4, aggression: 0.75 },
        { attack: diff.bossAtk[2], speed: 3.0, aggression: 0.9 }
      ],
      enrageTimer: 0, rageMode: false, shieldOrbs: 0,
      dashVx: 0, dashVy: 0, dashTimer: 0, slamTimer: 0, slamAngle: 0,
      name: levelData.bossName, icon: levelData.bossIcon, skillsType: levelData.bossType, levelData: levelData
    };
  },
  
  startGame() {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('selectScreen').style.display = 'none';
    document.getElementById('bossHUD').style.display = 'block';
    document.getElementById('playerHUD').style.display = 'block';
    document.getElementById('skillBar').style.display = 'flex';
    document.getElementById('itemBar').style.display = 'flex';
    document.getElementById('equipBar').style.display = 'flex';
    
    this.player = this.createPlayer();
    this.boss = this.createBoss();
    this.boss.skills = Levels.getBossSkills(this.boss.skillsType);
    this.boss.skills.forEach(s => s.cd = 0);
    this.items = { heal: 3, attack: 2, defense: 2 };
    this.stats = { damage: 0, dodgeCount: 0 };
    this.mobProjectiles = [];
    this.portal = null;
    this._portalCreated = false;
    this.isVictory = false;
    
    // 应用已装备的装备属性
    this.applyEquipment();
    
    // 初始化小怪系统
    const levelData = Levels.getLevel(Levels.selectedLevel);
    Mobs.init(levelData.spawnWaves, levelData.mobsPerWave);
    
    ParticleSystem.clear();
    Skills.clear();
    Treasure.clear();
    UI.clear();
    
    var bossName = document.getElementById('bossName');
    if (bossName) bossName.textContent = this.boss.icon + ' ' + this.boss.name;
    
    this.state = 'playing';
    this.gameRunning = true;
    UI.addCombatLog('⚔ ' + this.boss.name + ' 出现！', '#ffd93d');
    UI.addCombatLog('小心小怪袭击！', '#ff6b6b');
    this.lastTime = performance.now();
    requestAnimationFrame(ts => this.gameLoop(ts));
  },
  
  applyEquipment() {
    // 应用装备属性
    const applyEquip = (id) => {
      if (!id) return;
      const eq = EQUIP_DB[id];
      if (!eq || !eq.stats) return;
      const p = this.player;
      if (eq.stats.attack) { p.attack += eq.stats.attack; }
      if (eq.stats.defense) { p.defense += eq.stats.defense; }
      if (eq.stats.maxHp) { p.maxHp += eq.stats.maxHp; p.hp += eq.stats.maxHp; }
      if (eq.stats.skillBonus) { p.skillBonus += eq.stats.skillBonus; }
      if (eq.stats.critRate) { p.critRate += eq.stats.critRate; }
      if (eq.stats.dodgeBonus) { p.dodgeBonus += eq.stats.dodgeBonus; }
      if (eq.stats.dodgeDistBonus) { p.dodgeDistBonus += eq.stats.dodgeDistBonus; }
      if (eq.stats.speedBonus) { p.speedBonus += eq.stats.speedBonus; }
      if (eq.stats.damageReduction) { p.damageReduction += eq.stats.damageReduction; }
      if (eq.stats.lethalSurvive) { p.lethalSurvive += eq.stats.lethalSurvive; }
      if (eq.stats.healBonus) { /* 被动回血效果 */ }
      if (eq.stats.cdBonus) { p.cdBonus += eq.stats.cdBonus; }
      if (eq.stats.allBonus) { /* 全伤害加成 */ }
    };
    
    applyEquip(this.equippedItems.weapon);
    applyEquip(this.equippedItems.armor);
    applyEquip(this.equippedItems.amulet);
  },
  
  showStartScreen() {
    document.getElementById('startScreen').style.display = 'flex';
    document.getElementById('selectScreen').style.display = 'none';
  },
  
  showLevelSelect() {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('selectScreen').style.display = 'flex';
    UI.renderLevelSelect();
  },
  
  selectLevel(level) {
    if (level > Levels.unlockedLevels) {
      UI.addCombatLog(`需要先通关第${level - 1}关！`, '#ff6b6b');
      return;
    }
    Levels.selectedLevel = level;
    UI.renderLevelSelect();
  },
  
  restartGame() {
    document.getElementById('endScreen').style.display = 'none';
    this.showLevelSelect();
  },
  
  quitToMenu() {
    this.state = 'start';
    this.gameRunning = false;
    document.getElementById('endScreen').style.display = 'none';
    document.getElementById('bossHUD').style.display = 'none';
    document.getElementById('playerHUD').style.display = 'none';
    document.getElementById('skillBar').style.display = 'none';
    document.getElementById('itemBar').style.display = 'none';
    document.getElementById('equipBar').style.display = 'none';
    document.getElementById('selectScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';
    ParticleSystem.clear();
    Skills.clear();
    Treasure.clear();
    Mobs.clear();
    UI.clear();
  },
  
  gameLoop(ts) {
    if (!this.gameRunning) return;
    const dt = Math.min((ts - this.lastTime) / 1000, 0.05);
    this.lastTime = ts;
    this.drawBackground();
    
    if (this.state !== 'playing') {
      requestAnimationFrame(t => this.gameLoop(t));
      return;
    }
    
    this.updatePlayer(dt);
    this.updateBossAI(dt);
    this.updateProjectiles(dt);
    this.updateMobProjectiles(dt);
    Mobs.update(dt, this.player, this.boss);
    ParticleSystem.update(dt);
    Skills.update(dt);
    Treasure.update(dt);
    this.updatePortal(dt);
    
    this.player.mp = Math.min(this.player.maxMp, this.player.mp + dt * 3);
    
    // 更新Buff
    ['attack', 'defense', 'damageBoost', 'lifeSteal', 'shield'].forEach(buf => {
      if (this.player.buffs[buf] > 0) {
        this.player.buffs[buf] = Math.max(0, this.player.buffs[buf] - dt);
      }
    });
    if (this.player.comboTimer > 0) {
      this.player.comboTimer = Math.max(0, this.player.comboTimer - dt);
      if (this.player.comboTimer === 0) this.player.combo = 0;
    }
    
    Object.values(this.player.skills).forEach(s => { if (s.cd > 0) s.cd = Math.max(0, s.cd - dt); });
    
    // 绘制
    Skills.draw(ctx, this);
    this.boss.projectiles.forEach(p => this.drawProjectile(p));
    this.mobProjectiles.forEach(p => this.drawMobProjectile(p));
    Mobs.draw(ctx);
    this.drawBoss(this.boss);
    this.drawPortal();
    Treasure.draw(ctx);
    Treasure.drawLootPrompt(ctx);
    this.drawPlayer(this.player);
    ParticleSystem.draw(ctx);
    UI.drawFloatTexts(ctx);
    UI.drawSkillWarning(ctx, canvas.width, canvas.height);
    UI.updateHUD(this.player, this.boss);
    this.updateEquipBar();
    
    // 检查聚能状态
    if (this.player.buffs.charging && this.player.invincible <= 0) {
      this.player.invincible = 0.1; // 聚能时无敌
    }
    
    // 检查玩家死亡
    if (this.player.hp <= 0 && this.state === 'playing') this.endGame(false);
    
    // 检查Boss死亡
    if (this.boss.hp <= 0 && this.state === 'playing' && !this.boss.phaseTransitioning && !Treasure.chest && !this.portal) {
      this.boss.deadTimer = (this.boss.deadTimer || 1) - dt * 0.8;
      if ((this.boss.deadTimer || 1) <= 0) {
        this.boss.deadTimer = 0;
        ParticleSystem.spawnBossDeath(this.boss.x, this.boss.y - 40);
        Sound.playSound('bossDeath');
        
        // 生成掉落宝箱
        Treasure.create(this.boss.x, this.boss.y);
        
        // 清除剩余小怪（不消失，等待玩家击杀获取经验）
        Mobs.list.forEach(mob => {
          // 小怪保持存在，玩家可以继续击杀
        });
        
        // 传送门暂时不创建，等玩家打开宝箱后再创建
        UI.addCombatLog('🎁 击败Boss！打开宝箱获取装备', '#ffd700');
        
        this.boss.x = -1000;
      }
    }
    
    // 当宝箱打开后，创建传送门
    if (Treasure.chest && Treasure.chest.opened && !this.portal && Treasure.chest.opened) {
      // 延迟创建传送门，给玩家时间看到战利品
      if (!this._portalCreated) {
        this._portalCreated = true;
        setTimeout(() => {
          if (this.state === 'playing') {
            this.createPortal();
            this._portalCreated = false;
          }
        }, 1000);
      }
    }
    
    requestAnimationFrame(t => this.gameLoop(t));
  },
  
  updatePlayer(dt) {
    const p = this.player;
    const speed = p.speed * (1 + (p.speedBonus || 0)) * (p.dodgeTimer > 0 ? 2.5 : 1);
    
    // 聚能时无法移动
    if (p.buffs.charging) return;
    
    if (p.dodgeTimer > 0) {
      p.x += p.dodgeDx;
      p.y += p.dodgeDy;
      p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
    } else {
      var dx = 0, dy = 0;
      if (this.keys.a) dx -= speed;
      if (this.keys.d) dx += speed;
      if (this.keys.w) dy -= speed;
      if (this.keys.s) dy += speed;
      if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }
      p.x += dx; p.y += dy;
      p.vx = dx; p.vy = dy;
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
    }
    
    p.x = clamp(p.x, 30, this.arenaW - 30);
    p.y = clamp(p.y, 60, this.floor - 20);
    if (p.invincible > 0 && !p.buffs.charging) p.invincible = Math.max(0, p.invincible - dt);
    if (p.attackAnim > 0) p.attackAnim = Math.max(0, p.attackAnim - dt * 3);
  },
  
  updateBossAI(dt) {
    const b = this.boss;
    const p = this.player;
    if (b.hp <= 0) return;
    
    b.target = p;
    var bStats = b.stats[b.phase - 1];
    var speed = bStats.speed * (b.enrageTimer > 0 ? 1.5 : 1);
    
    if (b.hp / b.maxHp <= 0.25 && !b.rageMode) {
      b.rageMode = true;
      UI.showSkillWarning('⚠ ' + b.name + ' 进入红温状态！', '#ff0000');
      ParticleSystem.spawnBossRage(b.x, b.y - 40);
    }
    if (b.enrageTimer > 0) b.enrageTimer = Math.max(0, b.enrageTimer - dt);
    
    if (!b.phaseTransitioning && b.phase < 3) {
      if (b.hp / b.maxHp <= b.phaseThresholds[b.phase - 1]) {
        this.triggerPhaseTransition();
        return;
      }
    }
    if (b.phaseTransitioning) return;
    
    if (b.dashTimer > 0) {
      b.x += b.dashVx * dt;
      b.y += b.dashVy * dt;
      b.dashTimer -= dt;
      b.x = clamp(b.x, 80, this.arenaW - 80);
      b.y = clamp(b.y, 80, this.floor - 80);
      if (dist(b, { x: p.x, y: p.y }) < 80 && p.invincible <= 0 && !p.buffs.shield) {
        var skill = b.currentSkill;
        var dmg = this.calcBossDmg(skill ? skill.damage : bStats.attack * 1.5);
        this.dealPlayerDamage(dmg, skill ? skill.name : '冲刺斩');
        b.dashTimer = 0;
      }
      return;
    }
    
    if (b.slamTimer > 0) {
      b.slamTimer -= dt;
      var sRange = b.currentSkill ? b.currentSkill.range : 120;
      if (dist(b, { x: p.x, y: p.y }) < sRange && p.invincible <= 0 && !p.buffs.shield) {
        this.dealPlayerDamage(this.calcBossDmg(b.currentSkill ? b.currentSkill.damage : bStats.attack * 1.8), '重压');
        b.slamTimer = 0;
      }
      return;
    }
    
    if (b.warningTimer > 0) {
      b.warningTimer -= dt;
      if (b.warningTimer <= 0 && b.currentSkill) {
        UI.showSkillWarning('⚠ ' + b.name + ' 释放 ' + b.currentSkill.name + '！', '#ff6b6b');
        ParticleSystem.spawnBossWarning(b.x, b.y - 40);
        // 根据技能类型播放音效
        var skillName = b.currentSkill.name || '';
        if (skillName.includes('火球') || skillName.includes('烈焰')) {
          Sound.playSound('bossFireball');
        } else if (skillName.includes('冲刺') || skillName.includes('冲锋')) {
          Sound.playSound('bossDash');
        } else if (skillName.includes('重压') || skillName.includes('震击')) {
          Sound.playSound('bossSlam');
        } else {
          Sound.playSound('bossAttack');
        }
        b.currentSkill.exec(b, p);
        b.currentSkill.cd = b.currentSkill.cooldown;
        b.attackAnim = 1;
      }
      return;
    }
    if (b.attackAnim > 0) b.attackAnim = Math.max(0, b.attackAnim - dt * 2.5);
    
    var d = dist(b, { x: p.x, y: p.y });
    b.ai.timer -= dt;
    
    var availableSkills = b.skills.filter(s => s.cd <= 0);
    if (b.ai.timer <= 0 && availableSkills.length > 0 && Math.random() < bStats.aggression * dt * 0.5) {
      var chosenSkill = availableSkills[Math.floor(Math.random() * availableSkills.length)];
      b.currentSkill = chosenSkill;
      b.warningTimer = 3; // Boss技能固定3秒预警
      b.ai.timer = chosenSkill.cooldown * 0.4;
      Sound.playSound('bossSkillWarning');
    }
    
    b.skills.forEach(s => { if (s.cd > 0) s.cd -= dt; });
    
    if (d > 100) {
      var dx2 = p.x - b.x, dy2 = p.y - b.y, dn = Math.hypot(dx2, dy2) || 1;
      b.x += dx2 / dn * speed;
      b.y += dy2 / dn * speed * (0.3 + Math.random() * 0.2);
      b.facing = dx2 > 0 ? 1 : -1;
    } else if (d < 60 && Math.random() < 0.3) {
      b.x += rand(-speed, speed) * 1.5;
      b.y += rand(-speed, speed) * 1.5;
    }
    b.x = clamp(b.x, 80, this.arenaW - 80);
    b.y = clamp(b.y, 80, this.floor - 80);
    
    // 只有攻击动画时扣血，触碰不扣血
    if (b.attackAnim > 0 && d < 60) {
      if (p.invincible <= 0 && !p.buffs.shield) {
        this.dealPlayerDamage(this.calcBossDmg(bStats.attack * (b.enrageTimer > 0 ? 2 : 1)), '普攻');
        Sound.playSound('bossNormalAttack');
      }
      b.attackAnim = 0;
    }
    
    // 普攻冷却
    if (d < 80 && b.ai.timer <= 0 && !b.currentSkill) {
      b.attackAnim = 0.5;
      b.ai.timer = 1 / (bStats.aggression * (b.enrageTimer > 0 ? 2 : 1));
    }
  },
  
  triggerPhaseTransition() {
    var b = this.boss;
    b.phaseTransitioning = true;
    var nextPhase = b.phase + 1;
    
    for (var i = 0; i < 60; i++) {
      ParticleSystem.create(b.x, b.y - 40, {
        color: ['#ff6b6b', '#ffd93d', '#a855f7', '#fff'][i % 4],
        size: rand(8, 24), decay: rand(0.02, 0.04),
        vx: rand(-15, 15), vy: rand(-15, 5),
        shape: i % 3 === 0 ? 'star' : 'circle', gravity: 0.05
      });
    }
    
    UI.addCombatLog('💀 Boss进入第' + nextPhase + '形态！', '#ffd93d');
    UI.showSkillWarning('💀 ' + b.name + ' 变身！', '#ffd700');
    
    var phaseNames = ['', '第一形态', '第二形态', '最终形态'];
    var phaseEl = document.getElementById('bossPhase');
    if (phaseEl) phaseEl.textContent = phaseNames[nextPhase];
    
    setTimeout(() => {
      b.phase = nextPhase;
      b.hp = Math.floor(b.maxHp * (nextPhase === 2 ? 0.8 : 0.65));
      b.skills = Levels.getBossSkills(b.skillsType);
      b.skills.forEach(s => s.cd = 0);
      b.phaseTransitioning = false;
      b.currentSkill = null;
      b.warningTimer = 0;
      var bossName = document.getElementById('bossName');
      if (bossName) bossName.textContent = b.icon + ' ' + b.name;
      UI.addCombatLog('✨ Boss变身！获得20HP回复', '#6bcb77');
      Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + 20);
      UI.updateHUD(Game.player, Game.boss);
    }, 1500);
  },
  
  calcBossDmg(base) {
    var p = this.player;
    var def = p.defense * (p.buffs.defense > 0 ? 1.5 : 1);
    var reduction = p.damageReduction || 0;
    var dmg = Math.max(3, base - def * 0.5);
    dmg = dmg * (1 - reduction);
    if (this.boss.enrageTimer > 0) dmg *= 1.4;
    if (this.boss.rageMode) dmg *= 1.2;
    return Math.round(dmg);
  },
  
  updateProjectiles(dt) {
    var toRemove = [];
    var self = this;
    
    this.boss.projectiles.forEach((proj, i) => {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;
      
      ParticleSystem.create(proj.x, proj.y, {
        color: proj.type === 'fireball' ? '#ff6b00' : proj.type === 'thunder' ? '#ffd700' : '#a855f7',
        size: rand(2, 6), decay: 0.1, vx: rand(-1, 1), vy: rand(-1, 1), gravity: 0
      });
      
      if (proj.life <= 0 || proj.x < 0 || proj.x > self.arenaW || proj.y < 0 || proj.y > self.arenaH) {
        toRemove.push(i); return;
      }
      
      var p = self.player;
      if (dist(proj, { x: p.x, y: p.y - 30 }) < proj.r + 20 && p.invincible <= 0 && !p.buffs.shield) {
        this.dealPlayerDamage(self.calcBossDmg(proj.damage), proj.type === 'fireball' ? '火球' : '魔法');
        ParticleSystem.spawnHitEffect(p.x, p.y - 30, proj.type === 'fireball' ? '#ff6b00' : '#a855f7');
        Sound.playSound(proj.type === 'fireball' ? 'fireballExplode' : 'bossMagic');
        toRemove.push(i);
      }
    });
    
    for (var j = toRemove.length - 1; j >= 0; j--) {
      this.boss.projectiles.splice(toRemove[j], 1);
    }
  },
  
  updateMobProjectiles(dt) {
    var toRemove = [];
    
    this.mobProjectiles.forEach((proj, i) => {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;
      
      if (proj.life <= 0 || proj.x < 0 || proj.x > this.arenaW || proj.y < 0 || proj.y > this.arenaH) {
        toRemove.push(i); return;
      }
      
      var p = this.player;
      if (dist(proj, { x: p.x, y: p.y - 30 }) < proj.r + 20 && p.invincible <= 0 && !p.buffs.shield) {
        this.dealPlayerDamage(proj.damage, '小怪攻击');
        ParticleSystem.spawnHitEffect(p.x, p.y - 30, proj.color);
        toRemove.push(i);
      }
    });
    
    for (var j = toRemove.length - 1; j >= 0; j--) {
      this.mobProjectiles.splice(toRemove[j], 1);
    }
  },
  
  drawMobProjectile(proj) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    
    var rg = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.r);
    rg.addColorStop(0, '#fff');
    rg.addColorStop(0.5, proj.color);
    rg.addColorStop(1, proj.color + '00');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, proj.r, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  },
  
  createPortal() {
    // 传送门出现在屏幕中央偏右
    this.portal = {
      x: this.arenaW / 2 + 150,
      y: this.arenaH / 2,
      timer: 0,
      active: true
    };
    ParticleSystem.spawn(this.portal.x, this.portal.y, 30, {
      color: '#ffd700', size: rand(5, 15), decay: 0.02, vx: rand(-5, 5), vy: rand(-5, 0)
    });
    UI.addCombatLog('✨ 传送门出现！按 J 进入下一关', '#ffd93d');
  },
  
  updatePortal(dt) {
    if (!this.portal) return;
    this.portal.timer += dt;
    
    // 传送门粒子效果
    if (Math.random() < 0.3) {
      const angle = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 20;
      ParticleSystem.create(
        this.portal.x + Math.cos(angle) * r,
        this.portal.y + Math.sin(angle) * r,
        { color: '#ffd700', size: rand(3, 6), decay: 0.03, vx: -Math.cos(angle) * 2, vy: -Math.sin(angle) * 2 }
      );
    }
    
    // 检测玩家进入传送门 - 需要在按键处理中调用 enterPortal()
  },
  
  // 进入传送门（需要在按键中调用）
  tryEnterPortal() {
    if (!this.portal) return false;
    if (!this.player) return false;
    
    if (dist(this.player, this.portal) < 60) {
      this.showPortalConfirm();
      return true;
    }
    return false;
  },
  
  // 显示传送门确认弹窗
  showPortalConfirm() {
    const popup = document.getElementById('portalConfirm');
    const levelInfo = document.getElementById('portalLevelInfo');
    if (!popup || !levelInfo) return;
    
    const nextLevel = Math.min(Levels.selectedLevel + 1, 5);
    levelInfo.textContent = '即将进入第 ' + nextLevel + ' 关';
    popup.style.display = 'block';
    this.portalConfirmShown = true;
  },
  
  // 隐藏传送门确认弹窗
  hidePortalConfirm() {
    const popup = document.getElementById('portalConfirm');
    if (popup) popup.style.display = 'none';
    this.portalConfirmShown = false;
  },
  
  // 确认进入下一关
  confirmEnterNextLevel() {
    this.hidePortalConfirm();
    this.enterNextLevel();
  },
  
  enterNextLevel() {
    if (Levels.selectedLevel >= 5) {
      // 通关所有关卡
      this.gameCleared = true;
      this.endGame(true);
      return;
    }
    
    // 解锁下一关
    if (Levels.selectedLevel >= Levels.unlockedLevels) {
      Levels.unlockedLevels = Levels.selectedLevel + 1;
      localStorage.setItem('unlockedLevels', Levels.unlockedLevels);
    }
    
    // 切换到下一关
    Levels.selectedLevel++;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
    this.player.mp = this.player.maxMp;
    this.player.buffs = { attack: 0, defense: 0, damageBoost: 0, lifeSteal: 0, shield: 0, charging: false };
    // 重置所有累积的加成属性，防止越打越快
    this.player.speedBonus = 0;
    this.player.attack = this.player.baseAtk;
    this.player.defense = this.player.baseDef;
    this.player.maxHp = this.player.baseHp || 100;
    this.player.skillBonus = 0;
    this.player.critRate = CONFIG.PLAYER.critRate;
    this.player.dodgeBonus = 0;
    this.player.dodgeDistBonus = 0;
    this.player.damageReduction = 0;
    this.player.lethalSurvive = 0;
    this.player.cdBonus = 0;
    
    this.boss = this.createBoss();
    this.boss.skills = Levels.getBossSkills(this.boss.skillsType);
    this.boss.skills.forEach(s => s.cd = 0);
    this.portal = null;
    this._portalCreated = false;
    
    const levelData = Levels.getLevel(Levels.selectedLevel);
    Mobs.init(levelData.spawnWaves, levelData.mobsPerWave);
    
    var bossName = document.getElementById('bossName');
    if (bossName) bossName.textContent = this.boss.icon + ' ' + this.boss.name;
    
    UI.addCombatLog('⚔ 进入第' + Levels.selectedLevel + '关：' + levelData.name, '#ffd93d');
    UI.addCombatLog('⚔ ' + this.boss.name + ' 出现！', '#ffd93d');
    
    ParticleSystem.spawn(this.player.x, this.player.y, 30, {
      color: '#ffd700', size: rand(4, 10), decay: 0.03, vx: rand(-5, 5), vy: rand(-5, 0)
    });
  },
  
  drawPortal() {
    if (!this.portal) return;
    const t = Date.now() / 1000;
    const p = this.portal;
    
    ctx.save();
    ctx.translate(p.x, p.y);
    
    // 外圈
    for (let i = 0; i < 3; i++) {
      const r = 40 + i * 10 + Math.sin(t * 3 + i) * 5;
      ctx.strokeStyle = `rgba(255, 215, 0, ${0.8 - i * 0.2})`;
      ctx.lineWidth = 3 - i;
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, 0, r, t * 2 + i, t * 2 + i + Math.PI * 1.5);
      ctx.stroke();
    }
    
    // 中心
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.5, '#ffd700');
    grad.addColorStop(1, '#ffd70000');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    
    // 箭头指示
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('▶', 0, 5);
    ctx.fillText('J进入', 0, 55);
    
    ctx.restore();
  },
  
  drawBackground() {
    var level = Levels.getLevel(Levels.selectedLevel);
    var bgColor = level ? level.bgColor : '#0a0a1a';
    var floorColor = level ? level.floorColor : '#1a1a3e';
    
    var grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, canvas.width * 0.7);
    grad.addColorStop(0, bgColor);
    grad.addColorStop(1, '#050510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = 'rgba(80, 80, 180, 0.08)';
    ctx.lineWidth = 1;
    var gs = 60;
    for (var x = 0; x < canvas.width; x += gs) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (var y = 0; y < canvas.height; y += gs) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    
    var floor = this.floor;
    var floorGrad = ctx.createLinearGradient(0, floor - 2, 0, floor + 8);
    floorGrad.addColorStop(0, floorColor + '50');
    floorGrad.addColorStop(1, floorColor + '00');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floor - 2, canvas.width, 10);
  },
  
  drawPlayer(p) {
    if (!p) return;
    var x = p.x, y = p.y;
    var isDodging = p.dodgeTimer > 0;
    var isAttacking = p.attackAnim > 0;
    var facingRight = p.facing > 0;
    
    ctx.save();
    ctx.translate(x, y);
    if (!facingRight) ctx.scale(-1, 1);
    
    if (isDodging) {
      ctx.globalAlpha = 0.3;
      for (var i = 1; i <= 3; i++) {
        ctx.save();
        ctx.translate(-p.dodgeDx * i * 0.5, 0);
        ctx.globalAlpha = 0.15 / i;
        this._drawPlayerBody(p, true);
        ctx.restore();
      }
      ctx.globalAlpha = 0.7;
    }
    
    // Buff光效
    if (p.buffs.attack > 0) {
      var rg1 = ctx.createRadialGradient(0, -30, 10, 0, -30, 50);
      rg1.addColorStop(0, 'rgba(255, 100, 0, 0.2)'); rg1.addColorStop(1, 'rgba(255, 100, 0, 0)');
      ctx.fillStyle = rg1;
      ctx.beginPath(); ctx.arc(0, -30, 50, 0, Math.PI * 2); ctx.fill();
    }
    if (p.buffs.defense > 0) {
      var rg2 = ctx.createRadialGradient(0, -30, 10, 0, -30, 50);
      rg2.addColorStop(0, 'rgba(0, 100, 255, 0.2)'); rg2.addColorStop(1, 'rgba(0, 100, 255, 0)');
      ctx.fillStyle = rg2;
      ctx.beginPath(); ctx.arc(0, -30, 50, 0, Math.PI * 2); ctx.fill();
    }
    if (p.buffs.damageBoost > 0) {
      var rg3 = ctx.createRadialGradient(0, -30, 10, 0, -30, 50);
      rg3.addColorStop(0, 'rgba(255, 50, 50, 0.3)'); rg3.addColorStop(1, 'rgba(255, 50, 50, 0)');
      ctx.fillStyle = rg3;
      ctx.beginPath(); ctx.arc(0, -30, 50, 0, Math.PI * 2); ctx.fill();
    }
    if (p.buffs.shield > 0) {
      ctx.strokeStyle = '#4d96ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#4d96ff';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(0, -30, 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (p.buffs.charging) {
      // 聚能特效
      var chargeAlpha = 0.3 + Math.sin(Date.now() / 50) * 0.2;
      ctx.fillStyle = `rgba(255, 215, 0, ${chargeAlpha})`;
      ctx.beginPath();
      ctx.arc(0, -30, 45 + p.chargingTime * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    
    this._drawPlayerBody(p, false);
    ctx.restore();
  },
  
  _drawPlayerBody(p, ghost) {
    var isAttacking = p.attackAnim > 0;
    var t = Date.now() / 1000;
    var legSwing = Math.sin(t * 8) * 8;
    
    if (!ghost) {
      var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 28);
      glow.addColorStop(0, 'rgba(100, 150, 255, 0.3)'); glow.addColorStop(1, 'rgba(100, 150, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(0, 2, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    
    ctx.strokeStyle = ghost ? 'rgba(100, 150, 255, 0.3)' : '#5c5cde';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-8 + legSwing, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(8 - legSwing, 16); ctx.stroke();
    
    ctx.fillStyle = ghost ? 'rgba(100, 150, 255, 0.3)' : '#6b7cff';
    ctx.beginPath(); ctx.roundRect(-12, -28, 24, 30, 4); ctx.fill();
    
    if (!ghost) {
      ctx.fillStyle = '#a0a8ff';
      ctx.beginPath(); ctx.roundRect(-10, -26, 20, 16, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath(); ctx.roundRect(-8, -24, 16, 8, 2); ctx.fill();
    }
    
    ctx.strokeStyle = ghost ? 'rgba(100, 150, 255, 0.3)' : '#6b7cff';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    
    if (isAttacking) {
      ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(32, -12); ctx.stroke();
      if (!ghost) {
        ctx.save(); ctx.translate(32, -12); ctx.rotate(-0.3);
        ctx.strokeStyle = '#e8e8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
        ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)'; ctx.lineWidth = 8; ctx.globalAlpha = 0.4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
        ctx.globalAlpha = 1; ctx.restore();
      }
    } else {
      ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-16, -8 + legSwing * 0.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(18, -8 - legSwing * 0.3); ctx.stroke();
      if (!ghost) {
        ctx.save(); ctx.translate(18, -8 - legSwing * 0.3); ctx.rotate(0.3);
        ctx.strokeStyle = '#e8e8ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
        ctx.restore();
      }
    }
    
    ctx.fillStyle = ghost ? 'rgba(150, 180, 255, 0.3)' : '#8898ff';
    ctx.beginPath(); ctx.arc(0, -38, 14, 0, Math.PI * 2); ctx.fill();
    
    if (!ghost) {
      ctx.fillStyle = '#5566dd';
      ctx.beginPath(); ctx.arc(0, -38, 14, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffd93d';
      ctx.beginPath(); ctx.moveTo(-8, -50); ctx.lineTo(-4, -42); ctx.lineTo(-12, -42); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, -50); ctx.lineTo(12, -42); ctx.lineTo(4, -42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4df'; ctx.shadowColor = '#4df'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(-5, -37, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, -37, 3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    
    if (p.invincible > 0 && !ghost && !p.buffs.shield && !p.buffs.charging) {
      ctx.strokeStyle = 'rgba(100, 200, 255, ' + (0.5 + Math.sin(Date.now() * 0.02) * 0.5) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -20, 32, 0, Math.PI * 2); ctx.stroke();
    }
  },
  
  drawBoss(b) {
    if (!b || b.hp <= 0 || b.x < 0) return;
    var x = b.x, y = b.y, t = Date.now() / 1000;
    
    ctx.save();
    ctx.translate(x, y);
    if (b.facing < 0) ctx.scale(-1, 1);
    
    // 技能预警（3秒倒计时）
    if (b.warningTimer > 0) {
      var prog = 1 - (b.warningTimer / 3);
      ctx.strokeStyle = 'rgba(255, 80, 80, ' + (0.5 + prog * 0.5) + ')';
      ctx.lineWidth = 3 + prog * 3;
      var r = b.currentSkill ? b.currentSkill.range || 120 : 120;
      ctx.beginPath(); ctx.arc(0, -40, r * (0.5 + prog * 0.5), 0, Math.PI * 2); ctx.stroke();
      
      // 显示倒计时数字
      ctx.fillStyle = '#ff0000';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 10;
      const countdown = Math.ceil(b.warningTimer);
      ctx.fillText(countdown.toString(), 0, -40 - r - 20);
      ctx.shadowBlur = 0;
    }
    
    var haloColors = ['rgba(255, 80, 50, 0.18)', 'rgba(200, 50, 255, 0.18)', 'rgba(255, 200, 0, 0.22)'];
    var haloR = 65 + Math.sin(t * 2) * 5;
    
    if (b.rageMode) {
      haloR += 20;
      ctx.fillStyle = 'rgba(255, 0, 0, 0.15)';
      ctx.beginPath(); ctx.arc(0, -40, haloR + 30, 0, Math.PI * 2); ctx.fill();
    }
    
    var rg = ctx.createRadialGradient(0, -40, 10, 0, -40, haloR);
    rg.addColorStop(0, haloColors[b.phase - 1] || haloColors[0]);
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, -40, haloR, 0, Math.PI * 2); ctx.fill();
    
    if (b.deadTimer > 0) {
      ctx.globalAlpha = b.deadTimer;
      ctx.rotate((1 - b.deadTimer) * Math.PI * 0.5);
      ctx.scale(1 + 0.3 * (1 - b.deadTimer), 1 + 0.3 * (1 - b.deadTimer));
    }
    
    // 根据Boss类型绘制不同外观
    this._drawBossByType(b, t);
    ctx.restore();
  },
  
  _drawBossByType(b, t) {
    const bossType = b.levelData ? b.levelData.bossType : 'slime';
    
    switch(bossType) {
      case 'slime': this._drawSlimeBoss(b, t); break;
      case 'wolf': this._drawWolfBoss(b, t); break;
      case 'demon': this._drawDemonBoss(b, t); break;
      case 'mage': this._drawMageBoss(b, t); break;
      case 'demon_king': this._drawDemonKingBoss(b, t); break;
      default: this._drawSlimeBoss(b, t);
    }
  },
  
  _drawSlimeBoss(b, t) {
    // 火焰史莱姆 - 果冻形状
    const bounce = Math.sin(t * 3) * 5;
    
    // 身体
    ctx.fillStyle = '#ff6b00';
    ctx.beginPath();
    ctx.ellipse(0, -20 + bounce, 35, 45, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 高光
    ctx.fillStyle = '#ff9500';
    ctx.beginPath();
    ctx.ellipse(-10, -35 + bounce, 15, 20, -0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // 眼睛
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(-12, -30 + bounce, 8, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(12, -30 + bounce, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-10, -28 + bounce, 4, 0, Math.PI * 2);
    ctx.arc(14, -28 + bounce, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // 火焰效果
    if (b.rageMode) {
      for (let i = 0; i < 5; i++) {
        const fx = Math.sin(t * 5 + i) * 25;
        const fy = -60 - Math.abs(Math.sin(t * 8 + i * 2)) * 20;
        ctx.fillStyle = `rgba(255, ${100 + i * 30}, 0, ${0.5 - i * 0.1})`;
        ctx.beginPath();
        ctx.ellipse(fx, fy + bounce, 8, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  
  _drawWolfBoss(b, t) {
    // 暗影狼王 - 狼形
    const run = Math.sin(t * 6) * 3;
    
    // 身体
    ctx.fillStyle = '#4a3a6a';
    ctx.beginPath();
    ctx.ellipse(0, -25, 30, 35, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 头
    ctx.fillStyle = '#5a4a7a';
    ctx.beginPath();
    ctx.ellipse(20, -45, 20, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // 耳朵
    ctx.fillStyle = '#3a2a5a';
    ctx.beginPath();
    ctx.moveTo(10, -60);
    ctx.lineTo(5, -75);
    ctx.lineTo(20, -55);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(25, -58);
    ctx.lineTo(30, -73);
    ctx.lineTo(35, -52);
    ctx.fill();
    
    // 眼睛
    ctx.fillStyle = '#ff0';
    ctx.shadowColor = '#ff0';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(15, -45, 4, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(28, -45, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // 尾巴
    ctx.strokeStyle = '#5a4a7a';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-25, -20);
    ctx.quadraticCurveTo(-40, -30 + run * 2, -35, -50 + run * 3);
    ctx.stroke();
    
    // 腿
    ctx.fillStyle = '#4a3a6a';
    ctx.fillRect(-15, -5, 8, 15 + (run > 0 ? -3 : 3));
    ctx.fillRect(5, -5, 8, 15 + (run > 0 ? 3 : -3));
  },
  
  _drawDemonBoss(b, t) {
    // 炎魔领主 - 人形恶魔
    const breathe = Math.sin(t * 2) * 3;
    
    // 身体
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(-25, -10);
    ctx.lineTo(-30, -50 + breathe);
    ctx.lineTo(0, -70 + breathe);
    ctx.lineTo(30, -50 + breathe);
    ctx.lineTo(25, -10);
    ctx.closePath();
    ctx.fill();
    
    // 头
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(0, -60, 20, 0, Math.PI * 2);
    ctx.fill();
    
    // 角
    ctx.fillStyle = '#8b0000';
    ctx.beginPath();
    ctx.moveTo(-15, -70);
    ctx.lineTo(-25, -95);
    ctx.lineTo(-5, -75);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, -70);
    ctx.lineTo(25, -95);
    ctx.lineTo(5, -75);
    ctx.fill();
    
    // 眼睛
    ctx.fillStyle = '#ff0';
    ctx.shadowColor = '#ff0';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(-7, -60, 5, 0, Math.PI * 2);
    ctx.arc(7, -60, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // 火焰披风
    if (b.rageMode) {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = `rgba(255, ${50 + i * 20}, 0, ${0.6 - i * 0.07})`;
        ctx.beginPath();
        ctx.ellipse(-35 - i * 3 + Math.sin(t * 4 + i) * 5, -30 + i * 8, 12, 20 + i * 3, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  
  _drawMageBoss(b, t) {
    // 虚空法师 - 法师形态
    const float = Math.sin(t * 1.5) * 8;
    
    // 袍子
    ctx.fillStyle = '#2c1654';
    ctx.beginPath();
    ctx.moveTo(-25, 10);
    ctx.lineTo(-35, -30 + float);
    ctx.lineTo(0, -50 + float);
    ctx.lineTo(35, -30 + float);
    ctx.lineTo(25, 10);
    ctx.closePath();
    ctx.fill();
    
    // 头部
    ctx.fillStyle = '#3d1f7a';
    ctx.beginPath();
    ctx.arc(0, -55 + float, 18, 0, Math.PI * 2);
    ctx.fill();
    
    // 兜帽
    ctx.fillStyle = '#1a0a3a';
    ctx.beginPath();
    ctx.moveTo(-20, -55 + float);
    ctx.lineTo(0, -80 + float);
    ctx.lineTo(20, -55 + float);
    ctx.closePath();
    ctx.fill();
    
    // 眼睛
    ctx.fillStyle = '#a855f7';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(-6, -52 + float, 4, 0, Math.PI * 2);
    ctx.arc(6, -52 + float, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // 魔法光环
    for (let i = 0; i < 3; i++) {
      const angle = t * 1.5 + i * (Math.PI * 2 / 3);
      const ox = Math.cos(angle) * 35;
      const oy = Math.sin(angle) * 25 - 30 + float;
      ctx.fillStyle = ['#a855f7', '#4d96ff', '#ff6b6b'][i];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  },
  
  _drawDemonKingBoss(b, t) {
    // 天魔至尊 - 帝王形态
    const pulse = Math.sin(t * 2) * 5;
    
    // 披风
    ctx.fillStyle = '#1a0a0a';
    ctx.beginPath();
    ctx.moveTo(-40, 15);
    ctx.quadraticCurveTo(-50 + pulse, -20, -35, -40 + pulse);
    ctx.lineTo(0, -60 + pulse);
    ctx.lineTo(35, -40 + pulse);
    ctx.quadraticCurveTo(50 - pulse, -20, 40, 15);
    ctx.closePath();
    ctx.fill();
    
    // 身体
    ctx.fillStyle = '#8b0000';
    ctx.beginPath();
    ctx.ellipse(0, -20, 25, 35, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // 盔甲
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.moveTo(-20, -40);
    ctx.lineTo(0, -55);
    ctx.lineTo(20, -40);
    ctx.lineTo(20, -10);
    ctx.lineTo(-20, -10);
    ctx.closePath();
    ctx.fill();
    
    // 头
    ctx.fillStyle = '#a00000';
    ctx.beginPath();
    ctx.arc(0, -55, 16, 0, Math.PI * 2);
    ctx.fill();
    
    // 王冠
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.moveTo(-18, -65);
    ctx.lineTo(-15, -80);
    ctx.lineTo(-8, -70);
    ctx.lineTo(0, -85);
    ctx.lineTo(8, -70);
    ctx.lineTo(15, -80);
    ctx.lineTo(18, -65);
    ctx.closePath();
    ctx.fill();
    
    // 宝石
    ctx.fillStyle = '#ff0000';
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, -75, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // 眼睛
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(-5, -55, 4, 0, Math.PI * 2);
    ctx.arc(5, -55, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // 能量波动
    if (b.rageMode) {
      for (let i = 0; i < 6; i++) {
        const angle = t * 2 + i * (Math.PI / 3);
        ctx.strokeStyle = `rgba(255, 215, 0, ${0.5 - i * 0.08})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -40, 50 + i * 10 + pulse, angle, angle + Math.PI / 2);
        ctx.stroke();
      }
    }
  },
  
  drawProjectile(proj) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.angle);
    if (proj.type === 'fireball') {
      var rg = ctx.createRadialGradient(0, 0, 2, 0, 0, 12);
      rg.addColorStop(0, '#fff'); rg.addColorStop(0.4, '#ff6b00'); rg.addColorStop(1, 'rgba(255, 50, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 100, 0, 0.4)';
      ctx.beginPath(); ctx.ellipse(-12, 0, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (proj.type === 'orb') {
      var rg2 = ctx.createRadialGradient(0, 0, 3, 0, 0, 14);
      rg2.addColorStop(0, '#fff'); rg2.addColorStop(0.5, '#a855f7'); rg2.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = rg2;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(200, 100, 255, 0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  },
  
  useItem(type) {
    var p = this.player;
    if (this.items[type] <= 0) { UI.addCombatLog('道具不足！', '#888'); return; }
    this.items[type]--;
    switch (type) {
      case 'heal':
        p.hp = Math.min(p.maxHp, p.hp + 50);
        UI.addCombatLog('🧪 回血 +50HP', '#6bcb77');
        ParticleSystem.spawnSkillEffect(p.x, p.y - 30, 'skill2');
        break;
      case 'attack':
        p.buffs.attack = 5;
        UI.addCombatLog('🔥 攻击增幅！5秒内+50%', '#ffd93d');
        ParticleSystem.spawnSkillEffect(p.x, p.y - 30, 'skill1');
        break;
      case 'defense':
        p.buffs.defense = 5;
        UI.addCombatLog('🛡 防御增幅！5秒内+50%', '#4d96ff');
        ParticleSystem.spawnSkillEffect(p.x, p.y - 30, 'dodge');
        break;
    }
    UI.updateHUD(p, this.boss);
    if (document.getElementById('backpackScreen').style.display !== 'none') this.renderBackpack();
  },
  
  openBackpack() {
    document.getElementById('backpackScreen').style.display = 'flex';
    this.renderBackpack();
  },
  
  closeBackpack() {
    document.getElementById('backpackScreen').style.display = 'none';
  },
  
  renderBackpack() {
    var grid = document.getElementById('backpackGrid');
    if (!grid) return;
    grid.innerHTML = '';
    var self = this;
    
    if (this.currentTab === 'items') {
      var itemDefs = [
        { type: 'heal', icon: '🧪', name: '回血药', desc: '恢复50HP', count: this.items.heal },
        { type: 'attack', icon: '🔥', name: '攻击符', desc: '5秒攻击+50%', count: this.items.attack },
        { type: 'defense', icon: '🛡', name: '护盾符', desc: '5秒防御+50%', count: this.items.defense }
      ];
      itemDefs.forEach(function(item) {
        if (item.count <= 0) return;
        var div = document.createElement('div');
        div.className = 'bp-item';
        div.innerHTML = '<div class="bp-icon">' + item.icon + '</div><div class="bp-name">' + item.name + '</div><div class="bp-rarity rarity-common">x' + item.count + '</div>';
        div.addEventListener('click', function() { self.useItem(item.type); });
        div.addEventListener('mouseenter', function() { document.getElementById('itemTooltip').textContent = item.desc; });
        grid.appendChild(div);
      });
    } else {
      this.inventory.forEach(function(inv) {
        var eq = EQUIP_DB[inv.id];
        if (!eq) return;
        var isEquipped = Object.values(self.equippedItems).includes(inv.id);
        var div = document.createElement('div');
        div.className = 'bp-item';
        div.innerHTML = '<div class="bp-icon">' + eq.icon + '</div><div class="bp-name">' + eq.name + (isEquipped ? ' ✓' : '') + '</div><div class="bp-rarity rarity-' + eq.rarity + '">' + RARITY_NAMES[eq.rarity] + '</div>';
        div.style.borderColor = isEquipped ? RARITY_COLORS[eq.rarity] : 'rgba(255,255,255,0.1)';
        div.addEventListener('click', function() { self.equipItem(inv.id); });
        div.addEventListener('mouseenter', function() { document.getElementById('itemTooltip').textContent = eq.desc; });
        grid.appendChild(div);
      });
      if (this.inventory.length === 0) grid.innerHTML = '<p style="color:#555;padding:20px">击败Boss开启宝箱获得装备</p>';
    }
  },
  
  equipItem(id) {
    var eq = EQUIP_DB[id];
    if (!eq) return;
    this.equippedItems[eq.slot] = id;
    UI.addCombatLog('✅ 装备：' + eq.name, '#6bcb77');
    this.renderBackpack();
    UI.updateHUD(this.player, this.boss);
    this.updateEquipBar();
  },
  
  updateEquipBar() {
    const updateSlot = (id, slotId) => {
      const el = document.getElementById(slotId);
      if (!el) return;
      if (id) {
        const eq = EQUIP_DB[id];
        el.querySelector('.equip-icon').textContent = eq.icon;
        el.classList.add('has-item');
      } else {
        const icons = { eqWeapon: '🗡', eqArmor: '🧥', eqAmulet: '📿' };
        el.querySelector('.equip-icon').textContent = icons[slotId] || '?';
        el.classList.remove('has-item');
      }
    };
    updateSlot(this.equippedItems.weapon, 'eqWeapon');
    updateSlot(this.equippedItems.armor, 'eqArmor');
    updateSlot(this.equippedItems.amulet, 'eqAmulet');
  },
  
  showEquipInfo(slotType) {
    var current = this.equippedItems[slotType];
    if (current) {
      var eq = EQUIP_DB[current];
      UI.addCombatLog(eq.icon + ' ' + eq.name + ' - ' + eq.desc, RARITY_COLORS[eq.rarity]);
    } else {
      var names = { weapon: '武器', armor: '防具', amulet: '饰品' };
      UI.addCombatLog(names[slotType] + '栏为空，点击装备', '#888');
    }
  },
  
  endGame(win) {
    this.state = 'end';
    var screen = document.getElementById('endScreen');
    screen.style.display = 'flex';
    var levelData = Levels.getLevel(Levels.selectedLevel);
    
    if (win) {
      // 解锁下一关
      if (Levels.selectedLevel >= Levels.unlockedLevels && Levels.selectedLevel < 5) {
        Levels.unlockedLevels = Levels.selectedLevel + 1;
        localStorage.setItem('unlockedLevels', Levels.unlockedLevels);
      }
      
      document.getElementById('endTitle').textContent = this.gameCleared ? '🏆🏆🏆 全部通关！！！' : '🏆 胜利！';
      document.getElementById('endTitle').style.color = '#ffd93d';
      
      if (this.gameCleared) {
        document.getElementById('endDesc').innerHTML = '🎊 恭喜你击败了所有Boss！<br>🎖️ 获得称号：【天魔克星】<br>感谢你的游玩！';
      } else {
        document.getElementById('endDesc').textContent = '恭喜击败 ' + levelData.bossName + '！';
      }
      Sound.playSound('victory');
      
      // 撒花特效
      for (var i = 0; i < 100; i++) {
        setTimeout(function(i) {
          ParticleSystem.spawn(rand(0, canvas.width), rand(0, canvas.height * 0.4), 1, {
            color: ['#ffd93d', '#ff6b6b', '#6bcb77', '#4d96ff', '#a855f7'][Math.floor(Math.random() * 5)],
            size: rand(6, 18), decay: 0.015, vx: rand(-4, 4), vy: rand(2, 6),
            shape: Math.random() < 0.3 ? 'star' : 'circle', gravity: 0.03
          });
        }, i * 60);
      }
    } else {
      // 失败惩罚：失去已装备的装备
      const lostItems = [];
      if (this.equippedItems.weapon) { lostItems.push(EQUIP_DB[this.equippedItems.weapon].name); }
      if (this.equippedItems.armor) { lostItems.push(EQUIP_DB[this.equippedItems.armor].name); }
      if (this.equippedItems.amulet) { lostItems.push(EQUIP_DB[this.equippedItems.amulet].name); }
      
      this.equippedItems = { weapon: null, armor: null, amulet: null };
      
      document.getElementById('endTitle').textContent = '💀 挑战失败...';
      document.getElementById('endTitle').style.color = '#ff4757';
      document.getElementById('endDesc').textContent = '被 ' + levelData.bossName + ' 击败';
      
      if (lostItems.length > 0) {
        document.getElementById('endDesc').innerHTML += '<br><span style="color:#ff6b6b">失去装备：' + lostItems.join('、') + '</span>';
      }
      document.getElementById('endDesc').innerHTML += '<br><span style="color:#888">未穿装备和道具保留</span>';
      Sound.playSound('defeat');
    }
    
    document.getElementById('endStats').textContent = '总伤害: ' + this.stats.damage + ' | 闪避次数: ' + this.stats.dodgeCount;
    this.gameRunning = false;
  },

  // 玩家受到伤害
  dealPlayerDamage(dmg, source) {
    const p = this.player;
    if (p.invincible > 0 || p.buffs.shield > 0) {
      UI.addCombatLog('🛡 无敌闪避！', '#74b9ff');
      return;
    }
    if (p.lethalSurvive > 0 && p.hp - dmg <= 0 && Math.random() < p.lethalSurvive) {
      dmg = Math.ceil(dmg * 0.5);
      UI.addCombatLog('💫 龙之心发动！', '#ffd700');
    }
    p.hp = Math.max(0, p.hp - dmg);
    UI.showFloatText(p.x + rand(-15, 15), p.y - 60 + rand(-10, 10), '-' + dmg, '#ff4757', 20);
    UI.addCombatLog('💔 被' + source + '攻击 -' + dmg + 'HP', '#ff4757');
    ParticleSystem.spawn(p.x, p.y - 30, 8, { color: '#ff4757', size: rand(4, 10), decay: 0.06, vx: rand(-4, 4), vy: rand(-4, 0) });
    Sound.playSound('hurt');
    UI.updateHUD(p, Game.boss);
  },

  // 创建传送门
  createPortal() {
    this.portal = {
      x: this.arenaW - 150,
      y: this.arenaH / 2,
      timer: 0,
      particles: []
    };
    UI.addCombatLog('✨ 传送门出现！按 J 进入下一关', '#ffd700');
    Sound.playSound('portalAppear');
    
    // 生成传送门粒子
    for (let i = 0; i < 20; i++) {
      this.portal.particles.push({
        angle: Math.random() * Math.PI * 2,
        r: 30 + Math.random() * 20,
        speed: 0.5 + Math.random() * 1,
        size: 2 + Math.random() * 4
      });
    }
  },

  // 更新传送门
  updatePortal(dt) {
    if (!this.portal) return;
    this.portal.timer += dt;
    
    // 更新粒子
    this.portal.particles.forEach(p => {
      p.angle += p.speed * dt;
    });
  },

  // 绘制传送门
  drawPortal() {
    if (!this.portal) return;
    const p = this.portal;
    const t = p.timer;
    
    ctx.save();
    ctx.translate(p.x, p.y);
    
    // 外圈光环
    for (let i = 0; i < 3; i++) {
      const scale = 1 + i * 0.15 + Math.sin(t * 2 + i) * 0.05;
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.6 - i * 0.15})`;
      ctx.lineWidth = 3 - i * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, (45 + i * 10) * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // 旋转粒子
    p.particles.forEach((par, i) => {
      const px = Math.cos(par.angle) * par.r;
      const py = Math.sin(par.angle) * par.r * 0.6;
      const alpha = 0.5 + Math.sin(t * 3 + i) * 0.3;
      ctx.fillStyle = `rgba(100, 200, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, par.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // 中心光球
    const rg = ctx.createRadialGradient(0, 0, 5, 0, 0, 35);
    rg.addColorStop(0, `rgba(255, 255, 255, ${0.8 + Math.sin(t * 4) * 0.2})`);
    rg.addColorStop(0.5, `rgba(100, 200, 255, ${0.6 + Math.sin(t * 3) * 0.2})`);
    rg.addColorStop(1, 'rgba(100, 200, 255, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.fill();
    
    // "J" 提示
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('J', 0, 5);
    
    ctx.restore();
  },

  // 尝试进入传送门
  tryEnterPortal() {
    if (!this.portal || !this.player) return false;
    const d = Math.hypot(this.player.x - this.portal.x, this.player.y - this.portal.y);
    if (d < 60) {
      this.showPortalConfirm();
      return true;
    }
    return false;
  },

  // 显示传送门确认弹窗
  showPortalConfirm() {
    const popup = document.getElementById('portalConfirm');
    const levelInfo = document.getElementById('portalLevelInfo');
    if (!popup || !levelInfo) return;
    
    const nextLevel = Math.min(Levels.selectedLevel + 1, 5);
    levelInfo.textContent = '即将进入第 ' + nextLevel + ' 关';
    popup.style.display = 'block';
    this.portalConfirmShown = true;
  },

  // 隐藏传送门确认弹窗
  hidePortalConfirm() {
    const popup = document.getElementById('portalConfirm');
    if (popup) popup.style.display = 'none';
    this.portalConfirmShown = false;
  },

  // 确认进入下一关
  confirmEnterNextLevel() {
    this.hidePortalConfirm();
    this.enterNextLevel();
  },

  // 进入下一关
  enterNextLevel() {
    if (Levels.selectedLevel >= 5) {
      UI.addCombatLog('🏆 已通关全部关卡！', '#ffd700');
      this.endGame(true);
      return;
    }
    
    Levels.selectedLevel++;
    UI.addCombatLog('⚔️ 进入第 ' + Levels.selectedLevel + ' 关', '#ffd93d');
    this.startGame();
  }
};
