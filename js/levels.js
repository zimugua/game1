// =============================================
// 关卡配置 - 5个关卡，每个都有独特的Boss外观和技能
// =============================================

const Levels = {
  selectedLevel: 1,
  unlockedLevels: 1, // 已解锁的关卡数
  clearedLevels: [], // 已通关的关卡
  
  getLevel(level) {
    const levels = {
      1: {
        name: '火焰洞穴',
        bossName: '火焰史莱姆',
        bossIcon: '🟡',
        difficulty: '简单',
        diffLevel: 1,
        bgColor: '#1a0a0a',
        floorColor: '#3d1a1a',
        bossColor: '#ff6b00',
        bossType: 'slime', // Boss类型
        spawnWaves: 2,
        mobsPerWave: 3
      },
      2: {
        name: '暗影森林',
        bossName: '暗影狼王',
        bossIcon: '🐺',
        difficulty: '普通',
        diffLevel: 2,
        bgColor: '#0a0a1a',
        floorColor: '#1a1a3a',
        bossColor: '#6b4fa0',
        bossType: 'wolf',
        spawnWaves: 3,
        mobsPerWave: 4
      },
      3: {
        name: '熔岩地狱',
        bossName: '炎魔领主',
        bossIcon: '🔴',
        difficulty: '困难',
        diffLevel: 3,
        bgColor: '#2a0a0a',
        floorColor: '#4a1a1a',
        bossColor: '#e74c3c',
        bossType: 'demon',
        spawnWaves: 4,
        mobsPerWave: 5
      },
      4: {
        name: '虚空领域',
        bossName: '虚空法师',
        bossIcon: '💜',
        difficulty: '噩梦',
        diffLevel: 4,
        bgColor: '#0a0a1a',
        floorColor: '#2a1a4a',
        bossColor: '#9b59b6',
        bossType: 'mage',
        spawnWaves: 5,
        mobsPerWave: 5
      },
      5: {
        name: '天魔宫殿',
        bossName: '天魔至尊',
        bossIcon: '👹',
        difficulty: '地狱',
        diffLevel: 5,
        bgColor: '#1a0a1a',
        floorColor: '#3a1a2a',
        bossColor: '#ffd700',
        bossType: 'demon_king',
        spawnWaves: 6,
        mobsPerWave: 6
      }
    };
    return levels[level] || levels[1];
  },
  
  getBossSkills(bossType) {
    const skillsByType = {
      // 火焰史莱姆 - 喷射火焰
      slime: [
        { name: '火焰喷射', type: 'fire_breath', damage: 15, range: 180, warnTime: 0.8, cooldown: 4, 
          exec: function(boss, player) {
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            for (let i = 0; i < 8; i++) {
              setTimeout(() => {
                const a = angle + (i - 3.5) * 0.15;
                boss.projectiles.push({
                  x: boss.x, y: boss.y - 30,
                  vx: Math.cos(a) * 200, vy: Math.sin(a) * 200,
                  angle: a, life: 1.5, type: 'fireball', damage: this.damage, r: 14
                });
              }, i * 50);
            }
            ParticleSystem.spawnExplosion(boss.x, boss.y - 30, '#ff6b00');
          }
        },
        { name: '火焰爆发', type: 'fire_explosion', damage: 25, range: 150, warnTime: 1.0, cooldown: 6,
          exec: function(boss, player) {
            Skills.addEffect('boss_skill_aoe', boss.x, boss.y - 40, {
              life: 0.6, color: '#ff6b00', radius: 150
            });
            if (dist(player, {x: boss.x, y: boss.y - 40}) < 150 && player.invincible <= 0) {
              dealPlayerDamage(25, '火焰爆发');
            }
            ParticleSystem.spawnExplosion(boss.x, boss.y - 40, '#ff4500');
          }
        }
      ],
      
      // 暗影狼王 - 直线冲刺
      wolf: [
        { name: '暗影冲刺', type: 'shadow_dash', damage: 35, range: 300, warnTime: 0.6, cooldown: 3.5,
          exec: function(boss, player) {
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            boss.dashVx = Math.cos(angle) * 450;
            boss.dashVy = Math.sin(angle) * 450;
            boss.dashTimer = 0.6;
            // 冲刺轨迹
            for (let i = 0; i < 15; i++) {
              setTimeout(() => {
                ParticleSystem.create(boss.x, boss.y - 30, {
                  color: '#6b4fa0', size: rand(5, 15), decay: 0.05,
                  vx: rand(-3, 3), vy: rand(-3, 3), shape: 'circle'
                });
              }, i * 30);
            }
          }
        },
        { name: '狼嚎', type: 'wolf_howl', damage: 10, range: 200, warnTime: 0.8, cooldown: 5,
          exec: function(boss, player) {
            if (dist(player, boss) < 200 && player.invincible <= 0) {
              dealPlayerDamage(10, '狼嚎');
            }
            // 冲击波视觉效果
            Skills.addEffect('boss_skill_aoe', boss.x, boss.y - 40, {
              life: 0.5, color: '#9b59b6', radius: 200
            });
          }
        }
      ],
      
      // 炎魔领主 - 火焰攻击+扇形斩
      demon: [
        { name: '火焰重击', type: 'flame_slash', damage: 30, range: 120, warnTime: 0.7, cooldown: 3,
          exec: function(boss, player) {
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            boss.slamAngle = angle;
            boss.slamTimer = 0.4;
            if (dist(player, boss) < 120 && player.invincible <= 0) {
              dealPlayerDamage(30, '火焰重击');
            }
            Skills.addEffect('boss_skill_aoe', boss.x + Math.cos(angle) * 60, boss.y - 40 + Math.sin(angle) * 60, {
              life: 0.4, color: '#e74c3c', radius: 60
            });
          }
        },
        { name: '地狱火雨', type: 'hellfire', damage: 20, range: 250, warnTime: 1.2, cooldown: 7,
          exec: function(boss, player) {
            for (let i = 0; i < 6; i++) {
              setTimeout(() => {
                const tx = player.x + rand(-80, 80);
                const ty = player.y + rand(-80, 80);
                Skills.addEffect('boss_skill_aoe', tx, ty, {
                  life: 0.5, color: '#ff4500', radius: 50
                });
                if (dist(player, {x: tx, y: ty}) < 50 && player.invincible <= 0) {
                  dealPlayerDamage(20, '地狱火雨');
                }
                ParticleSystem.spawnExplosion(tx, ty, '#ff4500');
              }, i * 150);
            }
          }
        }
      ],
      
      // 虚空法师 - 多种魔法攻击
      mage: [
        { name: '虚空波动', type: 'void_wave', damage: 25, range: 180, warnTime: 0.6, cooldown: 2.5,
          exec: function(boss, player) {
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            boss.projectiles.push({
              x: boss.x, y: boss.y - 40,
              vx: Math.cos(angle) * 250, vy: Math.sin(angle) * 250,
              angle: angle, life: 2, type: 'orb', damage: 25, r: 18
            });
          }
        },
        { name: '暗影锁链', type: 'shadow_chain', damage: 15, range: 150, warnTime: 1.0, cooldown: 5,
          exec: function(boss, player) {
            if (dist(player, boss) < 150) {
              dealPlayerDamage(15, '暗影锁链');
              // 减速效果（通过公告提示）
              UI.addCombatLog('被暗影锁链束缚！', '#9b59b6');
            }
            Skills.addEffect('boss_skill_aoe', boss.x, boss.y - 40, {
              life: 0.6, color: '#9b59b6', radius: 150
            });
          }
        },
        { name: '时空扭曲', type: 'time_warp', damage: 40, range: 120, warnTime: 1.5, cooldown: 10,
          exec: function(boss, player) {
            if (dist(player, boss) < 120 && player.invincible <= 0) {
              dealPlayerDamage(40, '时空扭曲');
            }
            ParticleSystem.spawnExplosion(boss.x, boss.y - 40, '#a855f7');
          }
        }
      ],
      
      // 天魔至尊 - 终极技能
      demon_king: [
        { name: '天魔斩', type: 'demon_slash', damage: 40, range: 140, warnTime: 0.7, cooldown: 3,
          exec: function(boss, player) {
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
            boss.slamAngle = angle;
            boss.slamTimer = 0.5;
            if (dist(player, boss) < 140 && player.invincible <= 0) {
              dealPlayerDamage(40, '天魔斩');
            }
            Skills.addEffect('boss_skill_aoe', boss.x + Math.cos(angle) * 70, boss.y - 40 + Math.sin(angle) * 70, {
              life: 0.5, color: '#ffd700', radius: 70
            });
          }
        },
        { name: '魔焰焚天', type: 'inferno', damage: 30, range: 300, warnTime: 1.2, cooldown: 6,
          exec: function(boss, player) {
            for (let i = 0; i < 10; i++) {
              setTimeout(() => {
                const tx = player.x + rand(-100, 100);
                const ty = player.y + rand(-100, 100);
                Skills.addEffect('boss_skill_aoe', tx, ty, {
                  life: 0.6, color: '#ffd700', radius: 60
                });
                if (dist(player, {x: tx, y: ty}) < 60 && player.invincible <= 0) {
                  dealPlayerDamage(30, '魔焰焚天');
                }
                ParticleSystem.spawnExplosion(tx, ty, '#ff4500');
              }, i * 100);
            }
          }
        },
        { name: '魔威压制', type: 'demon_pressure', damage: 50, range: 100, warnTime: 1.8, cooldown: 12,
          exec: function(boss, player) {
            if (dist(player, boss) < 100 && player.invincible <= 0) {
              dealPlayerDamage(50, '魔威压制');
            }
            ParticleSystem.spawnExplosion(boss.x, boss.y - 40, '#ffd700');
            ParticleSystem.spawnBossRage(boss.x, boss.y - 40);
          }
        }
      ]
    };
    return skillsByType[bossType] || skillsByType.slime;
  }
};
