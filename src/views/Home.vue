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
      <!-- <div v-else class="top-tabs-empty">暂无日志：拖拽文件到主区域，或点开右下角「+」使用「上传日志」；限制见主区域或菜单「注意事项」。</div> -->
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

    <!-- 工作区：上方日志正文 + 下方搜索结果（独立滚动，互不遮挡） -->
    <div ref="workspaceRef" class="workspace">
    <div
      class="main"
      @mousedown="onLogAreaMouseDown"
      @dragover.prevent="onMainDragover"
      @drop.prevent="onMainDrop"
    >
      <div v-if="selectedFile" class="log-viewer">
        <!-- <div class="log-header">{{ selectedFile.name }}</div> -->
        <div class="log-content-scroll-area">
        <div
          ref="logContentWrapRef"
          class="log-content-wrap"
          @contextmenu="onLogWrapContextMenu"
          @mousedown="onLogWrapMouseDown"
          @scroll="onLogContentScroll"
        >
          <div
            class="log-content-inner"
            :style="{ height: logInnerHeight + 'px' }"
          >
            <div class="log-virtual-spacer" :style="{ height: visibleLogStart * LOG_ROW_HEIGHT + 'px' }" aria-hidden="true" />
            <template v-for="row in visibleLogSlice" :key="row.lineIndex">
            <div
              class="log-row log-row-virtual"
              :style="{
                height: LOG_ROW_HEIGHT + 'px',
              }"
            >
              <span
                class="log-line-num"
                :class="{ 'log-line-num--error': isErrorLine(row.lineText) }"
                aria-hidden="true"
              >{{ row.lineIndex + 1 }}</span>
              <div
                class="log-line"
                :data-line-index="row.lineIndex"
                :class="{
                  'log-line-double-click': logHighlightLineIndex === row.lineIndex,
                  'log-line-error': isErrorLine(row.lineText),
                }"
                @click="onLogContentClick"
                @mouseup="onLogContentMouseUp"
                @dblclick="onLogContentDblclick"
              >
                <span
                  v-for="(seg, j) in getHighlightSegments(
                    row.lineText,
                    selectedTerm,
                    getCurrentFindRange(row.lineIndex),
                    getSelectionRangeInLine(row.lineIndex),
                    customHighlightKeywords,
                  )"
                  :key="j"
                  :class="{
                    'log-highlight': seg.highlight === 'red',
                    'log-highlight-green': seg.highlight === 'green',
                    'log-highlight-green-invoke': seg.highlight === 'greenInvoke',
                    'log-highlight-green-custom0': seg.highlight === 'greenCustom0',
                    'log-highlight-green-custom1': seg.highlight === 'greenCustom1',
                    'log-highlight-green-custom2': seg.highlight === 'greenCustom2',
                    'log-highlight-green-custom3': seg.highlight === 'greenCustom3',
                    'log-highlight-green-custom4': seg.highlight === 'greenCustom4',
                    'log-highlight-green-custom5': seg.highlight === 'greenCustom5',
                    'log-highlight-green-custom6': seg.highlight === 'greenCustom6',
                    'log-highlight-green-custom7': seg.highlight === 'greenCustom7',
                    'log-highlight-green-custom8': seg.highlight === 'greenCustom8',
                    'log-highlight-green-custom9': seg.highlight === 'greenCustom9',
                    'log-highlight-invoke': seg.highlight === 'invoke',
                    'log-highlight-current': seg.highlight === 'currentFind',
                    'log-highlight-current-invoke': seg.highlight === 'currentFindInvoke',
                    'log-highlight-current-custom0': seg.highlight === 'currentFindCustom0',
                    'log-highlight-current-custom1': seg.highlight === 'currentFindCustom1',
                    'log-highlight-current-custom2': seg.highlight === 'currentFindCustom2',
                    'log-highlight-current-custom3': seg.highlight === 'currentFindCustom3',
                    'log-highlight-current-custom4': seg.highlight === 'currentFindCustom4',
                    'log-highlight-current-custom5': seg.highlight === 'currentFindCustom5',
                    'log-highlight-current-custom6': seg.highlight === 'currentFindCustom6',
                    'log-highlight-current-custom7': seg.highlight === 'currentFindCustom7',
                    'log-highlight-current-custom8': seg.highlight === 'currentFindCustom8',
                    'log-highlight-current-custom9': seg.highlight === 'currentFindCustom9',
                    'log-highlight-custom0': seg.highlight === 'custom0',
                    'log-highlight-custom1': seg.highlight === 'custom1',
                    'log-highlight-custom2': seg.highlight === 'custom2',
                    'log-highlight-custom3': seg.highlight === 'custom3',
                    'log-highlight-custom4': seg.highlight === 'custom4',
                    'log-highlight-custom5': seg.highlight === 'custom5',
                    'log-highlight-custom6': seg.highlight === 'custom6',
                    'log-highlight-custom7': seg.highlight === 'custom7',
                    'log-highlight-custom8': seg.highlight === 'custom8',
                    'log-highlight-custom9': seg.highlight === 'custom9',
                  }"
                  >{{ seg.text }}</span
                >
                <n-tag
                  v-if="getErrorCodeTag(row.lineText)"
                  :bordered="false"
                  type="error"
                  size="small"
                  class="log-line-error-tag"
                >
                  {{ getErrorCodeTag(row.lineText) }}
                </n-tag>
              </div>
            </div>
            </template>
            <div class="log-virtual-spacer" :style="{ height: (logLineCount - visibleLogEnd) * LOG_ROW_HEIGHT + 'px' }" aria-hidden="true" />
          </div>
        </div>
        <div
          v-if="errorLineMarkers.length"
          class="log-error-scrollbar-markers"
          aria-label="错误行定位"
        >
          <button
            v-for="marker in errorLineMarkers"
            :key="marker.lineIndex"
            type="button"
            class="log-error-scrollbar-marker"
            :class="{ 'log-error-scrollbar-marker--active': isLogErrorMarkerActive(marker.lineIndex) }"
            :style="getErrorMarkerStyle(marker.visPos)"
            :title="`第 ${marker.lineIndex + 1} 行（错误）`"
            :aria-label="`跳转到第 ${marker.lineIndex + 1} 行`"
            @click.stop="onErrorMarkerClick(marker.lineIndex)"
          />
        </div>
        </div>
      </div>
      <div v-else class="log-empty-hint">
        <div class="log-empty-hint-card">
          <div class="log-empty-hint-banner">
            <span class="log-empty-hint-banner-text">注意事项</span>
          </div>
          <ul class="log-empty-hint-list">
            <li v-for="(line, i) in uploadHelpBullets" :key="i">{{ line }}</li>
          </ul>
        </div>
      </div>
      <input
        ref="fileInputRef"
        type="file"
        multiple
        accept=".log,.txt,text/*"
        class="main-upload-input"
        @change="onFileInputChange"
      />
      <div class="main-float-button-wrap">
        <n-float-button style="  background: #fff;
  color: #333;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);" position="relative" type="primary" menu-trigger="hover" :right="24" :bottom="24">
          <img src="/vite.svg" alt="" class="float-menu-icon" />
          <template #menu>
            <n-float-button
              class="float-notice-btn"
              shape="square"
              type="primary"
              aria-label="查看上传与存储注意事项"
              @click="uploadHelpVisible = true"
            >
              <img :src="uploadNoticeIcon" alt="" class="float-menu-icon float-notice-btn__icon" width="22" height="22" />
              <span class="float-notice-btn__label">注意事项</span>
            </n-float-button>
            <n-float-button style="background: #2080f0;;" shape="square" type="primary" @click="fileInputRef?.click()">
              <img :src="uploadSvg" alt="" class="float-menu-icon" />
              <span style="font-size: 8px;">上传日志</span>
            </n-float-button>
            <n-float-button style="background: #2080f0;;" shape="square" type="primary" @click="onDownloadPlugin">
              <img :src="uploadSvg" alt="" class="float-menu-icon float-menu-icon--rotate180" />
              <span style="font-size: 8px;">下载插件</span>
            </n-float-button>
          </template>
        </n-float-button>
      </div>
    </div>

    <!-- 搜索结果面板：底部停靠，与主区域分栏 -->
    <div
      v-show="searchResultsVisible"
      class="search-results-panel"
      :style="{ height: searchResultsPanelHeight + 'px' }"
    >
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
                    <div class="search-results-list-scroll-area">
                    <div
                      class="search-results-list"
                      :class="{ 'search-results-list-virtual': file.lines.length > SEARCH_VIRTUAL_THRESHOLD }"
                      :style="{ maxHeight: getSearchResultsListMaxHeight() + 'px', overflowY: 'auto' }"
                      :data-search-list-key="getSearchListKey(entry.id, file.fileName)"
                      @scroll="file.lines.length > SEARCH_VIRTUAL_THRESHOLD ? onSearchListScroll($event, entry.id, file.fileName, file.lines.length) : null"
                    >
                      <template v-if="file.lines.length > SEARCH_VIRTUAL_THRESHOLD">
                        <div
                          class="search-results-list-inner"
                          :style="{
                            height: file.lines.length * SEARCH_ROW_HEIGHT + 'px',
                            minWidth: getSearchListMinWidthForVirtual(file.lines),
                          }"
                        >
                          <div class="search-results-virtual-spacer" :style="{ height: getSearchVisibleSlice(entry.id, file.fileName, file.lines).start * SEARCH_ROW_HEIGHT + 'px' }" aria-hidden="true" />
                          <div
                            v-for="row in getSearchVisibleSlice(entry.id, file.fileName, file.lines).slice"
                            :key="file.fileName + '-' + row.lineIndex"
                            class="search-results-line"
                            :class="{
                              'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === file.fileName,
                              'search-results-line-error': isErrorLine(row.lineText),
                            }"
                            @click="onSearchResultRowClick(row.lineIndex, file.fileName)"
                          >
                            <span class="search-results-line-num"><span class="search-results-line-num-label">行</span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                            <span class="search-results-line-content">
                              <span
                                v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges, customHighlightKeywords)"
                                :key="j"
                                :class="{
                                  'search-results-highlight': seg.highlight === 'search',
                                  'search-results-highlight-invoke': seg.highlight === 'searchInvoke',
                                  'search-results-highlight-custom0': seg.highlight === 'searchCustom0',
                                  'search-results-highlight-custom1': seg.highlight === 'searchCustom1',
                                  'search-results-highlight-custom2': seg.highlight === 'searchCustom2',
                                  'search-results-highlight-custom3': seg.highlight === 'searchCustom3',
                                  'search-results-highlight-custom4': seg.highlight === 'searchCustom4',
                                  'search-results-highlight-custom5': seg.highlight === 'searchCustom5',
                                  'search-results-highlight-custom6': seg.highlight === 'searchCustom6',
                                  'search-results-highlight-custom7': seg.highlight === 'searchCustom7',
                                  'search-results-highlight-custom8': seg.highlight === 'searchCustom8',
                                  'search-results-highlight-custom9': seg.highlight === 'searchCustom9',
                                  'search-results-invoke': seg.highlight === 'invoke',
                                  'search-results-error': seg.highlight === 'error',
                                  'search-results-custom0': seg.highlight === 'custom0',
                                  'search-results-custom1': seg.highlight === 'custom1',
                                  'search-results-custom2': seg.highlight === 'custom2',
                                  'search-results-custom3': seg.highlight === 'custom3',
                                  'search-results-custom4': seg.highlight === 'custom4',
                                  'search-results-custom5': seg.highlight === 'custom5',
                                  'search-results-custom6': seg.highlight === 'custom6',
                                  'search-results-custom7': seg.highlight === 'custom7',
                                  'search-results-custom8': seg.highlight === 'custom8',
                                  'search-results-custom9': seg.highlight === 'custom9',
                                }"
                              >{{ seg.text }}</span>
                              <n-tag
                                v-if="getErrorCodeTag(row.lineText) && !rangesHasDescSearch(row.ranges)"
                                :bordered="false"
                                type="error"
                                size="small"
                                class="search-results-line-error-tag"
                              >{{ getErrorCodeTag(row.lineText) }}</n-tag>
                            </span>
                          </div>
                          <div class="search-results-virtual-spacer" :style="{ height: (file.lines.length - getSearchVisibleSlice(entry.id, file.fileName, file.lines).end) * SEARCH_ROW_HEIGHT + 'px' }" aria-hidden="true" />
                        </div>
                      </template>
                      <template v-else>
                        <div class="search-results-list-inner">
                          <div
                            v-for="row in file.lines"
                            :key="file.fileName + '-' + row.lineIndex"
                            class="search-results-line"
                            :class="{
                              'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === file.fileName,
                              'search-results-line-error': isErrorLine(row.lineText),
                            }"
                            @click="onSearchResultRowClick(row.lineIndex, file.fileName)"
                          >
                            <span class="search-results-line-num"><span class="search-results-line-num-label">行</span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                            <span class="search-results-line-content">
                              <span
                                v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges, customHighlightKeywords)"
                                :key="j"
                                  :class="{
                                  'search-results-highlight': seg.highlight === 'search',
                                  'search-results-highlight-invoke': seg.highlight === 'searchInvoke',
                                  'search-results-highlight-custom0': seg.highlight === 'searchCustom0',
                                  'search-results-highlight-custom1': seg.highlight === 'searchCustom1',
                                  'search-results-highlight-custom2': seg.highlight === 'searchCustom2',
                                  'search-results-highlight-custom3': seg.highlight === 'searchCustom3',
                                  'search-results-highlight-custom4': seg.highlight === 'searchCustom4',
                                  'search-results-highlight-custom5': seg.highlight === 'searchCustom5',
                                  'search-results-highlight-custom6': seg.highlight === 'searchCustom6',
                                  'search-results-highlight-custom7': seg.highlight === 'searchCustom7',
                                  'search-results-highlight-custom8': seg.highlight === 'searchCustom8',
                                  'search-results-highlight-custom9': seg.highlight === 'searchCustom9',
                                  'search-results-invoke': seg.highlight === 'invoke',
                                  'search-results-error': seg.highlight === 'error',
                                  'search-results-custom0': seg.highlight === 'custom0',
                                  'search-results-custom1': seg.highlight === 'custom1',
                                  'search-results-custom2': seg.highlight === 'custom2',
                                  'search-results-custom3': seg.highlight === 'custom3',
                                  'search-results-custom4': seg.highlight === 'custom4',
                                  'search-results-custom5': seg.highlight === 'custom5',
                                  'search-results-custom6': seg.highlight === 'custom6',
                                  'search-results-custom7': seg.highlight === 'custom7',
                                  'search-results-custom8': seg.highlight === 'custom8',
                                  'search-results-custom9': seg.highlight === 'custom9',
                                }"
                              >{{ seg.text }}</span>
                              <n-tag
                                v-if="getErrorCodeTag(row.lineText) && !rangesHasDescSearch(row.ranges)"
                                :bordered="false"
                                type="error"
                                size="small"
                                class="search-results-line-error-tag"
                              >{{ getErrorCodeTag(row.lineText) }}</n-tag>
                            </span>
                          </div>
                        </div>
                      </template>
                    </div>
                    <div
                      v-if="getSearchListErrorMarkers(file.lines).length"
                      class="log-error-scrollbar-markers"
                      aria-label="错误行定位"
                    >
                      <button
                        v-for="marker in getSearchListErrorMarkers(file.lines)"
                        :key="'search-err-' + entry.id + '-' + file.fileName + '-' + marker.lineIndex"
                        type="button"
                        class="log-error-scrollbar-marker"
                        :class="{ 'log-error-scrollbar-marker--active': isSearchErrorMarkerActive(marker.lineIndex, file.fileName) }"
                        :style="getSearchListErrorMarkerStyle(marker.visPos, file.lines.length)"
                        :title="`第 ${marker.lineIndex + 1} 行（错误）`"
                        :aria-label="`跳转到第 ${marker.lineIndex + 1} 行`"
                        @click.stop="onSearchErrorMarkerClick(marker.lineIndex, file.fileName, marker.visPos, entry.id)"
                      />
                    </div>
                    </div>
                  </n-collapse-item>
                </n-collapse>
              </template>
              <template v-else>
                <div class="search-results-file">{{ entry.fileName }} (匹配{{ entry.matchCount }}次)</div>
                <div class="search-results-list-scroll-area">
                <div
                  class="search-results-list"
                  :class="{ 'search-results-list-virtual': entry.lines.length > SEARCH_VIRTUAL_THRESHOLD }"
                  :style="{ maxHeight: getSearchResultsListMaxHeight() + 'px', overflowY: 'auto' }"
                  :data-search-list-key="getSearchListKey(entry.id, entry.fileName)"
                  @scroll="entry.lines.length > SEARCH_VIRTUAL_THRESHOLD ? onSearchListScroll($event, entry.id, entry.fileName, entry.lines.length) : null"
                >
                  <template v-if="entry.lines.length > SEARCH_VIRTUAL_THRESHOLD">
                    <div
                    class="search-results-list-inner"
                    :style="{
                      height: entry.lines.length * SEARCH_ROW_HEIGHT + 'px',
                      minWidth: getSearchListMinWidthForVirtual(entry.lines),
                    }"
                  >
                      <div class="search-results-virtual-spacer" :style="{ height: getSearchVisibleSlice(entry.id, entry.fileName, entry.lines).start * SEARCH_ROW_HEIGHT + 'px' }" aria-hidden="true" />
                      <div
                        v-for="row in getSearchVisibleSlice(entry.id, entry.fileName, entry.lines).slice"
                        :key="row.lineIndex"
                        class="search-results-line"
                        :class="{
                          'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === entry.fileName,
                          'search-results-line-error': isErrorLine(row.lineText),
                        }"
                        @click="onSearchResultRowClick(row.lineIndex, entry.fileName)"
                      >
                        <span class="search-results-line-num"><span class="search-results-line-num-label">行</span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                        <span class="search-results-line-content">
                          <span
                            v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges, customHighlightKeywords)"
                            :key="j"
                                :class="{
                                'search-results-highlight': seg.highlight === 'search',
                                'search-results-highlight-invoke': seg.highlight === 'searchInvoke',
                                'search-results-highlight-custom0': seg.highlight === 'searchCustom0',
                                'search-results-highlight-custom1': seg.highlight === 'searchCustom1',
                                'search-results-highlight-custom2': seg.highlight === 'searchCustom2',
                                'search-results-highlight-custom3': seg.highlight === 'searchCustom3',
                                'search-results-highlight-custom4': seg.highlight === 'searchCustom4',
                                'search-results-highlight-custom5': seg.highlight === 'searchCustom5',
                                'search-results-highlight-custom6': seg.highlight === 'searchCustom6',
                                'search-results-highlight-custom7': seg.highlight === 'searchCustom7',
                                'search-results-highlight-custom8': seg.highlight === 'searchCustom8',
                                'search-results-highlight-custom9': seg.highlight === 'searchCustom9',
                                'search-results-invoke': seg.highlight === 'invoke',
                                'search-results-error': seg.highlight === 'error',
                                'search-results-custom0': seg.highlight === 'custom0',
                              'search-results-custom1': seg.highlight === 'custom1',
                              'search-results-custom2': seg.highlight === 'custom2',
                              'search-results-custom3': seg.highlight === 'custom3',
                              'search-results-custom4': seg.highlight === 'custom4',
                              'search-results-custom5': seg.highlight === 'custom5',
                              'search-results-custom6': seg.highlight === 'custom6',
                              'search-results-custom7': seg.highlight === 'custom7',
                              'search-results-custom8': seg.highlight === 'custom8',
                              'search-results-custom9': seg.highlight === 'custom9',
                            }"
                          >{{ seg.text }}</span>
                          <n-tag
                            v-if="getErrorCodeTag(row.lineText) && !rangesHasDescSearch(row.ranges)"
                            :bordered="false"
                            type="error"
                            size="small"
                            class="search-results-line-error-tag"
                          >{{ getErrorCodeTag(row.lineText) }}</n-tag>
                        </span>
                      </div>
                      <div class="search-results-virtual-spacer" :style="{ height: (entry.lines.length - getSearchVisibleSlice(entry.id, entry.fileName, entry.lines).end) * SEARCH_ROW_HEIGHT + 'px' }" aria-hidden="true" />
                    </div>
                  </template>
                  <template v-else>
                    <div class="search-results-list-inner">
                      <div
                        v-for="row in entry.lines"
                        :key="row.lineIndex"
                        class="search-results-line"
                        :class="{
                          'search-results-line-active': searchResultsClickedLineIndex === row.lineIndex && searchResultsClickedFileName === entry.fileName,
                          'search-results-line-error': isErrorLine(row.lineText),
                        }"
                        @click="onSearchResultRowClick(row.lineIndex, entry.fileName)"
                      >
                        <span class="search-results-line-num"><span class="search-results-line-num-label">行</span><span class="search-results-line-num-num">{{ row.lineNumber }}:</span></span>
                        <span class="search-results-line-content">
                          <span
                            v-for="(seg, j) in getSearchResultSegments(row.lineText, row.ranges, customHighlightKeywords)"
                            :key="j"
                                :class="{
                                'search-results-highlight': seg.highlight === 'search',
                                'search-results-highlight-invoke': seg.highlight === 'searchInvoke',
                                'search-results-highlight-custom0': seg.highlight === 'searchCustom0',
                                'search-results-highlight-custom1': seg.highlight === 'searchCustom1',
                                'search-results-highlight-custom2': seg.highlight === 'searchCustom2',
                                'search-results-highlight-custom3': seg.highlight === 'searchCustom3',
                                'search-results-highlight-custom4': seg.highlight === 'searchCustom4',
                                'search-results-highlight-custom5': seg.highlight === 'searchCustom5',
                                'search-results-highlight-custom6': seg.highlight === 'searchCustom6',
                                'search-results-highlight-custom7': seg.highlight === 'searchCustom7',
                                'search-results-highlight-custom8': seg.highlight === 'searchCustom8',
                                'search-results-highlight-custom9': seg.highlight === 'searchCustom9',
                                'search-results-invoke': seg.highlight === 'invoke',
                                'search-results-error': seg.highlight === 'error',
                                'search-results-custom0': seg.highlight === 'custom0',
                              'search-results-custom1': seg.highlight === 'custom1',
                              'search-results-custom2': seg.highlight === 'custom2',
                              'search-results-custom3': seg.highlight === 'custom3',
                              'search-results-custom4': seg.highlight === 'custom4',
                              'search-results-custom5': seg.highlight === 'custom5',
                              'search-results-custom6': seg.highlight === 'custom6',
                              'search-results-custom7': seg.highlight === 'custom7',
                              'search-results-custom8': seg.highlight === 'custom8',
                              'search-results-custom9': seg.highlight === 'custom9',
                            }"
                          >{{ seg.text }}</span>
                          <n-tag
                            v-if="getErrorCodeTag(row.lineText) && !rangesHasDescSearch(row.ranges)"
                            :bordered="false"
                            type="error"
                            size="small"
                            class="search-results-line-error-tag"
                          >{{ getErrorCodeTag(row.lineText) }}</n-tag>
                        </span>
                      </div>
                    </div>
                  </template>
                </div>
                <div
                  v-if="getSearchListErrorMarkers(entry.lines).length"
                  class="log-error-scrollbar-markers"
                  aria-label="错误行定位"
                >
                  <button
                    v-for="marker in getSearchListErrorMarkers(entry.lines)"
                    :key="'search-err-' + entry.id + '-' + entry.fileName + '-' + marker.lineIndex"
                    type="button"
                    class="log-error-scrollbar-marker"
                    :class="{ 'log-error-scrollbar-marker--active': isSearchErrorMarkerActive(marker.lineIndex, entry.fileName) }"
                    :style="getSearchListErrorMarkerStyle(marker.visPos, entry.lines.length)"
                    :title="`第 ${marker.lineIndex + 1} 行（错误）`"
                    :aria-label="`跳转到第 ${marker.lineIndex + 1} 行`"
                    @click.stop="onSearchErrorMarkerClick(marker.lineIndex, entry.fileName, marker.visPos, entry.id)"
                  />
                </div>
                </div>
              </template>
            </div>
          </n-collapse-item>
        </n-collapse>
      </div>
    </div>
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
                title="1. 支持普通文本或正则表达式（正则需用 /.../ 包裹，如 /error/i），用 , 或 ，隔开即可&#10;2. 点击确认过滤后，含关键字的行将隐藏&#10;3. 若去除过滤，需清空输入框并点击重置"
              >?</span>
              <div class="find-dialog-filter-wrap">
                <n-input
                  :value="filterKeywordInput"
                  type="text"
                  clearable
                  class="find-dialog-input"
                  placeholder="支持文本或正则(如 /error/)，用 , 或 ，隔开"
                  @update:value="(v) => (filterKeywordInput = v != null ? String(v) : '')"
                  @keydown.enter="applyFilterKeywords"
                />
                <n-button class="find-dialog-btn" @click="clearAllFilters">重置</n-button>
                <n-button type="info" class="find-dialog-btn" @click="applyFilterKeywords">确认过滤</n-button>
              </div>
            </div>

            <div class="find-dialog-row find-dialog-row-custom-highlight">
              <label class="find-dialog-label">自定义高亮关键字</label>
              <span
                class="find-dialog-hint"
                title="1. 支持普通文本或正则表达式（正则需用 /.../ 包裹，如 /error/i），用 , 或 ，隔开即可，最多 10 个&#10;2. 点击确认高亮后生效&#10;3. 点击重置清空"
              >?</span>
              <div class="find-dialog-filter-wrap">
                <n-input
                  :value="customHighlightInput"
                  type="text"
                  clearable
                  class="find-dialog-input"
                  placeholder="支持文本或正则(如 /error/)，用 , 或 ，隔开"
                  @update:value="(v) => (customHighlightInput = v != null ? String(v) : '')"
                  @keydown.enter="applyCustomHighlight"
                />
                <n-button class="find-dialog-btn" @click="clearCustomHighlight">重置</n-button>
                <n-button type="info" class="find-dialog-btn" @click="applyCustomHighlight">确认高亮</n-button>
              </div>
            </div>

            <div class="find-dialog-main">
              <div class="find-dialog-options">
                <n-checkbox v-model:checked="findBackward">反向查找</n-checkbox>
                <n-checkbox v-model:checked="findWholeWord">全词匹配(W)</n-checkbox>
                <n-checkbox v-model:checked="findMatchCase">匹配大小写(C)</n-checkbox>
                <n-checkbox v-model:checked="findWrap">循环查找(P)</n-checkbox>
                <div class="find-dialog-mode">
                  <span class="find-dialog-mode-label">查找模式:</span>
                  <n-radio-group v-model:value="findMode" class="find-dialog-mode-radios">
                    <n-radio value="normal">普通(N)</n-radio>
                    <n-radio value="extended">扩展(X) (\n, \r, \t, \0, \x...)</n-radio>
                    <n-radio value="regex">正则表达式(G)</n-radio>
                  </n-radio-group>
                  <span class="find-dialog-mode-regex">
                    <n-checkbox v-model:checked="findDotAll" :disabled="findMode !== 'regex'">. 号匹配换行符</n-checkbox>
                  </span>
                </div>
              </div>

              <!-- <div class="find-dialog-middle">
                <n-checkbox v-model:checked="findInSelection">选取范围内(I)</n-checkbox>
              </div> -->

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
              <n-checkbox v-model:checked="findTransparencyEnabled">透明度(Y)</n-checkbox>
              <div class="find-dialog-transparency-opts">
                <n-radio-group v-model:value="findTransparencyWhen">
                  <n-radio value="blur">失去焦点后</n-radio>
                  <n-radio value="always">始终</n-radio>
                </n-radio-group>
              </div>
              <input
                v-model.number="findTransparencyValue"
                type="range"
                min="0"
                max="100"
                class="find-dialog-slider"
                :disabled="!findTransparencyEnabled"
              />
            </div>
          </div>
        </div>
      </div>
    </Teleport>


    <!-- 上传与存储注意事项（任意时刻可通过右下角菜单打开） -->
    <Teleport to="body">
      <div
        v-show="uploadHelpVisible"
        class="upload-help-mask"
        role="presentation"
        @click.self="uploadHelpVisible = false"
      >
        <div
          class="upload-help-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-help-title"
          @click.stop
        >
          <div class="upload-help-header">
            <div class="upload-help-title-row">
              <h2 id="upload-help-title" class="upload-help-title">注意事项</h2>
            </div>
            <button
              type="button"
              class="upload-help-close"
              aria-label="关闭"
              @click="uploadHelpVisible = false"
            >
              ×
            </button>
          </div>
          <ul class="upload-help-list">
            <li v-for="(line, i) in uploadHelpBullets" :key="i">{{ line }}</li>
          </ul>
          <div class="upload-help-footer">
            <n-button type="primary" @click="uploadHelpVisible = false">知道了</n-button>
          </div>
        </div>
      </div>
    </Teleport>
    <!-- 本地存储异常提示 -->
    <Teleport to="body">
      <div
        v-show="dbErrorDialogVisible"
        class="upload-help-mask"
        role="presentation"
        @click.self="dbErrorDialogVisible = false"
      >
        <div
          class="upload-help-dialog db-error-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="db-error-title"
          @click.stop
        >
          <div class="upload-help-header">
            <div class="upload-help-title-row">
              <h2 id="db-error-title" class="upload-help-title">本地存储异常</h2>
            </div>
            <button
              type="button"
              class="upload-help-close"
              aria-label="关闭"
              @click="dbErrorDialogVisible = false"
            >
              ×
            </button>
          </div>
          <p class="db-error-message">{{ dbErrorDialogMessage }}</p>
          <details v-if="dbErrorDialogDetail" class="db-error-details">
            <summary>技术详情</summary>
            <pre class="db-error-detail-pre">{{ dbErrorDialogDetail }}</pre>
          </details>
          <div class="upload-help-footer db-error-footer">
            <n-button @click="dbErrorDialogVisible = false">知道了</n-button>
            <n-button type="warning" @click="onClearIndexedDbAndReload">清除本地数据并重试</n-button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from "vue";
