/**
 * 日志高亮规则：
 * - 各端 JS 捕获的异常行、或匹配 errorcode/error 正则的行：整行红底
 * - 仅对出现的 “Invoke” 一词：深色 + 字号略大（不整行背景）
 * - 双击/选中文本后，当前日志中全部该词标绿
 * - 查找时，当前被查找到的词：黄色背景 + 红色字体
 */

/** 匹配 errorcode/error 等错误码的正则，命中则整行标红（不含 )=数字 / = 数字，避免误伤正常返回值如 )=17475、= 20） */
const ERROR_CODE_REGEX = /errorcode:[1-9]+|errorcode":[1-9]+|errorcode=[1-9]+|errorcode"=[1-9]+|error:[1-9]+|error":[1-9]+|error=[1-9]+|error"=[1-9]+/

/** 各端错误捕获脚本的日志前缀，命中则整行标红 */
const ERROR_CAPTURE_PREFIXES = [
  '[MiniProgram Error]',
  '[MiniProgram UnhandledRejection]',
  '[H5 Error]',
  '[H5 UnhandledRejection]',
  '[PC Error]',
  '[PC UnhandledRejection]',
  '[Common Error]',
  '[Common UnhandledRejection]',
]

export function isErrorLine(line) {
  if (!line || typeof line !== 'string') return false
  if (ERROR_CODE_REGEX.test(line)) return true
  return ERROR_CAPTURE_PREFIXES.some((p) => line.includes(p))
}

/**
 * 将一行文本拆成片段，便于标红/标绿/当前查找高亮
 * @param {string} line - 单行日志
 * @param {string} [selectedTerm] - 用户双击或选中的词，匹配到的标绿（排除当前选中的那段）
 * @param {{ start: number, end: number }} [currentFindRange] - 当前查找命中在本行的范围，用于黄底红字
 * @param {{ start: number, end: number }} [selectionRangeInLine] - 本行中当前选中的范围，不标绿以保留浏览器默认选中样式
 * @returns {{ text: string, highlight: false | 'red' | 'green' | 'invoke' | 'currentFind' }[]}
 */
export function getHighlightSegments(line, selectedTerm, currentFindRange, selectionRangeInLine) {
  if (!line || typeof line !== 'string') {
    return [{ text: line || '', highlight: false }]
  }

  const isErrorLineFlag = isErrorLine(line)
  const greenRanges = [] // [start, end)[]
  const invokeRanges = [] // 仅 “Invoke” 一词的区间
  let posInvoke = 0
  let idxInvoke
  while ((idxInvoke = line.indexOf('Invoke', posInvoke)) !== -1) {
    invokeRanges.push([idxInvoke, idxInvoke + 6])
    posInvoke = idxInvoke + 6
  }

  if (selectedTerm && selectedTerm.length > 0) {
    const selStart = selectionRangeInLine && selectionRangeInLine.start != null ? selectionRangeInLine.start : -1
    const selEnd = selectionRangeInLine && selectionRangeInLine.end != null ? selectionRangeInLine.end : -1
    let pos = 0
    let idx
    while ((idx = line.indexOf(selectedTerm, pos)) !== -1) {
      const segEnd = idx + selectedTerm.length
      if (selStart >= 0 && selEnd > selStart && !(segEnd <= selStart || idx >= selEnd)) {
        if (idx < selStart) greenRanges.push([idx, Math.min(segEnd, selStart)])
        if (segEnd > selEnd) greenRanges.push([Math.max(idx, selEnd), segEnd])
      } else {
        greenRanges.push([idx, segEnd])
      }
      pos = segEnd
    }
  }

  const hasCurrent = currentFindRange && currentFindRange.start < currentFindRange.end
  const curStart = hasCurrent ? currentFindRange.start : 0
  const curEnd = hasCurrent ? currentFindRange.end : 0

  // 没有任何高亮
  if (greenRanges.length === 0 && !isErrorLineFlag && invokeRanges.length === 0 && !hasCurrent) {
    return [{ text: line, highlight: false }]
  }
  if (greenRanges.length === 0 && !hasCurrent && invokeRanges.length === 0) {
    if (isErrorLineFlag) return [{ text: line, highlight: 'red' }]
    return [{ text: line, highlight: false }]
  }

  // 当前查找区间 + 绿色区间 + Invoke 词区间（仅词本身）
  const typed = []
  if (hasCurrent) {
    typed.push({ start: curStart, end: curEnd, type: 'currentFind' })
  }
  const isInvokeRange = (start, end) => invokeRanges.some(([is, ie]) => is === start && ie === end)
  greenRanges.forEach(([s, e]) => {
    const greenType = isInvokeRange(s, e) ? 'greenInvoke' : 'green'
    if (!hasCurrent || e <= curStart || s >= curEnd) {
      typed.push({ start: s, end: e, type: greenType })
    } else {
      if (s < curStart) typed.push({ start: s, end: Math.min(e, curStart), type: greenType })
      if (e > curEnd) typed.push({ start: Math.max(s, curEnd), end: e, type: greenType })
    }
  })
  // Invoke 词只在不被“选中词”覆盖时单独标 invoke，避免双击 Invoke 后同一词出现绿+紫两段
  invokeRanges.forEach(([s, e]) => {
    const coveredByGreen = greenRanges.some(([gs, ge]) => gs <= s && ge >= e)
    if (!coveredByGreen) typed.push({ start: s, end: e, type: 'invoke' })
  })
  typed.sort((a, b) => a.start - b.start)

  const defaultHighlight = isErrorLineFlag ? 'red' : false
  const segments = []
  let pos = 0
  for (const { start, end, type } of typed) {
    if (pos < start) {
      segments.push({
        text: line.slice(pos, start),
        highlight: defaultHighlight
      })
    }
    segments.push({ text: line.slice(start, end), highlight: type })
    pos = end
  }
  if (pos < line.length) {
    segments.push({
      text: line.slice(pos),
      highlight: defaultHighlight
    })
  }
  return segments
}
