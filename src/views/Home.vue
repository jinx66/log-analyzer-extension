<template>
  <div class="container">
    <!-- 顶部：日志文件 tabs，可关闭，关闭时从 IndexedDB 删除，支持鼠标拖拽排序 -->
    <div ref="topTabsRef" class="top-tabs">
      <n-tabs
        v-if="files.length > 0"
        type="card"
        size="small"
        :value="activeTabName"
        @update:value="onTabSelect"
      >
        <n-tab-pane
          v-for="(file, tabIndex) in files"
          :key="file.name"
          :name="file.name"
        >
          <template #tab>
            <span
              class="tab-tab-wrap"
              :class="{ 'tab-tab-wrap--dragging': tabDragFrom === tabIndex, 'tab-tab-wrap--drop-target': tabDropTarget === tabIndex }"
              @contextmenu.prevent="onTabContextMenu($event, file)"
              @mousedown.prevent="onTabMouseDown($event, tabIndex)"
            >
              <span class="tab-label">{{ file.name }}</span>
              <span
                class="tab-close"
                role="button"
                aria-label="关闭"
                @click.stop="onTabClose(file.name)"
              >×</span>
            </span>
          </template>
        </n-tab-pane>
      </n-tabs>
      <div v-else class="top-tabs-empty">暂无日志，点击右下角「+」或拖拽文件到页面即可上传</div>
    </div>

    <!-- Tab 右键菜单 -->
    <Teleport to="body">
      <div
        v-show="tabContextMenuVisible"
        class="tab-context-menu"
        :style="{ left: tabContextMenuX + 'px', top: tabContextMenuY + 'px' }"
        @click.stop
      >
        <button type="button" class="tab-context-menu-item" @click="onTabContextAction('all')">删除全部</button>
        <button type="button" class="tab-context-menu-item" @click="onTabContextAction('current')">删除当前</button>
        <button type="button" class="tab-context-menu-item" @click="onTabContextAction('left')">删除左边全部</button>
        <button type="button" class="tab-context-menu-item" @click="onTabContextAction('right')">删除右边全部</button>
      </div>
    </Teleport>

    <!-- 主内容：日志正文，支持拖拽文件上传 -->
    <div
      class="main"
      @mousedown="onLogAreaMouseDown"
      @dragover.prevent="onMainDragover"
      @drop.prevent="onMainDrop"
    >
      <div v-if="selectedFile" class="log-viewer">
        <!-- <div class="log-header">{{ selectedFile.name }}</div> -->
        <div
          ref="logContentWrapRef"
          class="log-content-wrap"
          @contextmenu="onLogWrapContextMenu"
          @mousedown="onLogWrapMouseDown"
        >
          <div class="log-content-inner">
            <div class="log-line-nums" aria-hidden="true">
              <span
                v-for="(line, i) in logLines"
                :key="i"
                class="log-line-num"
                :style="{ display: isLineFiltered(line) ? 'none' : undefined }"
              >{{ i + 1 }}</span>
            </div>
            <div
              class="log-content"
              @click="onLogContentClick"
              @mouseup="onLogContentMouseUp"
              @dblclick="onLogContentDblclick"
            >
              <div
                v-for="(line, i) in logLines"
                :key="i"
                class="log-line"
                :class="{
                  'log-line-double-click': logHighlightLineIndex === i,
                  'log-line-error': isErrorLine(line),
                }"
                :style="{ display: isLineFiltered(line) ? 'none' : undefined }"
              >
                <span
                  v-for="(seg, j) in getHighlightSegments(
                    line,
                    selectedTerm,
                    getCurrentFindRange(i),
                    getSelectionRangeInLine(i),
                  )"
                  :key="j"
                  :class="{
                    'log-highlight': seg.highlight === 'red',
                    'log-highlight-green': seg.highlight === 'green',
                    'log-highlight-green-invoke': seg.highlight === 'greenInvoke',
                    'log-highlight-invoke': seg.highlight === 'invoke',
                    'log-highlight-current': seg.highlight === 'currentFind',
                  }"
                  >{{ seg.text }}</span
                >
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- <div v-else class="log-empty">
        <p>拖拽日志文件到此处上传</p>
      </div> -->
      <input
        ref="fileInputRef"
        type="file"
        multiple
        accept=".log,.txt,text/*"
        class="main-upload-input"
        @change="onFileInputChange"
      />
      <button
        type="button"
        class="main-upload-btn"
        aria-label="上传文件"
        title="点击或拖拽文件到页面即可上传"
        @click="fileInputRef?.click()"
      >
        +
      </button>
    </div>

    <!-- 查找弹框：可拖动，布局参考 Cursor 查找框 -->
    <Teleport to="body">
      <div v-show="findDialogVisible" class="find-dialog-mask">
        <div
          ref="findDialogRef"
          class="find-dialog"
          role="dialog"
          aria-label="查找"
          :style="{
            left: findDialogLeft + 'px',
            top: findDialogTop + 'px',
            opacity: findTransparencyWhen === 'always' && findTransparencyEnabled
              ? findTransparencyValue / 100
              : findDialogOpacity,
          }"
          @mousedown="onFindDialogMouseDown"
        >
          <div class="find-dialog-header">
            <div class="find-dialog-tabs">
              <span class="find-dialog-tab">设置</span>
              <!-- <span class="find-dialog-tab active">查找</span> -->
              <!-- <span class="find-dialog-tab">替换</span>
              <span class="find-dialog-tab">文件中查找</span>
              <span class="find-dialog-tab">项目中查找</span>
              <span class="find-dialog-tab">标记</span> -->
            </div>
            <n-button
              class="find-dialog-close"
              aria-label="关闭"
              @click="findDialogVisible = false"
            >
              ×
            </n-button>
          </div>

          <div class="find-dialog-body">
            <div class="find-dialog-row">
              <label class="find-dialog-label">查找目标(E):</label>
              <div ref="findInputWrapRef" class="find-dialog-input-with-panel">
                <div style="display: flex; justify-content: space-between;">
                  <div class="find-dialog-input-wrap">
                  <n-input
                    ref="findInputRef"
                    :value="findTarget"
                    type="text"
                    clearable
                    class="find-dialog-input-inner"
                    placeholder="查找目标"
                    @update:value="(v) => (findTarget = v != null ? String(v) : '')"
                    @blur="commitFindInput"
                    @keydown.enter.prevent="findNext"
                    @keydown.esc="findDialogVisible = false"
                  />
                  <n-button
                    class="find-dialog-history-trigger"
                    aria-label="搜索历史"
                    @click.stop="findHistoryDropdownShow = !findHistoryDropdownShow"
                  >
                    <span class="find-dialog-history-arrow">▼</span>
                  </n-button>
 
                </div>
                <n-button type="info" class="find-dialog-btn find-dialog-btn-inline" @click="findInCurrentFile">当前查找</n-button>
                </div>
                <Transition name="find-history-panel">
                  <div
                    v-show="findHistoryDropdownShow"
                    class="find-dialog-history-panel"
                    @click.stop
                  >
                    <div
                      v-for="item in findHistory"
                      :key="item"
                      class="find-dialog-history-item"
                      @click="onSelectFindHistory(item)"
                    >
                      <span class="find-dialog-history-item-text">{{ item }}</span>
                      <n-button
                        class="find-dialog-history-item-remove"
                        aria-label="删除该条历史"
                        @click.stop="removeFindHistoryItem(item)"
                      >×</n-button>
                    </div>
                    <div v-if="findHistory.length === 0" class="find-dialog-history-empty">暂无搜索历史</div>
                  </div>
                </Transition>
              </div>
            </div>

            <div class="find-dialog-row find-dialog-row-filter">
              <label class="find-dialog-label">过滤关键字</label>
              <span
                class="find-dialog-hint"
                :title="'1.多个关键字用,或，隔开，点击确认过滤后，含关键字的行将隐藏\n2.若去除过滤，需清空输入框并点击重置按钮'"
              >?</span>
              <div class="find-dialog-filter-wrap">
                <n-input
                  :value="filterKeywordInput"
                  type="text"
                  clearable
                  class="find-dialog-input"
                  placeholder="输入关键字前，请鼠标悬浮问号图标查看提示"
                  @update:value="(v) => (filterKeywordInput = v != null ? String(v) : '')"
                  @keydown.enter="applyFilterKeywords"
                />
                <n-button class="find-dialog-btn" @click="clearAllFilters">重置</n-button>
                <n-button type="info" class="find-dialog-btn" @click="applyFilterKeywords">确认过滤</n-button>
              </div>
            </div>

            <div class="find-dialog-main">
              <div class="find-dialog-options">
                <label><input type="checkbox" v-model="findBackward" /> 反向查找</label>
                <label><input type="checkbox" v-model="findWholeWord" /> 全词匹配(W)</label>
                <label><input type="checkbox" v-model="findMatchCase" /> 匹配大小写(C)</label>
                <label><input type="checkbox" v-model="findWrap" /> 循环查找(P)</label>
                <div class="find-dialog-mode">
                  <span class="find-dialog-mode-label">查找模式:</span>
                  <label><input type="radio" v-model="findMode" value="normal" /> 普通(N)</label>
                  <label><input type="radio" v-model="findMode" value="extended" /> 扩展(X) (\n, \r, \t, \0, \x...)</label>
                  <span class="find-dialog-mode-regex">
                    <label><input type="radio" v-model="findMode" value="regex" /> 正则表达式(G)</label>
                    <label><input type="checkbox" v-model="findDotAll" /> . 号匹配换行符</label>
                  </span>
                </div>
              </div>

              <div class="find-dialog-middle">
                <label><input type="checkbox" v-model="findInSelection" /> 选取范围内(I)</label>
              </div>

              <div class="find-dialog-buttons">
                <div class="find-dialog-btn-row">
                  <n-button v-if="showFindPreviousBtn" class="find-dialog-btn find-dialog-btn-arrow" title="查找上一个" @click="findPrevious">▲</n-button>
                  <n-button class="find-dialog-btn" @click="findNext">▼ 查找下一个(E)</n-button>
                </div>
                <n-button class="find-dialog-btn" @click="findCount">计数(I)</n-button>
                <n-button class="find-dialog-btn" @click="findInAllOpenFiles">查找所有打开文件(Q)</n-button>
                <n-button class="find-dialog-btn" @click="findDialogVisible = false">关闭</n-button>
              </div>
            </div>

            <div v-if="findCountResult !== null" class="find-dialog-count-result">
              共 {{ findCountResult }} 处匹配
            </div>

            <div class="find-dialog-transparency">
              <label><input type="checkbox" v-model="findTransparencyEnabled" /> 透明度(Y)</label>
              <div class="find-dialog-transparency-opts">
                <label><input type="radio" v-model="findTransparencyWhen" value="blur" /> 失去焦点后</label>
                <label><input type="radio" v-model="findTransparencyWhen" value="always" /> 始终</label>
              </div>
              <input
                v-model.number="findTransparencyValue"
                type="range"
                min="0"
                max="100"
                class="find-dialog-slider"
              />
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 搜索结果面板：从底部弹出，展示所有匹配行 -->
    <Teleport to="body">
      <Transition name="search-results-slide">
        <div v-show="searchResultsVisible" class="search-results-panel" :style="{ height: searchResultsPanelHeight + 'px' }">
          <div
            class="search-results-header"
            title="拖动调整高度"
            @mousedown="onSearchResultsResizeStart"
          >
            <span class="search-results-title">搜索结果 (共 {{ searchResultsHistory.length }} 次)</span>
            <div class="search-results-header-actions">
              <n-button
                v-if="searchResultsHistory.length > 0"
                class="search-results-btn search-results-btn-clear-all"
                @click="clearSearchResultsHistory"
              >全部删除</n-button>
              <n-button class="search-results-close" aria-label="关闭" @click="searchResultsVisible = false">×</n-button>
            </div>
          </div>
          <div ref="searchResultsCollapseWrapRef" class="search-results-collapse-wrap">
            <div v-if="searchResultsHistory.length === 0" class="search-results-empty">暂无搜索记录，请使用「在当前文件中查找」</div>
            <n-collapse
              v-else
              :expanded-names="searchResultsExpandedNames"
              @update:expanded-names="(v) => (searchResultsExpandedNames = v)"
            >
              <n-collapse-item
                v-for="entry in searchResultsHistory"
                :key="entry.id"
                :name="entry.id"
              >
                <template #header>
                  <span class="search-results-entry-header">
                    <template v-if="entry.fileResults">
                      "{{ entry.query }}" ({{ entry.fileCountWithMatches }} 个文件中匹配到 {{ entry.totalMatchCount }} 次, 总计查找 {{ entry.totalFilesSearched }} 个文件)[{{ entry.mode }}]
                    </template>
                    <template v-else>
                      "{{ entry.query }}" (1 个文件中匹配到 {{ entry.matchCount }} 次, 总计查找 1 个文件)[{{ entry.mode }}]
                    </template>
                  </span>
                  <n-button
                    class="search-results-btn search-results-btn-delete"
                    title="删除该条记录"
                    @click.stop="removeSearchResultEntry(entry.id)"
                  >删除</n-button>
                </template>
                <div class="search-results-entry-body">
                  <template v-if="entry.fileResults">
                    <n-collapse
                      class="search-results-files-collapse"
                      :expanded-names="getExpandedFileNamesForEntry(entry)"
                      @update:expanded-names="(v) => setExpandedFileNamesForEntry(entry, v)"
                    >
                      <n-collapse-item
                        v-for="file in entry.fileResults"
                        :key="file.fileName"
                        :name="file.fileName"
                      >
                        <template #header>
                          <span class="search-results-file-header">{{ file.fileName }} (匹配{{ file.matchCount }}次)</span>
                        </template>
                        <div class="search-results-list">
                          <div
                            v-for="row in file.lines"
                            :key="file.fileName + '-' + row.lineIndex"
                            class="search-results-line"
                            :class="{ 'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === file.fileName }"
                            @click="onSearchResultRowClick(row.lineIndex, file.fileName)"
                          >
                            <span class="search-results-line-num"><span class="search-results-line-num-label">行 </span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                            <span class="search-results-line-content">
                              <span
                                v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges)"
                                :key="j"
                                :class="{ 'search-results-highlight': seg.highlight }"
                              >{{ seg.text }}</span>
                            </span>
                          </div>
                        </div>
                      </n-collapse-item>
                    </n-collapse>
                  </template>
                  <template v-else>
                    <div class="search-results-file">{{ entry.fileName }} (匹配{{ entry.matchCount }}次)</div>
                    <div class="search-results-list">
                      <div
                        v-for="row in entry.lines"
                        :key="row.lineIndex"
                        class="search-results-line"
                        :class="{ 'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === entry.fileName }"
                        @click="onSearchResultRowClick(row.lineIndex, entry.fileName)"
                      >
                        <span class="search-results-line-num"><span class="search-results-line-num-label">行 </span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                        <span class="search-results-line-content">
                          <span
                            v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges)"
                            :key="j"
                            :class="{ 'search-results-highlight': seg.highlight }"
                          >{{ seg.text }}</span>
                        </span>
                      </div>
                    </div>
                  </template>
                </div>
              </n-collapse-item>
            </n-collapse>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from "vue";
