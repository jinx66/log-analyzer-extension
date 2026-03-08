import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'


// Naive UI
import {
  create,
  NConfigProvider,
  NInput,
  NButton,
  NSelect,
  NTabs,
  NTabPane,
  NCollapse,
  NCollapseItem,
  NMessageProvider,
  NCheckbox,
  NRadioGroup,
  NRadio,
  NFloatButton,
} from 'naive-ui'

// 字体（可选）
// import 'vfonts/Inter.css'
// import 'vfonts/FiraCode.css'

const naive = create({
  components: [NConfigProvider, NInput, NButton, NSelect, NTabs, NTabPane, NCollapse, NCollapseItem, NMessageProvider, NCheckbox, NRadioGroup, NRadio, NFloatButton]
})

const app = createApp(App)


 
createApp(App).use(router).use(naive).mount('#app')
