// =============================================
// 宝箱系统
// =============================================

const Treasure = {
  chest: null,
  chestLoot: [],
  canOpen: false,
  
  create(x, y) {
    this.chest = {
      x, y,
      width: 60,
      height: 50,
      opening: false,
      openTimer: 0,
      opened: false,
      glowTimer: 0,
    };
    this.canOpen = true;
    UI.addCombatLog('🎁 Boss变成了宝箱！', '#ffd700');
  },
  
  update(dt) {
    if (!this.chest) return;
    this.chest.glowTimer += dt * 3;
    if (this.chest.opening) {
      this.chest.openTimer += dt;
      if (this.chest.openTimer > 0.8 && !this.chest.opened) {
        this.chest.opened = true;
        this.spawnLoot();
        ParticleSystem.spawnTreasureOpen(this.chest.x, this.chest.y);
      }
    }
  },
  
  checkPlayerNear(player) {
    if (!this.chest || this.chest.opened) return false;
    const d = dist({ x: player.x, y: player.y - 30 }, { x: this.chest.x, y: this.chest.y });
    if (d < 80) {
      UI.addCombatLog('按 J 键打开宝箱', '#ffd700');
      return true;
    }
    return false;
  },
  
  openChest() {
    if (!this.chest || this.chest.opening || this.chest.opened) return;
    this.chest.opening = true;
  },
  
  spawnLoot() {
    const level = Levels.selectedLevel;
    const dropTable = DROP_TABLE[level] || DROP_TABLE[1];
    this.chestLoot = [];
    
    dropTable.forEach(item => {
      if (Math.random() < item.rate) this.chestLoot.push(item.id);
    });
    
    if (this.chestLoot.length === 0) {
      this.chestLoot.push(dropTable[Math.floor(Math.random() * dropTable.length)].id);
    }
    
    this.chestLoot.forEach(id => {
      const item = Game.inventory.find(i => i.id === id);
      if (item) item.count++;
      else Game.inventory.push({ id, count: 1 });
      
      const eq = EQUIP_DB[id];
      if (eq) {
        UI.showDropNotification(eq.icon, eq.name, eq.rarity);
        Sound.playSound('pickup');
        autoEquipItem(id);
      }
    });
    
    Game.items.heal += 2 + level;
    Game.items.attack += 1 + Math.floor(level / 2);
    Game.items.defense += 1 + Math.floor(level / 2);
    UI.addCombatLog(`🎁 获得 ${this.chestLoot.length} 件装备！`, '#ffd700');
    
    // 延迟创建传送门，让玩家先看到获得装备的提示
    setTimeout(() => {
      Game.createPortal();
    }, 800);
  },
  
  draw(ctx) {
    if (!this.chest) return;
    const c = this.chest;
    ctx.save();
    ctx.translate(c.x, c.y);
    
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 25, 35, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    const glow = 0.3 + Math.sin(c.glowTimer) * 0.2;
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 60);
    g.addColorStop(0, `rgba(255, 215, 0, ${glow})`);
    g.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();
    
    if (c.opened) {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(-25, -10, 50, 35);
      ctx.fillStyle = '#654321';
      ctx.fillRect(-22, -7, 44, 29);
      ctx.save();
      ctx.translate(-25, -10);
      ctx.rotate(-Math.PI * 0.7);
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(0, -5, 50, 10);
      ctx.restore();
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-18, -5, 36, 15);
    } else if (c.opening) {
      const p = Math.min(1, c.openTimer / 0.8);
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(-25, -10, 50, 35);
      ctx.save();
      ctx.translate(-25, -10);
      ctx.rotate(-p * Math.PI * 0.7);
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(0, -5, 50, 10);
      ctx.restore();
      if (p > 0.5) {
        ctx.fillStyle = `rgba(255, 215, 0, ${(p - 0.5) * 2 * 0.5})`;
        ctx.fillRect(-18, -8, 36, 20);
      }
    } else {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(-25, -10, 50, 35);
      ctx.fillStyle = '#A0522D';
      ctx.fillRect(-25, -25, 50, 18);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-8, -12, 16, 12);
      ctx.fillStyle = '#b8860b';
      ctx.beginPath();
      ctx.arc(0, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.strokeRect(-23, -23, 46, 14);
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, -8);
    }
    ctx.restore();
  },
  
  drawLootPrompt(ctx) {
    if (!this.chest || this.chest.opened) return;
    const c = this.chest;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(c.x - 50, c.y - 60, 100, 25);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1;
    ctx.strokeRect(c.x - 50, c.y - 60, 100, 25);
    ctx.fillStyle = '#ffd700';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('按 J 打开', c.x, c.y - 43);
    ctx.restore();
  },
  
  clear() {
    this.chest = null;
    this.chestLoot = [];
    this.canOpen = false;
  }
};

function autoEquipItem(id) {
  const eq = EQUIP_DB[id];
  if (!eq) return;
  const slot = eq.slot; // weapon, armor, amulet
  const current = Game.equippedItems[slot];
  
  if (!current) {
    Game.equippedItems[slot] = id;
    UI.addCombatLog(`✅ 自动装备：${eq.name}`, '#6bcb77');
    return;
  }
  
  const curEq = EQUIP_DB[current];
  if (!curEq) {
    Game.equippedItems[slot] = id;
    UI.addCombatLog(`✅ 自动装备：${eq.name}`, '#6bcb77');
    return;
  }
  
  const curStats = curEq.stats || {};
  const newStats = eq.stats || {};
  const curScore = (curStats.attack || 0) + (curStats.defense || 0) * 2 + (curStats.maxHp || 0) * 0.3 + (curStats.skillBonus || 0) * 100;
  const newScore = (newStats.attack || 0) + (newStats.defense || 0) * 2 + (newStats.maxHp || 0) * 0.3 + (newStats.skillBonus || 0) * 100;
  
  if (newScore > curScore) {
    Game.equippedItems[slot] = id;
    UI.addCombatLog(`⬆ 升级装备：${eq.name}`, '#6bcb77');
  }
}