import { getHighlightSegments, isErrorLine } from "../utils/errorCodePatterns";

const findInputRef = ref(null);
const logContentWrapRef = ref(null);
const files = ref([]);
const selectedFile = ref(null);

const activeTabName = computed(() => selectedFile.value?.name ?? null);

function onTabSelect(name) {
  const file = files.value.find((f) => f.name === name);
  if (file) selectedFile.value = file;
}

async function onTabClose(name) {
  await deleteLogFromIndexedDB(name);
  files.value = files.value.filter((f) => f.name !== name);
  if (selectedFile.value?.name === name) {
    const next = files.value[0] ?? null;
    selectedFile.value = next;
  }
}

// Tab 拖拽排序（鼠标方案：根据光标位置实时判断落在哪个 tab 上并立即重排）
const topTabsRef = ref(null);
const tabDragFrom = ref(null);
const tabDropTarget = ref(null);
const TAB_DRAG_THRESHOLD = 5;

/** 按每个 tab 的中心划分区间，光标落在哪段就判定为哪个 tab，避免 padding/边框导致偏移 */
function getTabIndexAtClientX(clientX) {
  const el = topTabsRef.value;
  if (!el) return null;
  const tabs = el.querySelectorAll(".n-tabs-nav .n-tabs-tab");
  if (!tabs.length) return null;
  const centers = [];
  for (let i = 0; i < tabs.length; i++) {
    const rect = tabs[i].getBoundingClientRect();
    centers[i] = (rect.left + rect.right) / 2;
  }
  const left = centers[0] - (centers[1] - centers[0]) / 2;
  const right = centers[tabs.length - 1] + (centers[tabs.length - 1] - centers[tabs.length - 2]) / 2;
  if (clientX <= left) return 0;
  if (clientX >= right) return tabs.length - 1;
  for (let i = 0; i < tabs.length - 1; i++) {
    const boundary = (centers[i] + centers[i + 1]) / 2;
    if (clientX < boundary) return i;
  }
  return tabs.length - 1;
}

function applyTabReorder(fromIndex, toIndex) {
  if (fromIndex === toIndex) return;
  const arr = files.value.slice();
  const [removed] = arr.splice(fromIndex, 1);
  const insertAt = toIndex > fromIndex ? toIndex - 1 : toIndex;
  arr.splice(insertAt, 0, removed);
  files.value = arr;
  return insertAt;
}

