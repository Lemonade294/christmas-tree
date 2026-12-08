#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
一棵会旋转的粉色圣诞树 · Python 版
纯标准库实现（tkinter），无需安装任何第三方依赖。

运行：
    python christmas_tree.py

交互：
    · 鼠标拖拽 —— 旋转圣诞树
    · 滚轮 / 上下方向键 —— 微调角度
    · 点击右上角颜色按钮 —— 换色
    · 按 Esc 或关闭窗口退出
"""

import tkinter as tk
import math
import random

# ---------------- 画布 ----------------
W, H = 1000, 820
CX, CY = W // 2, int(H * 0.60)
TREE_H = 560
MAX_R = TREE_H * 0.33
FOV = 900

COLORS = [
    ("樱花粉", "#ffb3d9"),
    ("莓果红", "#ff7b95"),
    ("香槟金", "#f5d08a"),
    ("极光绿", "#8fe3c4"),
    ("薄荷蓝", "#9ad9f5"),
    ("薰衣草", "#c9a7f5"),
    ("月光白", "#f2f0ff"),
    ("蜜桃橙", "#ffb885"),
]

# ---------------- 粒子 ----------------
particles = []


def build_particles():
    particles.clear()
    # 螺旋树冠
    layers = 17
    for layer in range(layers):
        t = layer / (layers - 1)
        y = -(1 - t) * TREE_H  # 顶部在上，底部在下
        radius = (t ** 0.78) * MAX_R  # 顶窄底宽（正锥）
        count = int(30 + t * 90)
        phase = layer * 0.55
        for i in range(count):
            a = (i / count) * math.tau + phase
            r = max(0, radius + random.uniform(-MAX_R * 0.045, MAX_R * 0.045))
            particles.append({
                "x": math.cos(a) * r,
                "y": y + random.uniform(-8, 8),
                "z": math.sin(a) * r,
                "size": random.uniform(1.4, 3.0),
                "phase": random.random() * math.tau,
                "speed": random.uniform(0.7, 1.8),
                "bright": random.uniform(0.55, 1.0),
                "kind": "tree",
            })
    # 三条螺旋灯串
    for s in range(3):
        for i in range(110):
            t = i / 110
            y = -(1 - t) * TREE_H * 0.98
            radius = (t ** 0.78) * MAX_R * 1.02
            a = t * math.tau * 3.2 + s * (math.tau / 3)
            particles.append({
                "x": math.cos(a) * radius,
                "y": y,
                "z": math.sin(a) * radius,
                "size": random.uniform(2.0, 3.4),
                "phase": random.random() * math.tau,
                "speed": random.uniform(1.0, 2.0),
                "bright": 1.0,
                "kind": "light",
            })
    # 顶部心形
    heart_y = -TREE_H * 1.03
    hs = TREE_H * 0.075 / 17
    for i in range(180):
        t = (i / 180) * math.tau
        hx = 16 * math.sin(t) ** 3
        hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        particles.append({
            "x": hx * hs + random.uniform(-2, 2),
            "y": heart_y - hy * hs + random.uniform(-2, 2),
            "z": random.uniform(-6, 6),
            "size": random.uniform(1.8, 3.2),
            "phase": random.random() * math.tau,
            "speed": random.uniform(0.8, 1.8),
            "bright": 1.0,
            "kind": "heart",
        })
    # 树干
    for _ in range(70):
        a = random.random() * math.tau
        r = random.random() * MAX_R * 0.12
        particles.append({
            "x": math.cos(a) * r,
            "y": random.uniform(0, TREE_H * 0.10),
            "z": math.sin(a) * r,
            "size": random.uniform(1.4, 2.6),
            "phase": random.random() * math.tau,
            "speed": random.uniform(0.5, 1.2),
            "bright": 0.6,
            "kind": "trunk",
        })
    # 地面光点
    for _ in range(220):
        a = random.random() * math.tau
        r = (random.random() ** 0.6) * MAX_R * 1.7
        particles.append({
            "x": math.cos(a) * r,
            "y": random.uniform(0, 6),
            "z": math.sin(a) * r,
            "size": random.uniform(0.8, 2.0),
            "phase": random.random() * math.tau,
            "speed": random.uniform(0.4, 1.4),
            "bright": random.uniform(0.3, 0.7),
            "kind": "ground",
        })


# ---------------- 窗口 ----------------
build_particles()
root = tk.Tk()
root.title("冬日来信 · 一棵会旋转的圣诞树")
root.geometry(f"{W}x{H}")
root.configure(bg="#060913")
root.resizable(False, False)

canvas = tk.Canvas(root, width=W, height=H, bg="#060913", highlightthickness=0)

# 背景光晕（用半透明色块近似）
canvas.create_oval(CX - 320, CY - 120, CX + 320, CY + 380, fill="#1a1030", outline="")
canvas.create_oval(CX - 240, CY + 60, CX + 240, CY + 340, fill="#241536", outline="")

# 标题
canvas.create_text(CX, 70, text="Merry Christmas", fill="#e8c99b",
                   font=("Georgia", 34, "italic"))
canvas.create_text(CX, 112, text="从屏幕到星光，从代码到浪漫", fill="#8e7fa5",
                   font=("Songti SC", 13))

# 粒子 item（预创建，逐帧只更新坐标，性能更好）
items = []
color_index = 0
current_color = COLORS[0][1]
for p in particles:
    item = canvas.create_oval(
        -10, -10, -8, -8,
        fill=current_color, outline=""
    )
    items.append(item)

# 菜单按钮（右上角）
btn_frame = tk.Frame(root, bg="#160f2a", bd=1, highlightbackground="#e8c99b")
btn_label = tk.Label(btn_frame, text="✦ 换色", fg="#ffb3d9", bg="#160f2a",
                     font=("Songti SC", 13), padx=12, pady=6)
btn_label.pack()
btn_frame.place(x=W - 120, y=26)


def next_color():
    global color_index, current_color
    color_index = (color_index + 1) % len(COLORS)
    current_color = COLORS[color_index][1]
    name = COLORS[color_index][0]
    for item in items:
        canvas.itemconfig(item, fill=current_color)
    btn_label.config(text=f"✦ {name}")
    canvas.create_text(CX, H - 46, text=f"树已换上「{name}」", fill=current_color,
                       font=("Songti SC", 12), tags="toast")
    root.after(1800, lambda: canvas.delete("toast"))


btn_label.bind("<Button-1>", lambda e: next_color())

# ---------------- 旋转状态 ----------------
rot_y = 0.0
rot_x = -0.06
vel_y = 0.0026
vel_x = 0.0
dragging = False
last_x = last_y = 0
tick = 0


def on_down(e):
    global dragging, last_x, last_y
    dragging = True
    last_x, last_y = e.x, e.y


def on_move(e):
    global rot_y, rot_x, vel_y, vel_x, last_x, last_y
    if not dragging:
        return
    dx, dy = e.x - last_x, e.y - last_y
    rot_y += dx * 0.006
    rot_x = max(-0.5, min(0.5, rot_x + dy * 0.003))
    vel_y, vel_x = dx * 0.0009, dy * 0.0004
    last_x, last_y = e.x, e.y


def on_up(e):
    global dragging
    dragging = False


def on_key(e):
    global rot_y, rot_x
    if e.keysym == "Up": rot_x = max(-0.5, rot_x - 0.05)
    if e.keysym == "Down": rot_x = min(0.5, rot_x + 0.05)
    if e.keysym == "Left": rot_y -= 0.12
    if e.keysym == "Right": rot_y += 0.12
    if e.keysym == "Escape": root.quit()


canvas.bind("<Button-1>", on_down)
canvas.bind("<B1-Motion>", on_move)
canvas.bind("<ButtonRelease-1>", on_up)
canvas.bind("<MouseWheel>", lambda e: None)
root.bind("<Key>", on_key)
canvas.focus_set()
canvas.pack()

# ---------------- 动画循环 ----------------
def frame():
    global tick, rot_y, rot_x, vel_y, vel_x
    tick += 1
    if not dragging:
        rot_y += vel_y
        rot_x += vel_x
        vel_y += (0.0026 - vel_y) * 0.012
        vel_x *= 0.94
        rot_x += (-0.06 - rot_x) * 0.01

    cy = math.cos(rot_y); sy = math.sin(rot_y)
    cx = math.cos(rot_x); sx = math.sin(rot_x)

    for i, p in enumerate(particles):
        x1 = p["x"] * cy - p["z"] * sy
        z1 = p["x"] * sy + p["z"] * cy
        y1 = p["y"] * cx - z1 * sx
        z2 = p["y"] * sx + z1 * cx
        scale = FOV / (FOV + z2 + TREE_H * 0.35)
        if scale <= 0.15:
            canvas.coords(items[i], -10, -10, -8, -8)
            continue
        px = CX + x1 * scale
        py = CY + y1 * scale
        if px < -10 or px > W + 10 or py < -10 or py > H + 10:
            canvas.coords(items[i], -10, -10, -8, -8)
            continue
        twinkle = 0.72 + 0.28 * math.sin(tick * 0.02 * p["speed"] + p["phase"])
        depth = max(0.35, min(1, 1 - (z2 + MAX_R) / (MAX_R * 3.2)))
        alpha = p["bright"] * twinkle * depth
        if p["kind"] == "ground":
            alpha *= 0.55
        # tkinter 无透明度，用尺寸近似明暗
        size = max(0.8, p["size"] * scale * (0.65 + alpha * 0.55))
        canvas.coords(items[i], px - size, py - size, px + size, py + size)

    root.after(16, frame)


frame()
root.mainloop()
