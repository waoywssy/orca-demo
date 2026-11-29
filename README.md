# Orca Demo — 中国古典四大名著互动页面合集

本仓库汇集了四个独立 worktree 开发完成的中国古风互动专题页面，并由统一入口与静态服务整合：

| 专题 | 路径 | 快捷路由 | 来源分支 |
| --- | --- | --- | --- |
| 总入口（四大名著导航） | `index.html` | `/` | 合并集成 |
| 水泊梁山 · 一百零八将（水浒传） | `pages/water-margin/index.html` | `/water-margin` | `waoywssy/add-hello-feature` |
| 三國演義 · 謀與陰（三国演义） | `pages/three-kingdoms/index.html` | `/three-kingdoms` / `/sanguo.html` | `waoywssy/feat-three-kingdoms-ancient` |
| 紅樓夢 · 太虛幻境（红楼梦） | `pages/red-chamber/index.html` | `/red-chamber` | `waoywssy/feat-dream-red-chamber` |
| 西游记 · 九九八十一难（西游记） | `pages/journey-to-the-west/index.html` | `/journey-to-the-west` | `waoywssy/西游记风格的页面` |
| 典籍数据看板（四书对照） | `pages/dashboard/index.html` | `/dashboard` | 本地开发 |

## 本地运行

```bash
node index.js
# 默认监听 http://localhost:3000，可通过 PORT=8080 node index.js 指定端口
```

也可直接在浏览器中打开根目录 `index.html` 或任意 `pages/*/index.html` 进行预览。