function onTabMouseDown(e, index) {
  const startX = e.clientX;
  const startY = e.clientY;
  let isDragging = false;
  let fromIndex = index;

  function onMove(moveE) {
    if (!isDragging) {
      const dx = moveE.clientX - startX;
      const dy = moveE.clientY - startY;
      if (Math.sqrt(dx * dx + dy * dy) < TAB_DRAG_THRESHOLD) return;
      isDragging = true;
      tabDragFrom.value = fromIndex;
    }
    const overIndex = getTabIndexAtClientX(moveE.clientX);
    if (overIndex === null) return;
    tabDropTarget.value = overIndex;
    if (overIndex === fromIndex) return;
    fromIndex = applyTabReorder(fromIndex, overIndex);
    tabDragFrom.value = fromIndex;
  }

  function onUp() {
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    tabDragFrom.value = null;
    tabDropTarget.value = null;
  }

  document.addEventListener("mousemove", onMove);
  document.addEventListener("mouseup", onUp);
}

// Tab 右键菜单
const tabContextMenuVisible = ref(false);
const tabContextMenuX = ref(0);
const tabContextMenuY = ref(0);
const tabContextMenuTargetName = ref(null);

function onTabContextMenu(e, file) {
  tabContextMenuTargetName.value = file.name;
  tabContextMenuX.value = e.clientX;
  tabContextMenuY.value = e.clientY;
  tabContextMenuVisible.value = true;
  nextTick(() => {
    document.addEventListener("click", () => {
      tabContextMenuVisible.value = false;
    }, { once: true });
  });
}

async function onTabContextAction(action) {
  tabContextMenuVisible.value = false;
  const name = tabContextMenuTargetName.value;
  if (!name) return;
  const list = files.value;
  const idx = list.findIndex((f) => f.name === name);
  if (action === "current") {
    await onTabClose(name);
    return;
  }
  if (action === "all") {
    await Promise.all(list.map((f) => deleteLogFromIndexedDB(f.name)));
    files.value = [];
    selectedFile.value = null;
    return;
  }
  if (action === "left") {
    const toDelete = list.slice(0, idx).map((f) => f.name);
    await Promise.all(toDelete.map((n) => deleteLogFromIndexedDB(n)));
    files.value = list.slice(idx);
    if (!selectedFile.value || toDelete.includes(selectedFile.value.name)) {
      selectedFile.value = files.value[0] ?? null;
    }
    return;
  }
  if (action === "right") {
    const toDelete = list.slice(idx + 1).map((f) => f.name);
    await Promise.all(toDelete.map((n) => deleteLogFromIndexedDB(n)));
    files.value = list.slice(0, idx + 1);
    if (!selectedFile.value || toDelete.includes(selectedFile.value.name)) {
      selectedFile.value = files.value[files.value.length - 1] ?? null;
    }
  }
}

async function deleteLogFromIndexedDB(name) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(name);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}
/** 双击或选中的词，当前日志中全部该词标绿（与查找目标可共用） */
const selectedTerm = ref("");
/** 当前选中/双击的那一段在本行的范围 { lineIndex, start, end }，该段不标绿，保留浏览器默认选中样式 */
const selectedTermRange = ref(null);

// 查找弹框
const findDialogVisible = ref(false);
const findDialogRef = ref(null);
const findDialogLeft = ref(100);
const findDialogTop = ref(100);
const findDialogOpacity = ref(1);
const findTarget = ref("");
/** 最近 20 条查找记录，点击箭头在搜索框下展示（来自 IndexedDB） */
const findHistory = ref([]);
const findHistoryDropdownShow = ref(false);
const findInputWrapRef = ref(null);

/** 点击历史项：覆盖输入框内容并关闭面板 */
function onSelectFindHistory(item) {
  findTarget.value = String(item);
  findHistoryDropdownShow.value = false;
}

/** 删除一条搜索历史并同步到 IndexedDB */
function removeFindHistoryItem(item) {
  const list = findHistory.value;
  const index = list.indexOf(item);
  if (index !== -1) {
    list.splice(index, 1);
    saveFindHistory();
  }
}

/** 失焦时把当前输入加入历史（并持久化到 IndexedDB） */
function commitFindInput() {
  if (!(findTarget.value ?? "").trim()) return;
  addToFindHistory();
}

/** 过滤关键字：输入框内容；确认过滤后生效的列表（含关键字的行会隐藏） */
const filterKeywordInput = ref("");
const filterKeywords = ref([]);

