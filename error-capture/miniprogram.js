/**
 * 微信小程序 - 错误捕获
 * 在 app.js 最顶部引入: require('./error-capture/miniprogram.js')
 * 或复制到项目内单独引用
 */

function formatTime() {
  const d = new Date();
  return d.toISOString ? d.toISOString() : (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.toTimeString().slice(0, 8));
}

function logError(prefix, err) {
  const msg = err.message || String(err);
  const stack = err.stack || '';
  const line = prefix + ' ' + formatTime() + ' ' + msg + (stack ? '\n' + stack : '');
  console.error(line);
  // 可在此上报到自家日志服务
  // reportLog({ type: 'miniprogram', level: 'error', message: line });
}

if (typeof wx !== 'undefined') {
  wx.onError(function (res) {
    logError('[MiniProgram Error]', { message: res.message || res.errMsg, stack: res.stack });
  });

  wx.onUnhandledRejection(function (res) {
    const msg = (res.reason && (res.reason.message || res.reason.errMsg)) || String(res.reason);
    const stack = res.reason && res.reason.stack ? res.reason.stack : '';
    logError('[MiniProgram UnhandledRejection]', { message: msg, stack });
  });
}
