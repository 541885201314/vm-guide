# 定制虚拟机旗舰店 · 店铺导航

访客在首屏复制店铺链接，再粘贴到浏览器地址栏打开。也可直接访问店铺，或在电脑上打开二维码让手机扫码。订单、收款、交付和售后仍在原店铺完成。

## 查看页面

- 双击 `public/index.html`，保持同目录中的样式、脚本和图片不变。要分享单文件预览，使用构建生成的 `output/店铺导航页.html`。
- 正式网站使用 HTTPS。若内置浏览器不允许写入剪贴板，页面会选中完整网址，并显示手动复制步骤。页面不读取剪贴板，不自动跳转。
- 打开「扫码进店」显示店铺二维码。右上角可关闭，键盘也可按 Esc。芯片旁的按钮可以暂停和恢复动画；系统设置为减少动态效果时默认暂停。

## 修改价格或介绍

在 [project-config.json](project-config.json) 中修改 `price`（数字字符串，不含货币符号）。标题、套餐内容和常见问题在 [src/index.html](src/index.html)，颜色和响应式布局在 [src/site.css](src/site.css)。不要直接编辑构建后的 `public/`。在项目根目录使用 Node.js 18 或以上版本运行：

```sh
npm run build
```

构建只用 Node.js 内置模块。构建成功后检查 `public/index.html`，确认首屏、浮动栏和问答中的价格一致。

## 修改店铺地址

在 [project-config.json](project-config.json) 中修改 `shop`。当前构建仅允许 `https://zhanyinkeji.site/shop/` 下的字母数字店铺编号。改动地址后，请在装有 Python、qrcode、Pillow、NumPy 和 OpenCV 的环境中先更新二维码，再构建：

```sh
python tools/qr.py
npm run build
```

[二维码工具](tools/qr.py) 会先解码核对结果，再写入 `src/shop.png` 和 `src/qr-target.txt`。未同步时，构建会停止并提示重新生成。不要只改图片或校验文本。

## 检查与发布

如需运行完整的本地回归检查，请在 Python 环境安装 Playwright、Chromium、NumPy 和 OpenCV。执行 `npm run build` 后运行 `npm test`。测试使用临时回环地址和模拟剪贴板，不访问结算流程。检查结果在 `output/checks/`，手机和桌面预览在 `output/playwright/`。这不是不同品牌手机的真机认证。

## GitHub Pages 上线

- 公开网址：<https://541885201314.github.io/vm-guide/>
- 源码仓库：<https://github.com/541885201314/vm-guide>
- GitHub Pages 直接发布主分支 `main` 下的 `docs/`，每次推送自动更新。页面是纯静态文件，不需要构建服务器。
- 改价或改店铺链接：编辑 `project-config.json`，运行 `npm run build` 和 `npm test`，再把更新后的源码与生成的 `docs/` 一起提交、推送到 `main`。`public/` 与 `docs/` 由同一次构建同步产出。
- 改界面：编辑 `src/`，然后重新构建并测试；不要直接改生成后的网页文件。已发起浏览器访问时，新版本生效可能需要等待 Pages 的公开缓存刷新。

正式发布使用仓库中的 `docs/`；`public/` 是同样的静态产物，供其他静态托管或本地验收使用。详见[上线与回滚](DEPLOYMENT.md)。

## 本机交付文件

- `output/店铺导航页.html`：可单独发送或离线打开的单文件预览。
- `output/导航页发布包.zip`：只含 6 个正式发布文件，解压后的根目录可直接上传。部署平台专用的 `_headers` 不属于网页内容。
- `output/导航页源码.zip`：完整可编辑源码、构建脚本、说明和回归测试，不包含备份、测试截图或管理凭据。
- `output/playwright/desktop.png` 与 `output/playwright/mobile.png`：由 Chromium 生成的两张参考截图。
- `output/checks/browser-report.json`：本机浏览器回归记录；`output/checks/deploy-report.json`：发布物大小和压缩前体积。
