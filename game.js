// 游戏配置
const CONFIG = {
    canvasWidth: 800,
    canvasHeight: 600,
    playerSpeed: 4,
    enemySpeed: 2,
    bulletSpeed: 8,
    playerBulletSpeed: 10,
    bulletSize: 5,
    tankSize: 30,
    spawnInterval: 3000,
    maxEnemies: 5
};

// 游戏状态
const gameState = {
    running: false,
    paused: false,
    score: 0,
    lives: 3,
    level: 1,
    lastSpawnTime: 0
};

// 获取画布和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 玩家坦克
const player = {
    x: CONFIG.canvasWidth / 2 - CONFIG.tankSize / 2,
    y: CONFIG.canvasHeight - 50,
    width: CONFIG.tankSize,
    height: CONFIG.tankSize,
    direction: 'up',
    color: '#00ff00',
    bullets: []
};

// 敌人数组
let enemies = [];

// 障碍物数组
let obstacles = [];

// 粒子效果数组
let particles = [];

// 按键状态
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    w: false,
    s: false,
    a: false,
    d: false,
    ' ': false
};

// 初始化障碍物
function initObstacles() {
    obstacles = [];
    const obstacleCount = 8 + gameState.level * 2;

    for (let i = 0; i < obstacleCount; i++) {
        let obstacle;
        let overlap;
        let attempts = 0;

        do {
            overlap = false;
            obstacle = {
                x: Math.random() * (CONFIG.canvasWidth - 60) + 30,
                y: Math.random() * (CONFIG.canvasHeight - 200) + 50,
                width: 40 + Math.random() * 40,
                height: 20 + Math.random() * 30,
                type: Math.random() > 0.7 ? 'brick' : 'concrete'
            };

            // 检查是否与玩家出生点重叠
            if (obstacle.y > CONFIG.canvasHeight - 150) {
                overlap = true;
            }

            // 检查是否与其他障碍物重叠
            for (let obs of obstacles) {
                if (checkCollision(obstacle, obs)) {
                    overlap = true;
                    break;
                }
            }
            attempts++;
        } while (overlap && attempts < 50);

        if (!overlap) {
            obstacles.push(obstacle);
        }
    }
}

// 创建粒子效果
function createParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 30,
            color: color,
            size: 3 + Math.random() * 4
        });
    }
}

// 生成敌人
function spawnEnemy() {
    if (enemies.length >= CONFIG.maxEnemies + gameState.level) return;

    const edge = Math.floor(Math.random() * 3); // 0: 上, 1: 左, 2: 右
    let enemy = {
        width: CONFIG.tankSize,
        height: CONFIG.tankSize,
        direction: 'down',
        color: '#ff4444',
        bullets: [],
        lastShot: Date.now(),
        moveTimer: 0,
        targetX: Math.random() * CONFIG.canvasWidth,
        targetY: Math.random() * CONFIG.canvasHeight
    };

    switch (edge) {
        case 0: // 上方
            enemy.x = Math.random() * (CONFIG.canvasWidth - CONFIG.tankSize);
            enemy.y = 0;
            enemy.direction = 'down';
            break;
        case 1: // 左侧
            enemy.x = 0;
            enemy.y = Math.random() * 200;
            enemy.direction = 'right';
            break;
        case 2: // 右侧
            enemy.x = CONFIG.canvasWidth - CONFIG.tankSize;
            enemy.y = Math.random() * 200;
            enemy.direction = 'left';
            break;
    }

    enemies.push(enemy);
}

// 检测碰撞
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 检测障碍物碰撞
function checkObstacleCollision(tank) {
    for (let obs of obstacles) {
        if (checkCollision(tank, obs)) {
            return true;
        }
    }
    return false;
}

// 移动玩家
function movePlayer() {
    let newX = player.x;
    let newY = player.y;

    if (keys.ArrowUp || keys.w) {
        newY -= CONFIG.playerSpeed;
        player.direction = 'up';
    }
    if (keys.ArrowDown || keys.s) {
        newY += CONFIG.playerSpeed;
        player.direction = 'down';
    }
    if (keys.ArrowLeft || keys.a) {
        newX -= CONFIG.playerSpeed;
        player.direction = 'left';
    }
    if (keys.ArrowRight || keys.d) {
        newX += CONFIG.playerSpeed;
        player.direction = 'right';
    }

    // 边界检测
    newX = Math.max(0, Math.min(CONFIG.canvasWidth - player.width, newX));
    newY = Math.max(0, Math.min(CONFIG.canvasHeight - player.height, newY));

    // 检测障碍物碰撞
    const testTank = { x: newX, y: newY, width: player.width, height: player.height };
    if (!checkObstacleCollision(testTank)) {
        player.x = newX;
        player.y = newY;
    }
}

