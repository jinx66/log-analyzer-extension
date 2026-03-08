/**
 * 公共额外脚本 - Common 错误捕获
 * 与业务无关的公共层错误（桥接、通用 SDK）
 * 在 H5/PC 中可与此前引入的 h5.js 或 pc.js 一起使用
 * 分析器中：凡由各端 JS 捕获的异常整行红底；匹配 errorcode/error 等正则的行也会整行红底
 */

function formatTime() {
  const d = new Date();
  return d.toISOString ? d.toISOString() : (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.toTimeString().slice(0, 8));
}

function logError(prefix, message, stack) {
  const line = prefix + ' ' + formatTime() + ' ' + (message || '') + (stack ? '\n' + stack : '');
  console.error(line);
  // 可在此上报到自家日志服务
  // reportLog({ type: 'common', level: 'error', message: line });
}

if (typeof window !== 'undefined') {
  var _onError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    const stack = (error && error.stack) || (source ? source + ':' + lineno + ':' + colno : '');
    logError('[Common Error]', message, stack);
    if (typeof _onError === 'function') return _onError.apply(this, arguments);
    return false;
  };

  window.addEventListener('unhandledrejection', function (e) {
    const msg = (e.reason && (e.reason.message || e.reason.errMsg)) || String(e.reason);
    const stack = e.reason && e.reason.stack ? e.reason.stack : '';
    logError('[Common UnhandledRejection]', msg, stack);
  }, true);
}
