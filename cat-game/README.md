# 猫猫收集者 (Cat Collector)

一个零依赖的 HTML5 Canvas 小游戏：控制猫猫收集鱼，躲避狗狗，挑战最高分。

## 运行方式
- 直接用浏览器打开 `index.html`
- 或在终端启动一个本地静态服务器后访问：
  - Python 3: `python3 -m http.server 8080` 然后访问 `http://localhost:8080/cat-game/`

## 操作说明
- 键盘：WASD / 方向键移动，P 或 Esc 暂停/继续
- 移动端：屏幕左下角方向键移动，右上角按钮暂停

## 玩法
- 收集鱼 (+10 分)，每累计 50 分会增加一只狗狗
- 被狗狗碰到会失去一条生命，共 3 条
- Game Over 时会记录最高分（存储在浏览器 localStorage）

## 技术栈
- 纯原生 HTML/CSS/JavaScript，无任何构建或第三方依赖
- 基于 800x600 逻辑坐标，自动等比缩放自适应屏幕