import { useMessage } from "naive-ui";
import {
  getHighlightSegments,
  isErrorLine,
  getCustomHighlightRanges,
  getErrorCodeDescForLine,
  getErrorCodeSourceRange,
} from "../utils/errorCodePatterns";
import uploadSvg from "../assets/上传.svg";
import uploadNoticeIcon from "../assets/upload-notice.png";

const PLUGIN_DOWNLOAD_URL = "https://dev.bairuitech.cn:18036/loganalyzer/plugin/log-analyze.zip";

function onDownloadPlugin() {
  window.open(PLUGIN_DOWNLOAD_URL, "_blank", "noopener,noreferrer");
}

const findInputRef = ref(null);
const logContentWrapRef = ref(null);
const workspaceRef = ref(null);
/** 上传与存储注意事项弹层（与主区空态共用文案） */
const uploadHelpVisible = ref(false);
/** IndexedDB 异常提示弹层 */
const dbErrorDialogVisible = ref(false);
const dbErrorDialogMessage = ref("");
const dbErrorDialogDetail = ref("");
const shownIndexedDbErrorKeys = new Set();
/** 虚拟滚动：单行高度(px)、上下预渲染行数 */
const LOG_ROW_HEIGHT = 22;
const LOG_OVERSCAN = 60;
/** 滚动条错误标记可点击区域高度(px)，视觉条更窄 */
const LOG_ERROR_MARKER_HEIGHT = 10;
const logScrollTick = ref(0);
let logContentResizeObserver = null;
const logVisibleStart = ref(0);
const logVisibleEnd = ref(100);
const files = ref([]);
const selectedFile = ref(null);
/** 每份日志独立缓存滚动位置，切换 tab 后可恢复查看区域 */
const logScrollStateByFile = ref({});

