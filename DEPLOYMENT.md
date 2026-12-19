# 上线与回滚

这是纯静态网页。正式站点由 GitHub Pages 从仓库 `541885201314/vm-guide` 的主分支 `main`、目录 `/docs` 直接发布，不需要服务端、数据库或支付接口。唯一正式入口为 <https://541885201314.github.io/vm-guide/>。

## 修改并更新

1. 在 [project-config.json](project-config.json) 中核对店铺地址、售价和发布目录，再与店铺中对应商品核对。套餐权益、设备适配和售后表述以实际交付为准。
2. 编辑 `src/` 中的模板、样式、脚本或素材；不要直接改 `docs/` 或 `public/`。需要更新二维码时运行 `python tools/qr.py`，按脚本说明核对解码内容。
3. 运行 `npm run build`，随后在测试环境运行 `npm test`。先检查 `output/checks/deploy-report.json` 的文件清单和体积，再检查 `output/checks/browser-report.json` 的视口与交互结果。构建成功不等于线上已更新。
4. `npm run build` 同步生成 `public/` 和 `docs/`。其中 `public/` 还包含用于本地验收的 `_headers`；`docs/` 是 GitHub Pages 发布目录，包含 `index.html`、`site.css`、`site.js`、`mark.svg`、`shop.png` 与 `.nojekyll`。整个项目、测试、截图和本地上线记录都不属于发布目录。
5. 在项目根目录提交源码与 `docs/`，推送到 `main`。GitHub Pages 检测到新提交后自动发布，通常需要几十秒到几分钟；检查仓库 Actions 中的 `pages build and deployment` 工作流或 Pages 设置中的最近部署。
6. 用新的公开网址重新验收。GitHub Pages 不应用 `_headers` 或 `netlify.toml`，站点脚本仅依赖自身文件，不依赖这些文件的响应头。

## 首次上线设置

仓库已通过 GitHub Pages 的旧版分支部署模式启用：Settings → Pages → Build and deployment → Source 为 `Deploy from a branch`，Branch 为 `main`、文件夹为 `/docs`。仓库必须是公开仓库；免费账户的私有仓库不能使用 Pages。不要把令牌、管理入口或本地上线日志提交到仓库。

## 上线验收

1. 在无登录状态的浏览器打开 <https://541885201314.github.io/vm-guide/>。检查 HTTPS、首页、图片、脚本和样式正常，无登录或密码页。在浏览器开发者工具确认无资源加载或脚本错误。
2. 手机点「一键复制」，在浏览器地址栏粘贴，核对完整网址和大小写。向下滚动，再试一次底部复制按钮。拒绝剪贴板授权时，应出现手动选择完整网址的提示与操作。
3. 电脑打开二维码，用手机扫描。核对二维码、显示的网址和直接打开的目的地均为 `https://zhanyinkeji.site/shop/4OYXTVFE`（与 `project-config.json` 一致）。确认售后问答可读，动画可暂停。
4. 页面不接入访客跟踪。发布后分别用桌面、手机尺寸访问，检查价格、复制提示、按钮和二维码。若资源缺失，核对 Pages 部署是否成功、路径大小写是否正确以及浏览器是否仍使用旧缓存。

## 回滚

在本地把 `src/`、配置与生成的 `docs/` 恢复到上一条验证通过的提交，提交并推送到 `main`；或请仓库管理员在 GitHub 上将回滚提交重新部署。每次发布前保留可用的提交记录。没有数据库迁移或订单数据需要恢复。