// 移动敌人
function moveEnemies() {
    enemies.forEach(enemy => {
        let newX = enemy.x;
        let newY = enemy.y;

        enemy.moveTimer++;

        // 定期改变方向
        if (enemy.moveTimer > 60 + Math.random() * 60) {
            enemy.moveTimer = 0;
            const directions = ['up', 'down', 'left', 'right'];
            enemy.direction = directions[Math.floor(Math.random() * directions.length)];
        }

        // 简单的AI - 偶尔朝向玩家
        if (Math.random() < 0.02) {
            if (Math.abs(player.x - enemy.x) > Math.abs(player.y - enemy.y)) {
                enemy.direction = player.x > enemy.x ? 'right' : 'left';
            } else {
                enemy.direction = player.y > enemy.y ? 'down' : 'up';
            }
        }

        switch (enemy.direction) {
            case 'up':
                newY -= CONFIG.enemySpeed;
                break;
            case 'down':
                newY += CONFIG.enemySpeed;
                break;
            case 'left':
                newX -= CONFIG.enemySpeed;
                break;
            case 'right':
                newX += CONFIG.enemySpeed;
                break;
        }

        // 边界检测
        newX = Math.max(0, Math.min(CONFIG.canvasWidth - enemy.width, newX));
        newY = Math.max(0, Math.min(CONFIG.canvasHeight - enemy.height, newY));

        // 检测障碍物碰撞
        const testTank = { x: newX, y: newY, width: enemy.width, height: enemy.height };
        if (!checkObstacleCollision(testTank)) {
            enemy.x = newX;
            enemy.y = newY;
        } else {
            // 碰到障碍物改变方向
            enemy.moveTimer = 100;
        }

        // 敌人射击
        if (Date.now() - enemy.lastShot > 2000 - gameState.level * 100) {
            enemyShoot(enemy);
            enemy.lastShot = Date.now();
        }
    });
}

// 玩家射击
function playerShoot() {
    const bullet = {
        x: player.x + player.width / 2 - CONFIG.bulletSize / 2,
        y: player.y + player.height / 2 - CONFIG.bulletSize / 2,
        width: CONFIG.bulletSize,
        height: CONFIG.bulletSize,
        direction: player.direction,
        isPlayer: true
    };

    switch (player.direction) {
        case 'up':
            bullet.y = player.y - CONFIG.bulletSize;
            break;
        case 'down':
            bullet.y = player.y + player.height;
            break;
        case 'left':
            bullet.x = player.x - CONFIG.bulletSize;
            break;
        case 'right':
            bullet.x = player.x + player.width;
            break;
    }

    player.bullets.push(bullet);
}

// 敌人射击
function enemyShoot(enemy) {
    const bullet = {
        x: enemy.x + enemy.width / 2 - CONFIG.bulletSize / 2,
        y: enemy.y + enemy.height / 2 - CONFIG.bulletSize / 2,
        width: CONFIG.bulletSize,
        height: CONFIG.bulletSize,
        direction: enemy.direction,
        isPlayer: false
    };

    switch (enemy.direction) {
        case 'up':
            bullet.y = enemy.y - CONFIG.bulletSize;
            break;
        case 'down':
            bullet.y = enemy.y + enemy.height;
            break;
        case 'left':
            bullet.x = enemy.x - CONFIG.bulletSize;
            break;
        case 'right':
            bullet.x = enemy.x + enemy.width;
            break;
    }

    enemy.bullets.push(bullet);
}

// 移动子弹
function moveBullets() {
    // 移动玩家子弹
    player.bullets = player.bullets.filter(bullet => {
        switch (bullet.direction) {
            case 'up':
                bullet.y -= CONFIG.playerBulletSpeed;
                break;
            case 'down':
                bullet.y += CONFIG.playerBulletSpeed;
                break;
            case 'left':
                bullet.x -= CONFIG.playerBulletSpeed;
                break;
            case 'right':
                bullet.x += CONFIG.playerBulletSpeed;
                break;
        }

        // 边界检测
        return bullet.x > 0 && bullet.x < CONFIG.canvasWidth &&
               bullet.y > 0 && bullet.y < CONFIG.canvasHeight;
    });

    // 移动敌人子弹
    enemies.forEach(enemy => {
        enemy.bullets = enemy.bullets.filter(bullet => {
            switch (bullet.direction) {
                case 'up':
                    bullet.y -= CONFIG.bulletSpeed;
                    break;
                case 'down':
                    bullet.y += CONFIG.bulletSpeed;
                    break;
                case 'left':
                    bullet.x -= CONFIG.bulletSpeed;
                    break;
                case 'right':
                    bullet.x += CONFIG.bulletSpeed;
                    break;
            }

            // 边界检测
            return bullet.x > 0 && bullet.x < CONFIG.canvasWidth &&
                   bullet.y > 0 && bullet.y < CONFIG.canvasHeight;
        });
    });
}