const activeTabName = computed(() => selectedFile.value?.name ?? null);

function onTabSelect(name) {
  const file = files.value.find((f) => f.name === name);
  if (file) selectedFile.value = file;
}

async function onTabClose(name) {
  await deleteLogFromIndexedDB(name);
  files.value = files.value.filter((f) => f.name !== name);
  delete logScrollStateByFile.value[name];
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
    logScrollStateByFile.value = {};
    return;
  }
  if (action === "left") {
    const toDelete = list.slice(0, idx).map((f) => f.name);
    await Promise.all(toDelete.map((n) => deleteLogFromIndexedDB(n)));
    files.value = list.slice(idx);
    for (const fileName of toDelete) delete logScrollStateByFile.value[fileName];
    if (!selectedFile.value || toDelete.includes(selectedFile.value.name)) {
      selectedFile.value = files.value[0] ?? null;
    }
    return;
  }
  if (action === "right") {
    const toDelete = list.slice(idx + 1).map((f) => f.name);
    await Promise.all(toDelete.map((n) => deleteLogFromIndexedDB(n)));
    files.value = list.slice(0, idx + 1);
    for (const fileName of toDelete) delete logScrollStateByFile.value[fileName];
    if (!selectedFile.value || toDelete.includes(selectedFile.value.name)) {
      selectedFile.value = files.value[files.value.length - 1] ?? null;
    }
  }
}