function parseFilterKeywords(str) {
  if (!str || typeof str !== "string") return [];
  return str
    .split(/[,\，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function applyFilterKeywords() {
  filterKeywords.value = parseFilterKeywords(filterKeywordInput.value);
}

function clearFilterKeywords() {
  filterKeywordInput.value = "";
  filterKeywords.value = [];
}

/** 重置全部过滤：清空过滤关键字输入与已生效的过滤条件，所有行恢复显示 */
function clearAllFilters() {
  clearFilterKeywords();
}

/** 该行是否因包含过滤关键字而被隐藏 */
function isLineFiltered(line) {
  if (!filterKeywords.value.length) return false;
  return filterKeywords.value.some((kw) => line.includes(kw));
}

const findBackward = ref(false);
const showFindPreviousBtn = ref(true);
const findWholeWord = ref(false);
const findMatchCase = ref(false);
const findWrap = ref(true);
const findMode = ref("normal"); // 'normal' | 'extended' | 'regex'
const findDotAll = ref(false); // 正则 . 号匹配换行符
const findInSelection = ref(false); // 选取范围内(I)
const findTransparencyEnabled = ref(true);
const findTransparencyWhen = ref("blur"); // 'blur' | 'always'
const findTransparencyValue = ref(100); // 0-100
const findCountResult = ref(null);
/** 当前“查找下一个”命中的位置，用于黄底红字高亮 */
const currentFindMatch = ref(null); // { lineIndex, start, end } | null
let findMatchList = []; // { lineIndex, start, end }[]
let findCurrentIndex = -1;

/** 搜索结果面板：从底部弹出，保留最近 5 次搜索，每次新搜索将旧的折叠 */
const searchResultsVisible = ref(false);
const SEARCH_RESULTS_HISTORY_MAX = 5;
const searchResultsHistory = ref([]); // { id, query, mode, fileName, matchCount, lines }[]
const searchResultsExpandedNames = ref([]); // 当前展开的项 id 列表
/** 在搜索结果里点击了某一行时，该行在面板内高亮 */
const searchResultsClickedLineIndex = ref(null);
const searchResultsClickedFileName = ref(null);
/** 多文件搜索结果里，每个文件块的展开名：entryId::fileName，用于内层 collapse */
const expandedSearchResultFileNames = ref([]);
const SEARCH_RESULT_FILE_SEP = "::";
/** 文本区域整行背景 #e8e8ff 只允许一处，由“最新一次操作”决定（点搜索结果行 or 双击/选中词） */
const logHighlightLineIndex = ref(null);
const searchResultsPanelHeight = ref(320);
const searchResultsCollapseWrapRef = ref(null);
const SEARCH_RESULTS_MIN_H = 120;
const SEARCH_RESULTS_MAX_H = () => Math.max(SEARCH_RESULTS_MIN_H, window.innerHeight * 0.9);
let searchResultsResize = null;

function onSearchResultsResizeStart(e) {
  if (e.target.closest(".search-results-close")) return;
  e.preventDefault();
  searchResultsResize = { startY: e.clientY, startH: searchResultsPanelHeight.value };
  document.body.classList.add("search-results-resizing");
  document.addEventListener("mousemove", onSearchResultsResizeMove);
  document.addEventListener("mouseup", onSearchResultsResizeEnd);
}

function onSearchResultsResizeMove(e) {
  if (!searchResultsResize) return;
  const delta = searchResultsResize.startY - e.clientY;
  const maxH = SEARCH_RESULTS_MAX_H();
  searchResultsPanelHeight.value = Math.max(
    SEARCH_RESULTS_MIN_H,
    Math.min(maxH, searchResultsResize.startH + delta)
  );
}

function onSearchResultsResizeEnd() {
  searchResultsResize = null;
  document.body.classList.remove("search-results-resizing");
  document.removeEventListener("mousemove", onSearchResultsResizeMove);
  document.removeEventListener("mouseup", onSearchResultsResizeEnd);
}

let selectedTermTimeout = null;

/** 单击文本区域：清空绿色高亮，且点击的那一行整行背景 #e8e8ff（单击即生效，无需双击） */
function onLogContentClick(e) {
  const selection = window.getSelection()?.toString().trim() ?? "";
  if (selection) {
    // 刚选中了一段文字，随后触发的 click 不要清掉待生效的高亮（mouseup 已设 400ms 后标绿）
    return;
  }
  if (selectedTermTimeout) {
    clearTimeout(selectedTermTimeout);
    selectedTermTimeout = null;
  }
  selectedTerm.value = "";
  selectedTermRange.value = null;
  const lineEl = e.target && e.target.closest ? e.target.closest(".log-line") : null;
  if (lineEl && logContentWrapRef.value) {
    const lineEls = logContentWrapRef.value.querySelectorAll(".log-content .log-line");
    const idx = Array.from(lineEls).indexOf(lineEl);
    if (idx >= 0) logHighlightLineIndex.value = idx;
    else logHighlightLineIndex.value = searchResultsClickedLineIndex.value;
  } else {
    logHighlightLineIndex.value = searchResultsClickedLineIndex.value;
  }
}

/** 选中后延迟 400ms 再全局标绿，这段时间内选区保留，可正常复制 */
function onLogContentMouseUp() {
  if (selectedTermTimeout) clearTimeout(selectedTermTimeout);
  const text = window.getSelection()?.toString().trim() ?? "";
  if (!text) return;
  const captured = text;
  selectedTermTimeout = setTimeout(() => {
    selectedTermTimeout = null;
    const wrap = logContentWrapRef.value;
    let rangeInfo = null;
    const sel = window.getSelection();
    if (wrap && sel && sel.rangeCount > 0) {
      const anchor = sel.anchorNode;
      const focus = sel.focusNode;
      const lineEl = anchor && (anchor.nodeType === Node.TEXT_NODE ? anchor.parentElement : anchor).closest(".log-line");
      if (lineEl && focus) {
        const focusLineEl = (focus.nodeType === Node.TEXT_NODE ? focus.parentElement : focus).closest(".log-line");
        if (focusLineEl === lineEl) {
          const lineParent = lineEl.parentElement;
          const allLines = lineParent ? lineParent.querySelectorAll(".log-line") : [];
          const lineIndex = Array.from(allLines).indexOf(lineEl);
          const r = document.createRange();
          r.setStart(lineEl, 0);
          r.setEnd(sel.anchorNode, sel.anchorOffset);
          const anchorOff = r.toString().length;
          r.setStart(lineEl, 0);
          r.setEnd(sel.focusNode, sel.focusOffset);
          const focusOff = r.toString().length;
          const start = Math.min(anchorOff, focusOff);
          const end = Math.max(anchorOff, focusOff);
          rangeInfo = { lineIndex, start, end };
        } else {
          const lineParent = lineEl.parentElement;
          const allLines = lineParent ? lineParent.querySelectorAll(".log-line") : [];
          const lineIndex = Array.from(allLines).indexOf(lineEl);
          const r = document.createRange();
          r.setStart(lineEl, 0);
          r.setEnd(sel.anchorNode, sel.anchorOffset);
          const start = r.toString().length;
          rangeInfo = { lineIndex, start, end: start + captured.length };
        }
      }
    }
    selectedTermRange.value = rangeInfo;
    selectedTerm.value = captured;
    logHighlightLineIndex.value = rangeInfo ? rangeInfo.lineIndex : searchResultsClickedLineIndex.value;
  }, 400);
}

/** 双击立即设置标绿词，并在 re-render 后把选区恢复到当前双击位置的那一处（保留“选中”效果） */
function onLogContentDblclick() {
  if (selectedTermTimeout) {
    clearTimeout(selectedTermTimeout);
    selectedTermTimeout = null;
  }
  const sel = window.getSelection();
  const text = sel ? sel.toString().trim() : "";
  if (!text) return;

  const wrap = logContentWrapRef.value;
  let savedLineIndex = -1;
  let savedOffsetInLine = 0;
  if (wrap && sel.rangeCount > 0) {
    const anchor = sel.anchorNode;
    const lineEl =
      anchor &&
      (anchor.nodeType === Node.TEXT_NODE
        ? anchor.parentElement
        : anchor
      ).closest(".log-line");
    if (lineEl) {
      const lineParent = lineEl.parentElement;
      const allLines = lineParent
        ? lineParent.querySelectorAll(".log-line")
        : [];
      savedLineIndex = Array.from(allLines).indexOf(lineEl);
      const r = document.createRange();
      r.setStart(lineEl, 0);
      r.setEnd(sel.anchorNode, sel.anchorOffset);
      savedOffsetInLine = r.toString().length;
    }
  }

  selectedTermRange.value = { lineIndex: savedLineIndex, start: savedOffsetInLine, end: savedOffsetInLine + text.length };
  selectedTerm.value = text;
  logHighlightLineIndex.value = savedLineIndex;
  nextTick(() => {
    if (!wrap || savedLineIndex < 0) return;
    const lineEls = wrap.querySelectorAll(".log-content .log-line");
    const lineEl = lineEls[savedLineIndex];
    if (!lineEl) return;
    const startInfo = getNodeAtCharOffset(lineEl, savedOffsetInLine);
    const endInfo = getNodeAtCharOffset(lineEl, savedOffsetInLine + text.length);
    if (startInfo && endInfo) {
      const range = document.createRange();
      range.setStart(startInfo.node, startInfo.offset);
      range.setEnd(endInfo.node, endInfo.offset);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(range);
    }
  });
}

/** 在元素内按字符偏移找到对应的文本节点与节点内偏移，用于精确恢复“当前词”选区 */
function getNodeAtCharOffset(parent, charOffset) {
  let passed = 0;
  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = (node.textContent || "").length;
      if (charOffset >= passed && charOffset <= passed + len) return { node, offset: charOffset - passed };
      passed += len;
      return null;
    }
    for (const child of node.childNodes) {
      const r = walk(child);
      if (r) return r;
    }
    return null;
  }
  return walk(parent);
}

/** 将查找目标按模式转成用于匹配的字符串或正则 */
function getSearchPattern() {
  let str = findTarget.value ?? "";
  if (!str) return null;
  if (findMode.value === "extended") {
    str = str
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\0/g, "\0");
  }
  return str;
}

/** 在给定行数组中收集所有匹配位置（供当前文件与「查找所有打开文件」共用） */
function collectMatchesInLines(lines) {
  const pattern = getSearchPattern();
  if (!pattern) return [];
  const list = [];
  const caseInsensitive = !findMatchCase.value;
  const wholeWord = findWholeWord.value;

  if (findMode.value === "regex") {
    let re;
    try {
      const flags = (caseInsensitive ? "gi" : "g") + (findDotAll.value ? "s" : "");
      re = new RegExp(pattern, flags);
    } catch {
      return [];
    }
    lines.forEach((line, lineIndex) => {
      if (isLineFiltered(line)) return;
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(line)) !== null) {
        list.push({ lineIndex, start: m.index, end: m.index + m[0].length });
      }
    });
  } else {
    const needle = caseInsensitive ? pattern.toLowerCase() : pattern;
    const needleLen = pattern.length;
    const wordBoundary = wholeWord ? /[\w\u4e00-\u9fa5]/ : null;
    lines.forEach((line, lineIndex) => {
      if (isLineFiltered(line)) return;
      const hay = caseInsensitive ? line.toLowerCase() : line;
      let pos = 0;
      let idx;
      while ((idx = hay.indexOf(needle, pos)) !== -1) {
        if (wholeWord) {
          const before = idx === 0 ? null : line[idx - 1];
          const after =
            idx + needleLen >= line.length ? null : line[idx + needleLen];
          const okBefore = !before || !wordBoundary?.test(before);
          const okAfter = !after || !wordBoundary?.test(after);
          if (okBefore && okAfter)
            list.push({ lineIndex, start: idx, end: idx + needleLen });
        } else {
          list.push({ lineIndex, start: idx, end: idx + needleLen });
        }
        pos = idx + 1;
      }
    });
  }
  return list;
}

/** 在当前日志中收集所有匹配位置 */
function collectFindMatches() {
  if (!selectedFile.value?.content) {
    findMatchList = [];
    return;
  }
  findMatchList = collectMatchesInLines(logLines.value);
}

async function addToFindHistory() {
  const val = (findTarget.value ?? "").toString().trim();
  if (!val) return;
  const list = findHistory.value;
  const index = list.indexOf(val);
  if (index !== -1) list.splice(index, 1);
  list.unshift(val);
  if (list.length > FIND_HISTORY_MAX) list.pop();
  await saveFindHistory();
}

