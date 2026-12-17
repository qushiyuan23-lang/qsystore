# qsystore · xiaoqu的ai小铺（客户端展示网站）

纯静态 GitHub Pages 客户端展示网站，包含暗黑开屏主页、实时商品画廊与 Apple 液态玻璃 3D 旋转橱窗。访客严格只读，醒目标注不提供在线购买与支付服务，购买引导联系私人联系方式。

## GitHub 免费上架步骤
1. 在 GitHub 上新建一个**公开（Public）仓库**，仓库名建议包含 `qsystore`（例如 `qsystore`）。
2. 将本目录（`D:\AI工作区\网页\qsystore`）内除 `node_modules` 和 `dist` 以外的全部文件上传/推送到该仓库的 `main` 分支（确保包含 `.github/workflows/deploy.yml`）。
3. 打开仓库的 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
4. 等待约 30–60 秒，GitHub Actions 运行完成后即可在 `https://你的用户名.github.io/qsystore/` 访问网站（中国大陆多数地区可直接打开）。

## 本地预览
```bash
npm install
npm run dev
```
