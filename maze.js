class Maze {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 21; // 奇數，確保邊界
        this.height = 21;
        this.maze = [];
        this.player = { x: 1, y: 1 };
        this.exit = { x: this.width - 2, y: this.height - 2 };
        this.autoSolving = false;
        this.solution = [];
        this.solutionIndex = 0;
        
        // 平滑移動相關屬性
        this.isMoving = false;
        this.moveStartTime = 0;
        this.moveDuration = 300; // 移動持續時間(毫秒)
        this.moveStartPos = { x: 1, y: 1 };
        this.moveTargetPos = { x: 1, y: 1 };
        this.currentPos = { x: 1, y: 1 }; // 實際繪製位置
        
        this.setupResponsiveCanvas();
        this.init();
        this.setupEventListeners();
        this.startGameLoop();
        
        // 監聽視窗大小變化
        window.addEventListener('resize', () => {
            this.setupResponsiveCanvas();
        });
    }

    setupResponsiveCanvas() {
        // 計算最適合的畫布大小
        const maxWidth = Math.min(window.innerWidth * 0.9, 600);
        const maxHeight = Math.min(window.innerHeight * 0.7, 600);
        const maxSize = Math.min(maxWidth, maxHeight);
        
        // 確保畫布是正方形且適合螢幕
        const canvasSize = Math.floor(maxSize / this.width) * this.width;
        this.cellSize = Math.floor(canvasSize / this.width);
        
        // 最小格子大小限制
        if (this.cellSize < 15) {
            this.cellSize = 15;
        }
        
        const finalCanvasSize = this.cellSize * this.width;
        
        this.canvas.width = finalCanvasSize;
        this.canvas.height = finalCanvasSize;
        this.canvas.style.width = finalCanvasSize + 'px';
        this.canvas.style.height = finalCanvasSize + 'px';
    }

    init() {
        this.generateMaze();
        this.currentPos = { x: this.player.x, y: this.player.y };
        this.draw();
        document.getElementById('status').textContent = '準備開始遊戲';
    }

    generateMaze() {
        // 初始化迷宮 - 全部為牆壁
        this.maze = Array(this.height).fill().map(() => Array(this.width).fill(1));
        
        // 使用遞歸回溯算法生成迷宮
        const stack = [];
        const startX = 1;
        const startY = 1;
        
        this.maze[startY][startX] = 0; // 設為通道
        stack.push([startX, startY]);
        
        const directions = [[0, -2], [2, 0], [0, 2], [-2, 0]]; // 上右下左
        
        while (stack.length > 0) {
            const [currentX, currentY] = stack[stack.length - 1];
            const neighbors = [];
            
            // 檢查所有方向的鄰居
            for (const [dx, dy] of directions) {
                const newX = currentX + dx;
                const newY = currentY + dy;
                
                if (newX > 0 && newX < this.width - 1 && 
                    newY > 0 && newY < this.height - 1 && 
                    this.maze[newY][newX] === 1) {
                    neighbors.push([newX, newY, dx, dy]);
                }
            }
            
            if (neighbors.length > 0) {
                // 隨機選擇一個鄰居
                const [nextX, nextY, dx, dy] = neighbors[Math.floor(Math.random() * neighbors.length)];
                
                // 打通牆壁
                this.maze[nextY][nextX] = 0;
                this.maze[currentY + dy / 2][currentX + dx / 2] = 0;
                
                stack.push([nextX, nextY]);
            } else {
                stack.pop();
            }
        }
        
        // 確保出口是通道
        this.maze[this.exit.y][this.exit.x] = 0;
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 繪製迷宮
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.maze[y][x] === 1) {
                    // 牆壁
                    this.ctx.fillStyle = '#333';
                    this.ctx.fillRect(x * this.cellSize, y * this.cellSize, this.cellSize, this.cellSize);
                } else {
                    // 通道
                    this.ctx.fillStyle = '#f8f8f8';
                    this.ctx.fillRect(x * this.cellSize, y * this.cellSize, this.cellSize, this.cellSize);
                }
            }
        }
        
        // 繪製出口
        this.ctx.fillStyle = '#4CAF50';
        this.ctx.fillRect(this.exit.x * this.cellSize + 2, this.exit.y * this.cellSize + 2, 
                         this.cellSize - 4, this.cellSize - 4);
        this.ctx.fillStyle = 'white';
        const fontSize = Math.max(12, this.cellSize * 0.6);
        this.ctx.font = `${fontSize}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('出', this.exit.x * this.cellSize + this.cellSize/2, 
                         this.exit.y * this.cellSize + this.cellSize/2 + fontSize/3);
        
        // 繪製解路徑（如果存在）
        if (this.solution.length > 0 && this.autoSolving) {
            this.ctx.strokeStyle = '#FF9800';
            this.ctx.lineWidth = Math.max(2, this.cellSize * 0.1);
            this.ctx.beginPath();
            for (let i = 0; i < Math.min(this.solutionIndex + 1, this.solution.length); i++) {
                const pos = this.solution[i];
                const centerX = pos.x * this.cellSize + this.cellSize / 2;
                const centerY = pos.y * this.cellSize + this.cellSize / 2;
                if (i === 0) {
                    this.ctx.moveTo(centerX, centerY);
                } else {
                    this.ctx.lineTo(centerX, centerY);
                }
            }
            this.ctx.stroke();
        }
        
        // 繪製玩家
        this.drawPlayer();
    }

    drawPlayer() {
        const centerX = this.currentPos.x * this.cellSize + this.cellSize / 2;
        const centerY = this.currentPos.y * this.cellSize + this.cellSize / 2;
        const carWidth = this.cellSize * 0.7;
        const carHeight = this.cellSize * 0.5;
        const carX = centerX - carWidth / 2;
        const carY = centerY - carHeight / 2;
        
        // 車身主體 (圓角矩形)
        this.ctx.fillStyle = '#FF4444';
        this.ctx.beginPath();
        const radius = 4;
        this.ctx.moveTo(carX + radius, carY);
        this.ctx.lineTo(carX + carWidth - radius, carY);
        this.ctx.quadraticCurveTo(carX + carWidth, carY, carX + carWidth, carY + radius);
        this.ctx.lineTo(carX + carWidth, carY + carHeight - radius);
        this.ctx.quadraticCurveTo(carX + carWidth, carY + carHeight, carX + carWidth - radius, carY + carHeight);
        this.ctx.lineTo(carX + radius, carY + carHeight);
        this.ctx.quadraticCurveTo(carX, carY + carHeight, carX, carY + carHeight - radius);
        this.ctx.lineTo(carX, carY + radius);
        this.ctx.quadraticCurveTo(carX, carY, carX + radius, carY);
        this.ctx.closePath();
        this.ctx.fill();
        
        // 車窗
        this.ctx.fillStyle = '#87CEEB';
        const windowWidth = carWidth * 0.6;
        const windowHeight = carHeight * 0.4;
        const windowX = centerX - windowWidth / 2;
        const windowY = centerY - windowHeight / 2;
        this.ctx.fillRect(windowX, windowY, windowWidth, windowHeight);
        
        // 車輪
        this.ctx.fillStyle = '#333';
        const wheelRadius = carHeight * 0.15;
        const wheelY = carY + carHeight + wheelRadius * 0.5;
        
        // 左輪
        this.ctx.beginPath();
        this.ctx.arc(carX + carWidth * 0.25, wheelY, wheelRadius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 右輪
        this.ctx.beginPath();
        this.ctx.arc(carX + carWidth * 0.75, wheelY, wheelRadius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 車輪輪圈
        this.ctx.fillStyle = '#666';
        this.ctx.beginPath();
        this.ctx.arc(carX + carWidth * 0.25, wheelY, wheelRadius * 0.6, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(carX + carWidth * 0.75, wheelY, wheelRadius * 0.6, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 車頭燈
        this.ctx.fillStyle = '#FFFF99';
        const headlightRadius = carHeight * 0.08;
        this.ctx.beginPath();
        this.ctx.arc(carX + carWidth - 2, centerY - carHeight * 0.15, headlightRadius, 0, Math.PI * 2);
        this.ctx.arc(carX + carWidth - 2, centerY + carHeight * 0.15, headlightRadius, 0, Math.PI * 2);
        this.ctx.fill();
    }

    movePlayer(dx, dy) {
        if (this.autoSolving || this.isMoving) return;
        
        const newX = this.player.x + dx;
        const newY = this.player.y + dy;
        
        if (this.isValidMove(newX, newY)) {
            this.startSmoothMove(newX, newY);
        }
    }

    startSmoothMove(targetX, targetY) {
        this.isMoving = true;
        this.moveStartTime = Date.now();
        this.moveStartPos = { x: this.player.x, y: this.player.y };
        this.moveTargetPos = { x: targetX, y: targetY };
        this.player.x = targetX;
        this.player.y = targetY;
    }

    updateSmoothMove() {
        if (!this.isMoving) return;
        
        const elapsed = Date.now() - this.moveStartTime;
        const progress = Math.min(elapsed / this.moveDuration, 1);
        
        // 使用緩動函數讓移動更自然
        const easeProgress = this.easeInOutQuad(progress);
        
        this.currentPos.x = this.moveStartPos.x + (this.moveTargetPos.x - this.moveStartPos.x) * easeProgress;
        this.currentPos.y = this.moveStartPos.y + (this.moveTargetPos.y - this.moveStartPos.y) * easeProgress;
        
        if (progress >= 1) {
            this.isMoving = false;
            this.currentPos.x = this.moveTargetPos.x;
            this.currentPos.y = this.moveTargetPos.y;
            this.checkWin();
        }
    }

    easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }

    startGameLoop() {
        const gameLoop = () => {
            this.updateSmoothMove();
            this.draw();
            requestAnimationFrame(gameLoop);
        };
        requestAnimationFrame(gameLoop);
    }

    isValidMove(x, y) {
        return x >= 0 && x < this.width && 
               y >= 0 && y < this.height && 
               this.maze[y][x] === 0;
    }

    checkWin() {
        if (this.player.x === this.exit.x && this.player.y === this.exit.y) {
            document.getElementById('status').textContent = '恭喜！您成功走出迷宮！';
            this.canvas.classList.add('success');
            setTimeout(() => {
                this.canvas.classList.remove('success');
            }, 2000);
        }
    }

    // A* 尋路算法
    findPath() {
        const start = { x: this.player.x, y: this.player.y };
        const goal = { x: this.exit.x, y: this.exit.y };
        
        const openSet = [start];
        const closedSet = [];
        const cameFrom = new Map();
        const gScore = new Map();
        const fScore = new Map();
        
        gScore.set(`${start.x},${start.y}`, 0);
        fScore.set(`${start.x},${start.y}`, this.heuristic(start, goal));
        
        while (openSet.length > 0) {
            // 找到 fScore 最小的節點
            let current = openSet.reduce((min, node) => {
                const currentF = fScore.get(`${node.x},${node.y}`) || Infinity;
                const minF = fScore.get(`${min.x},${min.y}`) || Infinity;
                return currentF < minF ? node : min;
            });
            
            if (current.x === goal.x && current.y === goal.y) {
                // 重建路徑
                const path = [];
                let temp = current;
                while (temp) {
                    path.unshift(temp);
                    temp = cameFrom.get(`${temp.x},${temp.y}`);
                }
                return path;
            }
            
            openSet.splice(openSet.indexOf(current), 1);
            closedSet.push(current);
            
            const neighbors = [
                { x: current.x + 1, y: current.y },
                { x: current.x - 1, y: current.y },
                { x: current.x, y: current.y + 1 },
                { x: current.x, y: current.y - 1 }
            ];
            
            for (const neighbor of neighbors) {
                if (!this.isValidMove(neighbor.x, neighbor.y) || 
                    closedSet.some(node => node.x === neighbor.x && node.y === neighbor.y)) {
                    continue;
                }
                
                const tentativeGScore = (gScore.get(`${current.x},${current.y}`) || 0) + 1;
                
                if (!openSet.some(node => node.x === neighbor.x && node.y === neighbor.y)) {
                    openSet.push(neighbor);
                } else if (tentativeGScore >= (gScore.get(`${neighbor.x},${neighbor.y}`) || Infinity)) {
                    continue;
                }
                
                cameFrom.set(`${neighbor.x},${neighbor.y}`, current);
                gScore.set(`${neighbor.x},${neighbor.y}`, tentativeGScore);
                fScore.set(`${neighbor.x},${neighbor.y}`, tentativeGScore + this.heuristic(neighbor, goal));
            }
        }
        
        return []; // 沒有找到路徑
    }

    heuristic(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    autoSolve() {
        if (this.autoSolving || this.isMoving) return;
        
        this.solution = this.findPath();
        if (this.solution.length === 0) {
            document.getElementById('status').textContent = '找不到解路徑！';
            return;
        }
        
        this.autoSolving = true;
        this.solutionIndex = 0;
        document.getElementById('status').textContent = '自動導航中...';
        
        const moveToNextPosition = () => {
            if (this.solutionIndex < this.solution.length && this.autoSolving) {
                const nextPos = this.solution[this.solutionIndex];
                this.startSmoothMove(nextPos.x, nextPos.y);
                this.solutionIndex++;
                
                // 等待移動完成後再移動到下一個位置
                const waitForMove = () => {
                    if (!this.isMoving) {
                        if (this.player.x === this.exit.x && this.player.y === this.exit.y) {
                            this.autoSolving = false;
                            this.checkWin();
                        } else if (this.autoSolving) {
                            setTimeout(moveToNextPosition, 100);
                        }
                    } else {
                        setTimeout(waitForMove, 50);
                    }
                };
                waitForMove();
            } else {
                this.autoSolving = false;
            }
        };
        
        moveToNextPosition();
    }

    stopAutoSolve() {
        this.autoSolving = false;
        this.solution = [];
        this.solutionIndex = 0;
        document.getElementById('status').textContent = '自動導航已停止';
    }

    newGame() {
        this.stopAutoSolve();
        this.isMoving = false;
        this.player = { x: 1, y: 1 };
        this.currentPos = { x: 1, y: 1 };
        this.exit = { x: this.width - 2, y: this.height - 2 };
        this.solution = [];
        this.solutionIndex = 0;
        this.generateMaze();
        document.getElementById('status').textContent = '新遊戲開始！';
    }

    setupEventListeners() {
        // 鍵盤控制
        document.addEventListener('keydown', (e) => {
            if (this.autoSolving || this.isMoving) return;
            
            switch(e.key) {
                case 'ArrowUp':
                    e.preventDefault();
                    this.movePlayer(0, -1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.movePlayer(0, 1);
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.movePlayer(-1, 0);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.movePlayer(1, 0);
                    break;
            }
        });
        
        // 按鈕事件
        document.getElementById('new-game').addEventListener('click', () => {
            this.newGame();
        });
        
        document.getElementById('auto-solve').addEventListener('click', () => {
            this.autoSolve();
        });
        
        document.getElementById('stop-auto').addEventListener('click', () => {
            this.stopAutoSolve();
        });
    }
}

// 初始化遊戲
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('maze-canvas');
    const maze = new Maze(canvas);
});