function findNext() {
  if (!(findTarget.value ?? "").trim()) return;
  addToFindHistory();
  selectedTerm.value = findTarget.value ?? "";
  collectFindMatches();
  if (findMatchList.length === 0) {
    currentFindMatch.value = null;
    return;
  }
  if (findBackward.value) {
    findCurrentIndex =
      findCurrentIndex <= 0
        ? findWrap.value
          ? findMatchList.length - 1
          : 0
        : findCurrentIndex - 1;
  } else {
    findCurrentIndex =
      findCurrentIndex >= findMatchList.length - 1
        ? findWrap.value
          ? 0
          : findMatchList.length - 1
        : findCurrentIndex + 1;
  }
  const match = findMatchList[findCurrentIndex];
  currentFindMatch.value = match
    ? { lineIndex: match.lineIndex, start: match.start, end: match.end }
    : null;
  if (match && logContentWrapRef.value) {
    const lineEls = logContentWrapRef.value.querySelectorAll(".log-line");
    const el = lineEls[match.lineIndex];
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function findPrevious() {
  const wasBackward = findBackward.value;
  findBackward.value = true;
  findNext();
  findBackward.value = wasBackward;
}

/** 当前行是否为“当前查找”命中，若是则返回该行的 [start, end] */
function getCurrentFindRange(lineIndex) {
  const m = currentFindMatch.value;
  if (!m || m.lineIndex !== lineIndex) return null;
  return { start: m.start, end: m.end };
}

/** 当前行中“当前选中”的范围，该段不标绿 */
function getSelectionRangeInLine(lineIndex) {
  const r = selectedTermRange.value;
  if (!r || r.lineIndex !== lineIndex) return null;
  return { start: r.start, end: r.end };
}

function findCount() {
  if (!(findTarget.value ?? "").trim()) {
    findCountResult.value = 0;
    return;
  }
  addToFindHistory();
  collectFindMatches();
  findCountResult.value = findMatchList.length;
}

function getFindModeLabel() {
  return findMode.value === "normal" ? "普通" : findMode.value === "extended" ? "扩展" : "正则";
}

/** 将 matchList 转为 lines 数组（按行聚合 ranges） */
function matchListToLines(matchList, linesSource) {
  const lineMap = new Map();
  matchList.forEach((m) => {
    if (!lineMap.has(m.lineIndex)) {
      lineMap.set(m.lineIndex, {
        lineIndex: m.lineIndex,
        lineNumber: m.lineIndex + 1,
        lineText: linesSource[m.lineIndex] ?? "",
        ranges: [],
      });
    }
    lineMap.get(m.lineIndex).ranges.push({ start: m.start, end: m.end });
  });
  const lines = Array.from(lineMap.values()).sort((a, b) => a.lineIndex - b.lineIndex);
  lines.forEach((row) => {
    row.ranges.sort((a, b) => a.start - b.start);
  });
  return lines;
}

/** 点击「在当前文件中查找」：加入搜索历史并打开面板，只展开本次结果 */
function findInCurrentFile() {
  if (!(findTarget.value ?? "").trim()) return;
  addToFindHistory();
  collectFindMatches();
  const lines = matchListToLines(findMatchList, logLines.value);
  const id = `search-${Date.now()}`;
  const entry = {
    id,
    query: findTarget.value ?? "",
    mode: getFindModeLabel(),
    fileName: selectedFile.value?.name ?? "",
    matchCount: findMatchList.length,
    lines,
  };
  searchResultsHistory.value = [entry, ...searchResultsHistory.value].slice(0, SEARCH_RESULTS_HISTORY_MAX);
  searchResultsExpandedNames.value = [id];
  searchResultsVisible.value = true;
  findDialogVisible.value = false;
}

/** 点击「查找所有打开文件」：在所有 tab 中搜索，结果展示在搜索结果面板（多文件一条记录） */
function findInAllOpenFiles() {
  if (!(findTarget.value ?? "").trim()) return;
  addToFindHistory();
  const totalFilesSearched = files.value.length;
  if (totalFilesSearched === 0) return;
  const fileResults = [];
  for (const file of files.value) {
    const lines = (file.content ?? "").split(/\r?\n/);
    const matchList = collectMatchesInLines(lines);
    if (matchList.length === 0) continue;
    const entryLines = matchListToLines(matchList, lines);
    fileResults.push({
      fileName: file.name,
      matchCount: matchList.length,
      lines: entryLines,
    });
  }
  const totalMatchCount = fileResults.reduce((s, f) => s + f.matchCount, 0);
  const id = `search-${Date.now()}`;
  const entry = {
    id,
    query: findTarget.value ?? "",
    mode: getFindModeLabel(),
    totalMatchCount,
    totalFilesSearched,
    fileCountWithMatches: fileResults.length,
    fileResults,
  };
  searchResultsHistory.value = [entry, ...searchResultsHistory.value].slice(0, SEARCH_RESULTS_HISTORY_MAX);
  searchResultsExpandedNames.value = [id];
  if (entry.fileResults?.length) {
    setExpandedFileNamesForEntry(entry, [entry.fileResults[0].fileName]);
  }
  searchResultsVisible.value = true;
  findDialogVisible.value = false;
}

function getExpandedFileNamesForEntry(entry) {
  const prefix = entry.id + SEARCH_RESULT_FILE_SEP;
  return expandedSearchResultFileNames.value
    .filter((n) => n.startsWith(prefix))
    .map((n) => n.slice(prefix.length));
}

function setExpandedFileNamesForEntry(entry, names) {
  const prefix = entry.id + SEARCH_RESULT_FILE_SEP;
  const rest = expandedSearchResultFileNames.value.filter((n) => !n.startsWith(prefix));
  expandedSearchResultFileNames.value = [...rest, ...names.map((f) => prefix + f)];
}

function removeSearchResultEntry(id) {
  searchResultsHistory.value = searchResultsHistory.value.filter((e) => e.id !== id);
  searchResultsExpandedNames.value = searchResultsExpandedNames.value.filter((n) => n !== id);
  const prefix = id + SEARCH_RESULT_FILE_SEP;
  expandedSearchResultFileNames.value = expandedSearchResultFileNames.value.filter((n) => !n.startsWith(prefix));
}

function clearSearchResultsHistory() {
  searchResultsHistory.value = [];
  searchResultsExpandedNames.value = [];
  expandedSearchResultFileNames.value = [];
}

/** 将一行按匹配范围拆成片段，用于搜索结果里高亮关键字 */
function getSearchResultSegments(lineText, ranges) {
  if (!ranges || ranges.length === 0) return [{ text: lineText, highlight: false }];
  const merged = [];
  let pos = 0;
  for (const { start, end } of ranges) {
    if (start > pos) merged.push({ start: pos, end: start, highlight: false });
    merged.push({ start, end, highlight: true });
    pos = Math.max(pos, end);
  }
  if (pos < lineText.length) merged.push({ start: pos, end: lineText.length, highlight: false });
  return merged.map(({ start, end, highlight }) => ({
    text: lineText.slice(start, end),
    highlight,
  }));
}

function scrollToLogLine(lineIndex) {
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  const lineEls = wrap.querySelectorAll(".log-content .log-line");
  const el = lineEls[lineIndex];
  if (!el) return;
  if (searchResultsVisible.value && searchResultsPanelHeight.value > 0) {
    const panelH = searchResultsPanelHeight.value;
    const wrapRect = wrap.getBoundingClientRect();
    const visibleBottom = Math.min(wrapRect.bottom, window.innerHeight - panelH);
    const visibleHeight = visibleBottom - wrapRect.top;
    if (visibleHeight > 0) {
      const visibleCenterY = wrapRect.top + visibleHeight / 2;
      const lineRect = el.getBoundingClientRect();
      const lineCenterY = lineRect.top + lineRect.height / 2;
      const scrollDelta = lineCenterY - visibleCenterY;
      wrap.scrollTo({ top: wrap.scrollTop + scrollDelta, behavior: "smooth" });
      return;
    }
  }
  el.scrollIntoView({ block: "center", behavior: "smooth" });
}

function onSearchResultRowClick(lineIndex, fileName) {
  if (fileName && selectedFile.value?.name !== fileName) {
    const f = files.value.find((x) => x.name === fileName);
    if (f) selectedFile.value = f;
  }
  searchResultsClickedLineIndex.value = lineIndex;
  searchResultsClickedFileName.value = fileName ?? null;
  logHighlightLineIndex.value = lineIndex;
  scrollToLogLine(lineIndex);
}

function onKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === "f") {
    e.preventDefault();
    findDialogVisible.value = true;
    nextTick(() => findInputRef.value?.focus());
  }
}

watch(selectedFile, (file) => {
  if (file) {
    nextTick(() => {
      const wrap = logContentWrapRef.value;
      if (wrap) {
        wrap.scrollTop = 0;
        wrap.scrollLeft = 0;
      }
    });
  }
});

watch(findDialogVisible, async (visible) => {
  if (visible) {
    findCountResult.value = null;
    findCurrentIndex = -1;
    findDialogOpacity.value = 1;
    findHistoryDropdownShow.value = false;
    await loadFindHistory();
    nextTick(() => {
      findInputRef.value?.focus?.();
      centerFindDialog();
    });
  } else {
    currentFindMatch.value = null;
    findHistoryDropdownShow.value = false;
  }
});

watch(findHistoryDropdownShow, (show) => {
  if (!show) return;
  const close = (e) => {
    if (findInputWrapRef.value?.contains(e.target)) return;
    findHistoryDropdownShow.value = false;
    document.removeEventListener("click", close);
  };
  setTimeout(() => document.addEventListener("click", close), 0);
});

function centerFindDialog() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dw = 440;
  const dh = 320;
  findDialogLeft.value = Math.max(20, (w - dw) / 2);
  findDialogTop.value = Math.max(20, (h - dh) / 2);
}

let findDialogDrag = null;

function onFindDialogDragStart(e) {
  findDialogDrag = {
    startX: e.clientX,
    startY: e.clientY,
    startLeft: findDialogLeft.value,
    startTop: findDialogTop.value,
  };
  document.addEventListener("mousemove", onFindDialogDragMove);
  document.addEventListener("mouseup", onFindDialogDragEnd);
}

function onFindDialogDragMove(e) {
  if (!findDialogDrag) return;
  findDialogLeft.value =
    findDialogDrag.startLeft + (e.clientX - findDialogDrag.startX);
  findDialogTop.value =
    findDialogDrag.startTop + (e.clientY - findDialogDrag.startY);
}