// 检测子弹碰撞
function checkBulletCollisions() {
    // 玩家子弹击中敌人
    player.bullets = player.bullets.filter(bullet => {
        let hit = false;

        // 检查是否击中敌人
        enemies = enemies.filter(enemy => {
            if (checkCollision(bullet, enemy)) {
                hit = true;
                gameState.score += 100;
                updateUI();
                createParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff4444', 15);

                // 检查升级
                if (gameState.score >= gameState.level * 500) {
                    gameState.level++;
                    updateUI();
                }
                return false;
            }
            return true;
        });

        // 检查是否击中障碍物
        if (!hit) {
            obstacles = obstacles.filter(obs => {
                if (checkCollision(bullet, obs)) {
                    hit = true;
                    if (obs.type === 'brick') {
                        createParticles(bullet.x, bullet.y, '#cd853f', 5);
                        return false; // 砖块可被摧毁
                    }
                    createParticles(bullet.x, bullet.y, '#808080', 3);
                    return true; // 混凝土不可被摧毁
                }
                return true;
            });
        }

        return !hit;
    });

    // 敌人子弹击中玩家
    enemies.forEach(enemy => {
        enemy.bullets = enemy.bullets.filter(bullet => {
            let hit = false;

            if (checkCollision(bullet, player)) {
                hit = true;
                gameState.lives--;
                updateUI();
                createParticles(player.x + player.width / 2, player.y + player.height / 2, '#00ff00', 20);

                if (gameState.lives <= 0) {
                    gameOver();
                }
                return false;
            }

            // 敌人子弹也能击中障碍物
            obstacles = obstacles.filter(obs => {
                if (checkCollision(bullet, obs)) {
                    hit = true;
                    if (obs.type === 'brick') {
                        createParticles(bullet.x, bullet.y, '#cd853f', 5);
                        return false;
                    }
                    return true;
                }
                return true;
            });

            return !hit;
        });
    });

    // 玩家与敌人碰撞
    enemies = enemies.filter(enemy => {
        if (checkCollision(player, enemy)) {
            gameState.lives--;
            updateUI();
            createParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff4444', 15);

            if (gameState.lives <= 0) {
                gameOver();
            }
            return false;
        }
        return true;
    });
}

// 更新粒子
function updateParticles() {
    particles = particles.filter(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life--;
        particle.vy += 0.2; // 重力
        return particle.life > 0;
    });
}

// 绘制坦克
function drawTank(tank, isPlayer = false) {
    ctx.save();
    ctx.translate(tank.x + tank.width / 2, tank.y + tank.height / 2);

    // 根据方向旋转
    let rotation = 0;
    switch (tank.direction) {
        case 'up':
            rotation = 0;
            break;
        case 'right':
            rotation = Math.PI / 2;
            break;
        case 'down':
            rotation = Math.PI;
            break;
        case 'left':
            rotation = -Math.PI / 2;
            break;
    }
    ctx.rotate(rotation);

    // 坦克身体
    ctx.fillStyle = tank.color;
    ctx.fillRect(-tank.width / 2 + 5, -tank.height / 2 + 5, tank.width - 10, tank.height - 10);

    // 坦克履带
    ctx.fillStyle = isPlayer ? '#008000' : '#8b0000';
    ctx.fillRect(-tank.width / 2, -tank.height / 2, 6, tank.height);
    ctx.fillRect(tank.width / 2 - 6, -tank.height / 2, 6, tank.height);

    // 坦克炮塔
    ctx.fillStyle = isPlayer ? '#00cc00' : '#cc0000';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // 炮管
    ctx.fillStyle = '#333';
    ctx.fillRect(-3, -tank.height / 2 - 5, 6, tank.height / 2);

    ctx.restore();
}

// 绘制障碍物
function drawObstacles() {
    obstacles.forEach(obs => {
        if (obs.type === 'brick') {
            // 砖块
            ctx.fillStyle = '#cd853f';
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.strokeStyle = '#8b4513';
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

            // 砖块纹理
            ctx.strokeStyle = '#a0522d';
            ctx.beginPath();
            for (let i = 0; i < obs.height; i += 10) {
                ctx.moveTo(obs.x, obs.y + i);
                ctx.lineTo(obs.x + obs.width, obs.y + i);
            }
            for (let i = 0; i < obs.width; i += 20) {
                ctx.moveTo(obs.x + i, obs.y);
                ctx.lineTo(obs.x + i, obs.y + obs.height);
            }
            ctx.stroke();
        } else {
            // 混凝土
            ctx.fillStyle = '#808080';
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.strokeStyle = '#606060';
            ctx.lineWidth = 3;
            ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        }
    });
}

