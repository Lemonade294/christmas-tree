#!/usr/bin/env bash
# 一键部署到 GitHub：创建仓库 -> 推送代码 -> 开启 GitHub Pages
# 用法: bash push-to-github.sh <你的 GitHub Personal Access Token>
set -e

TOKEN="$1"
if [ -z "$TOKEN" ]; then
  echo "用法: bash push-to-github.sh <YOUR_GITHUB_TOKEN>"
  echo "Token 需要 repo 权限（见 https://github.com/settings/tokens）"
  exit 1
fi

USER="Lemonade294"
REPO="christmas-tree"
PAGES_URL="https://${USER}.github.io/${REPO}/"

echo "[1/3] 创建远程仓库 ${USER}/${REPO} ..."
curl -s -X POST \
  -H "Authorization: token ${TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/user/repos \
  -d "{\"name\":\"${REPO}\",\"description\":\"旋转粒子圣诞树 · 40份礼物信件 · 换色 · 树洞留言\",\"private\":false}" \
  | grep -E '"full_name"|"message"' | head -3 || true
echo

echo "[2/3] 推送代码到 main 分支 ..."
git remote remove origin 2>/dev/null || true
git remote add origin "https://${USER}:${TOKEN}@github.com/${USER}/${REPO}.git"
git branch -M main
git push -u origin main
# 推送后清除本地 remote 中明文保存的 token
git remote set-url origin "https://github.com/${USER}/${REPO}.git"
echo

echo "[3/3] 开启 GitHub Pages ..."
curl -s -X POST \
  -H "Authorization: token ${TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/${USER}/${REPO}/pages" \
  -d '{"source":{"branch":"main","path":"/"}}' \
  | grep -E '"status"|"url"|"message"' | head -3 || true
echo

echo "完成！稍等 1-2 分钟后访问: ${PAGES_URL}"