function onFindDialogDragEnd() {
  findDialogDrag = null;
  document.removeEventListener("mousemove", onFindDialogDragMove);
  document.removeEventListener("mouseup", onFindDialogDragEnd);
}

function onFindDialogMouseDown(e) {
  findDialogOpacity.value = 1;
  if (!e.target.closest("input, button, select, textarea, a, label")) {
    e.preventDefault();
    onFindDialogDragStart(e);
  }
}

function onLogAreaMouseDown() {
  if (findDialogVisible.value) findDialogOpacity.value = findTransparencyEnabled.value ? findTransparencyValue.value / 100 : 0.65;
}

// 右键按住拖动平移滚动（等同拉滚动条）；仅右键点击不拖动则保留默认右键菜单
const DRAG_THRESHOLD = 4;
let logWrapPan = null;
let logWrapDidDrag = false;

function onLogWrapMouseDown(e) {
  if (e.button !== 2) return; // 仅响应右键
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  logWrapPan = {
    startX: e.clientX,
    startY: e.clientY,
    startScrollLeft: wrap.scrollLeft,
    startScrollTop: wrap.scrollTop,
    didDrag: false,
  };
  logWrapDidDrag = false;
  document.body.classList.add("log-pan-active");
  document.addEventListener("mousemove", onLogWrapPanMove);
  document.addEventListener("mouseup", onLogWrapPanEnd);
  document.addEventListener("contextmenu", onLogWrapContextMenuCapture, true);
}

function onLogWrapPanMove(e) {
  if (!logWrapPan) return;
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  const dx = e.clientX - logWrapPan.startX;
  const dy = e.clientY - logWrapPan.startY;
  if (!logWrapPan.didDrag && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) {
    logWrapPan.didDrag = true;
  }
  if (logWrapPan.didDrag) {
    const maxScrollLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const maxScrollTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    wrap.scrollLeft = Math.max(0, Math.min(maxScrollLeft, logWrapPan.startScrollLeft - dx));
    wrap.scrollTop = Math.max(0, Math.min(maxScrollTop, logWrapPan.startScrollTop - dy));
  }
}

function onLogWrapPanEnd() {
  if (logWrapPan) logWrapDidDrag = logWrapPan.didDrag;
  logWrapPan = null;
  document.body.classList.remove("log-pan-active");
  document.removeEventListener("mousemove", onLogWrapPanMove);
  document.removeEventListener("mouseup", onLogWrapPanEnd);
  // 不在这里移除 contextmenu 监听，等 contextmenu 触发时再根据是否拖动决定是否 prevent 并移除
}

function onLogWrapContextMenuCapture(e) {
  if (logWrapDidDrag) e.preventDefault();
  document.removeEventListener("contextmenu", onLogWrapContextMenuCapture, true);
}

function onLogWrapContextMenu(e) {
  if (logWrapDidDrag) e.preventDefault();
}

// 搜索结果面板内容区：右键拖动平移滚动，仅右键点击不拖动则保留默认右键菜单（用 document 捕获确保在列表深处也能触发）
let searchResultsWrapPan = null;
let searchResultsWrapDidDrag = false;

function onSearchResultsPanelMouseDown(e) {
  if (e.button !== 2) return;
  if (!searchResultsVisible.value) return;
  const wrap = searchResultsCollapseWrapRef.value;
  if (!wrap || !wrap.contains(e.target)) return;
  if (e.target.closest(".search-results-header")) return;
  const listEl = e.target.closest(".search-results-list");
  if (!listEl) return;
  // 外层 wrap 负责整块上下滚动；当前 list 负责左右（及自身上下）滚动
  const scrollEl = wrap;
  searchResultsWrapPan = {
    startX: e.clientX,
    startY: e.clientY,
    startScrollLeft: scrollEl.scrollLeft,
    startScrollTop: scrollEl.scrollTop,
    startListScrollLeft: listEl.scrollLeft,
    startListScrollTop: listEl.scrollTop,
    listScrollEl: listEl,
    scrollEl,
    didDrag: false,
  };
  searchResultsWrapDidDrag = false;
  document.body.classList.add("log-pan-active");
  document.addEventListener("mousemove", onSearchResultsWrapPanMove);
  document.addEventListener("mouseup", onSearchResultsWrapPanEnd);
  document.addEventListener("contextmenu", onSearchResultsWrapContextMenuCapture, true);
}

function onSearchResultsWrapPanMove(e) {
  if (!searchResultsWrapPan) return;
  const { scrollEl, listScrollEl } = searchResultsWrapPan;
  if (!scrollEl) return;
  const dx = e.clientX - searchResultsWrapPan.startX;
  const dy = e.clientY - searchResultsWrapPan.startY;
  if (!searchResultsWrapPan.didDrag && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) {
    searchResultsWrapPan.didDrag = true;
  }
  if (searchResultsWrapPan.didDrag) {
    const maxScrollLeft = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
    const maxScrollTop = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    scrollEl.scrollLeft = Math.max(0, Math.min(maxScrollLeft, searchResultsWrapPan.startScrollLeft - dx));
    scrollEl.scrollTop = Math.max(0, Math.min(maxScrollTop, searchResultsWrapPan.startScrollTop - dy));
    if (listScrollEl) {
      const maxListL = Math.max(0, listScrollEl.scrollWidth - listScrollEl.clientWidth);
      const maxListT = Math.max(0, listScrollEl.scrollHeight - listScrollEl.clientHeight);
      listScrollEl.scrollLeft = Math.max(0, Math.min(maxListL, searchResultsWrapPan.startListScrollLeft - dx));
      listScrollEl.scrollTop = Math.max(0, Math.min(maxListT, searchResultsWrapPan.startListScrollTop - dy));
    }
  }
}

function onSearchResultsWrapPanEnd() {
  if (searchResultsWrapPan) searchResultsWrapDidDrag = searchResultsWrapPan.didDrag;
  searchResultsWrapPan = null;
  document.body.classList.remove("log-pan-active");
  document.removeEventListener("mousemove", onSearchResultsWrapPanMove);
  document.removeEventListener("mouseup", onSearchResultsWrapPanEnd);
}

function onSearchResultsWrapContextMenuCapture(e) {
  if (searchResultsWrapDidDrag) e.preventDefault();
  document.removeEventListener("contextmenu", onSearchResultsWrapContextMenuCapture, true);
}


// 按行拆分日志，保证从左往右显示
const logLines = computed(() => {
  if (!selectedFile.value?.content) return [];
  const text = selectedFile.value.content;
  const lines = text.split(/\r?\n/);
  return lines.length ? lines : [""];
});

const logLineCount = computed(() => logLines.value.length);

const dbName = "LogAnalyzerDB";
const storeName = "logs";
const findHistoryStoreName = "findHistory";

// 打开 IndexedDB
const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 2);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName, { keyPath: "name" });
      }
      if (!db.objectStoreNames.contains(findHistoryStoreName)) {
        db.createObjectStore(findHistoryStoreName, { keyPath: "id" });
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e);
  });
};

const FIND_HISTORY_KEY = "list";
const FIND_HISTORY_MAX = 20;
const LOGS_MAX = 20;

async function loadFindHistory() {
  try {
    const db = await openDB();
    const raw = await new Promise((resolve, reject) => {
      const tx = db.transaction(findHistoryStoreName, "readonly");
      const req = tx.objectStore(findHistoryStoreName).get(FIND_HISTORY_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const items = Array.isArray(raw?.items) ? raw.items : [];
    const normalized = items.map((it) => (it != null && it !== "" ? String(it) : "")).filter(Boolean);
    findHistory.value = normalized.length > FIND_HISTORY_MAX ? normalized.slice(0, FIND_HISTORY_MAX) : normalized;
    if (normalized.length > FIND_HISTORY_MAX) await saveFindHistory();
  } catch {
    findHistory.value = [];
  }
}

async function saveFindHistory() {
  try {
    const db = await openDB();
    const toSave = findHistory.value.map((s) => String(s)).slice(0, FIND_HISTORY_MAX);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(findHistoryStoreName, "readwrite");
      tx.objectStore(findHistoryStoreName).put({ id: FIND_HISTORY_KEY, items: toSave });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

// 保存文件到 IndexedDB，最多保留 LOGS_MAX 份，超出删最旧
const saveFile = async (file) => {
  const content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });

  const db = await openDB();
  const addedAt = Date.now();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.put({ name: file.name, content, addedAt });
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e);
  });

  const all = await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const byOldest = [...all].sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0));
  if (byOldest.length > LOGS_MAX) {
    const toDelete = byOldest.slice(0, byOldest.length - LOGS_MAX);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      toDelete.forEach((item) => store.delete(item.name));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  return { name: file.name, content };
};

