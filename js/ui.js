// =============================================
// UI系统
// =============================================

const UI = {
  floatTexts: [],
  skillWarnings: [],
  combatLogEntries: [],
  maxLogEntries: 8,
  
  init() {
    this.setupEquipSlots();
    this.setupBackpackTabs();
    this.updateItemCounts();
    this.renderLevelSelect();
  },
  
  setupEquipSlots() {
    ['eqWeapon', 'eqArmor', 'eqAmulet'].forEach(slotId => {
      const el = document.getElementById(slotId);
      if (el) {
        el.addEventListener('click', () => {
          const slot = el.dataset.slot;
          if (Game && Game.showEquipInfo) {
            Game.showEquipInfo(slot);
          }
        });
      }
    });
  },
  
  setupBackpackTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (Game) {
          Game.currentTab = btn.dataset.tab;
          Game.renderBackpack();
        }
      });
    });
    
    document.getElementById('closeBackpack')?.addEventListener('click', () => {
      if (Game && Game.closeBackpack) {
        Game.closeBackpack();
      }
    });
  },
  
  renderLevelSelect() {
    const grid = document.getElementById('levelGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    for (let i = 1; i <= 5; i++) {
      const level = Levels.getLevel(i);
      const isUnlocked = i <= Levels.unlockedLevels;
      const isSelected = i === Levels.selectedLevel;
      
      const card = document.createElement('div');
      card.className = 'level-card' + (isSelected ? ' selected' : '') + (!isUnlocked ? ' locked' : '');
      card.style.opacity = isUnlocked ? '1' : '0.5';
      
      card.innerHTML = `
        <div class="level-icon">${isUnlocked ? level.bossIcon : '🔒'}</div>
        <div class="level-name">第${i}关</div>
        <div class="level-difficulty" style="color: ${CONFIG.DIFFICULTIES[i].color}">${level.difficulty}</div>
        <div class="level-desc">${level.name}</div>
        ${!isUnlocked ? '<div style="color:#ff6b6b;font-size:11px">需通关第' + (i-1) + '关</div>' : ''}
      `;
      
      if (isUnlocked) {
        card.addEventListener('click', () => {
          if (Game && Game.selectLevel) {
            Game.selectLevel(i);
          }
        });
      }
      
      grid.appendChild(card);
    }
  },
  
  updateHUD(player, boss) {
    if (!player) return;
    
    // 玩家血量
    const hpFill = document.getElementById('playerHpFill');
    const hpText = document.getElementById('playerHpText');
    const mpFill = document.getElementById('playerMpFill');
    
    if (hpFill) hpFill.style.width = (player.hp / player.maxHp * 100) + '%';
    if (hpText) hpText.textContent = Math.ceil(player.hp) + ' / ' + player.maxHp;
    if (mpFill) mpFill.style.width = (player.mp / player.maxMp * 100) + '%';
    
    // Boss血量
    if (boss) {
      const bossHpFill = document.getElementById('bossHpFill');
      const bossName = document.getElementById('bossName');
      const bossRage = document.getElementById('bossRage');
      
      if (bossHpFill) bossHpFill.style.width = (boss.hp / boss.maxHp * 100) + '%';
      if (bossName) {
        bossName.textContent = boss.icon + ' ' + boss.name;
        if (boss.rageMode) {
          bossName.style.color = '#ff0000';
        } else {
          bossName.style.color = '#ff6b6b';
        }
      }
      if (bossRage) bossRage.style.display = boss.rageMode ? 'block' : 'none';
    }
    
    // 技能冷却
    this.updateSkillCD(player);
    this.updateItemCounts();
  },
  
  updateSkillCD(player) {
    const updateSlot = (id, skill) => {
      const el = document.getElementById(id);
      if (!el) return;
      
      // 移除现有冷却显示
      const existingCD = el.querySelector('.skill-cd');
      if (existingCD) existingCD.remove();
      
      if (skill.cd > 0) {
        el.classList.remove('ready');
        const cdEl = document.createElement('div');
        cdEl.className = 'skill-cd';
        cdEl.textContent = Math.ceil(skill.cd);
        el.appendChild(cdEl);
      } else {
        el.classList.add('ready');
      }
    };
    
    updateSlot('slotJ', player.skills.normal);
    updateSlot('slotK', player.skills.skill1);
    updateSlot('slotU', player.skills.skill2);
    updateSlot('slotI', player.skills.skill3);
    updateSlot('slotL', player.skills.skill4);
    updateSlot('slotO', player.skills.skill5);
    updateSlot('slotSpace', player.skills.dodge);
  },
  
  updateItemCounts() {
    if (!Game) return;
    document.getElementById('heal-count').textContent = Game.items.heal;
    document.getElementById('atk-count').textContent = Game.items.attack;
    document.getElementById('def-count').textContent = Game.items.defense;
  },
  
  showFloatText(x, y, text, color = '#fff', size = 20) {
    this.floatTexts.push({
      x, y, text, color, size,
      life: 1.5, vy: -2, alpha: 1
    });
  },
  
  drawFloatTexts(ctx) {
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.y += ft.vy;
      ft.life -= 0.02;
      ft.alpha = ft.life / 1.5;
      
      if (ft.life <= 0) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = 'bold ' + ft.size + 'px Arial';
      ctx.textAlign = 'center';
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 10;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  },
  
  showSkillWarning(text, color = '#ff0000') {
    this.skillWarnings.push({
      text, color,
      life: 2, alpha: 1
    });
  },
  
  drawSkillWarning(ctx, w, h) {
    for (let i = this.skillWarnings.length - 1; i >= 0; i--) {
      const sw = this.skillWarnings[i];
      sw.life -= 0.016;
      sw.alpha = Math.min(1, sw.life);
      
      if (sw.life <= 0) {
        this.skillWarnings.splice(i, 1);
        continue;
      }
      
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      
      // 背景
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      const textWidth = ctx.measureText(sw.text).width + 40;
      ctx.fillRect(w/2 - textWidth/2, 100, textWidth, 40);
      
      // 文字
      ctx.fillStyle = sw.color;
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'center';
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 15;
      ctx.fillText(sw.text, w/2, 127);
      
      ctx.restore();
    }
  },
  
  addCombatLog(text, color = '#fff') {
    const log = document.getElementById('combatLog');
    if (!log) return;
    
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.style.color = color;
    entry.textContent = text;
    
    log.insertBefore(entry, log.firstChild);
    
    // 限制日志数量
    while (log.children.length > this.maxLogEntries) {
      log.removeChild(log.lastChild);
    }
    
    // 2秒后淡出
    setTimeout(() => {
      if (entry.parentNode) {
        entry.style.animation = 'none';
        entry.style.opacity = '0';
        entry.style.transition = 'opacity 0.5s';
        setTimeout(() => entry.remove(), 500);
      }
    }, 2000);
  },
  
  clear() {
    this.floatTexts = [];
    this.skillWarnings = [];
    const log = document.getElementById('combatLog');
    if (log) log.innerHTML = '';
  },

  // 显示装备掉落通知
  showDropNotification(icon, name, rarity) {
    const container = document.getElementById('dropNotify');
    if (!container) return;
    
    const colors = {
      'common': '#9ca3af',
      'uncommon': '#22c55e',
      'rare': '#3b82f6',
      'epic': '#a855f7',
      'legendary': '#f59e0b'
    };
    const color = colors[rarity] || colors['common'];
    
    const notif = document.createElement('div');
    notif.className = 'drop-notification';
    notif.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      border: 2px solid ${color};
      border-radius: 12px;
      padding: 15px 25px;
      display: flex;
      align-items: center;
      gap: 12px;
      animation: slideIn 0.3s ease-out;
      box-shadow: 0 0 20px ${color}40;
    `;
    
    notif.innerHTML = `
      <span style="font-size: 28px">${icon}</span>
      <div>
        <div style="color: ${color}; font-size: 14px; font-weight: bold">${rarity.toUpperCase()}</div>
        <div style="color: #fff; font-size: 16px">${name}</div>
      </div>
    `;
    
    container.appendChild(notif);
    
    // 3秒后移除
    setTimeout(() => {
      notif.style.animation = 'slideOut 0.3s ease-in forwards';
      setTimeout(() => notif.remove(), 300);
    }, 3000);
  }
};
