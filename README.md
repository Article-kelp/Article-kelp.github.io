# Article_kelp's CTF Blog (`D:\BlogSite`)

基于 **Hexo + Butterfly + GitHub Actions + GitHub Pages** 搭建的个人 CTF Writeup 博客。

- **线上地址**：https://article-kelp.github.io
- **GitHub 仓库**：https://github.com/Article-kelp/Article-kelp.github.io

---

## 目录结构说明

```text
D:\BlogSite
├── .github/workflows/deploy.yml   # GitHub Actions 自动构建并发布到 GitHub Pages
├── _config.yml                    # Hexo 站点主配置（网址、SEO、Sitemap、搜索）
├── _config.butterfly.yml          # Butterfly 主题配置（外观、导航、站长验证）
├── scaffolds/post.md              # 新建 CTF WP 的默认 Markdown 模板
└── source/
    ├── robots.txt                 # 搜索引擎爬虫规则（指向 sitemap.xml）
    ├── img/                       # 存放自定义头像、横幅壁纸等全局图片
    ├── categories/index.md        # 分类页
    ├── tags/index.md              # 标签页
    ├── link/index.md              # 友情链接页
    ├── _data/link.yml             # 友情链接数据（在此增删友链）
    ├── about/index.md             # 关于页
    └── _posts/                    # 所有文章（按方向分类存放）
        ├── Web/
        ├── Pwn/
        ├── Reverse/
        ├── Crypto/
        ├── Misc/
        └── Notes/
```

---

## 日常写 WP 流程

### 1. 新建文章

**方式一（命令行自动套模板，推荐）**：在 `D:\BlogSite` 打开终端：

```powershell
# 自动生成文章和同名图片文件夹，之后可移动到对应方向目录（如 Web/）
npm run new "2026-某比赛-题目名-WP"
```

**方式二（手动创建）**：直接在 `source/_posts/Web/`（或其他方向目录）下新建一个 `.md` 文件，参考 `scaffolds/post.md` 填好顶部 Front-matter。

> **关于截图存放（无需图床，直接兼容 Typora 默认 `.assets` 规则）**：  
> 假设你的文章是 `source/_posts/ezphp.md`，把截图放在旁边的 `source/_posts/ezphp.assets/` 文件夹中（Typora 粘贴图片会自动创建），文章里直接用 `![抓包截图](ezphp.assets/burp.png)` 或 Typora 缩放生成的 `<img src="ezphp.assets/burp.png" ...>` 即可，构建脚本 `scripts/assets-folder.js` 会自动处理路径与资源拷贝。

### 2. 本地实时预览（内存渲染，不折腾硬盘）

```powershell
npm run server
```

浏览器打开 `http://localhost:4000` 预览效果，按 `Ctrl + C` 停止。

### 3. 发布上线（自动构建）

把改动的 Markdown 和截图提交推送到 GitHub，GitHub Actions 会在约 1 分钟内自动编译并发布上线：

```powershell
git add .
git commit -m "add: [某比赛] 题目名 WP"
git push
```

---

## 让 Edge（Bing）搜到你的文章

1. 站点上线后，确认 `https://article-kelp.github.io/sitemap.xml` 可以正常打开。
2. 登录 [Bing Webmaster Tools](https://www.bing.com/webmasters/)，添加站点 `https://article-kelp.github.io`。
3. 选择「HTML 元标记」验证，把必应给的 `content` 验证码填到 `_config.butterfly.yml` 底部 `site_verification` 的 `msvalidate.01` 处，提交推送后点验证即可通过。
4. 在站长后台左侧 **Sitemaps** 提交 `https://article-kelp.github.io/sitemap.xml`；发完新 WP 后也可以在 **URL Submission** 顺手提交新文章链接加速收录。
