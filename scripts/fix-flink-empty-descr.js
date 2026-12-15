'use strict';

/**
 * 修复 Butterfly 友链页在 link.yml 中省略 descr（留空或不写）时显示 "null" / "undefined" 的问题：
 * 在模板渲染前把所有为 null/undefined 的 descr 自动转为空字符串。
 */
hexo.extend.filter.register('template_locals', function (locals) {
  const linkGroups = locals && locals.site && locals.site.data && locals.site.data.link;
  if (!Array.isArray(linkGroups)) return locals;

  for (const group of linkGroups) {
    if (!group || !Array.isArray(group.link_list)) continue;
    for (const item of group.link_list) {
      if (!item) continue;
      if (item.descr == null) {
        item.descr = '';
      }
    }
  }

  return locals;
});
