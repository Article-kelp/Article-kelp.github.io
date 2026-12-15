'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Butterfly 主题自带 img/favicon.ico，可能会覆盖用户放在 source/img/favicon.ico 的自定义图标。
 * 这里强制使用用户自己的 source/img/favicon.ico 同时输出到 /favicon.ico 和 /img/favicon.ico。
 */
hexo.extend.generator.register('custom_site_favicon', function () {
  const customFavicon = path.join(hexo.source_dir, 'img', 'favicon.ico');
  if (!fs.existsSync(customFavicon)) return [];

  return [
    {
      path: 'favicon.ico',
      data: () => fs.createReadStream(customFavicon)
    },
    {
      path: 'img/favicon.ico',
      data: () => fs.createReadStream(customFavicon)
    }
  ];
});
