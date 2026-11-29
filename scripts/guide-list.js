'use strict';

/**
 * 指南页文章清单
 *
 * 用法：在 source/guide/index.md 中写 {% guide_list %}
 * 输出：按年份分组、按 id 倒序的 HTML 列表（只包含已发布文章）
 *
 * 说明：
 * 1. Hexo 3.9 会把 scripts/ 下的文件直接放在带 hexo 变量的作用域里执行，不需要 module.exports。
 * 2. Hexo 3.9 的 tag 输出发生在 Markdown 渲染之后，因此这里必须返回 HTML，不能返回 Markdown。
 * 3. 修改本脚本后，本地预览前需执行 npx hexo clean（Hexo 会缓存渲染结果）。
 */
hexo.extend.tag.register('guide_list', function() {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  try {
    const posts = hexo.model('Post')
      .find({ published: true })
      .toArray()
      .filter(function(post) {
        return /^\d{10}$/.test(String(post.id || ''));
      })
      .sort(function(a, b) {
        return String(b.id).localeCompare(String(a.id));
      });

    if (!posts.length) return '';

    const groups = [];
    const byYear = {};

    posts.forEach(function(post) {
      const id = String(post.id);
      const year = id.slice(0, 4);

      if (!byYear[year]) {
        byYear[year] = [];
        groups.push({ year: year, items: byYear[year] });
      }

      byYear[year].push({ id: id, title: post.title });
    });

    return groups.map(function(group) {
      const items = group.items.map(function(item) {
        return '<li>' + item.id + '，<a href="https://www.playpi.org/' + item.id + '.html">' +
          escapeHtml(item.title) + '</a></li>';
      }).join('\n');

      return '<h1>' + group.year + '</h1>\n<ul>\n' + items + '\n</ul>';
    }).join('\n\n');
  } catch (err) {
    hexo.log.error('guide_list 生成失败: ' + (err && err.stack ? err.stack : err));
    return '<blockquote><p>文章清单生成失败，请查看构建日志。</p></blockquote>';
  }
});
