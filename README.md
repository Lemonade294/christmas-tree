# 冬日来信 · 一棵会旋转的圣诞树

一棵用粒子写成的粉色圣诞树，白天是代码，夜晚是浪漫。
参考抖音 @可乐鸡翅 的 Python 圣诞树灵感，用网页重新实现，并加上了礼物、颜色与树洞。

![Merry Christmas](https://img.shields.io/badge/Merry-Christmas-ffb3d9?style=for-the-badge)

## ✨ 功能

- **🌲 旋转粒子圣诞树**：Canvas 绘制的 3D 螺旋粒子，顶部一颗爱心，自动旋转，也能用鼠标 / 手指拖拽、滚轮旋转。
- **🎁 圣诞礼物橱窗**：40 份节日小礼物挂在橱窗里，点开每一份都是一封信，里面写着：
  - 古典诗词（众里寻他千百度…… / 山有木兮木有枝……）
  - 文学经典名句（黑塞、三毛、木心、村上春树……）
  - 网络治愈短句（央视夜读、公众号、小红书风格）
  - 每封信配一幅手绘线条插画与火漆印章。
- **🎨 颜色菜单**：12 种颜色，一键给树换衣裳（樱花粉、莓果红、香槟金、极光绿……）。
- **💌 树洞**：写下心事 → 折进信封 → 封蜡投进树洞；每个人都能点开陌生人的信。留言保存在浏览器本地（localStorage），并预置了 5 封陌生人的来信。

## 🚀 本地运行

网页版无需构建，直接双击 `index.html` 即可；或者起一个静态服务器：

```bash
cd christmas-tree
python -m http.server 8080
# 浏览器打开 http://localhost:8080
```

Python 版（纯标准库，无需 pip 安装）：

```bash
python python/christmas_tree.py
```

鼠标拖拽旋转，右上角按钮换色。

## 📁 目录结构

```
christmas-tree/
├── index.html          # 页面结构
├── css/style.css       # 全部样式（信纸、橱窗、信封等）
├── js/
│   ├── data.js         # 40 份礼物文案 / 手绘 SVG / 颜色 / 树洞预置信
│   ├── tree.js         # 3D 粒子圣诞树 + 旋转交互
│   └── app.js          # 星空 / 飘雪 / 菜单 / 礼物 / 颜色 / 树洞
├── python/
│   └── christmas_tree.py  # Python 版旋转圣诞树
└── README.md
```

## 📄 说明

- 树洞留言保存在**当前浏览器**的 localStorage 中，不会上传到服务器。若想让所有访问者共享留言，需要接入后端（如 Firebase / Supabase / 自建 API），可自行扩展。
- 字体使用 Google Fonts 的思源宋体与 Cormorant Garamond，离线时会回退到系统宋体。

愿这个冬天，有人与你立黄昏，有人问你粥可温。❄
