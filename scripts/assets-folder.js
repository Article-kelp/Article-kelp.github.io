'use strict';

const fs = require('fs');
const path = require('path');

/**
 * 支持 Typora 等常见 Markdown 编辑器的默认图片资源文件夹规则：
 *   文章文件：source/_posts/A.md（或子目录 source/_posts/Web/A.md）
 *   图片目录：source/_posts/A.assets/（与文章同级，命名固定为 <文件名>.assets）
 *   文章写法：![说明](A.assets/1.png)、![说明](./A.assets/1.png) 或 <img src="A.assets/1.png" ...>
 *
 * 构建时自动：
 *   1. 将 A.assets/ 下的所有文件复制到文章输出目录 <post.path>/assets/ 下
 *   2. 将文章内指向 A.assets/... 的相对图片路径自动重写为可正常访问的站点绝对路径
 */

function walkFiles(dir, baseDir = dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, baseDir, result);
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      result.push({ fullPath, relPath });
    }
  }
  return result;
}

function getAssetsInfo(post) {
  if (!post || !post.full_source) return null;
  const parsed = path.parse(post.full_source);
  const assetsDirName = `${parsed.name}.assets`;
  const assetsDir = path.join(parsed.dir, assetsDirName);
  if (!fs.existsSync(assetsDir) || !fs.statSync(assetsDir).isDirectory()) {
    return null;
  }
  const postPath = (post.path || '').replace(/index\.html$/, '').replace(/^\/+/, '');
  if (!postPath) return null;
  const normalizedPostPath = postPath.endsWith('/') ? postPath : `${postPath}/`;
  const encodedPostPath = normalizedPostPath
    .split('/')
    .map(seg => {
      if (!seg) return '';
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch (_) {
        return encodeURIComponent(seg);
      }
    })
    .join('/');
  return {
    assetsDirName,
    assetsDir,
    postPath: normalizedPostPath,
    urlPrefix: `/${encodedPostPath}assets/`
  };
}

function rewriteAssetUrl(rawUrl, assetsDirName, urlPrefix) {
  if (!rawUrl) return rawUrl;
  const trimmed = rawUrl.trim();
  if (/^(https?:|\/\/|data:|#)/i.test(trimmed)) return rawUrl;

  const normalized = trimmed.replace(/\\/g, '/').replace(/^\.\//, '');
  let decoded = normalized;
  try {
    decoded = decodeURI(normalized);
  } catch (_) {
    // 保留原字符串
  }

  const expectedPrefix = `${assetsDirName}/`;
  let relFile = null;
  if (normalized.startsWith(expectedPrefix)) {
    relFile = normalized.slice(expectedPrefix.length);
  } else if (decoded.startsWith(expectedPrefix)) {
    relFile = decoded.slice(expectedPrefix.length);
  }

  if (relFile === null) return rawUrl;

  // 解码一次再按路径段编码，避免重复编码或中文/空格路径异常
  let cleanRel = relFile;
  try {
    cleanRel = decodeURI(relFile);
  } catch (_) {
    // 保留原字符串
  }
  const encodedRel = cleanRel
    .split('/')
    .map(seg => encodeURIComponent(seg))
    .join('/');

  return `${urlPrefix}${encodedRel}`;
}

function rewriteMarkdownOutsideCode(content, assetsDirName, urlPrefix) {
  // 拆分围栏代码块，避免误改代码示例里的文本
  const segments = content.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;

      // 1. 标准 Markdown 图片：![alt](A.assets/1.png) / ![alt](A.assets/截图 1.png "title") / ![alt](<A.assets/1 2.png>)
      let updated = segment.replace(
        /!\[([^\]]*)\]\((<[^>]+>|[^)]+?)(\s+["'][^"']*["'])?\)/g,
        (match, alt, rawTarget, titlePart = '') => {
          const isAngle = rawTarget.startsWith('<') && rawTarget.endsWith('>');
          const inner = isAngle ? rawTarget.slice(1, -1) : rawTarget;
          const rewritten = rewriteAssetUrl(inner, assetsDirName, urlPrefix);
          if (rewritten === inner) return match;
          return `![${alt}](${rewritten}${titlePart})`;
        }
      );

      // 2. HTML <img> 标签（如 Typora 缩放图片自动生成的 <img src="A.assets/1.png" style="zoom:50%;" />）
      updated = updated.replace(
        /(<img\b[^>]*?\bsrc\s*=\s*)(["'])([^"']+)\2/gi,
        (match, prefix, quote, src) => {
          const rewritten = rewriteAssetUrl(src, assetsDirName, urlPrefix);
          if (rewritten === src) return match;
          return `${prefix}${quote}${rewritten}${quote}`;
        }
      );

      return updated;
    })
    .join('');
}

// 1. 渲染前重写文章里的 <文件名>.assets/... 路径（含 cover / top_img）
hexo.extend.filter.register('before_post_render', function (data) {
  const info = getAssetsInfo(data);
  if (!info) return data;

  if (typeof data.content === 'string') {
    data.content = rewriteMarkdownOutsideCode(data.content, info.assetsDirName, info.urlPrefix);
  }
  if (typeof data.cover === 'string') {
    data.cover = rewriteAssetUrl(data.cover, info.assetsDirName, info.urlPrefix);
  }
  if (typeof data.top_img === 'string') {
    data.top_img = rewriteAssetUrl(data.top_img, info.assetsDirName, info.urlPrefix);
  }

  return data;
});

// 2. 构建/预览时自动将 <文件名>.assets/ 下的资源输出到对应文章的 assets/ 路由
hexo.extend.generator.register('typora_assets_folder', function (locals) {
  const routes = [];
  const posts = locals.posts ? locals.posts.toArray() : [];

  for (const post of posts) {
    const info = getAssetsInfo(post);
    if (!info) continue;

    const files = walkFiles(info.assetsDir);
    for (const file of files) {
      routes.push({
        path: `${info.postPath}assets/${file.relPath}`,
        data: () => fs.createReadStream(file.fullPath)
      });
    }
  }

  return routes;
});
