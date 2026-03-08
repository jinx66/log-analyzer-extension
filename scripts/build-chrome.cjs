/**
 * 打包后生成 log-analyze 目录（与 icons 同级），内含 dist、icons、background.js、manifest.json，可直接作为 Chrome 扩展加载。
 * 并删除同级的 log-analyze.zip（若存在）。
 */
const fs = require('fs')
const path = require('path')

const rootDir = process.cwd()
const outDir = path.join(rootDir, 'log-analyze')
const zipPath = path.join(rootDir, 'log-analyze.zip')

if (!fs.existsSync(path.join(rootDir, 'dist'))) {
  console.error('请先执行 npm run build 生成 dist 目录')
  process.exit(1)
}

if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath)
  console.log('已删除:', zipPath)
}

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true })
}
fs.mkdirSync(outDir, { recursive: true })

fs.cpSync(path.join(rootDir, 'dist'), path.join(outDir, 'dist'), { recursive: true })
fs.cpSync(path.join(rootDir, 'icons'), path.join(outDir, 'icons'), { recursive: true })
fs.copyFileSync(path.join(rootDir, 'background.js'), path.join(outDir, 'background.js'))
fs.copyFileSync(path.join(rootDir, 'manifest.json'), path.join(outDir, 'manifest.json'))

console.log('log-analyze 目录已生成:', outDir)