// 处理上传文件：新文件插入到数组最前面（最新在前）
async function processUploadedFiles(fileList) {
  const inputFiles = Array.from(fileList || []);
  for (const file of inputFiles) {
    if (!file || !(file instanceof File)) continue;
    const saved = await saveFile(file);
    if (!files.value.find((f) => f.name === saved.name)) {
      files.value.unshift(saved);
      files.value = files.value.slice(0, LOGS_MAX);
    }
    selectedFile.value = saved;
  }
}

function onMainDragover(e) {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
}

function onMainDrop(e) {
  e.preventDefault();
  const dropped = e.dataTransfer?.files;
  if (dropped?.length) processUploadedFiles(dropped);
}

const fileInputRef = ref(null);

function onFileInputChange(e) {
  const list = e.target?.files;
  if (list?.length) processUploadedFiles(list);
  e.target.value = "";
}

// 读取已保存文件，最多取 LOGS_MAX 份（按 addedAt 取最新的）
const loadFiles = async () => {
  const db = await openDB();
  const all = await new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const sorted = [...all].sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));
  files.value = sorted.slice(0, LOGS_MAX);
  if (files.value.length) selectedFile.value = files.value[0];
};

onMounted(() => {
  loadFiles();
  loadFindHistory();
  window.addEventListener("keydown", onKeydown);
  document.addEventListener("mousedown", onSearchResultsPanelMouseDown, true);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
  document.removeEventListener("mousedown", onSearchResultsPanelMouseDown, true);
});
</script>

<style>
.container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  position: relative;
}

.top-tabs {
  flex-shrink: 0;
  padding: 2px 8px 0;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.top-tabs .n-tabs .n-tabs-nav {
  margin-bottom: 0;
  min-height: 0;
}

.top-tabs .n-tabs .n-tabs-nav .n-tabs-tab {
  padding: 2px 8px;
  font-size: 12px;
  line-height: 1.3;
  min-height: 24px;
  background: #c0c0c0;
  color: #808080;
}

.top-tabs .n-tabs .n-tabs-nav .n-tabs-tab.n-tabs-tab--active {
  background: #f0f0f0;
  color: #000;
}

.top-tabs .n-tabs .n-tabs-nav .n-tabs-tab-pad {
  min-height: 24px;
}

.top-tabs .n-tabs .n-tabs-nav-scroll-content {
  gap: 0;
}

.top-tabs .tab-tab-wrap {
  display: inline-flex;
  align-items: center;
  cursor: grab;
  user-select: none;
}

.top-tabs .tab-tab-wrap.tab-tab-wrap--dragging {
  opacity: 0.6;
  cursor: grabbing;
}

.top-tabs .tab-tab-wrap.tab-tab-wrap--drop-target {
  box-shadow: inset 0 0 0 2px #2563eb;
  border-radius: 4px;
}

.top-tabs .tab-label {
  margin-right: 4px;
  font-size: 12px;
}

.top-tabs .tab-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 2px;
  font-size: 12px;
  line-height: 1;
  color: #999;
  cursor: pointer;
}

.top-tabs .tab-close:hover {
  color: #333;
  background: rgba(0, 0, 0, 0.08);
}

.tab-context-menu {
  position: fixed;
  z-index: 10000;
  min-width: 140px;
  padding: 4px 0;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.tab-context-menu-item {
  display: block;
  width: 100%;
  padding: 6px 12px;
  font-size: 13px;
  color: #374151;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
}

.tab-context-menu-item:hover {
  background: #f3f4f6;
}

.top-tabs-empty {
  padding: 4px 0;
  font-size: 12px;
  color: #000;
}

.main {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 10px;
  overflow: hidden;
  position: relative;
}

.main-upload-input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}

.main-upload-btn {
  position: absolute;
  right: 20px;
  bottom: 20px;
  width: 48px;
  height: 48px;
  padding: 0;
  font-size: 28px;
  line-height: 1;
  font-weight: 300;
  color: #374151;
  background: #fff;
  border: 1px solid #d1d5db;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
}

.main-upload-btn:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.log-viewer {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.log-header {
  flex-shrink: 0;
  font-weight: bold;
  margin-bottom: 6px;
  padding: 0 2px;
}

.log-content-wrap {
  flex: 1;
  min-height: 0;
  background-color: #fffef7;
  border: 1px solid #c0c0c0;
  border-radius: 2px;
  overflow-y: auto;
  overflow-x: auto;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.04);
}

body.log-pan-active {
  cursor: grabbing;
}

.log-content-inner {
  display: flex;
  min-height: min-content;
  padding-bottom: 100vh;
}

.log-line-nums {
  flex-shrink: 0;
  width: 52px;
  padding: 12px 8px 12px 12px;
  background-color: #f0f0f0;
  border-right: 1px solid #c0c0c0;
  text-align: right;
  user-select: none;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #6e6e6e;
}

.log-line-num {
  display: block;
}

.log-content {
  flex: 1;
  min-width: 0;
  padding: 12px 16px;
  overflow: visible;
  direction: ltr;
  text-align: left;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #252526;
  user-select: text;
}

.log-content::selection {
  background-color: #c0c0c0;
}

.log-line {
  white-space: pre;
  word-break: break-all;
  min-height: 1.5em;
}

/* 双击/选中词所在整行背景 */
.log-line-double-click {
  background-color: #e8e8ff;
}

/* 报错行整行：加粗、加大字号（行级，选中部分也继承，优先级最高） */
.log-line.log-line-error {
  font-size: 1.15em;
  font-weight: 700;
}

/* 捕获到的异常/报错行：只改颜色和背景，字号字重继承自 .log-line-error */
.log-highlight {
  font-size: inherit;
  font-weight: inherit;
  color: #c00;
  background-color: rgba(255, 0, 0, 0.08);
}

/* 双击/选中高亮：只改文字色和背景色，字号字重等都不变 */
.log-highlight-green {
  color: #0a6b0a;
  background-color: rgba(0, 180, 0, 0.15);
}

/* 双击的是 Invoke 等关键字时：保留其字号字重和 padding，只改颜色为绿色 */
.log-highlight-green-invoke {
  font-size: 1.15em;
  font-weight: 700;
  padding: 0 2px;
  border-radius: 2px;
  color: #0a6b0a;
  background-color: rgba(0, 180, 0, 0.15);
}

/* 仅 “Invoke” 一词：深色 + 字号略大 + 浅紫蓝底，更显眼 */
.log-highlight-invoke {
  font-size: 1.15em;
  color: #1a237e;
  font-weight: 700;
  background-color: #c5cae9;
  padding: 0 2px;
  border-radius: 2px;
}

/* 查找时当前命中的词：黄底红字 */
.log-highlight-current {
  font-size: inherit;
  color: #c00;
  font-weight: 600;
  background-color: #ffeb3b;
}

/* 查找弹框 - 布局参考 Cursor 查找框 */
.find-dialog-mask {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
}

.find-dialog {
  pointer-events: auto;
  position: fixed;
  background: #ffffff;
  color: #1f2937;
  border: 1px solid #9ca3af;
  border-radius: 8px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  padding: 0;
  min-width: 520px;
  max-width: 90vw;
  transition: opacity 0.2s ease;
  cursor: move;
}

.find-dialog input[type="text"] {
  cursor: text;
}

.find-dialog .find-dialog-close,
.find-dialog .find-dialog-btn,
.find-dialog label {
  cursor: pointer;
}

.find-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px 0 16px;
  margin-bottom: 10px;
  border-bottom: 1px solid #e5e7eb;
}

.find-dialog-tabs {
  display: flex;
  gap: 4px;
  font-size: 13px;
  color: #6b7280;
}

.find-dialog-tab {
  padding: 6px 10px;
  border-radius: 4px 4px 0 0;
  user-select: none;
}

.find-dialog-tab.active {
  color: #111827;
  font-weight: 500;
  background: #f3f4f6;
}

.find-dialog-close {
  background: transparent;
  border: none;
  outline: none;
  padding: 4px 8px;
  font-size: 18px;
  line-height: 1;
  color: #6b7280;
  cursor: pointer;
  border-radius: 4px;
}

.find-dialog-close:hover {
  color: #111827;
}

.find-dialog-body {
  padding: 0 20px 20px;
}

.find-dialog-row {
  margin-bottom: 10px;
}

.find-dialog-filter-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.find-dialog-filter-wrap .find-dialog-input {
  flex: 1;
  min-width: 0;
  padding: 0;
}

.find-dialog-filter-wrap .find-dialog-input input {
  padding: 0;
}

.find-dialog-filter-wrap .find-dialog-btn {
  flex-shrink: 0;
}

.find-dialog-label {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
}

.find-dialog-row-filter .find-dialog-label {
  display: inline;
  margin-bottom: 0;
}

.find-dialog-hint {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-left: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  background: #e5e7eb;
  border-radius: 50%;
  cursor: help;
  vertical-align: middle;
}

.find-dialog-hint:hover {
  color: #374151;
  background: #d1d5db;
}

.find-dialog-input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.4;
  color: #111827;
  background: #ffffff;
  box-sizing: border-box;
}

.find-dialog-input::placeholder {
  color: #9ca3af;
}

.find-dialog-input-with-panel {
  position: relative;
  width: 100%;
}

