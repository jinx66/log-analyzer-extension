/**
 * PC 端 - 错误捕获
 * 在入口 HTML 或 main.js 最顶部引入
 */

function formatTime() {
  const d = new Date();
  return d.toISOString ? d.toISOString() : (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.toTimeString().slice(0, 8));
}

function logError(prefix, message, stack) {
  const line = prefix + ' ' + formatTime() + ' ' + (message || '') + (stack ? '\n' + stack : '');
  console.error(line);
  // 可在此上报到自家日志服务
  // reportLog({ type: 'pc', level: 'error', message: line });
}

if (typeof window !== 'undefined') {
  window.onerror = function (message, source, lineno, colno, error) {
    const stack = (error && error.stack) || (source ? source + ':' + lineno + ':' + colno : '');
    logError('[PC Error]', message, stack);
    return false;
  };

  window.addEventListener('unhandledrejection', function (e) {
    const msg = (e.reason && (e.reason.message || e.reason.errMsg)) || String(e.reason);
    const stack = e.reason && e.reason.stack ? e.reason.stack : '';
    logError('[PC UnhandledRejection]', msg, stack);
  });
}
