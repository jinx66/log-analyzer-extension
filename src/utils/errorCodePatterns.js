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
 * 仅获取自定义高亮在行内的区间，供搜索结果等复用
 * @param {string} line
 * @param {string[]} [customKeywords]
 * @returns {{ start: number, end: number, type: 'custom0'|...'custom9' }[]}
 */
export function getCustomHighlightRanges(line, customKeywords) {
  if (!line || typeof line !== 'string') return []
  const ranges = []
  const keywords = Array.isArray(customKeywords) ? customKeywords.slice(0, 10) : []
  keywords.forEach((kw, idx) => {
    if (!kw || typeof kw !== 'string') return
    const type = `custom${idx}`
    const match = kw.match(/^\/(.+)\/([a-z]*)$/)
    if (match) {
      try {
        const flags = match[2].includes('g') ? match[2] : match[2] + 'g'
        const re = new RegExp(match[1], flags)
        let m
        while ((m = re.exec(line)) !== null) {
          ranges.push({ start: m.index, end: m.index + m[0].length, type })
        }
      } catch (e) {}
    } else {
      const lower = line.toLowerCase()
      const needle = kw.toLowerCase()
      let pos = 0
      let i
      while ((i = lower.indexOf(needle, pos)) !== -1) {
        ranges.push({ start: i, end: i + kw.length, type })
        pos = i + 1
      }
    }
  })
  return ranges
}

/**
 * 将一行文本拆成片段，便于标红/标绿/当前查找高亮/自定义关键字高亮
 * @param {string} line - 单行日志
 * @param {string} [selectedTerm] - 用户双击或选中的词，匹配到的标绿（排除当前选中的那段）
 * @param {{ start: number, end: number }} [currentFindRange] - 当前查找命中在本行的范围，用于黄底红字
 * @param {{ start: number, end: number }} [selectionRangeInLine] - 本行中当前选中的范围，不标绿以保留浏览器默认选中样式
 * @param {string[]} [customKeywords] - 自定义高亮关键字列表，最多 10 个，匹配到的为 custom0..custom9
 * @returns {{ text: string, highlight: false | 'red' | 'green' | 'greenInvoke' | 'invoke' | 'currentFind' | 'currentFindInvoke' | 'currentFindCustom0'..'currentFindCustom9' | 'custom0'..'custom9' }[]}
 */
export function getHighlightSegments(line, selectedTerm, currentFindRange, selectionRangeInLine, customKeywords) {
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

  const customRanges = [] // { start, end, type: 'custom0'|... }
  const keywords = Array.isArray(customKeywords) ? customKeywords.slice(0, 10) : []
  keywords.forEach((kw, idx) => {
    if (!kw || typeof kw !== 'string') return
    const type = `custom${idx}`
    const match = kw.match(/^\/(.+)\/([a-z]*)$/)
    if (match) {
      try {
        const flags = match[2].includes('g') ? match[2] : match[2] + 'g'
        const re = new RegExp(match[1], flags)
        let m
        while ((m = re.exec(line)) !== null) {
          customRanges.push({ start: m.index, end: m.index + m[0].length, type })
        }
      } catch (e) {}
    } else {
      const lower = line.toLowerCase()
      const needle = kw.toLowerCase()
      let pos = 0
      let i
      while ((i = lower.indexOf(needle, pos)) !== -1) {
        customRanges.push({ start: i, end: i + kw.length, type })
        pos = i + 1
      }
    }
  })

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
  if (greenRanges.length === 0 && !isErrorLineFlag && invokeRanges.length === 0 && !hasCurrent && customRanges.length === 0) {
    return [{ text: line, highlight: false }]
  }
  if (greenRanges.length === 0 && !hasCurrent && invokeRanges.length === 0 && customRanges.length === 0) {
    if (isErrorLineFlag) return [{ text: line, highlight: 'red' }]
    return [{ text: line, highlight: false }]
  }

  // 当前查找区间 + 绿色区间 + Invoke 词区间 + 自定义关键字区间
  const typed = []
  const overlapsInvoke = (start, end) => invokeRanges.some(([is, ie]) => start < ie && end > is)
  const overlapsCustom = (start, end) => customRanges.find(({ start: cs, end: ce }) => start < ce && end > cs)
  if (hasCurrent) {
    // 查找命中若是关键字，用组合类型保留字号字重，只改颜色背景
    let currentFindType = 'currentFind'
    if (overlapsInvoke(curStart, curEnd)) currentFindType = 'currentFindInvoke'
    else {
      const custom = overlapsCustom(curStart, curEnd)
      if (custom) currentFindType = 'currentFind' + custom.type.charAt(0).toUpperCase() + custom.type.slice(1) // currentFindCustom0..
    }
    typed.push({ start: curStart, end: curEnd, type: currentFindType })
  }
  /** 绿色区间与 Invoke/自定义关键字重叠时用 greenInvoke/greenCustom0..9，保证关键字字号/字重不被高亮覆盖 */
  greenRanges.forEach(([s, e]) => {
    let greenType = 'green'
    if (overlapsInvoke(s, e)) greenType = 'greenInvoke'
    else {
      const custom = overlapsCustom(s, e)
      if (custom) greenType = 'green' + custom.type.charAt(0).toUpperCase() + custom.type.slice(1) // greenCustom0..
    }
    if (!hasCurrent || e <= curStart || s >= curEnd) {
      typed.push({ start: s, end: e, type: greenType })
    } else {
      if (s < curStart) typed.push({ start: s, end: Math.min(e, curStart), type: greenType })
      if (e > curEnd) typed.push({ start: Math.max(s, curEnd), end: e, type: greenType })
    }
  })
  // Invoke 词只在不被“选中词/查找命中”覆盖时单独标 invoke
  invokeRanges.forEach(([s, e]) => {
    const coveredByGreen = greenRanges.some(([gs, ge]) => gs <= s && ge >= e)
    const coveredByCurrentFind = hasCurrent && s >= curStart && e <= curEnd
    if (!coveredByGreen && !coveredByCurrentFind) typed.push({ start: s, end: e, type: 'invoke' })
  })
  customRanges.forEach(({ start: s, end: e, type }) => {
    const coveredByGreen = greenRanges.some(([gs, ge]) => gs <= s && ge >= e)
    const coveredByCurrentFind = hasCurrent && s >= curStart && e <= curEnd
    if (!coveredByGreen && !coveredByCurrentFind) typed.push({ start: s, end: e, type })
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
    const s = Math.max(start, pos)
    const e = end
    if (s < e) {
      segments.push({ text: line.slice(s, e), highlight: type })
      pos = e
    }
  }
  if (pos < line.length) {
    segments.push({
      text: line.slice(pos),
      highlight: defaultHighlight
    })
  }
  return segments
}