async function deleteLogFromIndexedDB(name) {
  try {
    const db = await openDB("删除日志");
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

const customHighlightInput = ref("");
/** 确认高亮后生效的自定义高亮关键字列表，最多 10 个 */
const customHighlightKeywords = ref([]);

/** 按逗号、全角逗号、“或”“或者”分割，每段可能是正则或字面量 */
function parseFilterKeywords(str) {
  if (!str || typeof str !== "string") return [];
  return str
    .split(/[,\，]|或者|或/)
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

/** 尝试将字符串当作正则使用，无效则按字面量匹配 */
function matchKeywordAsRegex(line, kw) {
  const match = kw.match(/^\/(.+)\/([a-z]*)$/);
  if (match) {
    try {
      const flags = match[2];
      const re = new RegExp(match[1], flags);
      return re.test(line);
    } catch (e) {
      return false;
    }
  }
  return line.toLowerCase().includes(kw.toLowerCase());
}

/** 该行是否因包含过滤关键字而被隐藏（每项可为正则或字面量） */
function isLineFiltered(line) {
  if (!filterKeywords.value.length) return false;
  return filterKeywords.value.some((kw) => matchKeywordAsRegex(line, kw));
}

function applyCustomHighlight() {
  customHighlightKeywords.value = parseFilterKeywords(customHighlightInput.value).slice(0, 10);
}

function clearCustomHighlight() {
  customHighlightInput.value = "";
  customHighlightKeywords.value = [];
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
/** 收起面板或收起某条折叠时写入，再次展开/打开面板后恢复滚动位置 */
const searchResultsScrollCache = ref({
  wrap: { top: 0, left: 0 },
  /** @type Record<string, { top: number; left: number }> */
  lists: {},
});
/** 搜索结果虚拟滚动：单行高度、预渲染行数、启用虚拟滚动的最小行数 */
const SEARCH_ROW_HEIGHT = 28;
const SEARCH_OVERSCAN = 30;
const SEARCH_VIRTUAL_THRESHOLD = 80;
/** 每个列表的可见区间 key: entryId::fileName 或 entryId */
const searchVisibleRanges = ref({});
const SEARCH_RESULTS_MIN_H = 120;
const SEARCH_MAIN_MIN_H = 120;
const SEARCH_RESULTS_MAX_H = () => {
  const ws = workspaceRef.value;
  if (ws) {
    return Math.max(SEARCH_RESULTS_MIN_H, ws.clientHeight - SEARCH_MAIN_MIN_H);
  }
  return Math.max(SEARCH_RESULTS_MIN_H, window.innerHeight * 0.9);
};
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
  if (lineEl) {
    const idx = parseInt(lineEl.getAttribute("data-line-index"), 10);
    if (!Number.isNaN(idx) && idx >= 0) logHighlightLineIndex.value = idx;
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
          const lineIndex = parseInt(lineEl.getAttribute("data-line-index"), 10);
          if (!Number.isNaN(lineIndex) && lineIndex >= 0) {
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
          }
        } else {
          const lineIndex = parseInt(lineEl.getAttribute("data-line-index"), 10);
          if (!Number.isNaN(lineIndex) && lineIndex >= 0) {
            const r = document.createRange();
            r.setStart(lineEl, 0);
            r.setEnd(sel.anchorNode, sel.anchorOffset);
            const start = r.toString().length;
            rangeInfo = { lineIndex, start, end: start + captured.length };
          }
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
      const idx = parseInt(lineEl.getAttribute("data-line-index"), 10);
      savedLineIndex = Number.isNaN(idx) ? -1 : idx;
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
    ensureLogLineInView(savedLineIndex);
    nextTick(() => {
      const lineEl = wrap.querySelector(`.log-line[data-line-index="${savedLineIndex}"]`);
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

/** 查找时拼在行后的「中文说明」分隔符（正文里几乎不会出现） */
const FIND_DESC_SEP = "\uFFF9";

/**
 * 将「正文+虚拟说明」上的匹配区间分类：
 * - 落在正文：高亮正文 [start,end)
 * - 落在说明：搜索结果里高亮中文 desc 子串；主日志「查找下一个」仍用 getErrorCodeSourceRange 落在错误码原文上
 */
function mapFindMatch(line, matchStart, matchEnd) {
  const lineLen = line.length;
  const desc = getErrorCodeDescForLine(line);
  if (!desc) {
    if (matchStart < 0 || matchEnd > lineLen || matchStart >= matchEnd) return null;
    return { kind: "line", start: matchStart, end: matchEnd };
  }
  const tagStart = lineLen + FIND_DESC_SEP.length;
  if (matchEnd <= lineLen) {
    return { kind: "line", start: matchStart, end: matchEnd };
  }
  if (matchStart >= tagStart) {
    const ds = Math.max(0, matchStart - tagStart);
    const de = Math.min(desc.length, matchEnd - tagStart);
    if (de <= ds) return null;
    return { kind: "desc", descStart: ds, descEnd: de };
  }
  const ds = Math.max(0, matchStart - tagStart);
  const de = Math.min(desc.length, matchEnd - tagStart);
  if (de <= ds) return null;
  return { kind: "desc", descStart: ds, descEnd: de };
}

function pushFindMatchFromMap(line, lineIndex, mapped, list) {
  if (!mapped) return;
  if (mapped.kind === "line") {
    list.push({ lineIndex, start: mapped.start, end: mapped.end });
    return;
  }
  const src = getErrorCodeSourceRange(line);
  list.push({
    lineIndex,
    descStart: mapped.descStart,
    descEnd: mapped.descEnd,
    start: src ? src.start : line.length,
    end: src ? src.end : line.length,
  });
}

/** 搜索结果里是否已把中文说明拼进片段（避免与 n-tag 重复） */
function rangesHasDescSearch(ranges) {
  return (ranges || []).some((r) => r.descStart != null);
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
      const desc = getErrorCodeDescForLine(line);
      const full = desc ? line + FIND_DESC_SEP + desc : line;
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(full)) !== null) {
        const mapped = mapFindMatch(line, m.index, m.index + m[0].length);
        pushFindMatchFromMap(line, lineIndex, mapped, list);
      }
    });
  } else {
    const needle = caseInsensitive ? pattern.toLowerCase() : pattern;
    const needleLen = pattern.length;
    const wordBoundary = wholeWord ? /[\w\u4e00-\u9fa5]/ : null;
    lines.forEach((line, lineIndex) => {
      if (isLineFiltered(line)) return;
      const desc = getErrorCodeDescForLine(line);
      const full = desc ? line + FIND_DESC_SEP + desc : line;
      const hay = caseInsensitive ? full.toLowerCase() : full;
      let pos = 0;
      let idx;
      while ((idx = hay.indexOf(needle, pos)) !== -1) {
        const end = idx + needleLen;
        if (wholeWord) {
          const before = idx === 0 ? null : full[idx - 1];
          const after = end >= full.length ? null : full[end];
          const okBefore = !before || !wordBoundary?.test(before);
          const okAfter = !after || !wordBoundary?.test(after);
          if (okBefore && okAfter) {
            const mapped = mapFindMatch(line, idx, end);
            pushFindMatchFromMap(line, lineIndex, mapped, list);
          }
        } else {
          const mapped = mapFindMatch(line, idx, end);
          pushFindMatchFromMap(line, lineIndex, mapped, list);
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
  if (match) scrollToLogLine(match.lineIndex);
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

/** 若该行包含已知 AnyChat 错误码，返回其说明文案用于 n-tag，否则返回 null */
function getErrorCodeTag(line) {
  return getErrorCodeDescForLine(line);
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
    if (m.descStart != null) {
      lineMap.get(m.lineIndex).ranges.push({ descStart: m.descStart, descEnd: m.descEnd });
    } else {
      lineMap.get(m.lineIndex).ranges.push({ start: m.start, end: m.end });
    }
  });
  const lines = Array.from(lineMap.values()).sort((a, b) => a.lineIndex - b.lineIndex);
  lines.forEach((row) => {
    const lineRs = (row.ranges || []).filter((r) => r.descStart == null).sort((a, b) => a.start - b.start);
    const descRs = (row.ranges || []).filter((r) => r.descStart != null).sort((a, b) => a.descStart - b.descStart);
    row.ranges = [...lineRs, ...descRs];
  });
  return lines;
}

/** 点击「在当前文件中查找」：加入搜索历史并打开面板，只展开本次结果 */
function findInCurrentFile() {
  if (!(findTarget.value ?? "").trim()) return;
  resetSearchResultsScrollCache();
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
  resetSearchResultsScrollCache();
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
  pruneSearchResultsScrollCacheForEntryId(id);
}

function clearSearchResultsHistory() {
  searchResultsHistory.value = [];
  searchResultsExpandedNames.value = [];
  expandedSearchResultFileNames.value = [];
  resetSearchResultsScrollCache();
}

/** Invoke 在行内的所有区间（与主日志一致，仅匹配 "Invoke"） */
function getInvokeRanges(lineText) {
  if (!lineText || typeof lineText !== "string") return [];
  const ranges = [];
  let pos = 0;
  let i;
  while ((i = lineText.indexOf("Invoke", pos)) !== -1) {
    ranges.push({ start: i, end: i + 6, type: "invoke" });
    pos = i + 6;
  }
  return ranges;
}

/** 合并说明区内多段查找命中，便于拆片段 */
function mergeDescSearchIntervals(descRanges) {
  const sorted = [...descRanges].sort((a, b) => a.descStart - b.descStart);
  const out = [];
  for (const r of sorted) {
    const lo = r.descStart;
    const hi = r.descEnd;
    if (!(hi > lo)) continue;
    if (!out.length || lo > out[out.length - 1].descEnd) {
      out.push({ descStart: lo, descEnd: hi });
    } else {
      out[out.length - 1].descEnd = Math.max(out[out.length - 1].descEnd, hi);
    }
  }
  return out;
}

/** 将一行按搜索匹配 + Invoke + 自定义高亮 + 错误行拆成片段；重叠时搜索优先，命中为关键字时用组合类型保留字号字重 */
function getSearchResultSegments(lineText, ranges, customKeywords) {
  const lineRanges = (ranges || []).filter((r) => r.descStart == null && r.start != null && r.end != null);
  const descSearchRanges = (ranges || []).filter((r) => r.descStart != null);
  const invokeRanges = getInvokeRanges(lineText);
  const customRanges = getCustomHighlightRanges(lineText, customKeywords || []);
  const searchRanges = lineRanges.map((r) => {
    let type = "search";
    if (invokeRanges.some((ir) => r.start < ir.end && r.end > ir.start)) type = "searchInvoke";
    else {
      const custom = customRanges.find((cr) => r.start < cr.end && r.end > cr.start);
      if (custom) type = "search" + custom.type.charAt(0).toUpperCase() + custom.type.slice(1);
    }
    return { start: r.start, end: r.end, type };
  });
  const typeOrder = { search: 0, searchInvoke: 0, searchCustom0: 0, searchCustom1: 0, searchCustom2: 0, searchCustom3: 0, searchCustom4: 0, searchCustom5: 0, searchCustom6: 0, searchCustom7: 0, searchCustom8: 0, searchCustom9: 0, invoke: 1, custom0: 2, custom1: 2, custom2: 2, custom3: 2, custom4: 2, custom5: 2, custom6: 2, custom7: 2, custom8: 2, custom9: 2 };
  const all = [...searchRanges, ...invokeRanges, ...customRanges].sort(
    (a, b) => a.start - b.start || (typeOrder[a.type] ?? 2) - (typeOrder[b.type] ?? 2)
  );
  const isError = isErrorLine(lineText);
  const defaultHighlight = isError ? "error" : false;
  let pos = 0;
  const segments = [];
  for (const { start, end, type } of all) {
    const s = Math.max(start, pos);
    if (s >= end) continue;
    if (pos < s) segments.push({ text: lineText.slice(pos, s), highlight: defaultHighlight });
    segments.push({ text: lineText.slice(s, end), highlight: type });
    pos = end;
  }
  if (pos < lineText.length) segments.push({ text: lineText.slice(pos), highlight: defaultHighlight });

  const descText = getErrorCodeDescForLine(lineText);
  if (descText && descSearchRanges.length) {
    const merged = mergeDescSearchIntervals(descSearchRanges);
    const tailHi = defaultHighlight;
    segments.push({ text: " · ", highlight: tailHi });
    let dpos = 0;
    for (const { descStart, descEnd } of merged) {
      if (dpos < descStart) {
        segments.push({ text: descText.slice(dpos, descStart), highlight: tailHi });
      }
      segments.push({ text: descText.slice(descStart, descEnd), highlight: "search" });
      dpos = descEnd;
    }
    if (dpos < descText.length) {
      segments.push({ text: descText.slice(dpos), highlight: tailHi });
    }
  }

  return segments.length ? segments : [{ text: lineText, highlight: defaultHighlight }];
}

function scrollToLogLine(lineIndex) {
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  ensureLogLineInView(lineIndex);
  nextTick(() => {
    const total = logLines.value.length;
    if (lineIndex < 0 || lineIndex >= total) return;
    const visiblePos = visibleLinePosByRealIndex.value.get(lineIndex);
    if (visiblePos == null) return;
    const renderedLineTop = visiblePos * LOG_ROW_HEIGHT;
    const visibleHeight = wrap.clientHeight;
    const targetScrollTop = renderedLineTop - visibleHeight / 2 + LOG_ROW_HEIGHT / 2;
    const maxScroll = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    wrap.scrollTo({ top: Math.max(0, Math.min(maxScroll, targetScrollTop)), behavior: "smooth" });
    requestAnimationFrame(() => {
      const targetEl = wrap.querySelector(`.log-line[data-line-index="${lineIndex}"]`);
      if (!targetEl) return;
      const lineRect = targetEl.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const desiredCenterY = wrapRect.top + visibleHeight / 2;
      const lineCenterY = lineRect.top + lineRect.height / 2;
      const delta = lineCenterY - desiredCenterY;
      if (Math.abs(delta) < 1) return;
      const correctedTop = Math.max(0, Math.min(maxScroll, wrap.scrollTop + delta));
      wrap.scrollTo({ top: correctedTop, behavior: "auto" });
    });
  });
}

function getSearchListKey(entryId, fileName) {
  return fileName != null ? `${entryId}::${fileName}` : String(entryId);
}

/** 全文最长行字符数；虚拟列表 DOM 只有窗口行，需用其近似整表横向宽度 */
function getSearchResultsLinesMaxTextLen(lines) {
  if (!lines?.length) return 0;
  let max = 0;
  for (const row of lines) {
    const n = (row.lineText ?? "").length;
    if (n > max) max = n;
  }
  return max;
}

/** 虚拟列表仅部分行在 DOM，用全文最长行给 min-width 下限（与 CSS width:max-content 叠加） */
function getSearchListMinWidthForVirtual(lines) {
  const maxLen = getSearchResultsLinesMaxTextLen(lines);
  if (maxLen <= 0) return undefined;
  return `max(100%, calc(32px + 5rem + ${maxLen}ch + 6rem))`;
}

function clampSearchScroll(value, max) {
  const n = Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(Math.max(0, max), n));
}

function findSearchListElByKey(wrap, key) {
  if (!wrap || key == null) return null;
  const nodes = wrap.querySelectorAll(".search-results-list[data-search-list-key]");
  for (const el of nodes) {
    if (el.getAttribute("data-search-list-key") === key) return el;
  }
  return null;
}

function applyScrollToSearchListEl(el, pos) {
  if (!el || !pos) return;
  const maxT = Math.max(0, el.scrollHeight - el.clientHeight);
  const maxL = Math.max(0, el.scrollWidth - el.clientWidth);
  el.scrollTop = clampSearchScroll(pos.top, maxT);
  el.scrollLeft = clampSearchScroll(pos.left, maxL);
}

function captureSearchResultsPanelScroll() {
  const wrap = searchResultsCollapseWrapRef.value;
  if (!wrap) return;
  const lists = { ...searchResultsScrollCache.value.lists };
  wrap.querySelectorAll(".search-results-list[data-search-list-key]").forEach((el) => {
    const key = el.getAttribute("data-search-list-key");
    if (!key) return;
    lists[key] = { top: el.scrollTop, left: el.scrollLeft };
  });
  searchResultsScrollCache.value = {
    wrap: { top: wrap.scrollTop, left: wrap.scrollLeft },
    lists,
  };
}

function restoreSearchResultsPanelScroll() {
  const wrap = searchResultsCollapseWrapRef.value;
  if (!wrap || !searchResultsVisible.value) return;
  const { wrap: w, lists } = searchResultsScrollCache.value;
  const maxT = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
  const maxL = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
  wrap.scrollTop = clampSearchScroll(w.top, maxT);
  wrap.scrollLeft = clampSearchScroll(w.left, maxL);
  for (const [key, pos] of Object.entries(lists)) {
    const el = findSearchListElByKey(wrap, key);
    if (el) applyScrollToSearchListEl(el, pos);
  }
}

function resetSearchResultsScrollCache() {
  searchResultsScrollCache.value = { wrap: { top: 0, left: 0 }, lists: {} };
}

function pruneSearchResultsScrollCacheForEntryId(entryId) {
  const prefix = `${entryId}${SEARCH_RESULT_FILE_SEP}`;
  const lists = { ...searchResultsScrollCache.value.lists };
  for (const k of Object.keys(lists)) {
    if (k.startsWith(prefix)) delete lists[k];
  }
  searchResultsScrollCache.value = { ...searchResultsScrollCache.value, lists };
}

function restoreSearchResultsListsForEntryIds(entryIds) {
  const wrap = searchResultsCollapseWrapRef.value;
  if (!wrap || !searchResultsVisible.value || !entryIds?.length) return;
  const { lists } = searchResultsScrollCache.value;
  for (const entryId of entryIds) {
    const prefix = `${entryId}${SEARCH_RESULT_FILE_SEP}`;
    for (const [key, pos] of Object.entries(lists)) {
      if (!key.startsWith(prefix)) continue;
      const el = findSearchListElByKey(wrap, key);
      if (el) applyScrollToSearchListEl(el, pos);
    }
  }
}

function getSearchVisibleSlice(entryId, fileName, lines) {
  if (!lines || lines.length === 0) return { start: 0, end: 0, slice: [] };
  if (lines.length <= SEARCH_VIRTUAL_THRESHOLD) return { start: 0, end: lines.length, slice: lines };
  const key = getSearchListKey(entryId, fileName);
  let range = searchVisibleRanges.value[key];
  if (!range) range = { start: 0, end: 80 };
  const start = Math.max(0, range.start);
  const end = Math.min(lines.length, range.end);
  return { start, end, slice: lines.slice(start, end) };
}

function onSearchListScroll(e, entryId, fileName, lineCount) {
  if (lineCount <= SEARCH_VIRTUAL_THRESHOLD) return;
  const el = e.target;
  const scrollTop = el.scrollTop;
  const clientHeight = el.clientHeight;
  const start = Math.max(0, Math.floor(scrollTop / SEARCH_ROW_HEIGHT) - SEARCH_OVERSCAN);
  const visibleCount = Math.ceil(clientHeight / SEARCH_ROW_HEIGHT) + 2 * SEARCH_OVERSCAN;
  const end = Math.min(lineCount, start + visibleCount);
  const key = getSearchListKey(entryId, fileName);
  searchVisibleRanges.value = { ...searchVisibleRanges.value, [key]: { start, end } };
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
  if (e.key === "Escape" && dbErrorDialogVisible.value) {
    dbErrorDialogVisible.value = false;
    return;
  }
  if (e.key === "Escape" && uploadHelpVisible.value) {
    uploadHelpVisible.value = false;
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "f") {
    e.preventDefault();
    const fromSelection = (window.getSelection()?.toString() ?? "").trim();
    if (fromSelection) findTarget.value = fromSelection;
    findDialogVisible.value = true;
  }
}

function saveScrollPositionForFile(fileName) {
  if (!fileName) return;
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  logScrollStateByFile.value[fileName] = {
    top: wrap.scrollTop,
    left: wrap.scrollLeft,
  };
}

function restoreScrollPositionForFile(fileName) {
  const wrap = logContentWrapRef.value;
  if (!wrap) return;
  const saved = fileName ? logScrollStateByFile.value[fileName] : null;
  wrap.scrollTop = saved?.top ?? 0;
  wrap.scrollLeft = saved?.left ?? 0;
  updateLogVisibleRange();
  refreshLogScrollbarMarkers();
}

watch(selectedFile, (file, prevFile) => {
  if (prevFile?.name) saveScrollPositionForFile(prevFile.name);
  nextTick(() => restoreScrollPositionForFile(file?.name));
});

watch(findDialogVisible, async (visible) => {
  if (visible) {
    findCountResult.value = null;
    findCurrentIndex = -1;
    findDialogOpacity.value = 1;
    findHistoryDropdownShow.value = false;
    /* 先按预估尺寸居中，避免弹框先出现在左上再跳动 */
    const w = window.innerWidth;
    const h = window.innerHeight;
    findDialogLeft.value = Math.max(0, (w - 520) / 2);
    findDialogTop.value = Math.max(0, (h - 400) / 2);
    await loadFindHistory();
    nextTick(() => {
      findInputRef.value?.focus?.();
      centerFindDialog(); /* 按实际尺寸再居中一次 */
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

watch(
  searchResultsVisible,
  (visible) => {
    if (!visible) captureSearchResultsPanelScroll();
  },
  { flush: "pre" }
);

watch(
  searchResultsVisible,
  (visible) => {
    if (!visible) return;
    nextTick(() => {
      nextTick(() => restoreSearchResultsPanelScroll());
    });
  },
  { flush: "post" }
);

watch(
  searchResultsExpandedNames,
  (names, prevNames) => {
    const prev = prevNames ?? [];
    const next = names ?? [];
    const removed = prev.filter((id) => !next.includes(id));
    if (!removed.length) return;
    const wrap = searchResultsCollapseWrapRef.value;
    if (!wrap || !searchResultsVisible.value) return;
    const lists = { ...searchResultsScrollCache.value.lists };
    for (const entryId of removed) {
      const prefix = `${entryId}${SEARCH_RESULT_FILE_SEP}`;
      wrap.querySelectorAll(".search-results-list[data-search-list-key]").forEach((el) => {
        const key = el.getAttribute("data-search-list-key");
        if (key && key.startsWith(prefix)) {
          lists[key] = { top: el.scrollTop, left: el.scrollLeft };
        }
      });
    }
    searchResultsScrollCache.value = { ...searchResultsScrollCache.value, lists };
  },
  { flush: "pre" }
);

watch(
  searchResultsExpandedNames,
  (names, prevNames) => {
    const prev = prevNames ?? [];
    const next = names ?? [];
    const added = next.filter((id) => !prev.includes(id));
    if (!added.length) return;
    nextTick(() => {
      nextTick(() => restoreSearchResultsListsForEntryIds(added));
    });
  },
  { flush: "post" }
);

watch(
  expandedSearchResultFileNames,
  (names, prevNames) => {
    const prev = prevNames ?? [];
    const next = names ?? [];
    const removed = prev.filter((k) => !next.includes(k));
    if (!removed.length) return;
    const wrap = searchResultsCollapseWrapRef.value;
    if (!wrap) return;
    const lists = { ...searchResultsScrollCache.value.lists };
    for (const listKey of removed) {
      const el = findSearchListElByKey(wrap, listKey);
      if (el) lists[listKey] = { top: el.scrollTop, left: el.scrollLeft };
    }
    searchResultsScrollCache.value = { ...searchResultsScrollCache.value, lists };
  },
  { flush: "pre" }
);

watch(
  expandedSearchResultFileNames,
  (names, prevNames) => {
    const prev = prevNames ?? [];
    const next = names ?? [];
    const added = next.filter((k) => !prev.includes(k));
    if (!added.length) return;
    nextTick(() => {
      nextTick(() => {
        const wrap = searchResultsCollapseWrapRef.value;
        if (!wrap || !searchResultsVisible.value) return;
        const { lists } = searchResultsScrollCache.value;
        for (const listKey of added) {
          const pos = lists[listKey];
          if (!pos) continue;
          const el = findSearchListElByKey(wrap, listKey);
          if (el) applyScrollToSearchListEl(el, pos);
        }
      });
    });
  },
  { flush: "post" }
);

function centerFindDialog() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const el = findDialogRef.value;
  const dw = el ? el.getBoundingClientRect().width : 520;
  const dh = el ? el.getBoundingClientRect().height : 400;
  findDialogLeft.value = Math.max(0, (w - dw) / 2);
  findDialogTop.value = Math.max(0, (h - dh) / 2);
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

const filteredLogLineIndices = computed(() => {
  if (!filterKeywords.value.length) return logLines.value.map((_, idx) => idx);
  const indices = [];
  for (let i = 0; i < logLines.value.length; i += 1) {
    if (!isLineFiltered(logLines.value[i])) indices.push(i);
  }
  return indices;
});
const visibleLinePosByRealIndex = computed(() => {
  const map = new Map();
  for (let i = 0; i < filteredLogLineIndices.value.length; i += 1) {
    map.set(filteredLogLineIndices.value[i], i);
  }
  return map;
});
const logLineCount = computed(() => filteredLogLineIndices.value.length);

/** 虚拟滚动可见行区间（含 overscan） */
const visibleLogSlice = computed(() => {
  const start = Math.max(0, logVisibleStart.value);
  const end = Math.min(logLineCount.value, logVisibleEnd.value);
  return filteredLogLineIndices.value.slice(start, end).map((lineIndex) => ({
    lineIndex,
    lineText: logLines.value[lineIndex] ?? "",
  }));
});
const visibleLogStart = computed(() => Math.max(0, logVisibleStart.value));
const visibleLogEnd = computed(() => Math.min(logLineCount.value, logVisibleEnd.value));
const logInnerHeight = computed(
  () => logLineCount.value * LOG_ROW_HEIGHT
);

/** 当前可见日志中的错误行，用于滚动条红色标记 */
const errorLineMarkers = computed(() => {
  logScrollTick.value;
  const indices = filteredLogLineIndices.value;
  const lines = logLines.value;
  return buildErrorLineMarkers(indices.map((lineIndex) => ({ lineIndex, lineText: lines[lineIndex] })));
});

function buildErrorLineMarkers(rows) {
  const markers = [];
  if (!rows?.length) return markers;
  for (let visPos = 0; visPos < rows.length; visPos += 1) {
    const row = rows[visPos];
    if (isErrorLine(row.lineText)) {
      markers.push({ lineIndex: row.lineIndex, visPos });
    }
  }
  return markers;
}

function calcErrorMarkerStyle(visPos, clientHeight, scrollHeight, rowHeight = LOG_ROW_HEIGHT) {
  if (!scrollHeight || !clientHeight) return { display: "none" };
  const lineCenter = (visPos + 0.5) * rowHeight;
  let top = (lineCenter / scrollHeight) * clientHeight - LOG_ERROR_MARKER_HEIGHT / 2;
  top = Math.max(0, Math.min(clientHeight - LOG_ERROR_MARKER_HEIGHT, top));
  return { top: `${top}px` };
}

function refreshLogScrollbarMarkers() {
  logScrollTick.value += 1;
}

function getErrorMarkerStyle(visPos) {
  const wrap = logContentWrapRef.value;
  if (!wrap) return { display: "none" };
  return calcErrorMarkerStyle(visPos, wrap.clientHeight, wrap.scrollHeight, LOG_ROW_HEIGHT);
}

function getSearchResultsListMaxHeight() {
  return Math.max(100, searchResultsPanelHeight.value - 120);
}

function getSearchListErrorMarkers(lines) {
  return buildErrorLineMarkers(lines);
}

function getSearchListErrorMarkerStyle(visPos, lineCount) {
  const scrollHeight = lineCount * SEARCH_ROW_HEIGHT;
  const clientHeight = Math.min(scrollHeight, getSearchResultsListMaxHeight());
  return calcErrorMarkerStyle(visPos, clientHeight, scrollHeight, SEARCH_ROW_HEIGHT);
}

function onErrorMarkerClick(lineIndex) {
  logHighlightLineIndex.value = lineIndex;
  scrollToLogLine(lineIndex);
}

function isLogErrorMarkerActive(lineIndex) {
  return logHighlightLineIndex.value === lineIndex;
}

function isSearchErrorMarkerActive(lineIndex, fileName) {
  const lines = logLines.value;
  const currentFile = selectedFile.value?.name;
  const hi = logHighlightLineIndex.value;
  if (currentFile === fileName && hi != null && isErrorLine(lines[hi] ?? "")) {
    return lineIndex === hi;
  }
  return searchResultsClickedLineIndex.value === lineIndex
    && searchResultsClickedFileName.value === fileName;
}

function onSearchErrorMarkerClick(lineIndex, fileName, visPos, entryId) {
  const wrap = searchResultsCollapseWrapRef.value;
  if (wrap && visPos != null) {
    const listEl = findSearchListElByKey(wrap, getSearchListKey(entryId, fileName));
    if (listEl) {
      const targetTop = visPos * SEARCH_ROW_HEIGHT - listEl.clientHeight / 2 + SEARCH_ROW_HEIGHT / 2;
      const maxScroll = Math.max(0, listEl.scrollHeight - listEl.clientHeight);
      listEl.scrollTop = Math.max(0, Math.min(maxScroll, targetTop));
    }
  }
  onSearchResultRowClick(lineIndex, fileName);
}

function updateLogVisibleRange() {
  const wrap = logContentWrapRef.value;
  const total = logLineCount.value;
  if (!wrap) return;
  if (total === 0) return;
  const scrollTop = wrap.scrollTop;
  const clientHeight = wrap.clientHeight;
  const start = Math.max(0, Math.floor(scrollTop / LOG_ROW_HEIGHT) - LOG_OVERSCAN);
  const visibleCount = Math.ceil(clientHeight / LOG_ROW_HEIGHT) + 2 * LOG_OVERSCAN;
  const end = Math.min(total, start + visibleCount);
  if (start !== logVisibleStart.value || end !== logVisibleEnd.value) {
    logVisibleStart.value = start;
    logVisibleEnd.value = end;
  }
}

function ensureLogLineInView(lineIndex) {
  const visiblePos = visibleLinePosByRealIndex.value.get(lineIndex);
  if (visiblePos == null) return;
  const total = logLineCount.value;
  const start = Math.max(0, visiblePos - LOG_OVERSCAN);
  const end = Math.min(total, visiblePos + 1 + LOG_OVERSCAN);
  logVisibleStart.value = start;
  logVisibleEnd.value = end;
}

function onLogContentScroll() {
  const wrap = logContentWrapRef.value;
  if (selectedFile.value?.name) {
    logScrollStateByFile.value[selectedFile.value.name] = {
      top: wrap?.scrollTop ?? 0,
      left: wrap?.scrollLeft ?? 0,
    };
  }
  updateLogVisibleRange();
  refreshLogScrollbarMarkers();
}

watch(logLines, () => {
  logVisibleStart.value = 0;
  logVisibleEnd.value = 100;
  nextTick(() => {
    updateLogVisibleRange();
    refreshLogScrollbarMarkers();
  });
});
watch(filteredLogLineIndices, () => {
  const wrap = logContentWrapRef.value;
  if (wrap) {
    const maxScrollTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    if (wrap.scrollTop > maxScrollTop) wrap.scrollTop = maxScrollTop;
  }
  logVisibleStart.value = 0;
  logVisibleEnd.value = 100;
  nextTick(() => {
    updateLogVisibleRange();
    refreshLogScrollbarMarkers();
  });
});

const dbName = "LogAnalyzerDB";
const storeName = "logs";
const findHistoryStoreName = "findHistory";
const DB_VERSION = 3;

function ensureDbStores(db) {
  if (!db.objectStoreNames.contains(storeName)) {
    db.createObjectStore(storeName, { keyPath: "name" });
  }
  if (!db.objectStoreNames.contains(findHistoryStoreName)) {
    db.createObjectStore(findHistoryStoreName, { keyPath: "id" });
  }
}

/** 按 oldVersion 分步迁移，兼容旧库 */
function runDbMigration(db, oldVersion) {
  if (oldVersion < 2) {
    // v1 → v2：新增查找历史表
  }
  if (oldVersion < 3) {
    // v2 → v3：无结构变更，仅统一版本号
  }
  ensureDbStores(db);
}

function getIndexedDbErrorMessage(err) {
  const name = err?.name ?? "";
  if (name === "VersionError") {
    return "本地数据库版本与当前应用不兼容。可先刷新页面；若仍失败，请点击下方「清除本地数据并重试」（会删除已保存的日志与查找历史）。";
  }
  if (name === "QuotaExceededError") {
    return "浏览器本地存储空间已满，无法继续保存日志。请删除部分已保存的日志，或清理浏览器为本站点分配的空间后重试。";
  }
  if (name === "InvalidStateError" || name === "AbortError") {
    return "本地数据库当前不可用，可能正在被其他标签页占用。请关闭其他打开了本页面的标签页后刷新重试。";
  }
  if (typeof indexedDB === "undefined") {
    return "当前浏览器不支持 IndexedDB 本地存储，无法保存日志。请使用较新版本的 Chrome、Edge 或 Firefox。";
  }
  return "打开本地数据库失败，已保存的日志可能无法读取或写入。请刷新页面重试；若问题持续，可清除本地数据后重试。";
}

function notifyIndexedDbError(err, context = "") {
  const detail = [err?.name, err?.message].filter(Boolean).join(": ") || String(err ?? "unknown");
  const dedupeKey = `${detail}::${context}`;
  if (shownIndexedDbErrorKeys.has(dedupeKey)) return;
  shownIndexedDbErrorKeys.add(dedupeKey);

  dbErrorDialogMessage.value = getIndexedDbErrorMessage(err);
  dbErrorDialogDetail.value = context ? `${context}\n${detail}` : detail;
  dbErrorDialogVisible.value = true;

  const toast = "本地存储异常，请查看弹窗说明";
  if (messageApi) messageApi.error(toast, { duration: 6000 });
  else window.alert(`${toast}\n\n${dbErrorDialogMessage.value}`);
}

function waitForIndexedDbDelete(name) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => {
      notifyIndexedDbError(
        { name: "BlockedError", message: "删除数据库时被其他标签页阻塞" },
        "clearIndexedDb"
      );
    };
  });
}

async function onClearIndexedDbAndReload() {
  dbErrorDialogVisible.value = false;
  if (typeof indexedDB === "undefined") {
    window.alert("当前浏览器不支持 IndexedDB，无法清除。");
    return;
  }
  try {
    await waitForIndexedDbDelete(dbName);
    shownIndexedDbErrorKeys.clear();
    window.location.reload();
  } catch (err) {
    notifyIndexedDbError(err, "清除本地数据库");
  }
}

function openDBInternal() {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is not supported"));
  }
  return new Promise((resolve, reject) => {
    let usedVersionFallback = false;

    const connect = (version) => {
      const request = version != null ? indexedDB.open(dbName, version) : indexedDB.open(dbName);

      request.onblocked = () => {
        notifyIndexedDbError(
          { name: "BlockedError", message: "数据库升级/打开被其他打开本页面的标签页阻塞" },
          version != null ? `open v${version}` : "open current version"
        );
      };

      request.onupgradeneeded = (e) => {
        runDbMigration(e.target.result, e.oldVersion);
      };

      request.onsuccess = (e) => resolve(e.target.result);

      request.onerror = () => {
        const err = request.error ?? new Error("IndexedDB open failed");
        if (version != null && err?.name === "VersionError" && !usedVersionFallback) {
          usedVersionFallback = true;
          connect(null);
          return;
        }
        reject(err);
      };
    };

    connect(DB_VERSION);
  });
}

async function openDB(context = "") {
  try {
    return await openDBInternal();
  } catch (err) {
    notifyIndexedDbError(err, context || "openDB");
    throw err;
  }
}

const FIND_HISTORY_KEY = "list";
const FIND_HISTORY_MAX = 20;
/** 最多保存 10 个文件 */
const LOGS_MAX = 10;
/** 单文件上传大小上限 50MB */
const FILE_SIZE_LIMIT = 50 * 1024 * 1024;
/** IndexedDB 占用上限 500MB（与 storage.estimate 的 usage 对比） */
const INDEXEDDB_CAP = 500 * 1024 * 1024;

/** 主区域空态与注意事项弹层共用（与 processUploadedFiles 校验一致） */
const uploadHelpBullets = [
  "将未加密的.log / .txt 拖到页面空白处，或点击右下角浮动菜单中的「上传日志」选择文件。",
  `单文件不超过 ${Math.round(FILE_SIZE_LIMIT / (1024 * 1024))} MB。`,
  `已用本地存储加上本次上传，合计超过约 ${Math.round(INDEXEDDB_CAP / (1024 * 1024))} MB 时，将无法继续上传。`,
  "日志全文会载入内存，文件过大可能导致页面卡顿，请按机器配置酌情使用。",
];

function formatMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

async function loadFindHistory() {
  try {
    const db = await openDB("加载查找历史");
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
    const db = await openDB("保存查找历史");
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

  const db = await openDB("保存日志");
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

// 处理上传文件：最多 10 个、单文件 50MB；超限弹框并拒绝
async function processUploadedFiles(fileList) {
  const inputFiles = Array.from(fileList || []).filter((f) => f && f instanceof File);
  if (!inputFiles.length) return;
  if (files.value.length >= LOGS_MAX) {
    const msg = `最多只能保存 ${LOGS_MAX} 个文件，当前已满。请先删除部分文件后再上传。`;
    if (messageApi) messageApi.warning(msg, { duration: 5000 });
    else window.alert(msg);
    return;
  }
  const overLimit = inputFiles.filter((f) => f.size > FILE_SIZE_LIMIT);
  if (overLimit.length) {
    const names = overLimit.map((f) => f.name).join("、");
    const msg = `以下文件超过 50MB 限制，无法上传：${names}。单文件大小不能超过 50MB。`;
    if (messageApi) messageApi.error(msg, { duration: 5000 });
    else window.alert(msg);
    return;
  }
  const totalUploadSize = inputFiles.reduce((sum, f) => sum + f.size, 0);
  if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.estimate === "function") {
    try {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage ?? 0;
      const afterUpload = usage + totalUploadSize;
      if (afterUpload > INDEXEDDB_CAP) {
        const remaining = Math.max(0, INDEXEDDB_CAP - usage);
        const over = afterUpload - INDEXEDDB_CAP;
        const msg = `IndexedDB 已用 ${formatMB(usage)}，剩余 ${formatMB(remaining)}（上限 500 MB）。本次上传将超出 ${formatMB(over)}，无法继续上传。`;
        if (messageApi) messageApi.error(msg, { duration: 6000 });
        else window.alert(msg);
        return;
      }
    } catch (_) {}
  }
  for (const file of inputFiles) {
    if (!file || !(file instanceof File)) continue;
    try {
      const saved = await saveFile(file);
      if (!files.value.find((f) => f.name === saved.name)) {
        files.value.unshift(saved);
        files.value = files.value.slice(0, LOGS_MAX);
      }
      selectedFile.value = saved;
    } catch {
      break;
    }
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
let messageApi = null;

function onFileInputChange(e) {
  const list = e.target?.files;
  if (list?.length) processUploadedFiles(list);
  e.target.value = "";
}

// 读取已保存文件，最多取 LOGS_MAX 份（按 addedAt 取最新的）
const loadFiles = async () => {
  try {
    const db = await openDB("加载已保存日志");
    const all = await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const sorted = [...all].sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));
    files.value = sorted.slice(0, LOGS_MAX);
    if (files.value.length) selectedFile.value = files.value[0];
  } catch {
    files.value = [];
    selectedFile.value = null;
  }
};

onMounted(async () => {
  messageApi = useMessage();
  await loadFiles();
  await loadFindHistory();
  nextTick(() => {
    updateLogVisibleRange();
    refreshLogScrollbarMarkers();
    const wrap = logContentWrapRef.value;
    if (wrap && typeof ResizeObserver !== "undefined") {
      logContentResizeObserver = new ResizeObserver(() => refreshLogScrollbarMarkers());
      logContentResizeObserver.observe(wrap);
    }
  });
  window.addEventListener("keydown", onKeydown);
  document.addEventListener("mousedown", onSearchResultsPanelMouseDown, true);
});

onUnmounted(() => {
  logContentResizeObserver?.disconnect();
  logContentResizeObserver = null;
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

.workspace {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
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

.main-float-button-wrap {
  position: absolute;
  right: 0;
  bottom: 0;
  pointer-events: none;
}

.main-float-button-wrap .n-float-button {
  pointer-events: auto;
}

.log-empty-hint {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.log-empty-hint-card {
  max-width: 620px;
  padding: 0;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(15, 23, 42, 0.08);
}

.log-empty-hint-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  /* background: #2080f0; */
}

.log-empty-hint-banner-icon {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.log-empty-hint-banner-text {
  font-size: 17px;
  font-weight: 600;
  color: #000;
  letter-spacing: 0.02em;
}

.log-empty-hint-lead {
  margin: 0;
  padding: 18px 32px 12px;
  font-size: 14px;
  color: #475569;
  line-height: 1.5;
}

.log-empty-hint-list {
  margin: 0;
  padding: 0 32px 28px 2.5rem;
  font-size: 13px;
  color: #334155;
  line-height: 1.65;
}

.log-empty-hint-list li {
  margin-bottom: 6px;
}

.upload-help-mask {
  position: fixed;
  inset: 0;
  z-index: 10050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.45);
}

.upload-help-dialog {
  width: 100%;
  max-width: 620px;
  max-height: min(90vh, 560px);
  overflow: auto;
  padding: 20px 22px 18px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
}

.upload-help-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.upload-help-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.upload-help-title-icon {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.upload-help-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: #0f172a;
}

/* 覆盖全局 style.css 里 button 的 padding/字重，否则 × 会在浅色底里偏一角 */
.upload-help-dialog .upload-help-close {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin: 0 -4px 0 0;
  padding: 0 !important;
  border: none !important;
  border-radius: 6px;
  box-sizing: border-box;
  font-size: 20px;
  font-weight: 400;
  line-height: 0;
  color: #64748b;
  background: transparent !important;
  cursor: pointer;
}

.upload-help-dialog .upload-help-close:hover {
  background: #f1f5f9 !important;
  color: #0f172a;
}

.upload-help-list {
  margin: 0 0 18px;
  padding-left: 1.25rem;
  font-size: 13px;
  color: #334155;
  line-height: 1.65;
}

.upload-help-list li {
  margin-bottom: 8px;
}

.upload-help-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.db-error-message {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.65;
  color: #334155;
}

.db-error-details {
  margin-bottom: 12px;
  font-size: 12px;
  color: #64748b;
}

.db-error-detail-pre {
  margin: 8px 0 0;
  padding: 8px 10px;
  overflow: auto;
  max-height: 120px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 11px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-all;
}

.db-error-footer {
  flex-wrap: wrap;
}

.float-menu-icon {
  width: 22px;
  height: 22px;
  display: block;
  object-fit: contain;
}

.float-menu-icon--rotate180 {
  transform: rotate(180deg);
}

/* 与「上传日志」同主色，白字信息图标 */
.float-notice-btn.n-float-button {
  background: #2080f0 !important;
}

.float-notice-btn__icon {
  display: block;
}

.float-notice-btn__label {
  display: block;
  margin-top: 2px;
  font-size: 8px;
  line-height: 1.15;
  color: #fff;
  text-align: center;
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

.log-content-scroll-area {
  flex: 1;
  min-height: 0;
  position: relative;
}

.log-content-wrap {
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: #fffef7;
  border: 1px solid #c0c0c0;
  border-radius: 2px;
  overflow-y: auto;
  overflow-x: auto;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.04);
}

.log-error-scrollbar-markers {
  position: absolute;
  top: 0;
  right: 0;
  width: 18px;
  height: 100%;
  pointer-events: none;
  z-index: 6;
}

/* 按钮保留较大点击区，::after 绘制窄小的红色标记 */
.log-error-scrollbar-marker {
  position: absolute;
  left: 0;
  right: 0;
  height: 10px;
  padding: 0;
  border: none;
  background: transparent;
  pointer-events: auto;
  cursor: pointer;
}

.log-error-scrollbar-marker::after {
  content: "";
  position: absolute;
  top: 50%;
  right: 1px;
  width: 8px;
  height: 4px;
  border-radius: 1px;
  background: #ef4444;
  box-shadow: 0 0 0 1px rgba(185, 28, 28, 0.35);
  transform: translateY(-50%);
  transition: width 0.12s ease, height 0.12s ease, background 0.12s ease;
}

.log-error-scrollbar-marker:hover::after,
.log-error-scrollbar-marker:focus-visible::after {
  width: 10px;
  height: 5px;
  background: #dc2626;
  box-shadow: 0 0 0 1px rgba(127, 29, 29, 0.5);
}

.log-error-scrollbar-marker--active::after,
.log-error-scrollbar-marker--active:hover::after,
.log-error-scrollbar-marker--active:focus-visible::after {
  width: 10px;
  height: 5px;
  background: #991b1b;
  box-shadow: 0 0 0 1px #111827, 0 0 0 2px #fecaca;
}

.log-error-scrollbar-marker:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}

body.log-pan-active {
  cursor: grabbing;
}

.log-content-inner {
  position: relative;
  min-width: max-content;
}

.log-virtual-spacer {
  width: 0;
  overflow: hidden;
  flex-shrink: 0;
  pointer-events: none;
}

.log-row {
  display: flex;
  align-items: stretch;
  min-height: 1.5em;
}

.log-row-virtual {
  flex-shrink: 0;
  overflow: visible;
  box-sizing: border-box;
}

.log-line-num {
  flex-shrink: 0;
  /* 横向滚动（含右键拖拽平移）时行号列冻结在左侧，正文从下方滑过 */
  position: sticky;
  left: 0;
  z-index: 4;
  /* 固定槽宽 + 右对齐，避免 999→1000 时正文左右跳动（类似 Notepad 行号栏） */
  width: 4.5rem;
  min-width: 4.5rem;
  max-width: 4.5rem;
  padding: 0 8px 0 10px;
  line-height: 1.5;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  box-sizing: border-box;
  background-color: #f0f0f0;
  border-right: 1px solid #c0c0c0;
  box-shadow: 2px 0 6px rgba(0, 0, 0, 0.06);
  user-select: none;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #6e6e6e;
}

.log-row:first-child .log-line-num {
  padding-top: 12px;
}

.log-row:last-child .log-line-num {
  padding-bottom: 12px;
}

/* 异常行序号：保留加粗，不加大字号 */
.log-line-num--error {
  font-weight: 700;
  color: #c00;
}

.log-line {
  flex: 1;
  min-width: 0;
  padding: 0 16px;
  overflow: visible;
  direction: ltr;
  text-align: left;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #252526;
  user-select: text;
  white-space: pre;
  word-break: break-all;
  display: block;
}

.log-row:first-child .log-line {
  padding-top: 12px;
}

.log-row:last-child .log-line {
  padding-bottom: 12px;
}

.log-line::selection {
  background-color: #c0c0c0;
}

/* 错误码说明标签，紧跟行内文字后 */
.log-line-error-tag {
  display: inline-block;
  margin-left: 8px;
  vertical-align: middle;
  font-size: 14px;
  font-weight: 700;
}

.log-line-error-tag .n-tag__content {
  font-size: inherit;
  font-weight: inherit;
}

/* 双击/选中词所在整行背景 */
.log-line-double-click {
  background-color: #e8e8ff;
}

/* 报错行：仅加粗，不加大字号 */
.log-line.log-line-error {
  font-weight: 700;
  color: #c00;
}

/* 异常行内高亮：只加粗，字号与行一致 */
.log-line.log-line-error .log-highlight,
.log-line.log-line-error .log-highlight-green,
.log-line.log-line-error .log-highlight-current,
.log-line.log-line-error .log-highlight-current-invoke,
.log-line.log-line-error [class^="log-highlight-current-custom"],
.log-line.log-line-error [class^="log-highlight-green-custom"] {
  font-size: inherit !important;
  font-weight: 700 !important;
}

/* 高亮：只改颜色和背景，不改变字号字重 */
.log-highlight,
.log-highlight-green,
.log-highlight-current {
  font-size: inherit;
  font-weight: inherit;
}

/* 关键字 或 “高亮+关键字”组合：保持字号略大、加粗，高亮只改颜色背景 */
.log-highlight-green-invoke,
.log-highlight-green-custom0,
.log-highlight-green-custom1,
.log-highlight-green-custom2,
.log-highlight-green-custom3,
.log-highlight-green-custom4,
.log-highlight-green-custom5,
.log-highlight-green-custom6,
.log-highlight-green-custom7,
.log-highlight-green-custom8,
.log-highlight-green-custom9,
.log-highlight-invoke,
.log-highlight-current-invoke,
.log-highlight-current-custom0,
.log-highlight-current-custom1,
.log-highlight-current-custom2,
.log-highlight-current-custom3,
.log-highlight-current-custom4,
.log-highlight-current-custom5,
.log-highlight-current-custom6,
.log-highlight-current-custom7,
.log-highlight-current-custom8,
.log-highlight-current-custom9,
.log-highlight-custom0,
.log-highlight-custom1,
.log-highlight-custom2,
.log-highlight-custom3,
.log-highlight-custom4,
.log-highlight-custom5,
.log-highlight-custom6,
.log-highlight-custom7,
.log-highlight-custom8,
.log-highlight-custom9 {
  font-size: 1.15em !important;
  font-weight: 700 !important;
}

/* 捕获到的异常/报错行（高亮） */
.log-highlight {
  color: #c00;
  background-color: rgba(255, 0, 0, 0.08);
}

/* 双击/选中高亮 */
.log-highlight-green {
  color: #0a6b0a;
  background-color: rgba(0, 180, 0, 0.15);
}

/* 双击/选中的是 Invoke 或自定义关键字时：绿色高亮，保持关键字字号字重 */
.log-highlight-green-invoke,
.log-highlight-green-custom0,
.log-highlight-green-custom1,
.log-highlight-green-custom2,
.log-highlight-green-custom3,
.log-highlight-green-custom4,
.log-highlight-green-custom5,
.log-highlight-green-custom6,
.log-highlight-green-custom7,
.log-highlight-green-custom8,
.log-highlight-green-custom9 {
  border-radius: 2px;
  color: #0a6b0a;
  background-color: rgba(0, 180, 0, 0.15);
}

/* 仅 “Invoke” 一词（关键字） */
.log-highlight-invoke {
  color: #1a237e;
  background-color: #c5cae9;
  border-radius: 2px;
}

/* 查找时当前命中的词（高亮）：黄底红字 */
.log-highlight-current {
  color: #c00;
  background-color: #ffeb3b;
}

/* 查找命中且是关键字：黄底红字，保持关键字字号字重 */
.log-highlight-current-invoke,
.log-highlight-current-custom0,
.log-highlight-current-custom1,
.log-highlight-current-custom2,
.log-highlight-current-custom3,
.log-highlight-current-custom4,
.log-highlight-current-custom5,
.log-highlight-current-custom6,
.log-highlight-current-custom7,
.log-highlight-current-custom8,
.log-highlight-current-custom9 {
  color: #c00;
  background-color: #ffeb3b;
  border-radius: 2px;
}

/* 自定义高亮关键字：10 套醒目配色 */
.log-highlight-custom0 {
  border-radius: 2px;
  color: #c62828;
  background-color: #ffab91;
}
.log-highlight-custom1 {
  border-radius: 2px;
  color: #e65100;
  background-color: #ffe0b2;
}
.log-highlight-custom2 {
  border-radius: 2px;
  color: #ad1457;
  background-color: #f8bbd9;
}
.log-highlight-custom3 {
  border-radius: 2px;
  color: #1b5e20;
  background-color: #c8e6c9;
}
.log-highlight-custom4 {
  border-radius: 2px;
  color: #bf360c;
  background-color: #ffccbc;
}
.log-highlight-custom5 {
  border-radius: 2px;
  color: #33691e;
  background-color: #dcedc8;
}
.log-highlight-custom6 {
  border-radius: 2px;
  color: #4a148c;
  background-color: #e1bee7;
}
.log-highlight-custom7 {
  border-radius: 2px;
  color: #b71c1c;
  background-color: #ffcdd2;
}
.log-highlight-custom8 {
  border-radius: 2px;
  color: #3e2723;
  background-color: #d7ccc8;
}
.log-highlight-custom9 {
  border-radius: 2px;
  color: #f57f17;
  background-color: #fff8e1;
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

.find-dialog-row-filter .find-dialog-label,
.find-dialog-row-custom-highlight .find-dialog-label {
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

.find-dialog-options .n-checkbox {
  margin-right: 12px;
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

.find-dialog-mode-radios {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}

.find-dialog-mode-regex {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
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

.find-dialog-transparency .n-checkbox {
  margin-bottom: 8px;
}

.find-dialog-transparency-opts {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.find-dialog-transparency-opts .n-radio-group {
  display: flex;
  gap: 12px;
}

.find-dialog-slider {
  width: 120px;
  height: 6px;
  accent-color: #2563eb;
  cursor: pointer;
}

/* 搜索结果面板 - 底部停靠分栏 */
.search-results-panel {
  flex-shrink: 0;
  width: 100%;
  background: #ffffff;
  border-top: 1px solid #9ca3af;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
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
  /* 顶部留白，底部不留白，保证 x 轴滚动条贴着面板底边 */
  padding: 8px 0 0;
  scrollbar-gutter: stable;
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

.search-results-list-scroll-area {
  position: relative;
}

.search-results-list {
  flex: 1;
  position: relative;
  /* x 轴滚动条固定在列表底部并预留稳定占位，不随内容高度变化“被移动” */
  overflow-x: scroll;
  overflow-y: auto;
  padding: 8px 0 0;
  scrollbar-gutter: stable both-edges;
  font-family: Consolas, "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
}

.search-results-list-virtual {
  max-height: 400px;
  position: relative;
}

/*
 * 必须 width:max-content + min-width:100%，不能用 width:100%：
 * 否则内层被锁在视口宽度（约 1600px），子项 width:100% 与 max-content 形成循环，scrollWidth 永远上不去。
 * 与「inline-block + min-width:100%」缩窄包内容同理，见主日志 .log-content-inner 的 min-width:max-content。
 */
.search-results-list-inner {
  position: relative;
  width: max-content;
  min-width: 100%;
  box-sizing: border-box;
}

.search-results-virtual-spacer {
  width: 0;
  overflow: hidden;
  pointer-events: none;
}

.search-results-list-virtual .search-results-line {
  box-sizing: border-box;
}

.search-results-line {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  position: relative;
  box-sizing: border-box;
  padding: 0 16px;
  cursor: grab;
  white-space: pre;
  word-break: break-all;
  gap: 0;
}

.search-results-line:hover {
  background: #f3f4f6;
}

.search-results-line-active {
  background-color: #e8e8ff !important;
}

.search-results-line-active .search-results-line-num,
.search-results-line-active .search-results-line-content {
  background-color: #e8e8ff !important;
}

.search-results-line.search-results-line-active:hover {
  background-color: #e8e8ff !important;
}

/* 「行」在左窄列；数字+冒号在槽内右对齐，紧贴右侧正文（不与「行」贴在一起） */
.search-results-line-num {
  display: grid;
  grid-template-columns: 1.25em minmax(0, 1fr);
  column-gap: 0;
  align-items: baseline;
  flex: 0 0 5rem;
  width: 5rem;
  min-width: 4rem;
  max-width: 4rem;
  padding-right: 0;
  box-sizing: border-box;
  user-select: none;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.search-results-line-num-label {
  justify-self: stretch;
  text-align: center;
  color: #6b7280;
}

.search-results-line-num-num {
  text-align: right;
  justify-self: end;
  color: #ff8040;
}

.search-results-line-content {
  flex: 1 1 auto;
  min-width: min-content;
  color: #111827;
}

/* 搜索结果：错误码中文说明，与主日志行尾标签一致 */
.search-results-line-error-tag {
  display: inline-block;
  margin-left: 8px;
  vertical-align: middle;
  font-size: 14px;
  font-weight: 700;
  color: #c00;
  white-space: normal;
}

.search-results-line-error-tag .n-tag__content {
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
}

/* 搜索结果：高亮只改颜色和背景 */
.search-results-highlight,
.search-results-error {
  font-size: inherit;
  font-weight: inherit;
}

/* 搜索结果：查找命中且是关键字时保持字号字重，只改颜色背景 */
.search-results-highlight-invoke,
.search-results-highlight-custom0,
.search-results-highlight-custom1,
.search-results-highlight-custom2,
.search-results-highlight-custom3,
.search-results-highlight-custom4,
.search-results-highlight-custom5,
.search-results-highlight-custom6,
.search-results-highlight-custom7,
.search-results-highlight-custom8,
.search-results-highlight-custom9 {
  font-size: 1.15em !important;
  font-weight: 700 !important;
  background: #ffeb3b;
  color: #c00;
  border-radius: 2px;
}

/* 搜索结果：关键字才字号略大、加粗，最高优先级 */
.search-results-invoke,
.search-results-custom0,
.search-results-custom1,
.search-results-custom2,
.search-results-custom3,
.search-results-custom4,
.search-results-custom5,
.search-results-custom6,
.search-results-custom7,
.search-results-custom8,
.search-results-custom9 {
  font-size: 1.15em !important;
  font-weight: 700 !important;
}

.search-results-highlight {
  background: #ffeb3b;
  color: #c00;
}

.search-results-invoke {
  color: #1a237e;
  background-color: #c5cae9;
  border-radius: 2px;
}

.search-results-error {
  color: #c00;
  background-color: rgba(255, 0, 0, 0.08);
}

/* 搜索结果里的异常行：仅加粗，不加大字号 */
.search-results-line-error {
  color: #c00;
  font-weight: 700;
}

.search-results-line-error .search-results-highlight,
.search-results-line-error .search-results-error {
  font-size: inherit !important;
  font-weight: 700 !important;
}

.search-results-custom0 { color: #c62828; background-color: #ffab91; }
.search-results-custom1 { color: #e65100; background-color: #ffe0b2; }
.search-results-custom2 { color: #ad1457; background-color: #f8bbd9; }
.search-results-custom3 { color: #1b5e20; background-color: #c8e6c9; }
.search-results-custom4 { color: #bf360c; background-color: #ffccbc; }
.search-results-custom5 { color: #33691e; background-color: #dcedc8; }
.search-results-custom6 { color: #4a148c; background-color: #e1bee7; }
.search-results-custom7 { color: #b71c1c; background-color: #ffcdd2; }
.search-results-custom8 { color: #3e2723; background-color: #d7ccc8; }
.search-results-custom9 { color: #f57f17; background-color: #fff8e1; }

.n-tab-pane {
  display: none;
}
</style>
