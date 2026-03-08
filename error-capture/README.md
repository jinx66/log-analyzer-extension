# 错误捕获脚本说明

按端拆分，共 4 个独立 JS，便于在微信小程序、H5、PC 中分别接入，Invoke 为公共额外层。

| 文件 | 用途 |
|------|------|
| `miniprogram.js` | 微信小程序：`wx.onError`、`wx.onUnhandledRejection` |
| `h5.js` | H5：`window.onerror`、`unhandledrejection` |
| `pc.js` | PC 端：同上，日志前缀为 `[PC Error]` / `[PC UnhandledRejection]` |
| `common.js` | 公共额外：桥接/SDK 等与业务无关的错误，前缀 `[Common Error]` / `[Common UnhandledRejection]` |

分析器中：凡由上述任一 JS 捕获的异常行，或匹配 `errorcode`/`error` 等错误码正则的行，**整行红底**显示。

## 使用方式

- **微信小程序**：将 `miniprogram.js` 拷到工程内，在 `app.js` 最顶部 `require('./path/to/miniprogram.js')`。
- **H5**：在入口 HTML 或 main.js 最顶部引入 `h5.js`；若还有公共层，再引入 `common.js`。
- **PC**：在入口引入 `pc.js`；若有公共层，再引入 `common.js`。

日志格式统一为：`前缀 + 时间 + 消息 + 堆栈`，可在各文件内取消注释 `reportLog` 上报到自家服务。