// 绘制子弹
function drawBullets() {
    // 玩家子弹
    player.bullets.forEach(bullet => {
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2, bullet.width, 0, Math.PI * 2);
        ctx.fill();

        // 发光效果
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // 敌人子弹
    enemies.forEach(enemy => {
        enemy.bullets.forEach(bullet => {
            ctx.fillStyle = '#ff8800';
            ctx.beginPath();
            ctx.arc(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2, bullet.width, 0, Math.PI * 2);
            ctx.fill();

            ctx.shadowColor = '#ff8800';
            ctx.shadowBlur = 10;
            ctx.fill();
            ctx.shadowBlur = 0;
        });
    });
}

// 绘制粒子
function drawParticles() {
    particles.forEach(particle => {
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = particle.life / 30;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// 绘制游戏结束画面
function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 - 50);

    ctx.fillStyle = '#fff';
    ctx.font = '24px Arial';
    ctx.fillText(`最终分数: ${gameState.score}`, CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 + 20);
    ctx.fillText('按 R 重新开始', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 + 60);
}

// 绘制开始画面
function drawStartScreen() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

    // 绘制网格背景
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < CONFIG.canvasWidth; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CONFIG.canvasHeight);
        ctx.stroke();
    }
    for (let i = 0; i < CONFIG.canvasHeight; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CONFIG.canvasWidth, i);
        ctx.stroke();
    }

    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🎮 坦克大战', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 - 60);

    ctx.fillStyle = '#fff';
    ctx.font = '24px Arial';
    ctx.fillText('点击"开始游戏"按钮开始', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);
    ctx.fillText('消灭所有敌人获得高分！', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2 + 40);
}

// 游戏结束
function gameOver() {
    gameState.running = false;
    gameState.paused = false;
    drawGameOver();
    document.getElementById('startBtn').disabled = false;
}

// 更新UI
function updateUI() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('lives').textContent = gameState.lives;
    document.getElementById('level').textContent = gameState.level;
}

// 游戏主循环
function gameLoop() {
    if (!gameState.running) return;

    if (!gameState.paused) {
        // 清除画布
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

        // 绘制网格背景
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < CONFIG.canvasWidth; i += 40) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, CONFIG.canvasHeight);
            ctx.stroke();
        }
        for (let i = 0; i < CONFIG.canvasHeight; i += 40) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(CONFIG.canvasWidth, i);
            ctx.stroke();
        }

        // 移动玩家
        movePlayer();

        // 移动敌人
        moveEnemies();

        // 移动子弹
        moveBullets();

        // 检测碰撞
        checkBulletCollisions();

        // 更新粒子
        updateParticles();

        // 生成敌人
        if (Date.now() - gameState.lastSpawnTime > CONFIG.spawnInterval) {
            spawnEnemy();
            gameState.lastSpawnTime = Date.now();
        }

        // 绘制
        drawObstacles();
        drawTank(player, true);
        enemies.forEach(enemy => drawTank(enemy, false));
        drawBullets();
        drawParticles();
    } else {
        // 暂停画面
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂停', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);
    }

    requestAnimationFrame(gameLoop);
}

// 开始游戏
function startGame() {
    gameState.running = true;
    gameState.paused = false;
    gameState.score = 0;
    gameState.lives = 3;
    gameState.level = 1;

    // 重置玩家
    player.x = CONFIG.canvasWidth / 2 - player.width / 2;
    player.y = CONFIG.canvasHeight - 50;
    player.direction = 'up';
    player.bullets = [];

    // 清空敌人和粒子
    enemies = [];
    particles = [];

    // 初始化障碍物
    initObstacles();

    updateUI();
    document.getElementById('startBtn').disabled = true;

    gameLoop();
}

// 重置游戏
function resetGame() {
    startGame();
}

// 事件监听
document.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        keys[e.key] = true;
        e.preventDefault();
    }

    // 射击
    if (e.key === ' ' && gameState.running && !gameState.paused) {
        playerShoot();
        e.preventDefault();
    }

    // 暂停
    if (e.key === 'p' || e.key === 'P') {
        if (gameState.running) {
            gameState.paused = !gameState.paused;
            document.getElementById('pauseBtn').textContent = gameState.paused ? '继续' : '暂停';
        }
    }

    // 重新开始
    if (e.key === 'r' || e.key === 'R') {
        if (!gameState.running || gameState.lives <= 0) {
            resetGame();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        keys[e.key] = false;
    }
});

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', () => {
    if (gameState.running) {
        gameState.paused = !gameState.paused;
        document.getElementById('pauseBtn').textContent = gameState.paused ? '继续' : '暂停';
    }
});
document.getElementById('restartBtn').addEventListener('click', resetGame);

// 绘制初始画面
drawStartScreen();