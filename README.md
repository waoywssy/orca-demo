# Orca Demo — 中国古典四大名著互动页面合集

本仓库汇集了四个独立 worktree 开发完成的中国古风互动专题页面，并由统一入口与静态服务整合：

| 专题 | 路径 | 快捷路由 | 来源分支 |
| --- | --- | --- | --- |
| 总入口（四大名著导航） | `index.html` | `/` | 合并集成 |
| 水泊梁山 · 一百零八将（水浒传） | `pages/water-margin/index.html` | `/water-margin` | `waoywssy/add-hello-feature` |
| 三國演義 · 謀與陰（三国演义） | `pages/three-kingdoms/index.html` | `/three-kingdoms` / `/sanguo.html` | `waoywssy/feat-three-kingdoms-ancient` |
| 紅樓夢 · 太虛幻境（红楼梦） | `pages/red-chamber/index.html` | `/red-chamber` | `waoywssy/feat-dream-red-chamber` |
| 西游记 · 九九八十一难（西游记） | `pages/journey-to-the-west/index.html` | `/journey-to-the-west` | `waoywssy/西游记风格的页面` |
| 封神演義 · 封神榜（封神演义） | `pages/fengshen/index.html` | `/fengshen` | `waoywssy/封神演义` |
| 笑林广记 · 灯下夜话（笑林广记） | `pages/xiaolin-guangji/index.html` | `/xiaolin-guangji` | `waoywssy/笑林广记` |
| 典籍数据看板（四书对照） | `pages/dashboard/index.html` | `/dashboard` | `waoywssy/feat-data-dashboard-skipped` |
| 用户登录 · 卷籍簿 | `pages/login/index.html` | `/login` | `waoywssy/feature-user-login-module` |

## 本地运行

```bash
node index.js
# 默认监听 http://localhost:3000，可通过 PORT=8080 node index.js 指定端口
```

也可直接在浏览器中打开根目录 `index.html` 或任意 `pages/*/index.html` 进行预览。
登录页依赖接口，须通过 `node index.js` 启动后访问 <http://localhost:3000/login>。

## 用户登录模块

- 页面：`/login`，支持注册 / 登录 / 退出，登录态在页面间保持（HttpOnly Cookie，7 天）。
- 逻辑：`lib/auth.js`（scrypt 加盐哈希、会话、失败限流、输入校验），接口在 `index.js` 中实现。
- 接口：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/auth/register` | 注册并自动登录，`{ username, password }` |
| `POST` | `/api/auth/login` | 登录并下发会话 Cookie |
| `POST` | `/api/auth/logout` | 退出并清除 Cookie |
| `GET` | `/api/auth/me` | 当前用户，未登录返回 `{ "user": null }` |

- 用户数据存于 `data/users.json`（已加入 `.gitignore`，目录可用 `AUTH_DATA_DIR` 覆盖）。
- 规则：用户名 3-24 位（中文/字母/数字/`_`/`-`），密码 8 至 200 位；同一 IP 10 分钟内失败 5 次后临时封禁。
- 测试：`node --test test/`。