.find-dialog-input-wrap {
  display: flex;
  align-items: stretch;
  width: 82%;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #fff;
}

.find-dialog-input-wrap .find-dialog-input-inner {
  flex: 1;
  min-width: 0;
  border: none;
  border-radius: 6px 0 0 6px;
  box-shadow: none;
}

.find-dialog-input-wrap .find-dialog-input-inner:focus {
  border-radius: 6px 0 0 6px;
}

.find-dialog-history-trigger {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  padding: 0;
  border: none;
  border-left: 1px solid #d1d5db;
  border-radius: 0 6px 6px 0;
  background: #f9fafb;
  color: #6b7280;
  cursor: pointer;
  font-size: 10px;
  outline: none;
  box-shadow: none;
}

.find-dialog-history-trigger:hover {
  background: #f3f4f6;
  color: #111827;
}

.find-dialog-history-trigger:focus {
  outline: none;
  box-shadow: none;
  border-left-color: #d1d5db;
}

.find-dialog-history-trigger:active {
  background: #e5e7eb;
  color: #111827;
}

.find-dialog-history-arrow {
  pointer-events: none;
}

.find-dialog-btn-inline {
  flex-shrink: 0;
  margin-left: 0;
  border-radius: 0 6px 6px 0;
  border-left: 1px solid #d1d5db;
}

.find-dialog-history-panel {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 10;
  scrollbar-color: #d1d5db #f3f4f6;
  scrollbar-width: thin;
}

.find-dialog-history-panel::-webkit-scrollbar {
  width: 10px;
}

.find-dialog-history-panel::-webkit-scrollbar-track {
  background: #f3f4f6;
  border-radius: 0 6px 6px 0;
}

.find-dialog-history-panel::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 5px;
}

.find-dialog-history-panel::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

.find-dialog-history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 5px;
  /* padding: 8px 12px; */
  font-size: 13px;
  color: #374151;
  cursor: pointer;
}

.find-dialog-history-item:hover {
  background: #f3f4f6;
}

.find-dialog-history-item-text {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.find-dialog-history-item-remove {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #9ca3af;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.find-dialog-history-item-remove:hover {
  background: #e5e7eb;
  color: #374151;
}

.find-dialog-history-empty {
  padding: 12px;
  font-size: 13px;
  color: #9ca3af;
  text-align: center;
}

.find-history-panel-enter-active,
.find-history-panel-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.find-history-panel-enter-from,
.find-history-panel-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.find-dialog-input:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
}

.find-dialog-main {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  margin-top: 8px;
}

.find-dialog-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #374151;
  min-width: 200px;
}

.find-dialog-options > label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.find-dialog-mode {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.find-dialog-mode-label {
  font-weight: 500;
  color: #4b5563;
  margin-bottom: 2px;
}

.find-dialog-mode label,
.find-dialog-mode-regex label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.find-dialog-mode-regex {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.find-dialog-options input,
.find-dialog-mode input {
  accent-color: #2563eb;
}

.find-dialog-middle {
  font-size: 13px;
  padding-top: 2px;
}

.find-dialog-middle label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.find-dialog-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-left: auto;
}

.find-dialog-btn-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.find-dialog-btn-row .find-dialog-btn {
  flex: 1;
}

.find-dialog-btn-row .find-dialog-btn-arrow {
  flex: 0;
  min-width: 36px;
  padding: 6px 10px;
}

.find-dialog-btn-check {
  flex-shrink: 0;
  margin: 0;
}

.find-dialog-btn {
  padding: 6px 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  /* background: #ffffff;
  color: #374151; */
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.find-dialog-btn:hover {
  background: #f3f4f6;
  color: #111827;
  border-color: #9ca3af;
}

.find-dialog-btn:focus,
.find-dialog-btn:focus-visible {
  outline: none;
  box-shadow: none;
}

.find-dialog-btn.primary {
  background: #2563eb;
  color: #ffffff;
  border-color: #2563eb;
}

.find-dialog-btn.primary:hover {
  background: #1d4ed8;
  border-color: #1d4ed8;
}

.find-dialog-btn.primary:focus,
.find-dialog-btn.primary:focus-visible {
  outline: none;
  box-shadow: none;
}

/* 去除所有 n-button 点击后的默认聚焦环（黑框） */
.find-dialog .n-button:focus,
.find-dialog .n-button:focus-visible,
.search-results-panel .n-button:focus,
.search-results-panel .n-button:focus-visible {
  outline: none;
  box-shadow: none;
}

.find-dialog-count-result {
  margin-top: 10px;
  font-size: 13px;
  color: #6b7280;
  font-weight: 500;
}

.find-dialog-transparency {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
  font-size: 13px;
  color: #374151;
}

.find-dialog-transparency > label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.find-dialog-transparency-opts {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.find-dialog-transparency-opts label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.find-dialog-slider {
  width: 120px;
  height: 6px;
  accent-color: #2563eb;
  cursor: pointer;
}

/* 搜索结果面板 - 从底部滑出 */
.search-results-slide-enter-active,
.search-results-slide-leave-active {
  transition: transform 0.25s ease;
}

.search-results-slide-enter-from,
.search-results-slide-leave-to {
  transform: translateY(100%);
}

.search-results-panel {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #ffffff;
  border: 1px solid #9ca3af;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.12);
  z-index: 9998;
  display: flex;
  flex-direction: column;
}

body.search-results-resizing {
  cursor: ns-resize;
  user-select: none;
}

.search-results-header {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: #e5e7eb;
  color: #374151;
  font-weight: 600;
  font-size: 13px;
  cursor: ns-resize;
  border-radius: 8px 8px 0 0;
}

.search-results-header:hover {
  background: #d1d5db;
}

.search-results-header .search-results-close {
  cursor: pointer;
  color: #6b7280;
}

.search-results-header .search-results-close:hover {
  color: #111827;
}

.search-results-title {
  user-select: none;
}

.search-results-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-results-header-actions .n-button {
  min-height: 0;
  height: auto;
  padding-top: 0;
  padding-bottom: 0;
}

.search-results-btn {
  padding: 0 8px;
  min-height: 0;
  height: auto;
  line-height: 1.4;
  font-size: 12px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #fff;
  color: #374151;
  cursor: pointer;
}

.search-results-btn:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.search-results-btn-clear-all {
  color: #dc2626;
  border-color: #fca5a5;
}

.search-results-btn-clear-all:hover {
  background: #fef2f2;
  border-color: #dc2626;
}

.search-results-btn-delete {
  flex-shrink: 0;
  margin-left: auto;
  padding: 0 6px;
  min-height: 0;
  height: auto;
  line-height: 1.4;
  font-size: 11px;
}

.search-results-close {
  background: transparent;
  border: none;
  color: #fff;
  font-size: 20px;
  line-height: 1;
  min-height: 0;
  height: auto;
  padding: 0 6px;
  cursor: pointer;
  opacity: 0.9;
}

.search-results-close:hover {
  opacity: 1;
}

.search-results-collapse-wrap {
  flex: 1;
  min-height: 0;
  overflow-x: auto;
  overflow-y: auto;
  padding: 8px 0;
}

.search-results-collapse-wrap .n-collapse .n-collapse-item .n-collapse-item__header {
  font-size: 12px;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.n-collapse .n-collapse-item .n-collapse-item__header {
  padding: 0;
}

.n-collapse .n-collapse-item {
  margin: 0;
}

.n-collapse .n-collapse-item .n-collapse-item {
  margin-left: 0;
}

.search-results-collapse-wrap .n-collapse .n-collapse-item .n-collapse-item__content-inner {
  padding: 0 0 8px;
}

.search-results-entry-header {
  flex: 1;
  min-width: 0;
  color: #374151;
}

.search-results-entry-body {
  padding: 0 16px;
}

.search-results-empty {
  padding: 24px 16px;
  font-size: 13px;
  color: #888;
  text-align: center;
}

.search-results-files-collapse {
  margin-top: 4px;
}

.search-results-files-collapse .n-collapse-item__header {
  padding: 0;
  font-size: 13px;
}

.search-results-file-header {
  color: #059669;
}

.search-results-file {
  flex-shrink: 0;
  padding: 6px 16px;
  font-size: 13px;
  color: #059669;
  border-bottom: 1px solid #e5e7eb;
}

.search-results-list {
  flex: 1;
  overflow-x: auto;
  overflow-y: auto;
  padding: 8px 0;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
}

.search-results-line {
  padding: 0px 16px;
  cursor: grab;
  white-space: pre;
  word-break: break-all;
}

.search-results-line:hover {
  background: #f3f4f6;
}

.search-results-line-active {
  background-color: #e8e8ff !important;
}

.search-results-line-num {
  margin-right: 8px;
  user-select: none;
}

.search-results-line-num-label {
  color: #6b7280;
}

.search-results-line-num-num {
  color: #ff8040;
}

.search-results-line-content {
  color: #111827;
}

.search-results-highlight {
  background: #ffeb3b;
  color: #c00;
  font-weight: 500;
}

.n-tab-pane {
  display: none;
}
</style>
